import { createHash } from "node:crypto";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const MODERATION_URL = "https://api.openai.com/v1/moderations";
const MODERATION_MODEL = "omni-moderation-latest";
const BLOCKED_MODERATION_CATEGORIES = [
  "hate",
  "hate/threatening",
  "harassment",
  "harassment/threatening",
  "sexual/minors",
  "violence/threatening",
  "illicit/violent"
];
const LOCAL_SPAM_PATTERN = /\b(?:buy\s+now|click\s+here|free\s+(?:bitcoin|crypto|gift\s+cards?)|earn\s+money\s+fast|casino\s+bonus|guaranteed\s+returns)\b/i;
const COMMENT_MAX_LENGTH = 1500;
const COMMENT_MAX_BODY_SIZE = 72000;
const MAX_RAW_REQUEST_BYTES = 100000;
const COMMENT_RATE_WINDOW_MS = 20000;
const ARTICLE_ID_PATTERN = /^[A-Za-z0-9._-]{1,100}$/;
const MEDIA_HOSTS = /^(?:upload\.wikimedia\.org|fonts\.gstatic\.com|(?:media\d*|i)\.giphy\.com|(?:static\d*|media|cdn)\.klipy\.com|(?:media\d*|c)\.tenor\.com|images\.unsplash\.com|i\.imgur\.com|(?:www\.)?cybercritters\.net)$/i;

let firebaseApp;
const inFlightByUid = new Set();

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function getFirebaseApp() {
  if (firebaseApp) { return firebaseApp; }
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) { throw new Error("Firebase Admin credentials are not configured."); }

  const account = parseFirebaseServiceAccount(raw);
  if (!account.project_id || !account.client_email || !account.private_key) {
    throw new Error("Firebase Admin credentials are incomplete.");
  }
  firebaseApp = getApps().length
    ? getApps()[0]
    : initializeApp({ credential: cert(account), projectId: account.project_id });
  return firebaseApp;
}

function parseFirebaseServiceAccount(raw) {
  const value = raw.trim();
  const candidates = [value];
  if (/^[A-Za-z0-9+/_-]+={0,2}$/.test(value)) {
    candidates.push(Buffer.from(value, "base64").toString("utf8"));
  }

  for (const candidate of candidates) {
    try {
      const account = JSON.parse(candidate);
      if (account && typeof account === "object" && !Array.isArray(account)) {
        if (typeof account.private_key === "string") {
          account.private_key = account.private_key.replace(/\\n/g, "\n");
        }
        return account;
      }
    } catch (error) {
      // Try the next supported environment-variable encoding.
    }
  }
  throw new Error("FIREBASE_SERVICE_ACCOUNT must contain valid JSON or base64-encoded JSON.");
}

function getAdminDatabase() {
  return getFirestore(getFirebaseApp());
}

function verifyFirebaseToken(token) {
  return getAuth(getFirebaseApp()).verifyIdToken(token);
}

function moderationContent(author, body) {
  const textLines = [];
  const images = [];

  String(body).replace(/\r\n/g, "\n").split("\n").forEach(function (line) {
    const match = line.trim().match(/^\[(gif|img|pic):([^\]]+)\]$/i);
    if (!match) {
      textLines.push(line);
      return;
    }

    const source = match[2].trim();
    if (match[1].toLowerCase() === "pic" && /^data:image\/(?:webp|jpeg|png|gif);base64,[A-Za-z0-9+/]+=*$/i.test(source)) {
      if (source.length > 64000) { throw new RequestError(400, "That attached image is too large to moderate."); }
      if (images.length >= 2) { throw new RequestError(400, "You can attach up to two images per comment."); }
      images.push(source);
      return;
    }

    let url;
    try { url = new URL(source); } catch (error) {
      throw new RequestError(400, "That attachment could not be checked.");
    }
    if (url.protocol !== "https:" || url.username || url.password || !MEDIA_HOSTS.test(url.hostname)) {
      throw new RequestError(400, "That attachment could not be checked.");
    }
    if (images.length >= 2) { throw new RequestError(400, "You can attach up to two images per comment."); }
    images.push(url.href);
  });

  const text = textLines.join("\n").trim();
  const input = [];
  const combinedText = [String(author || "").trim(), text].filter(Boolean).join("\n");
  if (combinedText) { input.push({ type: "text", text: combinedText }); }
  images.forEach(function (url) {
    input.push({ type: "image_url", image_url: { url: url } });
  });
  if (!input.length) { throw new RequestError(400, "Write a comment or attach an image before posting."); }
  return input;
}

