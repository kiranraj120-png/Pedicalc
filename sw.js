const CACHE_NAME = 'pedicalc-v6'; // Bumped to force fresh install
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './calc.html',
  './mlad.html',
  './shared.css',
  './html2pdf.bundle.min.js',
  './privacy.html'
];

// External assets to pre-cache on install
const EXTERNAL_ASSETS = [
  'https://fonts.googleapis.com/css2?family=Manrope:wght@200;300;400;500;600;700;800&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
];

// Install Event: Pre-cache static assets resiliently
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Best-effort cache for ALL assets so one missing file doesn't break the entire PWA install
      const allAssets = [...STATIC_ASSETS, ...EXTERNAL_ASSETS];
      return Promise.allSettled(
        allAssets.map(url =>
          fetch(url, { cache: 'reload' }) // ensure we get the latest network version
            .then(res => {
              if (res.ok) {
                return cache.put(url, res);
              } else {
                console.warn('SW Install: Non-ok response for URL:', url, res.status);
              }
            })
            .catch(err => console.warn('SW Install: Fetch failed for URL:', url, err))
        )
      );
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

  if (event.request.method !== 'GET') return;

  const isLocalAsset = url.origin === self.location.origin;
  const isKnownExternal = EXTERNAL_ASSETS.some(a => event.request.url.startsWith(a.split('?')[0]));

  if (isLocalAsset || isKnownExternal) {
    event.respondWith(
      caches.match(event.request, { ignoreSearch: true }).then((cached) => {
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
          // Fallback for navigation requests (ignoring search params like ?source=pwa)
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html', { ignoreSearch: true });
          }
        });
      })
    );
  } else {
    // Network-First for all other requests
    event.respondWith(
      fetch(event.request).catch(() => caches.match(event.request))
    );
  }
});
