// NOTE: Update APP_VERSION in src/app/version.ts (or run node scripts/bump-version.js) when changing version
const CACHE_NAME = 'tasbihku-v1.20.1';

// File utama yang WAJIB ada saat offline
const urlsToCache = [
  '/',
  '/index.html',
  '/404.html',
  '/assets/index.css',
  '/assets/index.js',
  '/manifest.json',
  '/favicon.ico',
  '/icon.svg',
  '/icon-badge.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png',
  '/notification-icon.png',
  '/notification-badge.png',
  '/config.json',
  '/sound.ogg'
];

// Event: Install Service Worker dan Cache file statis
self.addEventListener('install', event => {
  self.skipWaiting(); // Activate new SW immediately
  event.waitUntil(
    caches.open(CACHE_NAME)
    .then(cache => {
      console.info('Opened cache');
      return cache.addAll(urlsToCache.map((url) => new Request(url, { cache: 'reload' })));
    })
  );
});

// Event: Activate (Bersihkan cache lama jika ada update)
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.info('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim()) // Claim all open clients immediately
  );
});

// Event: Fetch (Cegat request network)
self.addEventListener('fetch', event => {
  const requestUrl = new URL(event.request.url);
  if (requestUrl.pathname.endsWith('/sw.js') || event.request.cache === 'no-store') return;

  // Strategi khusus untuk Google Fonts (Cache First, Network Fallback)
  if (requestUrl.origin.includes('fonts.googleapis.com') ||
    requestUrl.origin.includes('fonts.gstatic.com')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(cache => {
        return cache.match(event.request).then(response => {
          if (response) return response;
          return fetch(event.request).then(networkResponse => {
            cache.put(event.request, networkResponse.clone());
            return networkResponse;
          });
        });
      })
    );
    return;
  }

  // Strategi: Stale-While-Revalidate (serve cache immediately, update in background)
  event.respondWith(
    caches.open(CACHE_NAME).then(cache => {
      return cache.match(event.request).then(cachedResponse => {
        const fetchPromise = fetch(event.request).then(networkResponse => {
          // Only cache successful same-origin responses
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
            cache.put(event.request, networkResponse.clone());
          }
          return networkResponse;
        }).catch(() => cachedResponse); // If network fails, fall back to cache

        return cachedResponse || fetchPromise;
      });
    })
  );
});

// Event: Notification Click (Open or focus the PWA window with routing)
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const data = event.notification.data || {};
  let targetUrl = '/';
  
  if (data.type === 'dzikir-pagi') {
    targetUrl = '/#page-player-pagi';
  } else if (data.type === 'dzikir-petang') {
    targetUrl = '/#page-player-petang';
  } else if (data.type === 'timer-finished') {
    targetUrl = '/#page-dashboard-timer';
  } else if (data.habitId) {
    targetUrl = '/#page-dashboard-habit';
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      for (let client of clientList) {
        if ('navigate' in client) {
          return client.navigate(targetUrl).then(c => c.focus());
        }
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (event.data && event.data.type === 'GET_VERSION' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ cacheName: CACHE_NAME });
  }
});