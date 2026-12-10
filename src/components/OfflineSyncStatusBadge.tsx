import React from 'react';
import { useData, CACHE_KEY } from '../context/DataContext';
import { RefreshCw, WifiOff, CloudOff, AlertTriangle } from 'lucide-react';

// v24.17: the badge used to say 'Synced' whenever the browser was online
// and not syncing — even while loadError was set (a failed refresh, stale
// cache on screen) — and 'Offline Sync (Cache)' even when no cache existed
// at all. It now reads loadError and checks localStorage for a real cache
// payload, so the label matches what the user is actually seeing.
// Mounted in the Layout header (compact, icon-only on phones).
// v24.17 follow-up (N1/N2): the compact variant now distinguishes the two
// offline states (cached vs empty) with its own icon + colour + label, and
// shows 'Syncing...' while the first load is still in flight (loading),
// instead of claiming 'Synced' before any data arrives.
function readHasOfflineCache(): boolean {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    const total =
      (Array.isArray(parsed?.schools) ? parsed.schools.length : 0) +
      (Array.isArray(parsed?.announcements) ? parsed.announcements.length : 0) +
      (Array.isArray(parsed?.associations) ? parsed.associations.length : 0);
    return total > 0;
  } catch {
    return false;
  }
}

export const OfflineSyncStatusBadge: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isOffline, isSyncing, lastSyncTime, loadError, loading, syncData } = useData();
  const hasCache = readHasOfflineCache();

  const handleManualSync = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    syncData(true);
  };

  const formatLastSync = (ts: number | null) => {
    if (!ts) return 'အသစ်စတင်ဆဲ';
    const diffSec = Math.floor((Date.now() - ts) / 1000);
    if (diffSec < 60) return 'ခုနလေးတင်';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} မိနစ်ခန့်က`;
    const diffHours = Math.floor(diffMin / 60);
    return `${diffHours} နာရီခန့်က`;
  };

  // Priority: a failed read beats 'online' — never claim Synced while the
  // data on screen is stale cache from a failed refresh.
  // v24.17 follow-up (N2): `loading` (first load, no snapshot yet) is not
  // 'ready' — show Syncing until data actually arrives. Offline wins over
  // loading: with no network there is nothing to wait for, so the honest
  // offline state (cached / empty) is shown instead.
  const status: 'error' | 'offline-cached' | 'offline-empty' | 'syncing' | 'ready' = loadError
    ? 'error'
    : isSyncing || (loading && !isOffline)
      ? 'syncing'
      : isOffline
        ? hasCache
          ? 'offline-cached'
          : 'offline-empty'
        : 'ready';
  // The icon spins whenever a sync is in flight — including the first
  // load (loading), not only a manual sync (isSyncing).
  const spinning = isSyncing || (loading && !isOffline);

  if (compact) {
    // v24.17 follow-up (N1): the two offline states must be tellable apart
    // at a glance on a phone (icon-only below md) — cached is amber WifiOff
    // ('Offline · Cache'), empty is rose CloudOff ('Offline · မရှိ'). The
    // text label differs too, on md and up.
    return (
      <button
        type="button"
        onClick={handleManualSync}
        disabled={isSyncing}
        title={
          status === 'error'
            ? `ဒေတာ ဖတ်မရပါ — ပြန်စမ်းကြည့်ပါ (နောက်ဆုံး Sync: ${formatLastSync(lastSyncTime)})`
            : status === 'syncing'
              ? `Sync လုပ်နေသည်… (နောက်ဆုံး Sync: ${formatLastSync(lastSyncTime)})`
              : `Offline Sync အခြေအနေ: ${status === 'offline-cached' ? 'Offline — Cache ဖြင့် ပြနေသည်' : status === 'offline-empty' ? 'Offline — Cache မရှိသေးပါ' : 'Online Sync'} (နောက်ဆုံး Sync: ${formatLastSync(lastSyncTime)})`
        }
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm font-semibold border transition cursor-pointer select-none ${
          status === 'error'
            ? 'bg-rose-50 text-rose-900 border-rose-300 hover:bg-rose-100'
            : status === 'offline-empty'
              ? 'bg-rose-50 text-rose-900 border-rose-300 hover:bg-rose-100'
              : status === 'offline-cached'
                ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
        }`}
      >
        {status === 'error' ? (
          <AlertTriangle className="w-3.5 h-3.5 text-rose-700 shrink-0" />
        ) : status === 'offline-cached' ? (
          <WifiOff className="w-3.5 h-3.5 text-amber-700 shrink-0" />
        ) : status === 'offline-empty' ? (
          <CloudOff className="w-3.5 h-3.5 text-rose-700 shrink-0" />
        ) : (
          <RefreshCw className={`w-3.5 h-3.5 text-emerald-700 shrink-0 ${spinning ? 'animate-spin' : ''}`} />
        )}
        <span className="hidden md:inline">
          {status === 'error'
            ? 'ဖတ်မရပါ'
            : status === 'offline-cached'
              ? 'Offline · Cache'
              : status === 'offline-empty'
                ? 'Offline · မရှိ'
                : status === 'syncing'
                  ? 'Syncing...'
                  : 'Synced'}
        </span>
      </button>
    );
  }

  const label =
    status === 'error'
      ? 'ဒေတာ ဖတ်မရပါ — ပြန်စမ်းကြည့်ပါ'
      : status === 'offline-cached'
        ? 'Offline Sync (Cache)'
        : status === 'offline-empty'
          ? 'Offline — Cache မရှိသေးပါ'
          : 'Offline Sync အသင့်ရှိ';

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold shadow-2xs transition ${
        status === 'error'
          ? 'bg-rose-50 text-rose-950 border-rose-300'
          : status === 'offline-cached' || status === 'offline-empty'
            ? 'bg-amber-50 text-amber-950 border-amber-300'
            : 'bg-emerald-50/80 text-emerald-950 border-emerald-200'
      }`}
    >
      <div className="flex items-center gap-1.5">
        <span
          className={`w-2 h-2 rounded-full ${
            status === 'error'
              ? 'bg-rose-500 animate-pulse'
              : status === 'offline-cached' || status === 'offline-empty'
                ? 'bg-amber-500 animate-pulse'
                : 'bg-emerald-500'
          }`}
        />
        <span className="font-bold">{label}</span>
      </div>

      <span className="text-sm text-slate-500 hidden sm:inline">
        • {formatLastSync(lastSyncTime)}
      </span>

      <button
        type="button"
        onClick={handleManualSync}
        disabled={isSyncing}
        title="ဒေတာ အချက်အလက်များ အသစ်စစ်ဆေးရန် နှိပ်ပါ (Sync Now)"
        className="p-1 rounded-lg hover:bg-black/5 text-slate-600 hover:text-slate-900 transition cursor-pointer flex items-center gap-1 text-sm font-bold"
      >
        <RefreshCw className={`w-3 h-3 text-sky-700 ${isSyncing ? 'animate-spin' : ''}`} />
        <span className="hidden md:inline">{isSyncing ? 'စစ်ဆေးနေဆဲ...' : 'Sync လုပ်မည်'}</span>
      </button>
    </div>
  );
};
