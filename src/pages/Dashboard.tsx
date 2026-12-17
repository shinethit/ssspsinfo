import { useState, useMemo, useEffect, useRef, useDeferredValue, memo } from 'react';
import InfoTip from '../components/ui/InfoTip';
import { Link } from 'react-router-dom';
import { useInAppBack } from '../hooks/useInAppBack';
import { isCurrentYearPaid, toMyanmarDigits } from '../lib/academicYear';
import { formatAnnouncementDate } from '../lib/myanmarDate';
import { School, STUDENT_RANGE_TIERS, getStudentRangeTier } from '../types';
import { useData, getAnnouncementTimestamp } from '../context/DataContext';
import { db } from '../lib/firebase';
import { cloudinaryThumbUrl } from '../lib/cloudinary';
import { collection, getDocs } from 'firebase/firestore';
import { getAdminSession } from '../lib/adminAuth';
import { Athlete, SportsEvent, TransactionRecord, EventItem } from '../types';
import { getCategoryBadge } from './Announcements';
import { getUnifiedSchoolLevels, isSchoolInLevel } from '../lib/schoolLevels';
import { ZONE_FILTER_OPTIONS, isSchoolInZone } from '../constants';
import { CherryCorners } from '../components/Cherry';
import {
  School as SchoolIcon,
  Activity,
  Building2,
  Users,
  BookOpen,
  Search,
  Sparkles,
  ArrowRight,
  GraduationCap,
  Calendar,
  Newspaper,
  CheckCircle2,
  XCircle,
  Coins,
  TrendingUp,
  SlidersHorizontal,
  ChevronRight,
  PieChart,
  BarChart3,
  Layers,
  Table,
  ArrowLeft,
  UserCheck,
  Trophy,
  Receipt,
  Ticket,
  MapPin,
} from 'lucide-react';

// v24.19 (F2): module-level pure helpers (moved out of the component body
// unchanged) so the memoised school row can use them without receiving a
// fresh closure as a prop on every render, which would defeat the memo.
const getSchoolFee = (s: School): number => {
  if (s.feeAmount !== undefined && s.feeAmount !== null && !isNaN(Number(s.feeAmount))) {
    return Number(s.feeAmount);
  }
  return 0;
};

const formatMMK = (num: number) => {
  return toMyanmarDigits(num.toLocaleString('en-US'));
};

// v24.19 (F2/F5): memoised school row. Its only prop is the school object
// itself (stable identity from the context array via the filteredSchools
// memo), and it computes fee/paid/format from module-level helpers, so
// no fresh closure or object literal is passed in to defeat the memo.
const DashboardSchoolRow = memo(function DashboardSchoolRow({ school }: { school: School }) {
  return (

              <Link
                key={school.id}
                to={`/schools/${school.id}`}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 px-3 rounded-xl transition group"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  {school.logoUrl ? (
                    <img
                      src={cloudinaryThumbUrl(school.logoUrl, 112)}
                      alt={school.name}
                      loading="lazy"
                      decoding="async"
                      width={44}
                      height={44}
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl object-cover border border-slate-200 bg-white p-0.5 shrink-0 group-hover:scale-105 transition"
                    />
                  ) : (
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-sky-900 text-white flex items-center justify-center shrink-0 group-hover:bg-sky-800 transition shadow-2xs">
                      <SchoolIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                  )}

                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-xs sm:text-sm text-sky-950 group-hover:text-sky-700">
                        {school.name}
                      </span>
                      {school.level && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold border border-slate-200">
                          {school.level}
                        </span>
                      )}
                      <span className="text-xs px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 font-medium border border-sky-100">
                        ကျောင်းသား: {school.studentRange ? `${school.studentRange} ဦး` : '—'}
                      </span>
                      {school.zone && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 font-semibold border border-indigo-200 inline-flex items-center gap-1 ml-1">
                          <MapPin className="w-2.5 h-2.5" />{school.zone}
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-slate-500 flex flex-wrap gap-x-3">
                      {school.founderName && <span>တည်ထောင်သူ: {school.founderName}</span>}
                      {school.adminName && <span>စီမံအုပ်ချုပ်သူ: {school.adminName}</span>}
                      {school.contactName && <span>တာဝန်ခံ (၁): {school.contactName}</span>}
                      {school.contact2Name && <span>တာဝန်ခံ (၂): {school.contact2Name}</span>}
                      {(school.schoolPhone || school.schoolPhone2) && (
                        <span>ဖုန်း: {[school.schoolPhone, school.schoolPhone2].filter(Boolean).join(', ')}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                  <span className="text-xs font-bold text-sky-950">
                    {formatMMK(getSchoolFee(school))} ကျပ်
                  </span>
                  <span
                    className={`text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                      isCurrentYearPaid(school)
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border border-rose-200'
                    }`}
                  >
                    {/* v24.15 (V29, parent fix): the badge must agree with the summary
                        count — a flag stamped with last year's feeAcademicYear is
                        stale and does not count as paid this year. */}
                    {isCurrentYearPaid(school) ? 'နှစ်စဉ်ကြေး သွင်းပြီး ✓' : 'နှစ်စဉ်ကြေး မသွင်းရသေး ✗'}
                  </span>
                </div>
              </Link>
            
  );
});

