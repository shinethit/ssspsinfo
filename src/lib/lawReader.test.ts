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
  isSameOriginPdfPath,
  readerPathForBundledPdf,
  sameOriginPdfPath,
  sameOriginPdfReaderPath,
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
    const nav = sw.indexOf("request.mode === 'navigate'");
    expect(pdf).toBeGreaterThan(-1);
    expect(nav).toBeGreaterThan(pdf);
    // Only this app's own PDFs; another site's file is left alone.
    expect(sw).toContain('url.origin === self.location.origin');
  });

  it('never serves the app shell for a PDF, and keeps an offline copy', () => {
    const start = sw.indexOf("endsWith('.pdf')");
    const branch = sw.slice(start, sw.indexOf("request.mode === 'navigate'"));
    expect(branch).not.toContain('index.html');
    // v24.37: no timeout anywhere in the worker any more.
    expect(sw).not.toContain('fetchWithTimeout');
    // A copy read once is kept in RUNTIME (survives updates) and served
    // at once; the shared helper answers a genuine error with no copy
    // and only ever caches a 200, so a 206 is never stored as the file.
    expect(branch).toContain('staleWhileRevalidate(event, RUNTIME_CACHE, request)');
    expect(branch).toContain("request.headers.has('range')");
    const helper = sw.slice(sw.indexOf('async function staleWhileRevalidate'), sw.indexOf('async function cacheFirstImage'));
    expect(helper).toContain('cache.match(request)');
    expect(helper).toContain('Response.error()');
    expect(helper).toContain('response.status === 200');
  });

  it('the shell cache is the build itself (v24.37), never a hand-bumped name', () => {
    expect(sw).toContain("'ssspsinfo-shell-' + BUILD_ID");
    expect(sw).not.toContain('ssspsinfo-live-v35');
    // The legacy shared cache is cleaned up on activate.
    expect(sw).toContain("k.startsWith('ssspsinfo-live-')");
  });
});

