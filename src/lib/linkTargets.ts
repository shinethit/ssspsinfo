// v24.35: how a link may leave the app.
//
// The installed app runs standalone with scope "/" (manifest), so on
// iPhone there is no browser bar, no tab and no back button around it.
// A same-origin FILE (a PDF under /laws/) is in scope, so tapping it
// replaces the app view with the phone's bare PDF view — target="_blank"
// does not help there, because the standalone window has no tabs to open
// it in. That is the "မူရင်း ဖတ်ရန် နှိပ်ပြီးရင် ပြန်ထွက်မရဘူး" trap.
//
// Rules that follow from it:
//  - repo law PDFs are read inside the app (the viewer route, with its
//    own always-visible back button) — see src/lib/educationLaws.ts;
//  - links to other websites open out of the app with the attributes
//    below, so the phone shows its own browser sheet with a way back;
//  - a data-driven link to a same-origin file is never handed to the
//    router (there is no such route, so the page would render empty).

/** Attributes every link to another website must carry. */
export const EXTERNAL_LINK_PROPS = {
  target: '_blank',
  rel: 'noopener noreferrer',
} as const;

// File extensions the app itself can serve (documents, images, sheets).
const FILE_EXTENSION = /\.(pdf|png|jpe?g|gif|webp|svg|ico|xlsx?|csv|docx?|pptx?|zip|json|txt)$/i;

/**
 * True for a same-origin file path such as "/laws/rules-2026.pdf".
 * Protocol-relative ("//host/x.pdf") and absolute URLs are not ours.
 */
export function isAppFilePath(url: string): boolean {
  if (!url.startsWith('/') || url.startsWith('//')) return false;
  return FILE_EXTENSION.test(url.split(/[?#]/)[0]);
}

/** True for a path the in-app router can actually render. */
export function isInternalRoutePath(url: string): boolean {
  return url.startsWith('/') && !url.startsWith('//') && !isAppFilePath(url);
}

// v24.36: NOTHING in the app navigates to a .pdf this app serves. The
// v24.35 reader still had an iframe and a direct link, and the user's
// iPhone still ended in the phone's bare PDF view with no way back.
// A bundled law is read as pages on the reader route; any other
// same-origin .pdf a data-driven link might name is read in the
// same reader (generic form), never navigated to.
// This map is cross-checked against the laws data in lawReader.test.ts,
// so it cannot drift from the files actually bundled.
const BUNDLED_LAW_READER: Record<string, string> = {
  '/laws/tuition-registration-directive-2026.pdf':
    '/education-laws/read/tuition-registration-directive-2026',
  '/laws/association-rules-2026.pdf':
    '/education-laws/read/registration-of-associations-rules-2026',
};

// v24.36 audit R2: a data-driven link is not always root-relative. A
// document or ticker URL typed as "https://<this host>/laws/x.pdf",
// "//<this host>/laws/x.pdf" or "laws/x.pdf" is the SAME in-scope
// file, and classifying it by its spelling sent it back out as a
// _blank anchor — the trap shape again. Every data-driven link is
// therefore resolved against the page it sits on first, exactly as
// the browser would resolve it, and only then classified. `base` is
// injectable for tests; in the app it is the current page.
function resolve(url: string, base?: string): URL | null {
  const from =
    base ??
    (typeof window !== 'undefined' ? window.location.href : 'https://sssps.invalid/');
  try {
    const resolved = new URL(url, from);
    return resolved.origin === new URL(from).origin ? resolved : null;
  } catch {
    return null;
  }
}

/**
 * Path (+query) of a .pdf this app itself serves, in any spelling
 * that resolves to this origin — or null for other sites, other
 * files, and anything unparseable. This is also the reader's own
 * validation of its ?src=, so the generic reader can never be
 * pointed off-origin or at a non-PDF.
 */
export function sameOriginPdfPath(url: string, base?: string): string | null {
  if (!url) return null;
  const resolved = resolve(url, base);
  if (!resolved || !resolved.pathname.toLowerCase().endsWith('.pdf')) return null;
  return resolved.pathname + resolved.search;
}

/** Reader route for a bundled law PDF, in any same-origin spelling, or null. */
export function readerPathForBundledPdf(url: string, base?: string): string | null {
  const path = sameOriginPdfPath(url, base);
  return path ? BUNDLED_LAW_READER[path.split('?')[0]] ?? null : null;
}

/** True for a .pdf this app itself serves (never navigated to). */
export function isSameOriginPdfPath(url: string, base?: string): boolean {
  return sameOriginPdfPath(url, base) !== null;
}

/**
 * Where a data-driven link to a same-origin PDF goes: a bundled law
 * to its own reader route, any other PDF this app serves to the same
 * reader in its generic form (fetched as data, pages on screen, the
 * app's back button). Never the file itself — in the installed app a
 * same-origin .pdf navigation, _blank or download, can replace the
 * app with the phone's bare PDF view, and only the reader is proven
 * to keep the way back. Null when the link is not a same-origin PDF
 * (other websites keep their _blank sheet, other files their download).
 */
export function sameOriginPdfReaderPath(
  url: string,
  base?: string,
  title?: string,
): string | null {
  const path = sameOriginPdfPath(url, base);
  if (!path) return null;
  const bundled = BUNDLED_LAW_READER[path.split('?')[0]];
  if (bundled) return bundled;
  const params = new URLSearchParams({ src: path });
  if (title) params.set('title', title);
  return `/read-pdf?${params.toString()}`;
}
