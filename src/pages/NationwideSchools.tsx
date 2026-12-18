// v24.26: public nationwide private-school list (2026-2027), separate
// from the Shan South member schools. No login. v24.42: the ministry
// private colleges joined this page as a third tab (ကောလိပ်များ, ၇၂) —
// their own list and count, never added into the school totals; the
// old /private-colleges address redirects to ?tab=colleges. The
// dataset module is
// imported only here, so it ships in this lazy page chunk (hashed
// asset, network-first) and never in the main chunk or Firestore.
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, MapPin, School as SchoolIcon, Search } from 'lucide-react';
import {
  NATIONWIDE_CAVEATS,
  NATIONWIDE_CURRICULA,
  NATIONWIDE_GRADES,
  NATIONWIDE_LEVELS,
  NATIONWIDE_REGIONS,
  NATIONWIDE_ROWS,
  NATIONWIDE_ROW_SOURCES,
  NATIONWIDE_SOURCES,
  NATIONWIDE_STATUSES,
  NATIONWIDE_TOWNSHIPS,
} from '../data/nationwideSchools';
import {
  decodeNationwideRows,
  filterNationwideSchools,
  nationwideLevels,
  nationwideRegionCounts,
  nationwideTownships,
  paginateNationwide,
  parseNationwideUrl,
  INTERNATIONAL_CURRICULUM,
  NATIONAL_CURRICULUM,
  type NationwideTab,
} from '../lib/nationwide';
import { toMyanmarDigits } from '../lib/myanmarDigits';
import { useInAppBack } from '../hooks/useInAppBack';
import { RightRail, RailCard } from '../components/RightRail';
import InfoTip from '../components/ui/InfoTip';
import PrivateCollegesSection, { COLLEGES_INFO } from '../components/PrivateCollegesSection';
import { PRIVATE_COLLEGES } from '../data/privateColleges';

const num = (n: number) => toMyanmarDigits(n.toLocaleString('en-US'));

// Decoded once at module load (this chunk only).
const SCHOOLS = decodeNationwideRows(
  NATIONWIDE_ROWS,
  NATIONWIDE_CURRICULA,
  NATIONWIDE_STATUSES,
  NATIONWIDE_ROW_SOURCES,
  NATIONWIDE_REGIONS,
  NATIONWIDE_TOWNSHIPS,
  NATIONWIDE_LEVELS,
  NATIONWIDE_GRADES,
);
const countFor = (curriculum: string, closed: boolean) =>
  SCHOOLS.filter((s) => s.curriculum === curriculum && s.closed === closed).length;
const totalFor = (curriculum: string) =>
  SCHOOLS.filter((s) => s.curriculum === curriculum).length;

