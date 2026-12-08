// NOTE: Update APP_VERSION in src/app/version.ts (or run node scripts/bump-version.js) when changing version
const CACHE_NAME = 'tasbihku-v1.24.10';
const SHARE_INBOX_CACHE = 'tasbihku-share-inbox';
const SHARE_INBOX_PREFIX = '/__share-inbox__/';
const SHARE_INBOX_TTL_MS = 5 * 60 * 1000;
const ALLOWED_SHARE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']);
const MAX_SHARE_FILES = 20;
const MAX_SHARE_FILE_BYTES = 15 * 1024 * 1024;
const MAX_SHARE_TOTAL_BYTES = 50 * 1024 * 1024;
const MAX_SHARE_TEXT_CHARS = 32 * 1024;

async function pruneExpiredShareInbox() {
  try {
    const inbox = await caches.open(SHARE_INBOX_CACHE);
    const metaRes = await inbox.match(`${SHARE_INBOX_PREFIX}meta.json`);
    if (!metaRes) {
      await caches.delete(SHARE_INBOX_CACHE);
      return;
    }
    const meta = await metaRes.json();
    if (!meta || typeof meta.createdAt !== 'number' || Date.now() - meta.createdAt > SHARE_INBOX_TTL_MS) {
      await caches.delete(SHARE_INBOX_CACHE);
    }
  } catch {
    await caches.delete(SHARE_INBOX_CACHE).catch(() => {});
  }
}

async function handleShareTargetPost(request) {
  await caches.delete(SHARE_INBOX_CACHE).catch(() => {});
  try {
    const formData = await request.formData();
    const title = String(formData.get('title') || '').slice(0, 200);
    const text = String(formData.get('text') || '').slice(0, MAX_SHARE_TEXT_CHARS);
    const url = String(formData.get('url') || '').slice(0, MAX_SHARE_TEXT_CHARS);
    const rawFiles = formData.getAll('cards');
    const accepted = [];
    let totalBytes = 0;

    for (const entry of rawFiles) {
      if (accepted.length >= MAX_SHARE_FILES) break;
      if (!entry || typeof entry !== 'object' || typeof entry.arrayBuffer !== 'function') continue;
      const mime = String(entry.type || '').toLowerCase();
      if (!ALLOWED_SHARE_MIMES.has(mime)) continue;
      if (typeof entry.size !== 'number' || entry.size <= 0 || entry.size > MAX_SHARE_FILE_BYTES) continue;
      if (totalBytes + entry.size > MAX_SHARE_TOTAL_BYTES) break;
      totalBytes += entry.size;
      accepted.push(entry);
    }

    if (accepted.length > 0 || text || url) {
      const inbox = await caches.open(SHARE_INBOX_CACHE);
      await Promise.all(
        accepted.map((file, idx) =>
          inbox.put(
            `${SHARE_INBOX_PREFIX}file-${idx}`,
            new Response(file, {
              headers: {
                'Content-Type': String(file.type).toLowerCase(),
                'X-Share-Filename': encodeURIComponent(file.name || `card-${idx}.png`)
              }
            })
          )
        )
      );
      await inbox.put(
        `${SHARE_INBOX_PREFIX}meta.json`,
        new Response(JSON.stringify({ createdAt: Date.now(), count: accepted.length, title, text, url }), {
          headers: { 'Content-Type': 'application/json' }
        })
      );
    }
  } catch {
    await caches.delete(SHARE_INBOX_CACHE).catch(() => {});
  }
  return Response.redirect('/#share-target=1', 303);
}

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
          if (cacheName !== CACHE_NAME && cacheName !== SHARE_INBOX_CACHE) {
            console.info('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => pruneExpiredShareInbox()).then(() => self.clients.claim()) // Claim all open clients immediately
  );
});

// Event: Fetch (Cegat request network)
self.addEventListener('fetch', event => {
  const requestUrl = new URL(event.request.url);
  if (
    event.request.method === 'POST' &&
    requestUrl.origin === self.location.origin &&
    requestUrl.pathname.endsWith('/share-target') &&
    event.request.mode === 'navigate'
  ) {
    event.respondWith(handleShareTargetPost(event.request));
    return;
  }
  if (event.request.method !== 'GET') return;
  if (requestUrl.origin === self.location.origin && requestUrl.pathname.startsWith(SHARE_INBOX_PREFIX)) return;
  if (requestUrl.origin === self.location.origin && requestUrl.pathname.endsWith('/share-target')) {
    event.respondWith(Response.redirect('/#page-menu', 302));
    return;
  }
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
        }).catch(() =>
          cachedResponse ||
          (event.request.mode === 'navigate' ? cache.match('/index.html', { ignoreSearch: true }) : undefined)
        ); // If network fails, fall back to cache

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