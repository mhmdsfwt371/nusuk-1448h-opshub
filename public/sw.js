const CACHE_NAME = 'nusuk-opshub-1448h-v4.10';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// Never cache HTML navigations or API calls so GitHub Pages updates appear immediately on F5
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (event.request.mode === 'navigate') return;
  const url = new URL(event.request.url);
  if (
    url.hostname === 'api.github.com' ||
    url.hostname === 'raw.githubusercontent.com' ||
    url.hostname === 'survey.nusukcard.net' ||
    url.pathname.endsWith('.html') ||
    url.pathname === '/' ||
    url.pathname.startsWith('/api/')
  ) {
    return;
  }

  event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
});
