/* WSA CMS PWA — Stage 3 offline support
   Public static assets may be cached for faster repeat visits and offline rendering.
   HTML pages, Supabase auth/database/storage requests, and all cross-origin requests
   remain network-only. Authenticated/member information is never placed in Cache Storage.
*/
const WSA_CACHE_PREFIX = "wsa-static-";
const WSA_CACHE_NAME = "wsa-static-v4";
const WSA_OFFLINE_PAGE = new URL("./offline.html", self.registration.scope).href;

const WSA_PRECACHE = [
  "./offline.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./logo.png",
  "./wsa-mobile.css",
  "./wsa-pwa.js",
  "./wsa-auth.js",
  "./wsa-notifications.js",
  "./wsa-push.js",
  "./notification-center.html",
  "./hero-bg-giants.jpg",
  "./hero-bg-bible-college.jpg"
];

const WSA_STATIC_EXTENSIONS = /\.(?:css|js|mjs|png|jpe?g|gif|webp|svg|ico|woff2?|ttf|otf)$/i;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(WSA_CACHE_NAME);
    // Cache files individually so one optional/missing asset does not fail installation.
    await Promise.all(WSA_PRECACHE.map(async (path) => {
      try {
        const request = new Request(new URL(path, self.registration.scope).href, { cache: "reload" });
        const response = await fetch(request);
        if (response.ok && response.type === "basic") {
          await cache.put(request, response);
        }
      } catch (error) {
        // The offline page and icons are attempted again on the next successful visit.
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(WSA_CACHE_PREFIX) && key !== WSA_CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache or intercept Supabase endpoints or API routes.
  if (/\/(?:auth|rest|storage|functions)\/v1\//i.test(url.pathname) ||
      /\/api(?:\/|$)/i.test(url.pathname)) return;

  // Navigation always goes to the network. When offline, show only the safe offline page.
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        return await fetch(request);
      } catch (error) {
        const offline = await caches.match(WSA_OFFLINE_PAGE);
        return offline || new Response(
          "<!doctype html><html lang='en'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>Offline — WSA</title><body style='font-family:Arial,sans-serif;padding:2rem;background:#FBF7F0;color:#12213E'><h1>You are offline</h1><p>Reconnect to the internet and try again.</p></body></html>",
          { headers: { "Content-Type": "text/html; charset=utf-8" }, status: 503 }
        );
      }
    })());
    return;
  }

  // Cache only same-origin static resources. Use stale-while-revalidate.
  if (WSA_STATIC_EXTENSIONS.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(WSA_CACHE_NAME);
      const cached = await cache.match(request);
      const networkPromise = fetch(request).then((response) => {
        if (response && response.ok && response.type === "basic") {
          cache.put(request, response.clone());
        }
        return response;
      });
      if (cached) {
        event.waitUntil(networkPromise.catch(() => undefined));
        return cached;
      }
      try {
        return await networkPromise;
      } catch (error) {
        return new Response("", { status: 504, statusText: "Offline asset unavailable" });
      }
    })());
  }
});


// Stage 4: receive real Web Push messages. Payloads contain only short, non-sensitive text.
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (_) { data = { body: event.data ? event.data.text() : "You have a new WSA update." }; }
  const title = data.title || "World Shakers Assembly";
  const options = {
    body: data.body || "You have a new church update.",
    icon: "./icons/icon-192.png",
    badge: "./icons/icon-192.png",
    tag: data.tag || "wsa-notification",
    data: { url: data.url || "./dashboard.html" },
    renotify: false
  };
  event.waitUntil(self.registration.showNotification(title, options));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "./dashboard.html", self.registration.scope).href;
  event.waitUntil((async () => {
    const windows = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (client.url.startsWith(self.registration.scope) && "focus" in client) {
        await client.focus();
        if ("navigate" in client && client.url !== target) await client.navigate(target);
        return;
      }
    }
    if (clients.openWindow) await clients.openWindow(target);
  })());
});
