import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Announcement, SportsEvent } from '../types';
import { RightRail, RailCard } from './RightRail';
import { upcomingAnnouncements } from '../lib/rightRail';
import { calculateMedalTally } from '../lib/medalTally';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { formatAnnouncementDate } from '../lib/myanmarDate';
import { toBurmeseNumber } from '../lib/phoneUtils';

// Big-screen layout build: Home right rail (xl >=1280 only, see
// RightRail). လာမည့် ပွဲများ + အမြန်လင့်ခ်များ reuse data/links Home
// already has. ဆုတံဆိပ် ထိပ်ဆုံး reads the SAME public `sports_events`
// collection the Medal Tally page reads, with the SAME shared tally
// calculation — and the listener subscribes only while the viewport is
// xl+, so a phone never pays for (or is changed by) this rail.
const QUICK_LINKS = [
  { to: '/dashboard', label: 'ဒက်ရှ်ဘုတ် (စာရင်းအင်း)' },
  { to: '/contacts', label: 'ရှမ်း (တောင်) ကျောင်းစာရင်း' },
  { to: '/announcements', label: 'ကြေညာချက်များ' },
  { to: '/events', label: 'ပွဲနှင့် အခမ်းအနားများ' },
  { to: '/calendar', label: 'ပြက္ခဒိန်' },
  { to: '/documents', label: 'စာရွက်စာတမ်းများ' },
  { to: '/gallery', label: 'ဓာတ်ပုံများ' },
  { to: '/help', label: 'အသုံးပြုနည်း' },
];

export default function HomeRightRail({
  announcements,
  loading,
  loadError,
}: {
  announcements: Announcement[];
  loading: boolean;
  loadError: string | null;
}) {
  const upcoming = useMemo(
    () => upcomingAnnouncements(announcements, Date.now(), 4),
    [announcements],
  );

  const isXl = useMediaQuery('(min-width: 1280px)');
  const [medalEvents, setMedalEvents] = useState<SportsEvent[] | null>(null);
  const [medalError, setMedalError] = useState(false);

  useEffect(() => {
    if (!isXl) return;
    const unsubscribe = onSnapshot(
      collection(db, 'sports_events'),
      (snapshot) => {
        setMedalEvents(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as SportsEvent)));
        setMedalError(false);
      },
      (err) => {
        console.error('Home medal rail listener error:', err);
        setMedalError(true);
      },
    );
    return () => unsubscribe();
  }, [isXl]);

  const medalTop = useMemo(
    () => (medalEvents ? calculateMedalTally(medalEvents).tally.slice(0, 5) : []),
    [medalEvents],
  );

  return (
    <RightRail label="ဘေးဘား">
      <RailCard title="လာမည့် ပွဲများ">
        {loading ? (
          <p className="text-sm text-slate-400">ဖတ်နေသည်…</p>
        ) : loadError ? (
          <p className="text-sm text-rose-700 font-semibold">ဒေတာ ဖတ်မရပါ — ပြန်စမ်းကြည့်ပါ</p>
        ) : upcoming.length === 0 ? (
          <p className="text-sm text-slate-400">လာမည့် ပွဲ မရှိသေးပါ</p>
        ) : (
          <ul className="space-y-2.5">
            {upcoming.map((a) => (
              <li key={a.id}>
                <Link to={`/announcements/${a.id}`} className="block group">
                  <span className="block text-xs font-semibold text-sky-700">
                    {formatAnnouncementDate(a.eventDate || a.publishedAt)}
                  </span>
                  <span className="block text-sm font-bold text-sky-950 group-hover:text-sky-700 leading-snug line-clamp-2">
                    {a.title}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link to="/events" className="inline-block text-sm font-bold text-sky-700 hover:underline">
          ပွဲများ အားလုံးကြည့်ရန် &rarr;
        </Link>
      </RailCard>

      <RailCard title="အမြန်လင့်ခ်များ">
        <ul className="space-y-1">
          {QUICK_LINKS.map((link) => (
            <li key={link.to}>
              <Link
                to={link.to}
                className="block px-2.5 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-950 transition"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </RailCard>

      <RailCard title="ဆုတံဆိပ် ထိပ်ဆုံး">
        {medalError ? (
          <p className="text-sm text-rose-700 font-semibold">ဆုတံဆိပ်ဇယား ဖတ်မရပါ</p>
        ) : medalEvents === null ? (
          <p className="text-sm text-slate-400">ဖတ်နေသည်…</p>
        ) : medalTop.length === 0 ? (
          <p className="text-sm text-slate-400">ဆုတံဆိပ်များ မရှိသေးပါ</p>
        ) : (
          <ol className="space-y-2">
            {medalTop.map((item, idx) => (
              <li key={item.schoolName} className="flex items-center justify-between gap-2 text-sm">
                <span className="min-w-0 truncate font-semibold text-slate-800">
                  {toBurmeseNumber(idx + 1)}။ {item.schoolName}
                </span>
                <span className="shrink-0 text-xs font-bold text-slate-500">
                  ရွှေ {toBurmeseNumber(item.gold)} · ငွေ {toBurmeseNumber(item.silver)} · ကြေး{' '}
                  {toBurmeseNumber(item.bronze)}
                </span>
              </li>
            ))}
          </ol>
        )}
        <Link to="/medals" className="inline-block text-sm font-bold text-sky-700 hover:underline">
          ဆုတံဆိပ်ဇယား အပြည့်အစုံ &rarr;
        </Link>
      </RailCard>
    </RightRail>
  );
}
