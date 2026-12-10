import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { TransactionRecord } from '../types';
import { Printer, ArrowLeft, CheckCircle2, Loader2, Download } from 'lucide-react';
import { useInAppBack } from '../hooks/useInAppBack';
import { parseStoredDate, formatMyanmarDate } from '../lib/myanmarDate';
import { toMyanmarDigits } from '../lib/myanmarDigits';
import { useData } from '../context/DataContext';
import html2canvas from 'html2canvas';
import { toast } from 'sonner';

export default function Receipt() {
  const { id } = useParams<{ id: string }>();
  const goBack = useInAppBack();
  const [transaction, setTransaction] = useState<TransactionRecord | null>(null);
  const [loading, setLoading] = useState(true);
  // v24.16 (D-S6): a read failure is its own state — it used to be
  // indistinguishable from "not found".
  const [loadError, setLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const { associations } = useData();
  // v24.16 (D-N4): the central association's contact, from the
  // associations collection (matched by the header name) — shown only
  // when the association exists in the data; never invented.
  const centralAssociation = associations.find((a) => a.name === 'ရှမ်းပြည်နယ် (တောင်ပိုင်း) ကိုယ်ပိုင်ကျောင်းများအသင်း');
  const receiptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchTransaction = async () => {
      if (!id) {
        setLoading(false);
        return;
      }
      setLoadError(false);
      try {
        const docRef = doc(db, 'transactions', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setTransaction({ id: docSnap.id, ...docSnap.data() } as TransactionRecord);
        }
      } catch (err) {
        console.error('Error fetching transaction:', err);
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    };
    fetchTransaction();
  }, [id, retryKey]);

  // v24.16 (D-N3): the bare spinner said nothing — say what is loading.
  if (loading) return <div className="p-10 text-center flex flex-col items-center gap-3"><Loader2 className="w-8 h-8 animate-spin text-sky-600" /><p className="text-sm text-slate-500">ဖြတ်ပိုင်း ဖွင့်နေပါသည်...</p></div>;

  // v24.16 (D-S6): a read failure is a retryable error, not "not found".
  if (loadError) {
    return (
      <div className="p-10 text-center space-y-4">
        <p className="text-slate-900 font-bold text-lg">ဖြတ်ပိုင်း ဖတ်၍မရပါ</p>
        <p className="text-slate-500">အင်တာနက် ချိတ်ဆက်မှု စစ်ဆေးပြီး ပြန်ကြိုးစားပါ။</p>
        <button type="button" onClick={() => { setLoading(true); setRetryKey((k) => k + 1); }} className="bg-sky-700 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm cursor-pointer">ပြန်ကြိုးစားမည်</button>
        <div>
          <Link to="/school-portal" className="text-sky-700 font-bold hover:underline">← Portal သို့ ပြန်သွားရန်</Link>
        </div>
      </div>
    );
  }

  if (!transaction) {
    return (
      <div className="p-10 text-center space-y-4">
        <p className="text-slate-900 font-bold text-lg">ဖြတ်ပိုင်း မတွေ့ပါ</p>
        <p className="text-slate-500">ဤဖြတ်ပိုင်း လင့်ခ်က အဟောင်းဖြစ်နိုင်သည် သို့မဟုတ် မှတ်တမ်း ဖျက်ခံရနိုင်သည် — Admin ကို ဆက်သွယ်ပါ။</p>
        <div className="flex flex-col gap-2 items-center">
          <Link to="/school-portal" className="text-sky-700 font-bold hover:underline">← Portal သို့ ပြန်သွားရန်</Link>
          <Link to="/contacts" className="text-sky-700 font-bold hover:underline">Admin ကို ဆက်သွယ်ရန်</Link>
          <Link to="/" className="text-sky-700 font-bold hover:underline">← ပင်မစာမျက်နှာသို့ ပြန်သွားရန်</Link>
        </div>
      </div>
    );
  }

  // transaction is guaranteed to exist from here on
  // v24.7: an old transaction doc missing paidDate used to crash this page
  // (paidDate.replace on undefined), and a missing amount crashed the
  // total rows. Both now fall back safely.
  // v24.16 (D-M6): the derived voucher uses the TRANSACTION id (same as
  // AnnualFeeReceipt) — the two used to derive from different ids. A
  // derived number is marked "ခန့်မှန်း". No valid paid date → 'N/A',
  // matching AnnualFeeReceipt (the old id-only fallback had no date).
  const parsedPaidDate = parseStoredDate(transaction.paidDate);
  const displayVoucherNo = transaction.voucherNo || (parsedPaidDate
    ? `SSSPSFV-${parsedPaidDate.getFullYear()}${String(parsedPaidDate.getMonth() + 1).padStart(2, '0')}${String(parsedPaidDate.getDate()).padStart(2, '0')}-${transaction.id.substring(0, 4).toUpperCase()}`
    : 'N/A');
  const isDerivedVoucher = !transaction.voucherNo && displayVoucherNo !== 'N/A';
  const displayAmount = Number(transaction.amount) || 0;
  // v24.15: guarded date — an invalid stored paidDate shows the guarded
  // label (never 'Invalid Date', never the Intl 'my-MM' fallback).
  const displayPaidDate = parsedPaidDate;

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

  const handleDownload = async (format: 'pdf' | 'jpeg') => {
    if (!receiptRef.current || !transaction) return;
    try {
      const canvas = await html2canvas(receiptRef.current, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/jpeg', 1.0);

      if (format === 'jpeg') {
        const link = document.createElement('a');
        link.href = imgData;
        link.download = `Receipt_${transaction.schoolName}_${transaction.id.substring(0,4)}.jpeg`;
        link.click();
        toast.success('JPEG ဖိုင်အဖြစ် အောင်မြင်စွာ ဒေါင်းလုဒ်ဆွဲပြီးပါပြီ');
      } else {
        // v24.19 (F11): jspdf loads only for the PDF branch (the JPEG
        // branch never needed it) and only after the canvas is ready.
        // Inside this handler's existing try/catch, so a load failure
        // shows the same generic error toast as any other export failure.
        // v24.16 (D-N3): paginate — a long receipt (e.g. a long note) used
        // to be squeezed onto one page with the bottom cut off.
        const { default: jsPDF } = await import('jspdf');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        let heightLeft = pdfHeight;
        let position = 0;
        pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, pdfHeight);
        heightLeft -= pageHeight;
        while (heightLeft > 0) {
          position = heightLeft - pdfHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, pdfHeight);
          heightLeft -= pageHeight;
        }
        pdf.save(`Receipt_${transaction.schoolName}_${transaction.id.substring(0,4)}.pdf`);
        toast.success('PDF ဖိုင်အဖြစ် အောင်မြင်စွာ ဒေါင်းလုဒ်ဆွဲပြီးပါပြီ');
      }
    } catch (err) {
      toast.error('ဖိုင်ထုတ်ယူရာတွင် အမှားဖြစ်ပွားပါသည်');
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-8 space-y-6 bg-slate-50 min-h-screen">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        {/* v24.13 P2: the old link sent a public receipt holder to the
            admin-only /admin?tab=finance. Guarded history-back, fallback '/'. */}
        <button
          type="button"
          onClick={goBack}
          className="inline-flex items-center gap-2 text-sm font-bold text-sky-800 hover:text-sky-950 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> နောက်သို့
        </button>
        <div className="flex items-center gap-2">
          <button onClick={() => handleDownload('jpeg')} className="bg-amber-100 text-amber-800 hover:bg-amber-200 px-3 py-2.5 rounded-xl font-bold text-xs shadow-sm transition flex items-center gap-1.5 cursor-pointer">
            <Download className="w-4 h-4" /> JPEG
          </button>
          <button onClick={() => handleDownload('pdf')} className="bg-sky-100 text-sky-800 hover:bg-sky-200 px-3 py-2.5 rounded-xl font-bold text-xs shadow-sm transition flex items-center gap-1.5 cursor-pointer">
            <Download className="w-4 h-4" /> PDF
          </button>
          <button onClick={handlePrint} className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2.5 rounded-xl font-bold text-sm shadow-md transition flex items-center gap-2 cursor-pointer">
            <Printer className="w-4 h-4" /> Print
          </button>
        </div>
      </div>

      <div ref={receiptRef} className="receipt-print-area bg-white p-4 sm:p-12 rounded-3xl shadow-sm border border-slate-200 relative overflow-hidden print:shadow-none print:border-none print:p-0 print:overflow-visible">
        
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-5 pointer-events-none">
          <CheckCircle2 className="w-96 h-96 text-emerald-600" />
        </div>

        <div className="text-center border-b-2 border-slate-800 pb-6 mb-8 relative z-10">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-snug">
            ရှမ်းပြည်နယ် (တောင်ပိုင်း) ကိုယ်ပိုင်ကျောင်းများအသင်း
          </h1>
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
            ငွေလက်ခံဖြတ်ပိုင်း
          </div>
        </div>

        <div className="space-y-6 relative z-10">
          <div className="flex flex-wrap gap-3 justify-between text-sm">
            <div>
              <span className="text-slate-500 font-semibold block mb-1">ဖြတ်ပိုင်းအမှတ် (Receipt No):</span>
              <span className="font-mono font-bold text-slate-900 bg-slate-100 px-3 py-1 rounded-lg border border-slate-200">
                {displayVoucherNo}
              </span>
              {isDerivedVoucher && (
                <span className="text-xs text-amber-700 font-bold ml-2">(ခန့်မှန်း နံပါတ်)</span>
              )}
            </div>
            <div className="text-right">
              <span className="text-slate-500 font-semibold block mb-1">ရက်စွဲ (Date):</span>
              <span className="font-bold text-slate-900">{displayPaidDate ? formatMyanmarDate(displayPaidDate) : 'ရက်စွဲ မဖော်ပြထားပါ'}</span>
            </div>
          </div>

          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-slate-500 font-semibold block mb-1">ကျောင်းအမည်:</span>
                <span className="font-bold text-slate-900 text-base">{transaction.schoolName}</span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold block mb-1">မှတ်တမ်းတင်သူ:</span>
                <span className="font-bold text-slate-900">{transaction.recordedBy || 'Admin'}</span>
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
                  <span className="font-bold">{transaction.feeType}</span>
                  {transaction.academicYear && <span className="block text-xs text-slate-600 mt-0.5">ပညာသင်နှစ်: {transaction.academicYear}</span>}
                  {transaction.note && <span className="block text-xs text-slate-500 mt-1 bg-slate-50 p-1.5 rounded border border-slate-100">မှတ်စု: {transaction.note}</span>}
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
            <p>ဤဖြတ်ပိုင်းသည် ငွေပေးသွင်းမှု အတည်ပြုချက် သက်သေအဖြစ် အသုံးပြုနိုင်ပါသည်။</p>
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
  );
}
