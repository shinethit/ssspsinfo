// v24.37 (offline-first): warm Firestore's persistent cache with the
// public collections the home page does not already listen to.
//
// Schools, announcements, associations and levels arrive through
// DataProvider's live listeners, so they were always in the cache.
// Events, documents, gallery and sports were read only by their own
// pages — a person who had never opened Documents while online got an
// empty page offline, through no fault of theirs. One quiet background
// read of each, at most twice a day, puts them in the same persistent
// IndexedDB cache the pages read from (src/lib/firebase.ts). Public
// collections only — every name here is `allow read: if true` in
// firestore.rules; nothing signed-in, nothing personal, no chat, no
// registrations, no transactions. Athletes are deliberately left out:
// the list is long and the sports pages cache it when they are opened.
import { collection, getDocs } from 'firebase/firestore';
import { db } from './firebase';

export const OFFLINE_PREFETCH_COLLECTIONS = [
  'events',
  'documents',
  'gallery',
  'sports_events',
] as const;

export const OFFLINE_PREFETCH_KEY = 'pss_offline_prefetch_at_v1';
export const OFFLINE_PREFETCH_INTERVAL_MS = 12 * 60 * 60 * 1000;

/** Pure, so the throttle can be tested without a browser. */
export function shouldPrefetch(
  lastAt: number | null,
  now: number,
  online: boolean
): boolean {
  if (!online) return false;
  if (lastAt === null || !Number.isFinite(lastAt)) return true;
  // A clock moved backwards must not lock the warm-up out for days.
  if (lastAt > now) return true;
  return now - lastAt >= OFFLINE_PREFETCH_INTERVAL_MS;
}

let started = false;

/**
 * Fire-and-forget. Delayed so it never competes with the first paint or
 * the live listeners on a slow line, and every failure is swallowed:
 * this is a warm-up, not a read anyone is waiting on. The timestamp is
 * written only when at least one collection really arrived, so a failed
 * attempt on a dead line is retried next open instead of counted done.
 */
export function scheduleOfflinePrefetch(delayMs = 6000): void {
  if (started || typeof window === 'undefined') return;
  started = true;
  window.setTimeout(async () => {
    let lastAt: number | null = null;
    try {
      const raw = localStorage.getItem(OFFLINE_PREFETCH_KEY);
      lastAt = raw ? Number(raw) : null;
    } catch {}
    if (!shouldPrefetch(lastAt, Date.now(), navigator.onLine)) {
      // Line dropped during the delay: let the next 'online' re-arm it.
      if (!navigator.onLine) started = false;
      return;
    }
    const results = await Promise.allSettled(
      OFFLINE_PREFETCH_COLLECTIONS.map((name) => getDocs(collection(db, name)))
    );
    // A fulfilled read is not proof the server answered: with the line
    // down Firestore resolves getDocs from its cache (empty, the first
    // time). Only a snapshot that did NOT come from cache counts done.
    if (results.some((r) => r.status === 'fulfilled' && !r.value.metadata.fromCache)) {
      try {
        localStorage.setItem(OFFLINE_PREFETCH_KEY, String(Date.now()));
      } catch {}
    }
  }, delayMs);
}

/**
 * v24.37: an EMPTY snapshot from Firestore's cache is not data — it is
 * the absence of a cache. Proved in the harness: with the server
 * unreachable and an empty IndexedDB, every listener fires at once with
 * zero docs, and the old handlers wrote that zero over the schools,
 * announcements and associations already stored in localStorage — the
 * app erased its own offline copy and showed an empty association.
 * Phones do evict IndexedDB under storage pressure while localStorage
 * survives, so this was a real way to lose everything offline. A real
 * empty collection still empties the app: that snapshot comes from the
 * server, not the cache.
 */
export function isEmptyCacheSnapshot(
  fromCache: boolean,
  incomingCount: number,
  currentCount: number
): boolean {
  return fromCache && incomingCount === 0 && currentCount > 0;
}
