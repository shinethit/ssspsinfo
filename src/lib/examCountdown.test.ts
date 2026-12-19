import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  EXAM_TIME_LABEL,
  MATRICULATION_EXAM_DAYS,
  MATRICULATION_EXAM_SOURCE,
} from '../data/matriculationExam';
import {
  examDayState,
  examEndMs,
  examStartMs,
  formatExamDate,
  getExamStatus,
  splitRemaining,
  yangonDateOf,
  yangonInstant,
} from './examCountdown';

// v24.42 matriculation timetable + countdown. Windows: repo paths are
// split on BOTH separators and re-joined with join() (native
// separators), and no filesystem path is ever compared to a string
// literal, so backslash paths on the user's Windows machine behave
// exactly as here — the backslash case is exercised directly below.
function readRepoFile(rel: string): string {
  return readFileSync(join(process.cwd(), ...rel.split(/[\\/]/)), 'utf8').replace(/\r\n/g, '\n');
}

/** A Yangon wall-clock moment, e.g. yangon('2027-03-10', 10, 30). */
const yangon = (date: string, h = 0, m = 0, s = 0) =>
  yangonInstant(date, 0) + ((h * 60 + m) * 60 + s) * 1000;

describe('the printed timetable (v24.42)', () => {
  it('is exactly the six rows of the 2026-12-17 announcement, in order', () => {
    expect(MATRICULATION_EXAM_DAYS).toEqual([
      { date: '2027-03-10', weekday: 'ဗုဒ္ဓဟူးနေ့', subject: 'မြန်မာစာ' },
      { date: '2027-03-11', weekday: 'ကြာသပတေးနေ့', subject: 'အင်္ဂလိပ်စာ' },
      { date: '2027-03-12', weekday: 'သောကြာနေ့', subject: 'သင်္ချာ' },
      { date: '2027-03-13', weekday: 'စနေနေ့', subject: 'ဓာတုဗေဒ/ပထဝီဝင်' },
      { date: '2027-03-15', weekday: 'တနင်္လာနေ့', subject: 'ရူပဗေဒ/သမိုင်း' },
      { date: '2027-03-16', weekday: 'အင်္ဂါနေ့', subject: 'ဇီဝဗေဒ/ဘောဂဗေဒ' },
    ]);
    // Sunday 14-3 has no row in the printed table — none invented here.
    expect(MATRICULATION_EXAM_DAYS.map((d) => d.date)).not.toContain('2027-03-14');
    expect(EXAM_TIME_LABEL).toBe('နံနက် (၉) နာရီမှ (၁၂) နာရီအထိ');
    expect(MATRICULATION_EXAM_SOURCE).toContain('မြန်မာနိုင်ငံစာစစ်ဦးစီးဌာန');
    expect(MATRICULATION_EXAM_SOURCE).toContain('ဒီဇင်ဘာလ (၁၇) ရက်');
  });

  it('every printed weekday is the real weekday of that 2027 date', () => {
    const my = ['တနင်္ဂနွေနေ့', 'တနင်္လာနေ့', 'အင်္ဂါနေ့', 'ဗုဒ္ဓဟူးနေ့', 'ကြာသပတေးနေ့', 'သောကြာနေ့', 'စနေနေ့'];
    for (const d of MATRICULATION_EXAM_DAYS) {
      const [y, m, day] = d.date.split('-').map(Number);
      expect(my[new Date(Date.UTC(y, m - 1, day)).getUTCDay()]).toBe(d.weekday);
    }
    // And the gap really is a Sunday.
    expect(new Date(Date.UTC(2027, 2, 14)).getUTCDay()).toBe(0);
  });

  it('dates print in the announcement shape, Myanmar digits', () => {
    expect(MATRICULATION_EXAM_DAYS.map(formatExamDate)).toEqual([
      '၁၀-၃-၂၀၂၇', '၁၁-၃-၂၀၂၇', '၁၂-၃-၂၀၂၇', '၁၃-၃-၂၀၂၇', '၁၅-၃-၂၀၂၇', '၁၆-၃-၂၀၂၇',
    ]);
  });
});

