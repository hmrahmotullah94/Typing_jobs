const CACHE_VERSION = "typing-jobs-pwa-v1.0.0";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./app.js",
  "./manifest.json",
  "./logo.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(async (cache) => {
      for (const asset of STATIC_ASSETS) {
        try {
          await cache.add(asset);
        } catch (err) {
          // কোনো ফাইল অনুপস্থিত থাকলে পুরো install আটকে না রাখুন
          console.warn("Skip caching asset:", asset, err);
        }
      }
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_VERSION)
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // বাইরের API বা RSS ফিড হলে নেটওয়ার্কে পাঠান
  if (url.origin !== self.location.origin) {
    event.respondWith(
      fetch(req).catch(() => new Response("", { status: 503, statusText: "Offline" }))
    );
    return;
  }

  // HTML নেভিগেশন রিকোয়েস্ট: Network First, Offline Fallback to Cache
  if (req.mode === "navigate" || req.destination === "document") {
    event.respondWith(
      fetch(req)
        .then((networkRes) => {
          if (networkRes && networkRes.ok) {
            const clone = networkRes.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put("./index.html", clone));
          }
          return networkRes;
        })
        .catch(async () => {
          const cachedIndex = await caches.match("./index.html");
          return cachedIndex || caches.match("./");
        })
    );
    return;
  }

  // Same-origin স্ট্যাটিক ফাইল: Cache First, then Network
  event.respondWith(
    caches.match(req).then((cachedRes) => {
      if (cachedRes) return cachedRes;

      return fetch(req)
        .then((networkRes) => {
          if (networkRes && networkRes.ok) {
            const clone = networkRes.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(req, clone));
          }
          return networkRes;
        })
        .catch(() => new Response("", { status: 504, statusText: "Offline" }));
    })
  );
});
