// v24.42: ၂၀၂၇ ခုနှစ် တက္ကသိုလ်ဝင်စာမေးပွဲ အချိန်စာရင်း — the official
// timetable, in this one file so the Home countdown and the timetable
// page can never disagree.
//
// Source, read cell by cell off the announcement image the user supplied
// (2026-12-18): ပြည်ထောင်စုသမ္မတမြန်မာနိုင်ငံတော်အစိုးရ,
// ပညာရေးဝန်ကြီးဌာန, မြန်မာနိုင်ငံစာစစ်ဦးစီးဌာန, ကြေညာချက်,
// ၂၀၂၆ ခုနှစ် ဒီဇင်ဘာလ (၁၇) ရက် — "၂၀၂၇ ခုနှစ် မတ်လတွင် ကျင်းပမည့်
// တက္ကသိုလ်ဝင်စာမေးပွဲနှင့် စက်မှု စိုက်ပျိုး မွေးမြူရေး
// တက္ကသိုလ်ဝင်စာမေးပွဲများကို အောက်ပါ အချိန်စာရင်းများအရ
// ကျင်းပမည်ဖြစ်ပါသည်", then the table headed
// "၂၀၂၇ ခုနှစ် တက္ကသိုလ်ဝင်စာမေးပွဲအချိန်စာရင်း" with exactly the six
// rows below, every row နံနက် (၉) နာရီမှ (၁၂) နာရီအထိ.
//
// Only that first table is visible in the image — it ends under the
// ၁၆-၃-၂၀၂၇ row, so the စက်မှု / စိုက်ပျိုး / မွေးမြူရေး table the
// heading also names is NOT in the picture and is NOT guessed here. The
// page says so plainly. ၁၄-၃-၂၀၂၇ (တနင်္ဂနွေနေ့) has no row in the
// printed table either. Every printed weekday was checked against the
// real 2027 calendar (Asia/Yangon) and matches; a unit test re-checks
// that so a typo here cannot ship quietly.

export interface ExamDay {
  /** Yangon calendar date, ISO 'YYYY-MM-DD'. */
  date: string;
  /** Weekday exactly as printed in the announcement. */
  weekday: string;
  /** Subject exactly as printed ('/' = either paper, as printed). */
  subject: string;
}

export const MATRICULATION_EXAM_YEAR = '၂၀၂၇';

/** နံနက် (၉) နာရီမှ (၁၂) နာရီအထိ — same on every printed row. */
export const EXAM_START_HOUR_YANGON = 9;
export const EXAM_END_HOUR_YANGON = 12;
export const EXAM_TIME_LABEL = 'နံနက် (၉) နာရီမှ (၁၂) နာရီအထိ';
/** The same hours, short, for the compact Home card line. */
export const EXAM_TIME_LABEL_SHORT = 'နံနက် (၉)–(၁၂) နာရီ';

export const MATRICULATION_EXAM_DAYS: ExamDay[] = [
  { date: '2027-03-10', weekday: 'ဗုဒ္ဓဟူးနေ့', subject: 'မြန်မာစာ' },
  { date: '2027-03-11', weekday: 'ကြာသပတေးနေ့', subject: 'အင်္ဂလိပ်စာ' },
  { date: '2027-03-12', weekday: 'သောကြာနေ့', subject: 'သင်္ချာ' },
  { date: '2027-03-13', weekday: 'စနေနေ့', subject: 'ဓာတုဗေဒ/ပထဝီဝင်' },
  { date: '2027-03-15', weekday: 'တနင်္လာနေ့', subject: 'ရူပဗေဒ/သမိုင်း' },
  { date: '2027-03-16', weekday: 'အင်္ဂါနေ့', subject: 'ဇီဝဗေဒ/ဘောဂဗေဒ' },
];

export const MATRICULATION_EXAM_SOURCE =
  'ပညာရေးဝန်ကြီးဌာန၊ မြန်မာနိုင်ငံစာစစ်ဦးစီးဌာန ကြေညာချက် — ၂၀၂၆ ခုနှစ် ဒီဇင်ဘာလ (၁၇) ရက်';
