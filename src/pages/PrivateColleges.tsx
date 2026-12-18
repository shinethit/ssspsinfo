// v24.40: ပုဂ္ဂလိကကောလိပ်များ — the Ministry of Education private
// college list, bundled in this lazy page chunk (precached, so it works
// offline). Its own route under ကျောင်းများ, never mixed with the Shan
// South member schools or the nationwide list: those are different
// lists with different counts, and a tab inside either would blur that.
//
// Compact (user rules): title + count + ⓘ on one row, search and the
// township dropdown share the next, no horizontal scroll anywhere, and
// a big screen fills with two/three card columns instead of a narrow
// strip. No region/state filter — rows 63-72 state only a township, so
// a region would be a guess (see src/data/privateColleges.ts).
import { useDeferredValue, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, ExternalLink, GraduationCap, MapPin, Search } from 'lucide-react';
import {
  PRIVATE_COLLEGES,
  PRIVATE_COLLEGES_RETRIEVED,
  PRIVATE_COLLEGES_SOURCE_URL,
} from '../data/privateColleges';
import { collegeTownships, filterPrivateColleges } from '../lib/privateColleges';
import { toMyanmarDigits } from '../lib/myanmarDigits';
import { useInAppBack } from '../hooks/useInAppBack';
import InfoTip from '../components/ui/InfoTip';

const num = (n: number) => toMyanmarDigits(n.toLocaleString('en-US'));
const TOWNSHIPS = collegeTownships(PRIVATE_COLLEGES);

