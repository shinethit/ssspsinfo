import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { CURRENT_VERSION } from './constants';

// v24.15 (V2): the stale-version hole. The old code registered the service
// worker once on load and never checked again, so an old bundle could run
// forever without prompting. Now: registration.update() + a live version
// check run on load, every 5 minutes, and whenever the tab becomes visible
// again (visibilitychange / focus).
// NOTE on the interval: v15.0 history — a 30-SECOND poll was removed as an
// emergency fix because Cloudflare blocked the IP ("Service Worker ကို ၃၀
// စက္ကန့်တိုင်း လှမ်းမေးနေသည့် စနစ်ကို ဖယ်ရှားပြီး Cloudflare မှ IP ပိတ်ခံရခြင်း").
// A 5-minute interval keeps the stale-version check while staying far below
// that rate; on-load + visibility/focus checks catch the common cases at once.

function parseVersionParts(v: string): number[] {
  return v
    .replace(/^v/i, '')
    .trim()
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
}

/** True when `live` (e.g. '24.15.0' from /version.json) is newer than the
    loaded bundle's CURRENT_VERSION (e.g. 'v24.14'). Handles the 'v' prefix
    and 2- vs 3-part versions. */
function isNewerVersion(live: string, current: string): boolean {
  const a = parseVersionParts(live);
  const b = parseVersionParts(current);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x !== y) return x > y;
  }
  return false;
}

// v24.37 (offline-first): ask the browser not to evict this app's caches
// and Firestore database under storage pressure. Best effort only — some
// browsers grant it silently for installed apps, some refuse, and the app
// works either way.
try {
  navigator.storage?.persist?.().catch(() => {});
} catch {}

if ('serviceWorker' in navigator) {
  // v24.16 (F4): the newest LIVE version seen by a /version.json check, so
  // the controllerchange handler below can offer the update prompt (with
  // the real version number) instead of reloading under a typing user.
  let latestLiveVersion: string | null = null;
  window.addEventListener('load', () => {
    // v24.15 re-audit (G5): the version check lives OUTSIDE the registration
    // .then() — before, a failed registration meant no version check at all.
    // registration.update() is skipped when there is no registration; the
    // /version.json fetch still runs, and the prompt still tells the user a
    // new version exists (a plain refresh then loads it, since no worker
    // controls the page).
    let registration: ServiceWorkerRegistration | undefined;
    const checkForUpdate = async () => {
      try {
        if (registration) await registration.update();
      } catch {}
      try {
        const res = await fetch('/version.json', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        const live = String(data?.version || '').trim();
        if (live && isNewerVersion(live, CURRENT_VERSION)) {
          latestLiveVersion = live;
          window.dispatchEvent(
            new CustomEvent('sssps_new_version', { detail: { version: live } })
          );
        }
      } catch {}
    };

    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        registration = reg;
        (window as any).__swReg = reg;
        console.log('Custom SW registered: ', registration);
        // Check for a newer bundle at once (registration resolved).
        checkForUpdate();
      })
      .catch((registrationError) => {
        console.log('SW registration failed: ', registrationError);
        // Still check the live version — the prompt is the safety net even
        // when no worker is running.
        checkForUpdate();
      });

    // Check for a newer bundle: ask the SW for an update AND compare
    // the live /version.json against this bundle's version. When the
    // live version is newer, the VersionUpdateModal prompts the user.
    // Runs on load (via the register callbacks above), every 5 minutes,
    // and whenever the tab becomes visible again (visibilitychange / focus).
    const intervalId = window.setInterval(checkForUpdate, 300000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') checkForUpdate();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', checkForUpdate);
    // (interval/listeners live for the page lifetime; no cleanup needed)
    void intervalId;
  });

  // v24.16 follow-up (F4): the v24.16 guard only checked the FOCUSED
  // field — a filled-in but blurred form was still wiped by the reload.
  // Track ANY dirty form state on the page: capture-phase input/change
  // listeners re-scan every form field, and the reload is skipped while
  // any field holds a value. A select counts as dirty only when it
  // differs from its initial option; checkboxes/radios when checked. A
  // pre-filled edit form counts as dirty too — skipping the reload is
  // the safe side (the 5-minute check still prompts with the real
  // live version).
  let formDirty = false;
  const refreshFormDirty = () => {
    formDirty = Array.from(document.querySelectorAll('input, textarea, select')).some((el) => {
      const tag = el.tagName;
      if (tag === 'SELECT') {
        const sel = el as HTMLSelectElement;
        const def = Array.from(sel.options).find((o) => o.defaultSelected);
        return def ? sel.value !== def.value : sel.selectedIndex !== 0;
      }
      if (tag === 'INPUT') {
        const input = el as HTMLInputElement;
        if (input.type === 'checkbox' || input.type === 'radio') return input.checked;
        return input.value.trim() !== '';
      }
      return (el as HTMLTextAreaElement).value.trim() !== '';
    });
  };
  document.addEventListener('input', refreshFormDirty, true);
  document.addEventListener('change', refreshFormDirty, true);
  // v24.16 follow-up (F4): scan once at setup — a pre-filled React edit
  // form sets values without firing input/change, so without this the
  // first controllerchange would see formDirty false and wipe it.
  refreshFormDirty();

  // A new service worker taking control means a new bundle is live — reload
  // so the user runs it. Guarded so a flapping controller can't loop.
  // v24.16 (F4): NEVER yank the page out from under a user typing in a form
  // — a deploy landing mid-form used to wipe unsaved input with no warning.
  // While any form on the page is dirty (focused field or not), skip the
  // reload and offer the update prompt instead (the 5-minute /version.json
  // check also prompts with the real live version if this one is not
  // known yet).
  let reloadingForUpdate = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadingForUpdate) return;
    // v24.16 follow-up (F4): re-scan first — the last input/change may
    // have predated a programmatic (React) value change, so the cached
    // formDirty could be stale here.
    refreshFormDirty();
    const el = document.activeElement as HTMLElement | null;
    const tag = el?.tagName;
    const typingInForm =
      (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') &&
      (el as HTMLInputElement).value !== '';
    if (typingInForm || formDirty) {
      if (latestLiveVersion) {
        window.dispatchEvent(
          new CustomEvent('sssps_new_version', { detail: { version: latestLiveVersion } })
        );
      }
      return;
    }
    reloadingForUpdate = true;
    window.location.reload();
  });
}

createRoot(document.getElementById('root')!).render(<App />);