async function moderateComment(author, body, options) {
  const settings = options || {};
  const validatedInput = moderationContent(author, body);
  const apiKey = settings.apiKey ?? process.env.OPENAI_API_KEY;
  if (!apiKey) {
    const text = [author, String(body).replace(/\[(?:gif|img|pic):[^\]]+\]/gi, " ")]
      .filter(Boolean)
      .join(" ");
    const hasSpamKeywords = LOCAL_SPAM_PATTERN.test(text);
    return { allowed: !hasSpamKeywords && !isObviousSpam(body) };
  }
  const response = await (settings.fetch || fetch)(MODERATION_URL, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + apiKey,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: MODERATION_MODEL,
      input: validatedInput
    }),
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) { throw new Error("The moderation provider could not check this comment."); }
  const payload = await response.json().catch(() => null);
  const first = payload && Array.isArray(payload.results) ? payload.results[0] : null;
  if (!first || typeof first.flagged !== "boolean"
    || !first.categories || typeof first.categories !== "object") {
    throw new Error("The moderation provider returned an invalid response.");
  }
  const blocked = BLOCKED_MODERATION_CATEGORIES.some(function (category) {
    return first.categories[category] === true;
  });
  return { allowed: !blocked };
}

function validCommentBody(body) {
  if (typeof body !== "string" || !body.trim() || body.length > COMMENT_MAX_BODY_SIZE) { return false; }
  if (body.length <= COMMENT_MAX_LENGTH) { return true; }
  const parts = body.split("[pic:data:image/");
  return parts.length === 2
    && parts[0].length <= 1600
    && parts[1].length <= 66000
    && /^(?:webp|jpeg|png|gif);base64,[A-Za-z0-9+/=]+\]$/i.test(parts[1]);
}

function validateId(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{8,100}$/.test(value);
}

function validateCreate(payload) {
  if (!validateId(payload.id)
    || typeof payload.articleId !== "string"
    || !ARTICLE_ID_PATTERN.test(payload.articleId.trim())
    || typeof payload.author !== "string"
    || !payload.author.trim()
    || payload.author.length > 60
    || !validCommentBody(payload.body)) {
    throw new RequestError(400, "The comment is incomplete or too long.");
  }
}

function fingerprint(body) {
  const normalized = String(body)
    .replace(/\[(?:gif|img|pic):[^\]]+\]/gi, " [media] ")
    .replace(/https?:\/\/\S+/gi, " [link] ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
  return createHash("sha256").update(normalized).digest("hex");
}

