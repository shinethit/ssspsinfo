import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

// v24.34: the new logo must be wired everywhere consistently — and it
// ships TEXT-ONLY (SVG files with an embedded base64 JPEG), because the
// delivery route cannot upload binaries. So: every icon the manifest /
// index.html / service worker names exists in public/, the new SVG icons
// come first, the old PNG icons stay in the manifest only so the app
// remains installable everywhere, the old generic blue brand is gone
// from the SVGs, and the SW cache was bumped so phones do not keep the
// old /icon.svg under the same path.
//
// Windows rule: paths are never compared raw. Separators are normalised
// (backslashes -> slashes) before any comparison, and the backslash
// case is unit-tested directly below.

export function normalizePathSeparators(p: string): string {
  return p.replace(/\\/g, '/');
}

function readSource(rel: string): string {
  const abs = join(process.cwd(), rel);
  if (!normalizePathSeparators(abs).endsWith(normalizePathSeparators(rel))) {
    throw new Error(`unexpected path: ${abs}`);
  }
  return readFileSync(abs, 'utf8').replace(/\r\n/g, '\n');
}

function publicExists(src: string): boolean {
  return existsSync(join(process.cwd(), 'public', src.replace(/^\//, '')));
}

describe('cherry logo wiring (v24.34, text-only)', () => {
  it('normalises a Windows backslash path before comparing', () => {
    expect(
      normalizePathSeparators('D:\\repo\\public\\icon.svg').endsWith(
        'public/icon.svg',
      ),
    ).toBe(true);
  });

  it('manifest: new SVG icons first, old PNGs kept, every icon exists', () => {
    const manifest = JSON.parse(readSource('public/manifest.webmanifest'));
    expect(manifest.icons.length).toBeGreaterThan(0);
    for (const icon of manifest.icons) {
      expect(publicExists(icon.src), icon.src).toBe(true);
    }
    // New emblem first (any + maskable, scalable), then the old PNGs so
    // installability never depends on SVG manifest-icon support.
    expect(manifest.icons[0]).toMatchObject({
      src: '/icon.svg',
      sizes: 'any',
      type: 'image/svg+xml',
      purpose: 'any',
    });
    expect(manifest.icons[1]).toMatchObject({
      src: '/icon-maskable.svg',
      sizes: 'any',
      type: 'image/svg+xml',
      purpose: 'maskable',
    });
    const srcs = manifest.icons.map((i: { src: string }) => i.src);
    expect(srcs).toContain('/pwa-192x192.png');
    expect(srcs).toContain('/pwa-512x512.png');
    expect(srcs).toContain('/pwa-maskable-512x512.png');
  });

  it('index.html declares the SVG favicon, never an old-logo PNG icon', () => {
    const html = readSource('index.html');
    expect(html).toContain('<link rel="icon" type="image/svg+xml" href="/icon.svg" />');
    expect(html).toContain('/favicon.ico');
    expect(html).toContain('/apple-touch-icon.png');
    // No binary logo paths: they do not exist in the text-only build,
    // and an old-logo PNG icon link must never win over the SVG.
    expect(html).not.toContain('favicon-32.png');
    expect(html).not.toContain('logo.jpg');
    expect(html).not.toContain('rel="icon" type="image/png"');
    for (const ref of ['/icon.svg', '/favicon.ico', '/apple-touch-icon.png']) {
      expect(publicExists(ref), ref).toBe(true);
    }
  });

  it('the logo SVGs are text with an embedded JPEG, old brand gone', () => {
    for (const name of ['icon.svg', 'icon-maskable.svg', 'logo-emblem.svg', 'logo.svg']) {
      const svg = readSource(`public/${name}`);
      expect(svg, name).toContain('<svg');
      expect(svg, name).toContain('data:image/jpeg;base64,');
      expect(svg, name).not.toContain('#082f49'); // old generic blue brand
    }
  });

  it('service worker cache was bumped and precaches the text emblem', () => {
    const sw = readSource('public/sw.js');
    // v24.37: the shell cache is stamped from the build itself, and the
    // pre-logo shared caches are deleted on activate — a phone can never
    // go back to one.
    expect(sw).toContain("'ssspsinfo-shell-' + BUILD_ID");
    expect(sw).toContain("k.startsWith('ssspsinfo-live-')");
    expect(sw).toContain("'/logo-emblem.svg'");
    expect(sw).toContain("'/icon.svg'");
    expect(sw).not.toContain('.jpg');
  });

  it('the emblem and blossoms are used in the app shell and hero', () => {
    const cherry = readSource('src/components/Cherry.tsx');
    expect(cherry).toContain('/logo-emblem.svg');
    expect(cherry).not.toContain('.jpg');
    expect(cherry).toContain('aria-hidden');
    expect(readSource('src/pages/SchoolLogin.tsx')).toContain('/logo.svg');
    expect(readSource('src/components/Layout.tsx')).toContain('LogoEmblem');
    expect(readSource('src/pages/Home.tsx')).toContain('CherryCorners');
    // Decoration must never add a horizontal scroll row.
    expect(cherry).not.toContain('overflow-x-auto');
    expect(cherry).not.toContain('overflow-x-scroll');
  });
});
