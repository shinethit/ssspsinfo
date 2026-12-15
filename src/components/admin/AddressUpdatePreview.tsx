import React from 'react';
import { Loader2, X } from 'lucide-react';
import type { AddressUpdatePlan } from '../../lib/addressUpdate';
import { toMyanmarDigits } from '../../lib/myanmarDigits';

// v24.26: preview for the Admin address fill from the bundled
// nationwide-list match table. Nothing is written until the admin
// confirms here. Fill-empty-only: stored non-empty values that differ
// are listed as conflicts and are never overwritten; manual rows are
// listed and never applied. Phone-first single column, no h-scroll.
interface AddressUpdatePreviewProps {
  plan: AddressUpdatePlan;
  applying: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

const num = (n: number) => toMyanmarDigits(String(n));

export default function AddressUpdatePreview({
  plan,
  applying,
  onCancel,
  onConfirm,
}: AddressUpdatePreviewProps) {
  const conflictPlans = [
    ...plan.willFill.filter((p) => p.conflicts.length > 0),
    ...plan.conflictOnly,
  ];
  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-900/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="လိပ်စာများ ဖြည့်မည့် အချက်အလက်များ စစ်ဆေးရန်"
    >
      <div className="bg-white w-full sm:max-w-2xl max-h-[92vh] sm:rounded-2xl rounded-t-2xl shadow-xl flex flex-col min-w-0">
        <div className="flex items-start justify-between gap-3 px-4 sm:px-6 py-4 border-b border-slate-200">
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
              လိပ်စာများ ဖြည့်မည့် စာရင်း စစ်ဆေးပါ
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 break-words">
              နိုင်ငံတစ်ဝန်း ကျောင်းစာရင်း (၂၀၂၆–၂၀၂၇) မှ လိပ်စာ၊ မြို့နယ်၊ မြို့ အကွက်လွတ်များကိုသာ
              ဖြည့်ပါမည် — ရှိပြီးသား တန်ဖိုးကို လုံးဝ မပြောင်းပါ။ ကျောင်းအသစ် မထည့်ပါ။
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={applying}
            aria-label="ပိတ်ရန်"
            className="shrink-0 w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 sm:px-6 py-4 overflow-y-auto space-y-4 min-w-0">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-sky-50 border border-sky-200 px-2 py-3">
              <p className="text-lg font-extrabold text-sky-900">{num(plan.scanned)}</p>
              <p className="text-xs font-bold text-sky-700">စစ်ဆေးပြီး ကျောင်း</p>
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-2 py-3">
              <p className="text-lg font-extrabold text-emerald-900">{num(plan.fillSchoolCount)}</p>
              <p className="text-xs font-bold text-emerald-700">
                ဖြည့်မည် ({num(plan.fillFieldCount)} အချက်)
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-2 py-3">
              <p className="text-lg font-extrabold text-slate-800">{num(plan.skipIdentical.length)}</p>
              <p className="text-xs font-bold text-slate-600">ဖြည့်ပြီးသား / တူညီ</p>
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-2 py-3">
              <p className="text-lg font-extrabold text-amber-900">{num(plan.conflictOnly.length)}</p>
              <p className="text-xs font-bold text-amber-700">ကွဲလွဲမှု — မပြောင်းဘဲ ထားမည်</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-2 py-3">
              <p className="text-lg font-extrabold text-slate-800">{num(plan.notFound.length)}</p>
              <p className="text-xs font-bold text-slate-600">စာရင်းတွင် မပါ</p>
            </div>
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-2 py-3">
              <p className="text-lg font-extrabold text-rose-900">{num(plan.manual.length)}</p>
              <p className="text-xs font-bold text-rose-700">ကိုယ်တိုင် စစ်ဆေးရန်</p>
            </div>
          </div>

          {plan.willFill.length > 0 ? (
            <div className="space-y-2">
              {plan.willFill.map((p) => (
                <div
                  key={p.schoolId}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 min-w-0"
                >
                  <p className="text-sm font-extrabold text-slate-900 break-words">
                    {p.schoolName}
                    <span className="ml-2 text-xs font-bold text-slate-400">
                      စာရင်း စဉ် {num(p.serial)}
                    </span>
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {p.fills.map((fill) => (
                      <li key={fill.field} className="text-sm text-slate-700 break-words">
                        <span className="font-bold text-slate-500">{fill.label}:</span>{' '}
                        <span className="font-bold text-emerald-700">{fill.newValue}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm font-bold text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
              ဖြည့်ရန် အချက်အလက် မရှိပါ — အကွက်လွတ်များ ဖြည့်ပြီးသား ဖြစ်နိုင်ပါသည်။
            </p>
          )}

          {conflictPlans.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
              <p className="text-sm font-extrabold text-amber-900">
                ရှိပြီးသား တန်ဖိုးနှင့် ကွဲလွဲနေလို့ မပြောင်းဘဲ ထားမည့် အချက်များ (
                {num(plan.conflictFieldCount)})
              </p>
              <ul className="mt-1.5 space-y-1.5 text-sm text-amber-800">
                {conflictPlans.map((p) =>
                  p.conflicts.map((c) => (
                    <li key={`${p.schoolId}-${c.field}`} className="break-words">
                      <span className="font-bold">{p.schoolName}</span> — {c.label}: ရှိပြီး "
                      {c.storedValue}" / စာရင်း "{c.listValue}"
                    </li>
                  )),
                )}
              </ul>
            </div>
          )}

          {plan.manual.length > 0 && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
              <p className="text-sm font-extrabold text-rose-900">
                ကိုယ်တိုင် စစ်ဆေးရန် — အလိုအလျောက် မဖြည့်ပါ ({num(plan.manual.length)})
              </p>
              <ul className="mt-1.5 space-y-1 text-sm text-rose-800">
                {plan.manual.map((m, i) => (
                  <li key={`${m.name}-${i}`} className="break-words">
                    {m.name} — {m.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(plan.notFound.length > 0 || plan.entriesNotFound.length > 0) && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              {plan.notFound.length > 0 && (
                <>
                  <p className="text-sm font-extrabold text-slate-800">
                    စာရင်းတွင် မပါသော ကျောင်းများ ({num(plan.notFound.length)})
                  </p>
                  <p className="mt-1 text-sm text-slate-600 break-words">
                    {plan.notFound.join('၊ ')}
                  </p>
                </>
              )}
              {plan.entriesNotFound.length > 0 && (
                <>
                  <p className="text-sm font-extrabold text-slate-800 mt-2">
                    စာရင်းတွင် ပါပြီး ကျောင်းစာရင်းတွင် မတွေ့သော ကျောင်းများ (
                    {num(plan.entriesNotFound.length)})
                  </p>
                  <p className="mt-1 text-sm text-slate-600 break-words">
                    {plan.entriesNotFound.join('၊ ')}
                  </p>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 px-4 sm:px-6 py-4 border-t border-slate-200">
          <button
            type="button"
            onClick={onCancel}
            disabled={applying}
            className="px-5 py-2.5 rounded-xl text-sm font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition cursor-pointer disabled:opacity-50"
          >
            မလုပ်တော့ပါ
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={applying || plan.fillSchoolCount === 0}
            className="px-5 py-2.5 rounded-xl text-sm font-bold bg-sky-900 hover:bg-sky-800 text-white transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {applying && <Loader2 className="w-4 h-4 animate-spin" />}
            အတည်ပြု၍ ဖြည့်မည် ({num(plan.fillSchoolCount)} ကျောင်း)
          </button>
        </div>
      </div>
    </div>
  );
}
