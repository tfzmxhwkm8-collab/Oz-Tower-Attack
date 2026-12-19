// Scope each cache to this game, including when served under a Pages subpath.
const prefix = "oz-tower-" + self.registration.scope;
const cacheName = prefix + "v1";
const files = ["./", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];
const urls = files.map(file => new URL(file, self.registration.scope).href);
self.addEventListener("install", event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(urls)));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  url.search = "";
  if (url.href === urls[0]+"index.html") url.href = urls[0];
  if (!urls.includes(url.href)) return;
  // Prefer the latest game online. Fall back to the last complete copy offline.
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    let response;
    try {
      response = await fetch(request);
      if (response.ok) {
        await cache.put(url.href, response.clone()).catch(() => {});
        return response;
      }
    } catch {}
    return await cache.match(url.href) || response || Response.error();
  })());
});
