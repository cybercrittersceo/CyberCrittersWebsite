# CyberCritters Security & Performance Audit Report

**Target Repository:** `CyberCrittersWebsite` (`https://www.cybercritters.net`)  
**Audit Date:** December 21, 2026  

---

## Executive Summary

A full security, configuration, dependency, and performance audit was completed across the static frontend, Three.js 3D Digital Crib, CritterOS, Service Worker, Vercel configuration, Firestore security rules, and serverless API endpoints. All code-level vulnerabilities, hardening gaps, and non-destructive performance bottlenecks were remediated directly in this archive while preserving all existing visual design, 3D room features, arcade games, CritterOS apps, and blog functionality.

Key outcomes:
- **Client-side admin password hashes eliminated** from `site.js` and `lounge.js` and replaced with a server-side authentication endpoint (`api/admin-auth.mjs`) using salted `scrypt`, constant-time comparisons, exponential lockout, and `HttpOnly; SameSite=Strict; Secure` HMAC-signed session cookies.
- **Serverless API endpoints hardened** (`api/comments.mjs`, `api/gif-search.mjs`, `api/admin-auth.mjs`) against media-allowlist bypasses, concurrent moderation-spam races, oversized payloads, cross-site `Sec-Fetch-Site` abuse, and wildcard `*.vercel.app` origin trust.
- **HTML sanitizers & iframe isolation hardened** (`site.js`, `crib.js`, `pcos.js`, `offline.html`).
- **22.21 MB saved (54.4% reduction)** across 83 optimized PNG/JPEG images and 3D PBR textures with zero dimension changes, plus explicit `width`/`height`/`decoding="async"` attributes added to 43 `<img>` elements to prevent Cumulative Layout Shift (CLS).

---

## 1. Security Vulnerabilities Found & Fixed

### [HIGH-01] Hardcoded Client-Side Admin Password Hash & Static Salt
- **Location:** `site.js` (previously lines 7–106), `lounge.js` (previously lines 4065–4137)
- **Risk:** Both files embedded the same static salt (`cc-admin-v2::`) and single-pass SHA-256 hash (`e7852f702ad9fdad...`) in public client JavaScript. Any visitor could crack the hash offline or set `sessionStorage.cybercritters_blog_admin_unlocked = "true"` directly.
- **Fix Implemented:**
  - Created `api/admin-auth.mjs` implementing server-side authentication (`GET` session check, `POST` login/logout) using Node.js `crypto.scryptSync` (`N=16384, r=8, p=1`), `crypto.timingSafeEqual`, per-client exponential backoff after 5 failures (up to 15 minutes), `Sec-Fetch-Site` + same-origin checks, and HMAC-SHA256 signed `HttpOnly; SameSite=Strict; Secure` cookies (`cc_admin_session`, 4-hour TTL).
  - Removed all hardcoded salts, hashes, and client-side SHA-256 verification routines from `site.js` and `lounge.js`.
  - Updated `site.js`, `lounge.js`, and `crib.js` to authenticate against `/api/admin-auth` and reconcile UI unlock state against the server session cookie on page load and logout.
  - Added unit test suite `tests/admin-auth.test.mjs`.

### [HIGH-02] Comment Media Host Allowlist Bypassed When `OPENAI_API_KEY` Is Unset
- **Location:** `api/comments.mjs` (`moderateComment`, `createComment`, `updateComment`)
- **Risk:** `moderationContent()` — which enforces the trusted `MEDIA_HOSTS` allowlist and 2-image cap — was only called inside the OpenAI branch. When `OPENAI_API_KEY` was unset (fallback mode), comments `<= 1500` characters could embed arbitrary `https://` URLs via `[img:...]` or `[gif:...]`, bypassing server-side validation.
- **Fix Implemented:**
  - `moderationContent()` now executes unconditionally at the start of `moderateComment()`, `createComment()`, and `updateComment()`.
  - Tightened `articleId` validation with `ARTICLE_ID_PATTERN` (`/^[A-Za-z0-9._-]{1,100}$/`).
  - Added regression tests in `tests/comment-moderation.test.mjs`.