describe('the Yangon clock, whatever the device timezone (v24.42)', () => {
  it('၉ နာရီ in Yangon is 02:30 UTC; the last paper ends 05:30 UTC', () => {
    expect(examStartMs(MATRICULATION_EXAM_DAYS[0])).toBe(Date.parse('2027-03-10T02:30:00Z'));
    expect(examEndMs(MATRICULATION_EXAM_DAYS[5])).toBe(Date.parse('2027-03-16T05:30:00Z'));
  });

  it('an instant still on 9 March in UTC / New York is already exam day in Yangon', () => {
    // 2027-03-09T18:00Z = 10 March 00:30 in Yangon, 9 March afternoon
    // in New York. The card must say ယနေ့ မြန်မာစာ, not "tomorrow".
    const now = Date.parse('2027-03-09T18:00:00Z');
    expect(yangonDateOf(now)).toBe('2027-03-10');
    const s = getExamStatus(now);
    expect(s.phase).toBe('today-before');
    expect(s.today?.subject).toBe('မြန်မာစာ');
    expect(s.remaining).toEqual({ days: 0, hours: 8, minutes: 30, seconds: 0 });
  });

  it('an instant already on 10 March in Tokyo is not yet exam day in Yangon', () => {
    // 2027-03-09T16:00Z = 10 March 01:00 in Tokyo, 9 March 22:30 Yangon.
    const now = Date.parse('2027-03-09T16:00:00Z');
    expect(yangonDateOf(now)).toBe('2027-03-09');
    const s = getExamStatus(now);
    expect(s.phase).toBe('before');
    expect(s.today).toBeNull();
    expect(s.next?.subject).toBe('မြန်မာစာ');
    expect(s.remaining).toEqual({ days: 0, hours: 10, minutes: 30, seconds: 0 });
  });
});

describe('countdown phases (v24.42)', () => {
  it('before: from 18 Dec 2026 noon Yangon it is 81 days 21 hours to the first paper', () => {
    const s = getExamStatus(yangon('2026-12-18', 12));
    expect(s.phase).toBe('before');
    expect(s.next?.subject).toBe('မြန်မာစာ');
    expect(s.current).toBeNull();
    expect(s.remaining).toEqual({ days: 81, hours: 21, minutes: 0, seconds: 0 });
  });

  it('the boxes are the real duration, second for second', () => {
    const start = examStartMs(MATRICULATION_EXAM_DAYS[0]);
    const s = getExamStatus(start - (((1 * 24 + 2) * 60 + 3) * 60 + 4) * 1000);
    expect(s.remaining).toEqual({ days: 1, hours: 2, minutes: 3, seconds: 4 });
    expect(splitRemaining(-5000)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
    expect(splitRemaining(999)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  });

  it('in progress: inside နံနက် ၉–၁၂ it names today and counts to the end', () => {
    const s = getExamStatus(yangon('2027-03-10', 10, 30));
    expect(s.phase).toBe('in-progress');
    expect(s.current?.subject).toBe('မြန်မာစာ');
    expect(s.today?.subject).toBe('မြန်မာစာ');
    expect(s.next?.subject).toBe('အင်္ဂလိပ်စာ');
    expect(s.remaining).toEqual({ days: 0, hours: 1, minutes: 30, seconds: 0 });
    // Boundaries: 09:00 sharp is in, 08:59:59 is not, 12:00 sharp is over.
    expect(getExamStatus(yangon('2027-03-10', 9)).phase).toBe('in-progress');
    expect(getExamStatus(yangon('2027-03-10', 8, 59, 59)).phase).toBe('today-before');
    expect(getExamStatus(yangon('2027-03-10', 12)).phase).toBe('today-after');
  });

  it('today-after: the afternoon of an exam day counts to tomorrow', () => {
    const s = getExamStatus(yangon('2027-03-12', 15));
    expect(s.phase).toBe('today-after');
    expect(s.today?.subject).toBe('သင်္ချာ');
    expect(s.next?.subject).toBe('ဓာတုဗေဒ/ပထဝီဝင်');
    expect(s.remaining).toEqual({ days: 0, hours: 18, minutes: 0, seconds: 0 });
  });

  it('between: Sunday 14-3 has no paper and points at Monday', () => {
    const s = getExamStatus(yangon('2027-03-14', 10));
    expect(s.phase).toBe('between');
    expect(s.today).toBeNull();
    expect(s.current).toBeNull();
    expect(s.next?.subject).toBe('ရူပဗေဒ/သမိုင်း');
    expect(s.remaining).toEqual({ days: 0, hours: 23, minutes: 0, seconds: 0 });
  });

  it('the last paper: in progress with no next, then finished for good', () => {
    const sitting = getExamStatus(yangon('2027-03-16', 11, 59, 59));
    expect(sitting.phase).toBe('in-progress');
    expect(sitting.current?.subject).toBe('ဇီဝဗေဒ/ဘောဂဗေဒ');
    expect(sitting.next).toBeNull();
    expect(sitting.remaining).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 1 });

    for (const now of [yangon('2027-03-16', 12), yangon('2027-03-17', 9), yangon('2027-12-31', 9)]) {
      const s = getExamStatus(now);
      expect(s.phase).toBe('finished');
      expect(s.next).toBeNull();
      expect(s.current).toBeNull();
      expect(s.targetMs).toBeNull();
      expect(s.remaining).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
    }
  });

  it('row states for the timetable badges', () => {
    const now = yangon('2027-03-12', 10);
    expect(MATRICULATION_EXAM_DAYS.map((d) => examDayState(d, now))).toEqual([
      'done', 'done', 'today', 'upcoming', 'upcoming', 'upcoming',
    ]);
    // Before the exam nothing is done; after it everything is.
    expect(MATRICULATION_EXAM_DAYS.every((d) => examDayState(d, yangon('2026-12-18', 12)) === 'upcoming')).toBe(true);
    expect(MATRICULATION_EXAM_DAYS.every((d) => examDayState(d, yangon('2027-03-16', 12)) === 'done')).toBe(true);
  });
});

