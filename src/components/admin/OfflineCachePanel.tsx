import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, HardDrive, RefreshCw, RotateCcw, Trash2, WifiOff } from 'lucide-react';
import {
  useData,
  CACHE_KEY,
  CACHE_TIMESTAMP_KEY,
  LEVELS_CACHE_KEY,
} from '../../context/DataContext';
import { formatMyanmarDateTime } from '../../lib/myanmarDate';
import { toMyanmarDigits } from '../../lib/myanmarDigits';
import { toBurmeseNumber } from '../../lib/phoneUtils';
import { confirmDialog } from '../ConfirmModal';

// v24.17 Offline Cache panel — every number here is MEASURED live from
// localStorage on demand (re-read after refresh / clear, never a stale
// snapshot). What it deliberately does NOT show: the Firestore persistence
// (IndexedDB) size — it cannot be measured from inside the app, so it is
// not shown and not invented; only the localStorage cache is reported,
// labelled as such.
interface CacheMeasurement {
  mainPresent: boolean;
  mainCorrupt: boolean;
  mainBytes: number;
  mainSchools: number;
  mainAnnouncements: number;
  mainAssociations: number;
  levelsPresent: boolean;
  levelsCorrupt: boolean;
  levelsBytes: number;
  levelsCount: number;
  lastSync: number | null;
  // v24.17 follow-up (N4): whether the stored timestamp key exists at
  // all — after a cache clear it does not, and the display must not fall
  // back to the in-memory lastSyncTime then.
  timestampPresent: boolean;
  measuredAt: number;
}

// Byte size = UTF-8 byte length of the stored JSON string (TextEncoder).
function byteLength(s: string): number {
  return new TextEncoder().encode(s).length;
}

function countArray(value: unknown): number {
  return Array.isArray(value) ? value.length : 0;
}

