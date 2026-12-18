import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useInAppBack } from '../hooks/useInAppBack';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '../lib/firebase';
import { Toaster } from 'sonner';
import { toast } from 'sonner';
import {
  BookOpen,
  Users,
  MessageSquare,
  ShieldCheck,
  Building2,
  Menu,
  X,
  Home,
  History,
  BarChart3,
  ArrowLeft,
  Trophy,
  FolderOpen,
  Ticket,
  Images,
  HelpCircle,
  Scale,
  School as SchoolIcon,
  CalendarClock,
  LogOut,
} from 'lucide-react';
import NewsTickerBar from './NewsTickerBar';
import GlobalSearch from './GlobalSearch';
import { CURRENT_VERSION } from '../constants';
import { getAdminSession, clearAdminSession } from '../lib/adminAuth';
import { OfflineIndicator } from './OfflineIndicator';
import { PageErrorBoundary } from './PageErrorBoundary';
import { OfflineSyncStatusBadge } from './OfflineSyncStatusBadge';
import { ConfirmModalHost } from './ConfirmModal';
import { openForceUpdate } from '../lib/forceUpdate';
import { CherryBlossom, CherryDivider, LogoEmblem } from './Cherry';

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // v24.13: when a school is signed in, the menu offers the Portal instead
  // of the login page (there was no menu path to the portal at all).
  const [schoolUser] = useAuthState(auth);
  // v24.13: admins also have a Firebase user — without this check they
  // would see "School Portal" and land on its "no school info" screen.
  // getAdminSession() is the synchronous in-memory admin cache; re-render
  // when it changes (adminAuth dispatches this event on auth change).
  const [, setAdminAuthTick] = useState(0);
  const isAdminUser = getAdminSession().isLoggedIn;
  // v24.16 (F25): useAuthState knows the Firebase user before the
  // admins-doc read finishes, so on a fresh load an admin briefly looked
  // like a school user ("ကျောင်း Portal"). Until the admin session is
  // resolved, show "စစ်ဆေးနေသည်…" instead of guessing. The session is
  // resolved when the cache holds a login, an email, or a uid — the
  // 'sssps_admin_auth_changed' event fires once the doc read completes
  // (the mount check covers the event having fired before Layout mounted).
  const [adminSessionResolved, setAdminSessionResolved] = useState(false);
  useEffect(() => {
    const s = getAdminSession();
    if (s.isLoggedIn || s.email || s.uid) setAdminSessionResolved(true);
    const h = () => { setAdminSessionResolved(true); setAdminAuthTick((t) => t + 1); };
    window.addEventListener('sssps_admin_auth_changed', h);
    return () => window.removeEventListener('sssps_admin_auth_changed', h);
  }, []);
  // v24.16 (F25): the school menu item while the admin session is still
  // resolving — neither "ကျောင်း Portal" nor "ကျောင်းအကောင့်ဝင်ရန်" yet.
  const schoolMenuPending = !!schoolUser && !isAdminUser && !adminSessionResolved;

  // v24.9: when the mobile menu is open, stop the page behind it scrolling.
  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [sidebarOpen]);
  const location = useLocation();
  const navigate = useNavigate();
  // v24.22: the admin route shows only its own sidebar (AdminNavigation) —
  // the site sidebar is suppressed here and the content offset below is
  // removed with it. Exactly one route matches: '/admin' (there are no
  // '/admin/*' sub-routes; the '/admin/' prefix keeps the rule true if
  // one is ever added, without matching any public route).
  const isAdminRoute = location.pathname === '/admin' || location.pathname.startsWith('/admin/');
  // v24.22: a drawer left open on a public page must not survive onto
  // the admin route, where there is no drawer to close it from (the
  // hamburger is hidden there too) — and the body-scroll lock above
  // must not stay engaged with no drawer open.
  useEffect(() => {
    if (isAdminRoute) setSidebarOpen(false);
  }, [isAdminRoute]);
  // Big-screen layout: at lg+ the rail is docked and the hamburger is
  // hidden, so a drawer left open while resizing up from tablet would
  // keep the body-scroll lock engaged with no button to close it.
  // Clear the drawer state whenever the viewport reaches lg.
  useEffect(() => {
    const mql = window.matchMedia('(min-width: 1024px)');
    const onChange = () => { if (mql.matches) setSidebarOpen(false); };
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  // v24.15 (P15): back goes -1 only when in-app navigation happened since
  // load, else '/' — window.history.length counts the whole tab session.
  const goBack = useInAppBack();

  // v24.16 (F24): the sidebar had no logout anywhere and showed nothing
  // about who is signed in. Same sign-out path as Admin.tsx (P33): await
  // clearAdminSession, report failure honestly and stay on the page.
  const adminSession = getAdminSession();
  const signedInEmail = adminSession.email || schoolUser?.email || '';
  const signedInRoleLabel = isAdminUser
    ? (adminSession.role === 'admin' ? 'Admin' : 'Moderator')
    : 'ကျောင်း';
  const handleSidebarLogout = async () => {
    const ok = await clearAdminSession();
    if (!ok) { toast.error('အကောင့်မှ ထွက်ရာတွင် အမှားဖြစ်ပွားပါသည် — ပြန်လည်ကြိုးစားပါ'); return; }
    toast.info('အကောင့်မှ ထွက်ပြီးပါပြီ');
    closeSidebar();
    navigate(isAdminUser ? '/login' : '/school-login');
  };

  // v24.28: the side menu had grown too long — items are grouped under
  // small section headers and two pairs are merged into one entry each
  // (ပွဲနှင့် ပြက္ခဒိန်, အားကစားနှင့် ဆုတံဆိပ်). The /calendar and
  // /medals routes stay fully working and are linked from the merged
  // pages' headers; alsoActiveFor keeps the merged entry highlighted
  // while on those routes.
  type NavLinkItem = {
    to: string;
    label: string;
    icon: typeof Home;
    exact?: boolean;
    alsoActiveFor?: string[];
  };
  const navSections: { header?: string; links: NavLinkItem[] }[] = [
    {
      links: [
        { to: '/', label: 'ပင်မစာမျက်နှာ', icon: Home, exact: true },
      ],
    },
    {
      header: 'ကျောင်းများ',
      links: [
        { to: '/contacts', label: 'ရှမ်း (တောင်) ကျောင်းစာရင်း', icon: Users },
        { to: '/nationwide-schools', label: 'နိုင်ငံတစ်ဝန်း ကျောင်းစာရင်း', icon: SchoolIcon, alsoActiveFor: ['/private-colleges'] }, // v24.42: colleges are a tab here now
        { to: '/associations', label: 'အသင်းများ', icon: Building2 },
      ],
    },
    {
      header: 'သတင်းနှင့် ပွဲများ',
      links: [
        { to: '/announcements', label: 'ကြေညာချက်များ', icon: BookOpen },
        { to: '/events', label: 'ပွဲနှင့် ပြက္ခဒိန်', icon: Ticket, alsoActiveFor: ['/calendar'] },
        { to: '/exam-timetable', label: 'တက္ကသိုလ်ဝင် စာမေးပွဲ', icon: CalendarClock },
        { to: '/sports', label: 'အားကစားနှင့် ဆုတံဆိပ်', icon: Trophy, alsoActiveFor: ['/medals'] },
      ],
    },
    {
      header: 'မှတ်တမ်းများ',
      links: [
        { to: '/dashboard', label: 'ဒက်ရှ်ဘုတ် (စာရင်းအင်း)', icon: BarChart3 },
        { to: '/documents', label: 'စာရွက်စာတမ်းများ', icon: FolderOpen },
        { to: '/education-laws', label: 'ပညာရေးဥပဒေများ', icon: Scale },
        { to: '/gallery', label: 'ဓာတ်ပုံများ', icon: Images },
      ],
    },
    {
      links: [
        { to: '/chat', label: 'Chat ဆွေးနွေးခန်း', icon: MessageSquare },
        // v24.7: School Login / Portal was only linked from inside the Help
        // page, so schools had to know the URL. It now has a menu item.
        // v24.13: signed-in schools see "School Portal" instead of "School Login".
        // Admins are excluded (they have a Firebase user too, but no school).
        { to: schoolMenuPending ? '/school-login' : (schoolUser && !isAdminUser ? '/school-portal' : '/school-login'), label: schoolMenuPending ? 'စစ်ဆေးနေသည်…' : (schoolUser && !isAdminUser ? 'ကျောင်း Portal' : 'ကျောင်းအကောင့်ဝင်ရန်'), icon: SchoolIcon },
        { to: '/help', label: 'အသုံးပြုနည်း', icon: HelpCircle },
      ],
    },
  ];

  const utilityLinks = [
    { to: '/admin', label: 'အက်ဒမင် ဧရိယာ', icon: ShieldCheck, badge: 'Admin' },
    { to: '/versions', label: 'ဗားရှင်းမှတ်တမ်း', icon: History },
  ];

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col w-full max-w-full overflow-x-clip font-sans">
      {/* 
        1. FIXED TOP HEADER
      */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs z-40 w-full flex items-center print:hidden">
        <div className="w-full px-2 sm:px-6 flex items-center justify-between gap-1.5 sm:gap-3">
          {/* Left: Back Button (if not on Home) + Hamburger Button + Brand Title */}
          <div className="flex items-center gap-1 sm:gap-2.5 min-w-0">
            {location.pathname !== '/' && (
              <button
                type="button"
                onClick={goBack}
                aria-label="နောက်သို့"
                className="flex items-center gap-1.5 px-2 py-2.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-950 font-bold text-xs transition cursor-pointer shadow-2xs shrink-0"
                title="နောက်သို့"
              >
                <ArrowLeft className="w-4 h-4 text-sky-800 shrink-0" />
                <span className="hidden sm:inline">နောက်သို့</span>
              </button>
            )}

            {/* v24.22: hidden on the admin route — the site drawer is
                suppressed there, so the button would open nothing. The
                admin page's own tab/logout controls live in its header
                (phones) and sidebar (desktop).
                Big-screen layout: also hidden at lg+ — the rail is docked
                there, so the button toggled nothing visible. Phone and
                tablet (<lg) keep the button exactly as before. */}
            {!isAdminRoute && (
              <button
                type="button"
                onClick={() => setSidebarOpen(prev => !prev)}
                aria-label="Toggle Sidebar Navigation"
                className="p-2 rounded-xl text-slate-700 hover:bg-slate-100 hover:text-sky-900 transition focus:outline-hidden focus:ring-2 focus:ring-sky-500 cursor-pointer shrink-0 lg:hidden"
              >
                {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            )}

            <Link
              to="/"
              onClick={closeSidebar}
              className="flex items-center gap-2 min-w-0 hover:opacity-90 transition"
            >
              {/* v24.23 (K2): logo tile hidden on phones — at 360px with the back
                button the brand title was squeezed to 19px of its 120px.
                The title text itself is the brand on phones. */}
              {/* v24.34: the association's own emblem replaces the generic
                  newspaper tile (still hidden on phones, K2 above). */}
              <span className="hidden sm:block bg-white p-0.5 rounded-xl ring-1 ring-pink-200 shadow-xs shrink-0">
                <LogoEmblem className="w-12 rounded-[10px]" eager />
              </span>
              <div className="min-w-0">
                <span className="block font-bold text-[11px] sm:text-base text-sky-950 truncate leading-normal">
                  သတင်းနှင့် ပြန်ကြားရေးဌာန
                </span>
                <span className="block text-xs sm:text-sm text-slate-500 truncate leading-normal">
                  ရှမ်းပြည်နယ် (တောင်ပိုင်း) ကိုယ်ပိုင်ကျောင်းများအသင်း
                </span>
              </div>
            </Link>
          </div>

          {/* Right: sync state + search only. v24.38: the big Admin
              button that sat at the top of every page is gone (user
              order). Nothing about access changed — the sidebar menu
              still carries the အက်ဒမင် ဧရိယာ entry (utilityLinks
              above, same for everyone as before) and /admin still
              asks for its own sign-in; it is simply no longer
              advertised in the header. */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* v24.17: honest sync state in the header (compact: icon-only on phones) */}
            <OfflineSyncStatusBadge compact />
            <GlobalSearch />
          </div>
        </div>
        {/* v24.34: logo colours — blossom pink, gold, purple — as one
            hairline under the header on every page. */}
        <div aria-hidden="true" className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-pink-400 via-amber-400 to-fuchsia-700" />
      </header>

      {/* 
        2. SIDEBAR NAVIGATION
      */}
      {/* Mobile Backdrop Overlay */}
      {sidebarOpen && !isAdminRoute && (
        <div
          onClick={closeSidebar}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-2xs z-40 lg:hidden transition-opacity print:hidden"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container — v24.22: suppressed on the admin route. */}
      {!isAdminRoute && (
      <aside
        className={`fixed top-16 bottom-0 left-0 w-64 bg-white border-r border-slate-200 z-50 flex flex-col justify-between overflow-y-auto transition-transform duration-300 ease-in-out shadow-lg lg:shadow-none print:hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 space-y-4">
          {/* v24.34: logo medallion at the top of the drawer / docked
              sidebar, with the logo's own gold-and-blossom divider. */}
          <div className="relative overflow-hidden rounded-2xl border border-pink-100 bg-gradient-to-br from-pink-50 via-white to-amber-50 px-3 pt-3 pb-2.5 text-center">
            <CherryBlossom className="absolute -top-1.5 -left-1.5 w-8 h-8 opacity-80" />
            <CherryBlossom className="absolute -top-1.5 -right-1.5 w-8 h-8 opacity-80" />
            <span className="relative inline-block bg-white p-1 rounded-2xl ring-1 ring-pink-100 shadow-xs">
              <LogoEmblem className="w-24 rounded-xl" />
            </span>
            <CherryDivider className="mt-2 px-2" />
          </div>
          {/* Main Navigation Section — v24.28 grouped under small
              section headers; the same list renders in the docked
              sidebar (lg+) and the phone drawer. */}
          <div className="space-y-1">
            {navSections.map((section, sectionIdx) => (
              <div key={section.header ?? `section-${sectionIdx}`} className="space-y-1">
                {section.header && (
                  <p className="px-3 pt-3 pb-1 text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <CherryBlossom className="w-3.5 h-3.5" />
                    {section.header}
                  </p>
                )}
                {section.links.map(link => {
                  const Icon = link.icon;
                  const isActive = link.exact
                    ? location.pathname === link.to
                    : location.pathname.startsWith(link.to) ||
                      (link.alsoActiveFor?.some(p => location.pathname.startsWith(p)) ?? false);

                  return (
                    <Link
                      key={link.to}
                      to={link.to}
                      onClick={closeSidebar}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition group ${
                        isActive
                          ? 'bg-sky-50 text-sky-900 font-bold border-l-4 border-sky-600'
                          : 'text-slate-700 hover:bg-sky-50 hover:text-sky-950'
                      }`}
                    >
                      <div className="flex items-center gap-3 truncate">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-sky-700' : 'text-sky-600 group-hover:text-sky-900'
                          }`}
                        />
                        <span className="truncate">{link.label}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Tools & Management Section */}
          <div className="space-y-1 pt-4 border-t border-slate-100">
            <p className="px-3 text-sm font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <CherryBlossom className="w-3.5 h-3.5" />
              စီမံခန့်ခွဲမှုနှင့် မှတ်တမ်း
            </p>

            {utilityLinks.map(link => {
              const Icon = link.icon;
              const isActive = location.pathname.startsWith(link.to);

              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={closeSidebar}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition group ${
                    isActive
                      ? 'bg-sky-50 text-sky-900 font-bold border-l-4 border-sky-600'
                      : 'text-slate-700 hover:bg-sky-50 hover:text-sky-950'
                  }`}
                >
                  <div className="flex items-center gap-3 truncate">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-sky-700' : 'text-sky-600 group-hover:text-sky-900'
                      }`}
                    />
                    <span className="truncate">{link.label}</span>
                  </div>
                  {link.badge && (
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-sky-800 text-sky-100'
                          : 'bg-slate-100 text-slate-600 group-hover:bg-sky-100 group-hover:text-sky-800'
                      }`}
                    >
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Sidebar Footer Card */}
        
        <div className="p-4 border-t border-slate-100 bg-slate-50/70 space-y-3">
          {/* v24.16 (F24): who is signed in + logout — the sidebar never
              showed either (logout only existed inside Admin / SchoolPortal). */}
          {(schoolUser || isAdminUser) && (
            <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2 shadow-2xs">
              <p className="text-sm text-slate-700 leading-relaxed break-words">
                <span className="font-bold text-sky-950">ဝင်ထားသူ: </span>
                {signedInEmail} ({signedInRoleLabel})
              </p>
              <button
                type="button"
                onClick={handleSidebarLogout}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white py-2.5 rounded-xl text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>အကောင့်မှ ထွက်မည်</span>
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={async () => {
              await openForceUpdate();
              closeSidebar();
            }}
            className="w-full bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-2xs cursor-pointer"
          >
            <History className="w-4 h-4 text-sky-600" />
            <span>Update စစ်ဆေးရန်</span>
          </button>

          <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1 shadow-2xs">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-sky-950">စနစ်ဗားရှင်း</span>
              <span className="text-xs font-mono font-bold px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                {CURRENT_VERSION}
              </span>
            </div>
            <p className="text-sm text-slate-500 leading-normal">
              ရှမ်းပြည်နယ် (တောင်ပိုင်း) ကိုယ်ပိုင်ကျောင်းများအသင်း
            </p>
          </div>
        </div>
      </aside>
      )}

      {/* 
        3. MAIN CONTENT AREA
      */}
      {/* v24.11: overflow-x-clip (not hidden) on these wrappers — 'hidden' makes
          each wrapper a scroll container, which traps position:sticky, so the
          Admin Console bar could never stick to the page scroll and the
          admin content scrolled underneath it instead. 'clip' still stops
          horizontal overflow but is not a scroll container, so sticky works. */}
      {/* v24.22: no lg:pl-64 on the admin route — the site sidebar is
          gone there, so the offset would leave a 256px empty strip. */}
      <div className={`${isAdminRoute ? 'pt-16' : 'pt-16 lg:pl-64'} print:pt-0 print:pl-0 flex flex-col flex-1 w-full max-w-full overflow-x-clip min-h-screen`}>
        {/* Real-time Admin News Ticker (စာတန်းပြေး ကြေညာချက်) — v24.10: hidden on
            /admin so the admin screens keep that vertical space for their own
            content; the ticker is public news, not admin tooling. */}
        {!location.pathname.startsWith('/admin') && <NewsTickerBar />}

        {/* v24.22 docking: on the admin route the column is full-width
            with no horizontal padding — Admin.tsx supplies its own
            padding and its lg:pl-72 offset, so admin content starts
            exactly past the docked 288px sidebar. Public routes keep
            the centered max-w-5xl column on phones (<768, unchanged).
            Big-screen layout, all breakpoint-gated: tablet
            (768-1023) centre capped 880. v24.38 (user, Windows: the
            app sat as a narrow column with big empty space either
            side — lg capped 800, xl capped 1144 and Home's centre
            capped 680 left ~260px of nothing each side at 1920): from
            lg the column FILLS the width past the docked 256 sidebar,
            capped only at 1760 so an ultrawide monitor does not get
            absurd line lengths. At 1280/1440/1920 the content reaches
            both edges (minus its padding); pages that opt in split it
            into a fluid centre + 320/360 right rail (see RightRail),
            grid pages gain columns at xl/2xl, and reading pages keep
            a readable cap of their own. Phones (<768) untouched. */}
        <main className={isAdminRoute ? 'w-full py-6 sm:py-10 flex-1 overflow-x-clip' : 'w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 flex-1 overflow-x-clip md:max-w-[880px] lg:max-w-none xl:max-w-[1760px] xl:px-8'}>
          {/* v24.37: a page whose chunk is not on the phone yet must say
              so with a way back, never blank the whole app. */}
          <PageErrorBoundary>
            <Outlet />
          </PageErrorBoundary>
        </main>

        {/* Global Footer */}
        <footer className="bg-slate-100 border-t border-slate-200 py-6 px-4 text-center text-slate-500 text-xs sm:text-sm mt-auto w-full overflow-x-hidden print:hidden">
          <CherryDivider className="max-w-5xl mx-auto mb-4 lg:max-w-none xl:max-w-[1696px]" />
          <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-slate-600 lg:max-w-none xl:max-w-[1696px]">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="bg-white p-0.5 rounded-lg ring-1 ring-pink-200 shrink-0">
                <LogoEmblem className="w-11 rounded-md" />
              </span>
              <p className="font-medium text-slate-700 text-left">
                ရှမ်းပြည်နယ် (တောင်ပိုင်း) ကိုယ်ပိုင်ကျောင်းများအသင်း — သတင်းနှင့် ပြန်ကြားရေးဌာန
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <Link
                to="/versions"
                className="text-slate-600 hover:text-sky-900 font-medium hover:underline"
              >
                ဗားရှင်းမှတ်တမ်း ({CURRENT_VERSION})
              </Link>
              <span>•</span>
              <p>© 2026 All rights reserved</p>
            </div>
          </div>
        </footer>
      </div>

      {/* Offline Connectivity State Indicator */}
      <div className="print:hidden">
        <OfflineIndicator />
      </div>

      {/* In-app confirmation dialog (replaces native confirm()) */}
      <ConfirmModalHost />

      {/* v24.15 (P28): toasts must never print — a toast shown when Print is
          tapped would otherwise appear on the printed receipt. */}
      <div className="print:hidden">
        <Toaster
          position="top-right"
          richColors
          closeButton
          duration={2200}
          visibleToasts={2}
          toastOptions={{
            className: 'text-sm font-medium py-2 px-3 shadow-md rounded-xl max-w-xs',
            style: {
              maxWidth: '300px',
              fontSize: '14px',
            },
          }}
        />
      </div>
    </div>
  );
}
