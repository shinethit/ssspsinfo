import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, getDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { SchoolUpdateRequest, DEFAULT_SCHOOL_LEVELS, getStudentRangeTier } from '../../types';
import { toast } from 'sonner';
import { confirmDialog } from '../../components/ConfirmModal';
import { CheckCircle2, XCircle, Clock, FileText, Check, X, MapPin, Trash2 } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { ZONE_FILTER_OPTIONS, isSchoolInZone } from '../../constants';
import { recordAuditLog } from '../../lib/audit';
import { parseStoredDate, formatMyanmarDate } from '../../lib/myanmarDate';
import { isPlausiblePhone } from '../../lib/phoneUtils';

// Field names the School Portal can request changes for, shown in Burmese.
const FIELD_LABELS: Record<string, string> = {
  name: 'ကျောင်းအမည်',
  level: 'ကျောင်းအဆင့်',
  studentRange: 'ကျောင်းသားဦးရေ Range',
  founderPhone: 'တည်ထောင်သူ ဖုန်း',
  adminPhone: 'စီမံအုပ်ချုပ်သူ ဖုန်း',
  contactPhone: 'တာဝန်ခံ (၁) ဖုန်း',
  contact2Phone: 'တာဝန်ခံ (၂) ဖုန်း',
};

// v24.15 (P5): only these fields may ever be written to a school doc by
// approving a request. A crafted request naming authUid / isAnnualFeePaid /
// feeAmount / accountEmail must be rejected, not applied.
// v24.16 (D-M4): the four phone fields stay here on purpose — phones are
// directly editable in the portal now, so NO NEW phone request can be
// created, but a phone request that is already pending must still be
// approvable (and its validation still applies).
const REQUESTABLE_FIELDS = new Set(['name', 'level', 'studentRange', 'founderPhone', 'adminPhone', 'contactPhone', 'contact2Phone']);
const PHONE_FIELDS = new Set(['founderPhone', 'adminPhone', 'contactPhone', 'contact2Phone']);

// v24.16 (D-S2): isPlausiblePhone moved to src/lib/phoneUtils.ts — the
// School Portal's save validation uses the same shared rule now.

