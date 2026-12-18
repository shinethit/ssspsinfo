import { useState, useEffect, useMemo, useDeferredValue } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { collection, onSnapshot, doc, getDoc, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { SportsEvent, SportInfo, Athlete } from '../types';
import { Trophy, Calendar, MapPin, ArrowLeft, Loader2, UserCheck, Shield, Info, Clock, Award } from 'lucide-react';
import { DEFAULT_SPORTS_TYPES } from '../data/sports';
import { stripEnParenthetical } from '../lib/displayLabel';
import { formatAnnouncementDate } from '../lib/myanmarDate';
import { cleanDialNumber } from '../lib/phoneUtils';
import { useInAppBack } from '../hooks/useInAppBack';
import { cloudinaryThumbUrl } from '../lib/cloudinary';
import { CherryCluster } from '../components/Cherry';
import UniversalSearchInput from '../components/ui/UniversalSearchInput';
import { athleteSearchFields, matchesUniversalQuery, sportsEventSearchFields } from '../lib/universalSearch';

export default function Sports() {
  const goBack = useInAppBack();
  const [activeSport, setActiveSport] = useState(DEFAULT_SPORTS_TYPES[0]);
  const [viewTab, setViewTab] = useState<'results' | 'rules' | 'officials' | 'athletes'>('results');
  const [activeStatus, setActiveStatus] = useState<'upcoming' | 'ongoing' | 'finished'>('finished');
  const [events, setEvents] = useState<SportsEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [sportInfo, setSportInfo] = useState<SportInfo | null>(null);
  // v24.16 (E-S9): the athletes collection is read ONCE at mount and filtered
  // by sport in memory — the old code re-read the whole collection on every
  // sport change.
  const [allAthletes, setAllAthletes] = useState<Athlete[]>([]);
  const [athletesLoaded, setAthletesLoaded] = useState(false);
  // v24.16 (E-S6): athlete photos that fail to load show a replacement avatar.
  const [brokenAthleteIds, setBrokenAthleteIds] = useState<Set<string>>(new Set());
  const [infoLoading, setInfoLoading] = useState(false);
  // v24.38: no search before. A typed query searches ACROSS sports and
  // statuses — a team or a player must surface at once, not only after
  // guessing which tab holds them. Clearing it restores the tabs.
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const searching = deferredSearchQuery.trim() !== '';

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'sports_events'), (snapshot) => {
      const fetched = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as SportsEvent));
      fetched.sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
      setEvents(fetched);
      setLoading(false);
    }, (err) => {
      // v24.6: without this the page spun forever on a denied/failed read
      console.error('Sports listener error:', err);
      setLoadError(true);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const fetchAthletes = async () => {
      const athleteSnap = await getDocs(collection(db, 'athletes')).catch(() => ({ docs: [] }));
      const fetched = athleteSnap.docs.map((d: any) => ({ id: d.id, ...d.data() } as Athlete));
      setAllAthletes(fetched);
      setAthletesLoaded(true);
    };
    fetchAthletes();
  }, []);

  useEffect(() => {
    const fetchInfo = async () => {
      setInfoLoading(true);
      try {
        const snap = await getDoc(doc(db, 'sport_info', activeSport));
        if (snap.exists()) setSportInfo(snap.data() as SportInfo);
        else setSportInfo(null);
      } catch (err) { console.error(err); }
      finally { setInfoLoading(false); }
    };
    fetchInfo();
  }, [activeSport]);

  // v24.6: one athlete doc without a sports array used to throw here
  // and leave the previous sport's list (or an empty list) on screen
  const athletes = useMemo(
    () => searching
      ? allAthletes.filter((a) => matchesUniversalQuery(athleteSearchFields(a), deferredSearchQuery))
      : allAthletes.filter((a: any) => Array.isArray(a.sports) && a.sports.includes(activeSport)),
    [allAthletes, activeSport, searching, deferredSearchQuery]
  );

  const filteredEvents = searching
    ? events.filter(e => matchesUniversalQuery(sportsEventSearchFields(e), deferredSearchQuery))
    : events.filter(e => e.sportType === activeSport && e.status === activeStatus);

  // v24.16 (E-S2): a match has a score only when both sides carry one —
  // an upcoming match must never show an empty " - ".
  const hasScore = (match: { scoreA: string | number; scoreB: string | number }) =>
    match.scoreA !== '' && match.scoreA != null && match.scoreB !== '' && match.scoreB != null;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10 xl:max-w-none">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <button onClick={goBack} className="inline-flex items-center gap-1.5 px-3 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-sky-950 font-bold text-xs sm:text-sm transition cursor-pointer">
          <ArrowLeft className="w-4 h-4 text-sky-800" /> နောက်သို့
        </button>
        <Link to="/" className="text-xs font-semibold text-slate-600 hover:text-sky-800">ပင်မစာမျက်နှာ ➔</Link>
      </div>

      <div className="relative overflow-hidden bg-gradient-to-r from-emerald-900 to-sky-900 text-white rounded-3xl p-6 sm:p-8 shadow-lg">
        {/* v24.34: cherry corner (top-right only — the title sits left). */}
        <CherryCluster className="absolute -top-2 -right-2 w-24 sm:w-36 -scale-x-100" />
        <div className="flex items-center gap-3 mb-2">
          <Trophy className="w-8 h-8 text-amber-400" />
          <h1 className="text-2xl sm:text-3xl font-black">အားကစားပြိုင်ပွဲများ</h1>
        </div>
        <p className="text-emerald-100 text-sm">အားကစားအမျိုးအစားအလိုက် ရလဒ်များ၊ စည်းမျဉ်းများနှင့် အားကစားသမားများ</p>
        {/* v24.28: menu merged အားကစား + ဆုတံဆိပ် into one entry —
            the medal tally stays reachable from here. */}
        <Link to="/medals" className="mt-4 inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/30 rounded-xl px-4 py-2.5 text-sm font-bold transition">
          <Award className="w-4 h-4" /> ဆုတံဆိပ်ဇယား ကြည့်ရန်
        </Link>
        {/* v24.39: the six sports' rules, association + international. */}
        <Link to="/sports/rules" className="mt-3 ml-0 sm:ml-2 inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/30 rounded-xl px-4 py-2.5 text-sm font-bold transition">
          <Info className="w-4 h-4" /> အားကစား စည်းမျဉ်းများ
        </Link>
      </div>

      <UniversalSearchInput value={searchQuery} onChange={setSearchQuery} label="အားကစား ရှာဖွေရန်" placeholder="အသင်း၊ ကစားသမား၊ ကျောင်း၊ နေရာ၊ ရလဒ် — ဘာရိုက်ရိုက် ရှာဖွေပါ..." />
      {searching && (
        <p className="text-xs sm:text-sm text-slate-500">အားကစား အမျိုးအစားအားလုံးထဲမှ ရှာဖွေပြနေပါသည် — ပွဲစဉ်များ “ရလဒ်များ” တွင်၊ ကစားသမားများ “အားကစားသမားများ” တွင် ရှိပါသည်။</p>
      )}

      <div className="flex overflow-x-auto bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm gap-1 snap-x">
        {DEFAULT_SPORTS_TYPES.map(sport => (
          <button
            key={sport}
            onClick={() => setActiveSport(sport)}
            className={`px-4 py-3 text-xs sm:text-sm font-bold rounded-lg whitespace-nowrap transition shrink-0 snap-start ${activeSport === sport ? 'bg-sky-900 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            {stripEnParenthetical(sport)}
          </button>
        ))}
      </div>

      <div className="flex overflow-x-auto bg-slate-100 p-1 rounded-xl gap-1">
        <button onClick={() => setViewTab('results')} className={`px-4 py-3 text-xs font-bold rounded-lg whitespace-nowrap ${viewTab === 'results' ? 'bg-white text-sky-900 shadow-sm' : 'text-slate-500'}`}>ရလဒ်များ</button>
        <button onClick={() => setViewTab('rules')} className={`px-4 py-3 text-xs font-bold rounded-lg whitespace-nowrap ${viewTab === 'rules' ? 'bg-white text-sky-900 shadow-sm' : 'text-slate-500'}`}>စည်းမျဉ်းနှင့် သတင်းအချက်အလက်</button>
        <button onClick={() => setViewTab('officials')} className={`px-4 py-3 text-xs font-bold rounded-lg whitespace-nowrap ${viewTab === 'officials' ? 'bg-white text-sky-900 shadow-sm' : 'text-slate-500'}`}>ဒိုင်နှင့် ကော်မတီ</button>
        <button onClick={() => setViewTab('athletes')} className={`px-4 py-3 text-xs font-bold rounded-lg whitespace-nowrap ${viewTab === 'athletes' ? 'bg-white text-sky-900 shadow-sm' : 'text-slate-500'}`}>အားကစားသမားများ</button>
      </div>

      {viewTab === 'results' ? (
        <div className="space-y-4 animate-in fade-in">
          <div className="flex bg-slate-100 p-1 rounded-xl max-w-md mx-auto">
            {(['upcoming', 'ongoing', 'finished'] as const).map(tab => (
              <button key={tab} onClick={() => setActiveStatus(tab)} className={`flex-1 py-3 text-xs font-bold rounded-lg transition ${activeStatus === tab ? 'bg-white text-sky-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                {tab === 'upcoming' ? 'လာမည့်ပွဲစဉ်' : tab === 'ongoing' ? 'ယှဉ်ပြိုင်နေဆဲ' : 'ပြီးဆုံးပြီး'}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-sky-600" /></div>
          ) : loadError ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 font-semibold">
              အားကစားပွဲစဉ်များ ဖတ်မရပါ။ အင်တာနက် စစ်ပြီး စာမျက်နှာကို ပြန်ဖွင့်ပါ။
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 font-semibold">
              {stripEnParenthetical(activeSport)} အတွက် {activeStatus === 'finished' ? 'ပြီးဆုံးပြီး ပွဲစဉ်များ' : 'ပွဲစဉ်များ'} မရှိသေးပါ။
            </div>
          ) : (
            <div className="space-y-4">
              {filteredEvents.map(event => (
                <div key={event.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="bg-slate-50 p-4 border-b border-slate-200">
                    <h3 className="font-bold text-slate-900 text-base">{event.title}</h3>
                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-1 flex-wrap">
                      <span className="flex items-center gap-1 shrink-0"><Calendar className="w-3.5 h-3.5 shrink-0" /> {formatAnnouncementDate(event.startDate)}</span>
                      {/* v24.18: event time, same Clock pattern as the match
                          rows below — shown only when the event has a time;
                          old events without one show nothing, never a fake. */}
                      {event.startTime && (
                        <span className="flex items-center gap-1 shrink-0"><Clock className="w-3.5 h-3.5 shrink-0" /> {event.startTime}</span>
                      )}
                      <span className="flex items-center gap-1 min-w-0"><MapPin className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{event.location}</span></span>
                    </div>
                  </div>
                  <div className="p-4 space-y-2">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">{event.status === 'finished' ? 'ပွဲရလဒ်များ' : 'ပွဲစဉ်များ'}</h4>
                    {event.results && event.results.length > 0 ? (
                      event.results.map(match => (
                        <div key={match.id} className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-100">
                          <div className={`flex-1 text-right min-w-0 ${match.winner === match.teamA ? 'text-sky-900' : 'text-slate-600'}`}>
                            <p className="font-bold break-words">{match.teamA}</p>
                            {match.winner === match.teamA && (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-100 border border-amber-200 rounded-full px-2 py-0.5 mt-1">
                                <Trophy className="w-3 h-3" /> အနိုင်
                              </span>
                            )}
                            {match.playerA && <p className="text-xs text-slate-500">{match.playerA}</p>}
                          </div>
                          <div className="flex flex-col items-center mx-2 shrink-0">
                            {hasScore(match) ? (
                              <div className="px-4 font-mono font-black text-lg text-slate-800 bg-white border border-slate-200 rounded-lg shadow-sm whitespace-nowrap">
                                {match.scoreA} - {match.scoreB}
                              </div>
                            ) : (
                              <div className="px-3 py-1.5 text-xs font-bold text-slate-500 bg-white border border-slate-200 rounded-lg shadow-sm whitespace-nowrap">
                                {event.status === 'finished' ? 'ရလဒ် မထည့်ရသေးပါ' : 'မကစားရသေးပါ'}
                              </div>
                            )}
                            {match.matchTime && (
                              <span className="text-xs text-sky-700 font-bold mt-1 bg-sky-50 px-2 py-0.5 rounded border border-sky-200 inline-flex items-center gap-1">
                                <Clock className="w-2.5 h-2.5" />{match.matchTime}
                              </span>
                            )}
                          </div>
                          <div className={`flex-1 text-left min-w-0 ${match.winner === match.teamB ? 'text-sky-900' : 'text-slate-600'}`}>
                            <p className="font-bold break-words">{match.teamB}</p>
                            {match.winner === match.teamB && (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-100 border border-amber-200 rounded-full px-2 py-0.5 mt-1">
                                <Trophy className="w-3 h-3" /> အနိုင်
                              </span>
                            )}
                            {match.playerB && <p className="text-xs text-slate-500">{match.playerB}</p>}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500 italic">ရလဒ် မထည့်ရသေးပါ</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : viewTab === 'athletes' ? (
        athletesLoaded ? (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4 animate-in fade-in">
            <h3 className="font-bold text-lg text-sky-950 border-b pb-2 flex items-center gap-2"><UserCheck className="w-5 h-5 text-sky-600"/> အားကစားသမား စာရင်း</h3>
            {athletes.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600 border-b">
                    <tr>
                      <th className="p-3 font-bold">အမည်</th>
                      <th className="p-3 font-bold">အတန်း</th>
                      <th className="p-3 font-bold">အသက်</th>
                      <th className="p-3 font-bold">ကျောင်း</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {athletes.map(a => (
                      <tr key={a.id} className="hover:bg-slate-50">
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            {a.photoUrl && !brokenAthleteIds.has(a.id) ? (
                              <img src={cloudinaryThumbUrl(a.photoUrl, 96)} alt={a.name} loading="lazy" decoding="async" onError={() => setBrokenAthleteIds(prev => new Set(prev).add(a.id))} className="w-8 h-8 rounded-full object-cover border" />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-500"><UserCheck className="w-4 h-4"/></div>
                            )}
                            <span className="font-bold text-slate-900">{a.name}</span>
                          </div>
                        </td>
                        <td className="p-3">{a.grade}</td>
                        <td className="p-3 font-mono">{a.age}</td>
                        <td className="p-3 text-sky-800 font-semibold">{a.school}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="text-sm text-slate-500">အားကစားသမား မထည့်ရသေးပါ။</p>}
          </div>
        ) : (
          <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-sky-600" /></div>
        )
      ) : infoLoading ? (
        <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-sky-600" /></div>
      ) : viewTab === 'rules' ? (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4 animate-in fade-in">
          <h3 className="font-bold text-lg text-sky-950 border-b pb-2 flex items-center gap-2"><Info className="w-5 h-5 text-sky-600"/> စည်းမျဉ်းနှင့် အချက်အလက်</h3>
          {sportInfo?.rules ? <p className="text-sm text-slate-700 whitespace-pre-line bg-slate-50 p-4 rounded-xl border">{sportInfo.rules}</p> : <p className="text-sm text-slate-500">စည်းမျဉ်း မထည့်ရသေးပါ။</p>}
          {sportInfo?.info && <p className="text-sm text-slate-600 whitespace-pre-line">{sportInfo.info}</p>}
        </div>
      ) : (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4 animate-in fade-in">
          <h3 className="font-bold text-lg text-sky-950 border-b pb-2 flex items-center gap-2"><Shield className="w-5 h-5 text-sky-600"/> ဒိုင်နှင့် ကော်မတီဝင်များ</h3>
          {sportInfo?.officials && sportInfo.officials.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3">
              {sportInfo.officials.map(o => (
                <div key={o.id} className="bg-slate-50 p-3 rounded-xl border text-sm">
                  <p className="font-bold text-slate-900">{o.name}</p>
                  <p className="text-sky-700 font-semibold">{o.role}</p>
                  {o.phone && <a href={`tel:${cleanDialNumber(o.phone)}`} className="text-sky-700 font-mono mt-1 text-xs hover:underline break-all block">{o.phone}</a>}
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-slate-500">ဒိုင်များ မထည့်ရသေးပါ။</p>}
        </div>
      )}
    </div>
  );
}
