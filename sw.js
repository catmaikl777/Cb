const CACHE = 'blockforge-v1';
const ASSETS = [
  './',
  './index.html',
  './css/app.css',
  './assets/icon.svg',
  './js/main.js',
  './js/ui.js',
  './js/util.js',
  './js/defs.js',
  './js/compiler.js',
  './js/storage.js',
  './js/templates.js',
  './js/scene-editor.js',
  './js/block-editor.js',
  './js/assets-view.js',
  './js/settings-view.js',
  './js/player.js',
  './runtime.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.location.origin)) return;
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