export default function AdminRequestsManager() {
  const [requests, setRequests] = useState<SchoolUpdateRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { updateSchool, schools, schoolLevels } = useData();
  const [zoneFilter, setZoneFilter] = useState<string>('all');
  // v24.16 (C-8.1): pending/approved/rejected used to be mixed together,
  // newest first — decided requests buried the pending ones. Pending-only
  // is the default, since pending is the admin's actual work.
  const [statusFilter, setStatusFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  // v24.16 (D-S4): the request being rejected + the reason — the reject
  // flow now asks for a short reason, stored on the request so the school
  // can see why in its portal list.
  const [rejectingReq, setRejectingReq] = useState<SchoolUpdateRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // v24.15 (P5): levels a request may set — the admin-configured levels,
  // plus the built-in defaults (a legacy level in either list is known).
  const knownLevels = new Set([
    ...schoolLevels.map(l => l.name),
    ...DEFAULT_SCHOOL_LEVELS,
  ]);

  // v24.15 (P5): validate every change BEFORE anything is written.
  // Returns a Burmese error message, or null when all changes are valid.
  const validateChanges = (changes: SchoolUpdateRequest['changes']): string | null => {
    for (const change of changes) {
      if (!REQUESTABLE_FIELDS.has(change.field)) {
        return `တောင်းဆိုထားသော အချက် (${change.field}) ကို အတည်ပြု၍မရပါ — ခွင့်ပြုထားသော အချက်သာ ဖြစ်ရပါမည်`;
      }
      const value = String(change.newValue ?? '').trim();
      if (!value) {
        return `တန်ဖိုး အလွတ်ဖြင့် အတည်ပြု၍မရပါ (${FIELD_LABELS[change.field] || change.field})`;
      }
      if (change.field === 'level' && !knownLevels.has(value)) {
        return `ကျောင်းအဆင့် "${value}" သည် သိရှိထားသော အဆင့် မဟုတ်ပါ`;
      }
      if (change.field === 'studentRange' && !getStudentRangeTier(value)) {
        return `ကျောင်းသားဦးရေ Range "${value}" သည် သိရှိထားသော Range မဟုတ်ပါ`;
      }
      if (PHONE_FIELDS.has(change.field) && !isPlausiblePhone(value)) {
        return `ဖုန်းနံပါတ် "${value}" သည် မှန်ကန်သော ဖုန်းနံပါတ် ပုံစံ မဟုတ်ပါ`;
      }
    }
    return null;
  };

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const snap = await getDocs(collection(db, 'school_update_requests'));
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as SchoolUpdateRequest));
      // Sort by newest first
      data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setRequests(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRequests(); }, []);

  const handleApprove = async (req: SchoolUpdateRequest) => {
    if (!(await confirmDialog('ဤပြင်ဆင်ချက်များကို အတည်ပြုပြီး ကျောင်းအချက်အလက်သို့ ထည့်သွင်းရန် သေချာပါသလား?'))) return;

    // v24.15 (P5): validate first — a crafted request naming authUid /
    // isAnnualFeePaid / feeAmount, an unknown level/tier, a bad phone, or
    // an empty value is rejected before anything is written.
    const validationError = validateChanges(req.changes);
    if (validationError) { toast.error(validationError); return; }

    let schoolUpdated = false;
    try {
      // v24.15 (P14): re-check the request is still pending AT approve
      // time, not just in the UI — two admins approving the same request
      // used to re-apply the values and duplicate the audit entry.
      const freshSnap = await getDoc(doc(db, 'school_update_requests', req.id));
      if (!freshSnap.exists() || (freshSnap.data() as any).status !== 'pending') {
        toast.error('ဤတောင်းဆိုမှုကို အခြား Admin က ဆုံးဖြတ်ပြီးပါပြီ');
        return;
      }

      // Build the update payload (only validated, requestable fields).
      const updates: Record<string, any> = {};
      req.changes.forEach(change => {
        updates[change.field] = change.newValue;
      });

      // 1. Update School
      await updateSchool(req.schoolId, updates);
      schoolUpdated = true;

      // 2. Mark request as approved
      try {
        await updateDoc(doc(db, 'school_update_requests', req.id), { status: 'approved' });
      } catch (statusErr) {
        // v24.15 (P14): the school WAS changed but the status write failed
        // — say the truth (not "အမှားဖြစ်ပွားပါသည်") and still write the
        // audit log, so the change is on record.
        toast.error('ကျောင်းအချက်အလက် ပြောင်းပြီးပါပြီ — အခြေအနေ မှတ်တမ်းတင်ရာတွင် အမှားဖြစ်ပါသည်');
        await recordAuditLog({ action: 'update', entityType: 'request', entityId: req.schoolId, entityName: req.schoolName, details: `ပြင်ဆင်ခွင့် တောင်းဆိုမှု အတည်ပြုခြင်း (${req.changes.map(c => FIELD_LABELS[c.field] || c.field).join(', ')}) — အခြေအနေ မှတ်တမ်းတင်မှု မအောင်မြင်` });
        return;
      }

      await recordAuditLog({ action: 'update', entityType: 'request', entityId: req.schoolId, entityName: req.schoolName, details: `ပြင်ဆင်ခွင့် တောင်းဆိုမှု အတည်ပြုခြင်း (${req.changes.map(c => FIELD_LABELS[c.field] || c.field).join(', ')})` });
      toast.success('အတည်ပြုပြီး ကျောင်းအချက်အလက် Update လုပ်ပြီးပါပြီ');
    } catch (err) {
      // Only report a generic approve failure when the school itself was
      // NOT changed — otherwise the message above already told the truth.
      if (!schoolUpdated) toast.error('အတည်ပြုရာတွင် အမှားဖြစ်ပွားပါသည်');
    } finally {
      // v24.15 (P14): refresh the list whatever happened, so a failed
      // approve can never be retried forever against a stale list.
      fetchRequests();
    }
  };

  // v24.16 (D-S4): rejecting opens a reason modal (handleConfirmReject)
  // instead of confirming silently — the school needs to know WHY, so it
  // can fix the value and ask again.
  const handleReject = (req: SchoolUpdateRequest) => {
    setRejectingReq(req);
    setRejectReason('');
  };

  const handleConfirmReject = async () => {
    if (!rejectingReq) return;
    const reason = rejectReason.trim();
    if (!reason) { toast.error('ပယ်ချရသည့် အကြောင်း ဖြည့်ပါ'); return; }
    try {
      await updateDoc(doc(db, 'school_update_requests', rejectingReq.id), { status: 'rejected', rejectReason: reason });
      await recordAuditLog({ action: 'update', entityType: 'request', entityId: rejectingReq.schoolId, entityName: rejectingReq.schoolName, details: `ပြင်ဆင်ခွင့် တောင်းဆိုမှု ပယ်ဖျက်ခြင်း — အကြောင်း: ${reason}` });
      toast.success('တောင်းဆိုချက်ကို ပယ်ဖျက်လိုက်ပါပြီ');
      setRejectingReq(null);
      setRejectReason('');
      fetchRequests();
    } catch (err) {
      toast.error('ပယ်ဖျက်ရာတွင် အမှားဖြစ်ပွားပါသည်');
    }
  };

  const handleDelete = async (id: string) => {
    if (!(await confirmDialog('မှတ်တမ်းကို ဖျက်ရန် သေချာပါသလား?'))) return;
    try {
      const target = requests.find(r => r.id === id);
      await deleteDoc(doc(db, 'school_update_requests', id));
      // v24.13 (A6): request delete had no audit log (approve/reject did).
      await recordAuditLog({ action: 'delete', entityType: 'request', entityId: target?.schoolId, entityName: target?.schoolName, details: 'ပြင်ဆင်ခွင့် တောင်းဆိုမှု မှတ်တမ်း ဖျက်ခြင်း' });
      toast.success('မှတ်တမ်း ဖျက်ပြီးပါပြီ');
    } catch (err) {
      toast.error('ဖျက်၍ မရပါ');
    }
    fetchRequests();
  };

  const getSchoolZone = (schoolId: string): string => {
    const sch = schools.find(s => s.id === schoolId);
    return sch?.zone || '';
  };

  const filteredRequests = requests.filter(req => {
    if (statusFilter !== 'all' && req.status !== statusFilter) return false;
    if (zoneFilter === 'all') return true;
    const schoolZone = getSchoolZone(req.schoolId);
    return isSchoolInZone(schoolZone, zoneFilter);
  });

  const statusFilterOptions: { value: 'pending' | 'approved' | 'rejected' | 'all'; label: string }[] = [
    { value: 'pending', label: 'စောင့်နေ' },
    { value: 'approved', label: 'အတည်ပြု' },
    { value: 'rejected', label: 'ပယ်ဖျက်' },
    { value: 'all', label: 'အားလုံး' },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2 mb-4">
          <FileText className="w-5 h-5 text-sky-600" /> ကျောင်းများ၏ အချက်အလက်ပြင်ဆင်ခွင့် တောင်းဆိုမှုများ
        </h3>

        <div className="mb-4 p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            အခြေအနေ အလိုက် စစ်ထုတ်ရန်:
          </div>
          <div className="flex flex-wrap gap-1.5">
            {statusFilterOptions.map(opt => {
              const count = opt.value === 'all'
                ? requests.length
                : requests.filter(r => r.status === opt.value).length;
              return (
                <button key={opt.value} type="button" onClick={() => setStatusFilter(opt.value)}
                  className={`min-h-[40px] px-2.5 py-2.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 border cursor-pointer ` +
                    (statusFilter === opt.value
                      ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100')}>
                  <span>{opt.label}</span>
                  <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center ` +
                    (statusFilter === opt.value ? 'bg-amber-500 text-white' : 'bg-white text-slate-500 border border-slate-200')}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mb-4 p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <MapPin className="w-3.5 h-3.5 text-indigo-600" />
            ဇုန် အလိုက် စစ်ထုတ်ရန်:
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ZONE_FILTER_OPTIONS.map(opt => {
              const count = opt.value === 'all'
                ? requests.length
                : requests.filter(r => isSchoolInZone(getSchoolZone(r.schoolId), opt.value)).length;
              return (
                <button key={opt.value} type="button" onClick={() => setZoneFilter(opt.value)}
                  className={`min-h-[40px] px-2.5 py-2.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 border cursor-pointer ` +
                    (zoneFilter === opt.value
                      ? 'bg-indigo-700 text-white border-indigo-700 shadow-xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100')}>
                  <span>{opt.label}</span>
                  <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center ` +
                    (zoneFilter === opt.value ? 'bg-indigo-500 text-white' : 'bg-white text-slate-500 border border-slate-200')}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="text-center py-10 text-slate-500">ဒေတာများ ဆွဲယူနေပါသည်...</div>
        ) : requests.length === 0 ? (
          <div className="text-center py-12 bg-slate-50 rounded-xl border border-slate-100">
            <CheckCircle2 className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="font-bold text-slate-600">တောင်းဆိုမှု မရှိသေးပါ</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredRequests.length === 0 ? (
              <div className="text-center py-8 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-sm font-bold text-slate-600">ဤစစ်ထုတ်မှုနှင့် ကိုက်ညီသော တောင်းဆိုမှု မရှိပါ</p>
              </div>
            ) : filteredRequests.map(req => (
              <div key={req.id} className={`border rounded-xl p-4 transition ${req.status === 'pending' ? 'border-amber-300 bg-amber-50/30' : req.status === 'approved' ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200 bg-slate-50'}`}>
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-slate-200/60 pb-3 mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-slate-900 text-base">{req.schoolName}</h4>
                      {getSchoolZone(req.schoolId) && (
                        <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200 inline-flex items-center gap-1">
                          <MapPin className="w-2.5 h-2.5" />{getSchoolZone(req.schoolId)}
                        </span>
                      )}
                      <span className={`text-xs px-2 py-0.5 rounded-full font-bold flex items-center gap-1 ${
                        req.status === 'pending' ? 'bg-amber-100 text-amber-800' : 
                        req.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                      }`}>
                        {req.status === 'pending' ? <><Clock className="w-3 h-3"/> စစ်ဆေးရန် ကျန်</> : 
                         req.status === 'approved' ? <><CheckCircle2 className="w-3 h-3"/> အတည်ပြုပြီး</> : 
                         <><XCircle className="w-3 h-3"/> ပယ်ဖျက်ပြီး</>}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">တောင်းဆိုသူ: {req.requestedBy} • ဖုန်း: {req.contactPhone} • ရက်စွဲ: {formatMyanmarDate(parseStoredDate(req.createdAt))}</p>
                  </div>
                  
                  {req.status === 'pending' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={() => handleReject(req)} className="min-h-[40px] px-3 py-2.5 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 transition flex items-center gap-1">
                        <X className="w-3.5 h-3.5" /> ပယ်မည်
                      </button>
                      <button onClick={() => handleApprove(req)} className="min-h-[40px] px-3 py-2.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> အတည်ပြုမည်
                      </button>
                    </div>
                  )}
                  {/* v24.13 A6: decided requests can be cleared — the delete
                      handler (with its audit log) previously had no button. */}
                  {req.status !== 'pending' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={() => handleDelete(req.id)} className="min-h-[40px] px-3 py-2.5 text-xs font-bold text-rose-600 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 transition flex items-center gap-1" title="မှတ်တမ်း ဖျက်ရန်">
                        <Trash2 className="w-3.5 h-3.5" /> ဖျက်မည်
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-700">ပြင်ဆင်လိုသော အချက်အလက်များ:</span>
                  {req.changes.map((change, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-white p-2.5 rounded-lg border border-slate-200 text-sm">
                      <div className="font-semibold text-slate-600">{FIELD_LABELS[change.field] || change.field}</div>
                      <div className="text-rose-600 line-through truncate">{change.oldValue || '(အလွတ်)'}</div>
                      <div className="text-emerald-700 font-bold truncate">➔ {change.newValue || '(အလွတ်)'}</div>
                    </div>
                  ))}
                  {/* v24.16 (D-S4): the reject reason, so the admin can see
                      what was told to the school. */}
                  {req.status === 'rejected' && req.rejectReason && (
                    <p className="text-xs text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200">ပယ်ချရသည့် အကြောင်း: <span className="font-bold text-slate-800">{req.rejectReason}</span></p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* v24.16 (D-S4): reject-reason modal — a reason is required, and
            it is stored on the request so the school sees it in its portal. */}
        {rejectingReq && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-4">
              <h3 className="font-bold text-lg text-slate-900">တောင်းဆိုချက် ပယ်ဖျက်ရန်</h3>
              <p className="text-sm text-slate-600">{rejectingReq.schoolName} ၏ တောင်းဆိုချက်ကို ပယ်ဖျက်မည် — ကျောင်းက ဘာပြင်ရမလဲ သိစေရန် အကြောင်း ဖြည့်ပါ။</p>
              <textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} rows={3} placeholder="ဥပမာ - ဖုန်းနံပါတ် မမှန်ကန်ပါ" className="w-full p-2.5 border rounded-xl text-sm" />
              <div className="flex gap-2.5">
                <button type="button" onClick={() => { setRejectingReq(null); setRejectReason(''); }} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer">မလုပ်တော့ပါ</button>
                <button type="button" onClick={handleConfirmReject} className="flex-1 bg-rose-600 hover:bg-rose-700 text-white py-2.5 rounded-xl text-sm font-bold transition cursor-pointer">ပယ်ဖျက်မည်</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