function measureCache(): CacheMeasurement {
  const result: CacheMeasurement = {
    mainPresent: false,
    mainCorrupt: false,
    mainBytes: 0,
    mainSchools: 0,
    mainAnnouncements: 0,
    mainAssociations: 0,
    levelsPresent: false,
    levelsCorrupt: false,
    levelsBytes: 0,
    levelsCount: 0,
    lastSync: null,
    timestampPresent: false,
    measuredAt: Date.now(),
  };
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      result.mainPresent = true;
      result.mainBytes = byteLength(raw);
      try {
        const parsed = JSON.parse(raw);
        // v24.17 follow-up (N5): valid JSON of the wrong shape (e.g. "x"
        // or []) parses fine but is not a cache payload — flag it corrupt
        // instead of showing "0 ခု". Expected shape: a plain object whose
        // schools/announcements/associations keys, when present, are arrays.
        const isPayloadObject =
          typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed);
        const badShape =
          !isPayloadObject ||
          ('schools' in parsed && !Array.isArray(parsed.schools)) ||
          ('announcements' in parsed && !Array.isArray(parsed.announcements)) ||
          ('associations' in parsed && !Array.isArray(parsed.associations));
        if (badShape) {
          result.mainCorrupt = true;
        } else {
          result.mainSchools = countArray(parsed.schools);
          result.mainAnnouncements = countArray(parsed.announcements);
          result.mainAssociations = countArray(parsed.associations);
        }
      } catch {
        result.mainCorrupt = true;
      }
    }
  } catch {
    // localStorage unreadable — report as no cache, never crash.
  }
  try {
    const rawLevels = localStorage.getItem(LEVELS_CACHE_KEY);
    if (rawLevels) {
      result.levelsPresent = true;
      result.levelsBytes = byteLength(rawLevels);
      try {
        const parsedLevels = JSON.parse(rawLevels);
        // v24.17 follow-up (N5): the levels payload must be an array — a
        // parsed non-array (e.g. "x") is corruption, not "0 ခု".
        if (!Array.isArray(parsedLevels)) {
          result.levelsCorrupt = true;
        } else {
          result.levelsCount = countArray(parsedLevels);
        }
      } catch {
        result.levelsCorrupt = true;
      }
    }
  } catch {
    // As above — report as no cache.
  }
  try {
    const tsRaw = localStorage.getItem(CACHE_TIMESTAMP_KEY);
    // v24.17 follow-up (N4): remember whether the timestamp key exists.
    // After a cache clear it does not; the display must not fall back to
    // the in-memory lastSyncTime then (it still holds the pre-clear time).
    result.timestampPresent = tsRaw !== null;
    if (tsRaw) {
      const ts = parseInt(tsRaw, 10);
      if (!isNaN(ts) && ts > 0) result.lastSync = ts;
    }
  } catch {
    // Timestamp unreadable — leave null ('မရှိသေးပါ').
  }
  return result;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${toBurmeseNumber(bytes)} B`;
  return `${toMyanmarDigits((bytes / 1024).toFixed(1))} KB`;
}

export default function OfflineCachePanel() {
  const {
    syncData,
    isSyncing,
    lastSyncTime,
    isOffline,
    loadError,
    schools,
    announcements,
    associations,
    schoolLevels,
  } = useData();
  const [measured, setMeasured] = useState<CacheMeasurement>(() => measureCache());
  const [isClearing, setIsClearing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const reMeasure = useCallback(() => {
    setMeasured(measureCache());
  }, []);

  // A snapshot / refresh writes the cache (lastSyncTime moves) — re-read
  // localStorage so the numbers track the real stored payload.
  useEffect(() => {
    reMeasure();
  }, [lastSyncTime, reMeasure]);

  const handleRefresh = async () => {
    setNotice(null);
    await syncData(true);
    reMeasure();
  };

  const handleClear = async () => {
    const ok = await confirmDialog(
      'Offline cache (localStorage) ကို ရှင်းပါမည်။ မျက်နှာပြင်ပေါ်က ဒေတာများ မပျောက်ပါ — Firestore မှ အသစ် ပြန်ဆွဲပါမည်။ သေချာပါသလား?'
    );
    if (!ok) return;
    setIsClearing(true);
    setNotice(null);
    try {
      localStorage.removeItem(CACHE_KEY);
      localStorage.removeItem(LEVELS_CACHE_KEY);
      localStorage.removeItem(CACHE_TIMESTAMP_KEY);
    } catch {
      // Key removal failing must not block the re-fetch below.
    }
    // In-memory state is untouched, so the app never goes blank; re-fetch
    // in the background to rebuild the cache (syncData toasts its own
    // success / failure when forced).
    await syncData(true);
    reMeasure();
    setIsClearing(false);
    setNotice('Cache ရှင်းပြီးပါပြီ။');
  };

  const cachedTotal =
    measured.mainSchools + measured.mainAnnouncements + measured.mainAssociations;
  const hasAnyCache = measured.mainPresent && cachedTotal > 0;

  const statusBanner = loadError ? (
    <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-800">
      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
      <span>
        <strong>ဒေတာ ဖတ်မရပါ</strong> — ပြထားသော ဒေတာသည် Cache မှ ဖြစ်နိုင်သည်။
        Sync ပြန်လုပ်ကြည့်ပါ။
      </span>
    </div>
  ) : isOffline ? (
    <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">
      <WifiOff className="w-4 h-4 shrink-0 mt-0.5" />
      <span>
        <strong>Offline</strong> —{' '}
        {hasAnyCache
          ? 'Cache ထဲက ဒေတာဖြင့် ပြနေသည်။'
          : 'Cache မရှိသေးပါ — ဒေတာ ပြနိုင်မည် မဟုတ်ပါ။'}
      </span>
    </div>
  ) : (
    <div className="flex items-start gap-2 bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-800">
      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
      <span>
        <strong>Online</strong> — ဒေတာ အသစ် ရနေသည်။ အောက်ပါ အရေအတွက်များသည်
        localStorage cache ထဲက တိုင်းတာထားသော အမှန်တန်ဖိုးများဖြစ်သည်။
      </span>
    </div>
  );

  const rows: Array<{ label: string; cached: string; live: string; present: boolean }> = [
    {
      label: 'ကျောင်း',
      cached: measured.mainCorrupt ? '—' : toBurmeseNumber(measured.mainSchools),
      live: toBurmeseNumber(schools.length),
      present: measured.mainPresent,
    },
    {
      label: 'ကြေညာချက်',
      cached: measured.mainCorrupt ? '—' : toBurmeseNumber(measured.mainAnnouncements),
      live: toBurmeseNumber(announcements.length),
      present: measured.mainPresent,
    },
    {
      label: 'အသင်းအဖွဲ့',
      cached: measured.mainCorrupt ? '—' : toBurmeseNumber(measured.mainAssociations),
      live: toBurmeseNumber(associations.length),
      present: measured.mainPresent,
    },
    {
      label: 'ကျောင်းအဆင့်',
      cached: measured.levelsCorrupt ? '—' : toBurmeseNumber(measured.levelsCount),
      live: toBurmeseNumber(schoolLevels.length),
      present: measured.levelsPresent,
    },
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
      {statusBanner}

      {(measured.mainCorrupt || measured.levelsCorrupt) && (
        <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-800">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            <strong>Cache ဖိုင် ပျက်နေသည်</strong> — သိမ်းထားသော ဒေတာ ဖတ်မရပါ။
            Sync ပြန်လုပ်ခြင်း (သို့) Cache ရှင်းပြီး ပြန်ဆွဲခြင်းဖြင့် ပြင်နိုင်သည်။
          </span>
        </div>
      )}

      {/* Measured counts: cached payload vs what the screen is showing now. */}
      <div>
        <div className="grid grid-cols-3 gap-2 pb-1 text-[11px] font-bold text-slate-500 border-b border-slate-100">
          <span>အမျိုးအစား</span>
          <span className="text-right">Cache ထဲ</span>
          <span className="text-right">လက်ရှိ ပြနေသည်</span>
        </div>
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid grid-cols-3 gap-2 py-2 text-sm border-b border-slate-100 last:border-b-0"
          >
            <span className="font-semibold text-slate-800">{row.label}</span>
            <span className="text-right text-slate-700">
              {row.present ? `${row.cached} ခု` : 'မရှိသေးပါ'}
            </span>
            <span className="text-right text-slate-700">{row.live} ခု</span>
          </div>
        ))}
      </div>

      {/* Measured sizes + last sync (from the stored timestamp key). */}
      <div className="space-y-1.5 text-sm text-slate-700">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 font-semibold text-slate-800">
            <HardDrive className="w-4 h-4 text-sky-600" /> ဒေတာ Cache အရွယ်အစား
          </span>
          <span>{measured.mainPresent ? formatBytes(measured.mainBytes) : 'မရှိသေးပါ'}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-slate-800">ကျောင်းအဆင့် Cache အရွယ်အစား</span>
          <span>{measured.levelsPresent ? formatBytes(measured.levelsBytes) : 'မရှိသေးပါ'}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-slate-800">နောက်ဆုံး Sync</span>
          <span>
            {measured.lastSync
              ? formatMyanmarDateTime(new Date(measured.lastSync))
              : measured.timestampPresent && lastSyncTime
                ? formatMyanmarDateTime(new Date(lastSyncTime))
                : 'မရှိသေးပါ'}
          </span>
        </div>
        <p className="text-[11px] text-slate-500 pt-1">
          တိုင်းတာချိန် —{' '}
          {formatMyanmarDateTime(new Date(measured.measuredAt))}။ Firestore persistence
          (IndexedDB) အရွယ်အစားကို app ထဲက တိုင်းမရပါ — ဒီမှာ localStorage cache
          သာပြထားသည်။
        </p>
      </div>

      {notice && (
        <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
          {notice}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleRefresh}
          disabled={isSyncing || isClearing}
          className="min-h-[40px] px-4 inline-flex items-center justify-center gap-2 bg-sky-600 hover:bg-sky-700 disabled:bg-sky-300 text-white text-sm font-bold rounded-lg transition cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
          {isSyncing ? 'စစ်ဆေးနေဆဲ...' : 'Sync ပြန်လုပ်မည်'}
        </button>
        <button
          type="button"
          onClick={handleClear}
          disabled={isSyncing || isClearing}
          className="min-h-[40px] px-4 inline-flex items-center justify-center gap-2 bg-white hover:bg-rose-50 disabled:bg-slate-100 text-rose-700 border border-rose-300 text-sm font-bold rounded-lg transition cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          {isClearing ? 'ရှင်းနေဆဲ...' : 'Cache ရှင်းမည်'}
        </button>
        <button
          type="button"
          onClick={reMeasure}
          className="min-h-[40px] px-4 inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-bold rounded-lg transition cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          ပြန်တိုင်းမည်
        </button>
      </div>
    </div>
  );
}
