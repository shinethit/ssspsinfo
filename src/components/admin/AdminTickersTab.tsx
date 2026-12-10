import React, { useState } from 'react';
import { collection, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { toast } from 'sonner';
import { confirmDialog } from '../../components/ConfirmModal';
import { recordAuditLog } from '../../lib/audit';
import { parseStoredDate, formatMyanmarDateTime } from '../../lib/myanmarDate';
import { NewsTicker } from '../../types';
import { Edit2, Megaphone, Trash2 } from 'lucide-react';

/**
 * v24.16 (C-9.1) + follow-up (P-DATE-2): ticker dates render in Myanmar,
 * not en-GB. Stored displayDateTime is either ISO (new) or the legacy
 * en-GB string from toLocaleString('en-GB', { hour12: true }) —
 * "03/11/2026, 11:37:22 pm". New tickers store ISO; the public ticker bar
 * renders through this same formatter, so legacy en-GB rows keep working
 * until they are re-saved. Unparseable values fall back to raw.
 * Exported for the public NewsTickerBar — one parser, not two copies.
 */
export function formatTickerDateTime(raw?: string): string {
  if (!raw) return '';
  // ISO datetime (new): parse with the time preserved — parseStoredDate
  // is date-only (noon), so the Date constructor handles ISO values.
  if (/^\d{4}-\d{2}-\d{2}T/.test(raw.trim())) {
    const d = new Date(raw.trim());
    if (!isNaN(d.getTime())) return formatMyanmarDateTime(d);
  }
  const iso = parseStoredDate(raw);
  if (iso) return formatMyanmarDateTime(iso);
  const m = raw.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]m)?$/i);
  if (m) {
    let hh = Number(m[4]);
    const mm = Number(m[5]);
    const ap = (m[7] || '').toLowerCase();
    if (ap === 'pm' && hh < 12) hh += 12;
    if (ap === 'am' && hh === 12) hh = 0;
    const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), hh, mm);
    if (!isNaN(d.getTime())) return formatMyanmarDateTime(d);
  }
  return raw;
}

interface AdminTickersTabProps {
  tickers: NewsTicker[];
  onRefresh: () => void;
}

