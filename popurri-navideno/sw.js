// Guarda el popurrí en el dispositivo la primera vez que se abre con Internet.
// Después funciona sin conexión (también instalado como app).
const VERSION = '5ec818d171';
const CACHE = 'popurri-navideno-' + VERSION;
const FILES = ["./", "index.html", "manifest.webmanifest", "favicon.png", "apple-touch-icon.png", "icono-192.png", "icono-512.png", "icono-maskable.png", "fonts/nunito-latin-400-normal.woff2", "fonts/nunito-latin-700-normal.woff2", "fonts/nunito-latin-900-normal.woff2", "fonts/press-start-2p-latin-400-normal.woff2", "piano/A1.mp3", "piano/A2.mp3", "piano/A3.mp3", "piano/A4.mp3", "piano/A5.mp3", "piano/C2.mp3", "piano/C3.mp3", "piano/C4.mp3", "piano/C5.mp3", "piano/C6.mp3", "piano/Ds2.mp3", "piano/Ds3.mp3", "piano/Ds4.mp3", "piano/Ds5.mp3", "piano/Fs1.mp3", "piano/Fs2.mp3", "piano/Fs3.mp3", "piano/Fs4.mp3", "piano/Fs5.mp3", "pdf/Popurri_1_Voz1_melodia.pdf", "pdf/Popurri_2_Voz2.pdf", "pdf/Popurri_3_Acompanamiento.pdf"];

async function tell(msg) {
  const cs = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
  cs.forEach(c => c.postMessage(msg));
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    let done = 0;
    const queue = FILES.slice();
    async function worker() {
      while (queue.length) {
        const url = queue.shift();
        let res = null;
        for (let i = 0; i < 3 && !res; i++) {
          try { const r = await fetch(new Request(url, { cache: 'reload' })); if (r.ok) res = r; } catch (e) {}
        }
        if (!res) throw new Error('No se pudo descargar ' + url);
        await cache.put(url, res);
        done++;
        tell({ type: 'progress', done, total: FILES.length });
      }
    }
    await Promise.all([worker(), worker(), worker(), worker()]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && k.startsWith('popurri-navideno-')) await caches.delete(k);
    await self.clients.claim();
    tell({ type: 'ready', version: VERSION });
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    let hit = await cache.match(req, { ignoreSearch: true, ignoreVary: true });
    if (!hit && req.mode === 'navigate') hit = await cache.match('index.html');
    if (hit) return hit;
    try { return await fetch(req); }
    catch (e) { return (req.mode === 'navigate' && await cache.match('index.html')) || Response.error(); }
  })());
});
