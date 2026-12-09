// Gestus service worker: app shell offline, tracking model cached after first use.
const VERSION = 'gestus-v173';
const SHELL = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest',
  'js/app.js', 'js/i18n.js', 'js/process.js', 'js/solver.js', 'js/viewer.js', 'js/sample.js', 'js/store.js', 'js/face.js', 'js/hands.js', 'js/samples.js', 'js/edit.js', 'js/timeline.js', 'js/track2d.js', 'js/twocam.js', 'js/face3d.js', 'js/glb.js', 'js/charrig.js', 'js/charview.js', 'js/principles.js', 'js/head3d.js', 'assets/head-real.bin', 'assets/head-reallow.bin',
  'icons/mark.svg', 'icons/icon.svg', 'icons/logo.png', 'icons/logo.svg', 'icons/icon-192.png', 'icons/icon-512.png',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('gestus-') && k !== VERSION && k !== 'gestus-cdn').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const cdn = url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'storage.googleapis.com';
  if (cdn) {
    // versioned files: cache first
    e.respondWith(caches.open('gestus-cdn').then(async (c) => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok) c.put(e.request, res.clone());
      return res;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // own files: network first, fall back to cache when offline
  // no-cache: always check with the server, so the page and its scripts never come from different versions
  const fresh = e.request.mode === 'navigate' ? new Request(e.request.url, { cache: 'no-cache' }) : new Request(e.request, { cache: 'no-cache' });
  e.respondWith(fetch(fresh).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
