import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SESSION_COOKIE_NAME = "cc_admin_session";
const SESSION_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours
const MAX_BODY_BYTES = 4096;
const MAX_TRACKED_CLIENTS = 1000;
const BASE_LOCKOUT_MS = 5000;
const MAX_LOCKOUT_MS = 15 * 60 * 1000;

const attemptsByClient = new Map();

function sendJson(res, status, body, extraHeaders) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Content-Security-Policy", "default-src 'none'");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  if (extraHeaders) {
    Object.keys(extraHeaders).forEach(function (key) {
      res.setHeader(key, extraHeaders[key]);
    });
  }
  res.end(JSON.stringify(body));
}

function getClientKey(req) {
  const headers = (req && req.headers) || {};
  const vff = headers["x-vercel-forwarded-for"];
  const realIp = headers["x-real-ip"];
  const xff = headers["x-forwarded-for"];
  const raw = vff ? String(vff).split(",")[0].trim()
    : realIp ? String(realIp).trim()
    : xff ? String(xff).split(",")[0].trim()
    : "unknown";
  return createHash("sha256").update(raw.slice(0, 128)).digest("hex").slice(0, 24);
}

function hasSameOrigin(req) {
  const headers = (req && req.headers) || {};
  const fetchSite = String(headers["sec-fetch-site"] || "").toLowerCase().trim();
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return false;
  }
  const origin = headers.origin;
  if (!origin) {
    return true;
  }
  const rawHost = headers["x-forwarded-host"] || headers.host || "";
  const forwardedHost = String(rawHost).split(",")[0].trim();
  try {
    return new URL(origin).host.toLowerCase() === forwardedHost.toLowerCase();
  } catch (error) {
    return false;
  }
}

function isSecureRequest(req) {
  const headers = (req && req.headers) || {};
  const proto = String(headers["x-forwarded-proto"] || "").split(",")[0].trim().toLowerCase();
  const host = String(headers["x-forwarded-host"] || headers.host || "").split(",")[0].trim().toLowerCase();
  if (proto === "https") { return true; }
  if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) { return false; }
  return true;
}

function parseCookies(req) {
  const header = req && req.headers && req.headers.cookie;
  const out = Object.create(null);
  if (typeof header !== "string" || !header) { return out; }
  header.split(";").forEach(function (pair) {
    const idx = pair.indexOf("=");
    if (idx <= 0) { return; }
    const k = pair.slice(0, idx).trim();
    const v = pair.slice(idx + 1).trim();
    if (k && k !== "__proto__" && k !== "constructor" && k !== "prototype") {
      out[k] = v;
    }
  });
  return out;
}

function requestBody(req) {
  const contentLength = Number(req && req.headers && req.headers["content-length"]);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return { __tooLarge: true };
  }
  if (Buffer.isBuffer(req.body)) {
    if (req.body.length > MAX_BODY_BYTES) { return { __tooLarge: true }; }
    try {
      const parsed = JSON.parse(req.body.toString("utf8"));
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
    } catch (error) { return null; }
  }
  if (req.body && typeof req.body === "object") {
    if (Array.isArray(req.body)) { return null; }
    try {
      if (Buffer.byteLength(JSON.stringify(req.body), "utf8") > MAX_BODY_BYTES) {
        return { __tooLarge: true };
      }
    } catch (error) {
      return null;
    }
    return req.body;
  }
  if (typeof req.body === "string") {
    if (Buffer.byteLength(req.body, "utf8") > MAX_BODY_BYTES) {
      return { __tooLarge: true };
    }
    try {
      const parsed = JSON.parse(req.body);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
    } catch (error) { return null; }
  }
  return null;
}

function hashAdminPassword(password, saltHex) {
  const salt = saltHex || randomBytes(16).toString("hex");
  const derived = scryptSync(String(password || ""), salt, 32, { N: 16384, r: 8, p: 1 }).toString("hex");
  return "scrypt$" + salt + "$" + derived;
}

function verifyAdminPasswordSecret(entered, env) {
  const candidate = String(entered || "");
  if (!candidate || candidate.length > 256) { return false; }

  const storedHash = String((env && env.ADMIN_PASSWORD_HASH) || "").trim();
  if (storedHash) {
    const parts = storedHash.split("$");
    if (parts.length === 3 && parts[0] === "scrypt" && /^[a-f0-9]{16,128}$/i.test(parts[1]) && /^[a-f0-9]{64}$/i.test(parts[2])) {
      try {
        const expected = Buffer.from(parts[2], "hex");
        const actual = scryptSync(candidate, parts[1], 32, { N: 16384, r: 8, p: 1 });
        return actual.length === expected.length && timingSafeEqual(actual, expected);
      } catch (error) {
        return false;
      }
    }
    return false;
  }

  const plainSecret = String((env && env.ADMIN_PASSWORD) || "").trim();
  if (plainSecret) {
    const a = createHash("sha256").update(candidate).digest();
    const b = createHash("sha256").update(plainSecret).digest();
    return timingSafeEqual(a, b);
  }

  return false;
}

function getSigningKey(env) {
  const explicit = String((env && env.ADMIN_SESSION_SECRET) || "").trim();
  if (explicit.length >= 32) {
    return createHash("sha256").update("cc-admin-session-v1:" + explicit).digest();
  }
  const fallbackMaterial = String((env && (env.ADMIN_PASSWORD_HASH || env.ADMIN_PASSWORD)) || "").trim();
  if (!fallbackMaterial) { return null; }
  return createHash("sha256").update("cc-admin-session-derived-v1:" + fallbackMaterial).digest();
}

