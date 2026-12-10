// v24.17 (Visitor Tracking + Admin Data Tab): admin-only tab with three
// sections — (a) visitor stats from the `page_views` collection,
// (b) a unified accounts list reusing the admins + schools Admin.tsx
// already fetched (NO new Firestore reads for this section), and
// (c) the Offline Cache panel (implemented by another agent — this file
// only imports and renders it).
//
// Honesty rules: every number says what window it covers; a failed read
// shows an error, never a fake 0; a capped fetch (exactly the 1000-doc
// limit) is labelled as capped, never presented as a full total. No
// country, no IP, no email-per-visit, no per-visitor detail anywhere —
// visits are counted per session per day with no personal data.
import { useEffect, useMemo, useState } from 'react';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { AdminUser, School } from '../../types';
import { BarChart3, Download, Users, HardDrive } from 'lucide-react';
// v24.17: OfflineCachePanel is created by another agent — this import
// intentionally fails tsc until that file lands (coordinator integrates).
import OfflineCachePanel from './OfflineCachePanel';

const PAGE_VIEWS_LIMIT = 1000;
const STATS_WINDOW_DAYS = 90;
const DAILY_WINDOW_DAYS = 30;

interface PageViewDoc {
  id: string;
  sessionId?: string;
  date?: string; // 'YYYY-MM-DD' (local date)
  ts?: string; // ISO string
  path?: string;
  device?: 'mobile' | 'desktop' | string;
}

interface AccountRow {
  // v24.17 follow-up (V-D1): uid is the dedup fallback (email first) —
  // a person holding both an admin and a school account appears once.
  uid: string;
  name: string;
  role: 'Admin' | 'Moderator' | 'ကျောင်း';
  roleOrder: number;
  email: string;
  school: string;
  phone: string;
}

function localDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

/** Small CSV download helper — same Blob + createObjectURL + <a>.click()
 * pattern as AdminBackupTab's JSON export (AdminBackupTab.tsx:101-106).
 * The app has no shared CSV helper; both exports in this tab use this. */