function isObviousSpam(body) {
  const plainText = String(body).replace(/\[(?:gif|img|pic):[^\]]+\]/gi, " ");
  const linkCount = (plainText.match(/\bhttps?:\/\//gi) || []).length;
  const normalized = plainText
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  const words = normalized.match(/[\w'-]+/g) || [];
  let repeatedPhrase = false;
  for (let phraseSize = 1; phraseSize <= 4 && !repeatedPhrase; phraseSize += 1) {
    const minRepeats = phraseSize === 1 ? 5 : 3;
    for (let start = 0; start + phraseSize * minRepeats <= words.length; start += 1) {
      const phrase = words.slice(start, start + phraseSize).join(" ");
      let repeats = 1;
      while (
        start + phraseSize * (repeats + 1) <= words.length
        && words.slice(start + phraseSize * repeats, start + phraseSize * (repeats + 1)).join(" ") === phrase
      ) {
        repeats += 1;
      }
      if (repeats >= minRepeats) {
        repeatedPhrase = true;
        break;
      }
    }
  }
  return linkCount > 3 || repeatedPhrase || /([^\s]{10,})\1{2,}/i.test(normalized);
}

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Content-Security-Policy", "default-src 'none'");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  res.end(JSON.stringify(body));
}

function requestBody(req) {
  const contentLength = Number(req && req.headers && req.headers["content-length"]);
  if (Number.isFinite(contentLength) && contentLength > MAX_RAW_REQUEST_BYTES) {
    return { __tooLarge: true };
  }
  if (Buffer.isBuffer(req.body)) {
    if (req.body.length > MAX_RAW_REQUEST_BYTES) { return { __tooLarge: true }; }
    try { return JSON.parse(req.body.toString("utf8")); } catch (error) { return null; }
  }
  if (req.body && typeof req.body === "object") {
    try {
      if (Buffer.byteLength(JSON.stringify(req.body), "utf8") > MAX_RAW_REQUEST_BYTES) {
        return { __tooLarge: true };
      }
    } catch (error) {
      return null;
    }
    return req.body;
  }
  if (typeof req.body === "string") {
    if (Buffer.byteLength(req.body, "utf8") > MAX_RAW_REQUEST_BYTES) {
      return { __tooLarge: true };
    }
    try { return JSON.parse(req.body); } catch (error) { return null; }
  }
  return null;
}

function hasSameOrigin(req) {
  const headers = (req && req.headers) || {};
  const fetchSite = String(headers["sec-fetch-site"] || "").toLowerCase().trim();
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return false;
  }
  const origin = headers.origin;
  if (!origin) { return true; }
  const rawHost = headers["x-forwarded-host"] || headers.host || "";
  const forwardedHost = String(rawHost).split(",")[0].trim();
  try { return new URL(origin).host.toLowerCase() === forwardedHost.toLowerCase(); }
  catch (error) { return false; }
}

function bearerToken(req) {
  const header = req.headers && req.headers.authorization;
  if (typeof header !== "string" || header.length > 8200) { return ""; }
  const match = header.match(/^Bearer\s+(\S+)$/i);
  return match ? match[1] : "";
}

function moderatorRef(db, uid) {
  return db.collection("moderators").doc(uid);
}

async function createComment(db, uid, payload, now, moderate) {
  validateCreate(payload);
  moderationContent(payload.author, payload.body);
  if (isObviousSpam(payload.body)) {
    throw new RequestError(422, "That comment looks like repetitive or link-heavy spam. Please revise it.");
  }
  if (inFlightByUid.has(uid)) {
    throw new RequestError(429, "Please wait a moment before posting another comment.");
  }
  inFlightByUid.add(uid);
  try {
    const rateRef = db.collection("commentRateLimits").doc(uid);
    const timestamp = now();
    const rateSnapshot = await rateRef.get();
    const rate = rateSnapshot.exists ? rateSnapshot.data() : {};
    if (timestamp - Number(rate.lastModerationAtMs || 0) < COMMENT_RATE_WINDOW_MS) {
      throw new RequestError(429, "Please wait a moment before posting another comment.");
    }
    const digest = fingerprint(payload.body);
    const preRecent = Array.isArray(rate.recentHashes) ? rate.recentHashes : [];
    if (preRecent.indexOf(digest) !== -1) {
      throw new RequestError(409, "That comment is too similar to one you recently posted.");
    }

    const checked = await moderate(payload.author, payload.body);
    if (!checked || checked.allowed !== true) {
      throw new RequestError(422, "This comment did not pass automated moderation. Please revise it and try again.");
    }

    const commentRef = db.collection("comments").doc(payload.id);
  await db.runTransaction(async function (transaction) {
    const rateSnapshot = await transaction.get(rateRef);
    const rate = rateSnapshot.exists ? rateSnapshot.data() : {};
    if (timestamp - Number(rate.lastModerationAtMs || 0) < COMMENT_RATE_WINDOW_MS) {
      throw new RequestError(429, "Please wait a moment before posting another comment.");
    }
    const recentHashes = Array.isArray(rate.recentHashes) ? rate.recentHashes : [];
    if (recentHashes.indexOf(digest) !== -1) {
      throw new RequestError(409, "That comment is too similar to one you recently posted.");
    }
    transaction.create(commentRef, {
      articleId: payload.articleId.trim(),
      author: payload.author.trim(),
      authorKey: uid,
      body: payload.body,
      isoDate: new Date(timestamp).toISOString()
    });
    transaction.set(rateRef, {
      lastModerationAtMs: timestamp,
      recentHashes: [digest].concat(recentHashes).slice(0, 10)
    });
  });
  } finally {
    inFlightByUid.delete(uid);
  }
}

async function updateComment(db, uid, payload, moderate, now) {
  if (!validateId(payload.id) || !validCommentBody(payload.body)) {
    throw new RequestError(400, "The edited comment is incomplete or too long.");
  }
  if (inFlightByUid.has(uid)) {
    throw new RequestError(429, "Please wait a moment before editing another comment.");
  }
  inFlightByUid.add(uid);
  try {
    const rateRef = db.collection("commentRateLimits").doc(uid);
    const timestamp = now();
    const preRateSnap = await rateRef.get();
    const preRate = preRateSnap.exists ? preRateSnap.data() : {};
    if (timestamp - Number(preRate.lastModerationAtMs || 0) < COMMENT_RATE_WINDOW_MS) {
      throw new RequestError(429, "Please wait a moment before editing another comment.");
    }
    const commentRef = db.collection("comments").doc(payload.id);
    const existing = await commentRef.get();
    if (!existing.exists) { throw new RequestError(404, "That comment no longer exists."); }
    const comment = existing.data();
    if (comment.authorKey !== uid) { throw new RequestError(403, "You can only edit your own comments."); }
    moderationContent(comment.author, payload.body);
    if (isObviousSpam(payload.body)) {
      throw new RequestError(422, "That edit looks like repetitive or link-heavy spam. Please revise it.");
    }
    const checked = await moderate(comment.author, payload.body);
  if (!checked || checked.allowed !== true) {
    throw new RequestError(422, "This edit did not pass automated moderation. Please revise it and try again.");
  }
  await db.runTransaction(async function (transaction) {
    const rateSnap = await transaction.get(rateRef);
    const rate = rateSnap.exists ? rateSnap.data() : {};
    if (timestamp - Number(rate.lastModerationAtMs || 0) < COMMENT_RATE_WINDOW_MS) {
      throw new RequestError(429, "Please wait a moment before editing another comment.");
    }
    const snapshot = await transaction.get(commentRef);
    if (!snapshot.exists) { throw new RequestError(404, "That comment no longer exists."); }
    if (snapshot.data().authorKey !== uid) { throw new RequestError(403, "You can only edit your own comments."); }
    transaction.update(commentRef, {
      body: payload.body,
      editedAt: new Date(timestamp).toISOString()
    });
    transaction.set(rateRef, {
      lastModerationAtMs: timestamp,
      recentHashes: Array.isArray(rate.recentHashes) ? rate.recentHashes : []
    });
  });
  } finally {
    inFlightByUid.delete(uid);
  }
}

async function deleteComment(db, uid, payload) {
  if (!validateId(payload.id)) { throw new RequestError(400, "That comment could not be found."); }
  const commentRef = db.collection("comments").doc(payload.id);
  await db.runTransaction(async function (transaction) {
    const snapshot = await transaction.get(commentRef);
    if (!snapshot.exists) { throw new RequestError(404, "That comment no longer exists."); }
    const comment = snapshot.data();
    let isModerator = comment.authorKey === uid;
    if (!isModerator) {
      const moderatorSnapshot = await transaction.get(moderatorRef(db, uid));
      isModerator = moderatorSnapshot.exists;
    }
    if (!isModerator) { throw new RequestError(403, "You can only delete your own comments."); }
    transaction.delete(commentRef);
  });
}

function createCommentHandler(dependencies) {
  const deps = dependencies;
  return async function commentHandler(req, res) {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      sendJson(res, 405, { error: "Use POST to submit a comment action." });
      return;
    }
    if (!hasSameOrigin(req)) {
      sendJson(res, 403, { error: "This comment request was rejected." });
      return;
    }
    const payload = requestBody(req);
    if (payload && payload.__tooLarge) {
      sendJson(res, 413, { error: "The comment payload exceeds the maximum allowed size." });
      return;
    }
    if (!payload || typeof payload.action !== "string") {
      sendJson(res, 400, { error: "The comment request is invalid." });
      return;
    }

    const token = bearerToken(req);
    if (!token) {
      sendJson(res, 401, { error: "Your anonymous session has expired. Reload the page and try again." });
      return;
    }

    try {
      let decoded;
      try {
        decoded = await deps.verifyToken(token);
      } catch (error) {
        if (error && typeof error.code === "string" && error.code.indexOf("auth/") === 0) {
          throw new RequestError(401, "Your anonymous session has expired. Reload the page and try again.");
        }
        throw error;
      }
      const uid = decoded && decoded.uid;
      if (!uid || !decoded.firebase || decoded.firebase.sign_in_provider !== "anonymous") {
        throw new RequestError(403, "Comments require an anonymous visitor session.");
      }
      const db = await deps.getDatabase();
      if (payload.action === "create") {
        await createComment(db, uid, payload, deps.now, deps.moderate);
        sendJson(res, 201, { ok: true });
        return;
      }
      if (payload.action === "update") {
        await updateComment(db, uid, payload, deps.moderate, deps.now);
        sendJson(res, 200, { ok: true });
        return;
      }
      if (payload.action === "delete") {
        await deleteComment(db, uid, payload);
        sendJson(res, 200, { ok: true });
        return;
      }
      throw new RequestError(400, "That comment action is not supported.");
    } catch (error) {
      if (error instanceof RequestError) {
        sendJson(res, error.status, { error: error.message });
        return;
      }
      console.error(
        "[api/comments] request failed:",
        error && error.message ? error.message : String(error),
        error && error.stack ? error.stack : ""
      );
      sendJson(res, 503, { error: "Comment moderation is unavailable right now. Please try again later." });
    }
  };
}

const handler = createCommentHandler({
  getDatabase: getAdminDatabase,
  verifyToken: verifyFirebaseToken,
  moderate: function (author, body) { return moderateComment(author, body); },
  now: Date.now
});

export default handler;
export { createCommentHandler, moderationContent, moderateComment, parseFirebaseServiceAccount, validCommentBody };
