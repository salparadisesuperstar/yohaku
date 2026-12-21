/* Yohaku 余白 – dein Bücherregal
   Läuft komplett im Browser, Daten liegen lokal in IndexedDB auf deinem Gerät. */
'use strict';
{
/* ---------- Helfer ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const fmtD = s => { if (!s) return ''; const [y, m, d] = s.split('-'); return d ? `${+d}.${+m}.${y}` : s; };
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const main = $('#main');

const APP_VERSION = '1.8';
const STATUS = { ungelesen: 'Ungelesen', lese: 'Lese gerade', gelesen: 'Gelesen', abgebrochen: 'Abgebrochen', wunsch: 'Wunschliste' };
const SPINES = ['#23324d', '#3d4a3b', '#6b4a2e', '#7c3a2d', '#2e2b29', '#4b5c74', '#8a6d3b', '#33506b', '#5d6b52', '#6e5a4c'];

/* ---------- Icons (eigene, schlichte Strichzeichnungen) ---------- */
const sv = (p, f) => `<svg viewBox="0 0 24 24" fill="${f ? 'currentColor' : 'none'}" stroke="${f ? 'none' : 'currentColor'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  search: sv('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>'),
  plus: sv('<path d="M12 5v14M5 12h14"/>'),
  back: sv('<path d="m15 5-7 7 7 7"/>'),
  share: sv('<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M6 11H5v9h14v-9h-1"/>'),
  diary: sv('<path d="M6 3.5h11a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H6z"/><path d="M9 3.5v17"/><path d="m11.5 11 2 2 3.5-4"/>'),
  camera: sv('<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  book: sv('<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/><path d="M15 3v7l-2-1.5L11 10V3"/>'),
  quote: sv('<path d="M5 18c2.5-1 4-3 4-6.5V7H4.5v5H9M15 18c2.5-1 4-3 4-6.5V7h-4.5v5H19"/>'),
  shelf: sv('<path d="M3 20h18M5 20V6h3v14M8 20V4h3v16M13.5 20.5 12 7.5l3-.4 2.4 12.9"/>'),
  more: sv('<path d="M4 7h16M4 12h16M4 17h10"/>'),
  x: sv('<path d="M6 6l12 12M18 6 6 18"/>'),
  star: sv('<path d="M12 2.8c.4 0 .6.3.8.7l2.1 4.6 5 .6c.8.1 1 .9.5 1.4l-3.7 3.4 1 5c.1.8-.6 1.3-1.3.9L12 16.9l-4.4 2.5c-.7.4-1.4-.1-1.3-.9l1-5-3.7-3.4c-.5-.5-.3-1.3.5-1.4l5-.6 2.1-4.6c.2-.4.4-.7.8-.7z"/>', 1),
  edit: sv('<path d="M15.5 4.5 19.5 8.5 9 19H5v-4z"/><path d="m13.5 6.5 4 4"/>'),
  trash: sv('<path d="M5 7h14M10 7V4.5h4V7M6.5 7l1 13h9l1-13"/>'),
  barcode: sv('<path d="M4 6v12M7 6v12M10 6v12M13.5 6v12M16 6v12M20 6v12M3 3h3M18 3h3M3 21h3M18 21h3"/>'),
  type: sv('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10"/>'),
  pen: sv('<path d="M4 20c3-1 5-3 6-6l7-9 2 2-9 7c-3 1-5 3-6 6z"/>'),
  heart: sv('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
  down: sv('<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>'),
  up: sv('<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 20h14"/>'),
  chat: sv('<path d="M4.5 19.5 6 16a7.5 7.5 0 1 1 3 2.6z"/><path d="M9.5 9.5c.3 2 2 3.8 4.5 4.6"/>'),
  image: sv('<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 18 5-5 4 4 3-3 4 4"/>'),
  copy: sv('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5H4v12h4"/>'),
  spark: sv('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>'),
  home: sv('<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>'),
  dots: sv('<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>'),
  lend: sv('<path d="M3 13h4l3 2h4.5a1.5 1.5 0 0 1 0 3H10"/><path d="M7 19h9l5-4.5a1.5 1.5 0 0 0-2-2L15.5 15"/><path d="M9 4h8v6H9z"/>'),
};
const starsHTML = (n, cls = 'stars') => n ? `<span class="${cls}" aria-label="${n} von 5 Sternen">${I.star.repeat(n)}</span>` : '';

/* ---------- Speicher (IndexedDB) ---------- */
const DB = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('yohaku', 1);
      r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('books', { keyPath: 'id' }); d.createObjectStore('quotes', { keyPath: 'id' }); d.createObjectStore('meta', { keyPath: 'k' }); };
      r.onsuccess = () => { this.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  tx(store, mode, fn) {
    return new Promise((res, rej) => {
      const t = this.db.transaction(store, mode); const s = t.objectStore(store); const out = fn(s);
      t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error);
    });
  },
  all(s) { return this.tx(s, 'readonly', st => st.getAll()); },
  put(s, v) { return this.tx(s, 'readwrite', st => { st.put(v); }); },
  putMany(s, vs) { return this.tx(s, 'readwrite', st => { vs.forEach(v => st.put(v)); }); },
  del(s, id) { return this.tx(s, 'readwrite', st => { st.delete(id); }); },
  clear(s) { return this.tx(s, 'readwrite', st => { st.clear(); }); },
};

/* ---------- Zustand ---------- */
const S = {
  books: [], quotes: [],
  cfg: { lists: ['Lieblingsbücher'], apiKey: '', model: 'claude-haiku-5-5', hideInstall: false },
  view: 'books', bookId: null, q: '', filter: 'alle', sort: 'rating', stars: '', year: null, qused: 'all', list: null, cat: null, qq: '', kw: null, scroll: {},
};
const saveCfg = () => DB.put('meta', { k: 'cfg', v: S.cfg });
const book = id => S.books.find(b => b.id === id);
const curLoan = b => (b.loans || []).find(l => !l.back);
const allCats = () => [...new Set(S.books.flatMap(b => b.cats || []))].sort((a, b) => a.localeCompare(b, 'de'));
const normCat = s => s.split(/\s*[\/›>]\s*/).map(x => x.trim()).filter(Boolean).join(' / ');

function newBook(d = {}) {
  return {
    id: uid(), added: Date.now(), title: d.title || '', author: d.author || '', isbn: d.isbn || '', publisher: d.publisher || '',
    year: d.year || '', pages: d.pages || '', cover: d.cover || '', desc: d.desc || '', status: d.status || 'ungelesen', rating: d.rating || 0,
    cats: d.cats || [], lists: d.lists || [], reads: d.reads || [], loans: d.loans || [], notes: d.notes || '',
  };
}
async function saveBook(b) { if (b.author) b.author = fixAuthor(b.author); if (!book(b.id)) S.books.push(b); await DB.put('books', b); }
async function saveQuote(q) { if (q.author) q.author = fixAuthor(q.author); if (!S.quotes.find(x => x.id === q.id)) S.quotes.push(q); await DB.put('quotes', q); }
/* Autorennamen: „Nachname, Vorname“ → „Vorname Nachname“, Leerzeichen säubern.
   Mehrere Autor:innen („Haruki Murakami, Ursula Gräfe“) bleiben unangetastet. */
function fixAuthor(a) {
  a = String(a || '').replace(/\s+/g, ' ').replace(/\s*,\s*(?=\p{L})/gu, ', ').trim();
  const p = a.split(', ');
  if (p.length === 2 && !/[;&]| und /.test(a)) {
    const w0 = p[0].split(' ').length, w1 = p[1].split(' ').length;
    if ((w0 === 1 || w1 === 1) && w0 <= 3 && w1 <= 3 && /^\p{Lu}/u.test(p[1])) a = p[1] + ' ' + p[0];
  }
  return a;
}

/* ---------- UI-Bausteine ---------- */
function coverHTML(b, extra = '', corners = true) {
  const h = [...(b.title || '?')].reduce((a, c) => a + c.charCodeAt(0), 0);
  const gen = `<div class="gen" style="background-color:${SPINES[h % SPINES.length]}"><span class="ds">${esc(b.title || 'Ohne Titel')}</span><i>${esc(b.author || '')}</i></div>`;
  const img = b.cover ? `<img src="${esc(b.cover)}" alt="" loading="lazy" onerror="this.remove()">` : '';
  return `<div class="cover"${extra}><div class="cvi">${gen}${img}</div></div>`;
}
// Polaroid mit Washi-Tape – für Cover und fotografierte Zitatstellen
function frameHTML(inner) { return `<span class="frame">${inner}</span>`; }
// Abschnitt: zentrierter Kapitälchen-Titel, Inhalt in feinem Rahmen
const secHTML = (title, inner, extra = '') => `<section${extra}><h4 class="sh">${title}</h4><div class="box">${inner}</div></section>`;
// Stilisiertes Eselsohr (Bildmarke)
const MARK = `<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><path d="M4.5 2H22l8 8v18.5a1.5 1.5 0 0 1-1.5 1.5h-24A1.5 1.5 0 0 1 3 28.5v-25A1.5 1.5 0 0 1 4.5 2z" fill="#ece6d7"/><path d="M6.6 5h4.3l5.1 7.9 5.1-7.9h4.3l-7.4 11.1V29l-2-2.3-2 2.3V16.1z" fill="#23324d"/><path d="M22 2v8h8z" fill="#d8cdb6"/></svg>`;
// Kopf aus Indigo-Leinen mit Genkō-Raster
const band = (title, sub, kanji, actions = '') => `<header class="band">${MARK}<h1>${title}</h1><div class="cells" aria-hidden="true">${[...kanji].map(c => `<b>${c}</b>`).join('')}</div><span class="sub">${sub}</span>${actions ? `<div class="act">${actions}</div>` : ''}</header>`;
// Rote Künstlerstempel als Markierungen
const SEALS = { fav: ['愛', 'Lieblingsbuch'], top: ['極', 'Höchstwertung – 5 Sterne'], read: ['読', 'Gelesen'], now: ['今', 'Lese ich gerade'], lent: ['貸', 'Verliehen'], wish: ['望', 'Auf der Wunschliste'], stop: ['止', 'Abgebrochen'] };
function sealsOf(b) {
  const k = [];
  if ((b.lists || []).includes('Lieblingsbücher')) k.push('fav');
  if (b.rating === 5) k.push('top');
  if (b.status === 'gelesen') k.push('read'); if (b.status === 'lese') k.push('now'); if (b.status === 'wunsch') k.push('wish'); if (b.status === 'abgebrochen') k.push('stop');
  if (curLoan(b)) k.push('lent');
  return k;
}
const sealHTML = k => `<span class="seal s-${k}" data-act="sealinfo" data-v="${k}" role="img" aria-label="${SEALS[k][1]}" title="${SEALS[k][1]}"></span>`;

let toastT;
function toast(msg, ms = 2600) {
  let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = msg; requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms);
}
function ask(msg, ok = 'OK', danger = false) {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'dlg';
    d.innerHTML = `<div role="dialog" aria-modal="true"><p>${esc(msg)}</p><div class="row" style="justify-content:flex-end"><button class="btn ghost" data-v="0">Abbrechen</button><button class="btn ${danger ? 'danger' : ''}" data-v="1">${esc(ok)}</button></div></div>`;
    d.onclick = e => { const b = e.target.closest('[data-v]'); if (b || e.target === d) { d.remove(); res(b?.dataset.v === '1'); } };
    document.body.append(d); $('[data-v="1"]', d).focus();
  });
}
function sheet(html, { full = false, onClose } = {}) {
  closeSheet(true);
  const scrim = document.createElement('div'); scrim.className = 'scrim';
  const w = document.createElement('div'); w.className = 'sheetw' + (full ? ' full' : '');
  const sh = document.createElement('div'); sh.className = 'sheet'; sh.setAttribute('role', 'dialog');
  sh.innerHTML = html; w.append(sh);
  document.body.append(scrim, w); document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => { scrim.classList.add('show'); w.classList.add('show'); });
  scrim.onclick = () => closeSheet();
  S.sheet = { sh, w, scrim, onClose };
  return sh;
}
function closeSheet(instant) {
  const s = S.sheet; if (!s) return; S.sheet = null; document.body.style.overflow = '';
  try { s.onClose?.(); } catch (e) { }
  s.w.classList.remove('show'); s.scrim.classList.remove('show');
  setTimeout(() => { s.w.remove(); s.scrim.remove(); }, instant ? 0 : 320);
}
const head = (t, extra = '') => `<div class="sheethead"><h2>${t}</h2>${extra}<button class="ic" data-act="close" aria-label="Schließen">${I.x}</button></div>`;

function pickFile(accept = 'image/*', capture) {
  return new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept; if (capture) i.setAttribute('capture', capture);
    i.style.display = 'none'; document.body.append(i);
    i.onchange = () => { res(i.files[0] || null); i.remove(); };
    i.click();
  });
}
function loadImg(src) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; }); }
async function fileToImg(file) { const u = URL.createObjectURL(file); try { return await loadImg(u); } finally { setTimeout(() => URL.revokeObjectURL(u), 5000); } }
function imgToCanvas(img, max) {
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  const s = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c;
}
async function photoCover() {
  const f = await pickFile(); if (!f) return null;
  const img = await fileToImg(f); return imgToCanvas(img, 600).toDataURL('image/jpeg', .82);
}
const scripts = {};
function loadScript(src, glob) {
  if (window[glob]) return Promise.resolve(window[glob]);
  return scripts[src] ||= new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src;
    s.onload = () => res(window[glob]); s.onerror = () => { delete scripts[src]; rej(new Error('Laden fehlgeschlagen')); };
    document.head.append(s);
  });
}
async function saveFile(name, data, type) {
  const blob = new Blob([data], { type }); const file = new File([blob], name, { type });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
  return true;
}

/* ---------- ISBN & Online-Suche ---------- */
function isbnClean(s) { return String(s || '').toUpperCase().replace(/[^0-9X]/g, ''); }
function toIsbn13(raw) {
  let s = isbnClean(raw);
  if (s.length === 10) {
    let sum = 0; for (let i = 0; i < 9; i++) sum += (10 - i) * +s[i]; sum += s[9] === 'X' ? 10 : +s[9];
    if (sum % 11) return null;
    s = '978' + s.slice(0, 9);
    let t = 0; for (let i = 0; i < 12; i++) t += (i % 2 ? 3 : 1) * +s[i]; return s + ((10 - t % 10) % 10);
  }
  if (s.length === 13 && /^97[89]/.test(s)) {
    let t = 0; for (let i = 0; i < 12; i++) t += (i % 2 ? 3 : 1) * +s[i];
    return (10 - t % 10) % 10 === +s[12] ? s : null;
  }
  return null;
}
async function fetchJ(url, ms = 9000) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); }
}
let googleOff = 0, netFails = 0;
async function gFetch(url) {  // Google Books: bei Sperre (429/403) 15 Minuten aussetzen
  if (Date.now() < googleOff) return null;
  try { const j = await fetchJ(url); netFails = 0; return j; }
  catch (e) { if (/^(429|403)$/.test(e.message)) googleOff = Date.now() + 15 * 60e3; else netFails++; return null; }
}
async function olFetch(url) {
  try { const j = await fetchJ(url, 12000); netFails = 0; return j; } catch (e) { netFails++; return null; }
}
function imgDims(url, ms = 8000) {
  return new Promise(res => { if (!url) return res(null); const im = new Image(); const t = setTimeout(() => { im.src = ''; res(null); }, ms); im.onload = () => { clearTimeout(t); res({ w: im.naturalWidth, h: im.naturalHeight }); }; im.onerror = () => { clearTimeout(t); res(null); }; im.src = url + (url.includes('?') ? '&' : '?') + 'yprobe=1'; });
}
async function imgOk(url, ms) { const d = await imgDims(url, ms); return !!d && d.w > 10; }
/* Cover-Quellen: jede wird per Bild geladen (kein CORS nötig). Platzhalter-Bilder („kein Cover“)
   erkennt Yohaku, indem es einmal eine ISBN ohne Buch abfragt und sich deren Bildgröße merkt. */
const isbn10 = i => { if (!/^978\d{10}$/.test(i)) return ''; const b = i.slice(3, 12); let s = 0; for (let k = 0; k < 9; k++) s += (10 - k) * +b[k]; const c = (11 - s % 11) % 11; return b + (c === 10 ? 'X' : c); };
const COVER_SRC = [
  ['DNB / Verlage', i => `https://portal.dnb.de/opac/mvb/cover?isbn=${i}`],
  ['Amazon', i => { const t = isbn10(i); return t ? `https://images-na.ssl-images-amazon.com/images/P/${t}.01.LZZZZZZZ.jpg` : ''; }],
  ['Google', i => `https://books.google.com/books/content?vid=ISBN${i}&printsec=frontcover&img=1&zoom=1`],
  ['Open Library', i => `https://covers.openlibrary.org/b/isbn/${i}-L.jpg?default=false`],
];
const NO_BOOK = '9783000000002';
const phDims = {};
function placeholderOf(name, fn) { return phDims[name] ||= imgDims(fn(NO_BOOK), 8000); }
async function coverAt(name, fn, isbn) {
  const url = fn(isbn); if (!url) return null;
  const [d, ph] = await Promise.all([imgDims(url), placeholderOf(name, fn)]);
  if (!d || d.w < 40 || d.h < 50) return null;           // Fehler, 1×1-Pixel oder Mini-Bild
  if (ph && Math.abs(ph.w - d.w) < 2 && Math.abs(ph.h - d.h) < 2) return null;  // Platzhalter
  if (d.h / d.w < 0.9 || d.h / d.w > 2.2) return null;   // kein Buchformat
  return { url, w: d.w, h: d.h, src: name };
}
// alle Quellen gleichzeitig fragen, die erste in Reihenfolge der Qualität gewinnt
async function coverCandidates(isbn) {
  isbn = toIsbn13(isbn || ''); if (!isbn) return [];
  return (await Promise.all(COVER_SRC.map(([n, f]) => coverAt(n, f, isbn).catch(() => null)))).filter(Boolean);
}
async function findCover(isbn) { return (await coverCandidates(isbn))[0]?.url || ''; }
/* Deutsche Nationalbibliothek (SRU, MARC21) – kennt praktisch jedes deutschsprachige Buch */
const GENRE_SUB = /^(ein |eine )?(roman|erzählung(en)?|novelle|thriller|krimi(nalroman)?|gedichte|geschichten|stories|essays?|kurzgeschichten|biographie|biografie)$/i;
const withSub = (t, sub) => (t || '') + (sub && !GENRE_SUB.test(sub.trim()) && sub.length < 60 ? ': ' + sub : '');
async function dnbFetch(query, max = 5) {
  const url = `https://services.dnb.de/sru/dnb?version=1.1&operation=searchRetrieve&recordSchema=MARC21-xml&maximumRecords=${max}&query=${encodeURIComponent(query)}`;
  const c = new AbortController(); const t = setTimeout(() => c.abort(), 12000);
  try {
    const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error(r.status);
    const xml = new DOMParser().parseFromString(await r.text(), 'text/xml'); netFails = 0;
    return [...xml.getElementsByTagNameNS('*', 'record')].filter(rec => rec.getElementsByTagNameNS('*', 'datafield').length).map(rec => {
      const f = (tag, code) => { for (const d of rec.getElementsByTagNameNS('*', 'datafield')) if (d.getAttribute('tag') === tag) for (const s of d.getElementsByTagNameNS('*', 'subfield')) if (s.getAttribute('code') === code) return s.textContent.trim(); return ''; };
      const all = (tag, code) => [...rec.getElementsByTagNameNS('*', 'datafield')].filter(d => d.getAttribute('tag') === tag).flatMap(d => [...d.getElementsByTagNameNS('*', 'subfield')].filter(s => s.getAttribute('code') === code).map(s => s.textContent));
      const turn = n => n.includes(',') ? n.split(',').map(x => x.trim()).reverse().join(' ') : n;
      const clean = s => s.replace(/\s*[\/:;,=.]\s*$/, '').replace(/[¬\u0098\u009c]/g, '').trim();
      const isbns = all('020', 'a').concat(all('020', '9')).map(toIsbn13).filter(Boolean);
      const sub = clean(f('245', 'b'));
      return { src: 'd', title: withSub(clean(f('245', 'a')), sub), authors: turn(clean(f('100', 'a'))), isbn: isbns[0] || '', lang: 'de',
        publisher: clean(f('264', 'b') || f('260', 'b')), year: (f('264', 'c') || f('260', 'c')).match(/\d{4}/)?.[0] || '', pages: (f('300', 'a').match(/(\d+)\s*(S\.|Seiten)/) || [])[1] || '' };
    });
  } catch (e) { netFails++; return null; } finally { clearTimeout(t); }
}
async function lookup(isbn) {
  let r = null;
  const g = await gFetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`);
  const v = g?.items?.[0]?.volumeInfo;
  if (v) r = {
    title: withSub(v.title, v.subtitle), author: (v.authors || []).join(', '), publisher: v.publisher || '',
    year: (v.publishedDate || '').slice(0, 4), pages: v.pageCount || '', desc: v.description || '',
    cover: (v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail || '').replace(/^http:/, 'https:').replace('&edge=curl', ''),
    cats: (v.categories || []).map(normCat),
  };
  if (!r || !r.author || !r.publisher) {  // Deutsche Nationalbibliothek
    const d = (await dnbFetch(`num=${isbn}`, 1))?.[0];
    if (d) { r ||= {}; r.title ||= d.title; r.author ||= d.authors; r.publisher ||= d.publisher; r.year ||= d.year; r.pages ||= d.pages; }
  }
  if (!r || !r.author) {  // Open Library
    const o = await olFetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`);
    const d = o?.['ISBN:' + isbn];
    if (d) {
      r ||= {};
      r.title ||= withSub(d.title, d.subtitle);
      r.author ||= (d.authors || []).map(a => a.name).join(', ');
      r.publisher ||= d.publishers?.[0]?.name || '';
      r.year ||= (String(d.publish_date || '').match(/\d{4}/) || [''])[0];
      r.pages ||= d.number_of_pages || '';
      if (d.cover?.large && !r.cover) r.cover = d.cover.large.replace(/^http:/, 'https:');
    }
  }
  if (!r?.cover) { const c = await findCover(isbn); if (c) { r ||= {}; r.cover = c; } }
  if (r) r.cats ||= [];
  return r;
}
// Verbindungstest: welche Quellen erreicht dieses Gerät?
async function connTest() {
  const sh = sheet(`${head('Verbindung prüfen')}<p class="lead">Testet mit einem bekannten Buch, welche Suchdienste von diesem Gerät aus antworten.</p><ul class="qprev" id="ct"></ul>`);
  const isbn = '9783442716975'; const rows = [];
  const show = () => { $('#ct', sh).innerHTML = rows.map(([n, ok, d]) => `<li class="row"><span class="grow">${n}</span><b style="color:${ok === null ? 'var(--muted)' : ok ? 'var(--ai)' : 'var(--shu)'}">${ok === null ? '…' : ok ? '✓' : '✗'}</b><small style="width:9em;text-align:right">${esc(d)}</small></li>`).join(''); };
  const test = async (name, fn) => { const i = rows.push([name, null, '']) - 1; show(); try { const d = await fn(); rows[i] = [name, true, d || 'ok']; } catch (e) { rows[i] = [name, false, String(e.message || e).slice(0, 40)]; } show(); };
  await test('Google Books', async () => { const r = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`); if (!r.ok) throw new Error(r.status === 429 ? '429 gesperrt' : r.status); const j = await r.json(); return j.items ? 'Treffer' : 'kein Treffer'; });
  await test('Deutsche Nationalbibliothek', async () => { const d = await dnbFetch(`num=${isbn}`, 1); if (!d) throw new Error('nicht erreichbar'); return d[0] ? 'Treffer' : 'kein Treffer'; });
  await test('Open Library', async () => { const r = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json`); if (!r.ok) throw new Error(r.status); const j = await r.json(); return Object.keys(j).length ? 'Treffer' : 'kein Treffer'; });
  for (const [n, f] of COVER_SRC) await test('Cover: ' + n, async () => { const c = await coverAt(n, f, isbn); if (!c) throw new Error('kein Bild'); return `Bild ${c.w}×${c.h}`; });
}

