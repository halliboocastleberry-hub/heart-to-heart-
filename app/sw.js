// Offline shell cache. Private content is NOT cached here; it lives in local storage on the device only.
const CACHE = 'h2h-shell-v1';
const SHELL = ['/', '/index.html', '/css/app.css', '/manifest.webmanifest', '/assets/icon.svg',
  '/js/app.js', '/js/util.js', '/js/store.js', '/js/diary.js', '/js/chat.js', '/js/signals.js', '/js/people.js', '/js/together.js', '/js/plans.js', '/js/workflow.js'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.pathname.startsWith('/api/')) return;
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request).then((r) => r || caches.match('/index.html'))));
});
