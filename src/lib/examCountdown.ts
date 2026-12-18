// v24.42: matriculation-exam countdown logic, pure and unit-tested.
//
// The exam clock is Asia/Yangon whatever timezone the phone or computer
// is set to. Myanmar is UTC+6:30 all year (no daylight saving), so a
// Yangon wall-clock time is one fixed instant: Date.UTC(...) minus
// 6.5 hours. Nothing here ever asks the device what its local date or
// hour is — a phone left on another country's timezone, or a family
// member abroad, still counts down to ၉ နာရီ in Myanmar. The tests
// prove that with instants whose UTC / foreign date differs from the
// Yangon date.
import {
  EXAM_END_HOUR_YANGON,
  EXAM_START_HOUR_YANGON,
  MATRICULATION_EXAM_DAYS,
  type ExamDay,
} from '../data/matriculationExam';
import { toMyanmarDigits } from './myanmarDigits';

export const YANGON_OFFSET_MS = 6.5 * 60 * 60 * 1000;

/** The real instant of `hour`:00 Yangon time on an ISO Yangon date. */
export function yangonInstant(date: string, hour: number): number {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d, hour, 0, 0, 0) - YANGON_OFFSET_MS;
}

export const examStartMs = (day: ExamDay) => yangonInstant(day.date, EXAM_START_HOUR_YANGON);
export const examEndMs = (day: ExamDay) => yangonInstant(day.date, EXAM_END_HOUR_YANGON);

/** The Yangon calendar date ('YYYY-MM-DD') an instant falls on. */
export function yangonDateOf(nowMs: number): string {
  const t = new Date(nowMs + YANGON_OFFSET_MS);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

/** '2027-03-09' -> '၉-၃-၂၀၂၇', the shape the announcement prints. */
export function formatExamDate(day: ExamDay): string {
  const [y, m, d] = day.date.split('-').map(Number);
  return toMyanmarDigits(`${d}-${m}-${y}`);
}

export interface Remaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/**
 * A duration split for the countdown boxes. Whole units only, never
 * negative: ၈၁ ရက် ၂၀ နာရီ … is the real time left until the paper
 * starts, not a calendar-day guess that would disagree with the clock
 * beside it.
 */
export function splitRemaining(ms: number): Remaining {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

export type ExamPhase =
  /** Before the first exam day (Yangon). */
  | 'before'
  /** An exam day in Yangon, the paper has not started yet. */
  | 'today-before'
  /** Inside နံနက် ၉–၁၂ on an exam day. */
  | 'in-progress'
  /** Today's paper is over, another is still to come. */
  | 'today-after'
  /** Between exam days — in 2027 that is Sunday ၁၄-၃, which the
   *  printed table has no row for. */
  | 'between'
  /** The last paper has ended. */
  | 'finished';

export interface ExamStatus {
  phase: ExamPhase;
  /** Today's exam in Yangon, if today is an exam day. */
  today: ExamDay | null;
  /** The paper being sat right now, if any. */
  current: ExamDay | null;
  /** The next paper still to start, if any. */
  next: ExamDay | null;
  /**
   * What the countdown boxes count to: the end of the paper being sat,
   * otherwise the start of the next paper. null once finished.
   */
  targetMs: number | null;
  remaining: Remaining;
}

export function getExamStatus(
  nowMs: number,
  days: ExamDay[] = MATRICULATION_EXAM_DAYS,
): ExamStatus {
  const today = days.find((d) => d.date === yangonDateOf(nowMs)) ?? null;
  const current = days.find((d) => nowMs >= examStartMs(d) && nowMs < examEndMs(d)) ?? null;
  const next = days.find((d) => examStartMs(d) > nowMs) ?? null;
  const last = days[days.length - 1];

  let phase: ExamPhase;
  if (nowMs >= examEndMs(last)) phase = 'finished';
  else if (current) phase = 'in-progress';
  else if (today && nowMs < examStartMs(today)) phase = 'today-before';
  else if (today) phase = 'today-after';
  else if (nowMs < yangonInstant(days[0].date, 0)) phase = 'before';
  else phase = 'between';

  const targetMs =
    phase === 'finished' ? null : current ? examEndMs(current) : next ? examStartMs(next) : null;

  return {
    phase,
    today,
    current,
    next,
    targetMs,
    remaining: splitRemaining(targetMs === null ? 0 : targetMs - nowMs),
  };
}

/** One timetable row's state, for the page's badge/highlight. */
export function examDayState(day: ExamDay, nowMs: number): 'done' | 'today' | 'upcoming' {
  if (nowMs >= examEndMs(day)) return 'done';
  if (day.date === yangonDateOf(nowMs)) return 'today';
  return 'upcoming';
}
