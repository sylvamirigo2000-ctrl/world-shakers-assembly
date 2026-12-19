/* WSA CMS PWA service worker — Stage 1
   Deliberately does not cache authenticated pages, Supabase data, or API responses.
*/
const CACHE_NAME = "wsa-pwa-shell-v1";
const OFFLINE_URL = "./offline.html";
const SHELL_FILES = [
  "./offline.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith("wsa-pwa-shell-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// Only cache the small, versioned PWA shell. Never intercept Supabase/API calls.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes("/rest/v1/") ||
      url.pathname.includes("/auth/v1/") ||
      url.pathname.includes("/storage/v1/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cached = await caches.match(OFFLINE_URL);
        return cached || new Response(
          "<!doctype html><html lang='en'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>Offline — WSA</title><body style='font-family:Arial,sans-serif;padding:2rem;background:#FBF7F0;color:#12213E'><h1>You are offline</h1><p>Please reconnect to the internet and try again.</p></body></html>",
          { headers: { "Content-Type": "text/html; charset=utf-8" } }
        );
      })
    );
    return;
  }

  // Cache only the generated app icons and manifest; all other resources stay network-first.
  if (/\/icons\/(icon-192|icon-512|icon-maskable-512|apple-touch-icon)\.png$/.test(url.pathname) ||
      url.pathname.endsWith("/manifest.webmanifest")) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request))
    );
  }
});
