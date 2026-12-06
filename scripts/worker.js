/* global self, caches, fetch, URL, Response */
/* global shell:readonly */
const paths = new Set(shell.paths);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(shell.cache).then((cache) => cache.addAll(shell.paths)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('faith-it-shell-') && key !== shell.cache) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || request.headers.has('range')) return;

  if (request.mode === 'navigate' && (['/', '/index.html', ...shell.appPaths].includes(url.pathname) || /^\/app\/content\/[a-z_]+\/[a-z0-9-]{1,160}$/.test(url.pathname))) {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(shell.cache);
      return (await cache.match('/index.html')) ?? Response.error();
    }));
  } else if (paths.has(url.pathname) && !url.search) {
    event.respondWith((async () => {
      const cache = await caches.open(shell.cache);
      return (await cache.match(request)) ?? fetch(request);
    })());
  }
});
