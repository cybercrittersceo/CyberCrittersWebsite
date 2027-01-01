import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createCommentHandler,
  moderationContent,
  moderateComment,
  parseFirebaseServiceAccount,
  validCommentBody
} from "../api/comments.mjs";

function createFakeDatabase() {
  const records = new Map();
  const keyOf = (ref) => ref.collection + "/" + ref.id;
  const snapshot = (ref) => {
    const value = records.get(keyOf(ref));
    return { exists: value !== undefined, data: () => value && structuredClone(value) };
  };
  const database = {
    collection(name) {
      return {
        doc(id) {
          return {
            collection: name,
            id,
            get: async () => snapshot({ collection: name, id })
          };
        }
      };
    },
    async runTransaction(work) {
      const transaction = {
        get: async (ref) => snapshot(ref),
        create(ref, value) {
          const key = keyOf(ref);
          if (records.has(key)) { throw new Error("already exists"); }
          records.set(key, structuredClone(value));
        },
        set(ref, value) { records.set(keyOf(ref), structuredClone(value)); },
        update(ref, value) {
          const key = keyOf(ref);
          records.set(key, Object.assign({}, records.get(key), structuredClone(value)));
        },
        delete(ref) { records.delete(keyOf(ref)); }
      };
      return work(transaction);
    }
  };
  return { database, records };
}

function responseStub() {
  return {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(value) { this.body = JSON.parse(value); }
  };
}

function makeHandler({
  database,
  moderate = async () => ({ allowed: true }),
  now = () => 100000,
  uid = "anonymous-reader"
} = {}) {
  return createCommentHandler({
    getDatabase: async () => database,
    verifyToken: async () => ({
      uid,
      firebase: { sign_in_provider: "anonymous" }
    }),
    moderate,
    now
  });
}

function request(payload, method = "POST") {
  return {
    method,
    headers: { authorization: "Bearer test-token", host: "example.test", origin: "https://example.test" },
    body: payload
  };
}

test("comment body limits retain the supported compact photo format", () => {
  assert.equal(validCommentBody("A short, friendly comment."), true);
  assert.equal(validCommentBody("x".repeat(1501)), false);
  assert.equal(validCommentBody("Caption\n[pic:data:image/webp;base64,AAAA]"), true);
  assert.equal(validCommentBody("x".repeat(1601) + "\n[pic:data:image/webp;base64,AAAA]"), false);
});

test("Firebase service accounts accept JSON and base64 JSON with escaped private-key newlines", () => {
  const credentials = {
    project_id: "test-project",
    client_email: "service@example.test",
    private_key: "line one\\nline two"
  };
  const json = JSON.stringify(credentials);

  assert.equal(parseFirebaseServiceAccount(json).private_key, "line one\nline two");
  assert.equal(
    parseFirebaseServiceAccount(Buffer.from(json).toString("base64")).private_key,
    "line one\nline two"
  );
  assert.throws(() => parseFirebaseServiceAccount("not-json-or-base64"), /valid JSON or base64/);
});

test("the server rejects obvious repeated and link-heavy spam", async () => {
  const { database, records } = createFakeDatabase();
  const handler = makeHandler({ database });
  const repeated = responseStub();
  await handler(request({
    action: "create",
    id: "comment-123",
    articleId: "article-1",
    author: "CuriousOtter42",
    body: "buy now buy now buy now buy now buy now"
  }), repeated);
  assert.equal(repeated.statusCode, 422);

  const linkHeavy = responseStub();
  await handler(request({
    action: "create",
    id: "comment-456",
    articleId: "article-1",
    author: "CuriousOtter42",
    body: "https://a.example https://b.example https://c.example https://d.example"
  }), linkHeavy);
  assert.equal(linkHeavy.statusCode, 422);
  assert.equal(records.has("comments/comment-123"), false);
  assert.equal(records.has("comments/comment-456"), false);
});

test("moderation receives comment text and supported attached media only", () => {
  const input = moderationContent("CuriousOtter42", "A nice post.\n[gif:https://upload.wikimedia.org/picture.gif]");
  assert.equal(input[0].text, "CuriousOtter42\nA nice post.");
  assert.deepEqual(input[1], {
    type: "image_url",
    image_url: { url: "https://upload.wikimedia.org/picture.gif" }
  });
  assert.throws(
    () => moderationContent("Reader", "[img:https://untrusted.example/pixel.png]"),
    /could not be checked/
  );
});

test("OpenAI moderation rejects flagged results and surfaces provider failures", async () => {
  const flagged = await moderateComment("Reader", "text", {
    apiKey: "test-key",
    fetch: async () => ({
      ok: true,
      json: async () => ({
        results: [{
          flagged: true,
          categories: { hate: true, "hate/threatening": false }
        }]
      })
    })
  });
  assert.deepEqual(flagged, { allowed: false });

  await assert.rejects(
    () => moderateComment("Reader", "text", {
      apiKey: "test-key",
      fetch: async () => ({ ok: false })
    }),
    /could not check/
  );
});

