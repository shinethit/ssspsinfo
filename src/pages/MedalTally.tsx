import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { SportsEvent } from '../types';
import { Trophy, ArrowLeft, Loader2, Award, Medal } from 'lucide-react';
import { useInAppBack } from '../hooks/useInAppBack';
import { calculateMedalTally, MedalCount } from '../lib/medalTally';

export default function MedalTally() {
  const goBack = useInAppBack();
  const [events, setEvents] = useState<SportsEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'sports_events'), (snapshot) => {
      setEvents(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as SportsEvent)));
      setLoading(false);
    }, (err) => {
      // v24.6: without this the page spun forever on a denied/failed read
      console.error('Medal tally listener error:', err);
      setLoadError(true);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Big-screen layout: the tally calculation lives in lib/medalTally,
  // shared verbatim with the Home right rail so both surfaces agree.
  // v24.19 (F6): recomputed only when `events` changes.
  const { tally, finishedMatches, unmedaledMatches } = useMemo(
    () => calculateMedalTally(events),
    [events],
  );

  // v24.16 (E-M1): tied schools share a rank and the next rank is skipped
  // (1, 2, 2, 4) instead of idx + 1.
  const rankedTally: (MedalCount & { rank: number })[] = useMemo(() => {
    const ranked: (MedalCount & { rank: number })[] = [];
    tally.forEach((item, idx) => {
      const prev = idx > 0 ? tally[idx - 1] : null;
      const rank =
        prev && prev.gold === item.gold && prev.silver === item.silver && prev.bronze === item.bronze
          ? ranked[idx - 1].rank
          : idx + 1;
      ranked.push({ ...item, rank });
    });
    return ranked;
  }, [tally]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10 xl:max-w-none">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <button onClick={goBack} className="inline-flex items-center gap-1.5 px-3 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-sky-950 font-bold text-xs sm:text-sm transition cursor-pointer shadow-2xs">
          <ArrowLeft className="w-4 h-4 text-sky-800" /> နောက်သို့
        </button>
        <Link to="/" className="text-xs font-semibold text-slate-600 hover:text-sky-800">ပင်မစာမျက်နှာ ➔</Link>
      </div>

      <div className="bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-3xl p-6 sm:p-8 shadow-lg">
        <div className="flex items-center gap-3 mb-2">
          <Award className="w-8 h-8 text-white" />
          <h1 className="text-2xl sm:text-3xl font-black">ဆုတံဆိပ် ဇယား</h1>
        </div>
        <p className="text-amber-100 text-sm">အားကစားပြိုင်ပွဲများမှ ကျောင်းအလိုက် ရရှိထားသော ရွှေ၊ ငွေ၊ ကြေး ဆုတံဆိပ်များ</p>
        {!loading && !loadError && finishedMatches > 0 && (
          <p className="text-amber-100 text-sm mt-1">
            ပြီးဆုံးပွဲ {finishedMatches} ပွဲမှ တွက်ချက်ထားသည် ·{' '}
            <Link to="/sports" className="font-bold underline hover:text-white">ရလဒ်အသေးစိတ် ကြည့်ရန် → အားကစား</Link>
          </p>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-amber-600" /></div>
      ) : loadError ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 font-semibold">
          ဆုတံဆိပ်ဇယား ဖတ်မရပါ။ အင်တာနက် စစ်ပြီး စာမျက်နှာကို ပြန်ဖွင့်ပါ။
        </div>
      ) : tally.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 font-semibold">
          {finishedMatches > 0 && unmedaledMatches > 0
            ? `ပြီးဆုံးပွဲ ${finishedMatches} ပွဲ ရှိသော်လည်း ဆုတံဆိပ် မသတ်မှတ်ရသေးပါ။`
            : 'ပြီးဆုံးသွားသော ပွဲစဉ်များနှင့် ဆုတံဆိပ်များ မရှိသေးပါ။'}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="p-2.5 sm:p-4 font-bold text-center w-16">အဆင့်</th>
                  <th className="p-2.5 sm:p-4 font-bold sticky left-0 bg-slate-50 z-10">ကျောင်းအမည်</th>
                  <th className="p-2.5 sm:p-4 font-bold text-center text-amber-600 whitespace-nowrap"><Medal className="w-4 h-4 inline-block mr-1 align-text-bottom" />ရွှေ</th>
                  <th className="p-2.5 sm:p-4 font-bold text-center text-slate-500 whitespace-nowrap"><Medal className="w-4 h-4 inline-block mr-1 align-text-bottom" />ငွေ</th>
                  <th className="p-2.5 sm:p-4 font-bold text-center text-orange-700 whitespace-nowrap"><Medal className="w-4 h-4 inline-block mr-1 align-text-bottom" />ကြေး</th>
                  <th className="p-2.5 sm:p-4 font-bold text-center bg-sky-50 text-sky-900">စုစုပေါင်း</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rankedTally.map((item) => (
                  <tr key={item.schoolName} className="hover:bg-slate-50 transition">
                    <td className="p-2.5 sm:p-4 text-center font-black text-slate-500">{item.rank}</td>
                    <td className="p-2.5 sm:p-4 font-bold text-slate-900 sticky left-0 bg-white z-10">{item.schoolName}</td>
                    <td className="p-2.5 sm:p-4 text-center font-black text-lg text-amber-600">{item.gold}</td>
                    <td className="p-2.5 sm:p-4 text-center font-black text-lg text-slate-500">{item.silver}</td>
                    <td className="p-2.5 sm:p-4 text-center font-black text-lg text-orange-700">{item.bronze}</td>
                    <td className="p-2.5 sm:p-4 text-center font-black text-lg bg-sky-50 text-sky-900">{item.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
