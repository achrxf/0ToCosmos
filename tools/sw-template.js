// Offline support. Pages, scripts and styles: always ask the server first, so a new version shows at once; fall back to the saved copy when offline.
// Pictures, fonts and libraries never change, so they come from the saved copy.
const CACHE = 'cosmos-v1', FILES = /*FILES*/[];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(FILES.map(f => c.add(f))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cosmos-') && k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  const keep = res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(u.pathname, copy)); } return res; };
  if (/\/(img|fonts|lib)\//.test(u.pathname)) { e.respondWith(caches.match(u.pathname).then(m => m || fetch(r).then(keep))); return; }
  e.respondWith(fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }).then(keep).catch(() => caches.match(u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname, { ignoreSearch: true })));
});
