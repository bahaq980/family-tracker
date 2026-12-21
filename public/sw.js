const VERSION = 'v4';
const SHELL_CACHE = `family-tracker-shell-${VERSION}`;
const ASSET_CACHE = `family-tracker-assets-${VERSION}`;
const VALID_CACHES = [SHELL_CACHE, ASSET_CACHE];
const SHELL_ASSETS = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg', '/apple-touch-icon.png', '/icon-192.png'];
const MAX_ASSET_ENTRIES = 60;

async function trimCache(cacheName, maxItems) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > maxItems) {
    await Promise.all(keys.slice(0, keys.length - maxItems).map((key) => cache.delete(key)));
  }
}

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((c) => c.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => !VALID_CACHES.includes(k)).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (e.request.headers.has('range')) return;

  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/sw.js') return;

  // Навигация: сначала сеть, при офлайне — единая сохранённая оболочка /index.html
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches
              .open(SHELL_CACHE)
              .then((c) => c.put('/index.html', copy))
              .catch(() => {});
          }
          return res;
        })
        .catch(async () => (await caches.match('/index.html')) || Response.error())
    );
    return;
  }

  // Хэшированные бандлы Vite: cache-first + защита от кэширования HTML вместо JS/CSS
  if (url.pathname.startsWith('/assets/')) {
    e.respondWith(
      caches.match(e.request).then((cached) => {
        if (cached) return cached;
        return fetch(e.request).then((res) => {
          const contentType = res.headers.get('content-type') || '';
          if (res.ok && res.type === 'basic' && !contentType.includes('text/html')) {
            const copy = res.clone();
            caches
              .open(ASSET_CACHE)
              .then(async (c) => {
                await c.put(e.request, copy);
                await trimCache(ASSET_CACHE, MAX_ASSET_ENTRIES);
              })
              .catch(() => {});
          }
          return res;
        });
      })
    );
    return;
  }

  // Остальная статика (manifest, icon.svg): stale-while-revalidate
  e.respondWith(
    caches.match(e.request).then((cached) => {
      const network = fetch(e.request)
        .then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches
              .open(SHELL_CACHE)
              .then((c) => c.put(e.request, copy))
              .catch(() => {});
          }
          return res;
        })
        .catch(() => cached || Response.error());

      return cached || network;
    })
  );
});
