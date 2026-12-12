// Control Cambio de ruta: permite instalar la app y abrirla aunque falle la señal.
// Siempre intenta la versión más nueva de internet; si no hay conexión, usa la guardada.
// Los datos (Supabase) nunca se guardan aquí: siempre van directo a la base de datos.
const CACHE = 'control-ruta-v2';
const BASE = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(BASE.map(u => fetch(u, { cache: 'no-cache' }).then(r => r.ok && c.put(u, r)))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // Supabase y otros: directo
  e.respondWith(
    fetch(req.url, { cache: 'no-cache' })   // siempre confirma con el servidor si hay versión nueva
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then(r => r || caches.match('index.html')))
  );
});