describe('wiring (v24.42)', () => {
  it('route, menu entry under သတင်းနှင့် ပွဲများ, and the Home card all exist', () => {
    const app = readRepoFile('src/App.tsx');
    expect(app).toContain('path="exam-timetable"');
    expect(app).toContain("import('./pages/ExamTimetable')");

    const layout = readRepoFile('src/components/Layout.tsx');
    const news = layout.indexOf("header: 'သတင်းနှင့် ပွဲများ'");
    const records = layout.indexOf("header: 'မှတ်တမ်းများ'");
    const entry = layout.indexOf("to: '/exam-timetable'");
    expect(news).toBeGreaterThan(-1);
    expect(entry).toBeGreaterThan(news);
    expect(entry).toBeLessThan(records);

    const home = readRepoFile('src/pages/Home.tsx');
    expect(home).toContain('<ExamCountdownCard />');
    // Directly under the hero, above the load-error notice: bundled
    // data must stand even when the school data failed.
    expect(home.indexOf('<ExamCountdownCard />')).toBeLessThan(home.indexOf('{loadError && !loading'));
    expect(home.indexOf('<ExamCountdownCard />')).toBeGreaterThan(home.indexOf('</section>'));
  });

  it('the card links to the timetable, ticks, and removes itself when finished', () => {
    const card = readRepoFile('src/components/ExamCountdownCard.tsx');
    expect(card).toContain('to="/exam-timetable"');
    expect(card).toContain("s.phase === 'finished') return null");
    expect(card).toContain('useNow()');
    expect(readRepoFile('src/hooks/useNow.ts')).toContain('setInterval(() => setNow(Date.now()), 1000)');
    // The timetable page must not link the card back to itself.
    expect(readRepoFile('src/pages/ExamTimetable.tsx')).toContain('<ExamCountdownCard linked={false} />');
  });

  it('no horizontal scroll, honest source and cropped-table note, offline chunk', () => {
    for (const rel of ['src/pages/ExamTimetable.tsx', 'src/components/ExamCountdownCard.tsx']) {
      const src = readRepoFile(rel);
      expect(src).not.toMatch(/overflow-x-(auto|scroll)/);
      expect(src).not.toContain('<table');
    }
    const page = readRepoFile('src/pages/ExamTimetable.tsx');
    expect(page).toContain('၁၄-၃-၂၀၂၇ (တနင်္ဂနွေနေ့) အတွက် ဘာသာရပ် မပါပါ');
    expect(page).toContain('စက်မှု၊ စိုက်ပျိုး၊ မွေးမြူရေး');
    expect(page).toContain('MATRICULATION_EXAM_SOURCE');
    // The precache plugin drops only the named heavy chunks, so this
    // page chunk is precached; the shell rule is untouched.
    const vite = readRepoFile('vite.config.ts');
    expect(vite).not.toContain('ExamTimetable');
    expect(vite).toContain("manifest.includes('/index.html')");
  });

  it('one data file: no exam date or subject is copied into the UI', () => {
    for (const rel of ['src/pages/ExamTimetable.tsx', 'src/components/ExamCountdownCard.tsx', 'src/lib/examCountdown.ts']) {
      const src = readRepoFile(rel);
      expect(src).not.toContain('2027-03-10');
      expect(src).not.toContain('ဇီဝဗေဒ/ဘောဂဗေဒ');
    }
  });

  it('changelog is short bullets, both languages, no management wording', () => {
    const v = readRepoFile('src/data/versions.ts');
    const entry = v.slice(v.indexOf("version: 'v24.42'"), v.indexOf("version: 'v24.41'"));
    expect(entry).toContain('တက္ကသိုလ်ဝင်စာမေးပွဲ');
    expect(entry).toContain('counts down live');
    expect(entry).toContain('isLatest: false'); // v24.43 is latest now
    expect(entry).not.toMatch(/Admin|အက်ဒမင်|Firestore/);
  });

  it('Windows backslash repo paths read the same file', () => {
    expect(readRepoFile('src\\data\\matriculationExam.ts')).toBe(
      readRepoFile('src/data/matriculationExam.ts'),
    );
    expect(readRepoFile('src\\pages\\ExamTimetable.tsx')).toBe(
      readRepoFile('src/pages/ExamTimetable.tsx'),
    );
  });
});
