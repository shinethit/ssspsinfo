import { useEffect, useMemo, useState, useDeferredValue } from 'react';
import { collection, getDocs, query, orderBy, limit, startAfter, type QueryDocumentSnapshot, type DocumentData } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { AuditLog } from '../../types';
import { parseStoredDate, formatMyanmarDateTime } from '../../lib/myanmarDate';
import { History } from 'lucide-react';

// v24.16 (C-6.2): one page of logs at a time — the old code fetched ALL
// logs with no limit, so a long history was slow and heavy.
const LOGS_PER_PAGE = 100;

export default function AdminAuditLogsTab() {
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [auditSearch, setAuditSearch] = useState('');
  // v24.19 (F14): the memo below runs on the deferred query; the input
  // stays bound to the raw query.
  const deferredAuditSearch = useDeferredValue(auditSearch);
  const [auditActionFilter, setAuditActionFilter] = useState<'all' | 'create' | 'update' | 'delete' | 'bulk_delete'>('all');
  const [auditSortBy, setAuditSortBy] = useState<'newest' | 'oldest'>('newest');
  // v24.16 (C-6.2): loading state — the list used to show "မှတ်တမ်း
  // မရှိသေးပါ" while still fetching, so loading looked like "no logs".
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lastDoc, setLastDoc] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);

  const fetchAuditLogs = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc'), limit(LOGS_PER_PAGE));
      const s = await getDocs(q);
      setAuditLogs(s.docs.map(d => ({ id: d.id, ...d.data() })) as AuditLog[]);
      setLastDoc(s.docs.length > 0 ? s.docs[s.docs.length - 1] : null);
      setHasMore(s.docs.length === LOGS_PER_PAGE);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const loadMoreLogs = async () => {
    if (!lastDoc || loadingMore) return;
    setLoadingMore(true);
    try {
      const q = query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc'), startAfter(lastDoc), limit(LOGS_PER_PAGE));
      const s = await getDocs(q);
      setAuditLogs(prev => [...prev, ...(s.docs.map(d => ({ id: d.id, ...d.data() })) as AuditLog[])]);
      setLastDoc(s.docs.length > 0 ? s.docs[s.docs.length - 1] : null);
      setHasMore(s.docs.length === LOGS_PER_PAGE);
    } catch (e) { console.error(e); } finally { setLoadingMore(false); }
  };

  useEffect(() => { fetchAuditLogs(); }, []);

  const filteredAuditLogs = useMemo(() => {
    const q = deferredAuditSearch.trim().toLowerCase();
    return auditLogs.filter(log => {
      const matchesSearch = !q || (log.adminEmail && log.adminEmail.toLowerCase().includes(q)) || (log.entityName && log.entityName.toLowerCase().includes(q)) || (log.details && log.details.toLowerCase().includes(q)) || (log.action && log.action.toLowerCase().includes(q)) || (log.entityType && log.entityType.toLowerCase().includes(q));
      const matchesAction = auditActionFilter === 'all' ? true : log.action === auditActionFilter;
      return matchesSearch && matchesAction;
    }).sort((a, b) => {
      const timeA = new Date(a.createdAt).getTime(); const timeB = new Date(b.createdAt).getTime();
      return auditSortBy === 'newest' ? timeB - timeA : timeA - timeB;
    });
  }, [auditLogs, deferredAuditSearch, auditActionFilter, auditSortBy]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden animate-in fade-in">
      <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2"><History className="w-5 h-5 text-sky-600" /> စနစ်အသုံးပြုမှု မှတ်တမ်းများ ({filteredAuditLogs.length})</h3>
        <div className="flex flex-wrap gap-2">
          <input value={auditSearch} onChange={e => setAuditSearch(e.target.value)} placeholder="မှတ်တမ်း ရှာဖွေရန်..." className="min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none" />
          <select value={auditActionFilter} onChange={e => setAuditActionFilter(e.target.value as any)} className="min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none">
            <option value="all">လုပ်ဆောင်ချက် အားလုံး</option>
            <option value="create">အသစ်ထည့်သွင်းမှု (Create)</option>
            <option value="update">ပြင်ဆင်မှု (Update)</option>
            <option value="delete">ဖျက်ပစ်မှု (Delete)</option>
            {/* v24.16 (C-6.2): bulk_delete existed as a type but had no
                filter option, so bulk-delete logs could not be filtered. */}
            <option value="bulk_delete">အစုလိုက် ဖျက်မှု (Bulk Delete)</option>
          </select>
        </div>
      </div>
      <div className="divide-y divide-slate-100 max-h-[550px] overflow-y-auto">
        {loading ? (
          <div className="p-10 text-center text-slate-500 text-sm font-semibold">မှတ်တမ်းများ ဆွဲယူနေပါသည်...</div>
        ) : filteredAuditLogs.length === 0 ? (
          <div className="p-10 text-center text-slate-400">မှတ်တမ်း မရှိသေးပါ</div>
        ) : (
          filteredAuditLogs.map(log => (
            <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-extrabold text-slate-900">{log.entityName || log.entityType}</span>
                <span className="text-slate-600 ml-2">{log.details}</span>
                <p className="text-slate-400 mt-0.5">By: {log.adminEmail}</p>
              </div>
              {/* v24.16 (C-6.2): hardcoded Myanmar date-time — toLocaleString()
                  rendered English on the user's phone. */}
              <span className="text-slate-400 font-medium shrink-0">{(() => { const d = parseStoredDate(log.createdAt); return d ? formatMyanmarDateTime(d) : 'ရက်စွဲ မဖော်ပြထားပါ'; })()}</span>
            </div>
          ))
        )}
      </div>
      {/* v24.16 (C-6.2): only the first 100 logs load — more on demand. */}
      {!loading && hasMore && (
        <div className="p-4 border-t border-slate-100 text-center">
          <button onClick={loadMoreLogs} disabled={loadingMore} className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-5 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer disabled:opacity-50">
            {loadingMore ? 'ဆွဲယူနေပါသည်...' : 'နောက်ထပ် ပြရန်'}
          </button>
        </div>
      )}
    </div>
  );
}
