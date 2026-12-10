import React, { useRef } from 'react';
import { School } from '../../types';
import html2canvas from 'html2canvas';
import { Download, Printer, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { normalizeAcademicYear, getAcademicYearForDate } from '../../lib/academicYear';
import { toMyanmarDigits } from '../../lib/myanmarDigits';
import { parseStoredDate, formatMyanmarDate } from '../../lib/myanmarDate';
import { useData } from '../../context/DataContext';

// v24.13 (F7): the receipt takes the STORED voucher number (and paid date)
// from the transaction when the caller has it. The derived number
// SSSPSFV-<date>-<first 4 chars of the transaction id> is only a fallback
// for legacy flag-only payments that have no transaction — it used to be
// derived from the school id, so it disagreed with the voucher stored in
// Finance. v24.16 (D-M6): the fallback now uses the TRANSACTION id (txnId
// prop) whenever the caller has one, matching Receipt.tsx for the same
// payment; a derived number is marked "ခန့်မှန်း".
// v24.15 (V16): txnAmount / txnPaidDate are the TRANSACTION's own values —
// when the caller passes them the receipt shows THOSE, never the school
// flag's amount/date. paidDate (v24.13) and the flag are only fallbacks.
export default function AnnualFeeReceipt({ school, onClose, voucherNo, txnId, paidDate, txnAmount, txnPaidDate, txnAcademicYear }: { school: School; onClose: () => void; voucherNo?: string; txnId?: string; paidDate?: string; txnAmount?: number | null; txnPaidDate?: string | null; txnAcademicYear?: string | null }) {
  const receiptRef = useRef<HTMLDivElement>(null);
  const { associations } = useData();
  // v24.16 (D-N4): the central association's contact, from the
  // associations collection (matched by the header name) — shown only
  // when the association exists in the data; never invented.
  const centralAssociation = associations.find((a) => a.name === 'ရှမ်းပြည်နယ် (တောင်ပိုင်း) ကိုယ်ပိုင်ကျောင်းများအသင်း');
  const displayAmount = txnAmount ?? school.feeAmount ?? 0;
  const displayPaidDate = txnPaidDate ?? paidDate ?? school.feePaidDate;
  // Guarded date: an invalid/missing date never falls back to today and
  // never throws — the derived voucher and the date line both use the
  // parsed value (or the guarded label / 'N/A').
  const parsedPaidDate = parseStoredDate(displayPaidDate);
  // v24.16 (D-M6): derive from the transaction id when the caller has
  // one; a legacy flag-only payment has no transaction, so the school id
  // is the only stable id — still marked as estimated below.
  const derivedVoucherId = (txnId || school.id).substring(0, 4).toUpperCase();
  const displayVoucherNo = voucherNo || (parsedPaidDate
    ? `SSSPSFV-${parsedPaidDate.getFullYear()}${String(parsedPaidDate.getMonth() + 1).padStart(2, '0')}${String(parsedPaidDate.getDate()).padStart(2, '0')}-${derivedVoucherId}`
    : 'N/A');
  const isDerivedVoucher = !voucherNo && displayVoucherNo !== 'N/A';

  const handleDownload = async (format: 'pdf' | 'jpeg') => {
    if (!receiptRef.current) return;
    try {
      const canvas = await html2canvas(receiptRef.current, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/jpeg', 1.0);
      
      if (format === 'jpeg') {
        const link = document.createElement('a');
        link.href = imgData;
        link.download = `Receipt_${school.name}_${new Date().getTime()}.jpeg`;
        link.click();
        toast.success('JPEG ဖိုင်အဖြစ် အောင်မြင်စွာ ဒေါင်းလုဒ်ဆွဲပြီးပါပြီ');
      } else {
        // v24.19 (F11): jspdf loads only for the PDF branch (the JPEG
        // branch never needed it) and only after the canvas is ready.
        // Inside this handler's existing try/catch, so a load failure
        // shows the same generic error toast as any other export failure.
        // v24.16 (D-N3): paginate — a long receipt used to be squeezed
        // onto one page with the bottom cut off.
        const { default: jsPDF } = await import('jspdf');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const imgHeight = (canvas.height * pdfWidth) / canvas.width;
        let heightLeft = imgHeight;
        let position = 0;
        pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, imgHeight);
        heightLeft -= pageHeight;
        while (heightLeft > 0) {
          position = heightLeft - imgHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, imgHeight);
          heightLeft -= pageHeight;
        }
        pdf.save(`Receipt_${school.name}_${new Date().getTime()}.pdf`);
        toast.success('PDF ဖိုင်အဖြစ် အောင်မြင်စွာ ဒေါင်းလုဒ်ဆွဲပြီးပါပြီ');
      }
    } catch (err) {
      toast.error('ဖိုင်ထုတ်ယူရာတွင် အမှားဖြစ်ပွားပါသည်');
    }
  };

  // v24.15 re-audit (R2): the global print rule only applies while the
  // `printing-receipt` class is on <body> — add it for this print, remove
  // it when the print dialog closes (afterprint fires on cancel too).
  const handlePrint = () => {
    document.body.classList.add('printing-receipt');
    const cleanup = () => {
      document.body.classList.remove('printing-receipt');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
  };

  const formattedDate = parsedPaidDate ? formatMyanmarDate(parsedPaidDate) : 'ရက်စွဲ မဖော်ပြထားပါ';
  // v24.16 follow-up (N5): the year line used the school flag's year (or the
  // global year) even when the receipt was for a specific transaction, so it
  // could show the wrong/invented year. Fallback order: the TRANSACTION's
  // academic year (passed by Finance / SchoolManager) -> the school flag's
  // year -> the academic year the paid date falls in (June-start) -> the
  // terminal "unknown" label. The global year is NEVER used here — it is
  // the admin browser's localStorage setting, not this payment's year.
  // The portal caller passes no txn year, so it still falls back to the
  // flag year there; a year-less, dateless flag-only legacy payment shows
  // "ပညာသင်နှစ် မသိ" instead of an invented year.
  const displayAcademicYear =
    normalizeAcademicYear(txnAcademicYear || '') ||
    normalizeAcademicYear(school.feeAcademicYear || '') ||
    (parsedPaidDate ? getAcademicYearForDate(parsedPaidDate) : '') ||
    'ပညာသင်နှစ် မသိ';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto print:overflow-visible">
      <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 my-auto">
        
        {/* Controls (Hidden on Print) */}
        <div className="bg-slate-100 p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <h3 className="font-bold text-slate-800">ဖြတ်ပိုင်း ထုတ်ယူရန်</h3>
          <div className="flex items-center gap-2">
            {/* v24.16 (D-S8): controls were py-1.5 (~28px) — raised to
                py-2.5 + min-h-[40px] for touch (py-2.5 + text-xs alone
                is only 36px, so the min-height is what guarantees 40px). */}
            <button onClick={() => handleDownload('jpeg')} className="min-h-[40px] bg-amber-100 text-amber-800 hover:bg-amber-200 px-3 py-2.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" /> JPEG
            </button>
            <button onClick={() => handleDownload('pdf')} className="min-h-[40px] bg-sky-100 text-sky-800 hover:bg-sky-200 px-3 py-2.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" /> PDF
            </button>
            <button onClick={handlePrint} className="min-h-[40px] bg-slate-800 text-white hover:bg-slate-900 px-3 py-2.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5">
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
            <button onClick={onClose} className="min-h-[40px] text-slate-500 hover:text-rose-600 px-2 py-2.5 text-xs font-bold ml-2">ပိတ်မည်</button>
          </div>
        </div>

        {/* Printable Area */}
        <div className="p-4 sm:p-8 bg-slate-50 overflow-x-auto print:overflow-visible">
          <div ref={receiptRef} className="receipt-print-area bg-white p-4 sm:p-12 rounded-xl border border-slate-200 relative overflow-hidden w-full max-w-[700px] mx-auto text-slate-900 print:overflow-visible" style={{ minHeight: '500px' }}>
            
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-5 pointer-events-none">
              <CheckCircle2 className="w-96 h-96 text-emerald-600" />
            </div>

            <div className="text-center border-b-2 border-slate-800 pb-6 mb-8 relative z-10">
              <h1 className="text-2xl font-black leading-snug">ရှမ်းပြည်နယ် (တောင်ပိုင်း) ကိုယ်ပိုင်ကျောင်းများအသင်း</h1>
              <p className="text-sm font-semibold text-slate-500 mt-1">သတင်းနှင့် ပြန်ကြားရေးဌာန</p>
              {/* v24.16 (D-N4): the association's address/phone, from the
                  associations collection — shown only when the data has them. */}
              {centralAssociation?.address && (
                <p className="text-xs text-slate-500 mt-1">လိပ်စာ: {centralAssociation.address}</p>
              )}
              {centralAssociation?.phone && (
                <p className="text-xs text-slate-500">ဖုန်း: {centralAssociation.phone}</p>
              )}
              <div className="mt-4 inline-block bg-slate-900 text-white px-6 py-1.5 rounded-full font-bold text-sm tracking-widest">
                နှစ်စဉ်ကြေး ငွေလက်ခံဖြတ်ပိုင်း
              </div>
            </div>

            <div className="space-y-6 relative z-10">
              <div className="flex flex-wrap gap-3 justify-between text-sm">
                <div>
                  <span className="text-slate-500 font-semibold block mb-1">ဖြတ်ပိုင်းအမှတ်:</span>
                  <span className="font-mono font-bold bg-slate-100 px-3 py-1 rounded-lg border border-slate-200 break-all">
                    {displayVoucherNo}
                  </span>
                  {isDerivedVoucher && (
                    <span className="text-xs text-amber-700 font-bold ml-2">(ခန့်မှန်း နံပါတ်)</span>
                  )}
                </div>
                <div className="text-right">
                  <span className="text-slate-500 font-semibold block mb-1">ရက်စွဲ (Date):</span>
                  <span className="font-bold">{formattedDate}</span>
                </div>
              </div>

              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-500 font-semibold block mb-1">ကျောင်းအမည်:</span>
                    <span className="font-bold text-base">{school.name}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-semibold block mb-1">ကျောင်းအဆင့် / ဇုန်:</span>
                    <span className="font-bold">{school.level} {school.zone ? `(${school.zone})` : ''}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-semibold block mb-1">ကျောင်းသားဦးရေ (Range):</span>
                    <span className="font-bold">{school.studentRange || 'မသတ်မှတ်ထားပါ'} {school.studentCount ? `(${school.studentCount} ဦး)` : ''}</span>
                  </div>
                </div>
              </div>

              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-100 text-slate-700">
                    <th className="py-3 px-4 text-left font-bold border-b border-slate-300">အကြောင်းအရာ (Description)</th>
                    <th className="py-3 px-4 text-right font-bold border-b border-slate-300">ပမာဏ (Amount)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="py-4 px-4 border-b border-slate-100">
                      နှစ်စဉ်ကြေး (Annual Fee) - {displayAcademicYear}
                    </td>
                    <td className="py-4 px-4 text-right border-b border-slate-100 font-mono font-bold">
                      {toMyanmarDigits(displayAmount.toLocaleString('en-US'))} ကျပ်
                    </td>
                  </tr>
                  <tr>
                    <td className="py-4 px-4 text-right font-bold text-slate-800">စုစုပေါင်း (Total):</td>
                    <td className="py-4 px-4 text-right font-mono font-black text-lg text-sky-900 bg-sky-50 rounded-br-lg">
                      {toMyanmarDigits(displayAmount.toLocaleString('en-US'))} ကျပ်
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="pt-4 text-sm text-slate-600">
                <p>ဤဖြတ်ပိုင်းသည် နှစ်စဉ်ကြေး ငွေပေးသွင်းမှု အတည်ပြုချက် သက်သေအဖြစ် အသုံးပြုနိုင်ပါသည်။</p>
              </div>
            </div>

            <div className="mt-16 pt-8 flex flex-wrap gap-6 justify-between items-end relative z-10">
              <div className="text-center">
                <div className="w-28 sm:w-32 border-b border-slate-400 mb-2"></div>
                <span className="text-xs text-slate-500 font-semibold">ဘဏ္ဍာရေးမှူး</span>
              </div>
              <div className="text-center">
                <div className="w-32 sm:w-40 border-b border-slate-400 mb-2"></div>
                <span className="text-xs text-slate-500 font-semibold">အသင်းဥက္ကဋ္ဌ / တာဝန်ခံ</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
