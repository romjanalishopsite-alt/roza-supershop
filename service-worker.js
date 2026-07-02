// ============================================================
//  Roza SuperShop — Service Worker
//  Offline caching & PWA install support
// ============================================================

const CACHE_NAME = 'roza-supershop-v1';

// যেসব ফাইল offline-এও কাজ করবে
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
  'https://fonts.googleapis.com/css2?family=Nunito:wght@400;500;600;700;800;900&family=Hind+Siliguri:wght@300;400;500;600;700&display=swap'
];

// ============ INSTALL ============
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

// ============ ACTIVATE ============
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// ============ FETCH — Cache First, then Network ============
self.addEventListener('fetch', event => {
  // শুধু GET request handle করবো
  if (event.request.method !== 'GET') return;

  // Firebase / API call গুলো cache করবো না
  const url = new URL(event.request.url);
  const skipHosts = ['firebaseio.com', 'googleapis.com', 'gstatic.com'];
  if (skipHosts.some(h => url.hostname.includes(h))) return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;

      return fetch(event.request)
        .then(response => {
          // ভালো response হলে cache-এ রাখো
          if (response && response.status === 200 && response.type !== 'opaque') {
            const responseClone = response.clone();
            caches.open(CACHE_NAME).then(cache => {
              cache.put(event.request, responseClone);
            });
          }
          return response;
        })
        .catch(() => {
          // Offline হলে index.html দেখাও
          if (event.request.destination === 'document') {
            return caches.match('/index.html');
          }
        });
    })
  );
});
