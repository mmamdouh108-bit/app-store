// Offline support: app files are kept on the device; version.json is always checked online first.
const CACHE = 'egd-2026.12.25-0956';
const CORE = ['./', 'index.html', 'i18n.js', 'lang/ui.js', 'supplies.js', 'icu.js', 'app.js', 'data/i18n.json', 'data/supplies.json', 'data/changes.json', 'manifest.json', 'data/drugs.json', 'data/clinical.json', 'data/structures.json', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'fonts/fonts.css', 'fonts/plex-ar-400.woff2', 'fonts/plex-ar-500.woff2', 'fonts/plex-ar-600.woff2', 'fonts/plex-ar-700.woff2', 'fonts/plex-la-400.woff2', 'fonts/plex-la-500.woff2', 'fonts/plex-la-600.woff2', 'fonts/plex-la-700.woff2', 'fonts/inter-400.woff2', 'fonts/inter-500.woff2', 'fonts/inter-600.woff2', 'fonts/inter-700.woff2', 'fonts/playfair-700.woff2', 'fonts/dancing-700.woff2', 'icons/emblem.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.endsWith('version.json')) { e.respondWith(fetch(req).catch(() => caches.match('version.json', {ignoreSearch: true}))); return; }
  e.respondWith(caches.match(req, {ignoreSearch: true}).then(hit => hit || fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => req.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
