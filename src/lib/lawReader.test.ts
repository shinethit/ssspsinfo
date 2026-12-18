import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { EDUCATION_LAWS } from '../data/educationLaws';
import {
  isRepoLawPdf,
  lawViewerPath,
  resolveLawViewer,
  viewerBackTarget,
} from './educationLaws';
import {
  EXTERNAL_LINK_PROPS,
  isAppFilePath,
  isInternalRoutePath,
} from './linkTargets';

// Windows: paths built with join() use backslashes there. This file never
// compares a filesystem path to a string literal; the one repo file it
// reads is addressed by splitting on '/' and re-joining, so Windows gets
// native separators. URL paths below are URLs, not filesystem paths.
function readRepoFile(rel: string): string {
  return readFileSync(join(process.cwd(), ...rel.split('/')), 'utf8');
}

describe('bundled law PDFs (v24.35)', () => {
  it('recognises only PDFs this app serves under /laws/', () => {
    expect(isRepoLawPdf('/laws/tuition-registration-directive-2026.pdf')).toBe(true);
    expect(isRepoLawPdf('/laws/association-rules-2026.pdf')).toBe(true);
    // An official website's PDF is an external link, never embedded.
    expect(
      isRepoLawPdf('http://constitutionaltribunal.gov.mm:82/lawdatabase/my/download/file/fid/2939'),
    ).toBe(false);
    expect(isRepoLawPdf('https://example.gov.mm/laws/rules.pdf')).toBe(false);
    expect(isRepoLawPdf('//example.gov.mm/laws/rules.pdf')).toBe(false);
    expect(isRepoLawPdf('/laws/../index.html')).toBe(false);
    expect(isRepoLawPdf('/education-laws')).toBe(false);
  });

  it('exactly the two bundled laws are read inside the app', () => {
    const bundled = EDUCATION_LAWS.filter((l) => isRepoLawPdf(l.sourceUrl));
    expect(bundled.map((l) => l.id)).toEqual([
      'tuition-registration-directive-2026',
      'registration-of-associations-rules-2026',
    ]);
    for (const law of EDUCATION_LAWS) {
      if (!isRepoLawPdf(law.sourceUrl)) {
        expect(law.sourceUrl).toMatch(/^https?:\/\//);
      }
      if (law.extraUrl) expect(isRepoLawPdf(law.extraUrl)).toBe(false);
    }
  });

  it('viewer route resolves a bundled law and nothing else', () => {
    for (const law of EDUCATION_LAWS.filter((l) => isRepoLawPdf(l.sourceUrl))) {
      expect(lawViewerPath(law)).toBe(`/education-laws/read/${law.id}`);
      expect(resolveLawViewer(law.id)?.sourceUrl).toBe(law.sourceUrl);
    }
    // A law hosted on an official website must not be embeddable by id.
    for (const law of EDUCATION_LAWS.filter((l) => !isRepoLawPdf(l.sourceUrl))) {
      expect(resolveLawViewer(law.id)).toBeNull();
    }
    expect(resolveLawViewer('no-such-law')).toBeNull();
    expect(resolveLawViewer(undefined)).toBeNull();
    expect(resolveLawViewer('')).toBeNull();
    expect(resolveLawViewer('/laws/association-rules-2026.pdf')).toBeNull();
  });

  it('back goes one step back in-app, and to the laws page on a direct open', () => {
    expect(viewerBackTarget('default')).toBe('/education-laws');
    expect(viewerBackTarget('abc123')).toBe(-1);
  });
});

describe('links that leave the app (v24.35)', () => {
  it('external links open out of the app, without an opener', () => {
    expect(EXTERNAL_LINK_PROPS).toEqual({
      target: '_blank',
      rel: 'noopener noreferrer',
    });
  });

  it('a same-origin file is never handed to the router', () => {
    expect(isAppFilePath('/laws/association-rules-2026.pdf')).toBe(true);
    expect(isAppFilePath('/laws/association-rules-2026.pdf#page=3')).toBe(true);
    expect(isAppFilePath('/icon.svg')).toBe(true);
    expect(isAppFilePath('/education-laws')).toBe(false);
    expect(isAppFilePath('https://www.gad.gov.mm/associations')).toBe(false);
    expect(isAppFilePath('//www.gad.gov.mm/x.pdf')).toBe(false);

    expect(isInternalRoutePath('/education-laws')).toBe(true);
    expect(isInternalRoutePath('/education-laws/read/x')).toBe(true);
    expect(isInternalRoutePath('/laws/association-rules-2026.pdf')).toBe(false);
    expect(isInternalRoutePath('https://www.gad.gov.mm/associations')).toBe(false);
    expect(isInternalRoutePath('tel:09123456789')).toBe(false);
  });
});

describe('service worker PDF rule (v24.35)', () => {
  const sw = readRepoFile('public/sw.js');

  it('answers a same-origin PDF before the navigation branch', () => {
    const pdf = sw.indexOf("endsWith('.pdf')");
    const nav = sw.indexOf('const isCodeOrHtml');
    expect(pdf).toBeGreaterThan(-1);
    expect(nav).toBeGreaterThan(pdf);
    // Only this app's own PDFs; another site's file is left alone.
    expect(sw).toContain('url.origin === self.location.origin');
  });

  it('never serves the app shell for a PDF, and keeps an offline copy', () => {
    const start = sw.indexOf("endsWith('.pdf')");
    const branch = sw.slice(start, sw.indexOf('const isCodeOrHtml'));
    expect(branch).not.toContain('index.html');
    expect(branch).not.toContain('fetchWithTimeout');
    expect(branch).toContain('caches.match(request)');
    expect(branch).toContain('Response.error()');
    // A range reply (206) is passed through, never cached as the file.
    expect(branch).toContain('response.status === 200');
  });

  it('cache name moved on from v24.34', () => {
    expect(sw).toContain("const CACHE_NAME = 'ssspsinfo-live-v34';");
  });
});
