// v24.38: the shell is '/', NEVER '/index.html' — read this first.
//
// v24.37 bricked existing users with "This site can't be reached"
// (ERR_FAILED). Cloudflare Pages answers /index.html with a 308
// redirect to / (proved live: / 200, /index.html 308 -> /, every other
// precache file 200). cache.addAll followed that redirect, so the
// precached '/index.html' was a REDIRECTED response — and a browser
// refuses a redirected response for a navigation, always. A fresh
// profile loaded fine (no worker controlling the first load); anyone
// the v24.37 worker controlled could not open the app at all. The
// v24.37 harness served /index.html as a plain 200, so it never saw
// the host's redirect — the v24.38 gate simulates the 308 and
// reproduces the failure before proving the fix.
//
// Now: the precache list carries '/' and never '/index.html'
// (vite.config.ts), navigations are served the cached '/', and
// withoutRedirect() below rebuilds any redirected response into a
// clean one before it can be handed to respondWith — so even if the
// host starts redirecting some other shell file tomorrow, a
// navigation can never be answered with a redirected response again.
//
// v24.37: OFFLINE-FIRST.
//
// What was wrong before: the worker precached only "/" + "/index.html" +
// icons. The hashed JS/CSS were cached only if a request happened to pass
// through an already-controlling worker — on the very first visit none of
// them did, and a page never visited was never cached at all. Code was
// network-first behind a 10s timeout (a slow line waited the full 10s
// before the cache was even tried), and every version bump deleted the
// one shared cache, so a law PDF read once was thrown away by the next
// update. Cloudinary photos and the Myanmar webfont were excluded
// outright, so they could never work offline.
//
// Now, caches each with their own lifetime:
//  - SHELL (one per build): '/' + every built JS/CSS chunk except
//    the heavy on-demand ones (pdf.js reader/worker, Excel, PDF export)
//    + logo/icons/manifest. The list and the build id are stamped into
//    this file AT BUILD TIME by the plugin in vite.config.ts, from the
//    files actually in dist — so the hashed names can never drift, and
//    sw.js itself changes on every deploy, which is how the browser
//    notices an update at all. Install is atomic: if any precache file
//    fails, the new worker fails to install and the old, working one
//    stays. skipWaiting happens only AFTER the shell is complete.
//  - RUNTIME (kept across versions): law PDFs and the heavy lazy chunks,
//    cached on first use. An update no longer deletes a law someone read.
//  - IMAGES / FONTS (kept, capped): school logos, gallery photos and the
//    Myanmar webfont, cached as they are seen.
//
// Strategies: navigations and hashed /assets/ are cache-first (the shell
// is one build, tied together; a new build arrives as a new worker, never
// as a half-updated index). PDFs and font CSS are stale-while-revalidate.
// Firestore/Auth are NEVER intercepted — Firestore's own persistent cache
// (src/lib/firebase.ts) is the data layer offline. /version.json is still
// a true bypass (v24.36): freshness never routes through this worker.
const BUILD_ID = '__SSSPS_BUILD_ID__';
const PRECACHE_MANIFEST = /* __SSSPS_PRECACHE__ */ null;

const SHELL_CACHE = 'ssspsinfo-shell-' + BUILD_ID;
const RUNTIME_CACHE = 'ssspsinfo-runtime-v1';
const IMAGE_CACHE = 'ssspsinfo-images-v1';
const FONT_CACHE = 'ssspsinfo-fonts-v1';
const IMAGE_CACHE_LIMIT = 150;

// Dev / unstamped fallback: the old basic list, so this file is always
// valid on its own. A real build always stamps the full manifest.
const PRECACHE_ASSETS = Array.isArray(PRECACHE_MANIFEST)
  ? PRECACHE_MANIFEST
  : [
      // '/' only — '/index.html' is a 308 on Cloudflare (v24.38, top).
      '/',
      '/manifest.webmanifest',
      '/logo-emblem.svg',
      '/icon.svg',
      '/apple-touch-icon.png',
      '/pwa-192x192.png',
      '/pwa-512x512.png',
    ];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      // cache:'reload' — the shell must be this build's files from the
      // network, never an HTTP-cached index from the previous deploy
      // paired with new chunks. addAll is all-or-nothing on purpose.
      .then((cache) =>
        cache.addAll(PRECACHE_ASSETS.map((url) => new Request(url, { cache: 'reload' })))
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (k) =>
                (k.startsWith('ssspsinfo-shell-') && k !== SHELL_CACHE) ||
                k.startsWith('ssspsinfo-live-')
            )
            .map((k) => caches.delete(k))
        )
      )
      // RUNTIME / IMAGES / FONTS are deliberately NOT deleted: a law read
      // once and photos already seen must survive every app update.
      .then(() => self.clients.claim())
  );
});

