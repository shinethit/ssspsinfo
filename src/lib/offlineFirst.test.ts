import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  OFFLINE_PREFETCH_COLLECTIONS,
  OFFLINE_PREFETCH_INTERVAL_MS,
  isEmptyCacheSnapshot,
  shouldPrefetch,
} from './offlinePrefetch';

// v24.37 offline-first. Windows: repo files are addressed by splitting on
// '/' and re-joining with join(), so Windows gets native backslash
// separators; no filesystem path is ever compared to a string literal
// (the '/assets/' style strings below are URLs in the worker's source),
// and nothing here uses a Unix-only tool.
function readRepoFile(rel: string): string {
  return readFileSync(join(process.cwd(), ...rel.split('/')), 'utf8');
}

const sw = readRepoFile('public/sw.js');
const vite = readRepoFile('vite.config.ts');

describe('the shell is stamped from the real build (v24.37)', () => {
  it('worker placeholders and plugin replacements agree', () => {
    expect(sw).toContain("const BUILD_ID = '__SSSPS_BUILD_ID__';");
    expect(sw).toContain('/* __SSSPS_PRECACHE__ */ null');
    expect(vite).toContain("'__SSSPS_BUILD_ID__'");
    expect(vite).toContain("'/* __SSSPS_PRECACHE__ */ null'");
    // Inside `vite build` itself, so bun on Cloudflare and Windows both
    // run it; a build that cannot stamp the shell refuses to finish.
    expect(vite).toContain("apply: 'build'");
    expect(vite).toContain('closeBundle()');
    expect(vite).toContain('throw new Error');
    expect(readRepoFile('package.json')).toContain('"build": "vite build"');
  });

  it('heavy on-demand chunks stay out of the install; pages do not', () => {
    for (const heavy of ['pdf\\.worker', 'EducationLawReader-', 'xlsx-', 'jspdf']) {
      expect(vite, heavy).toContain(heavy);
    }
    // html2canvas is statically imported by the admin chunk and the
    // nationwide dataset lives in its page chunk — neither may be dropped.
    const heavyList = vite.slice(vite.indexOf('HEAVY_ON_DEMAND'), vite.indexOf('SHELL_STATIC'));
    expect(heavyList).not.toContain('html2canvas');
    expect(heavyList).not.toContain('Nationwide');
    expect(heavyList).not.toContain('Admin');
    for (const stat of ['index.html', 'manifest.webmanifest', 'logo-emblem.svg', 'apple-touch-icon.png']) {
      expect(vite, stat).toContain(`'${stat}'`);
    }
    // Content hash, not a timestamp: same build, same shell name.
    expect(vite).toContain("createHash('sha256')");
    expect(vite).not.toContain('Date.now()');
  });

  it('install is atomic and only then takes over', () => {
    const install = sw.slice(sw.indexOf("'install'"), sw.indexOf("'activate'"));
    expect(install).toContain('cache.addAll');
    expect(install).toContain("cache: 'reload'");
    expect(install.indexOf('cache.addAll')).toBeLessThan(install.indexOf('self.skipWaiting()'));
    // No swallowed failure: a half-precached worker must not install.
    expect(install).not.toContain('.catch(() => {})');
  });

  it('an update deletes old shells only — laws, photos and fonts survive', () => {
    const activate = sw.slice(sw.indexOf("'activate'"), sw.indexOf("'message'"));
    expect(activate).toContain("k.startsWith('ssspsinfo-shell-') && k !== SHELL_CACHE");
    expect(activate).toContain("k.startsWith('ssspsinfo-live-')");
    expect(activate).not.toContain('RUNTIME_CACHE)');
    expect(activate).not.toContain('IMAGE_CACHE)');
    expect(activate).toContain('self.clients.claim()');
  });
});

describe('strategies (v24.37)', () => {
  it('navigations get the precached shell; real files never do', () => {
    expect(sw).toContain("request.mode === 'navigate'");
    expect(sw).toContain("matchIn([SHELL_CACHE], '/index.html')");
    // The extension guard keeps /logo.svg etc. out of the shell branch.
    expect(sw).toContain('webmanifest|woff2?');
  });

  it('freshness and data never route through the worker', () => {
    const version = sw.slice(
      sw.indexOf("url.pathname === '/version.json'"),
      sw.indexOf("endsWith('.pdf')")
    );
    expect(version).not.toContain('event.respondWith');
    for (const host of ['firestore.googleapis.com', 'identitytoolkit.googleapis.com', 'securetoken.googleapis.com']) {
      expect(sw, host).toContain(host);
    }
    expect(sw).toContain("request.method !== 'GET'");
  });

  it('photos and the Myanmar font are cached, capped', () => {
    expect(sw).toContain("url.hostname === 'fonts.googleapis.com'");
    expect(sw).toContain("url.hostname === 'fonts.gstatic.com'");
    expect(sw).toContain("request.destination === 'image'");
    expect(sw).toContain('IMAGE_CACHE_LIMIT = 150');
    expect(sw).toContain("response.type === 'opaque'");
    // The old blanket exclusions are gone.
    expect(sw).not.toContain("includes('cloudinary')");
    expect(sw).not.toContain("includes('google')");
  });

  it('hashed assets are immutable on the host too', () => {
    const headers = readRepoFile('public/_headers');
    expect(headers).toContain('/assets/*');
    expect(headers).toContain('immutable');
    expect(headers).toContain('/version.json');
    expect(headers).toContain('/sw.js');
  });
});

