
const CACHE_VERSION = "typing-jobs-pwa-v1.1.3";

const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./app.js",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_VERSION);

      for (const asset of STATIC_ASSETS) {
        try {
          const response = await fetch(asset);

          if (response.ok) {
            await cache.put(asset, response);
          }
        } catch (err) {
          console.warn("Skip caching:", asset, err);
        }
      }

      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter((key) => key !== CACHE_VERSION)
          .map((key) => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;

  if (req.method !== "GET") return;

  const url = new URL(req.url);

  if (url.origin !== self.location.origin) {
    event.respondWith(
      fetch(req).catch(() =>
        new Response("", { status: 503 })
      )
    );
    return;
  }

  // HTML এবং app.js: Network First
  if (
    req.mode === "navigate" ||
    req.destination === "document" ||
    url.pathname.endsWith("/app.js")
  ) {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(req);

          if (response.ok) {
            const cache = await caches.open(CACHE_VERSION);
            await cache.put(req, response.clone());
          }

          return response;
        } catch (err) {
          return (
            await caches.match(req) ||
            await caches.match("./index.html") ||
            new Response("Offline", { status: 503 })
          );
        }
      })()
    );

    return;
  }

  // অন্যান্য ফাইল: Cache First
  event.respondWith(
    (async () => {
      const cached = await caches.match(req);

      if (cached) return cached;

      try {
        const response = await fetch(req);

        if (response.ok) {
          const cache = await caches.open(CACHE_VERSION);
          await cache.put(req, response.clone());
        }

        return response;
      } catch (err) {
        return new Response("", { status: 504 });
      }
    })()
  );
});
