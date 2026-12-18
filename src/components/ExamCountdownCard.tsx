// v24.42: the matriculation-exam countdown on Home, directly under the
// hero. Bundled data only (src/data/matriculationExam.ts) — it shows
// offline and even when the school data failed to load, which is why it
// sits above the load-error notice. The whole card is one link to the
// full timetable. Once the last paper has ended it renders nothing at
// all: no stale ၀ ၀ ၀ ၀ on Home for the rest of the year (the timetable
// page itself stays in the menu and says the exam has finished).
//
// Compact (user rules): title row, one row of four boxes beside the
// subject line on a big screen, stacked on a phone, no horizontal
// scroll at any width. Ticks every second; the clock is Asia/Yangon
// whatever the device timezone is (src/lib/examCountdown.ts).
import { Link } from 'react-router-dom';
import { CalendarClock, ChevronRight } from 'lucide-react';
import { EXAM_TIME_LABEL_SHORT, MATRICULATION_EXAM_YEAR } from '../data/matriculationExam';
import { formatExamDate, getExamStatus } from '../lib/examCountdown';
import { toMyanmarDigits } from '../lib/myanmarDigits';
import { useNow } from '../hooks/useNow';
import { CherryBlossom } from './Cherry';

const num = (n: number) => toMyanmarDigits(String(n));
const pad = (n: number) => toMyanmarDigits(String(n).padStart(2, '0'));

export default function ExamCountdownCard({ linked = true }: { linked?: boolean }) {
  const now = useNow();
  const s = getExamStatus(now);
  if (s.phase === 'finished') return null;

  const boxes = [
    { value: num(s.remaining.days), label: 'ရက်' },
    { value: pad(s.remaining.hours), label: 'နာရီ' },
    { value: pad(s.remaining.minutes), label: 'မိနစ်' },
    { value: pad(s.remaining.seconds), label: 'စက္ကန့်' },
  ];

  // One honest line for where the exam stands right now.
  const headline =
    s.phase === 'in-progress' && s.current
      ? `ယနေ့ ဖြေဆိုနေဆဲ — ${s.current.subject} · ပြီးဆုံးရန် ကျန်`
      : s.phase === 'today-before' && s.today
        ? `ယနေ့ ${s.today.subject} — စတင်ရန် ကျန်`
        : s.phase === 'today-after' && s.today
          ? `ယနေ့ ${s.today.subject} ပြီးပါပြီ — နောက်ဘာသာ စတင်ရန် ကျန်`
          : s.phase === 'between'
            ? 'နောက်ဘာသာ စတင်ရန် ကျန်'
            : 'စတင်ရန် ကျန်';

  // On Home the whole card links to the timetable; on the timetable
  // page itself it is a plain card, never a link back to itself.
  const className =
    'block min-w-0 overflow-x-clip rounded-2xl border border-pink-200 bg-gradient-to-br from-rose-50 via-white to-pink-50 p-3 sm:p-4 shadow-2xs' +
    (linked ? ' transition hover:border-pink-300 hover:shadow-sm' : '');
  const body = (
    <>
      <div className="flex items-center gap-1.5 min-w-0">
        <CherryBlossom className="w-5 h-5 shrink-0" />
        <h2 className="text-sm sm:text-lg font-extrabold text-sky-950 leading-snug min-w-0">
          {MATRICULATION_EXAM_YEAR} တက္ကသိုလ်ဝင်စာမေးပွဲ
        </h2>
        {linked && (
          <span className="ml-auto flex items-center gap-0.5 text-xs sm:text-sm font-bold text-rose-700 shrink-0">
            <CalendarClock className="w-4 h-4" />
            အချိန်စာရင်း
            <ChevronRight className="w-4 h-4" />
          </span>
        )}
      </div>

      <div className="mt-2 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 min-w-0">
        <div
          data-testid="exam-countdown-boxes"
          className="grid grid-cols-4 gap-1.5 sm:gap-2 sm:shrink-0"
          aria-label={`${headline} ${num(s.remaining.days)} ရက် ${num(s.remaining.hours)} နာရီ ${num(s.remaining.minutes)} မိနစ်`}
        >
          {boxes.map((b) => (
            <div
              key={b.label}
              className="min-w-0 sm:min-w-16 rounded-xl bg-sky-950 px-1 py-1.5 sm:px-2.5 text-center"
            >
              <div className="text-xl sm:text-2xl font-black leading-tight text-amber-300 tabular-nums">
                {b.value}
              </div>
              <div className="text-[11px] sm:text-xs font-semibold leading-tight text-sky-200">
                {b.label}
              </div>
            </div>
          ))}
        </div>

        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-bold text-rose-800 leading-snug break-words">
            {headline}
          </p>
          {s.next && (
            <p className="mt-0.5 text-xs sm:text-sm text-slate-700 leading-snug break-words">
              {/* On the morning of an exam day the next paper IS
                  today's, already named above — never repeat it as
                  "နောက်ဘာသာ". */}
              {s.phase !== 'today-before' && (
                <>
                  {s.phase === 'before' ? 'ပထမဘာသာ' : 'နောက်ဘာသာ'} —{' '}
                  <span className="font-extrabold text-sky-950">{s.next.subject}</span> ·{' '}
                </>
              )}
              {formatExamDate(s.next)} ({s.next.weekday}) · {EXAM_TIME_LABEL_SHORT}
            </p>
          )}
        </div>
      </div>
    </>
  );
  return linked ? (
    <Link to="/exam-timetable" data-testid="exam-countdown" className={className}>
      {body}
    </Link>
  ) : (
    <div data-testid="exam-countdown" className={className}>
      {body}
    </div>
  );
}
