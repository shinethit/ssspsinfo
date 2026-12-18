// v24.42: ၂၀၂၇ တက္ကသိုလ်ဝင်စာမေးပွဲ အချိန်စာရင်း — the full official
// timetable behind the Home countdown. Bundled in this lazy page chunk
// (precached by the service worker, so it opens offline), one card per
// exam day: never a wide table, so there is no horizontal scroll on a
// phone and a big screen fills with two/three columns instead.
//
// Honest about the source: the announcement image shows only the
// matriculation table — the စက်မှု / စိုက်ပျိုး / မွေးမြူရေး table its
// heading also names is not in the picture, so this page says it is not
// included rather than guessing it. ၁၄-၃-၂၀၂၇ (တနင်္ဂနွေနေ့) has no
// row in the printed table, and that is stated too.
import { ArrowLeft, CalendarClock, Clock } from 'lucide-react';
import {
  EXAM_TIME_LABEL,
  MATRICULATION_EXAM_DAYS,
  MATRICULATION_EXAM_SOURCE,
  MATRICULATION_EXAM_YEAR,
} from '../data/matriculationExam';
import { examDayState, formatExamDate, getExamStatus } from '../lib/examCountdown';
import { toMyanmarDigits } from '../lib/myanmarDigits';
import { useInAppBack } from '../hooks/useInAppBack';
import { useNow } from '../hooks/useNow';
import ExamCountdownCard from '../components/ExamCountdownCard';
import InfoTip from '../components/ui/InfoTip';

export default function ExamTimetable() {
  const goBack = useInAppBack();
  const now = useNow();
  const status = getExamStatus(now);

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
          <CalendarClock className="hidden sm:block w-6 h-6 text-rose-600 shrink-0" />
          <h2 className="text-base sm:text-xl font-extrabold text-sky-950 leading-snug">
            {MATRICULATION_EXAM_YEAR} တက္ကသိုလ်ဝင်စာမေးပွဲ အချိန်စာရင်း
          </h2>
          <span className="text-xs sm:text-sm font-bold px-2 py-0.5 rounded-full bg-pink-100 text-rose-800 shrink-0">
            {toMyanmarDigits(String(MATRICULATION_EXAM_DAYS.length))} ရက်
          </span>
          <InfoTip text="၂၀၂၇ ခုနှစ် မတ်လတွင် ကျင်းပမည့် တက္ကသိုလ်ဝင်စာမေးပွဲ အချိန်စာရင်း — မြန်မာနိုင်ငံစာစစ်ဦးစီးဌာန ကြေညာချက်အတိုင်း ဖြစ်ပါသည်။ နေ့တိုင်း နံနက် (၉) နာရီမှ (၁၂) နာရီအထိ ဖြေဆိုရပါမည်။" />
        </div>
      </div>

      {/* The same live countdown as Home (it hides itself once the exam
          is over, when the finished note below takes its place). */}
      <ExamCountdownCard linked={false} />
      {status.phase === 'finished' && (
        <p className="text-sm font-bold text-slate-700 bg-white border border-slate-200 rounded-2xl px-4 py-3">
          {MATRICULATION_EXAM_YEAR} တက္ကသိုလ်ဝင်စာမေးပွဲ ပြီးဆုံးသွားပါပြီ။ အောက်ပါ
          အချိန်စာရင်းကို မှတ်တမ်းအဖြစ် ဆက်ပြထားပါသည်။
        </p>
      )}

      <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 min-w-0">
        {MATRICULATION_EXAM_DAYS.map((day) => {
          const state = examDayState(day, now);
          const isNext = status.next?.date === day.date && state !== 'today';
          return (
            <li
              key={day.date}
              data-testid="exam-day"
              data-date={day.date}
              className={`min-w-0 rounded-2xl border p-3.5 shadow-2xs ${
                state === 'today'
                  ? 'border-rose-300 bg-rose-50 ring-1 ring-rose-200'
                  : state === 'done'
                    ? 'border-slate-200 bg-slate-50'
                    : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <p
                  className={`text-base sm:text-lg font-black leading-snug ${
                    state === 'done' ? 'text-slate-500' : 'text-sky-950'
                  }`}
                >
                  {formatExamDate(day)}
                </p>
                <p className="text-xs sm:text-sm font-bold text-slate-600">({day.weekday})</p>
                {state === 'today' && (
                  <span className="ml-auto shrink-0 text-xs font-extrabold px-2 py-0.5 rounded-full bg-rose-600 text-white">
                    ယနေ့
                  </span>
                )}
                {state === 'done' && (
                  <span className="ml-auto shrink-0 text-xs font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">
                    ပြီးပါပြီ
                  </span>
                )}
                {isNext && (
                  <span className="ml-auto shrink-0 text-xs font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                    နောက်လာမည့်
                  </span>
                )}
              </div>
              <p
                className={`mt-1 text-lg sm:text-xl font-extrabold leading-snug break-words ${
                  state === 'done' ? 'text-slate-500' : 'text-rose-800'
                }`}
              >
                {day.subject}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-700">
                <Clock className="w-4 h-4 shrink-0 text-sky-600" />
                {EXAM_TIME_LABEL}
              </p>
            </li>
          );
        })}
      </ul>

      {/* Honest source note, visible — not hidden behind the ⓘ. */}
      <div className="bg-sky-50 border border-sky-200 rounded-2xl px-3.5 py-3 text-xs sm:text-sm text-slate-700 break-words space-y-1">
        <p>
          မူရင်း — {MATRICULATION_EXAM_SOURCE}။ ရက်၊ နေ့၊ အချိန်နှင့် ဘာသာရပ်များကို
          ကြေညာချက် အချိန်စာရင်းအတိုင်း ပြထားပါသည်။
        </p>
        <p>
          ကြေညာချက် အချိန်စာရင်းတွင် ၁၄-၃-၂၀၂၇ (တနင်္ဂနွေနေ့) အတွက် ဘာသာရပ် မပါပါ။
          စက်မှု၊ စိုက်ပျိုး၊ မွေးမြူရေး တက္ကသိုလ်ဝင်စာမေးပွဲ အချိန်စာရင်းမှာ ရရှိထားသော
          ကြေညာချက် ပုံတွင် မပါဝင်သောကြောင့် ဤစာမျက်နှာတွင် မပြထားပါ။
        </p>
      </div>
    </div>
  );
}
