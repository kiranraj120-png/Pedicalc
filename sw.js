const CACHE_NAME = 'pedicalc-v5'; // Bumped to v5 to trigger fresh install
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './calc.html',
  './mlad.html',
  './html2pdf.bundle.min.js',
  './privacy.html'
];

// External assets to pre-cache on install
const EXTERNAL_ASSETS = [
  'https://fonts.googleapis.com/css2?family=Manrope:wght@200;300;400;500;600;700;800&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
];

// Install Event: Pre-cache static assets immediately
self.addEventListener('install', (event) => {
  self.skipWaiting(); // Force new worker to activate immediately
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Cache local assets (required - fail if missing)
      return cache.addAll(STATIC_ASSETS).then(() => {
        // Cache external assets (best-effort - don't fail install if unavailable)
        return Promise.allSettled(
          EXTERNAL_ASSETS.map(url =>
            fetch(url, { mode: 'cors' })
              .then(res => { if (res.ok) cache.put(url, res); })
              .catch(() => { /* Silently skip if offline at install time */ })
          )
        );
      });
    })
  );
});

// Activate Event: Clean up old cache versions
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// Fetch Event: Cache-First for static/local assets, Network-First for others
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Only handle GET requests
  if (event.request.method !== 'GET') return;

  // For same-origin requests and known external assets: Cache First
  const isLocalAsset = url.origin === self.location.origin;
  const isKnownExternal = EXTERNAL_ASSETS.some(a => event.request.url.startsWith(a.split('?')[0]));

  if (isLocalAsset || isKnownExternal) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        // Not in cache — fetch and store
        return fetch(event.request).then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            caches.open(CACHE_NAME).then(cache =>
              cache.put(event.request, networkResponse.clone())
            );
          }
          return networkResponse;
        }).catch(() => {
          // Fallback for navigation requests
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
        });
      })
    );
  } else {
    // Network-First for all other requests (analytics, ads, etc.)
    event.respondWith(
      fetch(event.request).catch(() => caches.match(event.request))
    );
  }
});
