// Buildogram.store Service Worker — strict safety policy (docs/PWA.md)
// - Caches ONLY allowlisted static assets, public catalog SVGs, and offline fallback.
// - NEVER caches API calls, auth, RSC payloads, live prices, cart, checkout, orders, quotes, or ops.
// - NEVER auto-replays commercial writes in the background.

const SW_VERSION = "bg-store-v1";
const STATIC_CACHE = `${SW_VERSION}-static`;
const IMG_CACHE = `${SW_VERSION}-img`;

const PRECACHE_URLS = [
  "/offline.html",
  "/icons/icon-mark.svg",
  "/brand/logo-main.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS)),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => !k.startsWith(SW_VERSION))
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

function isSensitiveOrDynamicPath(pathname) {
  return (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/ops") ||
    pathname.startsWith("/orders") ||
    pathname.startsWith("/quotes") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/cart") ||
    pathname.startsWith("/account") ||
    pathname.startsWith("/sites") ||
    pathname.startsWith("/documents") ||
    pathname.startsWith("/auth")
  );
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never cache RSC payloads or private/dynamic routes
  if (
    req.headers.get("RSC") === "1" ||
    url.searchParams.has("_rsc") ||
    isSensitiveOrDynamicPath(url.pathname)
  ) {
    return;
  }

  // Allowlisted public catalog images (bounded cache)
  if (url.pathname.startsWith("/catalog/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.open(IMG_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        const res = await fetch(req);
        if (res.ok) {
          cache.put(req, res.clone());
        }
        return res;
      }),
    );
    return;
  }

  // Immutable Next.js static bundles
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        const res = await fetch(req);
        if (res.ok) {
          cache.put(req, res.clone());
        }
        return res;
      }),
    );
    return;
  }

  // HTML navigations: network first, fallback to self-contained offline page
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(async () => {
        const cache = await caches.open(STATIC_CACHE);
        return (await cache.match("/offline.html")) || Response.error();
      }),
    );
  }
});
