/* Profile Log service worker: lets the app open offline.
   Caches only the app's own files. Never touches your data or the reminder script. */
const CACHE = 'profile-log-v3';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Network first, so updates you upload show up; fall back to the cached copy when offline.
  // Always ask the server for the newest copy (skips the browser's 10-minute cache on GitHub Pages).
  const fresh = req.mode === 'navigate'
    ? fetch(req.url, {cache: 'no-cache', credentials: 'same-origin'})
    : fetch(req, {cache: 'no-cache'});
  e.respondWith(
    fresh.then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, {ignoreSearch: true}).then(r => r || caches.match('./index.html')))
  );
});
