/* CyberCritters Service Worker — PWA & Android Trusted Web Activity support */
const SHELL_CACHE = "cybercritters-shell-v11";
const RUNTIME_CACHE = "cybercritters-runtime-v11";
const RUNTIME_MAX_ENTRIES = 80;
const OFFLINE_URL = "/offline.html";

const PRECACHE_URLS = [
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/images/cyber-logo.png",
  "/images/icons/icon-192.png",
  "/images/icons/icon-maskable-192.png",
  "/crib.min.css",
  "/pcos.min.css",
  "/styles.min.css",
  "/inline-styles.min.css"
];

const LARGE_MEDIA_PATTERN = /\.(glb|gltf|bin|hdr|exr|mp3|ogg|wav|mp4|webm)$/i;
const BYPASS_PATH_PREFIXES = ["/_vercel/", "/.well-known/", "/article-editor", "/api/"];

function isCacheableResponse(response) {
  if (!response || !response.ok || response.type !== "basic") return false;
  const cc = (response.headers.get("cache-control") || "").toLowerCase();
  return !cc.includes("no-store") && !cc.includes("private");
}

// Assets are cache-busted with ?v= tokens, so every deploy would otherwise leave
// the previous copy of each script, stylesheet and image behind forever. Keep
// only the newest version of each path and cap the total entry count.
function putRuntime(request, response) {
  const url = new URL(request.url);
  return caches.open(RUNTIME_CACHE).then((cache) =>
    cache
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            const keyUrl = new URL(key.url);
            return keyUrl.pathname === url.pathname && keyUrl.search !== url.search
              ? cache.delete(key)
              : undefined;
          })
        )
      )
      .then(() => cache.put(request, response))
      .then(() => cache.keys())
      .then((keys) =>
        Promise.all(
          keys
            .slice(0, Math.max(0, keys.length - RUNTIME_MAX_ENTRIES))
            .map((key) => cache.delete(key))
        )
      )
  ).catch(() => undefined);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          fetch(new Request(url, { cache: "reload" }))
            .then((response) => {
              if (response && response.ok) {
                return cache.put(url, response);
              }
              return undefined;
            })
            .catch(() => undefined)
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  const allowed = new Set([SHELL_CACHE, RUNTIME_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => (allowed.has(key) ? undefined : caches.delete(key)))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }
  if (BYPASS_PATH_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
    return;
  }

  // Page navigations: network-first with cached page fallback, then offline.html
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (isCacheableResponse(response)) {
            event.waitUntil(putRuntime(request, response.clone()));
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then((exact) => {
            if (exact) return exact;
            if (url.pathname.endsWith("/article.html")) {
              return caches.match(OFFLINE_URL);
            }
            return caches
              .match(request, { ignoreSearch: true })
              .then((cached) => cached || caches.match(OFFLINE_URL));
          })
        )
    );
    return;
  }

  // Never bloat mobile cache quota with large 3D models / HDRIs / audio; let HTTP cache handle them
  if (LARGE_MEDIA_PATTERN.test(url.pathname)) {
    return;
  }

  // Dynamic JSON feeds (articles, tips): network-first so new posts show up immediately
  if (url.pathname.endsWith(".json")) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (isCacheableResponse(response)) {
            event.waitUntil(putRuntime(request, response.clone()));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Core CSS/JS/icons: cache-first for versioned (?v=) immutable assets to avoid
  // redundant network fetches on repeat visits; stale-while-revalidate otherwise.
  if (/\.(css|js|png|jpg|jpeg|webp|svg|ico|woff2?)$/i.test(url.pathname)) {
    if (url.searchParams.has("v")) {
      event.respondWith(
        caches.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request).then((response) => {
            if (isCacheableResponse(response)) {
              event.waitUntil(putRuntime(request, response.clone()));
            }
            return response;
          });
        })
      );
      return;
    }
    // Start the revalidation synchronously so waitUntil is registered while the
    // event is still active, even when the cached copy answers first.
    const networkFetch = fetch(request);
    event.waitUntil(
      networkFetch
        .then((response) => (isCacheableResponse(response) ? putRuntime(request, response.clone()) : undefined))
        .catch(() => undefined)
    );
    event.respondWith(
      caches.match(request).then((cached) => cached || networkFetch)
    );
  }
});
