// v24.36: cache bumped again — the reader no longer navigates to a
// .pdf at all, and no phone may keep a bundle that does. install calls
// skipWaiting() and activate claims the clients, so the new worker
// takes over on the next check instead of waiting for every tab to close.
// v24.35: cache bumped with the PDF rule below, so no phone keeps the
// old worker that could answer a law PDF with the app shell.
// v24.34: the logo ships as text (SVG + embedded JPEG); the PNG icons
// below are still the old binaries the manifest keeps for installability.
const CACHE_NAME = 'ssspsinfo-live-v35';
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/logo-emblem.svg',
  '/icon.svg',
  '/apple-touch-icon.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS)).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

// v24.15 (V2): the VersionUpdateModal posts SKIP_WAITING to a waiting worker
// after reg.update(). Without this listener the message did nothing (the
// install handler's skipWaiting() covers the normal path, but this makes the
// modal's "Update Now" flow work as its comment claims).
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

function fetchWithTimeout(request, timeoutMs = 1500) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Fetch timeout')), timeoutMs);
    fetch(request, { redirect: 'follow' })
      .then((response) => {
        clearTimeout(timer);
        resolve(response);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (!request.url.startsWith('http')) return;

  const url = new URL(request.url);
  if (
    url.hostname.includes('firestore.googleapis.com') ||
    url.hostname.includes('identitytoolkit.googleapis.com') ||
    url.hostname.includes('firebase') ||
    url.hostname.includes('google') ||
    url.hostname.includes('cloudinary')
  ) {
    return;
  }

  // v24.15 re-audit (G5): /version.json must NEVER be cached or served
  // from cache — the live version check is the only safety net when a
  // deploy ships a byte-identical sw.js, and the cache-first branch below
  // would otherwise serve (and re-store) a stale copy. Network-only.
  if (url.pathname === '/version.json') {
    // v24.36: a true bypass — no respondWith at all, so the check
    // never routes through this worker (a worker in the path can hang
    // or answer from cache on iOS, which is how a phone stays on an
    // old bundle). The browser fetches it itself, cache: 'no-store'.
    return;
  }

  // v24.35/v24.36: a PDF this app serves (/laws/*.pdf) is NEVER
  // answered with the app shell. Since v24.36 the reader asks for it
  // with fetch() as data — never a navigation — but the branch below
  // would still apply its 10s timeout to /assets-style requests and,
  // on a slow line with nothing cached, could hand back /index.html
  // for a navigation-shaped request. Network first
  // with no timeout, keep a copy so a law read once still opens offline,
  // and a genuine network error when there is no copy. Range replies
  // (206, how PDF viewers page through a big file) are passed through
  // and never cached.
  if (url.origin === self.location.origin && url.pathname.toLowerCase().endsWith('.pdf')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)).catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || Response.error()))
    );
    return;
  }

  // v24.36 (audit R1): the pdf.js worker and the reader chunk are NOT
  // under the 10s code timeout below. First open of a law downloads
  // ~407 kB (gzip) of worker; on slow mobile data that can pass 10s,
  // and the timeout branch answered an uncached .js with
  // Response.error() — the reader then waited forever. Same rule as
  // the PDF itself: network first, no timeout, keep the 200 so the
  // next law opens from cache, genuine error only when the network
  // really fails and nothing is cached. The reader's own 45s budget
  // is what tells the person, with a retry.
  if (
    url.origin === self.location.origin &&
    (url.pathname.includes('/pdf.worker') || url.pathname.includes('/EducationLawReader-'))
  ) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)).catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || Response.error()))
    );
    return;
  }

  const isCodeOrHtml =
    request.mode === 'navigate' ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
    url.pathname.startsWith('/assets/');

  if (isCodeOrHtml) {
    // Network-first with a 10s timeout (v24.15 V2: the old 1.5s timeout
    // served stale bundles on slow networks); cache successful responses
    // so offline works.
    event.respondWith(
      fetchWithTimeout(request, 10000)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => {
            if (cached) return cached;
            if (request.mode === 'navigate') return caches.match('/index.html');
            // v24.15 (V2): NEVER return a fake 408 'Offline' Response for
            // JS/CSS — a failed chunk must surface as a genuine network
            // error, never masquerade as a served file.
            return Response.error();
          })
        )
    );
    return;
  }

  // Other requests (images, fonts, etc.): cache-first, falling back to network.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request, { redirect: 'follow' }).then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      });
    })
  );
});
