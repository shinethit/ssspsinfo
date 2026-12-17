import React from 'react';
import { Loader2, X } from 'lucide-react';
import type { ExcelMergePlan } from '../../lib/excelMerge';
import { toMyanmarDigits } from '../../lib/myanmarDigits';

// v24.25: preview for the Excel merge-update. Nothing is written until
// the admin confirms here — the plan (src/lib/excelMerge.ts) lists every
// field change old → new (v24.32: student count / range / annual fee /
// paid status / year included), plus every skipped row (no match /
// ambiguous / invalid / duplicate in file) and every warning, by name
// and spreadsheet row. Phone-first: single column,
// no horizontal scroll, long names wrap instead of overflowing.
interface ExcelMergePreviewProps {
  fileName: string;
  plan: ExcelMergePlan;
  applying: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

const num = (n: number) => toMyanmarDigits(String(n));

export default function ExcelMergePreview({
  fileName,
  plan,
  applying,
  onCancel,
  onConfirm,
}: ExcelMergePreviewProps) {
  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-900/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Update လုပ်မည့် အချက်အလက်များ စစ်ဆေးရန်"
    >
      <div className="bg-white w-full sm:max-w-2xl max-h-[92vh] sm:rounded-2xl rounded-t-2xl shadow-xl flex flex-col min-w-0">
        <div className="flex items-start justify-between gap-3 px-4 sm:px-6 py-4 border-b border-slate-200">
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
              Update လုပ်မည့် အချက်အလက်များ စစ်ဆေးပါ
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 break-all">{fileName}</p>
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
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="rounded-xl bg-sky-50 border border-sky-200 px-2 py-3">
              <p className="text-lg font-extrabold text-sky-900">{num(plan.updateSchoolCount)}</p>
              <p className="text-xs font-bold text-sky-700">ကျောင်း Update လုပ်မည်</p>
            </div>
            <div className="rounded-xl bg-sky-50 border border-sky-200 px-2 py-3">
              <p className="text-lg font-extrabold text-sky-900">{num(plan.updateFieldCount)}</p>
              <p className="text-xs font-bold text-sky-700">အချက်အလက် ပြောင်းမည်</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-2 py-3">
              <p className="text-lg font-extrabold text-slate-800">{num(plan.unchanged.length)}</p>
              <p className="text-xs font-bold text-slate-600">ပြောင်းလဲမှု မရှိ</p>
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-2 py-3">
              <p className="text-lg font-extrabold text-amber-900">
                {num(plan.noMatch.length + plan.ambiguous.length + plan.invalid.length + plan.duplicates.length)}
              </p>
              <p className="text-xs font-bold text-amber-700">ကျော်ထားမည်</p>
            </div>
          </div>

          <p className="text-xs sm:text-sm font-bold text-slate-500 break-words">
            ဖိုင်ထဲက အတန်း {num(plan.totalRows)} ခုအနက် ကျောင်းနှင့် ကိုက်ညီသော အတန်း {num(plan.matchedRowCount)} ခု
            {plan.warnings.length > 0 ? ` · သတိပြုရန် ${num(plan.warnings.length)} ချက်` : ''}
          </p>

          {plan.updates.length > 0 ? (
            <div className="space-y-2">
              {plan.updates.map((update) => (
                <div
                  key={update.schoolId}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 min-w-0"
                >
                  <p className="text-sm font-extrabold text-slate-900 break-words">
                    {update.schoolName}
                    <span className="ml-2 text-xs font-bold text-slate-400">
                      အတန်း {update.rowNumbers.map(num).join(', ')}
                    </span>
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {update.changes.map((change) => (
                      <li key={change.field} className="text-sm text-slate-700 break-words">
                        <span className="font-bold text-slate-500">{change.label}:</span>{' '}
                        <span className="text-rose-700 line-through decoration-rose-300">
                          {change.oldValue || '(မဖြည့်ရသေး)'}
                        </span>{' '}
                        <span aria-hidden="true">→</span>{' '}
                        <span className="font-bold text-emerald-700">{change.newValue}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm font-bold text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
              Update လုပ်ရန် အချက်အလက် မရှိပါ — ဖိုင်ထဲက တန်ဖိုးတွေက ရှိပြီးသားနှင့် တူနေပါတယ်။
            </p>
          )}

          {plan.noMatch.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
              <p className="text-sm font-extrabold text-amber-900">
                ကျောင်းရှာမတွေ့လို့ ကျော်ထားမည့် အတန်းများ ({num(plan.noMatch.length)})
              </p>
              <ul className="mt-1.5 space-y-1 text-sm text-amber-800">
                {plan.noMatch.map((issue) => (
                  <li key={`nomatch-${issue.rowNumber}`} className="break-words">
                    အတန်း {num(issue.rowNumber)} — {issue.name}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {plan.ambiguous.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
              <p className="text-sm font-extrabold text-amber-900">
                အမည်တူ ကျောင်းများနေလို့ ကျော်ထားမည့် အတန်းများ ({num(plan.ambiguous.length)})
              </p>
              <ul className="mt-1.5 space-y-2 text-sm text-amber-800">
                {plan.ambiguous.map((issue) => (
                  <li key={`amb-${issue.rowNumber}`} className="break-words">
                    အတန်း {num(issue.rowNumber)} — {issue.name}
                    {issue.candidates && issue.candidates.length > 0 && (
                      <span className="block text-xs text-amber-700 mt-0.5">
                        တူနေသောကျောင်းများ: {issue.candidates.join(' / ')}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {plan.invalid.length > 0 && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
              <p className="text-sm font-extrabold text-rose-900">
                အချက်အလက် မမှန်လို့ ကျော်ထားမည့် အတန်းများ ({num(plan.invalid.length)})
              </p>
              <ul className="mt-1.5 space-y-1 text-sm text-rose-800">
                {plan.invalid.map((issue) => (
                  <li key={`invalid-${issue.rowNumber}`} className="break-words">
                    အတန်း {num(issue.rowNumber)} — {issue.name}
                    {issue.reason && <span className="block text-xs text-rose-700 mt-0.5">{issue.reason}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {plan.duplicates.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
              <p className="text-sm font-extrabold text-amber-900">
                ဖိုင်ထဲမှာ ကျောင်းထပ်ပါနေလို့ ကျော်ထားမည့် အတန်းများ ({num(plan.duplicates.length)})
              </p>
              <ul className="mt-1.5 space-y-1 text-sm text-amber-800">
                {plan.duplicates.map((issue) => (
                  <li key={`dup-${issue.rowNumber}`} className="break-words">
                    အတန်း {num(issue.rowNumber)} — {issue.name}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {plan.warnings.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
              <p className="text-sm font-extrabold text-amber-900">
                သတိပြုရန် ({num(plan.warnings.length)})
              </p>
              <ul className="mt-1.5 space-y-2 text-sm text-amber-800">
                {plan.warnings.map((warning, idx) => (
                  <li key={`warn-${warning.rowNumber}-${idx}`} className="break-words">
                    အတန်း {num(warning.rowNumber)} — {warning.name}
                    <span className="block text-xs text-amber-700 mt-0.5">{warning.message}</span>
                  </li>
                ))}
              </ul>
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
            disabled={applying || plan.updateSchoolCount === 0}
            className="px-5 py-2.5 rounded-xl text-sm font-bold bg-sky-900 hover:bg-sky-800 text-white transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {applying && <Loader2 className="w-4 h-4 animate-spin" />}
            အတည်ပြုပြီး Update လုပ်မည်
          </button>
        </div>
      </div>
    </div>
  );
}