describe('data offline (v24.37)', () => {
  it('Firestore persistence with a graceful fallback, unchanged and pinned', () => {
    const fb = readRepoFile('src/lib/firebase.ts');
    expect(fb).toContain('persistentLocalCache');
    expect(fb).toContain('persistentMultipleTabManager()');
    expect(fb).toContain('memoryLocalCache()');
    expect(fb).toContain('getFirestore(app)');
  });

  it('the warm-up reads public collections only', () => {
    expect([...OFFLINE_PREFETCH_COLLECTIONS]).toEqual([
      'events',
      'documents',
      'gallery',
      'sports_events',
    ]);
    const rules = readRepoFile('firestore.rules');
    for (const name of OFFLINE_PREFETCH_COLLECTIONS) {
      const at = rules.indexOf(`match /${name}/`);
      expect(at, name).toBeGreaterThan(-1);
      expect(rules.slice(at, at + 400), name).toContain('allow read: if true');
    }
    for (const never of ['messages', 'transactions', 'event_registrations', 'admins', 'audit_logs']) {
      expect(OFFLINE_PREFETCH_COLLECTIONS as readonly string[]).not.toContain(never);
    }
  });

  it('the throttle: twice a day at most, never offline, clock-safe', () => {
    const now = 1_800_000_000_000;
    expect(shouldPrefetch(null, now, true)).toBe(true);
    expect(shouldPrefetch(null, now, false)).toBe(false);
    expect(shouldPrefetch(now - 1000, now, true)).toBe(false);
    expect(shouldPrefetch(now - OFFLINE_PREFETCH_INTERVAL_MS, now, true)).toBe(true);
    expect(shouldPrefetch(now - OFFLINE_PREFETCH_INTERVAL_MS, now, false)).toBe(false);
    expect(shouldPrefetch(now + 86_400_000, now, true)).toBe(true);
    expect(shouldPrefetch(Number.NaN, now, true)).toBe(true);
  });

  it('an empty cache never erases stored data; a real empty server does', () => {
    expect(isEmptyCacheSnapshot(true, 0, 109)).toBe(true);
    expect(isEmptyCacheSnapshot(false, 0, 109)).toBe(false);
    expect(isEmptyCacheSnapshot(true, 109, 109)).toBe(false);
    expect(isEmptyCacheSnapshot(true, 0, 0)).toBe(false);
    const ctx = readRepoFile('src/context/DataContext.tsx');
    expect(ctx.match(/isEmptyCacheSnapshot\(/g)?.length).toBeGreaterThanOrEqual(6);
    expect(readRepoFile('src/lib/offlinePrefetch.ts')).toContain('!r.value.metadata.fromCache');
  });

  it('no false success offline, and no blank page for a missing chunk', () => {
    const ctx = readRepoFile('src/context/DataContext.tsx');
    expect(ctx).toContain('အင်တာနက် မရှိပါ — သိမ်းထားသော ဒေတာ ပြနေပါသည်');
    expect(ctx.indexOf('if (!navigator.onLine) {')).toBeLessThan(ctx.indexOf("toast.success('Sync"));
    const layout = readRepoFile('src/components/Layout.tsx');
    expect(layout).toContain('<PageErrorBoundary>');
    expect(readRepoFile('src/components/PageErrorBoundary.tsx')).toContain('ပင်မစာမျက်နှာသို့');
    // The indicator a person sees: words, only when truly offline.
    const indicator = readRepoFile('src/components/OfflineIndicator.tsx');
    expect(indicator).toContain('if (isOnline) return null;');
    expect(indicator).toContain('အင်တာနက်မရှိ — သိမ်းထားသော');
    // Wiping every cache with no line is refused.
    expect(readRepoFile('src/components/VersionUpdateModal.tsx')).toContain(
      'အင်တာနက် မရှိချိန် cache ဖျက်လို့ မရပါ'
    );
  });
});