### [MEDIUM-01] Comment Moderation Concurrency Race, Payload Size Cap & Cross-Site Fetch Checks
- **Location:** `api/comments.mjs`
- **Risk:** Concurrent requests from the same anonymous UID could race past the pre-moderation rate-limit check before the Firestore transaction wrote `lastModerationAtMs`. Duplicate comments were also checked only after calling OpenAI Moderation, raw string request bodies had no explicit byte cap, and `hasSameOrigin()` ignored `Sec-Fetch-Site`.
- **Fix Implemented:**
  - Added an in-flight per-UID lock (`inFlightByUid`) around moderation + Firestore write in both `createComment()` and `updateComment()`.
  - Added pre-moderation duplicate-fingerprint check (HTTP `409`) to avoid wasted moderation calls.
  - Added a strict `100,000`-byte raw payload limit returning HTTP `413`.
  - Hardened `hasSameOrigin()` to reject cross-site `Sec-Fetch-Site` headers and added `X-Frame-Options: DENY` to API responses.

### [MEDIUM-02] Wildcard `*.vercel.app` Origin Trust & Missing Rate Limiting on GIF Proxy
- **Location:** `api/gif-search.mjs`
- **Risk:** `ALLOWED_BROWSER_ORIGIN_PATTERN` trusted any third-party `*.vercel.app` deployment, allowing external sites hosted on Vercel to consume CyberCritters' `KLIPY_API_KEY`/`GIPHY_API_KEY` quota without rate limiting.
- **Fix Implemented:**
  - Restricted `ALLOWED_BROWSER_ORIGIN_PATTERN` to exact `https://cybercritters.net`, `https://www.cybercritters.net`, and local dev hosts (`localhost` / `127.0.0.1`), with opt-in `ALLOWED_ORIGINS` env support for specific preview URLs.
  - Added `Sec-Fetch-Site` enforcement and per-client sliding-window rate limiting (`60` requests / 60s, returning HTTP `429` with `Retry-After`).
  - Added `X-Frame-Options: DENY` to all responses.

### [MEDIUM-03] Client-Side Sanitizer, Link Validator & Iframe Sandboxing Gaps
- **Location:** `site.js`, `crib.js`, `pcos.js`, `offline.html`
- **Risk:**
  - `site.js` `isSafeUrl()` and `pcos.js` `safeUrl()` allowed `../` path traversal segments and unbounded `data:image/*` base64 strings; sanitized article `<img>` tags in `site.js` lacked `referrerpolicy="no-referrer"`.
  - `crib.js` `isSafeExternalLink()` permitted private/loopback IP URLs (`127.0.0.1`, `169.254.169.254`, `10.x`, `192.168.x`) and embedded `article.html` inside an unsandboxed `<iframe>`.
  - `pcos.js` `WM.dialog()` inserted its `html` argument directly into `innerHTML`.
  - `offline.html` used an inline `onerror="..."` DOM attribute.
- **Fix Implemented:**
  - Blocked `..` path traversal and capped base64 `data:image/*` URLs at 512 KB in `site.js`, `crib.js`, and `pcos.js`.
  - Enforced `loading="lazy"`, `decoding="async"`, and `referrerpolicy="no-referrer"` on external `https://` images in `site.js` `sanitizeNode()`.
  - Blocked private/loopback/link-local hosts in `crib.js` `isSafeExternalLink()` and added `sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"` to `#cribArticleFrame`.
  - Sanitized `WM.dialog()` markup via `<template>` allowlisting only safe formatting tags (`BR`, `B`, `STRONG`, `EM`, `I`, `CODE`, `SPAN`) with all attributes stripped.
  - Replaced inline `onerror` in `offline.html` with a bound `addEventListener("error", ...)`.
  - Stripped control characters and whitespace from GitHub publish tokens in `site.js`.

### [LOW-01] HTTP Security Headers, Secret Hygiene & Service Worker Cache Isolation
- **Location:** `vercel.json`, `sw.js`, `.gitignore`, `.vercelignore`, `.env.example`
- **Fix Implemented:**
  - Upgraded `Strict-Transport-Security` to `max-age=31536000; includeSubDomains; preload`.
  - Added `X-Permitted-Cross-Domain-Policies: none` globally and explicit deny-framing/no-sniff/CSP headers for `/api/(.*)`.
  - Enabled `X-DNS-Prefetch-Control: on` to align with existing `<link rel="preconnect">` hints.
  - Bumped Service Worker caches to `cybercritters-shell-v5` / `cybercritters-runtime-v5` and fixed offline fallback for `/article.html?id=...` so query-string articles never collide and display a wrong cached article.
  - Added `.env.example` and added `.env` / `.env.*` (except `.env.example`) to `.gitignore` and `.vercelignore`.

