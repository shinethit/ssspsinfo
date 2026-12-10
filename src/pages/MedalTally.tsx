import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { SportsEvent } from '../types';
import { Trophy, ArrowLeft, Loader2, Award, Medal } from 'lucide-react';
import { useInAppBack } from '../hooks/useInAppBack';
import { toLatinDigits } from '../lib/myanmarDigits';

interface MedalCount {
  schoolName: string;
  gold: number;
  silver: number;
  bronze: number;
  total: number;
}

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

  // v24.16 follow-up (E-M5): group by NORMALISED team name — the exact
  // string key split one school into two rows on a spelling variant
  // (case / extra spacing / Myanmar digits). The displayed name stays
  // the first-seen original spelling.
  const normalizeTeamName = (name: string) => toLatinDigits(name.trim().toLowerCase());

  // Calculate Medal Tally
  // v24.16 (E-M3/E-M4): also counts finished matches and finished matches
  // with a winner but no medal set, so the empty state and the header can
  // say what was actually counted instead of "no matches".
  const calculateTally = (): { tally: MedalCount[]; finishedMatches: number; unmedaledMatches: number } => {
    const tallyMap = new Map<string, MedalCount>();
    let finishedMatches = 0;
    let unmedaledMatches = 0;

    events.forEach(event => {
      if (event.status !== 'finished') return;
      const matches = event.results ?? [];
      finishedMatches += matches.length;
      matches.forEach(match => {
        // v24.15 P8: medals are DERIVED from places when 2nd/3rd places
        // exist (winner = gold, 2nd = silver, 3rd = bronze) and the stored
        // medal field is IGNORED — so a match can never double-count
        // (winner's silver + 2nd's silver). With no places, the stored
        // medal counts as before (legacy data). A Draw never counts
        // anything — the admin form refuses 2nd/3rd places on a Draw, and
        // any legacy Draw carrying places is ignored here.
        // v24.6: only an explicitly recorded winner counts — never guess
        // from scores (a tie/blank used to credit teamB).
        const winningTeam = match.winner;
        if (!winningTeam || winningTeam === 'သရေ' || winningTeam === 'Draw') return;

        const addMedal = (school: string | undefined, medal: 'gold' | 'silver' | 'bronze') => {
          if (!school) return;
          const key = normalizeTeamName(school);
          if (!tallyMap.has(key)) {
            tallyMap.set(key, { schoolName: school, gold: 0, silver: 0, bronze: 0, total: 0 });
          }
          const record = tallyMap.get(key)!;
          if (medal === 'gold') record.gold += 1;
          else if (medal === 'silver') record.silver += 1;
          else record.bronze += 1;
          record.total = record.gold + record.silver + record.bronze;
        };

        // secondPlace/thirdPlace are declared fields on SportsMatchResult
        // (since v24.13) — read them directly, no cast needed.
        if (match.secondPlace || match.thirdPlace) {
          addMedal(winningTeam, 'gold');
          if (match.secondPlace && normalizeTeamName(match.secondPlace) !== normalizeTeamName(winningTeam)) {
            addMedal(match.secondPlace, 'silver');
          }
          if (match.thirdPlace && normalizeTeamName(match.thirdPlace) !== normalizeTeamName(winningTeam) && (!match.secondPlace || normalizeTeamName(match.thirdPlace) !== normalizeTeamName(match.secondPlace))) {
            addMedal(match.thirdPlace, 'bronze');
          }
          return;
        }

        // No places — count the stored medal as before.
        if (match.medal !== 'gold' && match.medal !== 'silver' && match.medal !== 'bronze') {
          // v24.16 (E-M3): a finished match with a winner but no medal set
          // is counted, not silently skipped.
          unmedaledMatches += 1;
          return;
        }
        addMedal(winningTeam, match.medal);
      });
    });

    // Convert to array and sort by Gold, then Silver, then Bronze
    const tally = Array.from(tallyMap.values()).sort((a, b) => {
      if (b.gold !== a.gold) return b.gold - a.gold;
      if (b.silver !== a.silver) return b.silver - a.silver;
      return b.bronze - a.bronze;
    });
    return { tally, finishedMatches, unmedaledMatches };
  };

  // v24.19 (F6): calculateTally is recomputed only when `events` changes
  // (it used to run on every render). The function body is unchanged;
  // the memo reads the current `events` closure whenever it recomputes.
  const { tally, finishedMatches, unmedaledMatches } = useMemo(() => calculateTally(), [events]);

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
    <div className="space-y-6 max-w-5xl mx-auto pb-10">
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