function downloadCsv(filename: string, header: string[], rows: string[][]): void {
  const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [header.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))];
  // \uFEFF (BOM) so Myanmar text opens correctly in Excel.
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminDataTab({
  admins,
  schools,
}: {
  admins: AdminUser[];
  schools: School[];
}) {
  // ---- (a) Visitor stats ----
  const [views, setViews] = useState<PageViewDoc[]>([]);
  const [loadingViews, setLoadingViews] = useState(true);
  const [viewsError, setViewsError] = useState(false);
  const [capped, setCapped] = useState(false);

  const fetchViews = async () => {
    setLoadingViews(true);
    setViewsError(false);
    try {
      const q = query(
        collection(db, 'page_views'),
        orderBy('ts', 'desc'),
        limit(PAGE_VIEWS_LIMIT)
      );
      const s = await getDocs(q);
      setCapped(s.docs.length === PAGE_VIEWS_LIMIT);
      setViews(s.docs.map((d) => ({ id: d.id, ...d.data() })) as PageViewDoc[]);
    } catch (e) {
      console.error(e);
      setViewsError(true);
    } finally {
      setLoadingViews(false);
    }
  };

  useEffect(() => {
    fetchViews();
  }, []);

  const stats = useMemo(() => {
    const now = new Date();
    const today = localDateString(now);
    const cutoff = localDateString(addDays(now, -(STATS_WINDOW_DAYS - 1)));
    const weekCutoff = localDateString(addDays(now, -6));
    const monthPrefix = today.slice(0, 7); // 'YYYY-MM'
    // Only the last 90 days count — older docs (if any slip past the
    // 1000-doc limit window) are excluded from every number below, and so
    // are future-dated docs (a direct API write with tomorrow's date must
    // not inflate the totals).
    const inWindow = views.filter((v) => v.date && v.date >= cutoff && v.date <= today);
    const total = inWindow.length;
    const todayCount = inWindow.filter((v) => v.date === today).length;
    const weekCount = inWindow.filter((v) => v.date && v.date >= weekCutoff).length;
    const monthCount = inWindow.filter((v) => v.date && v.date.startsWith(monthPrefix)).length;
    const mobile = inWindow.filter((v) => v.device === 'mobile').length;
    const desktop = inWindow.filter((v) => v.device === 'desktop').length;
    const mobilePct = total > 0 ? Math.round((mobile / total) * 100) : 0;
    const desktopPct = total > 0 ? Math.round((desktop / total) * 100) : 0;
    // Peak hour (local hour 0–23 with the most visits, from ts).
    const hourCounts = new Array<number>(24).fill(0);
    for (const v of inWindow) {
      if (!v.ts) continue;
      const h = new Date(v.ts).getHours();
      if (Number.isFinite(h) && h >= 0 && h < 24) hourCounts[h]++;
    }
    let peakHour: number | null = null;
    let peakCount = 0;
    hourCounts.forEach((c, h) => {
      if (c > peakCount) {
        peakCount = c;
        peakHour = h;
      }
    });
    // Daily counts for the last 30 days (days with no visits show 0 —
    // honest zeros inside the labelled window, not missing data).
    const daily: { date: string; count: number }[] = [];
    for (let i = DAILY_WINDOW_DAYS - 1; i >= 0; i--) {
      const date = localDateString(addDays(now, -i));
      daily.push({
        date,
        count: inWindow.filter((v) => v.date === date).length,
      });
    }
    const maxDaily = Math.max(0, ...daily.map((d) => d.count));
    return {
      total,
      todayCount,
      weekCount,
      monthCount,
      mobile,
      desktop,
      mobilePct,
      desktopPct,
      peakHour,
      peakCount,
      daily,
      maxDaily,
      cutoff,
      today,
    };
  }, [views]);

  const exportDailyCsv = () => {
    downloadCsv(
      `ssspsinfo-visits-daily-${stats.today}.csv`,
      ['date', 'visits'],
      stats.daily.map((d) => [d.date, String(d.count)])
    );
  };

  // ---- (b) Unified accounts list (no new reads — props only) ----
  const accountRows = useMemo<AccountRow[]>(() => {
    const rows: AccountRow[] = [];
    // v24.17 follow-up (V-D1): a person holding both an admin and a school
    // account appears once, as the admin row (admins are added first).
    // Dedup key: normalized email first (the account identity), falling
    // back to uid; rows with neither are never deduped.
    const seen = new Set<string>();
    const keyFor = (email: string, uid: string): string | null => {
      const e = email.trim().toLowerCase();
      if (e && e !== '—' && e.includes('@')) return `e:${e}`;
      if (uid) return `u:${uid}`;
      return null;
    };
    const addRow = (row: AccountRow): void => {
      const key = keyFor(row.email, row.uid);
      if (key) {
        if (seen.has(key)) return;
        seen.add(key);
      }
      rows.push(row);
    };
    for (const a of admins) {
      addRow({
        uid: a.id || '',
        name: a.name || a.email || '—',
        role: a.role === 'admin' ? 'Admin' : 'Moderator',
        roleOrder: a.role === 'admin' ? 0 : 1,
        email: a.email || '—',
        school: '—',
        phone: a.phone || a.phones?.[0] || '',
      });
    }
    // School accounts = schools with an account (authUid or accountEmail
    // — same rule as AdminAccountsTab.tsx:191, which shows the account
    // badge when either is present). A legacy email-only account that
    // has not adopted its authUid yet still counts as an account holder.
    for (const s of schools) {
      if (!s.authUid && !s.accountEmail) continue;
      addRow({
        uid: s.authUid || '',
        name: s.name || '—',
        role: 'ကျောင်း',
        roleOrder: 2,
        email: s.accountEmail || '—',
        school: s.name || '—',
        phone: s.schoolPhone || s.schoolPhones?.[0] || '',
      });
    }
    rows.sort(
      (x, y) => x.roleOrder - y.roleOrder || x.name.localeCompare(y.name, 'my')
    );
    return rows;
  }, [admins, schools]);

  const exportAccountsCsv = () => {
    downloadCsv(
      `ssspsinfo-accounts-${stats.today}.csv`,
      ['name', 'role', 'email', 'school', 'phone'],
      accountRows.map((r) => [r.name, r.role, r.email, r.school, r.phone])
    );
  };

  const statCard = (label: string, value: string, sub: string) => (
    <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3">
      <p className="text-xs font-bold text-slate-500">{label}</p>
      <p className="text-2xl font-black text-slate-900 mt-1">{value}</p>
      <p className="text-xs text-slate-500 mt-0.5">{sub}</p>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-sky-600" /> ဒေတာ
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          လာရောက်ကြည့်ရှုမှု စာရင်းအင်း၊ အကောင့်အားလုံးနှင့် အော့ဖ်လိုင်း သိမ်းဆည်းမှု (Offline Cache)။
        </p>
      </div>

      {/* ---- (a) Visitor stats ---- */}
      <section className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-extrabold text-base text-slate-900">
            လာရောက်ကြည့်ရှုမှု (Visitor Stats)
          </h3>
          <button
            onClick={exportDailyCsv}
            disabled={loadingViews || viewsError}
            className="bg-sky-900 hover:bg-sky-800 disabled:opacity-50 text-white px-3 py-2 rounded-xl text-sm font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" /> နေ့စဉ် CSV ထုတ်ယူမည်
          </button>
        </div>
        <p className="text-xs text-slate-500">
          လာရောက်မှုကို session တစ်ခုလျှင် တစ်နေ့တစ်ကြိမ်သာ ရေတွက်ပါသည် —
          ကိုယ်ရေးအချက်အလက် (IP၊ အီးမေးလ်၊ နာမည်) လုံးဝမသိမ်းပါ။ နိုင်ငံ၊ IP
          သို့မဟုတ် တစ်ဦးချင်းအသေးစိတ် မပြပါ။
        </p>

        {loadingViews && (
          <p className="text-sm font-semibold text-slate-500 py-6 text-center">
            စာရင်းအင်း ဆွဲယူနေပါသည်…
          </p>
        )}
        {!loadingViews && viewsError && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
            <p className="text-sm font-bold text-rose-800">
              လာရောက်မှု စာရင်းကို ဖတ်၍မရပါ — 0 ဟု ပြမထားပါ။
            </p>
            <p className="text-xs text-rose-700 mt-1">
              ဤစာရင်းကို Admin သာ ဖတ်နိုင်ပါသည်။ Firestore rules
              မထုတ်ဝေရသေးလျှင် ဖတ်၍မရပါ — rules ထုတ်ဝေပြီးမှ ပြန်စမ်းပါ။
            </p>
            <button
              onClick={fetchViews}
              className="mt-2 bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
            >
              ပြန်စမ်းမည်
            </button>
          </div>
        )}
        {!loadingViews && !viewsError && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {statCard(
                'စုစုပေါင်း လာရောက်မှု',
                String(stats.total),
                `နောက်ဆုံး ရက် ${STATS_WINDOW_DAYS} အတွင်း (${stats.cutoff} — ${stats.today})`
              )}
              {statCard('ယနေ့', String(stats.todayCount), stats.today)}
              {statCard('ပြီးခဲ့သော ၇ ရက်', String(stats.weekCount), 'နောက်ဆုံး ၇ ရက်')}
              {statCard('ယခုလ', String(stats.monthCount), `${stats.today.slice(0, 7)} (လ၏ ပထမနေ့မှစ)`)}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3">
                <p className="text-xs font-bold text-slate-500">စက်ပစ္စည်း အမျိုးအစား</p>
                <p className="text-sm font-bold text-slate-900 mt-2">
                  မိုဘိုင်း {stats.mobile} ကြိမ် ({stats.mobilePct}%) · ကွန်ပျူတာ{' '}
                  {stats.desktop} ကြိမ် ({stats.desktopPct}%)
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  နောက်ဆုံး ရက် {STATS_WINDOW_DAYS} အတွင်း · စုစုပေါင်း {stats.total} ကြိမ်
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3">
                <p className="text-xs font-bold text-slate-500">အများဆုံး လာချိန် (Peak Hour)</p>
                <p className="text-sm font-bold text-slate-900 mt-2">
                  {stats.peakHour !== null
                    ? `${String(stats.peakHour).padStart(2, '0')}:00 – ${String(stats.peakHour).padStart(2, '0')}:59 (${stats.peakCount} ကြိမ်)`
                    : 'လာရောက်မှု မရှိသေးပါ'}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  နောက်ဆုံး ရက် {STATS_WINDOW_DAYS} အတွင်း
                </p>
              </div>
            </div>
            {capped && (
              <p className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                သတိပြုရန် — စာရင်းကို အများဆုံး {PAGE_VIEWS_LIMIT} ခုသာ
                ဆွဲယူထားပါသည်။ အထက်ပါ ကိန်းဂဏန်းများသည် ကန့်သတ်ထားသော
                အပိုင်းအတွင်းကသာ ဖြစ်ပြီး စုစုပေါင်း အပြည့်အစုံ မဟုတ်ပါ။
              </p>
            )}
            <div>
              <p className="text-sm font-bold text-slate-800 mb-2">
                နေ့စဉ် လာရောက်မှု — နောက်ဆုံး ရက် {DAILY_WINDOW_DAYS}
              </p>
              <ul className="space-y-1">
                {stats.daily.map((d) => (
                  <li key={d.date} className="flex items-center gap-3 text-sm">
                    <span className="w-24 shrink-0 font-semibold text-slate-600">
                      {d.date}
                    </span>
                    <span
                      className="h-4 rounded bg-sky-500 min-w-[2px]"
                      style={{
                        width: `${stats.maxDaily > 0 ? Math.max(2, (d.count / stats.maxDaily) * 100) : 2}%`,
                      }}
                    />
                    <span className="font-bold text-slate-900">{d.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </section>

      {/* ---- (b) Accounts list (props only, no new reads) ---- */}
      <section className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-sky-600" /> အကောင့်များ ({accountRows.length})
          </h3>
          <button
            onClick={exportAccountsCsv}
            className="bg-sky-900 hover:bg-sky-800 text-white px-3 py-2 rounded-xl text-sm font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" /> CSV ထုတ်ယူမည်
          </button>
        </div>
        <p className="text-xs text-slate-500">
          Admin / Moderator များနှင့် ကျောင်းအကောင့်များ (အကောင့်ရှိသော
          ကျောင်းများ) ကို တစ်နေရာတည်းတွင် စုပြထားပါသည်။ ဤစာရင်းအတွက်
          Firestore ဖတ်ရှုမှု အသစ် မရှိပါ — Admin စာမျက်နှာ ဆွဲယူပြီးသား
          ဒေတာကိုသာ သုံးပါသည်။
        </p>
        {accountRows.length === 0 ? (
          <p className="text-sm font-semibold text-slate-500 py-4 text-center">
            အကောင့် မရှိသေးပါ
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm bg-white rounded-xl overflow-hidden border border-slate-200">
              <thead>
                <tr className="bg-slate-100 text-left">
                  <th className="px-3 py-2 font-bold text-slate-700">အမည်</th>
                  <th className="px-3 py-2 font-bold text-slate-700">အခန်းကဏ္ဍ</th>
                  <th className="px-3 py-2 font-bold text-slate-700">အီးမေးလ်</th>
                  <th className="px-3 py-2 font-bold text-slate-700">ကျောင်း</th>
                  <th className="px-3 py-2 font-bold text-slate-700">ဖုန်း</th>
                </tr>
              </thead>
              <tbody>
                {accountRows.map((r, i) => (
                  <tr key={`${r.role}-${r.email}-${i}`} className="border-t border-slate-100">
                    <td className="px-3 py-2 font-semibold text-slate-900">{r.name}</td>
                    <td className="px-3 py-2 text-slate-700">{r.role}</td>
                    <td className="px-3 py-2 text-slate-700 break-all">{r.email}</td>
                    <td className="px-3 py-2 text-slate-700">{r.school}</td>
                    <td className="px-3 py-2 text-slate-700">{r.phone || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ---- (c) Offline Cache panel (other agent's component) ---- */}
      <section className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4">
        <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
          <HardDrive className="w-5 h-5 text-sky-600" /> အော့ဖ်လိုင်း သိမ်းဆည်းမှု
          (Offline Cache)
        </h3>
        <OfflineCachePanel />
      </section>
    </div>
  );
}
