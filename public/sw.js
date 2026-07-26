const CACHE_NAME = "deccandoodle-v2";
const STATIC_ASSETS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/icon.svg"
];

// Install Event - Pre-cache essential app shell files
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((error) => {
        console.warn("Pre-caching warning (some assets might be built dynamically):", error);
      });
    })
  );
  self.skipWaiting();
});

// Activate Event - Clean up stale caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch Event - Stale-While-Revalidate caching with safe media / API bypasses
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // 1. Only intercept GET requests
  if (event.request.method !== "GET") {
    return;
  }

  // 2. Bypass API endpoints completely
  if (url.pathname.includes("/api/")) {
    return;
  }

  // 3. Bypass large video assets (.mp4) to ensure HTTP Range Requests work flawlessly
  if (url.pathname.endsWith(".mp4") || url.pathname.includes("/drawing-in-progress") || url.pathname.includes("/emu-bot-eyes")) {
    return;
  }

  // 4. Stale-While-Revalidate strategy for other static assets
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === "basic") {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache);
            });
          }
          return networkResponse;
        })
        .catch(() => {
          // Fallback gracefully on network error
        });

      return cachedResponse || fetchPromise;
    })
  );
});

