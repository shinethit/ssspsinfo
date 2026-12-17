import { useState, useMemo, useEffect, useDeferredValue } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '../lib/firebase';
import { useData, getAnnouncementTimestamp } from '../context/DataContext';
import { getCategoryBadge } from './Announcements';
import {
  BookOpen,
  Users,
  MessageSquare,
  ArrowRight,
  Calendar,
  Building2,
  Activity,
  AlertCircle,
  Search,
  GraduationCap,
  FileText,
  MapPin,
  School as SchoolIcon,
  Image as ImageIcon,
  Scale,
} from 'lucide-react';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { getUnifiedSchoolLevels } from '../lib/schoolLevels';
import { toBurmeseNumber } from '../lib/phoneUtils';
import { fetchVisitCounts } from '../lib/pageViews';
import ShareButton from '../components/ShareButton';
import { ZONE_FILTER_OPTIONS, isSchoolInZone } from '../constants';
import { formatAnnouncementDate } from '../lib/myanmarDate';
import HomeRightRail from '../components/HomeRightRail';
import { CherryBlossom, CherryCorners, LogoEmblem } from '../components/Cherry';

export default function Home() {
  // v24.15 V4: loadError (from DataContext) — a failed Firestore read must
  // show an honest error, never confident 0 counts / "မရှိသေးပါ".
  const { schools, announcements, associations, schoolLevels, loading, loadError, syncData } = useData();
  // v24.15 P9/V3: the "ဝင်မည်" chat button sent guests to the ADMIN login
  // (/login rejects school accounts). Guests go to /school-login, with a
  // note that an account comes from the Admin. authLoading is kept — a
  // signed-in user must never briefly see the guest link.
  const [user, authLoading] = useAuthState(auth);
  const navigate = useNavigate();
  const [quickSearch, setQuickSearch] = useState('');
  const [selectedZone, setSelectedZone] = useState<string>('all');

  // v24.17: public visitor counts for the Hero (Directory-style) — total
  // + today from the same `page_views` collection the Admin Data tab
  // reads. null = still loading or read failed (rules not published yet,
  // offline) — the Hero shows '—', never a fake 0.
  const [visitCounts, setVisitCounts] = useState<{ total: number | null; today: number | null }>({ total: null, today: null });
  useEffect(() => {
    let cancelled = false;
    fetchVisitCounts().then((c) => {
      if (!cancelled) setVisitCounts(c);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const latestAnnouncements = useMemo(() => {
    return [...announcements]
      .sort((a, b) => getAnnouncementTimestamp(b) - getAnnouncementTimestamp(a))
      .slice(0, 4);
  }, [announcements]);

  // Dashboard Stats Calculations
  const totalSchools = schools.length;

  // Dynamic School Levels Stats matching reference / database
  const filteredSchoolsByZone = useMemo(() => {
    return schools.filter(s => isSchoolInZone(s.zone, selectedZone));
  }, [schools, selectedZone]);

  const zoneCounts = useMemo(() => {
    const counts: Record<string, number> = { all: schools.length };
    ZONE_FILTER_OPTIONS.forEach(opt => {
      if (opt.value !== 'all') {
        counts[opt.value] = schools.filter(s => isSchoolInZone(s.zone, opt.value)).length;
      }
    });
    return counts;
  }, [schools]);

  const levelStats = useMemo(() => {
    return getUnifiedSchoolLevels(schoolLevels, filteredSchoolsByZone).filter(l => l.total > 0);
  }, [filteredSchoolsByZone, schoolLevels]);

  // Quick searched schools preview
  // v24.19 (F14): the preview filter runs on the deferred query; the
  // input, the dropdown visibility and the Enter navigation still use
  // the raw query so typing + Enter never wait on the filter.
  const deferredQuickSearch = useDeferredValue(quickSearch);
  const filteredQuickSchools = useMemo(() => {
    if (!deferredQuickSearch.trim()) return [];
    const q = deferredQuickSearch.trim().toLowerCase();
    return schools
      .filter(s => isSchoolInZone(s.zone, selectedZone))
      .filter(s =>
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.zone && s.zone.toLowerCase().includes(q)) ||
        (s.township && s.township.toLowerCase().includes(q)) ||
        (s.city && s.city.toLowerCase().includes(q)) ||
        (s.address && s.address.toLowerCase().includes(q)) ||
        (s.founderName && s.founderName.toLowerCase().includes(q)) ||
        (s.adminName && s.adminName.toLowerCase().includes(q)) ||
        (s.contactName && s.contactName.toLowerCase().includes(q)) ||
        (s.contact2Name && s.contact2Name.toLowerCase().includes(q)) ||
        (s.schoolPhone && s.schoolPhone.toLowerCase().includes(q)) ||
        (s.schoolPhone2 && s.schoolPhone2.toLowerCase().includes(q)) ||
        (s.founderPhone && s.founderPhone.toLowerCase().includes(q)) ||
        (s.founderPhone2 && s.founderPhone2.toLowerCase().includes(q)) ||
        (Array.isArray(s.founderPhones) && s.founderPhones.some(p => p.toLowerCase().includes(q))) ||
        (s.adminPhone && s.adminPhone.toLowerCase().includes(q)) ||
        (s.adminPhone2 && s.adminPhone2.toLowerCase().includes(q)) ||
        (Array.isArray(s.adminPhones) && s.adminPhones.some(p => p.toLowerCase().includes(q))) ||
        (s.contactPhone && s.contactPhone.toLowerCase().includes(q)) ||
        (s.contactPhone2 && s.contactPhone2.toLowerCase().includes(q)) ||
        (s.contact2Phone && s.contact2Phone.toLowerCase().includes(q)) ||
        (s.contact2Phone2 && s.contact2Phone2.toLowerCase().includes(q)) ||
        (Array.isArray(s.schoolPhones) && s.schoolPhones.some(p => p.toLowerCase().includes(q))) ||
        (Array.isArray(s.contactPhones) && s.contactPhones.some(p => p.toLowerCase().includes(q))) ||
        (Array.isArray(s.contact2Phones) && s.contact2Phones.some(p => p.toLowerCase().includes(q))) ||
        (s.level && s.level.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [schools, deferredQuickSearch, selectedZone]);

  return (
    // Big-screen layout: at xl the page splits into centre (max 680) +
    // 320 right rail, gap 24, centred. Below xl this is exactly the old
    // single column — the centre wrapper carries the space-y-6 the root
    // used to (root space-y would add a margin under the centre),
    // and the rail is hidden (see RightRail).
    <div className="max-w-5xl mx-auto pb-8 xl:max-w-none xl:grid xl:grid-cols-[minmax(0,680px)_320px] xl:gap-6 xl:justify-center">
      <div className="space-y-6 min-w-0">
      {/* 1. HERO & BANNER SECTION — v24.16 (Track A, H-S5): the section is
          NOT overflow-hidden any more (the decorative blobs are clipped by
          their own inner wrapper instead), so the absolute search dropdown
          can overlay the buttons below without being cut off. */}
      <section className="relative bg-gradient-to-br from-sky-950 via-sky-900 to-indigo-950 text-white rounded-2xl p-4 sm:p-5 shadow-lg border border-sky-800">
        <div className="absolute inset-0 overflow-hidden rounded-2xl pointer-events-none" aria-hidden="true">
          <div className="absolute top-0 right-0 w-64 h-64 bg-sky-500/10 rounded-full blur-3xl -mr-10 -mt-10" />
          <div className="absolute bottom-0 left-0 w-52 h-52 bg-indigo-500/10 rounded-full blur-2xl -ml-10 -mb-10" />
          {/* v24.34: cherry blossoms in both hero corners, clipped by
              this same wrapper so they can never widen the page. */}
          <CherryCorners />
        </div>

        <div className="relative z-10 text-center space-y-3 max-w-2xl mx-auto">
          <div className="flex flex-col items-center gap-2">
            {/* v24.34: the association emblem on a white medallion with
                a gold ring, above the hero title. */}
            <span className="bg-white p-1.5 rounded-2xl shadow-lg ring-2 ring-amber-300/80">
              <LogoEmblem className="w-28 sm:w-36 rounded-xl" eager />
            </span>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight leading-snug">
              သတင်းနှင့် ပြန်ကြားရေးဌာန
            </h1>
            {/* v24.15 V11: one-line hero subtitle — what this app is and what
                a visitor can do (login မလိုဘဲ ကြည့်နိုင်သည်). */}
            <p className="text-sky-200 text-sm leading-relaxed">
              ရှမ်းပြည်နယ် (တောင်ပိုင်း) ကိုယ်ပိုင်ကျောင်းများအသင်း၏ သတင်းအချက်အလက် မျှဝေရာ နေရာ — ကျောင်းစာရင်း၊ ကြေညာချက်၊ ပွဲနှင့် အားကစားရလဒ်များကို login ဝင်စရာမလိုဘဲ ကြည့်ရှုနိုင်ပါသည်။
            </p>
            {/* v24.16 (Track A, H-N1): total member-school count in the hero. */}
            <p className="text-sky-100 text-xs sm:text-sm font-semibold">
              အသင်းဝင်ကျောင်း {loading || loadError ? '—' : toBurmeseNumber(totalSchools)} ကျောင်း
            </p>
            {/* v24.17: public visitor count in the hero (Directory-style),
                directly under the school count — total + today from the
                same `page_views` collection the Admin Data tab reads.
                '—' while loading or on read failure, never 0. */}
            <p className="text-sky-100 text-xs sm:text-sm font-semibold">
              လာရောက်ကြည့်ရှုသူ {visitCounts.total === null ? '—' : toBurmeseNumber(visitCounts.total)} ဦး · ဒီနေ့ {visitCounts.today === null ? '—' : toBurmeseNumber(visitCounts.today)} ဦး
            </p>
            {/* v24.16 (Track A, H-S6): the PWA install button is rendered
                here — before, it was imported but never shown anywhere. */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <ShareButton
                title="ရှမ်းပြည်နယ် (တောင်ပိုင်း) ကိုယ်ပိုင်ကျောင်းများအသင်း"
                text="သတင်းနှင့် ပြန်ကြားရေးဌာန — အသင်းဝင်ကျောင်းများ၏ သတင်းအချက်အလက်များ"
                variant="primary"
                label="App ကို မျှဝေရန်"
              />
              <PWAInstallButton />
            </div>
          </div>

          {/* Quick Search on Hero Banner */}
          <div className="max-w-md mx-auto relative">
            {/* v24.16 (Track A, H-S4): a real <form> — Enter now goes to
                /contacts?search=... instead of doing nothing. */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                navigate(`/contacts?search=${encodeURIComponent(quickSearch.trim())}${selectedZone !== 'all' ? `&zone=${encodeURIComponent(selectedZone)}` : ''}`);
              }}
            >
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder="ကျောင်းအမည်၊ တာဝန်ခံ၊ မြို့နယ်၊ ဇုန် သို့မဟုတ် အဆင့်ဖြင့် ရှာဖွေပါ..."
                  aria-label="ရှာဖွေရန်"
                  className="w-full pl-10 pr-3 py-2 bg-white text-slate-900 rounded-xl text-xs sm:text-sm shadow-md focus:outline-hidden focus:ring-2 focus:ring-amber-400"
                />
                {quickSearch && (
                  <button
                    type="button"
                    onClick={() => setQuickSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>
            </form>
            {/* Live Search Instant Results Dropdown — v24.16 (Track A,
                H-S5): absolute + z-20 over the hero, so typing no longer
                pushes the buttons and announcements below it down. */}
            {quickSearch.trim() && (
              <div className="absolute left-0 right-0 top-full z-20 mt-1 bg-white rounded-xl p-2 shadow-2xl border border-slate-200 text-left text-slate-900 animate-in fade-in zoom-in-95 max-h-64 overflow-y-auto">
                <div className="text-xs font-bold text-slate-500 px-2 pb-1.5 border-b border-slate-100 flex items-center justify-between">
                  <span>ရှာဖွေတွေ့ရှိ ({filteredQuickSchools.length})</span>
                  <Link to={`/contacts?search=${encodeURIComponent(quickSearch)}${selectedZone !== 'all' ? `&zone=${encodeURIComponent(selectedZone)}` : ''}`} className="text-sky-700 hover:underline">
                    အားလုံးကြည့်မည် &rarr;
                  </Link>
                </div>
                {filteredQuickSchools.length === 0 ? (
                  <p className="text-sm text-slate-400 p-2 text-center">မတွေ့ပါ</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {filteredQuickSchools.map(s => (
                      <Link
                        key={s.id}
                        to={`/schools/${s.id}`}
                        className="p-1.5 hover:bg-slate-50 rounded-lg flex items-center justify-between gap-2 transition"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-xs sm:text-sm text-sky-950 truncate">{s.name}</p>
                          {(s.contactName || s.contact2Name || s.schoolPhone || s.schoolPhone2) && (
                            <p className="text-xs text-slate-500 truncate">
                              {[
                                s.contactName ? `တာဝန်ခံ (၁): ${s.contactName}` : '',
                                s.contact2Name ? `တာဝန်ခံ (၂): ${s.contact2Name}` : '',
                                (s.schoolPhone || s.schoolPhone2) ? `ဖုန်း: ${s.schoolPhone || s.schoolPhone2}` : '',
                              ].filter(Boolean).join(' | ')}
                            </p>
                          )}
                        </div>
                        <span className="text-xs font-semibold px-1.5 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200 shrink-0">
                          အသေးစိတ်
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Quick Action Navigation Buttons — v24.16 (Track A, H-S1):
              py-3 (min 44px tap targets). v24.27: the nationwide school
              list button sits here; the Sports / Medals shortcuts were
              removed from the hero (both pages stay in the menu). */}
          <div className="pt-1 flex flex-wrap items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold">
            <Link
              to="/dashboard"
              className="px-3 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg transition flex items-center gap-1 shadow-md font-bold"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>စာရင်းအင်း</span>
            </Link>
            <Link
              to="/contacts"
              className="px-3 py-3 bg-sky-500 hover:bg-sky-400 text-sky-950 rounded-lg transition flex items-center gap-1 shadow-xs font-bold"
            >
              <Users className="w-3.5 h-3.5" />
              <span>ကျောင်းစာရင်း</span>
            </Link>
            <Link
              to="/nationwide-schools"
              className="px-3 py-3 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg transition flex items-center gap-1 border border-emerald-300/60 shadow-md font-bold"
            >
              <SchoolIcon className="w-3.5 h-3.5" />
              <span>နိုင်ငံတစ်ဝန်း ကျောင်းစာရင်း</span>
            </Link>
            <Link
              to="/education-laws"
              className="px-3 py-3 bg-rose-900 hover:bg-rose-800 text-white rounded-lg transition flex items-center gap-1 border border-amber-300/70 shadow-md font-bold"
            >
              <Scale className="w-3.5 h-3.5 text-amber-300" />
              <span>ဥပဒေ ပြဋ္ဌာန်းချက်များ</span>
            </Link>
            <Link
              to="/announcements"
              className="px-3 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg transition flex items-center gap-1 backdrop-blur-xs border border-white/20"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>ကြေညာချက်များ</span>
            </Link>
            <Link
              to="/associations"
              className="px-3 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg transition flex items-center gap-1 backdrop-blur-xs border border-white/20"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>အသင်းများ</span>
            </Link>
            <Link
              to="/documents"
              className="px-3 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg transition flex items-center gap-1 backdrop-blur-xs border border-white/20"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>စာရွက်စာတမ်း</span>
            </Link>
            <Link
              to="/gallery"
              className="px-3 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg transition flex items-center gap-1 backdrop-blur-xs border border-white/20"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>ဓာတ်ပုံများ</span>
            </Link>
          </div>
        </div>
      </section>

      {/* v24.15 V4: honest error state — a failed read must not look like
          "no schools / no announcements". */}
      {loadError && !loading && (
        <section className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-center space-y-2">
          <p className="font-bold text-rose-800 text-sm flex items-center justify-center gap-1.5">
            <AlertCircle className="w-4 h-4" /> ဒေတာ ဖတ်မရပါ — ပြန်စမ်းကြည့်ပါ
          </p>
          <p className="text-xs text-rose-700">အင်တာနက် (သို့) ဆာဗာနှင့် ချိတ်ဆက်၍ မရပါ။ အောက်ပါ အရေအတွက်များနှင့် စာရင်းများသည် မပြည့်စုံနိုင်ပါ။</p>
          <button
            type="button"
            onClick={() => syncData(true)}
            className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold rounded-lg transition cursor-pointer"
          >
            ပြန်စမ်းကြည့်မည်
          </button>
        </section>
      )}

      {/* 2. TOP LATEST 2 ANNOUNCEMENTS */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <CherryBlossom className="w-5 h-5" />
            <h2 className="text-sm font-bold text-sky-950">
              နောက်ဆုံးရ ကြေညာချက်များ
            </h2>
          </div>
          <Link
            to="/announcements"
            className="text-xs text-sky-800 font-bold hover:underline flex items-center gap-0.5"
          >
            <span>အားလုံး</span> &rarr;
          </Link>
        </div>

        {/* v24.16 follow-up (A H-N2): only 2 of the latest 4 are shown —
            say so, with the real total, instead of silently truncating. */}
        {announcements.length > 2 && (
          <p className="text-xs text-slate-400 font-semibold">
            {toBurmeseNumber(announcements.length)} ခုအနက် {toBurmeseNumber(Math.min(2, latestAnnouncements.length))} ခုပြထားသည်
          </p>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="h-16 bg-white rounded-lg border border-slate-100 animate-pulse" />
            <div className="h-16 bg-white rounded-lg border border-slate-100 animate-pulse" />
          </div>
        ) : loadError ? (
          <div className="p-4 bg-rose-50 rounded-lg border border-rose-200 text-center space-y-2">
            <p className="text-rose-700 text-xs font-bold">ဒေတာ ဖတ်မရပါ — ပြန်စမ်းကြည့်ပါ</p>
            <button
              type="button"
              onClick={() => syncData(true)}
              className="px-3 py-1.5 bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold rounded-lg transition cursor-pointer"
            >
              ပြန်စမ်းကြည့်မည်
            </button>
          </div>
        ) : latestAnnouncements.length === 0 ? (
          <div className="p-3 bg-white rounded-lg border border-slate-100 text-center text-slate-400 text-xs">
            <CherryBlossom className="w-7 h-7 mx-auto mb-1 opacity-70" />
            ကြေညာချက် မရှိသေးပါ
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {latestAnnouncements.slice(0, 2).map((a) => {
              const badge = getCategoryBadge(a.category);
              return (
                <Link
                  key={a.id}
                  to={`/announcements/${a.id}`}
                  className="bg-white p-2.5 rounded-lg border border-slate-100 shadow-none hover:border-sky-200 transition group flex flex-col justify-between space-y-1"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className={`text-xs px-1 py-0.5 rounded-full font-semibold border ${badge.className}`}>
                      {badge.label}
                    </span>
                    <span className="text-xs text-slate-500 font-medium flex items-center gap-0.5 shrink-0">
                      <Calendar className="w-2.5 h-2.5 text-sky-600" />
                      {formatAnnouncementDate(a.eventDate || a.publishedAt)}
                    </span>
                  </div>

                  <h3 className="font-bold text-sm text-sky-950 group-hover:text-sky-700 transition leading-tight line-clamp-2" title={a.title}>
                    {a.title}
                  </h3>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. SCHOOL EDUCATION LEVELS BREAKDOWN (Matching Reference & Database) */}
      <section className="bg-white p-3 rounded-xl border border-slate-100 shadow-none space-y-3">
        <div className="flex items-center justify-between border-b border-slate-50 pb-1">
          <h3 className="font-bold text-sm text-sky-950 flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 text-sky-600" />
            <span>ကျောင်းအဆင့် ခွဲခြမ်းမှု (ဇုန်အလိုက်)</span>
          </h3>
          <Link to="/contacts" className="text-xs font-bold text-sky-700 hover:underline">
            List အားလုံးကြည့်ရန် &rarr;
          </Link>
        </div>

        {/* Zone Tabs (with live counts) */}
        <div className="flex overflow-x-auto gap-1 pb-1">
          {ZONE_FILTER_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => setSelectedZone(opt.value)}
              className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                selectedZone === opt.value
                  ? 'bg-sky-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span>{opt.label}</span>
              <span className={`text-xs px-1.5 py-0.2 rounded-full font-bold ${
                selectedZone === opt.value
                  ? 'bg-sky-700 text-sky-100'
                  : 'bg-white text-slate-500 border border-slate-200'
              }`}>
                {/* v24.15 V5: "—" while loading / on load error, never a
                    confident 0. */}
                {loading || loadError ? '—' : (zoneCounts[opt.value] ?? 0)}
              </span>
            </button>
          ))}
        </div>

        {/* Selected Zone Summary */}
        {selectedZone !== 'all' && (
          <div className="bg-sky-50 border border-sky-200 rounded-lg p-2 flex items-center justify-between flex-wrap gap-2 text-sm">
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3 h-3 text-sky-600" />
              <span className="font-bold text-sky-900">{selectedZone}</span>
              <span className="text-slate-400">|</span>
              <span className="text-slate-700">စုစုပေါင်း <strong className="text-sky-900">{loading || loadError ? '—' : filteredSchoolsByZone.length}</strong> ကျောင်း</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-emerald-700 font-bold">
                ✓ Active: {loading || loadError ? '—' : filteredSchoolsByZone.filter(s => (s.status || 'active') === 'active').length}
              </span>
              <span className="text-slate-400">|</span>
              <Link
                to={`/contacts?zone=${encodeURIComponent(selectedZone)}`}
                className="text-sky-700 font-bold hover:underline"
              >
                စာရင်းကြည့်ရန် &rarr;
              </Link>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {loading ? (
            <>
              <div className="h-14 bg-slate-100 rounded-lg animate-pulse" />
              <div className="h-14 bg-slate-100 rounded-lg animate-pulse" />
              <div className="h-14 bg-slate-100 rounded-lg animate-pulse" />
              <div className="h-14 bg-slate-100 rounded-lg animate-pulse" />
            </>
          ) : loadError ? (
            <p className="col-span-full text-xs text-rose-700 font-semibold text-center py-2">ဒေတာ ဖတ်မရပါ — ပြန်စမ်းကြည့်ပါ</p>
          ) : levelStats.length === 0 ? (
            <p className="col-span-full text-xs text-slate-400 text-center py-2">ကျောင်းအဆင့် စာရင်း မရှိသေးပါ</p>
          ) : levelStats.map((item) => (
            <Link
              key={item.id}
              to={`/contacts?level=${encodeURIComponent(item.id)}&zone=${encodeURIComponent(selectedZone)}`}
              className={`p-2.5 rounded-lg ${item.color.bg} border ${item.color.border} space-y-1 hover:brightness-95 transition group block`}
            >
              <div className="flex items-center justify-between text-sm font-bold">
                <span className={`${item.color.text} truncate group-hover:underline`} title={item.name}>
                  {item.name}
                </span>
                <span className={`${item.color.accent} font-extrabold shrink-0 ml-1`}>
                  {item.total}
                </span>
              </div>
              <div className={`w-full ${item.color.barBg} rounded-full h-1 overflow-hidden`}>
                <div
                  className={`${item.color.bar} h-1 rounded-full transition-all`}
                  style={{ width: `${item.pct}%` }}
                />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. TOWNSHIP ASSOCIATIONS & QUICK SHORTCUTS BANNER */}
      <section className="grid grid-cols-2 gap-2">
        <div className="bg-gradient-to-br from-slate-900 to-sky-950 text-white p-3 rounded-xl space-y-1 shadow-sm">
          <div className="flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5 text-sky-400" />
            <h3 className="font-bold text-sm">မြို့နယ်အသင်းများ</h3>
          </div>
          <div className="pt-0.5">
            {/* v24.15 V10: ~40px tap target (py-2.5). */}
            <Link
              to="/associations"
              className="inline-flex items-center gap-1 px-2 py-2.5 bg-sky-500 hover:bg-sky-400 text-sky-950 font-bold text-sm rounded-md transition"
            >
              <span>ကြည့်မည်</span>
              <ArrowRight className="w-2.5 h-2.5" />
            </Link>
          </div>
        </div>

        <div className="bg-gradient-to-br from-emerald-950 to-slate-900 text-white p-3 rounded-xl space-y-1 shadow-sm">
          <div className="flex items-center gap-1">
            <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
            <h3 className="font-bold text-sm">ဆွေးနွေးခန်း</h3>
          </div>
          <div className="pt-0.5">
            {/* v24.15 P9/V3: wait for authLoading before rendering the link
                target; guests go to /school-login (never /login — the admin
                login rejects school accounts). */}
            {authLoading ? (
              <span className="inline-flex items-center gap-1 px-2 py-2.5 bg-emerald-500/50 text-emerald-950 font-bold text-sm rounded-md">
                <span>ဖွင့်နေပါသည်…</span>
              </span>
            ) : (
              <Link
                to={user ? '/chat' : '/school-login'}
                className="inline-flex items-center gap-1 px-2 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold text-sm rounded-md transition"
              >
                <span>ဝင်မည်</span>
                <ArrowRight className="w-2.5 h-2.5" />
              </Link>
            )}
          </div>
          {!authLoading && !user && (
            <p className="text-xs text-emerald-100 leading-snug pt-0.5">
              အကောင့်ကို အသင်း Admin က ဖွင့်ပေးသည် —{' '}
              <Link to="/help" className="font-bold underline hover:text-white">
                အသုံးပြုနည်း
              </Link>{' '}
              တွင် ကြည့်ပါ။
            </p>
          )}
        </div>
      </section>
      </div>
      <HomeRightRail announcements={announcements} loading={loading} loadError={loadError} />
    </div>
  );
}

