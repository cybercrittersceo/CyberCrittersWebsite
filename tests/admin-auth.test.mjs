import test from "node:test";
import assert from "node:assert/strict";
import {
  createAdminAuthHandler,
  hashAdminPassword,
  verifyAdminPasswordSecret,
  verifySessionToken
} from "../api/admin-auth.mjs";

function responseStub() {
  return {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(value) { this.body = JSON.parse(value); }
  };
}

function makeReq({ method = "POST", body = null, headers = {} } = {}) {
  return {
    method,
    headers: Object.assign(
      { host: "www.cybercritters.net", origin: "https://www.cybercritters.net", "x-forwarded-proto": "https" },
      headers
    ),
    body
  };
}

test("scrypt password hashing and verification work securely", () => {
  const hash = hashAdminPassword("Correct-Horse-Battery-Staple-2026!");
  assert.match(hash, /^scrypt\$[a-f0-9]{32}\$[a-f0-9]{64}$/);
  assert.equal(verifyAdminPasswordSecret("Correct-Horse-Battery-Staple-2026!", { ADMIN_PASSWORD_HASH: hash }), true);
  assert.equal(verifyAdminPasswordSecret("wrong-password", { ADMIN_PASSWORD_HASH: hash }), false);
  assert.equal(verifyAdminPasswordSecret("", { ADMIN_PASSWORD_HASH: hash }), false);
});

test("admin-auth login issues HttpOnly Secure Strict cookie and verifies GET session", async () => {
  const hash = hashAdminPassword("S3cur3-P@ssword!");
  const env = { ADMIN_PASSWORD_HASH: hash, ADMIN_SESSION_SECRET: "a".repeat(64) };
  let nowMs = 1_700_000_000_000;
  const handler = createAdminAuthHandler({ getEnv: () => env, now: () => nowMs, attemptsStore: new Map() });

  const loginRes = responseStub();
  await handler(makeReq({ body: { action: "login", password: "S3cur3-P@ssword!" } }), loginRes);
  assert.equal(loginRes.statusCode, 200);
  assert.equal(loginRes.body.ok, true);
  const setCookie = loginRes.headers["Set-Cookie"];
  assert.match(setCookie, /cc_admin_session=v1\./);
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Strict/);
  assert.match(setCookie, /Secure/);

  const cookieToken = setCookie.split(";")[0];
  assert.equal(verifySessionToken(cookieToken.split("=")[1], nowMs + 1000, env), true);

  const checkRes = responseStub();
  await handler(makeReq({ method: "GET", headers: { cookie: cookieToken } }), checkRes);
  assert.equal(checkRes.statusCode, 200);
  assert.equal(checkRes.body.authenticated, true);

  const logoutRes = responseStub();
  await handler(makeReq({ body: { action: "logout" } }), logoutRes);
  assert.equal(logoutRes.statusCode, 200);
  assert.match(logoutRes.headers["Set-Cookie"], /Max-Age=0/);
});

test("admin-auth enforces exponential lockout and rejects cross-origin requests", async () => {
  const env = { ADMIN_PASSWORD_HASH: hashAdminPassword("real-secret"), ADMIN_SESSION_SECRET: "b".repeat(64) };
  const store = new Map();
  let nowMs = 500000;
  const handler = createAdminAuthHandler({ getEnv: () => env, now: () => nowMs, attemptsStore: store });

  const crossOrigin = responseStub();
  await handler(makeReq({ headers: { origin: "https://evil.example" }, body: { action: "login", password: "real-secret" } }), crossOrigin);
  assert.equal(crossOrigin.statusCode, 403);

  for (let i = 0; i < 5; i += 1) {
    const failRes = responseStub();
    await handler(makeReq({ body: { action: "login", password: "nope" } }), failRes);
    assert.equal(failRes.statusCode, 401);
  }
  const lockedRes = responseStub();
  await handler(makeReq({ body: { action: "login", password: "real-secret" } }), lockedRes);
  assert.equal(lockedRes.statusCode, 429);
  assert.equal(lockedRes.body.locked, true);
});
