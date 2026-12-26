const CACHE = "nomena-assets-v2";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(
  caches.delete("nomena-v1").then(() => self.clients.claim())
));
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin ||
      !url.pathname.startsWith("/NOMENA/_next/static/") || url.search ||
      !["font","script","style"].includes(request.destination) ||
      request.headers.has("authorization")) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
    const res = await fetch(request);
    if (res.ok && !res.redirected && !res.headers.has("content-disposition") &&
        !/private|no-store/i.test(res.headers.get("cache-control") || "")) {
      await cache.put(request,res.clone()).catch(()=>{});
    }
    return res;
  })());
});