export default function Dashboard() {
  const goBack = useInAppBack();

  const { schools: allSchools, announcements, schoolLevels, loading, loadError, syncData } = useData();

  // v24.15 (V8/V29, re-audit G1/G2): "collected" means CURRENT-YEAR annual
  // fees everywhere — one shared definition in academicYear.ts, compared
  // against the COMPUTED June-start year so every device agrees (the saved
  // global year is per-browser localStorage and could disagree).
  // v24.15 (V5/V4): while loading, or when the read failed, no count is
  // trustworthy — everything renders '—' instead of a confident 0.
  const countsReady = !loading && !loadError;
  const [selectedZone, setSelectedZone] = useState<string>('all');
  const schools = useMemo(() => {
    if (selectedZone === 'all') return allSchools;
    return allSchools.filter(s => isSchoolInZone(s.zone, selectedZone));
  }, [allSchools, selectedZone]);

  // v24.19 (F5): per-zone-option counts memoised on allSchools — the JSX
  // used to rescan all schools once per zone option on every render.
  const zoneCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    ZONE_FILTER_OPTIONS.forEach((opt) => {
      counts[opt.value] = opt.value === 'all' ? allSchools.length : allSchools.filter(s => isSchoolInZone(s.zone, opt.value)).length;
    });
    return counts;
  }, [allSchools]);

  // --- UNIFIED STATS STATE ---
  // null = the count could not be read (denied / offline). It must never
  // silently become 0 — 0 would be shown as a real count.
  const [sportsStats, setSportsStats] = useState<{ athletes: number | null; events: number | null }>({ athletes: null, events: null });
  // v24.16 (D11): a failed sports/events read used to show only '—' with
  // no retry. statsError is set only AFTER a fetch attempt fails, so the
  // first load still shows '—' while reading.
  const [statsError, setStatsError] = useState(false);
  // null = transactions total unavailable (guest, or the admin list failed).
  // It must never silently become 0 — 0 would be shown as a real total.
  const [financeStats, setFinanceStats] = useState<{ totalCollected: number | null }>({ totalCollected: null });
  const [eventStats, setEventStats] = useState<number | null>(null);

  // v24.15 re-audit (R3): fetchStats reads getAdminSession().isLoggedIn
  // once — on a fresh load the effect can run before the async admins-doc
  // read lands, so the admin-only transactions total stayed null forever
  // (the old P1 fallback used to mask this race by lying). Re-run the
  // fetch when the session resolves, same event Layout/Admin subscribe to.
  const fetchStats = async () => {
    try {
      // The transactions collection can only be LISTED by admins (Firestore
      // rules), so guests must never attempt that read — a denied read used
      // to silently collapse to 0 and show a wrong total as fact.
      const isAdminUser = !!getAdminSession().isLoggedIn;
      const [athletesSnap, sportsSnap, eventsSnap] = await Promise.all([
        getDocs(collection(db, 'athletes')).catch(() => null),
        getDocs(collection(db, 'sports_events')).catch(() => null),
        getDocs(collection(db, 'events')).catch(() => null)
      ]);

      setSportsStats({ athletes: athletesSnap ? athletesSnap.size : null, events: sportsSnap ? sportsSnap.size : null });
      setEventStats(eventsSnap ? eventsSnap.size : null);
      // v24.16 (D11): remember a failed read so the cards can offer a retry.
      setStatsError(!athletesSnap || !sportsSnap || !eventsSnap);

      if (!isAdminUser) {
        setFinanceStats({ totalCollected: null });
        return;
      }
      try {
        const transSnap = await getDocs(collection(db, 'transactions'));
        const total = transSnap.docs.reduce((sum: number, d: any) => sum + (Number(d.data().amount) || 0), 0);
        setFinanceStats({ totalCollected: total });
      } catch {
        // Admin, but the list failed (offline / rules): never show a fake 0.
        setFinanceStats({ totalCollected: null });
      }
    } catch (err) {
      console.error("Stats fetch error:", err);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    const h = () => fetchStats();
    window.addEventListener('sssps_admin_auth_changed', h);
    return () => window.removeEventListener('sssps_admin_auth_changed', h);
  }, []);
  // ---------------------------


  // Annual Fee Breakdown Tab: 'level' | 'student_range' | 'amount' | 'matrix'
  const [feeBreakdownTab, setFeeBreakdownTab] = useState<'level' | 'student_range' | 'amount' | 'matrix'>('level');
  const [showDetailedBreakdown, setShowDetailedBreakdown] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  // v24.19 (F14): the list filter below runs on the deferred query;
  // the input stays bound to the raw query.
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'active' | 'under_review' | 'inactive'>('all');
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [selectedRange, setSelectedRange] = useState<string>('all');
  const [selectedFeeStatus, setSelectedFeeStatus] = useState<'all' | 'paid' | 'unpaid'>('all');

  // v24.16 (D10): breakdown cards filter the list below — scroll to it on
  // click so the change is visible on a phone instead of silently happening
  // off-screen.
  const schoolListRef = useRef<HTMLElement>(null);
  const scrollToSchoolList = () => {
    schoolListRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };


  // Money totals count live schools only — an inactive school will not pay.
  const financeSchools = useMemo(() => schools.filter(s => s.status !== 'inactive'), [schools]);

  // Helper to normalize range key — v24.16 (D5): a school with no
  // studentRange is 'unknown', NOT '0-100' — the old fallback pretended
  // an unrecorded count was a real 0–100 range.
  const getSchoolRangeKey = (s: School): string => {
    if (s.studentRange) {
      const tier = getStudentRangeTier(s.studentRange);
      if (tier) return tier.key;
      return s.studentRange;
    }
    return 'unknown';
  };

  // 1. Overall Key Metrics (current-year paid — see isCurrentYearPaid above)
  // v24.16 (D1): counts use financeSchools (active schools only) — the old
  // counts included inactive schools, so "ပေးသွင်းရန် ကျန်ရှိ" counted
  // schools that will never pay while the money totals already excluded them.
  const totalSchools = financeSchools.length;
  const paidSchools = useMemo(() => financeSchools.filter(isCurrentYearPaid), [financeSchools]);
  const unpaidSchools = useMemo(() => financeSchools.filter(s => !isCurrentYearPaid(s)), [financeSchools]);
  const inactiveCount = schools.length - financeSchools.length;
  const paidCount = paidSchools.length;
  const unpaidCount = unpaidSchools.length;
  const paidPercentage = totalSchools > 0 ? Math.round((paidCount / totalSchools) * 100) : 0;

  // Financial Figures — paidSchools is already active-only (D1), so no
  // extra inactive filter is needed here.
  const totalCollectedAmount = useMemo(() => {
    return paidSchools.reduce((sum, s) => sum + getSchoolFee(s), 0);
  }, [paidSchools]);

  // Finance figure shown in the overview card: the CURRENT-YEAR annual-fee
  // total (flag-based, same for admins and guests). The admin transactions
  // total (ALL years, ALL types) is shown separately, labelled as all-time
  // (v24.15 V29) — never silently mixed into the current-year figure.
  // Never a fabricated 0: while schools are still loading (or the read
  // failed) the figure is unavailable and the card shows '—'.
  const financeTotalForDisplay = useMemo(() => {
    if (!countsReady) return null;
    return totalCollectedAmount;
  }, [countsReady, totalCollectedAmount]);

  const totalExpectedAmount = useMemo(() => {
    return financeSchools.reduce((sum, s) => sum + getSchoolFee(s), 0);
  }, [financeSchools]);

  const remainingAmountToCollect = totalExpectedAmount - totalCollectedAmount;

  // Format currency helpers (MMK) — v24.16 (D4): NEVER Intl 'my-MM' (the
  // user's phone may lack that locale and fall back to Latin digits).
  // Format with en-US grouping, then convert to hardcoded Myanmar digits.

  const formatLakhs = (num: number) => {
    const lakhs = (num / 100000).toFixed(1);
    return `${toMyanmarDigits(lakhs)} သိန်း`;
  };

  // 2. Breakdown By School Level — v24.16 (D1): built from financeSchools
  // (active only) so inactive schools no longer inflate level totals while
  // the collected/expected money already excluded them.
  const levelBreakdown = useMemo(() => {
    const unified = getUnifiedSchoolLevels(schoolLevels, financeSchools).filter(l => l.total > 0);

    return unified.map((item, idx) => {
      const allInLevel = item.schools;
      const paidInLevel = allInLevel.filter(isCurrentYearPaid);
      const unpaidInLevel = allInLevel.filter(s => !isCurrentYearPaid(s));
      const collected = paidInLevel.filter(s => s.status !== 'inactive').reduce((sum, s) => sum + getSchoolFee(s), 0);
      const expected = allInLevel.filter(s => s.status !== 'inactive').reduce((sum, s) => sum + getSchoolFee(s), 0);
      const pct = allInLevel.length > 0 ? Math.round((paidInLevel.length / allInLevel.length) * 100) : 0;

      return {
        key: item.name,
        label: item.name,
        sub: item.description || `ကျောင်းအဆင့် (${idx + 1})`,
        color: item.color,
        total: allInLevel.length,
        paid: paidInLevel.length,
        unpaid: unpaidInLevel.length,
        collected,
        expected,
        pct,
      };
    });
  }, [financeSchools, schoolLevels]);

  // 3. Breakdown By Student Count Range (ကျောင်းသားဦးရေ Range အလိုက် - Reference Tiers)
  // v24.16 (D1/D5): active schools only; schools with no studentRange go
  // in a separate "မဖော်ပြထားပါ" bucket instead of the fake '0-100' tier.
  const studentRangeBreakdown = useMemo(() => {
    const rows = STUDENT_RANGE_TIERS.map(tier => {
      const allInRange = financeSchools.filter(s => getSchoolRangeKey(s) === tier.key);
      const paidInRange = allInRange.filter(isCurrentYearPaid);
      const unpaidInRange = allInRange.filter(s => !isCurrentYearPaid(s));
      const collected = paidInRange.filter(s => s.status !== 'inactive').reduce((sum, s) => sum + getSchoolFee(s), 0);
      const expected = allInRange.filter(s => s.status !== 'inactive').reduce((sum, s) => sum + getSchoolFee(s), 0);
      const pct = allInRange.length > 0 ? Math.round((paidInRange.length / allInRange.length) * 100) : 0;

      return {
        key: tier.key,
        label: tier.label,
        shortLabel: tier.shortLabel,
        description: tier.description,
        defaultFee: tier.defaultFee,
        color: tier.color,
        badgeClass: tier.badgeClass,
        total: allInRange.length,
        paid: paidInRange.length,
        unpaid: unpaidInRange.length,
        collected,
        expected,
        pct,
      };
    });

    const unknownSchools = financeSchools.filter(s => getSchoolRangeKey(s) === 'unknown');
    if (unknownSchools.length > 0) {
      const unknownPaid = unknownSchools.filter(isCurrentYearPaid);
      rows.push({
        key: 'unknown',
        label: 'မဖော်ပြထားပါ',
        shortLabel: 'မဖော်ပြထားပါ',
        description: 'ကျောင်းသားဦးရေ မဖော်ပြထားပါ',
        defaultFee: 0,
        color: 'slate',
        badgeClass: 'bg-slate-50 text-slate-700 border-slate-200',
        total: unknownSchools.length,
        paid: unknownPaid.length,
        unpaid: unknownSchools.length - unknownPaid.length,
        collected: unknownPaid.reduce((sum, s) => sum + getSchoolFee(s), 0),
        expected: unknownSchools.reduce((sum, s) => sum + getSchoolFee(s), 0),
        pct: Math.round((unknownPaid.length / unknownSchools.length) * 100),
      });
    }

    return rows;
  }, [financeSchools]);

  // 4. Breakdown By Fee Amount Tiers (ထည့်ဝင်ထားသော ပမာဏအလိုက်)
  // v24.15 (V8): cards are labelled by AMOUNT only — the old labels named a
  // student range while grouping was by recorded amount (a 200,000-fee
  // school with 500 students sat in the "(၀ - ၁၀၀ ဦး)" card). Schools
  // matching no tier (including fee-0 / unrecorded) now appear in an
  // "အခြား" bucket instead of vanishing. Paid/collected are current-year.
  const feeAmountBreakdown = useMemo(() => {
    const tiers = [
      { amount: 1000000 },
      { amount: 700000 },
      { amount: 500000 },
      { amount: 400000 },
      { amount: 350000 },
      { amount: 300000 },
      { amount: 250000 },
      { amount: 200000 },
    ];

    // v24.16 (D1): amount buckets count active schools only, like the
    // money totals — inactive schools no longer inflate total/paid/unpaid.
    const rows: Array<{
      key: string;
      amount: number | null;
      label: string;
      total: number;
      paid: number;
      unpaid: number;
      collected: number;
      expected: number;
      pct: number;
    }> = tiers.map(t => {
      const matchingSchools = financeSchools.filter(s => getSchoolFee(s) === t.amount);
      const paid = matchingSchools.filter(isCurrentYearPaid).length;
      const unpaid = matchingSchools.filter(s => !isCurrentYearPaid(s)).length;
      const total = matchingSchools.length;
      const collected = matchingSchools
        .filter(s => isCurrentYearPaid(s) && s.status !== 'inactive')
        .reduce((sum, s) => sum + getSchoolFee(s), 0);
      const expected = matchingSchools
        .filter(s => s.status !== 'inactive')
        .reduce((sum, s) => sum + getSchoolFee(s), 0);
      const pct = total > 0 ? Math.round((paid / total) * 100) : 0;

      return {
        key: `amt-${t.amount}`,
        amount: t.amount,
        label: `${formatMMK(t.amount)} ကျပ်`,
        total,
        paid,
        unpaid,
        collected,
        expected,
        pct,
      };
    });

    const otherSchools = financeSchools.filter(s => !tiers.some(t => getSchoolFee(s) === t.amount));
    const otherPaid = otherSchools.filter(isCurrentYearPaid).length;
    const otherTotal = otherSchools.length;
    rows.push({
      key: 'other',
      amount: null as number | null,
      label: 'အခြား',
      total: otherTotal,
      paid: otherPaid,
      unpaid: otherTotal - otherPaid,
      collected: otherSchools
        .filter(s => isCurrentYearPaid(s) && s.status !== 'inactive')
        .reduce((sum, s) => sum + getSchoolFee(s), 0),
      expected: otherSchools
        .filter(s => s.status !== 'inactive')
        .reduce((sum, s) => sum + getSchoolFee(s), 0),
      pct: otherTotal > 0 ? Math.round((otherPaid / otherTotal) * 100) : 0,
    });

    return rows;
  }, [financeSchools]);

  // 5. Cross Matrix (ကျောင်းအဆင့် x ကျောင်းသားဦးရေ Range)
  // v24.16 (D1): matrix cells and footer count active schools only.
  const matrixData = useMemo(() => {
    return levelBreakdown.map(lvl => {
      const rowRanges = STUDENT_RANGE_TIERS.map(tier => {
        const matching = financeSchools.filter(
          s => isSchoolInLevel(s, lvl.key) && getSchoolRangeKey(s) === tier.key
        );
        const paid = matching.filter(isCurrentYearPaid).length;
        const total = matching.length;
        const collected = matching.filter(s => isCurrentYearPaid(s) && s.status !== 'inactive').reduce((sum, s) => sum + getSchoolFee(s), 0);
        return {
          tierKey: tier.key,
          tierLabel: tier.shortLabel,
          paid,
          total,
          collected,
        };
      });

      return {
        levelKey: lvl.key,
        levelLabel: lvl.label,
        ranges: rowRanges,
        rowTotal: lvl.total,
        rowPaid: lvl.paid,
        rowCollected: lvl.collected,
      };
    });
  }, [levelBreakdown, financeSchools]);

  // v24.19 (F5): matrix footer totals derived from the already-memoised
  // studentRangeBreakdown (same financeSchools scan, same keys) instead
  // of rescanning financeSchools once per tier inside the JSX footer.
  const matrixFooterTotals = useMemo(() => {
    const byKey = new Map(studentRangeBreakdown.map(b => [b.key, b]));
    return STUDENT_RANGE_TIERS.map(tier => {
      const row = byKey.get(tier.key);
      return { tierKey: tier.key, paid: row?.paid ?? 0, total: row?.total ?? 0 };
    });
  }, [studentRangeBreakdown]);

  // Top 2 Announcements (sorted strictly by Admin Set Date / Event Date)
  const latestTwoAnnouncements = useMemo(() => {
    return [...announcements]
      .sort((a, b) => getAnnouncementTimestamp(b) - getAnnouncementTimestamp(a))
      .slice(0, 2);
  }, [announcements]);

  // Filtered schools for interactive list
  const filteredSchools = useMemo(() => {
    return schools
      .filter(school => {
        const q = deferredSearchQuery.trim().toLowerCase();
        const matchSearch =
          !q ||
          (school.name && school.name.toLowerCase().includes(q)) ||
          (school.founderName && school.founderName.toLowerCase().includes(q)) ||
          (school.founderPhone && school.founderPhone.toLowerCase().includes(q)) ||
          (school.founderPhone2 && school.founderPhone2.toLowerCase().includes(q)) ||
          (Array.isArray(school.founderPhones) && school.founderPhones.some(p => p.toLowerCase().includes(q))) ||
          (school.adminName && school.adminName.toLowerCase().includes(q)) ||
          (school.adminPhone && school.adminPhone.toLowerCase().includes(q)) ||
          (school.adminPhone2 && school.adminPhone2.toLowerCase().includes(q)) ||
          (Array.isArray(school.adminPhones) && school.adminPhones.some(p => p.toLowerCase().includes(q))) ||
          (school.contactName && school.contactName.toLowerCase().includes(q)) ||
          (school.responsiblePerson1Name && school.responsiblePerson1Name.toLowerCase().includes(q)) ||
          (school.contact2Name && school.contact2Name.toLowerCase().includes(q)) ||
          (school.responsiblePerson2Name && school.responsiblePerson2Name.toLowerCase().includes(q)) ||
          (school.schoolPhone && school.schoolPhone.toLowerCase().includes(q)) ||
          (school.schoolPhone2 && school.schoolPhone2.toLowerCase().includes(q)) ||
          (Array.isArray(school.schoolPhones) && school.schoolPhones.some(p => p.toLowerCase().includes(q))) ||
          (school.contactPhone && school.contactPhone.toLowerCase().includes(q)) ||
          (school.responsiblePerson1Phone && school.responsiblePerson1Phone.toLowerCase().includes(q)) ||
          (Array.isArray(school.contactPhones) && school.contactPhones.some(p => p.toLowerCase().includes(q))) ||
          (Array.isArray(school.responsiblePerson1Phones) && school.responsiblePerson1Phones.some(p => p.toLowerCase().includes(q))) ||
          (school.contact2Phone && school.contact2Phone.toLowerCase().includes(q)) ||
          (school.responsiblePerson2Phone && school.responsiblePerson2Phone.toLowerCase().includes(q)) ||
          (Array.isArray(school.contact2Phones) && school.contact2Phones.some(p => p.toLowerCase().includes(q))) ||
          (Array.isArray(school.responsiblePerson2Phones) && school.responsiblePerson2Phones.some(p => p.toLowerCase().includes(q))) ||
          (school.level && school.level.toLowerCase().includes(q)) ||
          (school.zone && school.zone.toLowerCase().includes(q));

        const matchStatus = selectedStatus === 'all' || (school.status || 'active') === selectedStatus;

        const matchLevel =
          selectedLevel === 'all' ||
          isSchoolInLevel(school, selectedLevel);

        const schoolRange = getSchoolRangeKey(school);
        const matchRange = selectedRange === 'all' || selectedRange === schoolRange;

        // v24.15 (V29, parent fix): the fee filter must agree with the summary
        // count — a flag stamped with last year's feeAcademicYear is stale and
        // does not count as paid this year (isCurrentYearPaid, not the raw flag).
        const matchFee =
          selectedFeeStatus === 'all' ||
          (selectedFeeStatus === 'paid' && isCurrentYearPaid(school)) ||
          (selectedFeeStatus === 'unpaid' && !isCurrentYearPaid(school));

        return matchSearch && matchStatus && matchLevel && matchRange && matchFee;
      })
      .sort((a, b) => {
        const nameA = a.name || '';
        const nameB = b.name || '';
        const cmp = nameA.localeCompare(nameB, 'my', { sensitivity: 'base' });
        return cmp !== 0 ? cmp : nameA.localeCompare(nameB);
      });
  }, [schools, deferredSearchQuery, selectedStatus, selectedLevel, selectedRange, selectedFeeStatus]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10 xl:max-w-none">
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

      {/* v24.15 (V4): an honest error state — a failed read must never look
          like "0 / 0 ကျောင်း" + "0%". While loadError is set every count on
          this page renders '—'. */}
      {loadError && (
        <section className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-bold text-rose-800 text-sm">ဒေတာ ဖတ်မရပါ — ပြန်စမ်းကြည့်ပါ</p>
            <p className="text-xs text-rose-600 mt-0.5">အင်တာနက် (သို့) ခွင့်ပြုချက်ကို စစ်ဆေးပြီး ပြန်စမ်းပါ။</p>
          </div>
          <button
            type="button"
            onClick={() => syncData(true)}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
          >
            ပြန်စမ်းမည်
          </button>
        </section>
      )}

      {/* 1. HERO BANNER */}
      <section className="relative overflow-hidden bg-gradient-to-br from-sky-950 via-sky-900 to-indigo-950 text-white rounded-3xl p-5 sm:p-7 shadow-xl border border-sky-800">
        <div className="absolute top-0 right-0 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl pointer-events-none -mr-10 -mt-10" />
        {/* v24.34: cherry corners, clipped by the section's overflow-hidden. */}
        <CherryCorners />
        <div className="relative z-10 text-center space-y-3 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/20 text-sky-200 text-xs font-semibold backdrop-blur-xs border border-sky-400/20">
            <Coins className="w-3.5 h-3.5 text-amber-300" />
            <span>နှစ်စဉ်ကြေးနှင့် အသင်းဝင် စာရင်းအင်း ဒိုင်ခွက်</span>
          </div>
          <h1 className="text-xl sm:text-3xl font-black tracking-tight leading-snug">
            ရှမ်းပြည်နယ် (တောင်ပိုင်း) ကိုယ်ပိုင်ကျောင်းများ စာရင်းအင်း
          </h1>
          <p className="text-sky-100/90 text-xs sm:text-sm leading-relaxed max-w-xl mx-auto font-normal">
            ကျောင်းအဆင့်၊ ကျောင်းသားဦးရေ Range နှင့် သတ်မှတ်နှစ်စဉ်ကြေး ထည့်ဝင်ထားသော အရေအတွက်များကို စနစ်တကျ ခွဲခြမ်းပြသထားပါသည်။
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold">
            <Link
              to="/contacts"
              className="px-3.5 py-2 bg-sky-500 hover:bg-sky-400 text-sky-950 rounded-xl transition flex items-center gap-1.5 shadow-xs font-bold"
            >
              <Users className="w-4 h-4" /> <span>ကျောင်းစာရင်း အပြည့်အစုံ</span>
            </Link>
            <Link
              to="/announcements"
              className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl transition flex items-center gap-1.5 backdrop-blur-xs border border-white/20"
            >
              <BookOpen className="w-4 h-4" /> <span>ကြေညာချက်များ</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ZONE FILTER BAR */}
      <section className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200"><MapPin className="w-3.5 h-3.5" /></div>
            <div>
              <h4 className="font-bold text-xs sm:text-sm text-slate-900 flex items-center gap-1">ဇုန်အလိုက် စစ်ထုတ်ခြင်း <InfoTip text="ဇုန်အလိုက် စစ်ထုတ်ခြင်းသည် ကျောင်းစာရင်း နှင့် နှစ်စဉ်ကြေး စာရင်းအင်းများတွင်သာ သက်ရောက်သည်" /></h4>
            </div>
          </div>
          {selectedZone !== 'all' && (
            <button type="button" onClick={() => setSelectedZone('all')} className="text-xs font-semibold text-sky-700 hover:underline cursor-pointer px-2 py-2 bg-sky-50 rounded-lg border border-sky-200">✕ ဖယ်ရှားမည်</button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ZONE_FILTER_OPTIONS.map(opt => {
            const count = zoneCounts[opt.value] ?? 0;
            return (
              <button key={opt.value} type="button" onClick={() => setSelectedZone(opt.value)}
                className={`px-2.5 sm:px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-1.5 border cursor-pointer ` +
                  (selectedZone === opt.value ? 'bg-indigo-700 text-white border-indigo-700 shadow-sm' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100')}>
                <span>{opt.label}</span>
                <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center ` +
                  (selectedZone === opt.value ? 'bg-indigo-500 text-white' : 'bg-white text-slate-500 border border-slate-200')}>{countsReady ? count : '—'}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* NEW: UNIFIED OVERVIEW STATS */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 animate-in fade-in slide-in-from-bottom-2">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="p-3 bg-sky-50 text-sky-600 rounded-xl shrink-0"><UserCheck className="w-5 h-5" /></div>
          <div className="min-w-0">
            <p className="text-sm text-slate-500 font-semibold">အားကစားသမား စုစုပေါင်း</p>
            <p className="text-xl font-black text-sky-950">{sportsStats.athletes !== null ? (<>{sportsStats.athletes} <span className="text-xs font-normal text-slate-500">ဦး</span></>) : statsError ? (<button type="button" onClick={fetchStats} className="text-xs font-bold text-rose-600 hover:underline text-left cursor-pointer">ဖတ်မရပါ — နှိပ်ပြီး ပြန်စမ်းပါ</button>) : '—'}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl shrink-0"><Trophy className="w-5 h-5" /></div>
          <div className="min-w-0">
            <p className="text-sm text-slate-500 font-semibold">အားကစားပွဲစဉ်</p>
            <p className="text-xl font-black text-emerald-950">{sportsStats.events !== null ? (<>{sportsStats.events} <span className="text-xs font-normal text-slate-500">ခု</span></>) : statsError ? (<button type="button" onClick={fetchStats} className="text-xs font-bold text-rose-600 hover:underline text-left cursor-pointer">ဖတ်မရပါ — နှိပ်ပြီး ပြန်စမ်းပါ</button>) : '—'}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl shrink-0"><Receipt className="w-5 h-5" /></div>
          <div className="min-w-0">
            {/* v24.15 (V29): the headline figure is the CURRENT-YEAR annual
                fees. The admin all-transactions total (all years, all types)
                is shown underneath, labelled as all-time — never mixed in. */}
            <p className="text-sm text-slate-500 font-semibold">ကောက်ခံရရှိငွေ (ယခု ပညာသင်နှစ်)</p>
            <p className="text-xl font-black text-amber-950 truncate">{financeTotalForDisplay !== null ? (<>{formatMMK(financeTotalForDisplay)} <span className="text-xs font-normal text-slate-500">ကျပ်</span></>) : '—'}</p>
            {financeStats.totalCollected !== null && (
              <p className="text-xs text-slate-400 truncate">သမိုင်းတစ်လျှောက် စုစုပေါင်း: {formatMMK(financeStats.totalCollected)} ကျပ်</p>
            )}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="p-3 bg-purple-50 text-purple-600 rounded-xl shrink-0"><Ticket className="w-5 h-5" /></div>
          <div className="min-w-0">
            <p className="text-sm text-slate-500 font-semibold">စာရင်းသွင်းနိုင်သော ပွဲစဉ်များ</p>
            <p className="text-xl font-black text-purple-950">{eventStats !== null ? (<>{eventStats} <span className="text-xs font-normal text-slate-500">ခု</span></>) : statsError ? (<button type="button" onClick={fetchStats} className="text-xs font-bold text-rose-600 hover:underline text-left cursor-pointer">ဖတ်မရပါ — နှိပ်ပြီး ပြန်စမ်းပါ</button>) : '—'}</p>
          </div>
        </div>
      </section>

      {/* 2. TOP SUMMARY METRICS (နှစ်စဉ်ကြေး အနှစ်ချုပ် ကိန်းဂဏန်းများ) */}
      {/* v24.16 (D2): the old third card ("ကောက်ခံရရှိငွေ စုစုပေါင်း") showed
          the exact same figure as the overview card above — removed. */}
      <section className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {/* Paid Schools Count */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">နှစ်စဉ်ကြေး ပေးသွင်းပြီး</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-700">{countsReady ? paidCount : '—'}</span>
            <span className="text-xs text-slate-500 font-medium">/ {countsReady ? totalSchools : '—'} ကျောင်း</span>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${countsReady ? paidPercentage : 0}%` }}
            />
          </div>
          <p className="text-sm text-emerald-700 font-bold">
            ပေးသွင်းမှု နှုန်းထား: {countsReady ? `${paidPercentage}%` : '—'}
          </p>
        </div>

        {/* Unpaid Schools Count */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">ပေးသွင်းရန် ကျန်ရှိ</span>
            <span className="p-1.5 rounded-lg bg-rose-50 text-rose-600">
              <XCircle className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-rose-600">{countsReady ? unpaidCount : '—'}</span>
            <span className="text-xs text-slate-500 font-medium">ကျောင်း</span>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-rose-400 h-full rounded-full transition-all duration-500"
              style={{ width: `${countsReady && totalSchools > 0 ? (unpaidCount / totalSchools) * 100 : 0}%` }}
            />
          </div>
          <p className="text-sm text-rose-600 font-semibold">
            {countsReady ? `${totalSchools > 0 ? Math.round((unpaidCount / totalSchools) * 100) : 0}% ဆိုင်းငံ့ဆဲ` : '—'}
          </p>
          {/* v24.16 (D1): say plainly that inactive schools are excluded. */}
          {countsReady && inactiveCount > 0 && (
            <p className="text-xs text-slate-400">ရပ်နားကျောင်း {inactiveCount} ကျောင်း ဖယ်ထားသည်</p>
          )}
        </div>

        {/* Expected Total Budget */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">မျှော်မှန်းရရှိငွေ စုစုပေါင်း</span>
            <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black text-indigo-950 truncate">
              {countsReady ? formatMMK(totalExpectedAmount) : '—'}
            </div>
            <div className="text-sm text-indigo-700 font-bold">
              ကျပ် ({countsReady ? formatLakhs(totalExpectedAmount) : '—'})
            </div>
          </div>
          <p className="text-xs text-slate-500">
            ကျန်: <strong className="text-rose-600 font-bold">{countsReady ? formatMMK(remainingAmountToCollect) : '—'}</strong> ကျပ်
          </p>
        </div>
      </section>

      {/* Toggle Button for Detailed Breakdown */}
      <div className="flex justify-center py-4">
        <button
          onClick={() => setShowDetailedBreakdown(!showDetailedBreakdown)}
          className="px-6 py-2.5 bg-white border border-slate-200 text-slate-700 font-bold text-sm rounded-xl hover:bg-slate-50 transition shadow-sm flex items-center gap-2"
        >
          {showDetailedBreakdown ? 'အသေးစိတ် ဇယားများကို ပိတ်မည် ▲' : 'အသေးစိတ် ကိန်းဂဏန်းဇယားများ ကြည့်ရန် ▼'}
        </button>
      </div>

      {/* The original breakdown section, conditionally rendered */}
      {showDetailedBreakdown && (
        <div className="animate-in fade-in slide-in-from-top-4 duration-300">
          {/* v24.15 (V5/V4): while loading (or on a failed read) the breakdown
              numbers would all be 0 — show a loading/error note instead. */}
          {!countsReady ? (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-10 text-center text-sm text-slate-400">
              {loadError ? 'ဒေတာ ဖတ်မရပါ — ပြန်စမ်းကြည့်ပါ' : 'ဒေတာ ဖတ်နေသည်…'}
            </div>
          ) : (
          <>
          {/* 3. CORE ANNUAL FEE BREAKDOWN SECTION (ကျောင်းအဆင့် / ကျောင်းသားဦးရေ / ထည့်ဝင်ထားသော ပမာဏ အလိုက်) */}
      <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base sm:text-lg font-black text-sky-950 flex items-center gap-2">
              <Coins className="w-5 h-5 text-sky-600" />
              <span>နှစ်စဉ်ကြေး ထည့်ဝင်ထားသော အရေအတွက် ခွဲခြမ်းမှု</span> <InfoTip text="ကျောင်းအဆင့်၊ ကျောင်းသားဦးရေ Range နှင့် သတ်မှတ်နှုန်းထားအလိုက် အသေးစိတ် စာရင်းအင်း" />
            </h2>
          </div>

          {/* Interactive Navigation Tabs - flex-wrap to prevent horizontal scrolling */}
          <div className="flex flex-wrap items-center p-1 bg-slate-100 rounded-xl gap-1 self-start sm:self-auto max-w-full">
            <button
              onClick={() => setFeeBreakdownTab('level')}
              className={`px-3 py-2.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                feeBreakdownTab === 'level'
                  ? 'bg-white text-sky-950 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>ကျောင်းအဆင့်အလိုက်</span>
            </button>

            <button
              onClick={() => setFeeBreakdownTab('student_range')}
              className={`px-3 py-2.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                feeBreakdownTab === 'student_range'
                  ? 'bg-white text-sky-950 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>ကျောင်းသားဦးရေ Range</span>
            </button>

            <button
              onClick={() => setFeeBreakdownTab('amount')}
              className={`px-3 py-2.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                feeBreakdownTab === 'amount'
                  ? 'bg-white text-sky-950 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              <span>ထည့်ဝင် ပမာဏအလိုက်</span>
            </button>

            <button
              onClick={() => setFeeBreakdownTab('matrix')}
              className={`px-3 py-2.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                feeBreakdownTab === 'matrix'
                  ? 'bg-white text-sky-950 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table className="w-3.5 h-3.5" />
              <span>ပေါင်းစပ်ဇယား</span>
            </button>
          </div>
        </div>

        {/* TAB CONTENT 1: ကျောင်းအဆင့်အလိုက် (By School Level) */}
        {feeBreakdownTab === 'level' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
            {levelBreakdown.map((item) => (
              <div
                key={item.key}
                onClick={() => { setSelectedLevel(item.key); scrollToSchoolList(); }}
                className={`p-4 rounded-2xl border transition space-y-3 cursor-pointer ${
                  selectedLevel === item.key
                    ? 'border-sky-500 bg-sky-50/40 ring-2 ring-sky-300'
                    : 'border-slate-200 bg-slate-50/40 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900">{item.label}</h3>
                    <span className="text-xs text-slate-400 font-semibold">{item.sub}</span>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-white border border-slate-200 font-bold text-slate-700">
                    {item.total} ကျောင်း
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-slate-600 font-medium">နှစ်စဉ်ကြေး ပေးသွင်းပြီး:</span>
                    <span className="font-black text-emerald-700">
                      {item.paid} <span className="text-xs font-normal text-slate-400">({item.pct}%)</span>
                    </span>
                  </div>

                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-sm text-slate-500 pt-1">
                    <span>မပေးရသေး: <strong className="text-rose-600">{item.unpaid}</strong></span>
                    <span>ရရှိငွေ: <strong className="text-sky-950 font-bold">{formatMMK(item.collected)}</strong></span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-sm font-semibold text-sky-800">
                  <span className="flex items-center gap-1">
                    <span>စစ်ထုတ်မည်</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                  <Link
                    to={`/contacts?level=${encodeURIComponent(item.key)}`}
                    onClick={(e) => e.stopPropagation()}
                    className="text-xs text-sky-600 hover:text-sky-900 hover:underline font-bold"
                  >
                    ကျောင်းစာရင်း &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB CONTENT 2: ကျောင်းသားဦးရေ Range အလိုက် (By Student Population Range) */}
        {feeBreakdownTab === 'student_range' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {studentRangeBreakdown.map((tier) => (
                <div
                  key={tier.key}
                  onClick={() => { setSelectedRange(tier.key); scrollToSchoolList(); }}
                  className={`p-3.5 rounded-2xl border transition space-y-2.5 cursor-pointer ${
                    selectedRange === tier.key
                      ? 'border-indigo-500 bg-indigo-50/40 ring-2 ring-indigo-300'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <div>
                      <span className="text-xs font-black text-slate-900 block">{tier.label}</span>
                      <span className="text-xs text-slate-400 block line-clamp-1">
                        {tier.description}
                      </span>
                    </div>
                    <span className="text-xs px-1.5 py-0.5 rounded-md font-bold bg-slate-100 text-slate-700 shrink-0">
                      {tier.total} ကျောင်း
                    </span>
                  </div>

                  <div className="bg-slate-50 p-2 rounded-xl border border-slate-100 space-y-1">
                    {/* v24.16 (D7): tier.defaultFee is a REFERENCE standard rate,
                        not the rate actually collected — label it as such.
                        The "မဖော်ပြထားပါ" bucket has no standard rate (0). */}
                    {tier.defaultFee > 0 && (
                    <div className="text-xs text-slate-500 flex items-center justify-between">
                      <span>စံနှုန်း (ရည်ညွှန်း):</span>
                      <strong className="text-sky-900 font-bold">
                        {formatMMK(tier.defaultFee)} ကျပ်
                      </strong>
                    </div>
                    )}
                    <div className="text-xs text-slate-500 flex items-center justify-between">
                      <span>ပေးသွင်းပြီး:</span>
                      <strong className="text-emerald-700 font-bold">
                        {tier.paid} ကျောင်း ({tier.pct}%)
                      </strong>
                    </div>
                  </div>

                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-indigo-500 h-full rounded-full transition-all"
                      style={{ width: `${tier.pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                    <span className="text-slate-400">စုစုပေါင်းရရှိငွေ:</span>
                    <strong className="text-sky-950 font-bold">{formatMMK(tier.collected)}</strong>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-sky-50/60 p-3 rounded-xl border border-sky-100 flex items-center gap-2 text-xs text-sky-900 font-medium">
              <Sparkles className="w-4 h-4 text-sky-600 shrink-0" />
              <span>
                ကျောင်းသားဦးရေ Range အလိုက် သတ်မှတ်နှုန်းထားများမှာ အသင်းကြီး၏ တရားဝင် နှစ်စဉ်ကြေး ကောက်ခံရေး မူဘောင်အတိုင်း စနစ်တကျ ချိတ်ဆက်တွက်ချက်ထားပါသည်။
              </span>
            </div>
          </div>
        )}

        {/* TAB CONTENT 3: ထည့်ဝင်ထားသော ပမာဏအလိုက် (By Fee Amount Tiers) */}
        {feeBreakdownTab === 'amount' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {feeAmountBreakdown.map((t) => (
              <div
                key={t.key}
                className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2.5 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-sky-950 block">
                    {t.label}
                  </span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200">
                    {t.total} ကျောင်း
                  </span>
                </div>

                <div className="space-y-1 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>ပေးသွင်းပြီး:</span>
                    <strong className="text-emerald-700">{t.paid} ကျောင်း</strong>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span>ပေးရန်ကျန်:</span>
                    <strong className="text-rose-600">{t.unpaid} ကျောင်း</strong>
                  </div>
                </div>

                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all"
                    style={{ width: `${t.pct}%` }}
                  />
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-sm">
                  <span className="text-slate-400">ကောက်ခံရရှိငွေ:</span>
                  <strong className="text-sky-950 font-black">{formatMMK(t.collected)}</strong>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB CONTENT 4: ပေါင်းစပ်ဇယား (Matrix View) */}
        {feeBreakdownTab === 'matrix' && (
          <div className="space-y-4">
            {/* Mobile View: Level breakdown cards */}
            <div className="md:hidden space-y-3">
              {matrixData.map(row => (
                <div key={row.levelKey} className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="font-extrabold text-sm text-slate-900">{row.levelLabel}</span>
                    <span className="text-xs font-bold text-sky-800 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-100">
                      {row.rowPaid} / {row.rowTotal} ကျောင်း ({formatMMK(row.rowCollected)})
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {row.ranges.map(cell => (
                      <div key={cell.tierKey} className="p-2 bg-slate-50 rounded-lg border border-slate-150 space-y-0.5">
                        <span className="text-xs text-slate-500 block truncate">{cell.tierLabel}</span>
                        {cell.total > 0 ? (
                          <div>
                            <div className="font-bold text-slate-800">
                              <span className="text-emerald-700">{cell.paid}</span>
                              <span className="text-slate-400 font-normal"> / {cell.total}</span>
                            </div>
                            <span className="text-xs text-slate-400 font-medium block">
                              {formatMMK(cell.collected)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop View: Table */}
            <div className="hidden md:block border border-slate-200 rounded-2xl overflow-hidden">
              <table className="w-full text-xs text-left border-collapse table-auto">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                    <th className="p-3">ကျောင်းအဆင့် \ ကျောင်းသား Range</th>
                    {STUDENT_RANGE_TIERS.map(tier => (
                      <th key={tier.key} className="p-3 text-center">
                        <div>{tier.shortLabel} ဦး</div>
                        <span className="text-xs font-normal text-slate-400">
                          (စံနှုန်း {formatMMK(tier.defaultFee)})
                        </span>
                      </th>
                    ))}
                    <th className="p-3 text-right bg-sky-50/60 text-sky-950 font-black">
                      စုစုပေါင်း
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {matrixData.map(row => (
                    <tr key={row.levelKey} className="hover:bg-slate-50/80 transition">
                      <td className="p-3 font-bold text-slate-900">
                        {row.levelLabel}
                      </td>
                      {row.ranges.map(cell => (
                        <td key={cell.tierKey} className="p-3 text-center">
                          {cell.total > 0 ? (
                            <div>
                              <span className="font-extrabold text-emerald-700">
                                {cell.paid}
                              </span>
                              <span className="text-slate-400 font-medium"> / {cell.total}</span>
                              <div className="text-xs text-slate-400 font-semibold">
                                {formatMMK(cell.collected)}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                      ))}
                      <td className="p-3 text-right font-black text-sky-950 bg-sky-50/30">
                        <div>{row.rowPaid} / {row.rowTotal} ကျောင်း</div>
                        <div className="text-xs text-sky-700 font-bold">{formatMMK(row.rowCollected)} ကျပ်</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100/70 border-t border-slate-200 font-black text-slate-900">
                    <td className="p-3">စုစုပေါင်းအားလုံး</td>
                    {matrixFooterTotals.map(cell => (
                      <td key={cell.tierKey} className="p-3 text-center text-sky-950">
                        {cell.paid} / {cell.total}
                      </td>
                    ))}
                    <td className="p-3 text-right text-sky-950 font-black bg-sky-100/60">
                      {paidCount} / {totalSchools} ကျောင်း ({formatMMK(totalCollectedAmount)} ကျပ်)
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="text-sm text-slate-500 italic text-right">
              * အကွက်တစ်ခုစီရှိ ဂဏန်းမှာ (နှစ်စဉ်ကြေး ပေးသွင်းပြီး ကျောင်းအရေအတွက် / အဆင့်တူ အသင်းဝင် စုစုပေါင်း) ဖြစ်ပါသည်။
            </p>
            {(studentRangeBreakdown.find(b => b.key === 'unknown')?.total ?? 0) > 0 && (
              <p className="text-sm text-slate-500 italic text-right">
                * ကျောင်းသားဦးရေ မဖော်ပြထားသော ကျောင်း {studentRangeBreakdown.find(b => b.key === 'unknown')?.total} ကျောင်း ပါဝင်ပြီး၊ အထက်ပါ အဆင့်ကော်လံများတွင် မပါဝင်ပါ — စုစုပေါင်းတွင်သာ ပါဝင်ပါသည်။
              </p>
            )}
          </div>
        )}
      </section>

          </>
          )}
        </div>
      )}

      {/* 4. LATEST ANNOUNCEMENTS */}
      {/* v24.16 (D6): loading / error / empty states — the old code rendered
          only a title + link and a big blank while loading or when empty. */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-sky-950 flex items-center gap-2">
            <Newspaper className="w-4 h-4 text-rose-600" />
            <span>နောက်ဆုံးရ ကြေညာချက်များ</span>
          </h2>
          <Link to="/announcements" className="text-xs text-sky-800 font-bold hover:underline">
            အားလုံး &rarr;
          </Link>
        </div>
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[1, 2].map(i => (
              <div key={i} className="bg-white p-3.5 rounded-2xl border border-slate-200 animate-pulse space-y-2">
                <div className="h-4 bg-slate-200 rounded w-1/3" />
                <div className="h-4 bg-slate-100 rounded w-4/5" />
              </div>
            ))}
          </div>
        ) : loadError ? (
          <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5">ကြေညာချက်များ ဖတ်မရပါ — အင်တာနက် စစ်ပြီး ပြန်စမ်းပါ</p>
        ) : latestTwoAnnouncements.length === 0 ? (
          <p className="text-xs text-slate-400 bg-white border border-slate-200 rounded-xl px-3 py-2.5">ကြေညာချက် မရှိသေးပါ</p>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {latestTwoAnnouncements.map((a) => (
            <Link
              key={a.id}
              to={`/announcements/${a.id}`}
              className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs hover:border-sky-300 transition space-y-2 group"
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-semibold border ${
                    getCategoryBadge(a.category).className
                  }`}
                >
                  {getCategoryBadge(a.category).label}
                </span>
                <span className="text-xs text-slate-500 font-medium">
                  <Calendar className="w-3 h-3 inline mr-1 text-sky-600" />
                  {/* v24.15 re-audit (G3): the shared formatter — the old
                      inline pattern echoed a raw eventDate, fell back to
                      English via Intl 'my-MM', showed 'Invalid Date', and
                      '...' when no date existed. */}
                  {formatAnnouncementDate(a.eventDate || a.publishedAt)}
                </span>
              </div>
              <h3 className="font-bold text-xs sm:text-sm text-sky-950 group-hover:text-sky-700 line-clamp-2">
                {a.title}
              </h3>
            </Link>
          ))}
        </div>
        )}
      </section>

      {/* 5. INTERACTIVE SCHOOL DIRECTORY & FILTER TABLE */}
      <section ref={schoolListRef} className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4 scroll-mt-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-sm sm:text-base text-sky-950 flex items-center gap-2">
              <Search className="w-4 h-4 text-sky-600" />
              <span>ကျောင်းစာရင်း အသေးစိတ် ရှာဖွေစစ်ထုတ်ရန်</span> <InfoTip text="ကျောင်းအဆင့်၊ Range နှင့် နှစ်စဉ်ကြေး ပေးသွင်းမှု အခြေအနေအလိုက် တိုက်ရိုက် ကြည့်ရှုနိုင်ပါသည်" />
            </h3>
          </div>
          <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full self-start sm:self-auto">
            တွေ့ရှိမှု: {countsReady ? filteredSchools.length : '—'} ကျောင်း
          </span>
        </div>

        {/* Filter Controls Bar */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ကျောင်းအမည်၊ တည်ထောင်သူ ရှာရန်..."
            className="col-span-2 lg:col-span-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-hidden focus:border-sky-500"
          />

          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
          >
            <option value="all">ကျောင်းအဆင့် အားလုံး</option>
            {levelBreakdown.map((lvl) => (
              <option key={lvl.key} value={lvl.key}>
                {lvl.label} ({lvl.total} ကျောင်း)
              </option>
            ))}
          </select>

          <select
            value={selectedRange}
            onChange={(e) => setSelectedRange(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
          >
            <option value="all">ကျောင်းသား Range အားလုံး</option>
            <option value="unknown">မဖော်ပြထားပါ</option>
            {STUDENT_RANGE_TIERS.map((tier) => (
              <option key={tier.key} value={tier.key}>
                {tier.label} (စံနှုန်း {formatMMK(tier.defaultFee)} ကျပ်)
              </option>
            ))}
          </select>

          <select
            value={selectedFeeStatus}
            onChange={(e) => setSelectedFeeStatus(e.target.value as any)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
          >
            <option value="all">နှစ်စဉ်ကြေး အားလုံး</option>
            <option value="paid">နှစ်စဉ်ကြေး ပေးသွင်းပြီး</option>
            <option value="unpaid">နှစ်စဉ်ကြေး မသွင်းရသေး</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value as any)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
          >
            <option value="all">Status အားလုံး</option>
            <option value="active">Active (လည်ပတ်ဆဲ)</option>
            <option value="under_review">Under Review (စိစစ်ဆဲ)</option>
            <option value="inactive">Inactive (ရပ်နား)</option>
          </select>
        </div>

        {/* Filtered Schools List */}
        <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto pr-1">
          {filteredSchools.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <SchoolIcon className="w-8 h-8 mx-auto text-slate-300" />
              <p className="text-xs font-medium">ရှာဖွေမှုနှင့် ကိုက်ညီသော ကျောင်း မတွေ့ရှိပါ</p>
            </div>
          ) : (
            filteredSchools.map(school => (<DashboardSchoolRow key={school.id} school={school} />))
          )}
        </div>
      </section>
    </div>
  );
}
