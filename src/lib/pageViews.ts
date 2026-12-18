// v24.17 (Visitor Tracking): privacy-first visit recording.
// One doc per browser session per day in the `page_views` collection.
// NO ip, NO email, NO personal data — only sessionId, local date, ts,
// path and a coarse mobile/desktop device flag. The write is
// fire-and-forget and swallows ALL errors: a failed write must never
// break the app or show a toast to the visitor.
import { addDoc, collection, getCountFromServer, query, where } from 'firebase/firestore';
import { db } from './firebase';

const SESSION_KEY = 'sssps_session_id';
const VIEW_FLAG_PREFIX = 'sssps_page_view_';

// Module-level dedup: survives React StrictMode double-effect (and any
// double call in the same page load) even if sessionStorage is unavailable.
let recordedThisLoad = false;

function localDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getSessionId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `s-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    // sessionStorage unavailable (private mode, blocked storage): fall
    // back to a per-load id — the module-level flag still dedups.
    return `s-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

/**
 * Record one visit for this session + day. Safe to call repeatedly:
 * the module-level flag AND a sessionStorage flag keyed by date
 * (`sssps_page_view_YYYY-MM-DD`) both gate the write, so at most one
 * doc per session per day is ever written. Never throws.
 */
export function recordVisit(): void {
  try {
    // Only the real app in a real browser records visits — never in a
    // test runner (vitest sets MODE=test) and never outside window.
    if (typeof window === 'undefined') return;
    if (import.meta.env.MODE === 'test') return;
    if (recordedThisLoad) return;

    const today = localDateString(new Date());
    const flagKey = `${VIEW_FLAG_PREFIX}${today}`;
    try {
      if (sessionStorage.getItem(flagKey)) return;
    } catch {
      // sessionStorage unavailable — module flag still dedups this load.
    }

    // Set both flags BEFORE the async write, so a second call racing
    // this one (e.g. StrictMode double-effect) cannot write twice.
    recordedThisLoad = true;
    try {
      sessionStorage.setItem(flagKey, '1');
    } catch {
      // Non-fatal: module flag already set.
    }

    const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
    // v24.17 follow-up (V-D2): UA-only classification mislabels iPadOS 13+
    // in desktop mode (it sends a Macintosh UA) as desktop. A touch device
    // with a desktop UA is still mobile: touch points + narrow width, or
    // touch points + a Macintosh UA (only iPadOS sends that with touch —
    // real Macs report 0 touch points). Phones are unchanged (UA match).
    const touchPoints =
      typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0;
    const narrowWidth =
      typeof window !== 'undefined' && typeof window.innerWidth === 'number'
        ? window.innerWidth <= 1024
        : false;
    const device: 'mobile' | 'desktop' =
      /Mobi|Android|iPhone|iPad/i.test(ua) ||
      (touchPoints > 1 && (narrowWidth || /Macintosh/i.test(ua)))
        ? 'mobile'
        : 'desktop';

    // Fire-and-forget: no await, all errors swallowed silently.
    void addDoc(collection(db, 'page_views'), {
      sessionId: getSessionId(),
      date: today,
      ts: new Date().toISOString(),
      path: window.location.pathname,
      device,
    }).catch(() => {
      // A failed write is invisible to the visitor — but the dedup flags
      // stay set, so a failed first attempt is NOT retried this session.
      // (One visit per session per day is the contract; a lost write
      // only undercounts, it never breaks anything.)
    });
  } catch {
    // recordVisit must never throw to its caller, ever.
  }
}

export interface VisitCounts {
  total: number | null;
  today: number | null;
}

/**
 * v24.17 (Hero): total + today's visit counts for the home-page Hero.
 * Two aggregate count queries on the SAME `page_views` collection the
 * Admin Data tab reads, so Hero and Data tab agree by construction.
 * No orderBy — the date-filtered query needs only Firestore's automatic
 * single-field index, no composite index. Count queries are server-only
 * reads (they need the collection's read permission, now public); on
 * any error (e.g. offline, or rules not published yet) returns nulls —
 * the Hero shows '—', never a fake 0.
 */
export async function fetchVisitCounts(): Promise<VisitCounts> {
  // v24.37: count queries are server-only by nature; offline, answer at
  // once with nulls (the Hero shows '—') instead of leaving a request
  // hanging on a line that is not there.
  if (typeof navigator !== 'undefined' && !navigator.onLine) return { total: null, today: null };
  try {
    const viewsRef = collection(db, 'page_views');
    const [totalSnap, todaySnap] = await Promise.all([
      getCountFromServer(viewsRef),
      getCountFromServer(
        query(viewsRef, where('date', '==', localDateString(new Date()))),
      ),
    ]);
    return { total: totalSnap.data().count, today: todaySnap.data().count };
  } catch {
    return { total: null, today: null };
  }
}