/* Cover wählen: Vorschläge aller Quellen, eigenes Foto oder entfernen */
function coverSheet(b) {
  const sh = sheet(`${head('Cover')}<div class="covgrid" id="cv"><p class="muted center" style="grid-column:1/-1">${b.isbn ? 'Suche Cover …' : 'Ohne ISBN gibt es keine Vorschläge – trage sie im Buch ein oder nutze „ISBN & Cover suchen“.'}</p></div>
    <div class="actions" style="justify-content:center"><button class="btn" data-cv="photo">${I.camera || ''} Foto</button>${b.cover ? '<button class="btn danger" data-cv="del">Entfernen</button>' : ''}</div>`);
  const set = async (c, msg) => { b.cover = c; delete b.autoFilled; await saveBook(b); closeSheet(); refresh(); toast(msg); };
  sh.addEventListener('click', async e => {
    const t = e.target.closest('[data-cv]'); if (!t) return;
    if (t.dataset.cv === 'photo') { const d = await photoCover(); if (d) set(d, 'Neues Cover'); }
    if (t.dataset.cv === 'del') set('', 'Cover entfernt');
    if (t.dataset.cv === 'pick') set(t.dataset.u, 'Cover übernommen');
  });
  if (b.isbn) (async () => {
    const list = await coverCandidates(b.isbn); if (!sh.isConnected) return;
    const seen = new Set(); const all = list.filter(c => !seen.has(c.url) && seen.add(c.url));
    $('#cv', sh).innerHTML = all.length ? all.map(c => `<button class="cvc${c.url === b.cover ? ' on' : ''}" data-cv="pick" data-u="${esc(c.url)}"><img src="${esc(c.url)}" alt=""><small>${esc(c.src)}</small></button>`).join('')
      : '<p class="muted center" style="grid-column:1/-1">Online kein Cover gefunden. Fotografiere einfach dein Exemplar.</p>';
  })();
}