export default function PrivateColleges() {
  const goBack = useInAppBack();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('search') || '');
  const deferredQuery = useDeferredValue(query);
  const [township, setTownship] = useState('');

  const results = useMemo(
    () => filterPrivateColleges(PRIVATE_COLLEGES, deferredQuery, township),
    [deferredQuery, township],
  );
  const hasFilters = !!(query || township);

  return (
    <div className="w-full max-w-full mx-auto pb-10 overflow-x-clip space-y-2.5 min-w-0">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 pb-2 border-b border-slate-200/80">
        <div className="flex items-center gap-2 min-w-0 flex-1 basis-64">
          <button
            type="button"
            onClick={goBack}
            className="px-2.5 py-2.5 min-h-[40px] rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-950 transition flex items-center gap-1.5 text-xs font-bold shrink-0 cursor-pointer shadow-2xs"
            title="နောက်သို့"
          >
            <ArrowLeft className="w-4 h-4 text-sky-800" />
            <span>နောက်သို့</span>
          </button>
          <GraduationCap className="hidden sm:block w-6 h-6 text-sky-600 shrink-0" />
          <h2 className="text-base sm:text-xl font-extrabold text-sky-950 leading-snug">
            ပုဂ္ဂလိကကောလိပ်များ
          </h2>
          <span className="text-xs sm:text-sm font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 shrink-0">
            {num(PRIVATE_COLLEGES.length)} ကျောင်း
          </span>
          <InfoTip text="ပုဂ္ဂလိကကောလိပ်အဖြစ်ဖွင့်လှစ်ခွင့်ပြုထားသော ကျောင်းစာရင်း — ပညာရေးဝန်ကြီးဌာန စာမျက်နှာမှ ရယူထားခြင်း ဖြစ်ပါသည်။ အသင်းဝင်ကျောင်းများနှင့် နိုင်ငံတစ်ဝန်း ကျောင်းစာရင်းတို့နှင့် သီးခြား စာရင်း ဖြစ်ပါသည်။" />
        </div>
        <Link
          to="/nationwide-schools"
          className="hidden sm:block text-xs font-semibold text-slate-600 hover:text-sky-800 px-2 py-1 rounded-lg hover:bg-slate-100 transition shrink-0 ml-auto"
        >
          နိုင်ငံတစ်ဝန်း ကျောင်းစာရင်း ➔
        </Link>
      </div>

      <div className="bg-white p-2.5 sm:p-3 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_220px_auto] gap-2 items-center">
          <div className="relative flex items-center w-full min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
            <input
              id="colleges-search"
              type="text"
              placeholder="ကောလိပ်အမည်၊ လိပ်စာ သို့မဟုတ် မြို့နယ်ဖြင့် ရှာဖွေရန်..."
              aria-label="ရှာဖွေရန်"
              className="w-full min-w-0 pl-9 pr-8 py-2 min-h-[42px] rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-hidden text-xs sm:text-sm bg-white font-medium"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 cursor-pointer"
                title="ရှာဖွေမှု ရှင်းလင်းမည်"
              >
                ✕
              </button>
            )}
          </div>
          <div className="min-w-0">
            <label htmlFor="colleges-township" className="sr-only">
              မြို့နယ်
            </label>
            <select
              id="colleges-township"
              aria-label="မြို့နယ်"
              className="w-full min-w-0 min-h-[42px] px-2.5 py-2 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-hidden text-xs sm:text-sm bg-white font-medium"
              value={township}
              onChange={(e) => setTownship(e.target.value)}
            >
              <option value="">မြို့နယ် အားလုံး</option>
              {TOWNSHIPS.map(({ township: t, count }) => (
                <option key={t} value={t}>
                  {t} ({num(count)})
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-700 whitespace-nowrap">
              တွေ့ရှိမှု <span className="text-sky-800">{num(results.length)}</span> ကျောင်း
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setTownship('');
                }}
                title="စစ်ထုတ်မှုအားလုံး ရှင်းမည်"
                className="text-xs font-bold text-rose-700 hover:text-rose-900 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 transition cursor-pointer shrink-0"
              >
                ရှင်းမည်
              </button>
            )}
          </div>
        </div>
      </div>

      {results.length > 0 ? (
        <ul className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-2">
          {results.map((c) => (
            <li
              key={c.serial}
              data-college-row=""
              className="bg-white rounded-2xl border border-slate-200 shadow-2xs px-3.5 py-3 min-w-0"
            >
              <div className="flex items-start justify-between gap-2 min-w-0">
                <p className="text-sm sm:text-base font-extrabold text-slate-900 break-words min-w-0">
                  {c.name}
                </p>
                <span className="shrink-0 text-xs font-bold text-slate-400">စဉ် {num(c.serial)}</span>
              </div>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-600 break-words flex gap-1">
                <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
                <span className="min-w-0">{c.address}</span>
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-sky-800 break-words flex gap-1">
                <CalendarDays className="w-3.5 h-3.5 mt-0.5 shrink-0 text-sky-600" />
                <span className="min-w-0">ဖွင့်လှစ်ခွင့်ပြုသည့် ကာလ — {c.period}</span>
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm font-bold text-slate-600 bg-white border border-slate-200 rounded-2xl px-4 py-6 text-center">
          ကိုက်ညီသော ကောလိပ် မတွေ့ပါ — စစ်ထုတ်မှုကို ပြန်စစ်ပါ။
        </p>
      )}

      {/* Honest source note, visible — not hidden behind the ⓘ, because
          the clipped period and the missing update date matter. */}
      <div className="bg-sky-50 border border-sky-200 rounded-2xl px-3.5 py-3 text-xs sm:text-sm text-slate-700 break-words space-y-1">
        <p>
          မူရင်း — ပညာရေးဝန်ကြီးဌာန (moe.gov.mm) ၏ “ပုဂ္ဂလိကကောလိပ်များစာရင်း”၊ {PRIVATE_COLLEGES_RETRIEVED} တွင်
          ရယူထားပါသည်။ ဝန်ကြီးဌာန စာမျက်နှာတွင် ပြင်ဆင်သည့်ရက် မပြထားပါ။
        </p>
        <p>
          ရယူထားသော မူရင်းဖိုင်တွင် ဖွင့်လှစ်ခွင့်ပြုသည့် ကာလ၏ စတင်ရက်သာ ပါဝင်ပြီး အဆုံးရက်စွဲ မပါပါ —
          ထို့ကြောင့် စတင်ရက်ကို မူရင်းအတိုင်းသာ ပြထားပြီး ကောလိပ်တစ်ခုချင်းကို သက်တမ်းကုန်/မကုန် မသတ်မှတ်ထားပါ။
          ကာလအပြည့်အစုံကို ဝန်ကြီးဌာန စာမျက်နှာတွင် ကြည့်ပါ။
        </p>
        <a
          href={PRIVATE_COLLEGES_SOURCE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-bold text-sky-800 hover:text-sky-950 break-all"
        >
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          {PRIVATE_COLLEGES_SOURCE_URL}
        </a>
      </div>
    </div>
  );
}
