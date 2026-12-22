const CACHE_NAME = 'eternity-pwa-v3-1';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(CORE_ASSETS);
      // Cachear el icono si ya existe en la carpeta sin romper la instalación si aún no se ha copiado
      try {
        const iconRes = await fetch('./1000611148.png');
        if (iconRes.ok) {
          await cache.put('./1000611148.png', iconRes);
        }
      } catch (_) {}
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Dejar pasar siempre directamente llamadas externas (Gemini, Fish Audio, Google OAuth / Drive) y el puente OAuth
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/oauth-callback.html')) return;

  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.status === 200) {
          const clone = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return networkRes;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});