export default function AdminTickersTab({ tickers, onRefresh }: AdminTickersTabProps) {
  const [tickerText, setTickerText] = useState('');
  const [tickerPriority, setTickerPriority] = useState<'info' | 'urgent' | 'warning'>('info');
  const [tickerLink, setTickerLink] = useState('');
  const [tickerIsActive, setTickerIsActive] = useState(true);
  const [autoAssignDateTime, setAutoAssignDateTime] = useState(true);
  const [customDateTime, setCustomDateTime] = useState('');
  const [editingTickerId, setEditingTickerId] = useState<string | null>(null);
  const [submittingTicker, setSubmittingTicker] = useState(false);

  // v24.16 follow-up (P-DATE-2): store ISO, not an en-GB display string —
  // the public ticker bar used to render the stored "03/11/2026, 11:37:22
  // pm" raw. ISO parses back with its time intact (see formatTickerDateTime).
  const getFormattedDateTime = () => new Date().toISOString();

  const onTickerSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); if (!tickerText.trim()) return;
    try {
      setSubmittingTicker(true);
      if (editingTickerId) {
        // A13: editing must NOT re-stamp the displayed date. The old code
        // recomputed displayDateTime as "now" on every edit (autoTimestamp
        // defaults true), so a mere text fix moved the ticker's date. The
        // date/autoTimestamp are preserved as stored; only "now" is ever
        // assigned for a NEW ticker with autoTimestamp.
        await updateDoc(doc(db, 'tickers', editingTickerId), { text: tickerText.trim(), priority: tickerPriority, link: tickerLink.trim(), isActive: tickerIsActive, updatedAt: new Date().toISOString() });
        // v24.16 (C-6.1): ticker edits had no audit log.
        await recordAuditLog({ action: 'update', entityType: 'ticker', entityId: editingTickerId, entityName: tickerText.trim(), details: 'စာတန်းပြေး ပြင်ဆင်ခြင်း' });
        toast.success('စာတန်းပြေး ပြင်ဆင်ပြီးပါပြီ'); setEditingTickerId(null);
      } else {
        // v24.16 follow-up (P-DATE-2): a custom date is stored as ISO, the
        // same as the auto date — the public ticker bar renders the stored
        // value through formatTickerDateTime, so no en-GB string is ever
        // stored any more (legacy en-GB rows still render via the parser).
        const customDate = customDateTime ? new Date(customDateTime) : null;
        const ddt = autoAssignDateTime
          ? getFormattedDateTime()
          : (customDate && !isNaN(customDate.getTime()) ? customDate.toISOString() : getFormattedDateTime());
        const newRef = await addDoc(collection(db, 'tickers'), { text: tickerText.trim(), priority: tickerPriority, link: tickerLink.trim(), isActive: tickerIsActive, autoTimestamp: autoAssignDateTime, displayDateTime: ddt, createdAt: new Date().toISOString() });
        // v24.16 (C-6.1): ticker adds had no audit log.
        await recordAuditLog({ action: 'create', entityType: 'ticker', entityId: newRef.id, entityName: tickerText.trim(), details: `စာတန်းပြေးအသစ် တင်ခြင်း (${formatTickerDateTime(ddt)})` });
        toast.success('စာတန်းပြေးအသစ် တင်ပြီးပါပြီ');
      }
      setTickerText(''); setTickerLink(''); setTickerPriority('info'); setTickerIsActive(true); setAutoAssignDateTime(true); setCustomDateTime(''); onRefresh();
    } catch (e) { toast.error('အမှားဖြစ်ပွားပါသည်'); } finally { setSubmittingTicker(false); }
  };
  const toggleTickerStatus = async (t: NewsTicker) => { try { await updateDoc(doc(db, 'tickers', t.id), { isActive: !t.isActive, updatedAt: new Date().toISOString() }); await recordAuditLog({ action: 'update', entityType: 'ticker', entityId: t.id, entityName: t.text, details: `စာတန်းပြေး ${t.isActive ? 'ပိတ်ခြင်း' : 'ဖွင့်ခြင်း'}` }); onRefresh(); } catch (e) { toast.error('ပြောင်း၍မရပါ'); } };
  const deleteTicker = async (id: string) => { if (!(await confirmDialog('ဖျက်ရန် သေချာပါသလား?'))) return; try { const target = tickers.find(t => t.id === id); await deleteDoc(doc(db, 'tickers', id)); await recordAuditLog({ action: 'delete', entityType: 'ticker', entityId: id, entityName: target?.text, details: 'စာတန်းပြေး ဖျက်ခြင်း' }); toast.success('ဖျက်ပြီးပါပြီ'); onRefresh(); } catch (e) { toast.error('ဖျက်၍မရပါ'); } };
  const startEditTicker = (t: NewsTicker) => { setEditingTickerId(t.id); setTickerText(t.text); setTickerPriority(t.priority || 'info'); setTickerLink(t.link || ''); setTickerIsActive(t.isActive); setAutoAssignDateTime(t.autoTimestamp ?? true); setCustomDateTime(''); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const cancelEditTicker = () => { setEditingTickerId(null); setTickerText(''); setTickerLink(''); setTickerPriority('info'); setTickerIsActive(true); setAutoAssignDateTime(true); setCustomDateTime(''); };

  return (
    <div className="grid lg:grid-cols-12 gap-6 animate-in fade-in">
      <div className="lg:col-span-5">
        <form onSubmit={onTickerSubmit} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-sky-600" />
            {editingTickerId ? 'စာတန်းပြေး ပြင်ဆင်ရန်' : 'စာတန်းပြေးအသစ် တင်ရန်'}
          </h3>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">စာတန်းပြေး စာသား *</label>
            <textarea required rows={3} value={tickerText} onChange={e => setTickerText(e.target.value)} placeholder="အရေးကြီး သတင်းစကား..." className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <label className="block text-xs font-bold text-slate-700 mb-1">အရေးကြီးမှု အဆင့်</label>
              <select value={tickerPriority} onChange={e => setTickerPriority(e.target.value as any)} className="w-full min-w-0 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none">
                <option value="info">🔵 သာမန် (Info)</option>
                <option value="warning">🟡 သတိပေးချက် (Warning)</option>
                <option value="urgent">🔴 အရေးပေါ် (Urgent)</option>
              </select>
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-bold text-slate-700 mb-1">ချိတ်ဆက်မည့် Link</label>
              <input value={tickerLink} onChange={e => setTickerLink(e.target.value)} placeholder="/announcements..." className="w-full min-w-0 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={tickerIsActive} onChange={e => setTickerIsActive(e.target.checked)} className="w-4 h-4 rounded" />
            ချက်ချင်း ထုတ်လွှင့်မည် (Active)
          </label>
          {/* v24.16 (C-9.1): the auto/custom date state existed but had NO
              form field — the date was always "now". New tickers can now
              pick a date; editing keeps the stored date (A13), so the
              field only shows while creating. */}
          {!editingTickerId && (
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={autoAssignDateTime} onChange={e => setAutoAssignDateTime(e.target.checked)} className="w-4 h-4 rounded" />
                ရက်စွဲ အလိုအလျောက် သတ်မှတ်မည် (ယခု အချိန်)
              </label>
              {!autoAssignDateTime && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ပြသမည့် ရက်စွဲ / အချိန်</label>
                  <input type="datetime-local" value={customDateTime} onChange={e => setCustomDateTime(e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none" />
                </div>
              )}
            </div>
          )}
          {editingTickerId && (
            <p className="text-xs text-slate-500 font-semibold">
              ပြထားသော ရက်စွဲ: {formatTickerDateTime(tickers.find(t => t.id === editingTickerId)?.displayDateTime) || '—'} (ပြင်ဆင်မှုတွင် ရက်စွဲ မပြောင်းပါ)
            </p>
          )}
          <div className="flex gap-2">
            {editingTickerId && <button type="button" onClick={cancelEditTicker} className="flex-1 bg-slate-100 py-2.5 rounded-xl text-sm font-bold cursor-pointer">မလုပ်တော့ပါ</button>}
            <button type="submit" disabled={submittingTicker} className="flex-1 bg-sky-900 text-white py-2.5 rounded-xl text-sm font-bold cursor-pointer">
              {editingTickerId ? 'ပြင်ဆင်မည်' : 'ထုတ်လွှင့်မည်'}
            </button>
          </div>
        </form>
      </div>

      <div className="lg:col-span-7 space-y-3">
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {tickers.length === 0 ? (
            <div className="p-10 text-center text-slate-400">စာတန်းပြေး မရှိသေးပါ</div>
          ) : (
            tickers.map(t => (
              <div key={t.id} className="p-4 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${t.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
                      {t.isActive ? 'လွှင့်ထားဆဲ' : 'ပိတ်ထားသည်'}
                    </span>
                    <span className="text-xs text-slate-400">{formatTickerDateTime(t.displayDateTime)}</span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">{t.text}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button onClick={() => toggleTickerStatus(t)} className="min-h-[40px] px-2.5 py-2.5 text-xs font-bold border rounded-lg hover:bg-slate-50 cursor-pointer">
                    {t.isActive ? 'ပိတ်မည်' : 'ဖွင့်မည်'}
                  </button>
                  {/* v24.16 (C-1.3): edit/delete were p-2 (~32px). */}
                  <button onClick={() => startEditTicker(t)} className="p-2.5 text-slate-400 hover:text-amber-600 cursor-pointer"><Edit2 className="w-4 h-4" /></button>
                  <button onClick={() => deleteTicker(t.id)} className="p-2.5 text-slate-400 hover:text-rose-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