describe('real in-app reader, no PDF navigation anywhere (v24.36)', () => {
  const reader = readRepoFile('src/pages/EducationLawReader.tsx');
  const laws = readRepoFile('src/pages/EducationLaws.tsx');
  const ticker = readRepoFile('src/components/NewsTickerBar.tsx');
  const sw = readRepoFile('public/sw.js');

  it('the reader has no iframe, no anchor, no download, no window.open', () => {
    expect(reader).not.toContain('<iframe');
    expect(reader).not.toContain('href=');
    expect(reader).not.toContain('<a ');
    expect(reader).not.toContain('download=');
    expect(reader).not.toContain('window.open');
    expect(reader).not.toContain('location.href');
    expect(reader).not.toContain('EXTERNAL_LINK_PROPS');
    expect(reader).not.toContain('PDF တိုက်ရိုက် ဖွင့်ရန်” ကို');
  });

  it('the file is fetched as data and drawn as pages, lazily', () => {
    expect(reader).toContain("fetch(sourceUrl, { credentials: 'same-origin', signal: controller.signal })");
    expect(reader).toContain("'%PDF-'");
    expect(reader).toContain('pdfjs-dist/legacy/build/pdf.mjs');
    expect(reader).toContain('pdf.worker.min.mjs?worker');
    expect(reader).toContain('<canvas');
    expect(reader).toContain('IntersectionObserver');
    expect(reader).toContain('min-h-[44px]');
    expect(reader).toContain('sticky top-16');
    expect(reader).toContain('ပြန်ကြိုးစားရန်');
    // Exact pin, so every build (npm or bun) gets the same pdf.js.
    expect(readRepoFile('package.json')).toContain('"pdfjs-dist": "4.10.38"');
  });

  it('the laws page routes bundled PDFs in-app; external laws are never same-origin', () => {
    expect(laws).toContain('isRepoLawPdf(law.sourceUrl) ? (');
    expect(laws).toContain('to={lawViewerPath(law)}');
    for (const law of EDUCATION_LAWS) {
      for (const url of [law.sourceUrl, law.extraUrl].filter(Boolean) as string[]) {
        if (!isRepoLawPdf(url)) expect(url).toMatch(/^https?:\/\//);
      }
    }
  });

  it('a data-driven link to a bundled PDF opens the reader, never the file', () => {
    // The map cannot drift from the laws actually bundled.
    for (const law of EDUCATION_LAWS.filter((l) => isRepoLawPdf(l.sourceUrl))) {
      expect(readerPathForBundledPdf(law.sourceUrl)).toBe(lawViewerPath(law));
      expect(readerPathForBundledPdf(`${law.sourceUrl}#page=3`)).toBe(lawViewerPath(law));
    }
    expect(readerPathForBundledPdf('/laws/no-such.pdf')).toBeNull();
    expect(readerPathForBundledPdf('https://example.gov.mm/laws/association-rules-2026.pdf')).toBeNull();
    expect(isSameOriginPdfPath('/laws/no-such.pdf')).toBe(true);
    expect(isSameOriginPdfPath('/x.PDF?v=1')).toBe(true);
    expect(isSameOriginPdfPath('//example.gov.mm/x.pdf')).toBe(false);
    expect(isSameOriginPdfPath('https://example.gov.mm/x.pdf')).toBe(false);
    expect(isSameOriginPdfPath('/education-laws')).toBe(false);
    expect(ticker).toContain('sameOriginPdfReaderPath(item.link)');
  });

  it('audit R2: every same-origin spelling of a PDF goes to the reader', () => {
    const base = 'https://sssps.example/contacts';
    const law = '/laws/association-rules-2026.pdf';
    const route = '/education-laws/read/registration-of-associations-rules-2026';
    // The three spellings the audit proved fell through to a _blank
    // anchor, plus the root-relative one that already worked.
    for (const url of [
      law,
      `https://sssps.example${law}`,
      `//sssps.example${law}`,
      'laws/association-rules-2026.pdf',
      `${law}#page=3`,
      `https://sssps.example${law}?v=1`,
    ]) {
      expect(sameOriginPdfReaderPath(url, base), url).toBe(route);
      expect(isSameOriginPdfPath(url, base), url).toBe(true);
    }
    // A PDF this app serves that is not a bundled law: the same reader,
    // generic form — never the file, never a download navigation.
    expect(sameOriginPdfReaderPath('https://sssps.example/files/notice.pdf', base)).toBe(
      '/read-pdf?src=%2Ffiles%2Fnotice.pdf',
    );
    expect(sameOriginPdfReaderPath('//sssps.example/files/notice.PDF', base)).toContain('/read-pdf?src=');
    // Other sites, other files and junk are not ours to read.
    for (const url of [
      'https://example.gov.mm/laws/association-rules-2026.pdf',
      '//example.gov.mm/x.pdf',
      'https://drive.google.com/file/d/abc/view',
      '/files/list.xlsx',
      '/education-laws',
      'tel:09123456789',
      '',
    ]) {
      expect(sameOriginPdfReaderPath(url, base), url).toBeNull();
    }
    // The reader re-validates its ?src= with the same helper.
    expect(sameOriginPdfPath('/files/notice.pdf', base)).toBe('/files/notice.pdf');
    expect(sameOriginPdfPath('https://example.gov.mm/x.pdf', base)).toBeNull();
    expect(sameOriginPdfPath('/index.html', base)).toBeNull();
    // Every data-driven surface uses the one helper.
    expect(readRepoFile('src/pages/Documents.tsx')).toContain('sameOriginPdfReaderPath(doc.fileUrl');
    expect(readRepoFile('src/pages/AnnouncementDetail.tsx')).toContain('sameOriginPdfReaderPath(url');
    expect(readRepoFile('src/components/admin/AdminDocumentManager.tsx')).toContain('sameOriginPdfReaderPath(docItem.fileUrl');
    expect(readRepoFile('src/App.tsx')).toContain('path="read-pdf"');
    expect(reader).toContain("sameOriginPdfPath(searchParams.get('src')");
  });

  it('audit R1: a dead or stalled worker reaches error + retry, and the SW does not 10s-error it', () => {
    expect(reader).toContain('worker.onerror = fail');
    expect(reader).toContain('LOAD_TIMEOUT_MS = 45000');
    expect(reader).toContain('ပြန်ကြိုးစားရန်');
    // v24.37: the R1 protection is now the rule for every hashed chunk —
    // /assets/ is cache-first with no timeout at all, and a miss is kept
    // in RUNTIME so the next open is offline.
    expect(sw).not.toContain('fetchWithTimeout');
    expect(sw).toContain("url.pathname.startsWith('/assets/')");
    const assetHelper = sw.slice(sw.indexOf('async function cacheFirstAsset'), sw.indexOf('async function staleWhileRevalidate'));
    expect(assetHelper).toContain('matchIn([SHELL_CACHE, RUNTIME_CACHE], request)');
    expect(assetHelper).toContain('putQuietly(RUNTIME_CACHE, request, response.clone())');
    expect(assetHelper).not.toContain('setTimeout');
  });

  it('the version check bypasses the service worker entirely', () => {
    const start = sw.indexOf("url.pathname === '/version.json'");
    const branch = sw.slice(start, sw.indexOf("endsWith('.pdf')", start));
    expect(start).toBeGreaterThan(-1);
    expect(branch).not.toContain('event.respondWith');
    expect(sw).toContain('self.skipWaiting()');
    expect(sw).toContain('self.clients.claim()');
    expect(readRepoFile('public/_headers')).toContain('/version.json');
  });

  it('version is 24.39 everywhere it is stated', () => {
    expect(readRepoFile('package.json')).toContain('"version": "24.39.0"');
    expect(readRepoFile('public/version.json')).toContain('"24.39.0"');
    expect(readRepoFile('src/constants.ts')).toContain("'v24.39'");
  });
});
