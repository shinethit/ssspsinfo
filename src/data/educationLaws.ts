// v24.29: Myanmar education laws — static dataset compiled 2026-12-17
// from official sources only (see build record RESEARCH-EDUCATION-LAWS.md).
// Every entry's sourceUrl was fetched and verified at build time.
// Unverified details (e.g. the 2023 Private Education Law number) are
// deliberately omitted rather than guessed.
export type EducationLawCategory =
  | 'အထွေထွေ'
  | 'အခြေခံပညာ'
  | 'ကိုယ်ပိုင်ကျောင်း'
  | 'အသင်းအဖွဲ့'
  | 'အခြား';

export interface EducationLaw {
  id: string;
  titleMy: string;
  titleEn: string;
  year: number;
  /** Official law number as printed, or null when not officially verified. */
  lawNumber: string | null;
  enactedMy: string;
  /** Amendment note, empty when none found. */
  amendedMy: string;
  category: EducationLawCategory;
  summaryMy: string;
  sourceUrl: string;
  sourceLabelMy: string;
  /** true when sourceUrl holds the law text; false for a listing/news item. */
  fullText: boolean;
  /** Optional second official link (e.g. registration page). */
  extraUrl?: string;
  extraLabelMy?: string;
}

export const EDUCATION_LAW_CATEGORIES: EducationLawCategory[] = [
  'အထွေထွေ',
  'အခြေခံပညာ',
  'ကိုယ်ပိုင်ကျောင်း',
  'အသင်းအဖွဲ့',
  'အခြား',
];