/* ---------- Sammelsuche: ISBN & Cover für vorhandene Bücher ---------- */
const words = s => norm(s).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 1 && !STOP.has(w));
function titleSim(a, b) {
  const A = new Set(words(a.split(/[:(–-]/)[0])), B = new Set(words(b.split(/[:(–-]/)[0]));
  if (!A.size || !B.size) return 0; let n = 0; A.forEach(w => B.has(w) && n++); return n / Math.max(A.size, B.size);
}
const lastNameOf = a => norm((a || '').split(/[,;&]| und /)[0].trim().split(' ').pop());
async function searchBook(title, author) {
  const ln = lastNameOf(author); const cands = [];
  const good = () => cands.some(c => c.isbn && titleSim(title, c.title) >= .6);
  const q = encodeURIComponent(`intitle:${title.split(/[:(]/)[0].trim()}${ln ? ' inauthor:' + ln : ''}`);
  for (const lang of ['&langRestrict=de', '']) {
    const g = await gFetch(`https://www.googleapis.com/books/v1/volumes?q=${q}&printType=books&maxResults=10${lang}`);
    for (const it of g?.items || []) {
      const v = it.volumeInfo || {}; const ids = v.industryIdentifiers || [];
      const id = ids.find(x => x.type === 'ISBN_13')?.identifier || toIsbn13(ids.find(x => x.type === 'ISBN_10')?.identifier || '');
      cands.push({ src: 'g', title: withSub(v.title, v.subtitle), authors: (v.authors || []).join(', '), isbn: toIsbn13(id || '') || '', lang: v.language,
        cover: (v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail || '').replace(/^http:/, 'https:').replace('&edge=curl', ''),
        publisher: v.publisher || '', year: (v.publishedDate || '').slice(0, 4), pages: v.pageCount || '', desc: v.description || '' });
    }
    if (!g || good()) break;
  }
  if (!good()) {
    const d = await dnbFetch(`tit=${title.split(/[:(]/)[0].trim().replace(/"/g, '')}${ln ? ' and per=' + ln : ''}`, 10);
    for (const c of d || []) if (c.isbn) cands.push({ ...c, cover: '' });
  }
  if (!good()) {
    const o = await olFetch(`https://openlibrary.org/search.json?title=${encodeURIComponent(title.split(/[:(]/)[0].trim())}${ln ? '&author=' + encodeURIComponent(author.split(/[,;&]/)[0].trim()) : ''}&limit=10&fields=title,author_name,isbn,cover_i,first_publish_year,publisher,number_of_pages_median,language`);
    for (const d of o?.docs || []) {
      const isbns = (d.isbn || []).map(toIsbn13).filter(Boolean);
      const de = (d.language || []).includes('ger');
      cands.push({ src: 'o', title: d.title || '', authors: (d.author_name || []).join(', '), isbn: (de && isbns.find(i => i.startsWith('9783'))) || isbns.find(i => i.startsWith('9783')) || isbns[0] || '', lang: de ? 'de' : '',
        cover: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : '', publisher: (d.publisher || [])[0] || '', year: d.first_publish_year || '', pages: d.number_of_pages_median || '' });
    }
  }
  let best = null, bs = 0;
  for (const c of cands) {
    const ts = titleSim(title, c.title); if (ts < .5) continue;
    if (ln && !norm(c.authors).includes(ln)) continue;
    const s = ts * 3 + (c.isbn ? 2 : 0) + (c.cover ? 1.5 : 0) + (c.lang === 'de' ? 1 : 0) + (c.src === 'g' ? .3 : c.src === 'd' ? .2 : 0);
    if (s > bs) { bs = s; best = c; }
  }
  return best;
}
// Laufender Zustand – die Suche läuft weiter, auch wenn das Fenster geschlossen wird
const E = { running: false, stop: false, n: 0, total: 0, changed: [], miss: 0, cur: '', msg: '' };
async function runEnrich() {
  const todo = S.books.filter(b => !b.isbn || !b.cover);
  Object.assign(E, { running: true, stop: false, n: 0, total: todo.length, changed: [], miss: 0, cur: '', msg: '' }); netFails = 0; drawEnrich();
  for (const b of todo) {
    if (E.stop) { E.msg = 'Angehalten – du kannst später weitermachen.'; break; }
    if (netFails >= 6) { E.msg = 'Keine Verbindung zu den Suchdiensten. Bist du online? Starte die Suche später einfach nochmal.'; break; }
    E.cur = b.title; drawEnrich();
    const before = { isbn: b.isbn, cover: b.cover, publisher: b.publisher, year: b.year, pages: b.pages, desc: b.desc };
    let r = null;
    try {
      const own = toIsbn13(b.isbn || '');
      if (own && !b.cover) { const c = await findCover(own); if (c) r = { cover: c }; }
      if (own && !r) r = await lookup(own);
      if (!own || !r) { const f = await searchBook(b.title, b.author); if (f) r = { ...(r || {}), ...f }; }
      if (r && !r.cover && (r.isbn || own)) { const x = await lookup(r.isbn || own); if (x?.cover) r.cover = x.cover; }
    } catch (e) { }
    let did = false;
    if (r) {
      if (!b.isbn && r.isbn) { b.isbn = r.isbn; did = true; }
      if (!b.cover && r.cover) { b.cover = r.cover; did = true; }
      for (const k of ['publisher', 'year', 'pages', 'desc']) if (!b[k] && r[k]) { b[k] = String(r[k]); did = true; }
    }
    if (did) { b.autoFilled = Date.now(); await DB.put('books', b); E.changed.push({ b, before }); } else E.miss++;
    E.n++; drawEnrich();
    await sleep(Date.now() < googleOff ? 900 : 400);  // Open Library freundlich behandeln
  }
  E.running = false; E.cur = '';
  if (!E.msg && googleOff > Date.now()) E.msg = 'Google Books war gesperrt, gesucht wurde bei der Nationalbibliothek und Open Library.';
  drawEnrich(); if (!S.sheet) toast(`ISBN & Cover: ${E.changed.length} Bücher ergänzt`); if (S.view === 'books' || S.view === 'more') refresh();
}
function enrichSheet() {
  const sh = sheet(`${head('ISBN & Cover suchen')}<div id="en_body"></div>`);
  sh.addEventListener('click', async e => {
    const t = e.target.closest('[data-en]'); if (!t) return;
    if (t.dataset.en === 'go') runEnrich();
    if (t.dataset.en === 'stop') { E.stop = true; t.disabled = true; t.textContent = 'Wird angehalten …'; }
    if (t.dataset.en === 'done') closeSheet();
    if (t.dataset.en === 'undo') {
      const c = E.changed[+t.dataset.i]; Object.assign(c.b, c.before); delete c.b.autoFilled; await DB.put('books', c.b); c.undone = true; drawEnrich();
    }
  });
  drawEnrich();
}
function drawEnrich() {
  const box = S.sheet && $('#en_body', S.sheet.sh); if (!box) return;
  const noIsbn = S.books.filter(b => !b.isbn).length, noCover = S.books.filter(b => !b.cover).length, todo = S.books.filter(b => !b.isbn || !b.cover).length;
  const started = E.running || E.n > 0;
  box.innerHTML = `<p class="lead">Yohaku sucht online nach ISBN, Cover und fehlenden Angaben – bei Google Books, der Deutschen Nationalbibliothek und Open Library. Ausgefüllte Felder bleiben unverändert.</p>
    <div class="stats" style="grid-template-columns:repeat(2,1fr);margin:14px 0 8px"><div class="stat"><b>${noIsbn}</b><span>ohne ISBN</span></div><div class="stat"><b>${noCover}</b><span>ohne Cover</span></div></div>
    ${E.running ? `<div class="progress"><i style="width:${E.total ? E.n / E.total * 100 : 0}%"></i></div>
      <p class="center" style="font-size:14px;margin:6px 0 2px">${E.n} / ${E.total} · ${E.changed.length} ergänzt</p><p class="center muted" style="font-size:13px;margin:0 0 14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(E.cur)}</p>
      <div class="actions"><button class="btn ghost" data-en="stop">Anhalten</button><button class="btn" data-en="done">Im Hintergrund weiter</button></div>`
    : `${started ? `<p class="center" style="margin:4px 0">${E.changed.length} Bücher ergänzt${E.miss ? ` · ${E.miss} ohne Treffer` : ''}</p>` : ''}
      ${E.msg ? `<p class="center muted" style="font-size:13px">${esc(E.msg)}</p>` : ''}
      ${todo ? `<p class="muted center" style="font-size:13px">Dauert etwa 1–2 Sekunden pro Buch. Du kannst das Fenster schließen, die Suche läuft weiter.</p><button class="btn wide" data-en="go">${started ? `Weitere ${todo} Bücher durchsuchen` : `${todo} Bücher durchsuchen`}</button>` : `<button class="btn wide" data-en="done">Fertig</button>`}`}
    ${E.changed.length ? `<h4 class="sh">Ergänzt – bitte kurz prüfen</h4><ul class="qprev">${E.changed.slice().reverse().slice(0, 60).map(c => { const i = E.changed.indexOf(c); return `<li class="row" style="gap:12px;${c.undone ? 'opacity:.4' : ''}">${coverHTML(c.b, ' style="width:40px"')}<span class="grow"><i>${esc(c.b.title)}</i><small>${esc(c.b.author || '')}${c.b.isbn ? ' · ISBN ' + esc(c.b.isbn) : ''}</small></span>${c.undone ? '<small>zurückgesetzt</small>' : `<button class="btn ghost" data-en="undo" data-i="${i}" style="min-height:36px;padding:4px 10px;font-size:13px">Rückgängig</button>`}</li>`; }).join('')}</ul>${E.changed.length > 60 ? `<p class="muted center" style="font-size:13px">… und ${E.changed.length - 60} weitere</p>` : ''}` : ''}`;
}

/* ---------- Navigation ---------- */
const TABS = [['books', 'Bücher', I.book], ['quotes', 'Zitate', I.quote], ['add'], ['shelves', 'Regale', I.shelf], ['more', 'Mehr', I.more]];
function drawTabs() {
  $('#tabs').innerHTML = TABS.map(([k, l, ic]) => k === 'add'
    ? `<button class="addbtn" data-act="add" aria-label="Buch hinzufügen">${I.plus}</button>`
    : `<button class="tab ${(S.view === k || (k === 'books' && S.view === 'book')) ? 'on' : ''}" data-act="tab" data-v="${k}">${ic}<span>${l}</span></button>`).join('');
}
function go(view, id) {
  if (S.sel) endSelect();
  S.scroll[S.view] = scrollY;
  S.view = view; if (id !== undefined) S.bookId = id;
  render();
  scrollTo(0, view === 'book' ? 0 : (S.scroll[view] || 0));
}
function render() {
  drawTabs();
  ({ books: vBooks, book: vBook, quotes: vQuotes, shelves: vShelves, more: vMore })[S.view]();
}
function refresh() { const y = scrollY; render(); scrollTo(0, y); }

/* ---------- Ansicht: Bücherliste ---------- */
function vBooks() {
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  main.innerHTML = `
  ${band('Yohaku', S.books.length ? `${S.books.length} ${S.books.length === 1 ? 'Buch' : 'Bücher'} im Regal` : 'dein Bücherregal', '余白', `<button class="ic" data-act="scan" aria-label="Barcode scannen">${I.barcode}</button>`)}
  ${window.YOHAKU_DEMO ? `<p class="note">Vorschau mit Beispielbüchern${S.volatile ? ' – Änderungen werden hier nicht dauerhaft gespeichert' : ''}. Kamera-Scan und Online-Buchsuche gehen erst in der veröffentlichten App.</p>` : ''}
  ${(() => {
    const inc = S.books.filter(b => !b.isbn || !b.cover).length;
    const bd = S.cfg.lastBackup ? Math.floor((Date.now() - S.cfg.lastBackup) / 864e5) : null;
    return (inc >= 3 ? `<p class="note">${inc} Bücher ohne ISBN oder Cover · <button class="linkbtn" data-act="enrich">automatisch suchen</button></p>` : '') +
      (S.books.length >= 5 && !window.YOHAKU_DEMO && (bd === null || bd >= 14) ? `<p class="note">Letztes Backup: ${bd === null ? 'noch keins' : `vor ${bd} Tagen`} · <button class="linkbtn" data-act="backup">jetzt sichern</button></p>` : '');
  })()}
  ${!standalone && ios && !S.cfg.hideInstall && !window.YOHAKU_DEMO ? `<div class="example" style="margin:14px 0 0;font:14px var(--sans)"><div class="row"><div class="grow"><b>Tipp:</b> Tippe in Safari auf <b>Teilen</b> → <b>Zum Home-Bildschirm</b>, dann startet Yohaku wie eine App.</div><button class="ic" data-act="hideinstall" aria-label="Ausblenden">${I.x}</button></div></div>` : ''}
  <div class="bar"><div class="search">${I.search}<input id="q" type="search" placeholder="Titel, Autor, ISBN, Kategorie …" value="${esc(S.q)}" autocomplete="off" enterkeyhint="search" aria-label="Bücher durchsuchen"><button class="sclr" data-act="sclr" aria-label="Suche leeren">${I.x}</button></div>
    <div class="chips" id="fchips"></div></div>
  <div class="listhead"><span id="cnt"></span><button class="linkbtn" data-act="selstart" style="margin-left:auto;margin-right:4px">Auswählen</button>
    <select id="stars" aria-label="Nach Sternen filtern" class="${S.stars ? 'on' : ''}">${[['', '★ alle'], ['5', '5 ★'], ['4', 'ab 4 ★'], ['3', 'ab 3 ★'], ['2', 'ab 2 ★'], ['1', 'ab 1 ★'], ['0', 'ohne ★']].map(([k, l]) => `<option value="${k}" ${S.stars === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <select id="sort" aria-label="Sortierung">${[['rating', 'Bewertung'], ['added', 'Neueste zuerst'], ['title', 'Titel A–Z'], ['author', 'Autor A–Z'], ['year', 'Erscheinungsjahr'], ['read', 'Zuletzt gelesen']].map(([k, l]) => `<option value="${k}" ${S.sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  <ul class="books" id="bklist"></ul>`;
  $('#q').oninput = e => { S.q = e.target.value; e.target.parentNode.classList.toggle('has', !!S.q); drawBooks(); };
  $('#q').parentNode.classList.toggle('has', !!S.q);
  $('#sort').onchange = e => { S.sort = S.cfg.sort = e.target.value; saveCfg(); drawBooks(); };
  $('#stars').onchange = e => { S.stars = e.target.value; e.target.classList.toggle('on', !!S.stars); drawBooks(); };
  drawBooks();
}
function filtered() {
  const words = norm(S.q).split(/\s+/).filter(Boolean);
  const lastName = a => (a || '').split(',')[0].trim().split(' ').pop();
  const a = S.books.filter(b => {
    if (S.filter === 'verliehen') { if (!curLoan(b)) return false; }
    else if (S.filter !== 'alle' && b.status !== S.filter) return false;
    if (S.list && !(b.lists || []).includes(S.list)) return false;
    if (S.cat && !(b.cats || []).some(c => c === S.cat || c.startsWith(S.cat + ' / '))) return false;
    if (S.stars === '0' ? b.rating : S.stars && (b.rating || 0) < +S.stars) return false;
    if (S.year && !readYears(b).includes(S.year)) return false;
    if (words.length) { const h = norm([b.title, b.author, b.isbn, b.publisher, b.year, (b.cats || []).join(' '), (b.lists || []).join(' '), curLoan(b)?.to].join(' ')); return words.every(w => h.includes(w)); }
    return true;
  });
  const cmp = (x, y) => String(x || '').localeCompare(String(y || ''), 'de', { sensitivity: 'base' });
  const sorters = {
    added: (x, y) => y.added - x.added, title: (x, y) => cmp(x.title, y.title), author: (x, y) => cmp(lastName(x.author), lastName(y.author)) || cmp(x.title, y.title),
    rating: (x, y) => (y.rating || 0) - (x.rating || 0) || cmp(x.title, y.title), year: (x, y) => (+y.year || 0) - (+x.year || 0),
    read: (x, y) => lastRead(y).localeCompare(lastRead(x)) || cmp(x.title, y.title),
  };
  return a.sort(sorters[S.sort]);
}
const readYears = b => [...new Set((b.reads || []).map(r => (r.end || '').slice(0, 4)).filter(Boolean))];
const lastRead = b => (b.reads || []).map(r => r.end || '').sort().pop() || '';
function drawBooks() {
  const counts = { alle: S.books.length, verliehen: S.books.filter(curLoan).length };
  for (const k in STATUS) counts[k] = S.books.filter(b => b.status === k).length;
  const f = [['alle', 'Alle'], ['lese', 'Lese gerade'], ['ungelesen', 'Ungelesen'], ['gelesen', 'Gelesen'], ['wunsch', 'Wunschliste'], ['verliehen', 'Verliehen'], ['abgebrochen', 'Abgebrochen']];
  $('#fchips').innerHTML =
    (S.list ? `<button class="chip on tag" data-act="clrlist">${I.heart.replace('<svg', '<svg width="15" height="15"')} ${esc(S.list)} <span class="x">×</span></button>` : '') +
    (S.cat ? `<button class="chip on tag" data-act="clrcat">${esc(S.cat)} <span class="x">×</span></button>` : '') +
    (S.year ? `<button class="chip on tag" data-act="clryear">Gelesen ${esc(S.year)} <span class="x">×</span></button>` : '') +
    f.filter(([k]) => k === 'alle' || counts[k]).map(([k, l]) => `<button class="chip ${S.filter === k ? 'on' : ''}" data-act="filter" data-v="${k}">${l} <span style="opacity:.6">${counts[k]}</span></button>`).join('');
  const list = filtered();
  $('#cnt').textContent = S.books.length ? `${list.length} ${list.length === 1 ? 'Buch' : 'Bücher'}` : '';
  if (S.sel) setTimeout(updSel);
  if (!S.books.length) {
    $('#bklist').innerHTML = `<li class="empty"><span class="seal s-yohaku"></span><span class="t">Noch viel Raum hier.</span>Scanne den Barcode deines ersten Buchs oder importiere deinen Bestand als CSV.
      <div class="actions" style="justify-content:center;margin-top:18px"><button class="btn" data-act="scan">${I.barcode} Buch scannen</button><button class="btn ghost" data-act="import">${I.up} CSV importieren</button></div></li>`;
    return;
  }
  if (!list.length) { $('#bklist').innerHTML = `<li class="empty"><span class="t">Nichts gefunden.</span>Versuch es mit einem anderen Suchbegriff.</li>`; return; }
  $('#bklist').innerHTML = list.map(b => {
    const l = curLoan(b);
    const sl = sealsOf(b).slice(0, 2);
    return `<li class="bk${S.sel?.has(b.id) ? ' on' : ''}" data-act="open" data-id="${b.id}">${S.sel ? '<span class="tick" aria-hidden="true"></span>' : ''}${coverHTML(b)}<div class="bi"><h3>${esc(b.title || 'Ohne Titel')}</h3><p class="au">${esc(b.author || '–')}</p>
      <div class="meta">${starsHTML(b.rating)}${l ? `<span class="lentto">bei ${esc(l.to)}</span>` : ''}</div></div><div class="seals">${sl.map(k => `<span class="seal s-${k}" role="img" aria-label="${SEALS[k][1]}"></span>`).join('')}</div></li>`;
  }).join('');
}

/* ---------- Ansicht: Buchdetail ---------- */
function vBook() {
  const b = book(S.bookId); if (!b) { S.view = 'books'; return render(); }
  const loan = curLoan(b);
  const openRead = (b.reads || []).find(r => r.start && !r.end);
  const quotes = S.quotes.filter(q => q.bookId === b.id);
  const facts = [b.publisher, b.year, b.pages && b.pages + ' Seiten', b.isbn && 'ISBN ' + b.isbn].filter(Boolean).map(esc).join(' · ');
  const reads = [...(b.reads || [])].map((r, i) => ({ ...r, i })).sort((x, y) => (y.end || y.start || '9').localeCompare(x.end || x.start || '9'));
  const MON = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
  const md = s => { const d = new Date(s); return `${MON[d.getMonth()]} ${d.getFullYear()}`; };
  const lastEnd = reads.find(r => r.end)?.end;
  const caption = openRead ? `gerade auf dem Nachttisch` : lastEnd ? `gelesen ${md(lastEnd)}` : b.status === 'wunsch' ? 'auf der Wunschliste' : `im Regal seit ${md(b.added)}`;
  const days = (a, z) => Math.max(1, Math.round((new Date(z) - new Date(a)) / 864e5) + 1);
  const loans = [...(b.loans || [])].sort((x, y) => (y.date || '').localeCompare(x.date || ''));
  main.innerHTML = `<div class="detail">
  <div class="bar subtop"><button class="ic" data-act="back" aria-label="Zurück">${I.back}</button><h2></h2>
    <button class="ic" data-act="share" aria-label="Empfehlen">${I.share}</button><button class="ic" data-act="edit" aria-label="Bearbeiten">${I.edit}</button></div>
  <div class="hero">${coverHTML(b, ' data-act="cover" role="button" aria-label="Cover ändern"')}
    <h2>${esc(b.title || 'Ohne Titel')}</h2><div class="by">${esc(b.author || 'Autor unbekannt')}</div><div class="facts">${facts}</div>${sealsOf(b).length ? `<div class="dseals">${sealsOf(b).map(sealHTML).join('')}</div>` : ''}</div>
  <div class="rate" role="group" aria-label="Bewertung">${[1, 2, 3, 4, 5].map(n => `<button class="${n > (b.rating || 0) ? 'off' : ''}" data-act="rate" data-v="${n}" aria-label="${n} Sterne">${I.star}</button>`).join('')}</div>
  <div class="seg" role="group" aria-label="Status">${Object.entries(STATUS).map(([k, l]) => `<button class="chip ${b.status === k ? 'on' : ''}" data-act="status" data-v="${k}">${l}</button>`).join('')}</div>

  ${secHTML('Lesehistorie', `
    ${reads.length ? `<ul class="timeline">${reads.map(r => `<li class="${r.end ? '' : 'open'}"><span>${r.end ? (r.start ? `${fmtD(r.start)} – ${fmtD(r.end)}` : `beendet ${fmtD(r.end)}`) : `seit ${fmtD(r.start)}`}${r.note ? ` <small>· ${esc(r.note)}</small>` : ''}</span><small>${r.start && r.end ? `${days(r.start, r.end)} Tage` : r.end ? '' : 'liest gerade'}</small><button class="del" data-act="delread" data-i="${r.i}" aria-label="Eintrag löschen">${I.x.replace('<svg', '<svg width="16" height="16"')}</button></li>`).join('')}</ul>` : `<p class="muted center" style="margin:0 0 14px">Noch keine Lesedaten.</p>`}
    <div class="actions">${openRead ? `<button class="btn" data-act="finish">Fertig gelesen</button>` : `<button class="btn" data-act="startread">Jetzt lesen</button>`}<button class="btn soft" data-act="addread">${I.plus} Nachtragen</button></div>`)}

  ${secHTML('Verleih', `
    ${loan ? `<div class="lendnow">${sealHTML('lent')}<span>bei <b>${esc(loan.to)}</b> seit ${fmtD(loan.date)} · ${days(loan.date, today())} Tage</span></div>` : ''}
    ${loans.length ? `<table class="lend"><thead><tr><th>Ausgeliehen an</th><th>Am</th><th>Zurück</th></tr></thead><tbody>${loans.map(l => `<tr><td>${esc(l.to)}</td><td>${fmtD(l.date)}</td><td>${l.back ? fmtD(l.back) : '—'}</td></tr>`).join('')}</tbody></table>` : `<p class="muted center" style="margin:0 0 14px">Noch nie verliehen.</p>`}
    <div class="actions">${loan ? `<button class="btn" data-act="returned">Zurückbekommen</button>` : `<button class="btn soft" data-act="lend">${I.lend} Verleihen</button>`}${loans.some(l => l.back) ? `<button class="btn ghost" data-act="clearloans">Karte leeren</button>` : ''}</div>`)}

  ${secHTML('Listen', `<div class="cats">${S.cfg.lists.map(l => `<button class="chip ${(b.lists || []).includes(l) ? 'on' : ''}" data-act="togglelist" data-v="${esc(l)}">${l === 'Lieblingsbücher' ? I.heart.replace('<svg', '<svg width="15" height="15"') : ''}${esc(l)}</button>`).join('')}<button class="chip tag" data-act="newlist">${I.plus.replace('<svg', '<svg width="15" height="15"')} Neue Liste</button></div>`)}

  ${secHTML('Kategorien', `<div class="cats" style="margin-bottom:14px">${(b.cats || []).map((c, i) => `<button class="chip tag" data-act="delcat" data-i="${i}">${esc(c)} <span class="x">×</span></button>`).join('') || '<span class="muted" style="font-size:14px">z. B. „Roman / Krimi“ – mit / legst du Unterkategorien an.</span>'}</div>
    <form class="row" id="catform"><input id="catin" list="catlist" placeholder="Kategorie hinzufügen" autocomplete="off" enterkeyhint="done"><datalist id="catlist">${allCats().map(c => `<option value="${esc(c)}">`).join('')}</datalist><button class="btn soft" aria-label="Hinzufügen">${I.plus}</button></form>`)}

  ${secHTML('Notizen', `<textarea id="notes" placeholder="Gedanken, Lieblingsfigur, wer es empfohlen hat …">${esc(b.notes)}</textarea>
    ${b.desc ? `<label>Klappentext</label><div class="desc" id="desc" data-act="desc">${esc(b.desc)}</div>` : ''}`)}

  ${secHTML(`Zitate${quotes.length ? ` · ${quotes.length}` : ''}`, `
    ${quotes.map(q => `<p class="qmini">„${esc(q.text.length > 220 ? q.text.slice(0, 220) + '…' : q.text)}“${q.page ? `<small>S. ${esc(q.page)}</small>` : ''}</p>`).join('')}
    <div class="actions"><button class="btn soft" data-act="addquote" data-id="${b.id}">${I.camera} Zitat erfassen</button></div>`)}

  <div class="actions" style="margin:26px 0"><button class="btn ghost grow" data-act="share">${I.chat} Empfehlen</button><button class="btn danger" data-act="delbook">${I.trash} Löschen</button></div>
  </div>`;
  $('#notes').onchange = async e => { b.notes = e.target.value; await saveBook(b); toast('Notiz gespeichert'); };
  $('#catform').onsubmit = async e => {
    e.preventDefault(); const v = normCat($('#catin').value); if (!v) return;
    b.cats ||= []; if (!b.cats.includes(v)) b.cats.push(v); await saveBook(b); refresh(); $('#catin')?.focus();
  };
}

/* ---------- Buch bearbeiten / anlegen ---------- */
function editBook(b, isNew, note) {
  const draft = { ...b };
  const sh = sheet(`${head(isNew ? 'Neues Buch' : 'Bearbeiten')}
    ${note ? `<p class="lead">${esc(note)}</p>` : ''}${!isNew && b.autoFilled ? `<p class="lead" style="font-size:13px">ISBN und Cover wurden automatisch gesucht. Stimmt etwas nicht, ändere es hier oder tippe beim Cover auf „Foto / Bild“.</p>` : ''}
    <div class="coveredit"><div id="cvprev">${coverHTML(draft)}</div><div class="actions" style="flex-direction:column;align-items:stretch;flex:1">
      <button class="btn soft" data-cv="photo">${I.camera} Foto / Bild</button><div class="row"><button class="btn ghost grow" data-cv="web" style="padding:10px">Online suchen</button><button class="btn ghost" data-cv="rm" aria-label="Cover entfernen">${I.trash}</button></div></div></div>
    <form id="bf">
    <label for="f_title">Titel</label><input id="f_title" value="${esc(draft.title)}" required>
    <label for="f_author">Autor:in</label><input id="f_author" value="${esc(draft.author)}" autocomplete="off">
    <label for="f_isbn">ISBN</label><div class="row"><input id="f_isbn" value="${esc(draft.isbn)}" inputmode="numeric" autocomplete="off"><button type="button" class="btn soft" id="f_scan" aria-label="ISBN scannen" style="padding:10px 14px">${I.barcode}</button><button type="button" class="btn soft" id="f_fill" style="white-space:nowrap">Ausfüllen</button></div>
    <div class="g3"><div><label for="f_pub">Verlag</label><input id="f_pub" value="${esc(draft.publisher)}"></div><div><label for="f_year">Jahr</label><input id="f_year" value="${esc(draft.year)}" inputmode="numeric"></div><div><label for="f_pages">Seiten</label><input id="f_pages" value="${esc(draft.pages)}" inputmode="numeric"></div></div>
    ${isNew ? `<label for="f_status">Status</label><select id="f_status">${Object.entries(STATUS).map(([k, l]) => `<option value="${k}" ${draft.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select>` : ''}
    <button class="btn wide" style="margin-top:20px">${isNew ? 'Ins Regal stellen' : 'Speichern'}</button></form>`);
  const prev = () => { $('#cvprev', sh).innerHTML = coverHTML({ ...draft, title: $('#f_title', sh).value, author: $('#f_author', sh).value }); };
  sh.addEventListener('click', async e => {
    const c = e.target.closest('[data-cv]')?.dataset.cv; if (!c) return;
    if (c === 'photo') { const d = await photoCover(); if (d) { draft.cover = d; prev(); } }
    if (c === 'rm') { draft.cover = ''; prev(); }
    if (c === 'web') {
      const isbn = toIsbn13($('#f_isbn', sh).value); if (!isbn) return toast('Dafür brauche ich eine gültige ISBN');
      toast('Suche Cover …'); const r = await lookup(isbn);
      if (r?.cover) { draft.cover = r.cover; prev(); toast('Cover gefunden'); } else toast('Kein Cover gefunden – mach doch ein Foto');
    }
  });
  // Daten zur ISBN laden. Ist es eine neue ISBN (andere Ausgabe), werden Verlag, Jahr, Seiten, Cover usw. ersetzt.
  let filledFor = toIsbn13(b.isbn || '');
  let filling = false;
  const fill = async () => {
    if (filling) return;
    const isbn = toIsbn13($('#f_isbn', sh).value); if (!isbn) return toast('Die ISBN scheint nicht gültig zu sein');
    const changed = isbn !== filledFor;
    filling = true; toast('Suche …'); let r; try { r = await lookup(isbn); } finally { filling = false; } if (!sh.isConnected) return;
    $('#f_isbn', sh).value = isbn;
    if (!r) { filledFor = isbn; return toast(changed ? 'Zu dieser ISBN nichts gefunden – Angaben bitte selbst anpassen' : 'Leider nichts gefunden'); }
    const replace = changed || !$('#f_title', sh).value;
    const keep = id => id === 'f_title' || id === 'f_author';   // Titel/Autor nie leeren
    const set = (id, v) => { const el = $('#' + id, sh); v = v ? String(v) : ''; if (replace ? (v || !keep(id)) : (v && !el.value)) el.value = v; };
    set('f_title', r.title); set('f_author', r.author); set('f_pub', r.publisher); set('f_year', r.year); set('f_pages', r.pages);
    const ownPhoto = /^data:/.test(draft.cover || '');
    if (r.cover && (!draft.cover || (replace && !ownPhoto))) draft.cover = r.cover;
    if (r.desc && (!draft.desc || replace)) draft.desc = r.desc;
    if (r.cats?.length && !(draft.cats || []).length) draft.cats = r.cats;
    filledFor = isbn; prev(); toast(changed && b.isbn ? 'Angaben zur neuen ISBN übernommen' : 'Daten übernommen');
  };
  $('#f_fill', sh).onclick = () => fill();
  $('#f_isbn', sh).addEventListener('change', () => { const i = toIsbn13($('#f_isbn', sh).value); if (i && i !== filledFor) fill(); });
  $('#f_scan', sh).onclick = () => scanner(isbn => { $('#f_isbn', sh).value = isbn; fill(); });
  $('#bf', sh).onsubmit = async e => {
    e.preventDefault();
    const t = $('#f_title', sh).value.trim(); if (!t) return toast('Ein Titel wäre schön');
    const isbnRaw = $('#f_isbn', sh).value.trim();
    Object.assign(b, draft, {
      title: t, author: $('#f_author', sh).value.trim(), isbn: toIsbn13(isbnRaw) || isbnClean(isbnRaw),
      publisher: $('#f_pub', sh).value.trim(), year: $('#f_year', sh).value.trim(), pages: $('#f_pages', sh).value.trim(),
    });
    if (isNew) {
      b.status = $('#f_status', sh).value;
      const dup = b.isbn && S.books.find(x => x.isbn === b.isbn && x.id !== b.id);
      if (dup && !(await ask(`„${dup.title}“ steht schon in deinem Regal. Trotzdem nochmal hinzufügen?`, 'Hinzufügen'))) return;
    }
    delete b.autoFilled; await saveBook(b); closeSheet(); toast(isNew ? 'Steht im Regal ✓' : 'Gespeichert');
    if (isNew) go('book', b.id); else refresh();
  };
}

/* ---------- Hinzufügen ---------- */
function addMenu() {
  const sh = sheet(`${head('Hinzufügen')}<div class="big">
    <button data-a="scan">${I.barcode}<span><b>Barcode scannen</b><small>Kamera auf die ISBN auf der Rückseite halten</small></span></button>
    <button data-a="isbn">${I.type}<span><b>ISBN eintippen</b><small>Daten und Cover werden automatisch geladen</small></span></button>
    <button data-a="manual">${I.pen}<span><b>Manuell anlegen</b><small>Für alte Schätze ohne ISBN</small></span></button>
    <button data-a="quote">${I.quote}<span><b>Zitat erfassen</b><small>Seite fotografieren und Stelle markieren</small></span></button></div>`);
  sh.onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'scan') { closeSheet(true); scanner(); }
    if (a === 'isbn') isbnSheet();
    if (a === 'manual') editBook(newBook(), true);
    if (a === 'quote') { closeSheet(true); quoteFlow(); }
  };
}
function isbnSheet() {
  const sh = sheet(`${head('ISBN eintippen')}<form id="isf"><label for="isn">ISBN-10 oder ISBN-13</label>
    <input id="isn" inputmode="numeric" placeholder="978…" autocomplete="off" enterkeyhint="search"><button class="btn wide" style="margin-top:14px">Buch suchen</button></form>`);
  setTimeout(() => $('#isn', sh).focus(), 300);
  $('#isf', sh).onsubmit = async e => {
    e.preventDefault(); const isbn = toIsbn13($('#isn', sh).value);
    if (!isbn) return toast('Diese ISBN ist nicht gültig – Tippfehler?');
    $('button.btn', sh).textContent = 'Suche …'; await addByIsbn(isbn);
  };
}
async function addByIsbn(isbn, batch) {
  const dup = S.books.find(b => b.isbn === isbn);
  if (dup) { if (batch) return { dup }; closeSheet(true); go('book', dup.id); toast('Steht schon in deinem Regal'); return; }
  const data = await lookup(isbn);
  if (batch) { const b = newBook({ ...(data || {}), isbn, title: data?.title || 'ISBN ' + isbn }); await saveBook(b); return { b, found: !!data }; }
  editBook(newBook({ ...(data || {}), isbn }), true, data ? 'Gefunden! Passt alles?' : 'Online nichts gefunden – bitte ergänzen.');
}

/* ---------- Barcode-Scanner (ZXing-C++ als WebAssembly) ---------- */
const BC_OPTS = { formats: ['EAN13', 'EAN8', 'UPCA'], tryHarder: true, tryRotate: true, tryInvert: false, maxNumberOfSymbols: 1 };
let zxReady;
function zx() {
  return zxReady ||= loadScript('zxing-wasm.js', 'ZXingWASM').then(Z => {
    Z.prepareZXingModule({ overrides: { locateFile: (p, pre) => p.endsWith('.wasm') ? new URL('zxing_reader.wasm', location.href).href : pre + p } });
    return Z;
  }).catch(e => { zxReady = null; throw e; });
}
// ISBN im Foto als Text suchen, falls der Strichcode nicht lesbar ist
async function isbnFromText(file, onStatus) {
  onStatus?.('Suche die ISBN als Text …');
  const img = await fileToImg(file); const c = imgToCanvas(img, 2200);
  const text = await localOCR(c, () => { });
  const cands = (text.replace(/[Oo]/g, '0').match(/(97[89][\d\s\-–]{10,17}|\b\d[\d\s\-–]{8,12}[\dXx]\b)/g) || []).map(x => toIsbn13(x)).filter(Boolean);
  return cands[0] || null;
}
async function decodeFile(file, onStatus) {
  const Z = await zx();
  let r = await Z.readBarcodes(file, BC_OPTS);
  if (!r.length) { // zweiter Versuch: verkleinert und kontrastverstärkt
    const img = await fileToImg(file); const c = imgToCanvas(img, 1800); const x = c.getContext('2d');
    const d = x.getImageData(0, 0, c.width, c.height); const p = d.data;
    for (let i = 0; i < p.length; i += 4) { const g = Math.max(0, Math.min(255, (.3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2] - 128) * 1.6 + 128)); p[i] = p[i + 1] = p[i + 2] = g; }
    r = await Z.readBarcodes(d, BC_OPTS);
  }
  if (r.length) return r[0].text;
  return await isbnFromText(file, onStatus);
}
async function scanner(onCode) {
  const el = document.createElement('div'); el.className = 'scan';
  el.innerHTML = `<video playsinline muted autoplay></video><div class="frame2"></div>
    <div class="stop"><button class="ic" data-s="x" aria-label="Schließen">${I.x}</button><span>Barcode scannen</span><span style="width:44px"></span></div>
    <div class="hint" id="shint">Kamera wird gestartet …</div>
    <div class="sbot"><div class="log" id="slog"></div>
      ${onCode ? '' : '<label class="check" style="color:#fff;margin:0;justify-content:center"><input type="checkbox" id="sbatch"> Mehrere Bücher hintereinander scannen</label>'}
      <div class="row"><button class="btn grow" data-s="photo" style="background:rgba(255,255,255,.16);color:#fff">${I.camera} Foto</button><button class="btn grow" data-s="type" style="background:rgba(255,255,255,.16);color:#fff">${I.type} Eintippen</button></div></div>`;
  document.body.append(el); document.body.style.overflow = 'hidden';
  const hint = $('#shint', el), log = $('#slog', el), video = $('video', el);
  let stream, last = '', lastT = 0, busy = false, added = 0, closed = false, timer;
  const ov = document.body.style.overflow;
  const stop = () => { closed = true; clearTimeout(timer); stream?.getTracks().forEach(t => t.stop()); el.remove(); document.body.style.overflow = onCode ? ov : ''; if (added) refresh(); };
  const handle = async code => {
    const isbn = toIsbn13(code);
    if (!isbn) { hint.textContent = 'Das ist kein ISBN-Barcode (978…)'; return; }
    if (isbn === last && Date.now() - lastT < 4000) return;
    last = isbn; lastT = Date.now(); navigator.vibrate?.(30);
    if (onCode) { stop(); onCode(isbn); return; }
    if (!$('#sbatch', el).checked) { stop(); toast('Gefunden: ' + isbn); await addByIsbn(isbn); return; }
    busy = true; hint.textContent = 'Suche ' + isbn + ' …';
    const r = await addByIsbn(isbn, true);
    if (r?.dup) hint.textContent = `„${r.dup.title}“ hast du schon`;
    else { added++; hint.textContent = `✓ ${r.b.title}`; log.insertAdjacentHTML('afterbegin', `<div>✓ ${esc(r.b.title)}${r.found ? '' : ' (bitte ergänzen)'}</div>`); }
    busy = false;
  };
  el.onclick = async e => {
    const s = e.target.closest('[data-s]')?.dataset.s; if (!s) return;
    if (s === 'x') stop();
    if (s === 'type') { stop(); if (!onCode) isbnSheet(); else $('#f_isbn')?.focus(); }
    if (s === 'photo') {
      const f = await pickFile(); if (!f) return;
      hint.textContent = 'Lese den Barcode …'; busy = true;
      try { const code = await decodeFile(f, t => hint.textContent = t); busy = false; if (code) await handle(code); else hint.textContent = 'Keine ISBN gefunden – näher ran, scharf stellen, oder eintippen'; }
      catch (err) { busy = false; hint.textContent = 'Erkennung nicht geladen – bist du online?'; }
    }
  };
  // Live-Kamera: nur den Rahmen-Ausschnitt mehrmals pro Sekunde prüfen
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  const tick = async () => {
    if (closed) return;
    if (!busy && video.readyState >= 2 && video.videoWidth) {
      const vw = video.videoWidth, vh = video.videoHeight, w = Math.round(vw * .9), h = Math.round(Math.min(vh * .5, w * .6));
      cv.width = w; cv.height = h; cx.drawImage(video, (vw - w) / 2, (vh - h) / 2, w, h, 0, 0, w, h);
      try { const r = await (await zx()).readBarcodes(cx.getImageData(0, 0, w, h), BC_OPTS); if (r.length && !closed) await handle(r[0].text); } catch (e) { }
    }
    timer = setTimeout(tick, 140);
  };
  try {
    const Z = zx();
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
    if (closed) { stream.getTracks().forEach(t => t.stop()); return; }
    const tr = stream.getVideoTracks()[0];
    try { await tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch (e) { }
    video.srcObject = stream; await video.play().catch(() => { });
    await Z;
    hint.textContent = 'ISBN-Barcode in den Rahmen halten'; tick();
  } catch (err) {
    hint.innerHTML = err?.name === 'NotAllowedError' ? 'Kein Kamerazugriff.<br><span style="font-size:16px">Erlaube die Kamera in den iPhone-Einstellungen → Safari → Kamera – oder nutze die Knöpfe unten.</span>' : 'Kamera nicht verfügbar.<br><span style="font-size:16px">Mach ein Foto vom Barcode oder tippe die ISBN ein.</span>';
  }
}

/* ---------- Lesen, Verleih, Listen ---------- */
function readSheet(b) {
  const sh = sheet(`${head('Lesezeit nachtragen')}<form id="rf"><div class="g2"><div><label for="r_s">Begonnen</label><input type="date" id="r_s"></div><div><label for="r_e">Beendet</label><input type="date" id="r_e" value="${today()}"></div></div>
    <label for="r_n">Notiz (optional)</label><input id="r_n" placeholder="z. B. im Urlaub gelesen"><button class="btn wide" style="margin-top:18px">Eintragen</button></form>`);
  $('#rf', sh).onsubmit = async e => {
    e.preventDefault(); const s = $('#r_s', sh).value, en = $('#r_e', sh).value;
    if (!s && !en) return toast('Mindestens ein Datum, bitte');
    if (s && en && en < s) return toast('Das Ende liegt vor dem Anfang');
    b.reads ||= []; b.reads.push({ start: s, end: en, note: $('#r_n', sh).value.trim() });
    if (en) b.status = 'gelesen'; else if (s) b.status = 'lese';
    await saveBook(b); closeSheet(); refresh();
  };
}
function lendSheet(b) {
  const names = [...new Set(S.books.flatMap(x => (x.loans || []).map(l => l.to)))];
  const sh = sheet(`${head('Verleihen')}<form id="lf"><label for="l_to">An wen?</label><input id="l_to" list="l_names" autocomplete="off" placeholder="Name"><datalist id="l_names">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
    <label for="l_d">Seit</label><input type="date" id="l_d" value="${today()}"><button class="btn wide" style="margin-top:18px">${I.lend} Als verliehen stempeln</button></form>`);
  setTimeout(() => $('#l_to', sh).focus(), 300);
  $('#lf', sh).onsubmit = async e => {
    e.preventDefault(); const to = $('#l_to', sh).value.trim(); if (!to) return toast('Name fehlt');
    b.loans ||= []; b.loans.push({ id: uid(), to, date: $('#l_d', sh).value || today(), back: '' });
    await saveBook(b); closeSheet(); refresh(); toast(`Verliehen an ${to}`);
  };
}
function textSheet(title, label, value, cb) {
  const sh = sheet(`${head(esc(title))}<form id="tf"><label for="t_v">${esc(label)}</label><input id="t_v" value="${esc(value || '')}" autocomplete="off"><button class="btn wide" style="margin-top:16px">OK</button></form>`);
  setTimeout(() => $('#t_v', sh).focus(), 300);
  $('#tf', sh).onsubmit = async e => { e.preventDefault(); const v = $('#t_v', sh).value.trim(); if (!v) return; closeSheet(); await cb(v); };
}
function newList(cb) {
  textSheet('Neue Liste', 'Name der Liste', '', async v => {
    if (!S.cfg.lists.includes(v)) { S.cfg.lists.push(v); await saveCfg(); }
    await cb?.(v); refresh();
  });
}

/* ---------- Teilen ---------- */
function bookShareText(b) {
  return `Lese-Tipp: „${b.title}“${b.author ? ' von ' + b.author : ''}${b.rating ? '\n' + '★'.repeat(b.rating) + '☆'.repeat(5 - b.rating) : ''}\n\n${b.isbn ? 'ISBN ' + b.isbn : ''}`.trim();
}
function shareSheet(title, text, extraBtn = '', onExtra) {
  const sh = sheet(`${head(esc(title))}<label for="sh_t">Nachricht – gern noch persönlich ergänzen</label><textarea id="sh_t" rows="7">${esc(text)}</textarea>
    <div class="actions" style="margin-top:14px">
      <a class="btn" id="sh_wa" href="#" target="_blank" rel="noopener">${I.chat} WhatsApp</a>
      <button class="btn soft" id="sh_sys">${I.share} Teilen …</button>
      <button class="btn ghost" id="sh_cp">${I.copy} Kopieren</button>${extraBtn}</div>`);
  const t = $('#sh_t', sh), wa = $('#sh_wa', sh);
  const upd = () => wa.href = 'https://wa.me/?text=' + encodeURIComponent(t.value);
  t.oninput = upd; upd();
  $('#sh_sys', sh).onclick = async () => { if (navigator.share) { try { await navigator.share({ text: t.value }); } catch (e) { } } else { await navigator.clipboard?.writeText(t.value); toast('In die Zwischenablage kopiert'); } };
  $('#sh_cp', sh).onclick = async () => { try { await navigator.clipboard.writeText(t.value); toast('Kopiert'); } catch (e) { t.select(); toast('Text markiert – jetzt kopieren'); } };
  if (onExtra) $('#sh_x', sh).onclick = () => onExtra(t.value);
}

/* ---------- Ansicht: Regale ---------- */
function vShelves() {
  const shelf = (title, books, act, v, menu) => `<div class="shelf" data-act="${act}" data-v="${esc(v)}"><div class="shh"><h3>${esc(title)}</h3><span class="row"><span class="n">${books.length}</span>${menu ? `<button class="ic" data-act="listmenu" data-v="${esc(v)}" aria-label="Liste bearbeiten">${I.dots}</button>` : ''}</span></div>
    <div class="board">${books.length ? books.slice(0, 8).map(b => coverHTML(b)).join('') : '<span class="none">noch leer</span>'}</div></div>`;
  const reading = S.books.filter(b => b.status === 'lese'), lent = S.books.filter(curLoan), wish = S.books.filter(b => b.status === 'wunsch');
  const cats = allCats(); const cnt = c => S.books.filter(b => (b.cats || []).some(x => x === c || x.startsWith(c + ' / '))).length;
  const parents = [...new Set(cats.map(c => c.split(' / ')[0]))];
  main.innerHTML = `${band('Regale', `${S.cfg.lists.length} Listen`, '本棚', `<button class="ic" data-act="newlist" aria-label="Neue Liste">${I.plus}</button>`)}
    ${reading.length ? shelf('Auf dem Nachttisch', reading, 'status-shelf', 'lese') : ''}
    ${S.cfg.lists.map(l => shelf(l, S.books.filter(b => (b.lists || []).includes(l)), 'openlist', l, true)).join('')}
    ${lent.length ? shelf('Verliehen', lent, 'status-shelf', 'verliehen') : ''}
    ${wish.length ? shelf('Wunschliste', wish, 'status-shelf', 'wunsch') : ''}
    <h4 class="sh">Kategorien</h4>
    ${parents.length ? parents.map(p => `<div style="margin-bottom:14px"><div class="cats"><button class="chip" data-act="opencat" data-v="${esc(p)}"><b>${esc(p)}</b> <span class="muted">${cnt(p)}</span></button>${cats.filter(c => c.startsWith(p + ' / ')).map(c => `<button class="chip tag" data-act="opencat" data-v="${esc(c)}">${esc(c.slice(p.length + 3))} <span class="muted">${cnt(c)}</span></button>`).join('')}</div></div>`).join('') : '<p class="muted">Kategorien vergibst du in der Buchansicht – z. B. „Sachbuch / Geschichte“.</p>'}
    <h4 class="sh">Lesejahre</h4>
    ${(() => { const cy = String(new Date().getFullYear()); const ys = [...new Set([cy, ...S.books.flatMap(readYears)])].sort().reverse();
      return ys.map(y => { const bs = S.books.filter(b => readYears(b).includes(y)).sort((a, b) => lastRead(b).localeCompare(lastRead(a))); return shelf('Gelesen ' + y, bs, 'openyear', y); }).join(''); })()}`;
}
function listMenu(l) {
  const sh = sheet(`${head(esc(l))}<div class="big one">
    <button data-a="share">${I.chat}<span><b>Liste teilen</b><small>z. B. per WhatsApp als Lese-Empfehlungen</small></span></button>
    <button data-a="ren">${I.edit}<span><b>Umbenennen</b></span></button>
    <button data-a="del">${I.trash}<span><b>Liste löschen</b><small>Die Bücher bleiben natürlich im Regal</small></span></button></div>`);
  sh.onclick = async e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    const books = S.books.filter(b => (b.lists || []).includes(l));
    if (a === 'share') shareSheet('Liste teilen', `${l}:\n\n` + books.map(b => `• ${b.title}${b.author ? ' – ' + b.author : ''}${b.rating ? ' ' + '★'.repeat(b.rating) : ''}`).join('\n'));
    if (a === 'ren') textSheet('Umbenennen', 'Neuer Name', l, async v => {
      S.cfg.lists = S.cfg.lists.map(x => x === l ? v : x); await saveCfg();
      for (const b of books) { b.lists = b.lists.map(x => x === l ? v : x); } await DB.putMany('books', books); refresh();
    });
    if (a === 'del' && await ask(`Liste „${l}“ löschen?`, 'Löschen', true)) {
      S.cfg.lists = S.cfg.lists.filter(x => x !== l); await saveCfg();
      for (const b of books) b.lists = b.lists.filter(x => x !== l); await DB.putMany('books', books); closeSheet(); refresh();
    }
  };
}

/* ---------- Zitate: Schlagworte ---------- */
const THEMES = {
  Liebe: /\b(lieb\w*|herz\w*|kuss\w*|kusst\w*|sehnsucht\w*|zartlich\w*|verliebt\w*|love\w*|heart\w*)\b/g,
  'Tod & Vergänglichkeit': /\b(tod\w*|tote[nr]?|sterb\w*|stirb\w*|starb\w*|grab|graber\w*|verganglich\w*|death|dying|dead)\b/g,
  Zeit: /\b(zeit\w*|stunde\w*|augenblick\w*|ewig\w*|vergangenheit|zukunft|time|moment\w*)\b/g,
  Erinnerung: /\b(erinner\w*|gedachtnis\w*|vergess\w*|vergass\w*|memor\w*|remember\w*)\b/g,
  Freiheit: /\b(frei|freie[nrms]?|freiheit\w*|fessel\w*|gefangen\w*|freedom|free)\b/g,
  Glück: /\b(gluck\w*|freude\w*|froh\w*|heiter\w*|happy|happiness|joy\w*)\b/g,
  Angst: /\b(angst\w*|angstlich\w*|furcht\w*|schreck\w*|fear\w*|afraid)\b/g,
  Hoffnung: /\b(hoff\w*|zuversicht\w*|hope\w*)\b/g,
  Einsamkeit: /\b(einsam\w*|allein\w*|lonel\w*|alone)\b/g,
  Freundschaft: /\b(freund\w*|friend\w*)\b/g,
  Familie: /\b(mutter|vater|eltern|bruder|schwester\w*|familie\w*|sohn|tochter|mother|father|family)\b/g,
  Wahrheit: /\b(wahrheit\w*|wahr|luge\w*|lugen|truth|lie|lies)\b/g,
  Macht: /\b((die|der|seine[rn]?|ihre[rn]?|keine) macht|machtig\w*|herrsch\w*|gewalt\w*|power\w*)\b/g,
  'Krieg & Frieden': /\b(krieg\w*|frieden\w*|soldat\w*|kampf\w*|peace)\b/g,
  Natur: /\b(natur\w*|wald|walder|baum\w*|meer\w*|himmel\w*|wind\w*|regen\w*|sonne\w*|mond\w*|stern\w*|berg\w*|nature|sea|sky)\b/g,
  Kunst: /\b(kunst\w*|kunstler\w*|musik\w*|maler\w*|lied\w*|music)\b/g,
  'Lesen & Sprache': /\b(buch|bucher\w*|lesen|lese[nr]?|wort\w*|worte|sprache\w*|geschichte\w*|schreib\w*|book\w*|word\w*|story|stories)\b/g,
  'Reise & Heimat': /\b(reise\w*|unterwegs|fremde\w*|heimat\w*|journey|travel\w*|home)\b/g,
  Mut: /\b(mut|mutig\w*|tapfer\w*|courage\w*|brave)\b/g,
  'Schmerz & Trauer': /\b(schmerz\w*|leid\w*|trauer\w*|traurig\w*|weinen|weinte|tranen|pain\w*|grief|sorrow\w*)\b/g,
  Identität: /\b(selbst|seele\w*|identitat\w*|soul\w*|myself)\b/g,
  Glaube: /\b(gott|gotter|glaub\w*|beten|gebet\w*|faith|god)\b/g,
  Gesellschaft: /\b(gesellschaft\w*|menschheit|volk\w*|politik\w*|society|people)\b/g,
  Kindheit: /\b(kindheit\w*|kind|kinder|jugend\w*|childhood|child)\b/g,
  'Sinn des Lebens': /\b(leben|lebens\w*|sinn\w*|life|meaning)\b/g,
  Humor: /\b(lach\w*|witz\w*|humor\w*|laugh\w*)\b/g,
};
const STOP = new Set('der die das dem den des ein eine einer eines einem einen und oder aber doch denn wenn dann als wie wo was wer ich du er sie es wir ihr mein dein sein ihre unser euer nicht kein keine noch schon auch nur sehr mehr immer nie alles alle jeder jede dieser diese dieses jener man sich mich dich ihn ihm uns euch hier dort heute damals wieder etwas nichts herr frau leute menschen mensch dinge ding sache sachen weise teil fall grund moment augenblick tage jahre mann frauen manner the and but for with that this what when there they their'.split(' '));
function keywords(text, b) {
  const n = norm(text); const score = [];
  for (const [k, re] of Object.entries(THEMES)) { const m = n.match(re); if (m) score.push([k, m.length]); }
  score.sort((x, y) => y[1] - x[1]);
  const out = score.slice(0, 3).map(x => x[0]);
  const freq = {};
  for (const sentence of text.split(/[.!?:;»«"„“]+/)) {
    sentence.trim().split(/[^A-Za-zÄÖÜäöüß]+/).filter(Boolean).slice(1).forEach(w => { if (/^[A-ZÄÖÜ][a-zäöüß]{3,}$/.test(w) && !STOP.has(norm(w))) freq[w] = (freq[w] || 0) + 1; });
  }
  Object.entries(freq).sort((x, y) => y[1] - x[1] || y[0].length - x[0].length).slice(0, 2).forEach(([w]) => { if (!out.some(o => norm(o).includes(norm(w)))) out.push(w); });
  const leaf = (b?.cats || [])[0]?.split(' / ').pop(); if (leaf && !out.includes(leaf)) out.push(leaf);
  return out.slice(0, 6);
}
function cleanOCR(t) {
  return t.replace(/[‐-]\s*\n\s*(?=[a-zäöüß])/g, '').replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').replace(/ ([,.;:!?])/g, '$1').trim();
}

/* ---------- Zitate: Texterkennung ---------- */
let ocrWorker;
async function localOCR(canvas, onProg) {
  const T = await loadScript('tesseract.min.js', 'Tesseract');
  if (!ocrWorker) {
    ocrWorker = T.createWorker('deu+eng', 1, {
      workerPath: new URL('worker.min.js', location.href).href,
      corePath: new URL('./', location.href).href,
      langPath: new URL('.', location.href).href.replace(/\/$/, ''),
      logger: m => S.ocrLog?.(m),
    });
  }
  S.ocrLog = m => { if (m.status === 'recognizing text') onProg(.3 + m.progress * .7); else if (m.progress) onProg(m.progress * .3); };
  const w = await ocrWorker;
  const { data } = await w.recognize(canvas);
  return cleanOCR(data.text);
}
async function claude(content) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': S.cfg.apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify({ model: S.cfg.model || 'claude-haiku-5-5', max_tokens: 1200, messages: [{ role: 'user', content }] }),
  });
  if (!r.ok) throw new Error('API ' + r.status);
  const j = await r.json(); const txt = j.content?.map(c => c.text || '').join('') || '';
  const m = txt.match(/\{[\s\S]*\}/); return JSON.parse(m ? m[0] : txt);
}
const AI_PROMPT = (b, withImg) => `${withImg ? 'Das Bild zeigt einen markierten Ausschnitt einer Buchseite. Transkribiere den Text exakt (Zeilenumbrüche und Silbentrennungen entfernen, Rechtschreibung nicht verändern).' : 'Hier ist ein Zitat aus einem Buch.'}
Buch: „${b?.title || ''}“ von ${b?.author || 'unbekannt'}.
Vergib 3–5 kurze, treffende deutsche Schlagworte zum Thema und Kontext des Zitats (z. B. Motive, Gefühle, Ideen), jeweils 1–2 Wörter.
Antworte nur mit JSON: {"text": "...", "keywords": ["...", "..."]}`;

/* ---------- Zitat-Erfassung ---------- */
function quoteFlow(bookId, existing) {
  const Q = existing ? { ...existing, kws: [...(existing.keywords || [])], edit: true } : { bookId: bookId || null, img: null, sel: null, text: '', page: '', kws: [], step: bookId ? 'photo' : 'book' };
  if (existing) Q.step = 'text';
  const sh = sheet('', { full: true, onClose: () => { S.ocrLog = null; } });
  const draw = () => {
    const b = book(Q.bookId);
    const bhead = b ? `<div class="row" style="margin:6px 0 4px">${coverHTML(b, ' style="width:40px"')}<div class="grow"><b>${esc(b.title)}</b><div class="muted" style="font-size:14px">${esc(b.author)}</div></div>${Q.edit ? '' : '<button class="chip" data-q="rebook">ändern</button>'}</div>` : (existing && (existing.author || existing.title) ? `<p class="muted" style="margin:4px 0">— ${esc(srcLine({ ...existing, page: '' }))}</p>` : '');
    let body = '';
    if (Q.step === 'book') {
      body = `<p class="lead">Aus welchem Buch stammt das Zitat?</p><div class="search">${I.search}<input id="qb" type="search" placeholder="Buch suchen …" autocomplete="off"></div><div id="qbl" style="margin-top:8px"></div>`;
    } else if (Q.step === 'photo') {
      body = `${bhead}<div class="big"><button data-q="shoot">${I.camera}<span><b>Seite fotografieren</b><small>Danach markierst du die Stelle mit dem Finger</small></span></button>
        <button data-q="typeit">${I.pen}<span><b>Zitat eintippen</b><small>Ohne Foto, direkt als Text</small></span></button></div>`;
    } else if (Q.step === 'mark') {
      body = `${bhead}<p class="lead" style="margin-top:8px">Zieh mit dem Finger einen Rahmen um die Stelle.</p>
        <div class="marker" id="mk"><img src="${Q.img.src}" alt="Fotografierte Buchseite"><div class="sel hidden" id="mksel"></div></div>
        <div class="progress hidden" id="qprog"><i></i></div><p class="muted hidden" id="qstat" style="text-align:center;margin:0"></p>
        <div class="row" style="margin-top:12px"><button class="btn ghost" data-q="shoot">${I.camera} Neu</button><button class="btn ghost" data-q="whole">Ganze Seite</button><button class="btn grow" data-q="ocr" id="ocrbtn">${I.spark} Text erkennen</button></div>`;
    } else {
      body = `${bhead}${Q.crop ? frameHTML(`<img src="${Q.crop}" alt="Markierte Stelle">`) : ''}
        <label for="qt">Zitat</label><textarea id="qt" rows="6" placeholder="Text des Zitats">${esc(Q.text)}</textarea>
        <div class="g2"><div><label for="qp">Seite</label><input id="qp" inputmode="numeric" value="${esc(Q.page)}"></div><div style="align-self:end"><button class="btn soft wide" data-q="autokw">${I.spark} Schlagworte</button></div></div>
        <label>Schlagworte</label><div class="kwedit" id="kws">${Q.kws.map((k, i) => `<button class="chip tag" data-q="rmkw" data-i="${i}">#${esc(k)} <span class="x">×</span></button>`).join('')}</div>
        <form class="row" id="kwf" style="margin-top:8px"><input id="kwin" placeholder="Schlagwort hinzufügen" autocomplete="off" enterkeyhint="done"><button class="btn soft" aria-label="Hinzufügen">${I.plus}</button></form>
        <div class="row" style="margin-top:20px">${Q.img ? `<button class="btn ghost" data-q="remark">Neu markieren</button>` : ''}<button class="btn grow" data-q="save">Zitat speichern</button></div>`;
    }
    sh.innerHTML = head(Q.edit ? 'Zitat bearbeiten' : 'Zitat erfassen') + body;
    if (Q.step === 'book') {
      const list = () => {
        const w = norm($('#qb', sh).value);
        const bs = S.books.filter(b => !w || norm(b.title + ' ' + b.author).includes(w)).sort((x, y) => (y.status === 'lese') - (x.status === 'lese') || y.added - x.added).slice(0, 40);
        $('#qbl', sh).innerHTML = bs.map(b => `<button class="pickrow" data-q="pick" data-id="${b.id}">${coverHTML(b)}<span class="grow"><b>${esc(b.title)}</b><br><span class="muted" style="font-size:14px">${esc(b.author)}</span></span></button>`).join('') || '<p class="muted">Kein Buch gefunden. Lege es zuerst in deinem Regal an.</p>';
      };
      $('#qb', sh).oninput = list; list();
    }
    if (Q.step === 'mark') bindMarker();
    if (Q.step === 'text') {
      $('#qt', sh).oninput = e => Q.text = e.target.value; $('#qp', sh).oninput = e => Q.page = e.target.value;
      $('#kwf', sh).onsubmit = e => { e.preventDefault(); const v = $('#kwin', sh).value.trim().replace(/^#/, ''); if (v && !Q.kws.includes(v)) { Q.kws.push(v); } draw(); $('#kwin', sh)?.focus(); };
    }
  };
  const bindMarker = () => {
    const mk = $('#mk', sh), sel = $('#mksel', sh); let st = null;
    const pt = e => { const r = mk.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
    const show = () => { if (!Q.sel) return sel.classList.add('hidden'); const s = Q.sel; sel.classList.remove('hidden'); Object.assign(sel.style, { left: s.x * 100 + '%', top: s.y * 100 + '%', width: s.w * 100 + '%', height: s.h * 100 + '%' }); };
    mk.onpointerdown = e => { mk.setPointerCapture(e.pointerId); st = pt(e); Q.sel = { x: st[0], y: st[1], w: 0, h: 0 }; show(); };
    mk.onpointermove = e => { if (!st) return; const p = pt(e); Q.sel = { x: Math.min(st[0], p[0]), y: Math.min(st[1], p[1]), w: Math.abs(p[0] - st[0]), h: Math.abs(p[1] - st[1]) }; show(); };
    mk.onpointerup = mk.onpointercancel = () => { st = null; if (Q.sel && (Q.sel.w < .03 || Q.sel.h < .015)) Q.sel = null; show(); };
    show();
  };
  const cropCanvas = () => {
    const im = Q.img, s = Q.sel || { x: 0, y: 0, w: 1, h: 1 };
    const sx = s.x * im.naturalWidth, sy = s.y * im.naturalHeight, sw = s.w * im.naturalWidth, sh2 = s.h * im.naturalHeight;
    const scale = Math.min(2, Math.max(1, 1400 / sw)); const c = document.createElement('canvas');
    c.width = Math.round(sw * scale); c.height = Math.round(sh2 * scale);
    const x = c.getContext('2d'); x.drawImage(im, sx, sy, sw, sh2, 0, 0, c.width, c.height); return c;
  };
  const prep = c => { // Graustufen + Kontrast für die lokale Erkennung
    const x = c.getContext('2d'); const d = x.getImageData(0, 0, c.width, c.height); const p = d.data;
    for (let i = 0; i < p.length; i += 4) { let g = .3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2]; g = Math.max(0, Math.min(255, (g - 128) * 1.5 + 140)); p[i] = p[i + 1] = p[i + 2] = g; }
    x.putImageData(d, 0, 0); return c;
  };
  const runOCR = async () => {
    const prog = $('#qprog', sh), stat = $('#qstat', sh), btn = $('#ocrbtn', sh);
    prog.classList.remove('hidden'); stat.classList.remove('hidden'); btn.disabled = true; btn.style.opacity = .5;
    const setP = v => { prog.firstElementChild.style.width = Math.round(v * 100) + '%'; };
    const c = cropCanvas(); const small = imgToCanvas(c, 900); Q.crop = small.toDataURL('image/jpeg', .7);
    const b = book(Q.bookId);
    try {
      if (S.cfg.apiKey) {
        stat.textContent = 'Claude liest die Stelle …'; setP(.4);
        try {
          const big = imgToCanvas(c, 1600).toDataURL('image/jpeg', .85).split(',')[1];
          const r = await claude([{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: big } }, { type: 'text', text: AI_PROMPT(b, true) }]);
          Q.text = r.text || ''; Q.kws = (r.keywords || []).slice(0, 6); setP(1);
        } catch (e) { toast('KI nicht erreichbar – nutze die Texterkennung auf dem Gerät'); }
      }
      if (!Q.text) {
        stat.textContent = 'Texterkennung läuft auf deinem iPhone …';
        Q.text = await localOCR(prep(c), setP); Q.kws = keywords(Q.text, b);
      }
      if (!Q.text) toast('Kein Text erkannt – tippe ihn einfach ein');
      Q.step = 'text'; draw();
    } catch (e) {
      console.error(e); toast('Texterkennung fehlgeschlagen – du kannst den Text eintippen'); Q.step = 'text'; draw();
    }
  };
  sh.addEventListener('click', async e => {
    const t = e.target.closest('[data-q]'); if (!t) return; const a = t.dataset.q;
    if (a === 'pick') { Q.bookId = t.dataset.id; Q.step = Q.text ? 'text' : 'photo'; draw(); }
    if (a === 'rebook') { Q.step = 'book'; draw(); }
    if (a === 'shoot') { const f = await pickFile(); if (!f) return; const im = await fileToImg(f); const c = imgToCanvas(im, 2400); Q.img = await loadImg(c.toDataURL('image/jpeg', .9)); Q.sel = null; Q.step = 'mark'; draw(); }
    if (a === 'typeit') { Q.step = 'text'; draw(); }
    if (a === 'whole') { Q.sel = null; runOCR(); }
    if (a === 'ocr') { if (!Q.sel) return toast('Markiere zuerst die Stelle – oder nimm die ganze Seite'); runOCR(); }
    if (a === 'remark') { Q.step = 'mark'; Q.text = ''; draw(); }
    if (a === 'rmkw') { Q.kws.splice(+t.dataset.i, 1); draw(); }
    if (a === 'autokw') {
      Q.text = $('#qt', sh).value; if (!Q.text.trim()) return toast('Erst den Text eingeben');
      if (S.cfg.apiKey) { try { t.textContent = '…'; const r = await claude([{ type: 'text', text: AI_PROMPT(book(Q.bookId), false) + '\n\nZitat: ' + Q.text }]); Q.kws = (r.keywords || []).slice(0, 6); draw(); return; } catch (err) { toast('KI nicht erreichbar – nutze lokale Schlagworte'); } }
      const add = keywords(Q.text, book(Q.bookId)); Q.kws = [...new Set([...Q.kws, ...add])].slice(0, 8); draw();
    }
    if (a === 'save') {
      Q.text = $('#qt', sh).value.trim(); Q.page = $('#qp', sh).value.trim();
      if (!Q.text) return toast('Das Zitat ist noch leer');
      if (!Q.bookId && !(existing && (existing.author || existing.title))) { Q.step = 'book'; return draw(); }
      if (!Q.kws.length) Q.kws = keywords(Q.text, book(Q.bookId));
      const q = existing || { id: uid(), created: Date.now() };
      Object.assign(q, { bookId: Q.bookId, text: Q.text, page: Q.page, keywords: Q.kws, crop: Q.crop || q.crop || '' });
      await saveQuote(q); closeSheet(); toast(existing ? 'Zitat gespeichert' : 'Ab in die Zitatsammlung ✓');
      if (S.view === 'quotes' || S.view === 'book') refresh(); else go('quotes');
    }
  });
  draw();
}

/* ---------- Ansicht: Zitate ---------- */
function vQuotes() {
  main.innerHTML = `${band('Zitate', S.quotes.length ? `${S.quotes.length} gesammelte Stellen` : 'deine Lieblingsstellen', '言葉', `<button class="ic" data-act="addquote" aria-label="Zitat erfassen">${I.camera}</button><button class="ic" data-act="qimport" aria-label="Zitate importieren">${I.up}</button>`)}
    <div class="bar"><div class="search">${I.search}<input id="qq" type="search" placeholder="Zitat, Buch, Autor, Schlagwort …" value="${esc(S.qq)}" autocomplete="off" aria-label="Zitate durchsuchen"><button class="sclr" data-act="sclr" aria-label="Suche leeren">${I.x}</button></div><div class="chips" id="ufchips"></div><div class="chips" id="kwchips"></div></div>
    <div class="qgrid" id="qlist"></div>`;
  $('#qq').oninput = e => { S.qq = e.target.value; e.target.parentNode.classList.toggle('has', !!S.qq); drawQuotes(); };
  $('#qq').parentNode.classList.toggle('has', !!S.qq);
  drawQuotes();
}
function drawQuotes() {
  const kc = {}; S.quotes.forEach(q => (q.keywords || []).forEach(k => kc[k] = (kc[k] || 0) + 1));
  const top = Object.entries(kc).sort((a, b) => b[1] - a[1]).slice(0, 24);
  $('#kwchips').innerHTML = (S.kw && !kc[S.kw] ? `<button class="chip on" data-act="kw" data-v="${esc(S.kw)}">#${esc(S.kw)} ×</button>` : '') + top.map(([k, n]) => `<button class="chip ${S.kw === k ? 'on' : ''}" data-act="kw" data-v="${esc(k)}" >#${esc(k)} <span class="n">${n}</span></button>`).join('');
  const nu = S.quotes.filter(q => q.used).length;
  $('#ufchips').innerHTML = S.quotes.length ? [['all', 'Alle', S.quotes.length], ['free', 'Noch frei', S.quotes.length - nu], ['used', 'Im Tagebuch', nu]].map(([k, l, n]) => `<button class="chip ${S.qused === k ? 'on' : ''}" data-act="qfilt" data-v="${k}">${l} <span style="opacity:.6">${n}</span></button>`).join('')
    + (nu ? '' : `<button class="chip tag" data-act="diary">Abgleich mit Notizen</button>`) : '';
  const w = norm(S.qq).split(/\s+/).filter(Boolean);
  const list = S.quotes.filter(q => {
    if (S.qused === 'free' && q.used || S.qused === 'used' && !q.used) return false;
    if (S.kw && !(q.keywords || []).includes(S.kw)) return false;
    if (!w.length) return true; const { author, title } = srcOf(q);
    const h = norm([q.text, title, author, (q.keywords || []).join(' ')].join(' ')); return w.every(x => h.includes(x));
  }).sort((a, b) => b.created - a.created);
  if (!S.quotes.length) { $('#qlist').innerHTML = `<div class="empty"><span class="seal s-yohaku"></span><span class="t">Noch keine Zitate.</span>Fotografiere eine Buchseite, markiere die Stelle – Yohaku erkennt den Text und vergibt passende Schlagworte.<div class="actions" style="justify-content:center;margin-top:18px"><button class="btn" data-act="addquote">${I.camera} Zitat erfassen</button><button class="btn ghost" data-act="qimport">${I.up} Liste importieren</button></div></div>`; return; }
  if (!list.length) { $('#qlist').innerHTML = `<div class="empty"><span class="t">Nichts gefunden.</span></div>`; return; }
  $('#qlist').innerHTML = list.map(q => {
    const { b, author, title } = srcOf(q);
    return `<article class="qcard${q.used ? ' used' : ''}">${q.used ? '<span class="usedmark">Im Tagebuch</span>' : ''}<blockquote>${esc(q.text)}</blockquote>
      <div class="src" ${b ? `data-act="open" data-id="${b.id}" role="link"` : ''}>— ${esc(author || 'Unbekannt')}${title ? `, <i>${esc(title)}</i>` : ''}${q.page ? `, S. ${esc(q.page)}` : ''}</div>
      <div class="kw">${(q.keywords || []).map(k => `<span>#${esc(k)}</span>`).join('')}</div>
      ${q.crop ? `<div class="orig hidden">${frameHTML(`<img src="${q.crop}" alt="Originalstelle">`)}</div>` : ''}
      <div class="qa">${q.crop ? `<button class="ic" data-act="qorig" aria-label="Originalfoto zeigen">${I.image}</button>` : ''}<button class="ic ${q.used ? 'on' : ''}" data-act="qused" data-id="${q.id}" aria-label="${q.used ? 'Im Tagebuch – wieder freigeben' : 'Als im Tagebuch benutzt markieren'}">${I.diary}</button><button class="ic" data-act="qshare" data-id="${q.id}" aria-label="Teilen">${I.share}</button><button class="ic" data-act="qedit" data-id="${q.id}" aria-label="Bearbeiten">${I.edit}</button><button class="ic" data-act="qdel" data-id="${q.id}" aria-label="Löschen">${I.trash}</button></div></article>`;
  }).join('');
}
function srcOf(q) { const b = book(q.bookId); return { b, author: b?.author || q.author || '', title: b?.title || q.title || '' }; }
function srcLine(q) { const { author, title } = srcOf(q); return [author, title].filter(Boolean).join(', ') + (q.page ? ', S. ' + q.page : ''); }
function quoteText(q) { const l = srcLine(q); return `„${q.text}“${l ? '\n— ' + l : ''}`; }
async function quoteImage(q) {
  // Teilbares Bild: zentriert auf Genkō-Yōshi-Blatt mit Doppelrahmen
  await Promise.all(['italic 400 60px Garamond', '500 30px Jost'].map(f => document.fonts?.load(f).catch(() => { })));
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = '#ece6d7'; x.fillRect(0, 0, W, H);
  try { const tex = await loadImg('paper.jpg'); x.fillStyle = x.createPattern(tex, 'repeat'); x.fillRect(0, 0, W, H); } catch (e) { }
  const g = 'rgba(179,53,42,.14)'; x.strokeStyle = g; x.lineWidth = 2;
  const L = 84, T = 84, R = W - 84, B = H - 84, cell = 57;
  for (let p = L; p <= R + 1; p += cell) { x.beginPath(); x.moveTo(p, T); x.lineTo(p, B); x.stroke(); }
  for (let p = T; p <= B + 1; p += cell) { x.beginPath(); x.moveTo(L, p); x.lineTo(R, p); x.stroke(); }
  x.strokeStyle = 'rgba(179,53,42,.35)'; x.lineWidth = 2; x.strokeRect(L - 14, T - 14, R - L + 28, B - T + 28); x.strokeRect(L - 22, T - 22, R - L + 44, B - T + 44);
  const wrap = (s, max) => { const out = []; let line = ''; for (const word of s.split(/\s+/)) { const t = line ? line + ' ' + word : word; if (x.measureText(t).width > max && line) { out.push(line); line = word; } else line = t; } out.push(line); return out; };
  let size = 66, lines;
  do { x.font = `italic 400 ${size}px Garamond, Georgia, serif`; lines = wrap('„' + q.text + '“', 780); size -= 3; } while (lines.length * size * 1.35 > 720 && size > 28);
  size += 3; x.font = `italic 400 ${size}px Garamond, Georgia, serif`; x.fillStyle = '#1f2329'; x.textAlign = 'center'; x.textBaseline = 'top';
  const lh = size * 1.35; let y = (H - lines.length * lh) / 2 - 70;
  lines.forEach(l => { x.fillText(l, W / 2, y); y += lh; });
  x.font = '500 26px Jost, sans-serif'; x.fillStyle = '#7a7366';
  const src = srcLine(q).toUpperCase();
  if (src) wrap(src, 760).forEach(l => { y += 26; x.fillText(l.split('').join(String.fromCharCode(8202)), W / 2, y); y += 14; });
  try { const sl = await loadImg('seal-yohaku.png'); x.globalCompositeOperation = 'multiply'; x.drawImage(sl, W / 2 - 55, Math.min(y + 60, H - 250), 110, 110); x.globalCompositeOperation = 'source-over'; } catch (e) { }
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  await saveFile('zitat.png', blob, 'image/png');
}


/* ---------- Zitatliste importieren ---------- */
const QUOTE_MARKS = /^[\s„“”"»«‚‘’'›‹]+|[\s„“”"»«‚‘’'›‹]+$/g;
function parseAttribution(a) {
  let page = '';
  a = a.replace(/[([]?\b(?:S\.|Seite|p\.|pp\.|page)\s*(\d+[a-z]?(?:\s*[-–]\s*\d+)?)[)\]]?/i, (m, n) => { page = n.replace(/\s/g, ''); return ''; });
  a = a.replace(/^[\s—–\-~―]+/, '').replace(/[\s,;.:()]+$/, '').trim();
  let author = '', title = '', m;
  if ((m = a.match(/[„“"»«*_]([^„“"»«*_]{2,})[“”"«»*_]/))) { title = m[1].trim(); author = a.replace(m[0], '').replace(/\b(in|aus|von)\b/gi, '').replace(/[,:()–—-]+/g, ' ').trim(); }
  else if ((m = a.match(/^(.+?)\s+von\s+(.+)$/i))) { title = m[1]; author = m[2]; }
  else if ((m = a.match(/^(.+?)\s*\((.+)\)$/))) { author = m[1]; title = m[2]; }
  else if ((m = a.match(/^(.+?)\s*(?:[,:]|\s[–—-]\s)\s*(.+)$/))) { author = m[1]; title = m[2]; }
  else author = a;
  return { author: author.replace(QUOTE_MARKS, '').trim(), title: title.replace(QUOTE_MARKS, '').trim(), page };
}
function parseQuoteText(txt) {
  txt = txt.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '').trim();
  let blocks = txt.split(/\n\s*\n+/);
  if (blocks.length === 1 && txt.split('\n').length > 2) blocks = txt.split('\n');
  const out = [];
  for (let blk of blocks) {
    blk = blk.trim().replace(/^(\d+[.)]|[*•·\-–])\s+/, ''); if (!blk) continue;
    let lines = blk.split('\n').map(l => l.trim()).filter(Boolean), attr = '';
    const last = lines[lines.length - 1];
    if (lines.length > 1 && (/^[—–\-~―(]/.test(last) || (/^\S.{0,80}$/.test(last) && !/[.!?…“"»]$/.test(last) && /[„“"»]$|[.!?…]["“”»]?$/.test(lines[lines.length - 2])))) { attr = last; lines.pop(); }
    let text = lines.join(' ');
    if (!attr) {
      const m = text.match(/^(.*?[„“”"»«.!?…])\s*(?:—|–|--|―|~|\s-\s)\s*([^„“”"»«]{2,140})$/) || text.match(/^(.*\S)\s+(?:—|―|--)\s*([^—]{2,140})$/) || text.match(/^(.*[.!?…“"»])\s*\(([^()]{2,100})\)$/);
      if (m) { text = m[1]; attr = m[2]; }
    }
    text = text.replace(QUOTE_MARKS, '').replace(/\s{2,}/g, ' ').trim();
    if (text.length < 3) continue;
    out.push({ text, ...(attr ? parseAttribution(attr) : { author: '', title: '', page: '' }) });
  }
  return out;
}
function parseQuoteCSV(txt) {
  const rows = parseCSV(txt); if (rows.length < 2) return null;
  const h = rows[0].map(x => norm(x));
  const col = re => h.findIndex(x => re.test(x));
  const c = { text: col(/zitat|quote|text|passage/), author: col(/autor|author|verfasser/), title: col(/buch|titel|title|werk|book|quelle/), page: col(/seite|page/), kw: col(/schlag|keyword|tag|thema/) };
  if (c.text < 0) return null;
  return rows.slice(1).map(r => ({ text: (r[c.text] || '').replace(QUOTE_MARKS, '').trim(), author: c.author >= 0 ? (r[c.author] || '').trim() : '', title: c.title >= 0 ? (r[c.title] || '').trim() : '', page: c.page >= 0 ? (r[c.page] || '').replace(/^\D+/, '').trim() : '', kws: c.kw >= 0 ? (r[c.kw] || '').split(/\s*[,;|#]\s*/).filter(Boolean) : [] })).filter(q => q.text.length > 2);
}
function matchBook(q) {
  if (!q.title && q.author && S.books.some(b => norm(b.title) === norm(q.author))) { q.title = q.author; q.author = ''; }
  const t = norm(q.title), a = norm(q.author);
  if (t) {
    const hit = S.books.find(b => norm(b.title) === t) || S.books.find(b => t.length > 4 && (norm(b.title).startsWith(t) || t.startsWith(norm(b.title))) && (!a || norm(b.author).includes(a.split(' ').pop())));
    if (hit) return hit;
  } else if (a) {
    const byA = S.books.filter(b => norm(b.author).includes(a));
    if (byA.length === 1) return null; // nur Autor angegeben: nicht raten
  }
  return null;
}
function quoteImportSheet() {
  const sh = sheet(`${head('Zitate importieren')}
    <p style="margin-top:0">Füge deine Zitatliste ein oder wähle eine Datei (.txt, .md oder .csv). Ein Zitat pro Absatz, Quelle in die letzte Zeile – Yohaku ordnet sie deinen Büchern zu.</p>
    <div class="example"><span style="display:block">„Man sieht nur mit dem Herzen gut.“<br>— Antoine de Saint-Exupéry, Der kleine Prinz, S. 72<br><br>Das Wesentliche ist für die Augen unsichtbar. – Der kleine Prinz</span></div>
    <textarea id="qi_t" rows="8" placeholder="Hier einfügen …"></textarea>
    <div class="row" style="margin-top:10px"><button class="btn ghost grow" id="qi_f">${I.up} Datei wählen</button><button class="btn grow" id="qi_go">Erkennen</button></div>
    <div id="qi_res"></div>`);
  const run = (txt, isCsv) => {
    const list = (isCsv || /^[^\n]*(zitat|quote)[^\n]*[;,\t]/i.test(txt)) ? parseQuoteCSV(txt) || parseQuoteText(txt) : parseQuoteText(txt);
    if (!list.length) return toast('Ich habe keine Zitate gefunden');
    list.forEach(q => { q.book = matchBook(q); });
    const matched = list.filter(q => q.book).length;
    const newTitles = [...new Set(list.filter(q => !q.book && q.title).map(q => norm(q.title)))].length;
    const noSrc = list.filter(q => !q.book && !q.title && !q.author).length;
    $('#qi_res', sh).innerHTML = `<h4 class="sh">${list.length} Zitate erkannt</h4>
      <p class="muted" style="margin:0;font-size:14px">${matched} passen zu Büchern in deinem Regal${newTitles ? ` · ${newTitles} Bücher sind neu` : ''}${noSrc ? ` · ${noSrc} ohne Quelle` : ''}</p>
      <ul class="qprev">${list.slice(0, 6).map(q => `<li><i>„${esc(q.text.length > 90 ? q.text.slice(0, 90) + '…' : q.text)}“</i><small>${q.book ? `<span class="badge" style="color:var(--green)">im Regal</span> ${esc(q.book.title)}` : q.title ? `<span class="badge" style="color:var(--blue)">neu</span> ${esc(q.title)}${q.author ? ' · ' + esc(q.author) : ''}` : q.author ? esc(q.author) : 'ohne Quelle'}${q.page ? ' · S. ' + esc(q.page) : ''}</small></li>`).join('')}${list.length > 6 ? `<li class="muted">… und ${list.length - 6} weitere</li>` : ''}</ul>
      ${newTitles ? `<label class="check"><input type="checkbox" id="qi_new" checked> Neue Bücher im Regal anlegen als <select id="qi_st" style="width:auto;padding:4px 8px;margin-left:4px">${Object.entries(STATUS).map(([k, l]) => `<option value="${k}" ${k === 'gelesen' ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
      <button class="btn wide" id="qi_save">${list.length} Zitate übernehmen</button>`;
    $('#qi_save', sh).onclick = async () => {
      const mk = $('#qi_new', sh)?.checked, st = $('#qi_st', sh)?.value || 'gelesen'; const made = {}; let n = 0;
      const existing = new Set(S.quotes.map(q => norm(q.text)));
      for (const q of list) {
        if (existing.has(norm(q.text))) continue;
        let b = q.book;
        if (!b && q.title && mk) {
          const k = norm(q.title);
          b = made[k] ||= newBook({ title: q.title, author: q.author, status: st, reads: st === 'gelesen' ? [] : [] });
          if (!book(b.id)) await saveBook(b);
        }
        const kws = q.kws?.length ? q.kws : keywords(q.text, b);
        await saveQuote({ id: uid(), created: Date.now() - n, bookId: b?.id || null, author: b ? '' : q.author, title: b ? '' : q.title, text: q.text, page: q.page, keywords: kws, crop: '' });
        existing.add(norm(q.text)); n++;
      }
      closeSheet(); toast(`${n} Zitate in der Sammlung ✓`); S.kw = null; S.qq = ''; go('quotes');
    };
  };
  $('#qi_go', sh).onclick = () => { const t = $('#qi_t', sh).value; if (!t.trim()) return toast('Erst etwas einfügen'); run(t); };
  $('#qi_f', sh).onclick = async () => {
    const f = await pickFile('.txt,.md,.csv,text/plain,text/csv,text/markdown'); if (!f) return;
    let t = await f.text(); if (t.includes('\uFFFD')) { try { t = new TextDecoder('windows-1252').decode(await f.arrayBuffer()); } catch (e) { } }
    $('#qi_t', sh).value = t.slice(0, 20000) + (t.length > 20000 ? '\n…' : ''); run(t, /\.csv$/i.test(f.name));
  };
}

/* ---------- CSV ---------- */
function parseCSV(txt) {
  txt = txt.replace(/^\uFEFF/, ''); const first = txt.split(/\r?\n/)[0];
  const d = [';', ',', '\t'].map(c => [c, first.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === d) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
const FIELDS = [
  ['title', 'Titel', /^(titel|title|buchtitel|name|buch)$/], ['author', 'Autor:in', /^(autor|autorin|autor\/in|author|autoren|authors|verfasser)/],
  ['isbn', 'ISBN', /isbn13|isbn|ean/], ['publisher', 'Verlag', /verlag|publisher/], ['year', 'Jahr', /jahr|year|erschienen/],
  ['pages', 'Seiten', /seiten|pages/], ['rating', 'Bewertung', /^(my rating|bewertung|rating|sterne|stars)/], ['status', 'Status', /status|exclusive shelf|lesestatus/],
  ['cats', 'Kategorien', /kategor|genre|categor|bookshelves|schlagw|tags/], ['lists', 'Listen', /^listen?$|^lists?$|^regal/], ['dateRead', 'Gelesen am', /gelesen am|date read|beendet|fertig/],
  ['dateStart', 'Begonnen am', /begonnen|date started|start/], ['loan', 'Verliehen an', /verliehen|ausgeliehen|lent|loan/], ['notes', 'Notizen', /notiz|notes|kommentar|my review|bemerkung/],
  ['cover', 'Cover-URL', /cover|bild-?url|image/],
];
function parseDate(s) {
  s = (s || '').trim(); let m;
  if ((m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  if ((m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})/))) return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${pad(m[2])}-${pad(m[1])}`;
  if ((m = s.match(/^(\d{4})$/))) return `${m[1]}-01-01`;
  return '';
}
function importSheet() {
  const sh = sheet(`${head('CSV importieren')}<p class="muted" style="margin-top:0">Eine Zeile pro Buch, erste Zeile mit Spaltennamen. Funktioniert mit Excel-, Numbers- oder Goodreads-Exporten. Mindestens Titel oder ISBN.</p>
    <button class="btn wide" id="csvpick">${I.up} CSV-Datei wählen</button><div id="csvmap"></div>`);
  $('#csvpick', sh).onclick = async () => {
    const f = await pickFile('.csv,text/csv,text/plain,.tsv,.txt'); if (!f) return;
    let txt = await f.text(); if (txt.includes('\uFFFD')) { try { txt = new TextDecoder('windows-1252').decode(await f.arrayBuffer()); } catch (e) { } }
    const rows = parseCSV(txt); if (rows.length < 2) return toast('In der Datei habe ich keine Bücher gefunden');
    const hdr = rows[0].map(h => h.trim()); const used = new Set();
    const guess = FIELDS.map(([k, , re]) => { let i = k === 'isbn' ? hdr.findIndex(h => /isbn.?13/i.test(h)) : -1; if (i < 0) i = hdr.findIndex((h, j) => !used.has(j) && re.test(h.toLowerCase())); if (i >= 0) used.add(i); return i; });
    $('#csvmap', sh).innerHTML = `<h4 class="sh">${rows.length - 1} Zeilen gefunden</h4><p class="lead">Passen die Spalten?</p>
      ${FIELDS.map(([k, l], fi) => `<div class="maprow"><span>${l}</span><select data-f="${k}"><option value="-1">–</option>${hdr.map((h, i) => `<option value="${i}" ${guess[fi] === i ? 'selected' : ''}>${esc(h || 'Spalte ' + (i + 1))} · ${esc((rows[1][i] || '').slice(0, 24))}</option>`).join('')}</select></div>`).join('')}
      <label class="check"><input type="checkbox" id="csvenrich" checked> Fehlende Cover &amp; Daten per ISBN online ergänzen</label>
      <button class="btn wide" id="csvgo">Importieren</button><div class="progress hidden" id="csvprog"><i></i></div><p class="muted" id="csvstat" style="text-align:center"></p>`;
    $('#csvgo', sh).onclick = () => runImport(rows, sh);
  };
}
async function runImport(rows, sh) {
  const map = {}; $$('[data-f]', sh).forEach(s => map[s.dataset.f] = +s.value);
  if (map.title < 0 && map.isbn < 0) return toast('Ordne bitte mindestens Titel oder ISBN zu');
  const get = (r, k) => map[k] >= 0 ? (r[map[k]] || '').trim() : '';
  const data = rows.slice(1);
  const maxRating = Math.max(0, ...data.map(r => parseFloat(get(r, 'rating').replace(',', '.')) || 0));
  const known = new Set(S.books.map(b => b.isbn).filter(Boolean)), knownT = new Set(S.books.map(b => norm(b.title + '|' + b.author)));
  const fresh = []; let skipped = 0;
  for (const r of data) {
    const isbnRaw = get(r, 'isbn'); const isbn = toIsbn13(isbnRaw) || isbnClean(isbnRaw);
    const title = get(r, 'title'); const author = get(r, 'author');
    if (!title && !isbn) continue;
    if ((isbn && known.has(isbn)) || (title && knownT.has(norm(title + '|' + author)))) { skipped++; continue; }
    let rating = parseFloat(get(r, 'rating').replace(',', '.')) || 0; if (maxRating > 5) rating = rating / 2; rating = Math.max(0, Math.min(5, Math.round(rating)));
    const st = norm(get(r, 'status')); const dr = parseDate(get(r, 'dateRead')), ds = parseDate(get(r, 'dateStart'));
    let status = 'ungelesen';
    if (/to-read|wunsch|want|merk/.test(st)) status = 'wunsch'; else if (/current|gerade|lesend|reading|aktuell/.test(st)) status = 'lese';
    else if (/abgebrochen|dnf|did-not/.test(st)) status = 'abgebrochen'; else if (/read|gelesen|fertig|ja|yes|^x$/.test(st) || dr) status = 'gelesen';
    const split = s => s.split(/\s*[|;,]\s*/).map(x => x.trim()).filter(Boolean);
    const cats = split(get(r, 'cats')).filter(c => !/^(to-read|read|currently-reading)$/.test(c)).map(normCat);
    const lists = split(get(r, 'lists')); lists.forEach(l => { if (!S.cfg.lists.includes(l)) S.cfg.lists.push(l); });
    const loanTo = get(r, 'loan');
    const b = newBook({
      title: title || ('ISBN ' + isbn), author, isbn, publisher: get(r, 'publisher'), year: (get(r, 'year').match(/\d{4}/) || [''])[0],
      pages: get(r, 'pages').replace(/\D/g, ''), rating, status, cats, lists, notes: get(r, 'notes'), cover: /^https:\/\//.test(get(r, 'cover')) ? get(r, 'cover') : '',
      reads: dr || ds ? [{ start: ds, end: dr }] : [], loans: loanTo ? [{ id: uid(), to: loanTo, date: today(), back: '' }] : [],
    });
    b.added = Date.now() - fresh.length; b._title = !title;
    fresh.push(b); if (isbn) known.add(isbn); knownT.add(norm(b.title + '|' + author));
  }
  fresh.forEach(b => delete b._title);
  S.books.push(...fresh); await DB.putMany('books', fresh); await saveCfg();
  const enrich = $('#csvenrich', sh).checked ? fresh.filter(b => b.isbn && b.isbn.length === 13 && (!b.cover || !b.author || b.title.startsWith('ISBN '))) : [];
  $('#csvgo', sh).classList.add('hidden');
  const stat = $('#csvstat', sh), prog = $('#csvprog', sh);
  stat.textContent = `${fresh.length} Bücher importiert${skipped ? `, ${skipped} Doppelte übersprungen` : ''}.`;
  refresh();
  if (!enrich.length) { setTimeout(() => closeSheet(), 1200); toast(`${fresh.length} Bücher importiert`); return; }
  prog.classList.remove('hidden');
  stat.textContent += ` Ergänze Cover … (du kannst das Fenster schließen)`;
  let n = 0;
  for (const b of enrich) {
    const r = await lookup(b.isbn).catch(() => null);
    if (r) {
      if (b.title.startsWith('ISBN ') && r.title) b.title = r.title;
      for (const k of ['author', 'publisher', 'year', 'pages', 'cover', 'desc']) if (!b[k] && r[k]) b[k] = r[k];
      if (!b.cats.length && r.cats?.length) b.cats = r.cats;
      await DB.put('books', b);
    }
    n++; prog.firstElementChild.style.width = (n / enrich.length * 100) + '%';
    if (n % 10 === 0 && !S.sheet && S.view === 'books') drawBooks();
    await sleep(250);
  }
  toast(`Fertig: ${n} Bücher online ergänzt`); if (S.sheet?.sh === sh) closeSheet(); refresh();
}
function exportCSV() {
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const hdr = ['Titel', 'Autor', 'ISBN', 'Verlag', 'Jahr', 'Seiten', 'Status', 'Bewertung', 'Kategorien', 'Listen', 'Gelesen', 'Verliehen an', 'Verliehen seit', 'Notizen', 'Hinzugefügt', 'Cover-URL'];
  const rows = S.books.map(b => { const l = curLoan(b); return [b.title, b.author, b.isbn, b.publisher, b.year, b.pages, STATUS[b.status], b.rating || '', (b.cats || []).join(' | '), (b.lists || []).join(' | '), (b.reads || []).map(r => [fmtD(r.start), fmtD(r.end)].filter(Boolean).join('–')).join(' | '), l?.to || '', l ? fmtD(l.date) : '', b.notes, new Date(b.added).toLocaleDateString('de-DE'), /^https/.test(b.cover) ? b.cover : '']; });
  const csv = '\uFEFF' + [hdr, ...rows].map(r => r.map(q).join(';')).join('\r\n');
  saveFile(`yohaku-buecher-${today()}.csv`, csv, 'text/csv');
}
async function backup() {
  const { apiKey, ...cfg } = S.cfg;
  const ok = await saveFile(`yohaku-backup-${today()}.json`, JSON.stringify({ app: 'yohaku', v: 1, date: new Date().toISOString(), cfg, books: S.books, quotes: S.quotes }), 'application/json');
  if (ok) { S.cfg.lastBackup = Date.now(); await saveCfg(); toast('Backup gesichert'); refresh(); }
}
async function restore() {
  const f = await pickFile('.json,application/json'); if (!f) return;
  try {
    const j = JSON.parse(await f.text()); if (!['yohaku', 'margin', 'eselsohr'].includes(j.app)) throw new Error();
    if (!(await ask(`Backup vom ${new Date(j.date).toLocaleDateString('de-DE')} mit ${j.books.length} Büchern und ${j.quotes.length} Zitaten einspielen? Gleiche Einträge werden überschrieben, alles andere bleibt.`, 'Einspielen'))) return;
    await DB.putMany('books', j.books); await DB.putMany('quotes', j.quotes);
    S.cfg.lists = [...new Set([...S.cfg.lists, ...(j.cfg?.lists || [])])]; await saveCfg();
    await load(); refresh(); toast('Backup eingespielt');
  } catch (e) { toast('Das ist keine gültige Yohaku-Sicherung'); }
}
function aiSheet() {
  const sh = sheet(`${head('KI-Zitathilfe')}<p style="margin-top:0">Optional. Ohne Schlüssel erkennt Yohaku den Text direkt auf deinem iPhone und vergibt Schlagworte selbst. Mit einem eigenen Anthropic-API-Schlüssel liest Claude die markierte Stelle – deutlich genauer – und findet passendere Schlagworte.</p>
    <p class="muted" style="font-size:14px">Der Schlüssel bleibt nur auf diesem Gerät gespeichert und wird nicht in Backups übernommen. Kosten entstehen pro Zitat bei Anthropic (Bruchteile eines Cents).</p>
    <form id="aif"><label for="ai_k">API-Schlüssel</label><input id="ai_k" type="password" autocomplete="off" value="${esc(S.cfg.apiKey)}" placeholder="sk-ant-…">
    <label for="ai_m">Modell</label><input id="ai_m" value="${esc(S.cfg.model)}" autocomplete="off">
    <div class="row" style="margin-top:18px"><button type="button" class="btn ghost" id="ai_rm">Entfernen</button><button class="btn grow">Speichern</button></div></form>`);
  $('#ai_rm', sh).onclick = async () => { S.cfg.apiKey = ''; await saveCfg(); closeSheet(); toast('Schlüssel entfernt'); refresh(); };
  $('#aif', sh).onsubmit = async e => { e.preventDefault(); S.cfg.apiKey = $('#ai_k', sh).value.trim(); S.cfg.model = $('#ai_m', sh).value.trim() || 'claude-haiku-5-5'; await saveCfg(); closeSheet(); toast('Gespeichert'); refresh(); };
}

/* ---------- Ansicht: Mehr ---------- */
function vMore() {
  const y = new Date().getFullYear();
  const readYear = S.books.filter(b => (b.reads || []).some(r => (r.end || '').startsWith(y)));
  const pages = readYear.reduce((s, b) => s + (+b.pages || 0), 0);
  const stats = [[S.books.length, 'Bücher'], [readYear.length, `gelesen ${y}`], [pages.toLocaleString('de-DE'), `Seiten ${y}`], [S.books.filter(b => b.status === 'ungelesen').length, 'ungelesen'], [S.books.filter(curLoan).length, 'verliehen'], [S.quotes.length, 'Zitate']];
  const item = (act, ic, t, s) => `<li><button data-act="${act}">${ic}<span class="grow">${t}${s ? `<small>${s}</small>` : ''}</span></button></li>`;
  main.innerHTML = `${band('Mehr', 'Statistik &amp; Daten', '記録')}
    <div class="stats">${stats.map(([n, l]) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`).join('')}</div>
    <details class="ana" id="ana"><summary>Analyse<small>Lesen im Zeitverlauf</small></summary>${analysisHTML()}</details>
    <h4 class="sh">Stempel</h4>
    <div class="legend">${Object.entries(SEALS).map(([k, [c, l]]) => `<div><span class="seal s-${k}"></span><span>${l}</span></div>`).join('')}</div>
    <h4 class="sh">Daten</h4>
    <ul class="menu">${item('import', I.up, 'Bestand importieren (CSV)', 'Aus Excel, Numbers oder Goodreads')}${item('enrich', I.search, 'ISBN & Cover suchen', `${S.books.filter(b => !b.isbn || !b.cover).length} Bücher unvollständig`)}${item('qimport', I.quote, 'Zitate importieren', 'Deine Zitatliste als Text oder CSV')}${item('export', I.down, 'Bücherliste exportieren (CSV)', 'Für Excel, Numbers, Google Sheets & andere Apps')}${item('listexport', I.down, 'Bücherliste als Dokument', 'Schön formatiert – zum Lesen, Drucken oder als PDF')}${item('authors', I.edit, 'Autorennamen vereinheitlichen', 'Schreibweisen & Reihenfolge angleichen')}${item('diary', I.diary, 'Tagebuch-Abgleich', 'Benutzte Zitate aus einer Notizliste übernehmen')}
      ${item('backup', I.down, 'Komplettes Backup sichern', S.cfg.lastBackup ? `Zuletzt am ${new Date(S.cfg.lastBackup).toLocaleDateString('de-DE')}` : 'Noch nie gesichert – z. B. in iCloud Drive')}${item('restore', I.up, 'Backup wiederherstellen', '')}</ul>
    <h4 class="sh">Einstellungen</h4>
    <ul class="menu">${item('ai', I.spark, 'KI-Zitathilfe', S.cfg.apiKey ? 'Aktiv – Claude liest deine Zitate' : 'Optional, mit eigenem API-Schlüssel')}${item('conntest', I.spark, 'Verbindung prüfen', 'Welche Suchdienste antworten?')}${item('install', I.home, 'Auf den Home-Bildschirm', 'So wird Yohaku zur App')}${item('wipe', I.trash, 'Alle Daten löschen', '')}</ul>
    <p class="foot"><span class="seal s-yohaku"></span>Yohaku · 余白 · Version ${APP_VERSION}<br>Deine Daten bleiben auf diesem Gerät. Sichere ab und zu ein Backup.</p>`;
}

/* ---------- Analyse ---------- */
function analysisHTML() {
  const fmt = n => Math.round(n).toLocaleString('de-DE');
  const reads = S.books.flatMap(b => (b.reads || []).filter(r => r.end).map(r => ({ b, y: r.end.slice(0, 4), r })));
  const cy = new Date().getFullYear();
  const y0 = Math.min(cy - 4, ...reads.map(x => +x.y).filter(Boolean));
  const years = []; for (let y = cy; y >= Math.max(y0, cy - 14); y--) years.push(String(y));
  const per = years.map(y => { const rs = reads.filter(x => x.y === y); return { y, n: rs.length, p: rs.reduce((s, x) => s + (+x.b.pages || 0), 0) }; });
  const maxN = Math.max(1, ...per.map(x => x.n)), maxP = Math.max(1, ...per.map(x => x.p));
  const bars = (key, max, f) => `<div class="bars">${per.map(x => `<div class="br"><span class="yl">${x.y}</span><span class="bt"><i style="width:${x[key] / max * 100}%"></i></span><b>${f(x[key])}</b></div>`).join('')}</div>`;
  const reread = S.books.filter(b => (b.reads || []).length > 1).sort((a, b) => b.reads.length - a.reads.length).slice(0, 10);
  const count = arr => Object.entries(arr.reduce((m, k) => (k && (m[k] = (m[k] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]);
  const readBooks = S.books.filter(b => b.status === 'gelesen' || (b.reads || []).some(r => r.end));
  const topA = count(readBooks.map(b => b.author)).slice(0, 8);
  const topAll = count(S.books.map(b => b.author)).slice(0, 8);
  const topC = count(S.books.flatMap(b => (b.cats || []).map(c => c.split(' / ')[0]))).slice(0, 8);
  const rated = S.books.filter(b => b.rating);
  const dist = [5, 4, 3, 2, 1].map(n => [n, S.books.filter(b => b.rating === n).length]); const maxD = Math.max(1, ...dist.map(d => d[1]));
  const durs = reads.filter(x => x.r.start).map(x => (new Date(x.r.end) - new Date(x.r.start)) / 864e5).filter(d => d >= 0 && d < 400);
  const qa = count(S.quotes.map(q => srcOf(q).author)).slice(0, 6);
  const list = (rows, unit) => rows.length ? `<ol class="rank">${rows.map(([k, n]) => `<li><span class="grow">${esc(k)}</span><b>${n}${unit ? ' ' + unit : ''}</b></li>`).join('')}</ol>` : '<p class="muted center">Noch zu wenig Daten.</p>';
  const tot = per.reduce((s, x) => s + x.n, 0);
  return `<div class="anab">
    <div class="stats">${[[reads.length, 'Lesungen gesamt'], [fmt(reads.reduce((s, x) => s + (+x.b.pages || 0), 0)), 'Seiten gesamt'], [rated.length ? (rated.reduce((s, b) => s + b.rating, 0) / rated.length).toFixed(1).replace('.', ',') + ' ★' : '–', 'Ø Bewertung'],
      [tot ? (tot / per.filter(x => x.n).length || 0).toFixed(1).replace('.', ',') : '–', 'Ø Bücher / Jahr'], [durs.length ? fmt(durs.reduce((a, b) => a + b, 0) / durs.length) : '–', 'Ø Tage / Buch'], [S.quotes.filter(q => q.used).length + ' / ' + S.quotes.length, 'Zitate im Tagebuch']].map(([n, l]) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`).join('')}</div>
    <h5>Gelesene Bücher pro Jahr</h5>${bars('n', maxN, n => n)}
    <h5>Gelesene Seiten pro Jahr</h5>${bars('p', maxP, fmt)}
    ${reads.length < S.books.filter(b => b.status === 'gelesen').length ? `<p class="muted" style="font-size:13px;text-align:center">${S.books.filter(b => b.status === 'gelesen' && !(b.reads || []).some(r => r.end)).length} gelesene Bücher haben kein Datum und fehlen hier.</p>` : ''}
    <h5>Am häufigsten gelesen</h5>${reread.length ? `<ol class="rank">${reread.map(b => `<li data-act="open" data-id="${b.id}"><span class="grow"><i>${esc(b.title)}</i><small>${esc(b.author || '')}</small></span><b>${b.reads.length}×</b></li>`).join('')}</ol>` : '<p class="muted center">Noch kein Buch mehrfach gelesen – oder die Lesezeiten fehlen.</p>'}
    <h5>Bewertungen</h5><div class="bars">${dist.map(([n, c]) => `<div class="br"><span class="yl">${'★'.repeat(n)}</span><span class="bt"><i style="width:${c / maxD * 100}%"></i></span><b>${c}</b></div>`).join('')}</div>
    <h5>Meistgelesene Autor:innen</h5>${list(topA, '')}
    <h5>Meiste Bücher im Regal</h5>${list(topAll, '')}
    ${topC.length ? `<h5>Kategorien</h5>${list(topC, '')}` : ''}
    ${qa.length ? `<h5>Meiste Zitate</h5>${list(qa, '')}` : ''}</div>`;
}

/* ---------- Bücherliste als Dokument ---------- */
function exportList() {
  const ln = a => (a || '').trim().split(' ').pop();
  const by = {}; for (const b of S.books) (by[b.author || 'Ohne Angabe'] ||= []).push(b);
  const authors = Object.keys(by).sort((x, y) => ln(x).localeCompare(ln(y), 'de') || x.localeCompare(y, 'de'));
  const st = { gelesen: 'gelesen', lese: 'lese gerade', ungelesen: '', wunsch: 'Wunschliste', abgebrochen: 'abgebrochen' };
  const row = b => { const rd = (b.reads || []).map(r => r.end).filter(Boolean).map(d => new Date(d).getFullYear()); const l = curLoan(b);
    return `<li><span class="t">${esc(b.title || 'Ohne Titel')}</span>${b.year ? ` <span class="m">(${esc(b.year)})</span>` : ''}${b.rating ? ` <span class="s">${'★'.repeat(b.rating)}</span>` : ''}<span class="m">${[rd.length ? 'gelesen ' + [...new Set(rd)].join(', ') : st[b.status], l ? 'verliehen an ' + esc(l.to) : '', (b.lists || []).join(', ')].filter(Boolean).join(' · ')}</span></li>`; };
  const html = `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Meine Bücher</title>
<style>body{font:16px/1.45 Georgia,'Times New Roman',serif;color:#1c2333;max-width:760px;margin:0 auto;padding:40px 24px;background:#fbf8f1}
h1{font-weight:400;font-size:34px;text-align:center;margin:0}.sub{text-align:center;color:#7a7466;font:13px/1.4 -apple-system,Helvetica,sans-serif;letter-spacing:.12em;text-transform:uppercase;margin:8px 0 36px}
h2{font-size:15px;font-family:-apple-system,Helvetica,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#2a3a6b;border-bottom:1px solid #d8d0bd;padding-bottom:4px;margin:26px 0 8px;break-after:avoid}
ul{list-style:none;padding:0;margin:0}li{padding:3px 0;break-inside:avoid}.t{font-style:italic}.m{color:#7a7466;font-size:13px;font-family:-apple-system,Helvetica,sans-serif}li .m:last-child:not(:empty)::before{content:' — '}.s{color:#b3352a;font-size:13px;letter-spacing:1px}
@media print{body{background:none;padding:0}@page{margin:18mm}}</style></head><body>
<h1>Meine Bücher</h1><p class="sub">${S.books.length} Bücher · ${S.books.filter(b => b.status === 'gelesen').length} gelesen · Stand ${new Date().toLocaleDateString('de-DE')}</p>
${authors.map(a => `<h2>${esc(a)}</h2><ul>${by[a].sort((x, y) => (x.title || '').localeCompare(y.title || '', 'de')).map(row).join('')}</ul>`).join('')}
</body></html>`;
  saveFile(`Meine Buecher ${today()}.html`, html, 'text/html');
}

/* ---------- Autorennamen vereinheitlichen ---------- */
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 3) return 9;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[b.length];
}
function authorGroups() {
  const cnt = {}, nb = {}, nq = {}; const add = (a, m) => { a = (a || '').trim(); if (a && !/^\?+$/.test(a)) { cnt[a] = (cnt[a] || 0) + (m === nb ? 3 : 1); m[a] = (m[a] || 0) + 1; } };
  S.books.forEach(b => add(b.author, nb)); S.quotes.forEach(q => { if (!q.bookId) add(q.author, nq); });
  const names = Object.keys(cnt); const toks = n => norm(fixAuthor(n)).replace(/[^a-z0-9 ]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  const T = names.map(toks); const par = names.map((_, i) => i); const f = i => par[i] === i ? i : (par[i] = f(par[i]));
  const compat = (x, y) => { // Vornamen passen zusammen: leer, Teilmenge oder Initialen
    if (!x.length || !y.length) return true;
    const [s, l] = x.length <= y.length ? [x, y] : [y, x];
    if (s.every(t => l.includes(t))) return true;
    if (s.length === l.length && s.every((t, i) => t === l[i] || (t.length === 1 && l[i][0] === t) || (l[i].length === 1 && t[0] === l[i]))) return true;
    return false;
  };
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    const a = T[i], b = T[j]; if (!a.length || !b.length) continue;
    const ka = a.join(' '), kb = b.join(' ');
    let same = ka === kb || (Math.min(ka.length, kb.length) >= 9 && lev(ka, kb) <= 2) || (Math.min(ka.length, kb.length) >= 5 && lev(ka, kb) <= 1);
    if (!same) { const la = a[a.length - 1], lb = b[b.length - 1];
      if ((la === lb || (la.length >= 6 && lev(la, lb) <= 1)) && la.length >= 3 && compat(a.slice(0, -1), b.slice(0, -1))) same = true; }
    if (same) par[f(i)] = f(j);
  }
  const g = {}; names.forEach((n, i) => (g[f(i)] ||= []).push(n));
  return Object.values(g).map(vs => {
    vs.sort((x, y) => cnt[y] - cnt[x] || (fixAuthor(y) === y) - (fixAuthor(x) === x) || y.length - x.length);
    const best = fixAuthor(vs[0]);
    return { vs, cnt, nb, nq, best };
  }).filter(x => x.vs.length > 1 || x.best !== x.vs[0]).sort((a, b) => a.best.localeCompare(b.best, 'de'));
}
function authorSheet() {
  const gs = authorGroups();
  const sh = sheet(`${head('Autorennamen')}<p class="lead">Yohaku sucht unterschiedliche Schreibweisen und „Nachname, Vorname“. Neue Einträge werden ab jetzt automatisch als „Vorname Nachname“ gespeichert – diese Prüfung kannst du jederzeit wiederholen.</p>
    ${gs.length ? `<p class="muted center" style="font-size:13px">${gs.length} Vorschläge · tippe eine Variante an oder schreib den Namen selbst</p><ul class="agrp">${gs.map((x, i) => `<li><label class="check" style="margin:0"><input type="checkbox" data-g="${i}" checked><input class="an" data-n="${i}" value="${esc(x.best)}"></label>
      <div class="cats">${x.vs.map(v => `<button class="chip tag" data-pick="${i}" data-v="${esc(v)}">${esc(v)} <span class="muted">${[x.nb[v] && x.nb[v] + ' B.', x.nq[v] && x.nq[v] + ' Z.'].filter(Boolean).join(' ')}</span></button>`).join('')}</div></li>`).join('')}</ul>
      <button class="btn wide" id="au_go">Übernehmen</button>` : '<p class="center" style="font:italic 19px var(--serif);margin:30px 0">Alles einheitlich. ✓</p>'}`, { full: gs.length > 4 });
  sh.addEventListener('click', e => { const p = e.target.closest('[data-pick]'); if (p) $(`[data-n="${p.dataset.pick}"]`, sh).value = fixAuthor(p.dataset.v); });
  $('#au_go', sh)?.addEventListener('click', async () => {
    const map = {}; gs.forEach((x, i) => { if (!$(`[data-g="${i}"]`, sh).checked) return; const to = $(`[data-n="${i}"]`, sh).value.trim(); if (to) x.vs.forEach(v => map[v] = to); });
    const cb = S.books.filter(b => map[(b.author || '').trim()] && map[b.author.trim()] !== b.author); cb.forEach(b => b.author = map[b.author.trim()]);
    const cq = S.quotes.filter(q => map[(q.author || '').trim()] && map[q.author.trim()] !== q.author); cq.forEach(q => q.author = map[q.author.trim()]);
    await DB.putMany('books', cb); await DB.putMany('quotes', cq);
    closeSheet(); refresh(); toast(`${cb.length} Bücher und ${cq.length} Zitate angepasst`);
  });
}

/* ---------- Tagebuch-Abgleich: abgehakte Zitate aus einer Notizliste ---------- */
function parseChecklist(txt) {
  const items = []; let cur = null;
  for (const raw of txt.split(/\r?\n/)) {
    const m = raw.match(/^\s*(?:[-*•]\s*)?(✓|✔|☑|✅|\[[xX]\]|◦|○|☐|⁃|\[ \])\s*(.*)$/);
    if (m) { cur = { done: /✓|✔|☑|✅|\[[xX]\]/.test(m[1]), text: m[2].trim() }; items.push(cur); }
    else if (cur && raw.trim()) cur.text += '\n' + raw.trim();
  }
  return items.filter(x => x.text.replace(/[.…\s]/g, '').length > 3);
}
const QK = new WeakMap();
function matchQuote(text) {
  const body = t => { const i = Math.max(t.lastIndexOf(' - '), t.lastIndexOf(' – ')); return i > 10 ? t.slice(0, i) : t; };
  const k = s => norm(s).replace(/[^a-z0-9]+/g, ' ').trim();
  const bg = s => { const o = new Set(); for (let i = 0; i < s.length - 1; i++) o.add(s.slice(i, i + 2)); return o; };
  const t = k(body(text)); const tb = bg(t); let best = null, bs = 0;
  for (const q of S.quotes) {
    let c = QK.get(q); if (!c || c.t !== q.text) { const kk = k(q.text); c = { t: q.text, k: kk, b: bg(kk) }; QK.set(q, c); } const qk = c.k; if (!qk) continue;
    if (Math.min(qk.length, t.length) > 14 && (qk.includes(t) || t.includes(qk))) return q;
    const qb = c.b; let n = 0; for (const x of tb) if (qb.has(x)) n++;
    const d = 2 * n / (tb.size + qb.size || 1); if (d > bs) { bs = d; best = q; }
  }
  return bs >= 0.8 ? best : null;
}
function diarySheet() {
  const sh = sheet(`${head('Tagebuch-Abgleich')}<p class="lead">Füge deine Notizliste ein oder wähle die Textdatei. Abgehakte Zitate (✓) werden als „im Tagebuch“ markiert.</p>
    <textarea id="dy_t" rows="6" placeholder="✓ Nichts bleibt, mein Herz … – Erich Kästner"></textarea>
    <div class="row" style="margin-top:10px"><button class="btn ghost grow" id="dy_f">${I.up} Datei wählen</button><button class="btn grow" id="dy_go">Prüfen</button></div><div id="dy_r"></div>`, { full: true });
  const run = () => {
    const items = parseChecklist($('#dy_t', sh).value); const done = items.filter(x => x.done);
    if (!items.length) return toast('Keine Häkchen-Liste erkannt');
    const hits = [], miss = []; for (const x of done) { const q = matchQuote(x.text); q ? hits.push(q) : miss.push(x.text); }
    const uniq = [...new Set(hits)]; const fav = uniq.filter(q => (q.keywords || []).includes('Favorit')).length;
    $('#dy_r', sh).innerHTML = `<div class="stats" style="margin-top:18px">${[[items.length, 'Einträge'], [done.length, 'abgehakt'], [uniq.length, 'zugeordnet']].map(([n, l]) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`).join('')}</div>
      ${fav ? `<label class="check"><input type="checkbox" id="dy_fav" checked> Schlagwort „Favorit“ bei diesen ${fav} Zitaten entfernen <small class="muted" style="display:block">Beim ersten Import hatte ich deine Häkchen als „Favorit“ gedeutet.</small></label>` : ''}
      ${uniq.length ? `<button class="btn wide" id="dy_ok" style="margin-top:14px">${uniq.length} Zitate als „im Tagebuch“ markieren</button>` : ''}
      ${miss.length ? `<h4 class="sh">Nicht gefunden (${miss.length})</h4><ul class="qprev">${miss.map(m => `<li>${esc(m.slice(0, 160))}</li>`).join('')}</ul><p class="muted" style="font-size:13px">Diese Zitate sind (noch) nicht in Yohaku – importiere sie oder markiere sie später direkt am Zitat.</p>` : ''}`;
    $('#dy_ok', sh)?.addEventListener('click', async () => {
      const rmFav = $('#dy_fav', sh)?.checked; const d = today();
      for (const q of uniq) { q.used ||= d; if (rmFav) q.keywords = (q.keywords || []).filter(k => k !== 'Favorit'); }
      await DB.putMany('quotes', uniq);
      closeSheet(); S.qused = 'used'; go('quotes'); toast(`${uniq.length} Zitate im Tagebuch`);
    });
  };
  $('#dy_go', sh).onclick = run;
  $('#dy_f', sh).onclick = async () => { const f = await pickFile('.txt,.md,text/plain'); if (!f) return; $('#dy_t', sh).value = await f.text(); run(); };
}

/* ---------- Mehrfachauswahl: Eigenschaften für viele Bücher zugleich ---------- */
function startSelect(id) {
  S.sel = new Set(id ? [id] : []); document.body.classList.add('selecting');
  let bar = $('#selbar');
  if (!bar) {
    bar = document.createElement('div'); bar.id = 'selbar';
    bar.innerHTML = `<div class="selhead"><button class="linkbtn" data-act="selall"></button><b id="selcount"></b><button class="linkbtn" data-act="seldone">Fertig</button></div>
      <div class="selacts">${[['rate', I.star, 'Sterne'], ['status', I.book, 'Status'], ['lists', I.heart, 'Listen'], ['cat', I.shelf, 'Kategorie'], ['del', I.trash, 'Löschen']].map(([k, ic, l]) => `<button data-act="bulk" data-v="${k}">${ic}<span>${l}</span></button>`).join('')}</div>`;
    document.body.append(bar);
  }
  navigator.vibrate?.(15); drawBooks(); updSel();
}
function endSelect() { S.sel = null; document.body.classList.remove('selecting'); $('#selbar')?.remove(); if (S.view === 'books') drawBooks(); }
function updSel() {
  if (!S.sel) return; const n = S.sel.size, all = filtered().length;
  $('#selcount').textContent = n ? `${n} ${n === 1 ? 'Buch' : 'Bücher'} ausgewählt` : 'Bücher antippen';
  $('[data-act="selall"]').textContent = n && n === all ? 'Keine' : `Alle (${all})`;
  $$('#selbar .selacts button').forEach(b => b.disabled = !n);
}
const selBooks = () => S.books.filter(b => S.sel?.has(b.id));
async function bulkSave(books, msg) { await DB.putMany('books', books); closeSheet(); drawBooks(); toast(msg); }
function bulkSheet(kind) {
  const bs = selBooks(); if (!bs.length) return; const n = `${bs.length} ${bs.length === 1 ? 'Buch' : 'Bücher'}`;
  if (kind === 'rate') {
    const sh = sheet(`${head('Sterne vergeben')}<p class="lead">für ${n}</p><div class="rate" style="margin:18px 0">${[1, 2, 3, 4, 5].map(v => `<button data-r="${v}" aria-label="${v} Sterne">${I.star}</button>`).join('')}</div><button class="btn ghost wide" data-r="0">Bewertung entfernen</button>`);
    $$('.rate button', sh).forEach((b, i, a) => { b.onpointerenter = () => a.forEach((x, j) => x.classList.toggle('off', j > i)); });
    sh.onclick = e => { const t = e.target.closest('[data-r]'); if (!t) return; const v = +t.dataset.r; bs.forEach(b => b.rating = v); bulkSave(bs, v ? `${n}: ${v} ${v === 1 ? 'Stern' : 'Sterne'}` : `${n}: Bewertung entfernt`); };
  }
  if (kind === 'status') {
    const sh = sheet(`${head('Status setzen')}<p class="lead">für ${n}</p><div class="seg" style="margin:16px 0">${Object.entries(STATUS).map(([k, l]) => `<button class="chip" data-s="${k}">${l}</button>`).join('')}</div>
      <label class="check"><input type="checkbox" id="bk_date"> Bei „Gelesen“ heute als Lesedatum eintragen</label>`);
    sh.onclick = e => {
      const t = e.target.closest('[data-s]'); if (!t) return; const v = t.dataset.s, dated = $('#bk_date', sh).checked;
      for (const b of bs) {
        b.status = v; b.reads ||= []; const open = b.reads.find(r => r.start && !r.end);
        if (v === 'gelesen') { if (open) open.end = today(); else if (dated) b.reads.push({ start: '', end: today() }); }
        if (v === 'lese' && !open) b.reads.push({ start: today(), end: '' });
      }
      bulkSave(bs, `${n}: ${STATUS[v]}`);
    };
  }
  if (kind === 'lists') {
    const draw = () => S.cfg.lists.map(l => { const c = bs.filter(b => (b.lists || []).includes(l)).length; return `<li class="row"><span class="grow">${esc(l)}<small>${c ? `${c} von ${bs.length} schon drin` : 'noch keins drin'}</small></span><button class="btn soft" data-l="${esc(l)}" data-m="add" style="min-height:38px;padding:6px 12px" ${c === bs.length ? 'disabled' : ''}>Hinzufügen</button><button class="btn ghost" data-l="${esc(l)}" data-m="rm" style="min-height:38px;padding:6px 12px" ${c ? '' : 'disabled'}>Entfernen</button></li>`; }).join('');
    const sh = sheet(`${head('Listen')}<p class="lead">für ${n}</p><ul class="qprev" id="bk_l">${draw()}</ul><form class="row" id="bk_nl" style="margin-top:12px"><input id="bk_nlin" placeholder="Neue Liste" autocomplete="off"><button class="btn soft" aria-label="Anlegen">${I.plus}</button></form>`);
    sh.onclick = async e => {
      const t = e.target.closest('[data-l]'); if (!t) return; const l = t.dataset.l;
      for (const b of bs) { b.lists ||= []; if (t.dataset.m === 'add' && !b.lists.includes(l)) b.lists.push(l); if (t.dataset.m === 'rm') b.lists = b.lists.filter(x => x !== l); }
      await DB.putMany('books', bs); $('#bk_l', sh).innerHTML = draw(); drawBooks(); toast(`${n} ${t.dataset.m === 'add' ? 'zu' : 'aus'} „${l}“ ${t.dataset.m === 'add' ? 'hinzugefügt' : 'entfernt'}`);
    };
    $('#bk_nl', sh).onsubmit = async e => { e.preventDefault(); const v = $('#bk_nlin', sh).value.trim(); if (!v) return; if (!S.cfg.lists.includes(v)) { S.cfg.lists.push(v); await saveCfg(); } $('#bk_nlin', sh).value = ''; $('#bk_l', sh).innerHTML = draw(); };
  }
  if (kind === 'cat') {
    const sh = sheet(`${head('Kategorie')}<p class="lead">für ${n}</p><form id="bk_cf"><input id="bk_c" list="bk_cl" placeholder="z. B. Roman / Japan" autocomplete="off"><datalist id="bk_cl">${allCats().map(c => `<option value="${esc(c)}">`).join('')}</datalist>
      <div class="row" style="margin-top:14px"><button type="button" class="btn ghost grow" id="bk_crm">Entfernen</button><button class="btn grow">Hinzufügen</button></div></form>`);
    const val = () => normCat($('#bk_c', sh).value);
    $('#bk_cf', sh).onsubmit = e => { e.preventDefault(); const v = val(); if (!v) return; bs.forEach(b => { b.cats ||= []; if (!b.cats.includes(v)) b.cats.push(v); }); bulkSave(bs, `${n}: Kategorie „${v}“`); };
    $('#bk_crm', sh).onclick = () => { const v = val(); if (!v) return; bs.forEach(b => b.cats = (b.cats || []).filter(c => c !== v)); bulkSave(bs, `${n}: „${v}“ entfernt`); };
  }
  if (kind === 'del') {
    const nq = S.quotes.filter(q => S.sel.has(q.bookId));
    ask(`${n} wirklich löschen?${nq.length ? ` ${nq.length} Zitate daraus werden auch gelöscht.` : ''}`, 'Löschen', true).then(async ok => {
      if (!ok) return;
      for (const b of bs) await DB.del('books', b.id); for (const q of nq) await DB.del('quotes', q.id);
      S.books = S.books.filter(b => !S.sel.has(b.id)); S.quotes = S.quotes.filter(q => !S.sel.has(q.bookId));
      toast(`${n} gelöscht`); endSelect(); render();
    });
  }
}
// Langes Drücken auf ein Buch startet die Auswahl
document.addEventListener('pointerdown', e => {
  const li = e.target.closest('.bk'); if (!li || S.sel || S.view !== 'books') return;
  const x = e.clientX, y = e.clientY;
  const t = setTimeout(() => { S.skipClick = true; startSelect(li.dataset.id); }, 480);
  const cancel = ev => { if (ev.type !== 'pointermove' || Math.hypot(ev.clientX - x, ev.clientY - y) > 8) { clearTimeout(t); off(); } };
  const off = () => ['pointerup', 'pointercancel', 'pointermove'].forEach(k => removeEventListener(k, cancel, true));
  ['pointerup', 'pointercancel', 'pointermove'].forEach(k => addEventListener(k, cancel, true));
}, true);
/* ---------- Nach oben ---------- */
const totop = document.createElement('button'); totop.id = 'totop'; totop.setAttribute('aria-label', 'Nach oben'); totop.innerHTML = I.up.replace('M5 20h14', '');
totop.onclick = () => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
document.body.append(totop);
addEventListener('scroll', () => totop.classList.toggle('show', scrollY > innerHeight * 1.2), { passive: true });

/* ---------- Aktionen ---------- */
const A = {
  close: () => closeSheet(),
  sealinfo: (t, e) => { e.stopPropagation(); const [c, l] = SEALS[t.dataset.v]; toast(`${c} – ${l}`); },
  tab: t => { if (t.dataset.v === S.view) { scrollTo({ top: 0, behavior: 'smooth' }); return; } go(t.dataset.v); },
  add: () => addMenu(),
  scan: () => scanner(),
  open: t => {
    if (S.skipClick) { S.skipClick = false; return; }
    if (S.sel && S.view === 'books') { const id = t.dataset.id; S.sel.has(id) ? S.sel.delete(id) : S.sel.add(id); t.classList.toggle('on'); updSel(); return; }
    t.dataset.id && book(t.dataset.id) && go('book', t.dataset.id);
  },
  selstart: () => startSelect(), seldone: () => endSelect(),
  selall: () => { const ids = filtered().map(b => b.id); S.sel = S.sel.size === ids.length ? new Set() : new Set(ids); drawBooks(); updSel(); },
  bulk: t => bulkSheet(t.dataset.v),
  back: () => go('books'),
  hideinstall: async () => { S.cfg.hideInstall = true; await saveCfg(); refresh(); },
  filter: t => { S.filter = t.dataset.v; drawBooks(); },
  clrlist: () => { S.list = null; drawBooks(); }, clrcat: () => { S.cat = null; drawBooks(); }, clryear: () => { S.year = null; drawBooks(); },
  sclr: t => { const i = t.parentNode.querySelector('input'); i.value = ''; i.dispatchEvent(new Event('input')); i.focus(); },
  openyear: t => { S.year = t.dataset.v; S.list = null; S.cat = null; S.filter = 'alle'; S.q = ''; S.stars = ''; S.scroll.books = 0; go('books'); },
  qused: async t => { const q = S.quotes.find(x => x.id === t.dataset.id); q.used = q.used ? '' : today(); await saveQuote(q); toast(q.used ? 'Als „im Tagebuch“ markiert' : 'Wieder frei'); drawQuotes(); },
  qfilt: t => { S.qused = t.dataset.v; drawQuotes(); },
  diary: () => diarySheet(), authors: () => authorSheet(), listexport: () => S.books.length ? exportList() : toast('Noch keine Bücher'),
  rate: async t => { const b = book(S.bookId); const v = +t.dataset.v; b.rating = b.rating === v ? 0 : v; await saveBook(b); refresh(); },
  status: async t => {
    const b = book(S.bookId); const v = t.dataset.v; b.status = v; b.reads ||= [];
    const open = b.reads.find(r => r.start && !r.end);
    if (v === 'lese' && !open) b.reads.push({ start: today(), end: '' });
    if (v === 'gelesen' && open) open.end = today();
    if (v === 'abgebrochen' && open) { open.end = today(); open.note = 'abgebrochen'; }
    await saveBook(b); refresh();
  },
  startread: async () => { const b = book(S.bookId); b.reads ||= []; b.reads.push({ start: today(), end: '' }); b.status = 'lese'; await saveBook(b); refresh(); toast('Viel Spaß beim Lesen!'); },
  finish: async () => {
    const b = book(S.bookId); const r = b.reads.find(r => r.start && !r.end); if (r) r.end = today(); b.status = 'gelesen'; await saveBook(b); refresh();
    toast(b.rating ? 'Fertig gelesen ✓' : 'Fertig! Wie viele Sterne?'); if (!b.rating) $('.rate')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  },
  addread: () => readSheet(book(S.bookId)),
  delread: async t => { const b = book(S.bookId); if (!(await ask('Diesen Leseeintrag entfernen?', 'Entfernen', true))) return; b.reads.splice(+t.dataset.i, 1); await saveBook(b); refresh(); },
  lend: () => lendSheet(book(S.bookId)),
  returned: async () => { const b = book(S.bookId); const l = curLoan(b); l.back = today(); await saveBook(b); refresh(); toast(`Wieder da – danke, ${l.to}!`); },
  clearloans: async () => { const b = book(S.bookId); if (!(await ask('Erledigte Einträge von der Ausleihkarte entfernen?', 'Entfernen', true))) return; b.loans = b.loans.filter(l => !l.back); await saveBook(b); refresh(); },
  delloan: async t => { const b = book(S.bookId); b.loans = b.loans.filter(l => l.id !== t.dataset.id); await saveBook(b); refresh(); },
  togglelist: async t => { const b = book(S.bookId); const l = t.dataset.v; b.lists ||= []; b.lists = b.lists.includes(l) ? b.lists.filter(x => x !== l) : [...b.lists, l]; await saveBook(b); refresh(); },
  newlist: () => newList(S.view === 'book' ? async v => { const b = book(S.bookId); b.lists ||= []; if (!b.lists.includes(v)) b.lists.push(v); await saveBook(b); } : null),
  delcat: async t => { const b = book(S.bookId); b.cats.splice(+t.dataset.i, 1); await saveBook(b); refresh(); },
  desc: t => t.classList.toggle('open'),
  edit: () => editBook(book(S.bookId), false),
  cover: () => coverSheet(book(S.bookId)),
  delbook: async () => {
    const b = book(S.bookId); const nq = S.quotes.filter(q => q.bookId === b.id);
    if (!(await ask(`„${b.title}“ wirklich löschen?${nq.length ? ` Die ${nq.length} Zitate daraus werden auch gelöscht.` : ''}`, 'Löschen', true))) return;
    S.books = S.books.filter(x => x.id !== b.id); await DB.del('books', b.id);
    for (const q of nq) { await DB.del('quotes', q.id); } S.quotes = S.quotes.filter(q => q.bookId !== b.id);
    go('books'); toast('Gelöscht');
  },
  share: () => { const b = book(S.bookId); shareSheet('Empfehlen', bookShareText(b)); },
  addquote: t => quoteFlow(t.dataset.id || (S.view === 'book' ? S.bookId : null)),
  kw: t => { S.kw = S.kw === t.dataset.v ? null : t.dataset.v; drawQuotes(); },
  qorig: t => t.closest('.qcard').querySelector('.orig')?.classList.toggle('hidden'),
  qshare: t => { const q = S.quotes.find(x => x.id === t.dataset.id); shareSheet('Zitat teilen', quoteText(q), `<button class="btn ghost" id="sh_x">${I.image} Als Bild</button>`, () => quoteImage(q)); },
  qedit: t => quoteFlow(null, S.quotes.find(x => x.id === t.dataset.id)),
  qdel: async t => { if (!(await ask('Dieses Zitat löschen?', 'Löschen', true))) return; S.quotes = S.quotes.filter(q => q.id !== t.dataset.id); await DB.del('quotes', t.dataset.id); drawQuotes(); },
  openlist: (t, e) => { if (e.target.closest('[data-act="listmenu"]')) return; S.list = t.dataset.v; S.cat = null; S.year = null; S.filter = 'alle'; S.q = ''; S.scroll.books = 0; go('books'); },
  listmenu: t => listMenu(t.dataset.v),
  'status-shelf': t => { S.filter = t.dataset.v; S.list = null; S.cat = null; S.year = null; S.q = ''; S.scroll.books = 0; go('books'); },
  opencat: t => { S.cat = t.dataset.v; S.list = null; S.year = null; S.filter = 'alle'; S.q = ''; S.scroll.books = 0; go('books'); },
  import: () => importSheet(), qimport: () => quoteImportSheet(), enrich: () => enrichSheet(), conntest: () => connTest(), export: () => S.books.length ? exportCSV() : toast('Noch keine Bücher zum Exportieren'),
  backup: () => backup(), restore: () => restore(), ai: () => aiSheet(),
  install: () => sheet(`${head('Auf den Home-Bildschirm')}<ol style="padding-left:20px;line-height:1.8"><li>Öffne Yohaku in <b>Safari</b>.</li><li>Tippe unten auf <b>Teilen</b> (Quadrat mit Pfeil).</li><li>Wähle <b>Zum Home-Bildschirm</b> und dann <b>Hinzufügen</b>.</li></ol><p class="muted">Danach startet Yohaku bildschirmfüllend wie eine App und funktioniert auch offline. Deine Bücher bleiben auf dem iPhone gespeichert.</p>`),
  wipe: async () => {
    if (!(await ask('Wirklich ALLE Bücher und Zitate löschen? Das lässt sich nicht rückgängig machen. Sichere vorher ein Backup.', 'Alles löschen', true))) return;
    await DB.clear('books'); await DB.clear('quotes'); S.books = []; S.quotes = []; go('books'); toast('Alles gelöscht');
  },
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  const fn = A[t.dataset.act]; if (fn) { e.preventDefault(); fn(t, e); }
});
addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('.dlg')) return; closeSheet(); } });

/* ---------- Start ---------- */
async function load() {
  const [books, quotes, meta] = await Promise.all([DB.all('books'), DB.all('quotes'), DB.all('meta')]);
  S.books = books; S.quotes = quotes;
  const cfg = meta.find(m => m.k === 'cfg'); if (cfg) S.cfg = { ...S.cfg, ...cfg.v };
  S.sort = S.cfg.sort || 'rating';
}
(async () => {
  try { await DB.open(); await load(); } catch (e) {
    // Kein dauerhafter Speicher (z. B. privater Modus): im Arbeitsspeicher weiterarbeiten
    const mem = { books: new Map(), quotes: new Map(), meta: new Map() }; S.volatile = true;
    Object.assign(DB, {
      all: async st => [...mem[st].values()].map(v => structuredClone(v)), put: async (st, v) => { mem[st].set(v.id ?? v.k, structuredClone(v)); },
      putMany: async (st, vs) => vs.forEach(v => mem[st].set(v.id ?? v.k, structuredClone(v))), del: async (st, id) => { mem[st].delete(id); }, clear: async st => mem[st].clear(),
    });
  }
  if (window.YOHAKU_DEMO && !S.books.length) await window.YOHAKU_DEMO({ S, saveBook, saveQuote, newBook, keywords });
  navigator.storage?.persist?.().catch(() => { });
  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    const had = !!navigator.serviceWorker.controller; let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloading) { reloading = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(() => { });
  }
  window.__yohaku = { S, DB, saveBook, saveQuote, newBook, refresh, keywords, parseCSV, toIsbn13, parseQuoteText, parseQuoteCSV };
})();
}
