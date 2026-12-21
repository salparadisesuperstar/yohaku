/* Yohaku Service Worker: offline nutzbar, Updates werden beim nächsten Start übernommen.
   Deine Daten liegen in IndexedDB und werden hier nie angefasst. */
const V = 'yohaku-1.8';
const CORE = ['./', 'index.html', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png',
  'zxing-wasm.js', 'zxing_reader.wasm', 'paper.jpg', 'paper-dark.jpg', 'indigo.jpg', 'binding.png',
  'jost.woff2', 'garamond.woff2', 'garamond-italic.woff2', 'kanji.woff2',
  'seal-yohaku.png', 'seal-read.png', 'seal-top.png', 'seal-fav.png', 'seal-lent.png', 'seal-now.png', 'seal-wish.png', 'seal-stop.png'];
self.addEventListener('install', e => {
  // frisch vom Server holen (nicht aus dem Browser-Cache), damit ein Update wirklich neu ist
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== 'yohaku-rt2' && k !== 'yohaku-ocr').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (['www.googleapis.com', 'openlibrary.org', 'services.dnb.de', 'api.anthropic.com'].includes(u.hostname)) return;   // Suche immer live
  if (u.searchParams.has('yprobe')) return;   // Cover-Prüfung: nie aus dem Cache, nie speichern
  const own = u.origin === location.origin;
  const ocr = own && /tesseract|worker\.min|traineddata/.test(u.pathname);  // große Texterkennungs-Dateien bleiben über Updates erhalten
  e.respondWith(caches.open(ocr ? 'yohaku-ocr' : own ? V : 'yohaku-rt2').then(async c => {
    const hit = await c.match(r, { ignoreSearch: own });
    if (hit) return hit;
    try { const res = await fetch(r); if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }
    catch (err) { return hit || Response.error(); }
  }));
});
