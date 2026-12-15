/* NOTEs offline support: the app's own files are kept so it opens without a connection.
   Raise VERSION when you change any file, so phones fetch the new one. */
const VERSION = 'notes-v15';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'pdf-data.json', 'hira-500.woff', 'hira-700.woff', 'kana3-500.woff', 'kana3-700.woff', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'favicon-32.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.pathname.endsWith('notes-backup.json')) return;
  // the page itself: newest from the network, the kept copy when offline
  if (req.mode === 'navigate') { e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put('index.html', c)); return r; }).catch(() => caches.match('index.html'))); return; }
  // fonts and the PDF reader from their CDNs, and our own files: kept copy first, refreshed in the background
  if (url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com/.test(url.host)) {
    e.respondWith(caches.open(VERSION).then(async c => { const hit = await c.match(req); const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit); return hit || net; }));
  }
});
