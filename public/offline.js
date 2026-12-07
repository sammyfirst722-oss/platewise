/* global self, caches, clients, location */
const CACHE = "platewise-offline-v2";
const paths = ["/", "/foods.json", "/manifest.webmanifest", "/meal-photo.webp", "/platewise.png", "/platewise-192.png", "/platewise-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(paths);
    const shell = await cache.match("/");
    const html = await shell.text();
    const assets = [...new Set(Array.from(html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g), (match) => match[1]))];
    await cache.addAll(assets);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys
    .filter((key) => key.startsWith("platewise-offline-") && key !== CACHE)
    .map((key) => caches.delete(key)))).then(() => clients.claim()));
});

function isAsset(url) {
  return url.origin === location.origin && (
    paths.includes(url.pathname) || url.pathname.startsWith("/_next/static/") || url.pathname === "/_next/image"
  );
}

self.addEventListener("message", (event) => {
  if (!Array.isArray(event.data?.assets)) return;
  const assets = event.data.assets.filter((asset) => typeof asset === "string" && isAsset(new URL(asset, location.origin)));
  event.waitUntil(caches.open(CACHE).then((cache) => Promise.allSettled(assets.map((asset) => cache.add(asset)))));
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || !isAsset(url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.ok && response.type === "basic") await cache.put(request, response.clone());
      return response;
    } catch {
      return await cache.match(request, { ignoreSearch: true }) ?? Response.error();
    }
  })());
});