test("moderation falls back to local spam filtering when no API key is configured", async () => {
  assert.deepEqual(
    await moderateComment("Reader", "A friendly comment.", { apiKey: "" }),
    { allowed: true }
  );
  assert.deepEqual(
    await moderateComment("Reader", "Buy now for free bitcoin.", { apiKey: "" }),
    { allowed: false }
  );
  assert.deepEqual(
    await moderateComment("Reader", "buy now buy now buy now buy now buy now", { apiKey: "" }),
    { allowed: false }
  );
});

test("ordinary comments pass when only unrelated moderation categories are flagged", async () => {
  const result = await moderateComment("Reader", "A friendly comment.", {
    apiKey: "test-key",
    fetch: async () => ({
      ok: true,
      json: async () => ({
        results: [{
          flagged: true,
          categories: { hate: false, harassment: false, sexual: true }
        }]
      })
    })
  });
  assert.deepEqual(result, { allowed: true });
});

test("the server writes only after moderation and enforces per-identity rate limits", async () => {
  const { database, records } = createFakeDatabase();
  let timestamp = 100000;
  let moderationCalls = 0;
  const handler = makeHandler({
    database,
    now: () => timestamp,
    moderate: async () => {
      moderationCalls += 1;
      return { allowed: true };
    }
  });
  const res = responseStub();

  await handler(request(JSON.stringify({
    action: "create",
    id: "comment-123",
    articleId: "article-1",
    author: "CuriousOtter42",
    body: "A friendly comment."
  })), res);
  assert.equal(res.statusCode, 201);
  assert.equal(records.get("comments/comment-123").authorKey, "anonymous-reader");
  assert.equal(moderationCalls, 1);

  const limited = responseStub();
  await handler(request({
    action: "create",
    id: "comment-456",
    articleId: "article-1",
    author: "CuriousOtter42",
    body: "Another comment."
  }), limited);
  assert.equal(limited.statusCode, 429);
  assert.equal(moderationCalls, 1);

  timestamp += 25000;
  const duplicate = responseStub();
  await handler(request({
    action: "create",
    id: "comment-789",
    articleId: "article-1",
    author: "CuriousOtter42",
    body: "A friendly comment."
  }), duplicate);
  assert.equal(duplicate.statusCode, 409);
});

test("flagged content and missing credentials fail closed without a Firestore write", async () => {
  const { database, records } = createFakeDatabase();
  let timestamp = 100000;
  const blocked = responseStub();
  await makeHandler({
    database,
    now: () => timestamp,
    moderate: async () => ({ allowed: false })
  })(
    request({
      action: "create",
      id: "comment-123",
      articleId: "article-1",
      author: "CuriousOtter42",
      body: "comment rejected by moderation"
    }),
    blocked
  );
  assert.equal(blocked.statusCode, 422);
  assert.equal(records.has("comments/comment-123"), false);

  timestamp += 25000;
  const unavailable = responseStub();
  const previousErrorLogger = console.error;
  console.error = () => {};
  try {
    await makeHandler({
    database,
    now: () => timestamp,
    moderate: async () => { throw new Error("provider unavailable"); }
    })(
    request({
      action: "create",
      id: "comment-456",
      articleId: "article-1",
      author: "CuriousOtter42",
      body: "comment requiring moderation"
    }),
    unavailable
    );
  } finally {
    console.error = previousErrorLogger;
  }
  assert.equal(unavailable.statusCode, 503);
  assert.equal(records.has("comments/comment-456"), false);
});

test("a failed moderation attempt does not rate-limit a later valid comment", async () => {
  const { database, records } = createFakeDatabase();
  let moderationAvailable = false;
  const handler = makeHandler({
    database,
    moderate: async () => {
      if (!moderationAvailable) { throw new Error("provider unavailable"); }
      return { allowed: true };
    }
  });

  const previousErrorLogger = console.error;
  const loggedErrors = [];
  console.error = (...args) => loggedErrors.push(args);
  try {
    const unavailable = responseStub();
    await handler(request({
      action: "create",
      id: "comment-123",
      articleId: "article-1",
      author: "CuriousOtter42",
      body: "A friendly comment."
    }), unavailable);
    assert.equal(unavailable.statusCode, 503);
    assert.equal(records.has("commentRateLimits/anonymous-reader"), false);
    assert.equal(loggedErrors[0][1], "provider unavailable");
    assert.match(loggedErrors[0][2], /provider unavailable/);

    moderationAvailable = true;
    const retry = responseStub();
    await handler(request({
      action: "create",
      id: "comment-456",
      articleId: "article-1",
      author: "CuriousOtter42",
      body: "A friendly follow-up."
    }), retry);
    assert.equal(retry.statusCode, 201);
    assert.equal(records.has("comments/comment-456"), true);
  } finally {
    console.error = previousErrorLogger;
  }
});