// v24.15 (V2): the VersionUpdateModal posts SKIP_WAITING to a waiting
// worker after reg.update().
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

// v24.38: a browser refuses a REDIRECTED response for a navigation
// (ERR_FAILED — the v24.37 brick, see the top of this file), and the
// same trap waits on any direct navigation to a PDF, an asset or an
// image the host happens to redirect. So nothing redirected is ever
// handed to respondWith as-is: the body is re-wrapped in a clean
// Response with the same status and headers. Only a readable response
// can be rebuilt — an opaque no-cors photo/font (status 0, body not
// accessible) is returned untouched, which is exactly right: opaque
// is valid for those subresources and they are never navigations. An
// opaqueredirect (a navigation fetch the browser must follow itself)
// also has status 0 and passes through untouched.
async function withoutRedirect(response) {
  if (!response || !response.redirected || response.status === 0) return response;
  try {
    const body = await response.clone().blob();
    return new Response(body, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
  } catch {
    return response;
  }
}

async function matchIn(names, request) {
  for (const name of names) {
    const cache = await caches.open(name);
    const hit = await cache.match(request);
    if (hit) return withoutRedirect(hit);
  }
  return undefined;
}

async function putQuietly(name, request, response) {
  try {
    const cache = await caches.open(name);
    await cache.put(request, response);
  } catch {}
}

// Cache-first with no timeout, ever. v24.36 (audit R1) proved why: the
// pdf.js worker on slow mobile data passes 10s, and a timeout branch
// answered it with Response.error() — the reader then waited forever.
// Hashed /assets/ files are immutable, so a cached copy is always the
// right copy; a miss goes to the network for as long as it takes and is
// kept in RUNTIME (that is how the reader, its worker, Excel and PDF
// export become offline after their first use). A genuine network
// failure stays a genuine error — never the shell, never a fake file.
async function cacheFirstAsset(request) {
  const cached = await matchIn([SHELL_CACHE, RUNTIME_CACHE], request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.status === 200) {
    await putQuietly(RUNTIME_CACHE, request, response.clone());
  }
  return withoutRedirect(response);
}

// Serve the copy we have at once, refresh it in the background. A law
// re-read on a slow line opens instantly instead of downloading ~2 MB
// again; if the file on the server changed, the next open has it.
async function staleWhileRevalidate(event, name, request) {
  const cache = await caches.open(name);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then(async (response) => {
      if (response && response.status === 200) {
        await putQuietly(name, request, response.clone());
      }
      return response;
    })
    .catch(() => undefined);
  if (cached) {
    event.waitUntil(network);
    return withoutRedirect(cached);
  }
  const response = await network;
  return response ? withoutRedirect(response) : Response.error();
}

async function cacheFirstImage(request) {
  const cached = await matchIn([SHELL_CACHE, IMAGE_CACHE], request);
  if (cached) return cached;
  const response = await fetch(request);
  // Remote photos (Cloudinary) arrive as opaque no-cors responses
  // (status 0) from <img> tags; caching those is the only way they can
  // ever show offline. The cap below is what keeps opaque padding from
  // eating the phone's storage quota.
  if (response && (response.status === 200 || response.type === 'opaque')) {
    const clone = response.clone();
    try {
      const cache = await caches.open(IMAGE_CACHE);
      await cache.put(request, clone);
      const keys = await cache.keys();
      for (let i = 0; i < keys.length - IMAGE_CACHE_LIMIT; i++) {
        await cache.delete(keys[i]);
      }
    } catch {}
  }
  return withoutRedirect(response);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (!request.url.startsWith('http')) return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  // Myanmar webfont: the CSS can change (stale-while-revalidate), the
  // font files themselves are versioned and immutable (cache-first).
  // Before v24.37 both were excluded with all of Google, so offline the
  // app fell back to whatever font the phone had.
  if (url.hostname === 'fonts.googleapis.com') {
    event.respondWith(staleWhileRevalidate(event, FONT_CACHE, request));
    return;
  }
  if (url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      matchIn([FONT_CACHE], request).then(
        (cached) =>
          cached ||
          fetch(request).then(async (response) => {
            if (response && (response.status === 200 || response.type === 'opaque')) {
              await putQuietly(FONT_CACHE, request, response.clone());
            }
            return withoutRedirect(response);
          })
      )
    );
    return;
  }

  // Data and sign-in are never intercepted. Firestore has its own
  // persistent IndexedDB cache and its own offline queue; a worker in
  // that path can only hang or answer stale.
  if (
    url.hostname.includes('firestore.googleapis.com') ||
    url.hostname.includes('identitytoolkit.googleapis.com') ||
    url.hostname.includes('securetoken.googleapis.com') ||
    url.hostname.includes('firebase') ||
    url.hostname.includes('googleapis.com')
  ) {
    return;
  }

  if (!sameOrigin) {
    // Photos and logos from wherever they are hosted (Cloudinary today):
    // cache as seen, capped. Everything else cross-origin (maps, embeds,
    // official sites) is left exactly alone.
    if (request.destination === 'image') {
      event.respondWith(cacheFirstImage(request).catch(() => Response.error()));
    }
    return;
  }

  // /version.json must NEVER be cached or served from cache (v24.15 G5),
  // and since v24.36 it is a true bypass — no respondWith at all, so the
  // check never routes through this worker (a worker in the path can hang
  // or answer from cache on iOS, which is how a phone stays on an old
  // bundle). The browser fetches it itself, cache: 'no-store'.
  if (url.pathname === '/version.json') {
    return;
  }

  // v24.35/v24.36, kept: a PDF this app serves (/laws/*.pdf) is NEVER
  // answered with the app shell, and never put behind a timeout. The
  // reader asks for it with fetch() as data — never a navigation.
  // v24.37: a copy already read opens at once (stale-while-revalidate,
  // kept in RUNTIME across updates); no copy + no line is a genuine
  // error the reader can show with a retry. Range requests go to the
  // network untouched — a 206 is never cached as the file.
  if (url.pathname.toLowerCase().endsWith('.pdf')) {
    if (request.headers.has('range')) return;
    event.respondWith(staleWhileRevalidate(event, RUNTIME_CACHE, request));
    return;
  }

  // Hashed build output: immutable, cache-first, no timeout (see
  // cacheFirstAsset — this covers the pdf.js worker and reader chunk
  // the v24.36 R1 branch protected, and every other chunk with them).
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirstAsset(request).catch(() => Response.error()));
    return;
  }

  // App navigations: the precached shell, at once, online or off. This is
  // the offline-first change a person feels — the app opens immediately
  // instead of waiting on the line. A new build still arrives promptly:
  // main.tsx calls registration.update() on load, every 5 minutes and on
  // visibility, sw.js changes on every deploy, and the new worker
  // precaches its whole shell before taking over (controllerchange then
  // reloads, unless a form is dirty). Paths that name a real file
  // (/logo.svg, /favicon.ico …) are not app routes and never get the shell.
  if (request.mode === 'navigate' && !/\.(html|js|css|json|svg|png|jpe?g|webp|gif|ico|txt|xml|webmanifest|woff2?)$/i.test(url.pathname)) {
    // v24.38: the cached '/' — never '/index.html', which Cloudflare
    // 308-redirects, and a redirected response can never answer a
    // navigation (top of this file). matchIn already rebuilds a
    // redirected copy clean if one ever got in; the network fallback
    // (no shell cached at all) goes through the same guard, and a
    // genuine failure stays a genuine error.
    event.respondWith(
      matchIn([SHELL_CACHE], '/').then(
        (cached) =>
          cached ||
          fetch(request)
            .then((response) => withoutRedirect(response))
            .catch(() => Response.error())
      )
    );
    return;
  }

  if (request.destination === 'image' || /\.(svg|png|jpe?g|webp|gif|ico)$/i.test(url.pathname)) {
    event.respondWith(cacheFirstImage(request).catch(() => Response.error()));
    return;
  }

  // Anything else same-origin (manifest, text files): this build's copy
  // if it was precached, otherwise stale-while-revalidate.
  event.respondWith(
    matchIn([SHELL_CACHE], request).then(
      (cached) => cached || staleWhileRevalidate(event, RUNTIME_CACHE, request)
    )
  );
});
