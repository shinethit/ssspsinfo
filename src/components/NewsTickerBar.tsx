import { useState, useEffect, useRef } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { NewsTicker } from '../types';
import { Megaphone, Clock, ChevronRight, X, Play, Pause, AlertCircle, Info, Flame } from 'lucide-react';
import { Link } from 'react-router-dom';
// v24.16 follow-up (P-DATE-2): the stored displayDateTime used to render
// raw here ("03/11/2026, 11:37:22 pm") — one shared formatter with the
// admin tab now renders Myanmar dates for ISO and legacy en-GB values.
import { formatTickerDateTime } from './admin/AdminTickersTab';
import { EXTERNAL_LINK_PROPS, isInternalRoutePath, sameOriginPdfReaderPath } from '../lib/linkTargets';

export default function NewsTickerBar() {
  const [tickers, setTickers] = useState<NewsTicker[]>([]);
  // v24.15 P19: per-ticker dismiss, persisted in localStorage so dismissal
  // survives navigation and reload (Layout unmounts the ticker on /admin
  // routes, which used to resurrect everything dismissed). A new ticker
  // clears ONLY the dismissal for that new ticker id — other dismissals
  // stay dismissed.
  const DISMISSED_KEY = 'sssps_dismissed_tickers';
  const [dismissedIds, setDismissedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(DISMISSED_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(DISMISSED_KEY, JSON.stringify(dismissedIds));
    } catch {
      // Storage full/unavailable — dismissal just won't persist.
    }
  }, [dismissedIds]);
  const dismissTicker = (id: string) => {
    setDismissedIds(prev => (prev.includes(id) ? prev : [...prev, id]));
  };
  const prevIdsRef = useRef<string[]>([]);
  // v24.15 re-audit (R1): the first snapshot is NOT "new" — prevIdsRef
  // starts empty, so the first snapshot used to count every active ticker
  // as genuinely new and wipe every persisted dismissal (Layout unmounts
  // the ticker on /admin routes, so a remount wiped them again).
  const isFirstSnapshotRef = useRef(true);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    // Real-time listener for active news tickers
    const q = query(
      collection(db, 'tickers'),
      where('isActive', '==', true)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const activeList = snapshot.docs.map(docSnap => ({
          id: docSnap.id,
          ...docSnap.data(),
        })) as NewsTicker[];

        // v24.13: highest priority first (urgent > warning > info), newest
        // first within the same priority. The old sort was newest-first, so
        // an urgent ticker could sit behind a newer info one.
        const priorityRank = (p?: string) => (p === 'urgent' ? 0 : p === 'warning' ? 1 : 2);
        activeList.sort((a, b) => {
          const byPriority = priorityRank(a.priority) - priorityRank(b.priority);
          if (byPriority !== 0) return byPriority;
          const timeA = new Date(a.createdAt || 0).getTime();
          const timeB = new Date(b.createdAt || 0).getTime();
          return timeB - timeA;
        });

        // Only clear the dismissal for ticker ids that appear for the
        // first time (genuinely new tickers, including a deactivated
        // ticker that was reactivated) — every other dismissal stays.
        // The first snapshot only SEEDS prevIdsRef (see R1 above) and
        // clears nothing.
        const newIds = activeList.map(t => t.id);
        if (isFirstSnapshotRef.current) {
          isFirstSnapshotRef.current = false;
        } else {
          const genuinelyNew = newIds.filter(id => !prevIdsRef.current.includes(id));
          if (genuinelyNew.length > 0) {
            setDismissedIds(prev => prev.filter(id => !genuinelyNew.includes(id)));
          }
        }
        prevIdsRef.current = newIds;
        setTickers(activeList);
      },
      (error) => {
        console.warn('Ticker real-time subscription error:', error);
      }
    );

    return () => unsubscribe();
  }, []);

  // Only the tickers the user has not dismissed are shown.
  const visibleTickers = tickers.filter(t => !dismissedIds.includes(t.id));
  // v24.16 (Track A, T-S1): when EVERY active ticker is dismissed, show a
  // small restore affordance instead of a bare empty bar — otherwise a
  // mis-tap hides the ticker forever (only clearing browser data brought
  // it back). When there are no active tickers at all, render nothing.
  const allDismissed = tickers.length > 0 && visibleTickers.length === 0;
  if (tickers.length === 0) {
    return null;
  }
  if (allDismissed) {
    return (
      <div className="w-full border-b border-slate-200 bg-slate-50 print:hidden">
        <div className="w-full flex items-center justify-center gap-2 px-3 py-1.5 text-xs text-slate-500">
          <Megaphone className="w-3.5 h-3.5 shrink-0" />
          <span>စာတန်းပြေး ပိတ်ထားပါသည်</span>
          {/* v24.16 follow-up (minor behaviour): this clears ALL dismissals,
              not just the top ticker — the label now says so honestly.
              Restoring only the top one would strand the other dismissed
              tickers with no UI to bring them back. */}
          <button
            type="button"
            onClick={() => setDismissedIds([])}
            className="font-bold text-sky-700 hover:text-sky-900 hover:underline cursor-pointer"
          >
            စာတန်းပြေး အားလုံး ပြန်ပြရန်
          </button>
        </div>
      </div>
    );
  }

  // Determine top priority style from the visible tickers
  const topPriority = visibleTickers[0]?.priority || 'info';

  const badgeConfig = {
    urgent: {
      bg: 'bg-rose-600',
      text: 'text-white',
      bannerBg: 'bg-rose-50 border-rose-200 text-rose-950',
      label: 'အထူးကြေညာချက်',
      shortLabel: 'အထူး',
      icon: Flame,
    },
    warning: {
      bg: 'bg-amber-600',
      text: 'text-white',
      bannerBg: 'bg-amber-50 border-amber-200 text-amber-950',
      label: 'သတိပေးချက်',
      shortLabel: 'သတိပေး',
      icon: AlertCircle,
    },
    info: {
      bg: 'bg-sky-800',
      text: 'text-white',
      bannerBg: 'bg-sky-50 border-sky-200 text-sky-950',
      label: 'စာတန်းပြေး သတင်း',
      shortLabel: 'ကြေညာချက်',
      icon: Megaphone,
    },
  }[topPriority];

  const Icon = badgeConfig.icon;

  // v24.16 (Track A, T-M1): one copy of the ticker items. The track renders
  // this twice (second copy aria-hidden) so the -50% animation loops
  // seamlessly. Each item carries NO dismiss button any more (T-M2) — the
  // single fixed ✕ in the right controls dismisses the top ticker.
  const renderTickerItems = (copy: number) =>
    visibleTickers.map((item) => (
      <span key={`${item.id}-${copy}`} className="inline-flex items-center gap-3 shrink-0">
        {/* Individual item date/time if available */}
        {item.displayDateTime && (
          <span className="text-sm font-normal px-1.5 py-0.2 rounded bg-white/70 border border-slate-200 text-slate-500">
            {formatTickerDateTime(item.displayDateTime)}
          </span>
        )}

        {item.link ? (
          // v24.35: only a real app route goes to the router. A ticker
          // pointing at a file this app serves ("/laws/x.pdf") used to
          // render an empty page, because no such route exists.
          // v24.36: and nothing navigates to a .pdf this app serves,
          // in any spelling (root-relative, absolute own-host,
          // protocol-relative, relative) — it opens in the in-app
          // reader, never the phone's bare PDF view.
          sameOriginPdfReaderPath(item.link) ? (
            <Link
              to={sameOriginPdfReaderPath(item.link)!}
              className="hover:underline flex items-center gap-1 text-sky-900 font-bold"
            >
              <span>{item.text}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          ) : isInternalRoutePath(item.link) ? (
            <Link
              to={item.link}
              className="hover:underline flex items-center gap-1 text-sky-900 font-bold"
            >
              <span>{item.text}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <a
              href={item.link}
              {...EXTERNAL_LINK_PROPS}
              className="hover:underline flex items-center gap-1 text-sky-900 font-bold"
            >
              <span>{item.text}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </a>
          )
        ) : (
          <span className="font-medium text-slate-800">{item.text}</span>
        )}

        {/* Separator between items if multiple */}
        {visibleTickers.length > 1 && (
          <span className="text-slate-300 font-bold px-2 select-none">✦</span>
        )}
      </span>
    ));

  return (
    <div
      className={`w-full max-w-full overflow-hidden border-b transition-colors relative z-30 shadow-2xs print:hidden ${badgeConfig.bannerBg}`}
      role="region"
      aria-label="အရေးကြီး စာတန်းပြေး အသိပေးချက်"
    >
      <div className="w-full max-w-full flex items-center justify-between h-9 px-2 sm:px-3 gap-2 text-xs overflow-hidden">
        {/* Left Badge: Icon + Label + Live Pulse */}
        <div className="flex items-center gap-1.5 shrink-0 z-10 bg-inherit pr-2">
          <div
            className={`flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-sm shadow-2xs ${badgeConfig.bg} ${badgeConfig.text}`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
            <Icon className="w-3.5 h-3.5 shrink-0" />
            {/* v24.16 (Track A, T-S2): a short label on phones too — before,
                only the icon showed and the bar's meaning was unclear. */}
            <span className="sm:hidden whitespace-nowrap">{badgeConfig.shortLabel}</span>
            <span className="hidden sm:inline whitespace-nowrap">{badgeConfig.label}</span>
          </div>

          {/* Auto-assigned timestamp badge of the top ticker */}
          {visibleTickers[0]?.displayDateTime && (
            <div className="hidden md:flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/80 border border-slate-200/60 text-slate-600 text-xs font-medium shrink-0">
              <Clock className="w-3 h-3 text-slate-400" />
              <span>{formatTickerDateTime(visibleTickers[0].displayDateTime)}</span>
            </div>
          )}
        </div>

        {/* Center: Scrolling Marquee Track */}
        <div
          className="flex-1 min-w-0 overflow-hidden relative h-full flex items-center"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <div
            className="ticker-track flex items-center"
            style={{
              animationPlayState: isPaused ? 'paused' : 'running',
            }}
          >
            {/* v24.16 (Track A, T-M1): the content is rendered twice so the
                translateX(0) -> -50% animation loops seamlessly. Each copy
                carries its own trailing pr-8, so the two halves are exactly
                equal width and the -50% jump is invisible. */}
            <span className="ticker-copy flex items-center gap-8 pr-8 shrink-0">
              {renderTickerItems(0)}
            </span>
            <span className="ticker-copy ticker-copy-2 flex items-center gap-8 pr-8 shrink-0" aria-hidden="true">
              {renderTickerItems(1)}
            </span>
          </div>
        </div>

        {/* Right Controls: Dismiss (top ticker) + Pause/Play — v24.16
            (Track A, T-M2): BOTH buttons sit OUTSIDE the scrolling track,
            fixed at the right edge of the bar, at 36px (w-9 h-9) so they
            are tappable on a phone. Before, the ✕ rode inside the moving
            track at ~18px and had to be chased across the screen. */}
        <div className="flex items-center gap-1 shrink-0 z-10 bg-inherit pl-2">
          <button
            type="button"
            onClick={() => dismissTicker(visibleTickers[0].id)}
            aria-label={`ထိပ်ဆုံး စာတန်းပြေး ပိတ်ထားရန်: ${visibleTickers[0].text}`}
            title="ထိပ်ဆုံး စာတန်းပြေးကိုသာ ပိတ်ထားရန်"
            className="w-9 h-9 rounded-lg hover:bg-black/10 text-slate-500 hover:text-slate-800 transition cursor-pointer flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsPaused(prev => !prev)}
            aria-label={isPaused ? 'စာတန်းပြေး ပြန်လည်စတင်ရန်' : 'စာတန်းပြေး ရပ်ထားရန်'}
            title={isPaused ? 'စာတန်းပြေး ပြန်လည်စတင်ရန်' : 'စာတန်းပြေး ခေတ္တရပ်ထားရန်'}
            className="w-9 h-9 rounded-lg hover:bg-black/5 text-slate-600 transition cursor-pointer flex items-center justify-center shrink-0"
          >
            {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
