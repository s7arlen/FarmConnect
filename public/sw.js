const CACHE_NAME = 'farmconnect-v2';
const CORE_ASSETS = [
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png'
];

const CACHEABLE_PATH_PREFIXES = [
  '/_next/static/',
  '/icons/',
  '/images/',
  '/manifest.json',
  '/favicon.ico'
];

function isStaticPublicAsset(pathname) {
  return CACHEABLE_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache API responses or authenticated/private routes
  if (url.pathname.startsWith('/api/') || !isStaticPublicAsset(url.pathname)) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        const cacheControl = networkResponse.headers.get('cache-control') || '';
        const hasSetCookie = networkResponse.headers.has('set-cookie');
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          !hasSetCookie &&
          !cacheControl.includes('no-store') &&
          !cacheControl.includes('private')
        ) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => caches.match(event.request))
  );
});
