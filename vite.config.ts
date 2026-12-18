import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

// v24.37 (offline-first): stamp the real precache list into dist/sw.js.
//
// This runs INSIDE `vite build`, on purpose: Cloudflare builds this app
// with bun, the user may build on Windows, and a separate post-build
// step in the build command is one more thing a host can fail to run.
// A plugin in the build itself cannot be skipped by either.
//
// What it does, after dist is written: list the built /assets/ files,
// drop the heavy on-demand chunks (below), add index + manifest + logo
// and icons that actually exist, hash the CONTENT of everything in the
// list, and write the list + that hash into dist/sw.js. Consequences,
// all wanted: the hashed chunk names in the worker always match the
// deploy; sw.js changes on every deploy that changes any shell file, so
// the browser's update check always finds it; and the shell cache name
// is the build itself, so an old shell can never be mixed with new code.
//
// Heavy chunks stay OUT of the install download and are cached by the
// worker on first use instead (RUNTIME cache): the pdf.js reader and its
// ~1.3 MB worker, Excel (xlsx), and PDF export (jspdf + its canvg/DOMPurify
// pieces). All four are reached only through a dynamic import, verified
// in the built chunks — no page needs them just to open. html2canvas is
// NOT excluded: the admin chunk imports it statically, so excluding it
// would break that page offline. The nationwide dataset is in its page
// chunk and IS precached, so the list works offline even if never opened.
const HEAVY_ON_DEMAND = [
  /^pdf\.worker/,
  /^EducationLawReader-/,
  /^xlsx-/,
  /^jspdf/,
  /^index\.es-/,
  /^purify\.es-/,
];

const SHELL_STATIC = [
  'index.html',
  'manifest.webmanifest',
  'logo-emblem.svg',
  'logo.svg',
  'icon.svg',
  'icon-maskable.svg',
  'apple-touch-icon.png',
  'pwa-192x192.png',
  'favicon.ico',
];

function offlineServiceWorker(): Plugin {
  let outDir = 'dist';
  return {
    name: 'sssps-offline-service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const swPath = path.join(outDir, 'sw.js');
      const assetsDir = path.join(outDir, 'assets');
      if (!existsSync(swPath) || !existsSync(assetsDir)) {
        throw new Error('sssps-offline: dist/sw.js or dist/assets missing — refusing a build with no offline shell');
      }
      const chunks = readdirSync(assetsDir)
        .filter((name) => /\.(js|css)$/.test(name))
        .filter((name) => !HEAVY_ON_DEMAND.some((re) => re.test(name)))
        .sort();
      const statics = SHELL_STATIC.filter((name) => existsSync(path.join(outDir, name)));
      if (!chunks.length || !statics.includes('index.html')) {
        throw new Error('sssps-offline: empty shell (no chunks or no index.html)');
      }
      // v24.38: '/' is the shell, and '/index.html' must NEVER be in
      // this list. Cloudflare Pages answers /index.html with a 308 to
      // / (proved live), cache.addAll follows it, and the precached
      // copy is then a REDIRECTED response — which a browser refuses
      // for a navigation. That is exactly how v24.37 bricked existing
      // users with ERR_FAILED while fresh profiles loaded fine.
      // index.html still takes part in the content HASH below (it is
      // in `statics`), so an index-only change still changes the build
      // id and the browser still sees a new worker; it is only kept
      // out of the precache list itself.
      const manifest = [
        '/',
        ...statics.filter((name) => name !== 'index.html').map((name) => '/' + name),
        ...chunks.map((name) => '/assets/' + name),
      ];
      if (manifest.includes('/index.html') || !manifest.includes('/')) {
        throw new Error('sssps-offline: shell must precache / and never /index.html (Cloudflare 308s it; a redirected shell bricks navigations)');
      }
      const hash = createHash('sha256');
      for (const name of statics) {
        hash.update(name);
        hash.update(readFileSync(path.join(outDir, name)));
      }
      for (const name of chunks) {
        hash.update(name);
        hash.update(readFileSync(path.join(assetsDir, name)));
      }
      const buildId = hash.digest('hex').slice(0, 16);

      const before = readFileSync(swPath, 'utf8');
      if (!before.includes('__SSSPS_BUILD_ID__') || !before.includes('/* __SSSPS_PRECACHE__ */ null')) {
        throw new Error('sssps-offline: sw.js placeholders not found — worker and plugin are out of step');
      }
      const stamped = before
        .replace('__SSSPS_BUILD_ID__', () => buildId)
        .replace('/* __SSSPS_PRECACHE__ */ null', () => JSON.stringify(manifest, null, 2));
      writeFileSync(swPath, stamped);
      console.log(
        `sssps-offline: shell ${buildId} — ${manifest.length} files precached (${chunks.length} chunks), heavy chunks on first use`
      );
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      offlineServiceWorker(),
    ],
    resolve: { alias: { '@': path.resolve(__dirname, '.') } },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    // Split the big main chunk (~998 kB): React + Firebase are large
    // libraries used on every page, so they get their own chunks that
    // browsers cache separately; the entry chunk stays under the warning limit.
    // (Vite 8 runs on Rolldown. v24.14: `advancedChunks` is deprecated in
    // favour of `codeSplitting` — same groups shape, so this is a rename
    // only; the Rollup-style manualChunks function was ignored for the
    // Firestore modules.)
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'react-vendor', test: /[\\/]node_modules[\\/](react|react-dom|react-router-dom)[\\/]/ },
              // Firestore alone is ~400 kB, so it gets its own chunk;
              // the rest of Firebase (app/auth/storage) shares one.
              { name: 'firebase-firestore', test: /[\\/]node_modules[\\/]@firebase[\\/]firestore[\\/]/ },
              { name: 'firebase-core', test: /[\\/]node_modules[\\/](@firebase|firebase)[\\/]/ },
            ],
          },
        },
      },
    },
  };
});
