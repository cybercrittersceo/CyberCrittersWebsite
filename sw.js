/* CyberCritters Service Worker — PWA & Android Trusted Web Activity support */
const SHELL_CACHE = "cybercritters-shell-v3";
const RUNTIME_CACHE = "cybercritters-runtime-v3";
const OFFLINE_URL = "/offline.html";

const PRECACHE_URLS = [
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/images/cyber-logo.png",
  "/images/icons/icon-192.png",
  "/images/icons/icon-maskable-192.png",
  "/crib.css",
  "/pcos.css",
  "/styles.css"
];

const LARGE_MEDIA_PATTERN = /\.(glb|gltf|bin|hdr|exr|mp3|ogg|wav|mp4|webm)$/i;
const BYPASS_PATH_PREFIXES = ["/_vercel/", "/.well-known/", "/article-editor", "/api/"];

function isCacheableResponse(response) {
  if (!response || !response.ok || response.type !== "basic") return false;
  const cc = (response.headers.get("cache-control") || "").toLowerCase();
  return !cc.includes("no-store") && !cc.includes("private");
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
            const copy = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches
            .match(request, { ignoreSearch: true })
            .then((cached) => cached || caches.match(OFFLINE_URL))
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
            const copy = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Core CSS/JS/icons: stale-while-revalidate for fast repeat launches
  if (/\.(css|js|png|jpg|jpeg|webp|svg|ico|woff2?)$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && response.ok && response.type === "basic") {
              const copy = response.clone();
              caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
  }
});