export const EDUCATION_LAWS: EducationLaw[] = [
  {
    id: 'tuition-registration-directive-2026',
    titleMy: 'ဘာသာရပ်သင်ကိုယ်ပိုင်သင်တန်းများ မှတ်ပုံတင်ခွင့်ပြုလုပ်ရာတွင် လိုက်နာဆောင်ရွက်ရမည့် ညွှန်ကြားချက် (၂၀၂၆)',
    titleEn: 'Private Tuition Registration Directive 2026',
    year: 2026,
    lawNumber: 'ပညာရေးဝန်ကြီးဌာန ညွှန်ကြားချက်အမှတ် ၁/၂၀၂၆',
    enactedMy: '၁၃၈၈ ခု၊ နတ်တော်လဆန်း ၁ ရက် (၂၀၂၆ ခုနှစ် ဒီဇင်ဘာလ ၁၀ ရက်)',
    amendedMy: 'ဘာသာရပ်သင်ကိုယ်ပိုင်သင်တန်းဥပဒေသစ် ရေးဆွဲနေဆဲကာလအတွင်း ကျင့်သုံးရန်',
    category: 'ကိုယ်ပိုင်ကျောင်း',
    summaryMy:
      '၁၉၈၄ ခုနှစ် ဘာသာရပ်သင်ကိုယ်ပိုင်သင်တန်းဥပဒေကို အစားထိုးမည့် ဥပဒေသစ် ပြင်ဆင်ရေးဆွဲနေဆဲကာလအတွင်း ကျင့်သုံးရန် ပညာရေးဝန်ကြီးဌာနက ထုတ်ပြန်လိုက်သော ညွှန်ကြားချက် ဖြစ်သည်။ မှတ်ပုံတင်လျှောက်လွှာကို မြို့နယ်ပညာရေးမှူးရုံးသို့ တင်သွင်းရပြီး ခွင့်ပြုကာလ (၁) နှစ်၊ သင်တန်းမှတ်ပုံတင်ကြေး ကျပ် ၃၀၀,၀၀၀ နှင့် ဆရာမှတ်ပုံတင်ကြေး ကျပ် ၁၀၀,၀၀၀ ဖြစ်သည်။ တည်ထောင်သူတစ်ဦးသည် မြို့နယ်တစ်ခုအတွင်း သင်တန်း (၁) ခုသာ ဖွင့်နိုင်ပြီး အခြေခံပညာ၊ ဘုန်းတော်ကြီးသင်နှင့် ပုဂ္ဂလိကကျောင်းများနှင့် တွဲဖက်မဖွင့်ရ၊ Online သင်ကြားမည်ဆိုပါက လျှောက်လွှာတွင် တစ်ပါတည်း ဖော်ပြရမည်။ မူလတန်း၊ အလယ်တန်းနှင့် အထက်တန်းဆင့်အတွက် အများဆုံး ဘာသာရပ် (၃) ခု၊ တန်းခွဲတစ်ခုလျှင် သင်တန်းသား အများဆုံး (၄၀) ဦးနှင့် စုစုပေါင်း ၃၆၀ ဦးထက် မပိုရဘဲ ဆရာများမှာ ဘွဲ့ရပြီး မှတ်ပုံတင်လက်မှတ် ရှိရမည်။',
    sourceUrl: '/laws/tuition-registration-directive-2026.pdf',
    sourceLabelMy: 'ပညာရေးဝန်ကြီးဌာန ညွှန်ကြားချက်အမှတ် ၁/၂၀၂၆ — မူရင်း စာမျက်နှာ ၄ မျက်နှာ (PDF)',
    fullText: true,
  },
  {
    id: 'registration-of-associations-rules-2026',
    titleMy: 'အသင်းအဖွဲ့ မှတ်ပုံတင်ခြင်းဆိုင်ရာ နည်းဥပဒေများ (၂၀၂၆ နောက်ဆုံး)',
    titleEn: 'Registration of Associations Rules 2026',
    year: 2026,
    lawNumber: 'ပြည်ထဲရေးဝန်ကြီးဌာန အမိန့်ကြော်ငြာစာအမှတ် ၂၄၁/၂၀၂၆',
    enactedMy: '၂၀၂၆ ခုနှစ် မတ်လ ၁၂ ရက်',
    amendedMy: 'နောက်ဆုံး ထုတ်ပြန်ထားသော နည်းဥပဒေ',
    category: 'အသင်းအဖွဲ့',
    summaryMy:
      'အသင်းအဖွဲ့ မှတ်ပုံတင်ခြင်းဆိုင်ရာ ဥပဒေ (၂၀၂၂) ပုဒ်မ ၅၈ ပုဒ်မခွဲ (က) အရ ပြည်ထောင်စုအစိုးရအဖွဲ့၏ သဘောတူညီချက်ဖြင့် ပြည်ထဲရေးဝန်ကြီးဌာနက ၂၀၂၆ ခုနှစ်တွင် ထုတ်ပြန်လိုက်သော နောက်ဆုံး နည်းဥပဒေများ ဖြစ်သည်။ မှတ်ပုံတင်ရေးအဖွဲ့များ၏ တာဝန်များ၊ ပြည်တွင်းအသင်းအဖွဲ့နှင့် အစိုးရမဟုတ်သော နိုင်ငံတကာအသင်းအဖွဲ့များ မှတ်ပုံတင်ခြင်းနှင့် သက်တမ်းတိုးခြင်း လုပ်ထုံးလုပ်နည်းများ အသေးစိတ် ပါဝင်သည်။ ပြည်တွင်းအသင်းလျှောက်ထားရာတွင် ပြည်ထောင်စုအဆင့်အတွက် အနည်းဆုံး ငွေကျပ် သိန်းတစ်ထောင်၊ တိုင်းဒေသကြီး/ပြည်နယ်/ပြည်ထောင်စုနယ်မြေအဆင့်အတွက် အနည်းဆုံး သိန်းငါးရာ ဘဏ်စာအုပ် တင်ပြရပြီး ယာယီမှတ်ပုံတင်လက်မှတ်ကို အစိုးရရုံးပိတ်ရက်မပါ ၂၁ ရက်အတွင်း ထုတ်ပေးရမည်၊ အမှုဆောင်များ၏ အရည်အချင်းကိုလည်း စိစစ်ရမည်ဟု ပြဋ္ဌာန်းထားသည်။ လျှောက်လွှာပုံစံများအပါအဝင် စာမျက်နှာ ၈၈ မျက်နှာ ရှိသည်။',
    sourceUrl: '/laws/association-rules-2026.pdf',
    sourceLabelMy: 'ပြည်ထဲရေးဝန်ကြီးဌာန အမိန့်ကြော်ငြာစာ ၂၄၁/၂၀၂၆ — နည်းဥပဒေ စာသား အပြည့်အစုံ (PDF)',
    fullText: true,
    extraUrl: 'https://www.gad.gov.mm/associations',
    extraLabelMy: 'GAD မှတ်ပုံတင်ရေး စာမျက်နှာ',
  },
  {
    id: 'national-education-law',
    titleMy: 'အမျိုးသားပညာရေးဥပဒေ',
    titleEn: 'National Education Law',
    year: 2014,
    lawNumber: 'ပြည်ထောင်စုလွှတ်တော် ဥပဒေအမှတ် ၄၁/၂၀၁၄',
    enactedMy: '၂၀၁၄ ခုနှစ် စက်တင်ဘာလ ၃၀ ရက်',
    amendedMy: '၂၀၁၅ ခုနှစ်နှင့် ၂၀၂၂ ခုနှစ်တွင် ပြင်ဆင်ထားသည်',
    category: 'အထွေထွေ',
    summaryMy:
      'နိုင်ငံ့ပညာရေးစနစ်တစ်ခုလုံးအတွက် အခြေခံမူဘောင်ဥပဒေဖြစ်ပြီး အခြေခံပညာ၊ နည်းပညာနှင့်သက်မွေးပညာနှင့် အဆင့်မြင့်ပညာဟူသော အဆင့်များကို သတ်မှတ်ထားသည်။ အမျိုးသားပညာရေးကော်မရှင် ဖွဲ့စည်းခြင်း၊ သင်ရိုးညွှန်းတမ်း၊ ကျောင်းအမျိုးအစားများ၊ ပညာရေးအခွင့်အရေးနှင့် တာဝန်များကိုလည်း ပြဋ္ဌာန်းထားသည်။ အခမဲ့ မသင်မနေရပညာရေးကို မူလတန်းမှ စတင်ပြီး အဆင့်ဆင့်တိုးချဲ့ရန် ရည်ရွယ်ထားသည်။',
    sourceUrl: 'https://servicetrade.gov.mm/service/law-detail/national-education-law',
    sourceLabelMy: 'Services Trade Information Portal (အစိုးရ portal) — ဥပဒေစာသား အပြည့်အစုံ (အင်္ဂလိပ်)',
    fullText: true,
  },
  {
    id: 'basic-education-law',
    titleMy: 'အခြေခံပညာရေးဥပဒေ',
    titleEn: 'Basic Education Law',
    year: 2019,
    lawNumber: 'ပြည်ထောင်စုလွှတ်တော် ဥပဒေအမှတ် ၃၄/၂၀၁၉',
    enactedMy: '၂၀၁၉ ခုနှစ် ဒီဇင်ဘာလ ၁၀ ရက်',
    amendedMy: '',
    category: 'အခြေခံပညာ',
    summaryMy:
      'သူငယ်တန်းပြီးနောက် ၁၂ နှစ် အခြေခံပညာရေးစနစ် (မူလတန်း၊ အလယ်တန်း၊ အထက်တန်း) ကို သတ်မှတ်ပြီး အစိုးရကျောင်း၊ ကိုယ်ပိုင်ကျောင်း၊ ဘုန်းတော်ကြီးသင်ကျောင်း စသည့် ကျောင်းအမျိုးအစားများကို ခွဲခြားထားသည်။ အခြေခံပညာရေးကောင်စီ ဖွဲ့စည်းခြင်း၊ သင်ရိုးနှင့်ကျောင်းသုံးစာအုပ် ကော်မတီ၊ ဆရာများ၏ အခွင့်အရေးနှင့် အရည်အသွေးအာမခံမှုတို့ ပါဝင်သည်။ ကျောင်းနေအရွယ် ကလေးတိုင်း အခြေခံပညာ ပြီးဆုံးရန် ရည်မှန်းထားသည်။',
    sourceUrl: 'https://servicetrade.gov.mm/service/law-detail/basic-education-law',
    sourceLabelMy: 'Services Trade Information Portal (အစိုးရ portal) — ဥပဒေစာသား အပြည့်အစုံ (အင်္ဂလိပ်)',
    fullText: true,
  },
  {
    id: 'private-education-law',
    titleMy: 'ပုဂ္ဂလိကပညာရေးဥပဒေ',
    titleEn: 'Private Education Law',
    year: 2023,
    lawNumber: null,
    enactedMy: '၂၀၂၃ ခုနှစ် မေလ ၁၂ ရက်',
    amendedMy: '',
    category: 'ကိုယ်ပိုင်ကျောင်း',
    summaryMy:
      'ပုဂ္ဂလိက အခြေခံပညာကျောင်း၊ အဆင့်မြင့်ကျောင်း/ဘာသာစကားကျောင်းနှင့် နည်းပညာ/သက်မွေးသင်တန်းကျောင်းများ အားလုံး သက်ဆိုင်ရာ ကြီးကြပ်ရေးအဖွဲ့များထံ မှတ်ပုံတင်ရမည်ဟု ပြဋ္ဌာန်းထားသည်။ ကျောင်းဖွင့်ရက်၊ စာမေးပွဲရက်များနှင့် မြန်မာစာ၊ မြန်မာ့သမိုင်း၊ မြန်မာ့ပထဝီ သင်ကြားရေးတို့ကိုလည်း နိုင်ငံတော်သတ်မှတ်ချက်နှင့် ကိုက်ညီရမည်ဟု ဖော်ပြထားသည်။',
    sourceUrl:
      'https://www.gnlm.com.mm/nearly-1300-private-schools-registered-in-myanmar-more-applications-pending/',
    sourceLabelMy: 'Global New Light of Myanmar (နိုင်ငံပိုင်သတင်းစာ) — ဥပဒေအကြောင်း ဖော်ပြချက်',
    fullText: false,
  },
  {
    id: 'education-research-planning-training-law',
    titleMy: 'ပညာရေးသုတေသန၊ စီမံကိန်းနှင့် လေ့ကျင့်ရေးဥပဒေ',
    titleEn: '',
    year: 2019,
    lawNumber: 'ပြည်ထောင်စုလွှတ်တော် ဥပဒေအမှတ် ၂၇/၂၀၁၉',
    enactedMy: '၂၀၁၉ ခုနှစ် စက်တင်ဘာလ ၁၇ ရက်',
    amendedMy: '',
    category: 'အခြား',
    summaryMy:
      'ပညာရေးသုတေသန လုပ်ငန်းများ အားကောင်းလာစေရန်၊ ပညာရေးစီမံကိန်းများ ထိရောက်စေရန်နှင့် တိကျသော ပညာရေးစာရင်းအင်းများ ရရှိရန် ရည်ရွယ်သည်။ ပညာရေးသုတေသန၊ စီမံကိန်းနှင့် လေ့ကျင့်ရေးကောင်စီနှင့် လုပ်ငန်းကော်မတီ ဖွဲ့စည်းခြင်း၊ အခြေခံပညာ သင်ရိုးညွှန်းတမ်း ပြုစုရေးတွင် ညှိနှိုင်းဆောင်ရွက်ခြင်းတို့ ပါဝင်သည်။ ဝန်ကြီးဌာန စီမံခန့်ခွဲရေးဝန်ထမ်းများနှင့် အခြေခံပညာ သင်ကြားရေးဝန်ထမ်းများအတွက် လေ့ကျင့်ရေးလည်း ပါဝင်သည်။',
    sourceUrl: 'http://constitutionaltribunal.gov.mm:82/lawdatabase/my/download/file/fid/2939',
    sourceLabelMy: 'ဖွဲ့စည်းပုံအခြေခံဥပဒေဆိုင်ရာခုံရုံး ဥပဒေဒေတာဘေ့စ် — မြန်မာစာသား အပြည့်အစုံ (PDF)',
    fullText: true,
  },
  {
    id: 'early-childhood-care-development-law',
    titleMy: 'ရှေးဦးအရွယ် ကလေးသူငယ် ပြုစုပျိုးထောင်ရေးနှင့် ဖွံ့ဖြိုးရေးဆိုင်ရာ ဥပဒေ',
    titleEn: 'Early Childhood Care and Development Services Law',
    year: 2014,
    lawNumber: 'ပြည်ထောင်စုလွှတ်တော် ဥပဒေအမှတ် ၄/၂၀၁၄',
    enactedMy: '၂၀၁၄ ခုနှစ် ဖေဖော်ဝါရီလ ၆ ရက်',
    amendedMy: '၂၀၁၈ ခုနှစ် ဇွန်လ ၆ ရက်တွင် ပြင်ဆင်ထားသည်',
    category: 'အခြား',
    summaryMy:
      'မွေးကင်းစမှ အသက် ၈ နှစ်အထိ ကလေးများ ဘက်စုံဖွံ့ဖြိုးမှုရရှိရန် နေ့ကလေးထိန်းဌာနများ၊ မူကြိုကျောင်းများ၊ ရပ်ရွာအခြေပြုနှင့် အိမ်အခြေပြု ဝန်ဆောင်မှုများကို စနစ်တကျ တိုးချဲ့ရန် ရည်ရွယ်သည်။ ဗဟိုကြီးကြပ်မှုအဖွဲ့နှင့် တိုင်းဒေသကြီး/ပြည်နယ် ကြီးကြပ်မှုအဖွဲ့များ ဖွဲ့စည်းခြင်း၊ တည်ထောင်ခွင့်ပြုမိန့် ထုတ်ပေးခြင်းတို့ ပါဝင်သည်။ တာဝန်ခံဝန်ကြီးဌာနမှာ လူမှုဝန်ထမ်း၊ ကယ်ဆယ်ရေးနှင့် ပြန်လည်နေရာချထားရေးဝန်ကြီးဌာန ဖြစ်သည်။',
    sourceUrl: 'https://servicetrade.gov.mm/service/law-detail/early-childhood-development-law',
    sourceLabelMy: 'Services Trade Information Portal (အစိုးရ portal) — ဥပဒေစာသား အပြည့်အစုံ (အင်္ဂလိပ်)',
    fullText: true,
  },
  {
    id: 'registration-of-associations-law',
    titleMy: 'အသင်းအဖွဲ့ မှတ်ပုံတင်ခြင်းဆိုင်ရာ ဥပဒေ',
    titleEn: 'Registration of Associations Law',
    year: 2022,
    // Law number is secondary-only in fetched sources (no official full
    // text was fetchable 2026-12-17) — omitted, same rule as the 2023
    // Private Education Law. See RESEARCH-ASSOCIATION-LAW.md.
    lawNumber: null,
    enactedMy: '၂၀၂၂ ခုနှစ် အောက်တိုဘာလ ၂၈ ရက်',
    amendedMy: '',
    category: 'အသင်းအဖွဲ့',
    summaryMy:
      '၂၀၂၂ ခုနှစ်တွင် နိုင်ငံတော်စီမံအုပ်ချုပ်ရေးကောင်စီက အသစ်ပြဋ္ဌာန်းခဲ့သော အသင်းအဖွဲ့ မှတ်ပုံတင်ရေးဥပဒေ ဖြစ်သည်။ ပြည်တွင်းအသင်းအဖွဲ့များနှင့် အစိုးရမဟုတ်သော နိုင်ငံတကာအသင်းအဖွဲ့များ မှတ်ပုံတင်ခြင်းနှင့် သက်တမ်းတိုးခြင်းတို့ကို ပြည်ထဲရေးဝန်ကြီးဌာနအောက်ရှိ ပြည်ထောင်စုမှတ်ပုံတင်ရေးအဖွဲ့အပါအဝင် သက်ဆိုင်ရာ မှတ်ပုံတင်ရေးအဖွဲ့များက ဆောင်ရွက်ပေးသည်။ မှတ်ပုံတင်လျှောက်ထားရာတွင် အသင်းအမည်၊ ဥက္ကဋ္ဌနှင့် အတွင်းရေးမှူးအမည်၊ တည်နေရာ၊ ရည်ရွယ်ချက်နှင့် လုပ်ငန်းစဉ်၊ သက်ဆိုင်ရာ အစိုးရဌာန၏ ထောက်ခံချက်နှင့် အသင်းအဖွဲ့ဖွဲ့စည်းပုံစည်းမျဉ်း စသည့် အချက်အလက်များ တင်ပြရသည်။',
    sourceUrl: 'https://www.gad.gov.mm/associations',
    sourceLabelMy:
      'အထွေထွေအုပ်ချုပ်ရေးဦးစီးဌာန (ပြည်ထဲရေးဝန်ကြီးဌာန) — အသင်းအဖွဲ့ မှတ်ပုံတင်ရေးစာမျက်နှာ၊ လျှောက်လွှာပုံစံများ (ဥပဒေစာသား အပြည့်အစုံ မဟုတ်ပါ)',
    fullText: false,
  },
];

/** Source/completeness note shown on the page (honest scope statement). */
export const EDUCATION_LAWS_NOTE_MY =
  'ဒီစာရင်းကို တရားဝင် အစိုးရ website များနှင့် ဝန်ကြီးဌာန ထုတ်ပြန်သော မူရင်းစာရွက်များမှ ၂၀၂၆ ခုနှစ် ဒီဇင်ဘာလ ၁၇ ရက်တွင် စစ်ဆေးစုစည်းထားခြင်း ဖြစ်သည်။ အဆင့်မြင့်ပညာနှင့် နည်းပညာ/သက်မွေးပညာအတွက် သီးခြားပြဋ္ဌာန်းထားသော ဥပဒေ မတွေ့ရှိရသေးပါ (မူကြမ်းအဆင့်ဟုသာ အထောက်အထားရှိသည်)။ ဥပဒေမူရင်းနှင့် နောက်ဆုံးပြင်ဆင်ချက်များကို ကတ်တစ်ခုချင်းစီပါ မူရင်းလင့်ခ်နှင့် တရားဝင် website များတွင် ဖတ်ရှုပါ။';