test("edits are screened and only authors or moderators can delete", async () => {
  const { database, records } = createFakeDatabase();
  records.set("comments/comment-123", {
    articleId: "article-1",
    author: "CuriousOtter42",
    authorKey: "anonymous-reader",
    body: "Original words.",
    isoDate: "2026-01-01T00:00:00.000Z"
  });
  const authorHandler = makeHandler({ database, now: () => 200000 });

  const edit = responseStub();
  await authorHandler(request({
    action: "update",
    id: "comment-123",
    body: "Updated words."
  }), edit);
  assert.equal(edit.statusCode, 200);
  assert.equal(records.get("comments/comment-123").body, "Updated words.");
  assert.equal(records.get("comments/comment-123").articleId, "article-1");

  const unauthorized = responseStub();
  await makeHandler({ database, uid: "another-reader" })(request({
    action: "delete",
    id: "comment-123"
  }), unauthorized);
  assert.equal(unauthorized.statusCode, 403);

  records.set("moderators/moderator-reader", { name: "Moderator" });
  const moderatorDelete = responseStub();
  await makeHandler({ database, uid: "moderator-reader" })(request({
    action: "delete",
    id: "comment-123"
  }), moderatorDelete);
  assert.equal(moderatorDelete.statusCode, 200);
  assert.equal(records.has("comments/comment-123"), false);
});

test("edits share the per-identity rate limit so they cannot flood moderation", async () => {
  const { database, records } = createFakeDatabase();
  records.set("comments/comment-123", {
    articleId: "article-1",
    author: "CuriousOtter42",
    authorKey: "anonymous-reader",
    body: "Original words.",
    isoDate: "2026-01-01T00:00:00.000Z"
  });
  let timestamp = 300000;
  let moderationCalls = 0;
  const handler = makeHandler({
    database,
    now: () => timestamp,
    moderate: async () => {
      moderationCalls += 1;
      return { allowed: true };
    }
  });

  const first = responseStub();
  await handler(request({ action: "update", id: "comment-123", body: "First edit." }), first);
  assert.equal(first.statusCode, 200);
  assert.equal(moderationCalls, 1);

  const second = responseStub();
  await handler(request({ action: "update", id: "comment-123", body: "Second edit." }), second);
  assert.equal(second.statusCode, 429);
  assert.equal(moderationCalls, 1);
  assert.equal(records.get("comments/comment-123").body, "First edit.");

  const create = responseStub();
  await handler(request({
    action: "create",
    id: "comment-456",
    articleId: "article-1",
    author: "CuriousOtter42",
    body: "A brand new comment."
  }), create);
  assert.equal(create.statusCode, 429);

  timestamp += 25000;
  const later = responseStub();
  await handler(request({ action: "update", id: "comment-123", body: "Later edit." }), later);
  assert.equal(later.statusCode, 200);
  assert.equal(moderationCalls, 2);
});

test("Firestore rules deny all direct client writes", () => {
  const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
  assert.match(rules, /allow create, update, delete: if false;/);
  assert.match(rules, /allow read: if true;/);
});

test("untrusted media attachments are rejected even when OPENAI_API_KEY is unset", async () => {
  await assert.rejects(
    () => moderateComment("Reader", "Look\n[img:https://evil-tracker.example/pixel.png]", { apiKey: "" }),
    /could not be checked/
  );
  const { database, records } = createFakeDatabase();
  const handler = makeHandler({ database });
  const res = responseStub();
  await handler(request({
    action: "create",
    id: "comment-untrusted-1",
    articleId: "article-1",
    author: "CuriousOtter42",
    body: "Hello\n[img:https://evil-tracker.example/pixel.png]"
  }), res);
  assert.equal(res.statusCode, 400);
  assert.equal(records.has("comments/comment-untrusted-1"), false);
});

test("oversized raw payloads and cross-site Sec-Fetch-Site headers are rejected", async () => {
  const { database } = createFakeDatabase();
  const handler = makeHandler({ database });

  const huge = responseStub();
  await handler(request("x".repeat(100005)), huge);
  assert.equal(huge.statusCode, 413);

  const hugeObj = responseStub();
  await handler(request({ action: "create", id: "comment-huge-1", articleId: "article-1", author: "Reader", body: "a".repeat(100005) }), hugeObj);
  assert.equal(hugeObj.statusCode, 413);

  const crossSite = responseStub();
  await handler({
    method: "POST",
    headers: {
      authorization: "Bearer test-token",
      host: "example.test",
      "sec-fetch-site": "cross-site"
    },
    body: { action: "create", id: "comment-999", articleId: "article-1", author: "Reader", body: "Hi" }
  }, crossSite);
  assert.equal(crossSite.statusCode, 403);
});
