const CACHE_NAME = 'mushaf-madinah-v303';
const MADINAH_PAGE_CACHE = 'bms-madinah-pages-v17';
const ONLINE_CACHE = 'bms-madinah-online-v1';
const PAGE_URL = /(android\.quran\.com\/data\/|cdn\.islamic\.network\/quran\/images\/|everyayah\.com\/data\/QuranPages|quran\.com-images|abarizqon\/quran-pages-images)/;
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './jadwal-shalat.html',
  './icon-madinah-192.png',
  './icon-madinah-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  const keep = new Set([CACHE_NAME, MADINAH_PAGE_CACHE, ONLINE_CACHE, 'bms-qws1441-v201', 'bms-qws1441-json']);
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'BMS_TRIM_MADINAH_CACHE' && Array.isArray(data.keepPaths)) {
    const keepSet = new Set(data.keepPaths);
    event.waitUntil(
      caches.open(MADINAH_PAGE_CACHE).then(async (cache) => {
        const reqs = await cache.keys();
        await Promise.all(
          reqs.filter((r) => !keepSet.has(new URL(r.url).pathname)).map((r) => cache.delete(r))
        );
      })
    );
  }
  if (data.type === 'BMS_CLEAR_MADINAH_CACHE') {
    event.waitUntil(caches.delete(MADINAH_PAGE_CACHE).catch(() => {}));
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const req = event.request;
  const url = new URL(req.url);
  if (url.hostname === 'cdn.quran.ws') return; // disimpan oleh aplikasi sendiri
  const isSameOrigin = url.origin === self.location.origin;

  // Gambar halaman online: cache dulu (maks 100). Salinan yang bisa dibaca diutamakan
  if (PAGE_URL.test(req.url)) {
    const forImage = req.destination === 'image';
    event.respondWith(caches.open(ONLINE_CACHE).then(async (cache) => {
      const hit = await cache.match(req.url);
      if (hit && (forImage || hit.type !== 'opaque')) return hit;
      if (!forImage) return fetch(req.url, { mode: 'cors', cache: 'no-cache' });
      const res = await fetch(req.url, { mode: 'cors' }).then((r) => r.ok ? r : fetch(req)).catch(() => fetch(req));
      if (res.ok || res.type === 'opaque') {
        const copy = res.clone();
        event.waitUntil(cache.put(req.url, copy)
          .then(() => cache.keys())
          .then((k) => Promise.all(k.slice(0, -100).map((r) => cache.delete(r))))
          .catch(() => {}));
      }
      return res;
    }));
    return;
  }

  const isHtmlOrAppShell =
    req.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('/index.html') ||
    url.pathname.endsWith('/manifest.json') ||
    url.pathname.includes('/icon-madinah-');

  if (isSameOrigin && isHtmlOrAppShell) {
    event.respondWith(
      fetch(new Request(req, { cache: 'no-store' }))
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
    );
    return;
  }

  if (isSameOrigin && url.pathname.includes('/madinah/')) {
    event.respondWith(
      caches.open(MADINAH_PAGE_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (res && res.ok) {
            const ct = res.headers.get('content-type') || '';
            if (ct.startsWith('image/') || ct === '') {
              cache.put(req, res.clone()).catch(() => {});
            }
          }
          return res;
        } catch {
          return new Response('', { status: 404, statusText: 'Not Found' });
        }
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (isSameOrigin && res && res.ok && url.pathname.includes('/fonts/')) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
