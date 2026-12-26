// Studio service worker: makes the app installable and gives it offline shell support.
const CACHE = 'podsets-shell-v4';
const SHELL = [
  './', './index.html', './music_studio.html',
  './manifest.webmanifest', './icon-192.png', './icon-512.png',
];

function isCacheFirstAsset(pathname) {
  return (
    pathname.endsWith('.glb') ||
    pathname.endsWith('.wasm') ||
    pathname.includes('/draco/') ||
    pathname.includes('/models/')
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache-first for heavy static 3D assets (.glb, .wasm, /draco/*, /models/*).
// Network-first for HTML shell & dynamic JSON so updates deploy cleanly.
// Cross-origin requests (YouTube, audio hosts) and media range requests are left to the network.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.headers.has('range')) return;

  if (isCacheFirstAsset(url.pathname)) {
    event.respondWith(
      caches.open(CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          if (cached) return cached;
          return fetch(req).then((res) => {
            if (res && res.ok) {
              cache.put(req, res.clone()).catch(() => {});
            }
            return res;
          });
        })
      )
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});
