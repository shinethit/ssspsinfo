import { useState, useEffect, useMemo, useDeferredValue } from 'react';
import { Link } from 'react-router-dom';
import { Announcement } from '../types';
import { useData, getAnnouncementTimestamp } from '../context/DataContext';
import { Tag, Calendar, ChevronLeft, ChevronRight, Search, FileText, ArrowLeft, MapPin } from 'lucide-react';
import SortSelect from '../components/ui/SortSelect';
import { ZONE_FILTER_OPTIONS, isSchoolInZone } from '../constants';
import { formatAnnouncementDate } from '../lib/myanmarDate';
import { useInAppBack } from '../hooks/useInAppBack';
import { RightRail, RailCard } from '../components/RightRail';
import { recentAnnouncements } from '../lib/rightRail';
import { toBurmeseNumber } from '../lib/phoneUtils';

export const ANNOUNCEMENT_CATEGORIES = [
  { id: 'all', label: 'အားလုံး', labelEn: 'All', color: 'bg-slate-100 text-slate-700 border-slate-200' },
  { id: 'important', label: 'အရေးကြီး', labelEn: 'Important', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  { id: 'meeting', label: 'အစည်းအဝေး', labelEn: 'Meeting', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { id: 'events', label: 'လှုပ်ရှားမှုများ', labelEn: 'Events', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'training', label: 'သင်တန်း / အလုပ်ရုံဆွေးနွေးပွဲ', labelEn: 'Training', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { id: 'general', label: 'အထွေထွေ', labelEn: 'General', color: 'bg-sky-50 text-sky-700 border-sky-200' },
];

export function getCategoryBadge(categoryId?: string) {
  const match = ANNOUNCEMENT_CATEGORIES.find(
    c => c.id === categoryId || c.label === categoryId || c.labelEn.toLowerCase() === (categoryId || '').toLowerCase()
  );
  if (match && match.id !== 'all') {
    return {
      label: match.label,
      className: match.color,
    };
  }
  // v24.16 (A2): an unknown category used to echo the raw id ("sports") —
  // show it as General instead.
  return {
    label: 'အထွေထွေ',
    className: 'bg-sky-50 text-sky-700 border-sky-200',
  };
}

// Big-screen layout: ONE category matcher shared by the centre filter
// and the xl right-rail counts, so the two surfaces can never disagree
// about what a category contains. Logic moved verbatim from the filter.
export function matchesAnnouncementCategory(
  category: string | undefined,
  selectedCategory: string,
): boolean {
  return (
    selectedCategory === 'all' ||
    category === selectedCategory ||
    (selectedCategory === 'important' && (category === 'အရေးကြီး' || category === 'Important')) ||
    (selectedCategory === 'meeting' && (category === 'အစည်းအဝေး' || category === 'Meeting')) ||
    (selectedCategory === 'events' && (category === 'လှုပ်ရှားမှုများ' || category === 'Events')) ||
    (selectedCategory === 'training' && (category === 'သင်တန်း / အလုပ်ရုံဆွေးနွေးပွဲ' || category === 'Training')) ||
    (selectedCategory === 'general' && (!category || category === 'အထွေထွေ' || category === 'General'))
  );
}

export default function Announcements() {
  const goBack = useInAppBack();
  // v24.15 V4: loadError — a failed read shows an honest error, never a
  // confident "ဒေတာ မရှိသေးပါ".
  const { announcements, loading, loadError, syncData } = useData();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedZone, setSelectedZone] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  // v24.19 (F14): the filter below runs on the deferred query so typing
  // stays responsive; the input + page-reset effect still use the raw query.
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'title_asc' | 'title_desc'>('date_desc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const filteredAnnouncements = useMemo(() => {
    const list = announcements.filter(a => {
      const matchCategory = matchesAnnouncementCategory(a.category, selectedCategory);

      const q = deferredSearchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        (a.title && a.title.toLowerCase().includes(q)) ||
        (a.body && a.body.toLowerCase().includes(q)) ||
        ((a as any).zone && (a as any).zone.toLowerCase().includes(q));

      // v24.6: a zone-less announcement applies to all zones — it used to be
      // hidden under every specific zone filter and wrongly shown under "အခြား"
      const matchZone = selectedZone === 'all' || !(a as any).zone ? true : isSchoolInZone((a as any).zone, selectedZone);
      return matchCategory && matchSearch && matchZone;
    });

    // Sort strictly by Admin Set Date (eventDate), fallback to publishedAt
    return list.sort((a, b) => {
      if (sortBy === 'title_asc') return (a.title || '').localeCompare(b.title || '', 'my');
      if (sortBy === 'title_desc') return (b.title || '').localeCompare(a.title || '', 'my');
      const timeA = getAnnouncementTimestamp(a);
      const timeB = getAnnouncementTimestamp(b);
      return sortBy === 'date_desc' ? timeB - timeA : timeA - timeB;
    });
  }, [announcements, selectedCategory, deferredSearchQuery, sortBy, selectedZone]);

  // Reset page when category or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, searchQuery, sortBy, selectedZone]);

  const totalPages = Math.ceil(filteredAnnouncements.length / itemsPerPage);

  // v24.15 P32: clamp even when totalPages becomes 0 (the old guard
  // skipped the clamp exactly when the list emptied).
  useEffect(() => {
    if (totalPages === 0) {
      if (currentPage !== 1) setCurrentPage(1);
    } else if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const currentItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredAnnouncements.slice(start, start + itemsPerPage);
  }, [filteredAnnouncements, currentPage]);

  // v24.13: windowed pagination — the old slice(0, 7) stopped at page 7
  // with no way to reach later pages. Show a 5-page window around the
  // current page plus first/last buttons.
  const pageWindow = useMemo(() => {
    let start = Math.max(1, currentPage - 2);
    let end = Math.min(totalPages, start + 4);
    start = Math.max(1, end - 4);
    const pages: number[] = [];
    for (let p = start; p <= end; p++) pages.push(p);
    return pages;
  }, [totalPages, currentPage]);

  // Big-screen layout: xl right-rail data — category counts from the
  // same matcher as the centre filter, recent list from loaded data.
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    ANNOUNCEMENT_CATEGORIES.forEach((cat) => {
      counts[cat.id] = announcements.filter((a) =>
        matchesAnnouncementCategory(a.category, cat.id),
      ).length;
    });
    return counts;
  }, [announcements]);
  const recent = useMemo(() => recentAnnouncements(announcements, 5), [announcements]);

  return (
    // Big-screen layout: xl centre (max 680) + 320 right rail; below xl
    // exactly the old single column (centre wrapper carries the
    // space-y-6 the root used to; root space-y would add a margin
    // under the centre above the hidden rail).
    <div className="max-w-5xl mx-auto xl:max-w-none xl:grid xl:grid-cols-[minmax(0,680px)_320px] xl:gap-6 xl:justify-center">
      <div className="space-y-6 min-w-0">
      {/* Top Action Bar with Back Button */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <button
          type="button"
          onClick={goBack}
          className="inline-flex items-center gap-1.5 px-3 py-2.5 min-h-[40px] rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-sky-950 font-bold text-xs sm:text-sm transition cursor-pointer shadow-2xs"
          title="နောက်သို့"
        >
          <ArrowLeft className="w-4 h-4 text-sky-800" />
          <span>နောက်သို့</span>
        </button>

        <Link
          to="/"
          className="text-xs font-semibold text-slate-600 hover:text-sky-800 px-2.5 py-1 rounded-lg hover:bg-slate-100 transition"
        >
          ပင်မစာမျက်နှာ ➔
        </Link>
      </div>

      {/* Header */}
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-sky-950 flex flex-wrap items-center gap-3">
          <FileText className="w-8 h-8 text-sky-600" />
          ကြေညာချက်များ
        </h2>
        <p className="text-slate-600 mt-2 text-sm sm:text-base">
          ရှမ်းပြည်နယ် (တောင်ပိုင်း) ကိုယ်ပိုင်ကျောင်းများအသင်း၏ တရားဝင် ထုတ်ပြန်ချက်များနှင့် သတင်းအချက်အလက်များ
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ကြေညာချက် ခေါင်းစဉ် (သို့) အကြောင်းအရာ ရှာဖွေရန်..."
            className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-hidden text-sm sm:text-base"
          />
        </div>

        {/* Categories Tab Buttons */}
        <div>
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5" /> ကဏ္ဍအလိုက် ခွဲခြားကြည့်ရှုရန်
          </div>
          <div className="flex flex-wrap gap-2">
            {ANNOUNCEMENT_CATEGORIES.map(cat => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  type="button"
                  className={`px-3.5 py-2.5 rounded-full text-xs sm:text-sm font-medium transition cursor-pointer border ${
                    isSelected
                      ? 'bg-sky-800 text-white border-sky-800 shadow-xs ring-2 ring-sky-200'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-800'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Zone Filter */}
        <div>
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" /> ဇုန်အလိုက် စစ်ထုတ်ရန်
          </div>
          <div className="flex flex-wrap gap-2">
            {ZONE_FILTER_OPTIONS.map(opt => {
              const isSelected = selectedZone === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => setSelectedZone(opt.value)}
                  type="button"
                  className={`px-3.5 py-2.5 rounded-full text-xs sm:text-sm font-medium transition cursor-pointer border ` +
                    (isSelected
                      ? 'bg-indigo-700 text-white border-indigo-700 shadow-xs ring-2 ring-indigo-200'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-800')}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sort & Stats Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-2">
            <SortSelect
              value={sortBy}
              onChange={(val) => setSortBy(val as any)}
              options={[
                { value: 'date_desc', label: 'ရက်စွဲ (အသစ်ဆုံး မှ အဟောင်း)' },
                { value: 'date_asc', label: 'ရက်စွဲ (အဟောင်း မှ အသစ်)' },
                { value: 'title_asc', label: 'ခေါင်းစဉ် (က မှ အ)' },
                { value: 'title_desc', label: 'ခေါင်းစဉ် (အ မှ က)' }
              ]}
            />
          </div>
          <span className="text-slate-500">
            ရှာဖွေတွေ့ရှိသည့် ကြေညာချက်: <strong>{filteredAnnouncements.length}</strong> ခု
          </span>
        </div>
      </div>

      {/* Announcement List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200 animate-pulse space-y-3">
              <div className="h-6 bg-slate-200 rounded-md w-2/5"></div>
              <div className="h-4 bg-slate-100 rounded-md w-4/5"></div>
              <div className="h-4 bg-slate-100 rounded-md w-3/5"></div>
            </div>
          ))}
        </div>
      ) : loadError ? (
        <div className="p-16 text-center bg-rose-50 rounded-2xl border border-rose-200 shadow-xs space-y-3">
          <FileText className="w-12 h-12 text-rose-300 mx-auto" />
          <p className="text-rose-800 font-semibold text-lg">ဒေတာ ဖတ်မရပါ — ပြန်စမ်းကြည့်ပါ</p>
          <p className="text-rose-700 text-sm">
            ကြေညာချက်များ ဖတ်ယူ၍ မရပါ။ အင်တာနက် စစ်ပြီး ပြန်စမ်းကြည့်ပါ။
          </p>
          <button
            type="button"
            onClick={() => syncData(true)}
            className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs font-bold transition cursor-pointer"
          >
            ပြန်စမ်းကြည့်မည်
          </button>
        </div>
      ) : filteredAnnouncements.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <FileText className="w-12 h-12 text-slate-300 mx-auto" />
          <p className="text-slate-600 font-semibold text-lg">ဒေတာ မရှိသေးပါ</p>
          <p className="text-slate-400 text-sm">
            {selectedCategory !== 'all' || searchQuery
              ? 'ရှာဖွေမှုနှင့် ကိုက်ညီသော ကြေညာချက် မရှိပါ။ ကဏ္ဍ သို့မဟုတ် စာလုံးပေါင်းကို ပြန်လည်စစ်ဆေးပါ။'
              : 'လက်ရှိအချိန်တွင် ထုတ်ပြန်ထားသော ကြေညာချက်များ မရှိသေးပါ။'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {currentItems.map(a => {
            const badge = getCategoryBadge(a.category);
            // v24.15 P31: one shared formatter — missing/malformed dates get
            // the guarded label, never a raw echo or 'မကြာသေးမီက'.
            const dateStr = formatAnnouncementDate(a.eventDate || a.publishedAt);

            return (
              <article
                key={a.id}
                className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-sky-300 hover:shadow-md transition space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border ${badge.className}`}>
                      {badge.label}
                    </span>
                    {(a as any).zone && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold bg-indigo-50 text-indigo-800 px-2 py-0.5 rounded-md border border-indigo-200">
                        <MapPin className="w-3 h-3" />{(a as any).zone}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-sky-800 font-semibold bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-100">
                    <Calendar className="w-3.5 h-3.5 text-sky-600" />
                    <span>ရက်စွဲ: {dateStr}</span>
                  </div>
                </div>

                <h3 className="text-xl font-bold text-sky-950">
                  <Link to={`/announcements/${a.id}`} className="hover:text-sky-700 transition">
                    {a.title}
                  </Link>
                </h3>

                <p className="text-slate-600 line-clamp-3 text-sm sm:text-base leading-relaxed whitespace-pre-line">
                  {a.body}
                </p>

                {a.attachments && a.attachments.length > 0 && (
                  <div className="pt-2">
                    <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-md">
                      📎 ပူးတွဲဖိုင် {a.attachments.length} ခု
                    </span>
                  </div>
                )}

                <div className="pt-2 flex items-center justify-between">
                  <Link
                    to={`/announcements/${a.id}`}
                    className="text-sky-700 hover:text-sky-900 font-semibold text-sm inline-flex items-center gap-1"
                  >
                    အပြည့်အစုံဖတ်ရှုရန် →
                  </Link>
                </div>
              </article>
            );
          })}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-200 pt-5 px-1 w-full">
              <span className="text-xs text-slate-500 text-center sm:text-left">
                စုစုပေါင်း {filteredAnnouncements.length} ခုအနက် မျက်နှာစာ {currentPage} / {totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-2.5 rounded-lg border border-slate-300 text-xs sm:text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 flex items-center gap-1 cursor-pointer bg-white"
                >
                  <ChevronLeft className="w-4 h-4" /> ရှေ့သို့
                </button>
                <span className="px-3 py-1 bg-slate-100 rounded-lg text-xs font-semibold text-slate-700 sm:hidden">
                  {currentPage} / {totalPages}
                </span>
                {/* v24.15 P32: page numbers (with first/last) show on mobile
                    too — the old hidden sm:flex left phones with 14 Next
                    taps to reach page 15. */}
                <div className="flex items-center gap-1">
                  {pageWindow[0] > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => setCurrentPage(1)}
                        className="w-10 h-10 rounded-lg text-xs font-semibold cursor-pointer text-slate-600 hover:bg-slate-100 border border-slate-200 bg-white"
                      >
                        1
                      </button>
                      {pageWindow[0] > 2 && <span className="text-xs text-slate-400 px-0.5">…</span>}
                    </>
                  )}
                  {pageWindow.map((pageNum) => {
                    const isActive = pageNum === currentPage;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setCurrentPage(pageNum)}
                        className={`w-10 h-10 rounded-lg text-xs font-semibold cursor-pointer ${
                          isActive
                            ? 'bg-sky-900 text-white'
                            : 'text-slate-600 hover:bg-slate-100 border border-slate-200 bg-white'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  {pageWindow[pageWindow.length - 1] < totalPages && (
                    <>
                      {pageWindow[pageWindow.length - 1] < totalPages - 1 && <span className="text-xs text-slate-400 px-0.5">…</span>}
                      <button
                        type="button"
                        onClick={() => setCurrentPage(totalPages)}
                        className="w-10 h-10 rounded-lg text-xs font-semibold cursor-pointer text-slate-600 hover:bg-slate-100 border border-slate-200 bg-white"
                      >
                        {totalPages}
                      </button>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-2.5 rounded-lg border border-slate-300 text-xs sm:text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 flex items-center gap-1 cursor-pointer bg-white"
                >
                  နောက်သို့ <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      </div>

      {/* Big-screen layout: xl right rail — category filter (ONE state
          shared with the centre filter bar) + recent announcements. */}
      <RightRail label="ဘေးဘား">
        <RailCard title="ကဏ္ဍအလိုက် စစ်ထုတ်ရန်">
          <ul className="space-y-1">
            {ANNOUNCEMENT_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    aria-pressed={isSelected}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                      isSelected
                        ? 'bg-sky-800 text-white'
                        : 'text-slate-700 hover:bg-sky-50 hover:text-sky-950'
                    }`}
                  >
                    <span className="truncate">{cat.label}</span>
                    <span
                      className={`shrink-0 text-xs font-bold px-1.5 py-0.5 rounded-full ${
                        isSelected ? 'bg-sky-700 text-sky-100' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {loading || loadError ? '—' : toBurmeseNumber(categoryCounts[cat.id] ?? 0)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </RailCard>
        <RailCard title="နောက်ဆုံးရ ကြေညာချက်များ">
          {loading ? (
            <p className="text-sm text-slate-400">ဖတ်နေသည်…</p>
          ) : loadError ? (
            <p className="text-sm text-rose-700 font-semibold">ဒေတာ ဖတ်မရပါ — ပြန်စမ်းကြည့်ပါ</p>
          ) : recent.length === 0 ? (
            <p className="text-sm text-slate-400">ကြေညာချက် မရှိသေးပါ</p>
          ) : (
            <ul className="space-y-2.5">
              {recent.map((a) => (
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
        </RailCard>
      </RightRail>
    </div>
  );
}