function signSessionToken(nowMs, env) {
  const key = getSigningKey(env);
  if (!key) { return ""; }
  const exp = nowMs + SESSION_TTL_MS;
  const nonce = randomBytes(12).toString("hex");
  const payload = "v1." + String(exp) + "." + nonce;
  const sig = createHmac("sha256", key).update(payload).digest("base64url");
  return payload + "." + sig;
}

function verifySessionToken(token, nowMs, env) {
  const key = getSigningKey(env);
  if (!key || typeof token !== "string") { return false; }
  const parts = token.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") { return false; }
  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || exp <= nowMs) { return false; }
  const payload = parts.slice(0, 3).join(".");
  const expectedSig = createHmac("sha256", key).update(payload).digest("base64url");
  const a = Buffer.from(parts[3]);
  const b = Buffer.from(expectedSig);
  return a.length === b.length && timingSafeEqual(a, b);
}

function formatCookie(value, maxAgeSec, secure) {
  const parts = [
    SESSION_COOKIE_NAME + "=" + value,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    "Max-Age=" + String(maxAgeSec)
  ];
  if (secure) { parts.push("Secure"); }
  return parts.join("; ");
}

function createAdminAuthHandler(dependencies) {
  const deps = dependencies || {};
  const getEnv = deps.getEnv || function () { return process.env; };
  const now = deps.now || Date.now;
  const store = deps.attemptsStore || attemptsByClient;

  return async function adminAuthHandler(req, res) {
    const env = getEnv() || {};
    const configured = Boolean(String(env.ADMIN_PASSWORD_HASH || env.ADMIN_PASSWORD || "").trim());
    const secure = isSecureRequest(req);

    if (req.method === "GET") {
      const cookies = parseCookies(req);
      const authenticated = configured && verifySessionToken(cookies[SESSION_COOKIE_NAME], now(), env);
      sendJson(res, 200, { authenticated: authenticated, configured: configured });
      return;
    }

    if (req.method !== "POST") {
      res.setHeader("Allow", "GET, POST");
      sendJson(res, 405, { error: "Use GET or POST." });
      return;
    }

    if (!hasSameOrigin(req)) {
      sendJson(res, 403, { error: "Cross-origin admin authentication requests are rejected." });
      return;
    }

    const payload = requestBody(req);
    if (!payload) {
      sendJson(res, 400, { error: "Invalid request payload." });
      return;
    }
    if (payload.__tooLarge) {
      sendJson(res, 413, { error: "Request payload is too large." });
      return;
    }

    const action = String(payload.action || "login").toLowerCase();
    if (action === "logout") {
      sendJson(res, 200, { ok: true, authenticated: false }, {
        "Set-Cookie": formatCookie("", 0, secure)
      });
      return;
    }

    if (action !== "login") {
      sendJson(res, 400, { error: "Unsupported action." });
      return;
    }

    if (!configured) {
      sendJson(res, 503, {
        ok: false,
        configured: false,
        error: "Server admin credentials are not configured. Set ADMIN_PASSWORD_HASH in Vercel Environment Variables."
      });
      return;
    }

    const clientKey = getClientKey(req);
    const currentMs = now();
    if (store.size >= MAX_TRACKED_CLIENTS) {
      for (const [k, rec] of store.entries()) {
        if (currentMs >= rec.lockUntil && rec.failures < 5) store.delete(k);
      }
      while (store.size >= MAX_TRACKED_CLIENTS) {
        const oldestKey = store.keys().next().value;
        if (oldestKey === undefined) break;
        store.delete(oldestKey);
      }
    }
    const record = store.get(clientKey) || { failures: 0, lockUntil: 0 };
    if (currentMs < record.lockUntil) {
      const waitSec = Math.max(1, Math.ceil((record.lockUntil - currentMs) / 1000));
      sendJson(res, 429, {
        ok: false,
        locked: true,
        waitSec: waitSec,
        error: "Too many failed attempts. Please wait before trying again."
      }, {
        "Retry-After": String(waitSec)
      });
      return;
    }

    const entered = typeof payload.password === "string" ? payload.password : "";
    const ok = verifyAdminPasswordSecret(entered, env);
    if (!ok) {
      record.failures += 1;
      if (record.failures >= 5) {
        const delay = Math.min(MAX_LOCKOUT_MS, BASE_LOCKOUT_MS * Math.pow(2, record.failures - 5));
        record.lockUntil = currentMs + delay;
      }
      store.set(clientKey, record);
      sendJson(res, 401, {
        ok: false,
        locked: currentMs < record.lockUntil,
        waitSec: currentMs < record.lockUntil ? Math.ceil((record.lockUntil - currentMs) / 1000) : 0,
        error: "Password incorrect. Admin access is still locked."
      });
      return;
    }

    store.delete(clientKey);
    const token = signSessionToken(currentMs, env);
    sendJson(res, 200, { ok: true, authenticated: true }, {
      "Set-Cookie": formatCookie(token, Math.floor(SESSION_TTL_MS / 1000), secure)
    });
  };
}

const handler = createAdminAuthHandler();

export default handler;
export {
  createAdminAuthHandler,
  hashAdminPassword,
  signSessionToken,
  verifyAdminPasswordSecret,
  verifySessionToken
};
