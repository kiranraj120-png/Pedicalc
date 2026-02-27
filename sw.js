const CACHE_NAME = 'pedicalc-v7';
const ASSETS = [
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

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      // Best-effort caching with Promise.allSettled to prevent single-file 404s from breaking the entire SW
      return Promise.allSettled(
        ASSETS.map(url =>
          fetch(url, { cache: 'reload' }).then(res => {
            if (res.ok) cache.put(url, res);
          })
        )
      );
    })
  );
});

self.addEventListener('activate', event => {
  self.clients.claim();
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      );
    })
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  const isLocal = url.origin === self.location.origin;

  // 1. HTML Navigations (e.g. launching PWA, hitting refresh) -> NETWORK FIRST
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          // Cache the fresh HTML
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          return response;
        })
        .catch(() => {
          // Offline fallback: match cache ignoring query params like ?source=pwa
          return caches.match(event.request, { ignoreSearch: true })
            .then(cached => cached || caches.match('./index.html', { ignoreSearch: true }));
        })
    );
  }
  // 2. Local Assets & Fonts -> CACHE FIRST
  else if (isLocal || url.hostname.includes('fonts') || url.hostname.includes('fontawesome')) {
    event.respondWith(
      caches.match(event.request, { ignoreSearch: true }).then(cached => {
        return cached || fetch(event.request).then(response => {
          if (response.ok || response.type === 'opaque') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          }
          return response;
        }).catch(err => console.error('SW Asset Fetch failed:', err));
      })
    );
  }
  // 3. Analytics, Ads, External APIs -> NETWORK ONLY
  else {
    event.respondWith(fetch(event.request).catch(() => { }));
  }
});
