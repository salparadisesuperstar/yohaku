/* Yohaku Service Worker: App offline verfügbar machen */
const V = 'yohaku-v1';
const CORE = ['./', 'index.html', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'zxing.min.js',
  'paper.jpg', 'paper-dark.jpg', 'indigo.jpg', 'binding.png', 'jost.woff2', 'garamond.woff2', 'garamond-italic.woff2', 'kanji.woff2',
  'seal-yohaku.png', 'seal-read.png', 'seal-top.png', 'seal-fav.png', 'seal-lent.png', 'seal-now.png', 'seal-wish.png', 'seal-stop.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== 'yohaku-rt').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // Buch-Suche und KI immer live
  if (['www.googleapis.com', 'openlibrary.org', 'api.anthropic.com'].includes(u.hostname)) return;
  if (u.origin === location.origin && !/(\.min\.js|wasm\.js|\.gz)$/.test(u.pathname)) {
    // App-Dateien: sofort aus dem Cache, im Hintergrund aktualisieren
    e.respondWith(caches.open(V).then(async c => {
      const hit = await c.match(r, { ignoreSearch: true });
      const net = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  // Bibliotheken, Schriften, Cover: einmal laden, dann aus dem Cache
  e.respondWith(caches.open(u.origin === location.origin ? V : 'yohaku-rt').then(async c => {
    const hit = await c.match(r); if (hit) return hit;
    try { const res = await fetch(r); if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }
    catch (err) { return hit || Response.error(); }
  }));
});