---

## 2. Performance Optimizations Implemented

| Optimization | Scope | Result |
| --- | --- | --- |
| **3D PBR Texture Optimization** | `textures/*/*.jpg` (20 files) & `models/*/textures/*.jpg` (37 files) | Saved **21.47 MB** (progressive optimized JPEG, metadata stripped; `quality=90` on normal maps `nor_gl`, `quality=83` on diffuse/roughness/ARM/AO maps, exact pixel dimensions preserved) |
| **Site Image Optimization** | `images/*.png`, `images/articles/*.png`, `images/icons/*.png` (16 PNGs, lossless) & 10 JPEGs | Saved **0.73 MB** with zero visual degradation on PNGs |
| **Total Asset Reduction** | 83 image & texture files | **40.84 MB → 18.63 MB (22.21 MB saved / 54.4% smaller)** |
| **CLS Prevention (`width`/`height`)** | All 10 HTML pages (`43` `<img>` tags) | Added explicit intrinsic `width`, `height`, and `decoding="async"` attributes |
| **Cache-Busting Token Updates** | All HTML files referencing `site.js`, `crib.js`, `lounge.js`, `pcos.js` | Updated `?v=<sha256-prefix>` tokens so browsers and CDNs immediately fetch patched scripts |

---

## 3. Dependency & Rules Audit

- **`package.json` / `package-lock.json`:** Single production dependency `firebase-admin: ^13.0.0` (locked at `13.10.0`, with `jsonwebtoken@9.0.3`, `jws@4.0.1`, `protobufjs@7.6.6`, `semver@7.8.6`, `@grpc/grpc-js@1.14.7`, `fast-xml-parser@5.12.1`). All major transitive packages are on current patched branches; run `npm audit` on a Node `>=20` environment after extraction to verify against live advisories.
- **`firestore.rules`:** Verified secure — `comments` allows public reads and denies all direct client `create, update, delete`; `moderators` and `commentRateLimits` deny all client reads and writes.

---

## 4. Remaining Manual Deployment Steps & Follow-Up Items

1. **Rotate Admin Password & Set Vercel Environment Variables (Required):**
   - Because the legacy SHA-256 hash was previously public in client-side JS, **choose a brand-new strong admin password**.
   - Generate a salted `scrypt` hash locally with Node `>=20`:
     ```bash
     node -e "import('./api/admin-auth.mjs').then(m => console.log(m.hashAdminPassword('YOUR_NEW_STRONG_PASSWORD')))"
     ```
   - Set `ADMIN_PASSWORD_HASH` and a 32+ byte random `ADMIN_SESSION_SECRET` in **Vercel → Project Settings → Environment Variables**, then redeploy. (See `.env.example` for all supported variables.)
2. **Restrict Firebase Web API Key in Google Cloud Console:**
   - The Firebase Web `apiKey` in `site.js` (`COMMENTS_REMOTE_CONFIG`) is intentionally public client configuration per Firebase architecture, and Firestore writes are locked down by `firestore.rules`. As defense-in-depth, restrict this key in **Google Cloud Console → APIs & Services → Credentials** to HTTP referrers `https://cybercritters.net/*` and `https://www.cybercritters.net/*` and limit enabled APIs to Identity Toolkit, Secure Token, and Cloud Firestore.
3. **Optional Future CSP Hardening (Breaking-Change Refactor):**
   - `index.html` currently uses 315 inline `on*` event attributes (`onclick`, `onmousedown`, etc.), which require `'unsafe-inline'` in `script-src`. Refactoring those 315 attributes to delegated `data-action` handlers (with full headless Chromium browser-suite verification via `./tests/run.sh`) will allow removing `'unsafe-inline'` from `script-src` completely.
4. **Optional Future Media Transcoding:**
   - Large animated GIFs in `images/articles/` (up to 4.85 MB each, ~19 MB combined) can be converted to looping muted `<video>` (MP4/WebM) or animated WebP using `ffmpeg` to cut article bandwidth by an additional 70–85%.
5. **Run Full Node & Browser Test Suite Locally:**
   ```bash
   npm ci
   node --test tests/admin-auth.test.mjs tests/comment-moderation.test.mjs
   python3 -m http.server 8765 &
   ./tests/run.sh
   ```
