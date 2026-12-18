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