export default function NationwideSchools() {
  const goBack = useInAppBack();
  // v24.38: the header search can land on a specific row — it passes
  // the row's own curriculum and tab, or the guard below would hide
  // the very school that was tapped. Unknown values fall back safely.
  const [searchParams, setSearchParams] = useSearchParams();
  // v24.42: ?tab=colleges (deep link, the old /private-colleges
  // redirect and the header search) opens the colleges tab; the
  // school tabs keep ?tab=approved|closed exactly as before.
  // Audit defect (same version): the header search navigates to this
  // SAME route while the page is already open, and react-router does
  // not remount it — useState initialisers alone left the old tab on
  // screen and the tap looked dead. So the colleges tab is DERIVED
  // from the URL (manual taps write the URL too, below), and every
  // navigation re-applies a school intent in the effect further down.
  // A clean URL means a manual tap: intent is null and nothing snaps
  // back, so the tapped curriculum stays.
  const location = useLocation();
  const urlIntent = parseNationwideUrl(searchParams);
  const showColleges = urlIntent?.kind === 'colleges';
  const collegesQuery = urlIntent?.kind === 'colleges' ? urlIntent.query : '';
  const schoolIntent = urlIntent?.kind === 'schools' ? urlIntent : null;
  const [curriculum, setCurriculum] = useState(schoolIntent?.curriculum ?? NATIONAL_CURRICULUM);
  const [tab, setTab] = useState<NationwideTab>(schoolIntent?.tab ?? 'approved');
  const [query, setQuery] = useState(schoolIntent?.query ?? '');
  const deferredQuery = useDeferredValue(query);
  const [region, setRegion] = useState('');
  const [township, setTownship] = useState('');
  const [level, setLevel] = useState('');
  const [page, setPage] = useState(1);

  // Same-route navigation carrying a school (header search, back /
  // forward): show exactly that curriculum, tab and query, with the
  // dropdown filters cleared so the tapped row cannot be hidden.
  // Keyed on location.key, so it runs once per navigation and never
  // fights local typing or manual approved/closed taps (those do not
  // navigate). Colleges need no effect: the tab is derived above and
  // the section is keyed by location.key, so a second college search
  // remounts it with the new query.
  useEffect(() => {
    const intent = parseNationwideUrl(searchParams);
    if (intent?.kind !== 'schools') return;
    setCurriculum(intent.curriculum);
    setTab(intent.tab);
    setQuery(intent.query);
    setRegion('');
    setTownship('');
    setLevel('');
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  const regionCounts = useMemo(
    () => nationwideRegionCounts(SCHOOLS, curriculum, tab),
    [curriculum, tab],
  );
  const townshipOptions = useMemo(
    () => nationwideTownships(SCHOOLS, curriculum, tab, region),
    [curriculum, tab, region],
  );
  const levelOptions = useMemo(
    () => nationwideLevels(SCHOOLS, curriculum, tab),
    [curriculum, tab],
  );
  const approvedCount = countFor(curriculum, false);
  const closedCount = countFor(curriculum, true);
  // Closed label exactly as printed in each source list.
  const closedLabel =
    curriculum === INTERNATIONAL_CURRICULUM ? 'ပိတ်သိမ်းခွင့်ပြုကျောင်းများ' : 'ပိတ်သိမ်းကျောင်းများ';
  const sourceText = NATIONWIDE_SOURCES[curriculum] ?? '';
  const caveatText = NATIONWIDE_CAVEATS[curriculum] ?? '';

  const results = useMemo(
    () =>
      filterNationwideSchools(SCHOOLS, {
        curriculum,
        tab,
        query: deferredQuery,
        region,
        township,
        level,
      }),
    [curriculum, tab, deferredQuery, region, township, level],
  );
  const { pageItems, page: safePage, pageCount } = paginateNationwide(results, page);

  const hasFilters = !!(query || region || township || level);
  const clearAll = () => {
    setQuery('');
    setRegion('');
    setTownship('');
    setLevel('');
    setPage(1);
  };
  const selectCurriculum = (next: string) => {
    setSearchParams({}, { replace: true });
    setCurriculum(next);
    setTab('approved');
    setQuery('');
    setRegion('');
    setTownship('');
    setLevel('');
    setPage(1);
  };
  const selectColleges = () => {
    setSearchParams({ tab: 'colleges' }, { replace: true });
  };
  const selectTab = (next: NationwideTab) => {
    setTab(next);
    setRegion('');
    setTownship('');
    setLevel('');
    setPage(1);
  };
  const selectRegion = (next: string) => {
    setRegion(next);
    setTownship('');
    setPage(1);
  };

  const selectClass =
    'w-full min-w-0 min-h-[42px] px-2.5 py-2 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-hidden text-xs sm:text-sm bg-white font-medium';

  return (
    <div className="max-w-5xl mx-auto w-full pb-10 max-w-full overflow-x-clip xl:max-w-none xl:grid xl:grid-cols-[minmax(0,1fr)_320px] 2xl:grid-cols-[minmax(0,1fr)_360px] xl:gap-6">
      <div className="space-y-2.5 min-w-0">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 pb-2 border-b border-slate-200/80">
          <div className="flex items-center gap-2 min-w-0 flex-1 basis-64">
            <button
              type="button"
              onClick={goBack}
              className="px-2.5 py-2.5 min-h-[40px] rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-950 transition flex items-center gap-1.5 text-xs font-bold shrink-0 cursor-pointer shadow-2xs"
              title="နောက်သို့"
            >
              <ArrowLeft className="w-4 h-4 text-sky-800" />
              <span>နောက်သို့</span>
            </button>
            <SchoolIcon className="w-5 h-5 sm:w-6 sm:h-6 text-sky-600 shrink-0" />
            <h2 className="text-base sm:text-xl font-extrabold text-sky-950 leading-snug">
              နိုင်ငံတစ်ဝန်း ကျောင်းစာရင်း
            </h2>
            <span className="hidden sm:inline-block text-xs sm:text-sm font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 shrink-0">
              {num(showColleges ? PRIVATE_COLLEGES.length : tab === 'approved' ? approvedCount : closedCount)} ကျောင်း
            </span>
            <InfoTip text={showColleges ? COLLEGES_INFO : `${sourceText}။ ${caveatText}`} />
          </div>
          <Link
            to="/contacts"
            className="text-xs font-semibold text-slate-600 hover:text-sky-800 px-2 py-1 rounded-lg hover:bg-slate-100 transition shrink-0 ml-auto"
          >
            ရှမ်း (တောင်) ကျောင်းစာရင်း ➔
          </Link>
        </div>

        {/* v24.36: source + completeness caveat live under the title ⓘ
            (they were also a six-line paragraph pushing schools down). */}

        <div className="grid grid-cols-3 gap-1.5 sm:gap-2" role="tablist" aria-label="သင်ရိုးနှင့် ကောလိပ်များ">
          {[NATIONAL_CURRICULUM, INTERNATIONAL_CURRICULUM].map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={!showColleges && curriculum === c}
              onClick={() => selectCurriculum(c)}
              className={`px-1.5 sm:px-2 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer border break-words min-w-0 ${
                !showColleges && curriculum === c
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {c} ({num(totalFor(c))})
            </button>
          ))}
          <button
            type="button"
            role="tab"
            aria-selected={showColleges}
            onClick={selectColleges}
            className={`px-1.5 sm:px-2 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer border break-words min-w-0 ${
              showColleges
                ? 'bg-sky-600 text-white border-sky-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            ကောလိပ်များ ({num(PRIVATE_COLLEGES.length)})
          </button>
        </div>

        {showColleges ? (
          <PrivateCollegesSection key={location.key} initialQuery={collegesQuery} />
        ) : (
          <>

        <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="ကျောင်းအမျိုးအစား">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'approved'}
            onClick={() => selectTab('approved')}
            className={`px-2 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer border ${
              tab === 'approved'
                ? 'bg-sky-900 text-white border-sky-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            ခွင့်ပြုကျောင်းများ ({num(approvedCount)})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'closed'}
            onClick={() => selectTab('closed')}
            className={`px-2 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer border ${
              tab === 'closed'
                ? 'bg-rose-800 text-white border-rose-800'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {closedLabel} ({num(closedCount)})
          </button>
        </div>

        <div className="bg-white p-2.5 sm:p-3 rounded-2xl border border-slate-200 shadow-2xs space-y-2">
          <div>
            <label htmlFor="nationwide-search" className="sr-only">
              ရှာဖွေရန်
            </label>
            <div className="relative flex items-center w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
              <input
                id="nationwide-search"
                type="text"
                placeholder="ကျောင်းအမည်၊ လိပ်စာ သို့မဟုတ် မြို့နယ်ဖြင့် ရှာဖွေရန်..."
                aria-label="ရှာဖွေရန်"
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-hidden text-xs sm:text-sm bg-white font-medium"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 cursor-pointer"
                  title="ရှာဖွေမှု ရှင်းလင်းမည်"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* v24.36: no label lines (each dropdown names itself), and the
              result count shares the level row instead of owning one. */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            <div className="min-w-0">
              <label htmlFor="nationwide-region" className="sr-only">
                တိုင်း/ပြည်နယ်
              </label>
              <select
                id="nationwide-region"
                aria-label="တိုင်း/ပြည်နယ်"
                className={selectClass}
                value={region}
                onChange={(e) => selectRegion(e.target.value)}
              >
                <option value="">တိုင်း/ပြည်နယ် အားလုံး</option>
                {regionCounts.map(({ region: r, count }) => (
                  <option key={r} value={r}>
                    {r} ({num(count)})
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-0">
              <label htmlFor="nationwide-township" className="sr-only">
                မြို့နယ်
              </label>
              <select
                id="nationwide-township"
                aria-label="မြို့နယ်"
                className={selectClass}
                value={township}
                onChange={(e) => {
                  setTownship(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">မြို့နယ် အားလုံး</option>
                {townshipOptions.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-0">
              <label htmlFor="nationwide-level" className="sr-only">
                ကျောင်းအဆင့်
              </label>
              <select
                id="nationwide-level"
                aria-label="ကျောင်းအဆင့်"
                className={selectClass}
                value={level}
                onChange={(e) => {
                  setLevel(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">အဆင့် အားလုံး</option>
                {levelOptions.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-700">
              တွေ့ရှိမှု <span className="text-sky-800">{num(results.length)}</span> ကျောင်း
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={clearAll}
                title="စစ်ထုတ်မှုအားလုံး ရှင်းမည်"
                className="text-xs font-bold text-rose-700 hover:text-rose-900 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 transition cursor-pointer shrink-0"
              >
                ရှင်းမည်
              </button>
            )}
            </div>
          </div>
        </div>

        {pageItems.length > 0 ? (
          <ul className="space-y-2">
            {pageItems.map((s) => (
              <li
                key={`${s.curriculum}-${s.serial}`}
                data-nw-row=""
                className="bg-white rounded-2xl border border-slate-200 shadow-2xs px-3.5 py-3 min-w-0"
              >
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <p className="text-sm sm:text-base font-extrabold text-slate-900 break-words min-w-0">
                    {s.name}
                  </p>
                  <span className="shrink-0 text-xs font-bold text-slate-400">
                    စဉ် {num(s.serial)}
                  </span>
                </div>
                <p className="mt-1 text-xs sm:text-sm font-bold text-sky-800 break-words">
                  {s.level} · {s.grades}
                  <span className="ml-2 px-1.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-xs font-bold">
                    {s.curriculum}
                  </span>
                  {s.closed && (
                    <span className="ml-2 px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-xs font-bold">
                      {s.status}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-600 break-words">
                  မြို့နယ် — {s.township} · {s.region}
                </p>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-600 break-words flex gap-1">
                  <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
                  <span className="min-w-0">{s.address}</span>
                </p>
                {s.note && (
                  <p className="mt-1 text-xs sm:text-sm font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 break-words">
                    မှတ်ချက် — {s.note}
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm font-bold text-slate-600 bg-white border border-slate-200 rounded-2xl px-4 py-6 text-center">
            ကိုက်ညီသော ကျောင်း မတွေ့ပါ — စစ်ထုတ်မှုကို ပြန်စစ်ပါ။
          </p>
        )}

        {pageCount > 1 && (
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(safePage - 1)}
              className="px-3 py-2 rounded-xl text-sm font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" /> ယခင်
            </button>
            <p className="text-xs sm:text-sm font-bold text-slate-600">
              စာမျက်နှာ {num(safePage)} / {num(pageCount)}
            </p>
            <button
              type="button"
              disabled={safePage >= pageCount}
              onClick={() => setPage(safePage + 1)}
              className="px-3 py-2 rounded-xl text-sm font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              နောက်ထပ် <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
          </>
        )}
      </div>

      <RightRail label="ဘေးဘား">
        {!showColleges && (
        <RailCard title="တိုင်း/ပြည်နယ်အလိုက်">
          <ul className="space-y-1">
            <li>
              <button
                type="button"
                onClick={() => selectRegion('')}
                aria-pressed={region === ''}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                  region === ''
                    ? 'bg-sky-900 text-white'
                    : 'text-slate-700 hover:bg-sky-50 hover:text-sky-950'
                }`}
              >
                <span className="truncate">အားလုံး</span>
                <span
                  className={`shrink-0 text-xs font-bold px-1.5 py-0.5 rounded-full ${
                    region === '' ? 'bg-sky-700 text-sky-100' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {num(tab === 'approved' ? approvedCount : closedCount)}
                </span>
              </button>
            </li>
            {regionCounts.map(({ region: r, count }) => {
              const isSelected = region === r;
              return (
                <li key={r}>
                  <button
                    type="button"
                    onClick={() => selectRegion(r)}
                    aria-pressed={isSelected}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                      isSelected
                        ? 'bg-sky-900 text-white'
                        : 'text-slate-700 hover:bg-sky-50 hover:text-sky-950'
                    }`}
                  >
                    <span className="truncate">{r}</span>
                    <span
                      className={`shrink-0 text-xs font-bold px-1.5 py-0.5 rounded-full ${
                        isSelected ? 'bg-sky-700 text-sky-100' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {num(count)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </RailCard>
        )}
        <RailCard title="ဆက်စပ် စာမျက်နှာများ">
          <ul className="space-y-1">
            <li>
              <Link
                to="/contacts"
                className="block px-2.5 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-950 transition"
              >
                ရှမ်း (တောင်) ကျောင်းစာရင်း
              </Link>
            </li>
            <li>
              <Link
                to="/associations"
                className="block px-2.5 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-950 transition"
              >
                အသင်းများ
              </Link>
            </li>
          </ul>
        </RailCard>
      </RightRail>
    </div>
  );
}
