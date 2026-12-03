// Keeps the app and its data usable when the signal drops in a basement food court.
const CACHE = 'makan-v2';
const SHELL = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest', 'data/spots.json', 'data/logos.json', 'icons/favicon.svg',
  ...['main', 'art', 'data', 'host', 'logic', 'map', 'sheet', 'sheets', 'store', 'table', 'ui'].map((n) => `js/${n}.js`),
];
const LIBRARIES = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      // Other apps can share this web address, so only our own old caches go.
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('makan-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const keep = async (request, response) => {
  if (response.ok || response.type === 'opaque') (await caches.open(CACHE)).put(request, response.clone());
  return response;
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === location.origin) {
    // Newest first, so a rebuilt data file shows up straight away.
    event.respondWith(
      fetch(request).then((r) => keep(request, r)).catch(async () =>
        (await caches.match(request, { ignoreSearch: true })) ?? Response.error()),
    );
  } else if (LIBRARIES.includes(url.hostname)) {
    event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request).then((r) => keep(request, r))));
  }
});
