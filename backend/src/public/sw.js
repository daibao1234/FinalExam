const CACHE_NAME = 'contract-desk-pwa-v2';
const STATIC_ASSETS = [
  '/css/styles.css?v=2',
  '/js/api.js',
  '/js/draft.js',
  '/js/layout.js',
  '/js/pwa.js',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // KHÔNG BAO GIỜ cache API và /health để dữ liệu Web & Mobile luôn đồng bộ MongoDB Atlas
  if (url.pathname.startsWith('/api/') || url.pathname === '/health') {
    return;
  }

  // HTML pages: Network-first để luôn lấy giao diện mới nhất, fallback cache khi mất mạng
  if (request.mode === 'navigate' || (request.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || caches.match('/login'))
        )
    );
    return;
  }

  // Static assets: Network-first nhẹ để cập nhật CSS/JS tức thì khi dev, fallback cache khi offline
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
