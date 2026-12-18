export interface VersionItem {
  version: string;
  date: string;
  isLatest?: boolean;
  title: string;
  changes: { type: 'feat' | 'improve' | 'fix'; text: string }[];
}

export const VERSIONS: VersionItem[] = [
  {
    version: 'v24.41',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၈ ရက်',
    isLatest: true,
    title: 'v24.41 — ကောလိပ်များ ခွင့်ပြုကာလ အပြည့်အစုံ',
    changes: [
      { type: 'fix', text: 'ပုဂ္ဂလိကကောလိပ် ၇၂ ကျောင်းလုံး၏ ဖွင့်လှစ်ခွင့်ပြုသည့် ကာလအပြည့်အစုံ — စတင်ရက်မှ အဆုံးရက်အထိ — ပါလာပါပြီ။ ပညာရေးဝန်ကြီးဌာန မူရင်း စာမျက်နှာတွင် ပြထားသည့်အတိုင်း ဖြစ်ပါသည်။' },
      { type: 'improve', text: 'မူရင်း၊ ရယူသည့်ရက်နှင့် ဝန်ကြီးဌာန စာမျက်နှာ လင့်ခ်ကို စာမျက်နှာအောက်ခြေမှာ ဆက်ပြထားပါသည်။ ဝန်ကြီးဌာန စာမျက်နှာတွင် ပြင်ဆင်သည့်ရက် မပြထားပါ။' },
      { type: 'fix', text: 'All 72 private colleges now show the full approved period, start to end, exactly as shown on the Ministry of Education page.' },
      { type: 'improve', text: 'The source, the date it was retrieved and a link to the ministry page stay at the foot of the page. The ministry page shows no update date.' },
    ],
  },
  {
    version: 'v24.40',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၈ ရက်',
    isLatest: false,
    title: 'v24.40 — ပုဂ္ဂလိကကောလိပ်များ စာရင်း',
    changes: [
      { type: 'feat', text: 'ပညာရေးဝန်ကြီးဌာနက ပုဂ္ဂလိကကောလိပ်အဖြစ် ဖွင့်လှစ်ခွင့်ပြုထားသော ကောလိပ် ၇၂ ကျောင်း စာရင်း App ထဲ ရောက်လာပါပြီ — မီနူးရှိ “ကျောင်းများ” အောက်က “ပုဂ္ဂလိကကောလိပ်များ” ကို နှိပ်ပါ။' },
      { type: 'feat', text: 'ကောလိပ်အမည် (မြန်မာ/အင်္ဂလိပ်)၊ လိပ်စာ၊ မြို့နယ်ဖြင့် ရှာဖွေနိုင်ပြီး မြို့နယ် ရွေးချယ် စစ်ထုတ်နိုင်ပါသည်။ အပေါ်က ရှာဖွေမှုကလည်း ကောလိပ်များ ပေါ်လာပါသည်။ အင်တာနက် မရှိလည်း ကြည့်နိုင်ပါသည်။' },
      { type: 'improve', text: 'မူရင်း၊ ရယူသည့်ရက်နှင့် ဝန်ကြီးဌာန စာမျက်နှာ လင့်ခ်ကို စာမျက်နှာအောက်ခြေမှာ ပြထားပါသည်။ ရယူထားသော မူရင်းဖိုင်တွင် ခွင့်ပြုကာလ စတင်ရက်သာ ပါသောကြောင့် စတင်ရက်ကို မူရင်းအတိုင်းသာ ပြထားပြီး သက်တမ်းကုန်/မကုန် မသတ်မှတ်ထားပါ။' },
      { type: 'feat', text: 'The Ministry of Education list of 72 approved private colleges is in the app, under Schools in the menu.' },
      { type: 'feat', text: 'Search by college name (Myanmar or English), address or township, or pick a township. The search at the top finds colleges too, and the list works offline.' },
      { type: 'improve', text: 'The source, the date it was retrieved and a link to the ministry page are shown at the foot of the page. The file retrieved carries only the start of each approved period, so that start is shown as printed and no college is labelled expired or current.' },
    ],
  },
  {
    version: 'v24.39',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၈ ရက်',
    isLatest: false,
    title: 'v24.39 — အားကစား စည်းမျဉ်းများ (အသင်း + နိုင်ငံတကာ)',
    changes: [
      { type: 'feat', text: 'အားကစား ၆ မျိုး — ဘက်စကက်ဘော (3 on 3)၊ စားပွဲတင်တင်းနစ်၊ တိုက်ကွမ်ဒို၊ ကြက်တောင်၊ စစ်တုရင်၊ ဖူဆယ် — စည်းမျဉ်းများ App ထဲ ရောက်လာပါပြီ။ အားကစား စာမျက်နှာမှ “အားကစား စည်းမျဉ်းများ” ကို နှိပ်ပါ။' },
      { type: 'feat', text: 'အားကစားတိုင်းတွင် အသင်း စည်းမျဉ်းနှင့် နိုင်ငံတကာ စည်းမျဉ်း (FIBA 3x3၊ ITTF၊ World Taekwondo၊ BWF၊ FIDE၊ FIFA Futsal) ကို ဘေးချင်းယှဉ်၍ မြန်မာလို အပြည့်အစုံ ဖတ်နိုင်ပြီး အဖွဲ့ချုပ် မူရင်းစာရွက်သို့ လင့်ခ်လည်း ပါပါသည်။' },
      { type: 'feat', text: 'ဘုံစည်းမျဉ်းများ — အသက် ဖြတ်ရက် ဇန်နဝါရီ ၁ တစ်ခုတည်း၊ တံခွန်စိုက်ဆု တွက်နည်း တစ်ခုတည်း (ရွှေ → ငွေ → ကြေး)၊ ကန့်ကွက်ခြင်း၊ ဆေးအဖွဲ့နှင့် မိဘ သဘောတူညီချက်။' },
      { type: 'fix', text: 'မူရင်းစာရွက်တွင် မပါခဲ့သော ကစားနည်း အချက်များ ဖြည့်ထားပါသည် — 3x3 ၁၀ မိနစ်/၂၁ မှတ်/shot clock ၁၂ စက္ကန့်၊ စားပွဲတင်တင်းနစ် ၁၁ မှတ် best of 5 နှင့် ကတ်အမှတ် အမှား ပြင်ခြင်း၊ ကြက်တောင် 3×21၊ စစ်တုရင် Rapid 30+10၊ ဖူဆယ် foul ၆ ကြိမ်မြောက် 10m နှင့် အုပ်စု တန်းတူ ခွဲခြင်း၊ တိုက်ကွမ်ဒို ကွက်ပွဲ အဓိက။' },
      { type: 'improve', text: 'အတည်မပြုရသေးသော ရက်၊ နေရာနှင့် အချက်များကို (အတည်ပြုရန်) ဟု ရိုးရိုးသားသား ပြထားပါသည် — ခန့်မှန်း၍ မရေးထားပါ။ စည်းမျဉ်းများထဲတွင် ရှာဖွေနိုင်ပြီး အင်တာနက် မရှိလည်း ဖတ်နိုင်ပါသည်။' },
      { type: 'feat', text: 'The rules for all six sports are in the app — 3x3 basketball, table tennis, taekwondo, badminton, chess and futsal. Open them from the sports page.' },
      { type: 'feat', text: 'Every sport carries the association rules beside the international rules in full, in Burmese (FIBA 3x3, ITTF, World Taekwondo, BWF, FIDE, FIFA Futsal), with a link to the federation document.' },
      { type: 'feat', text: 'One common section — a single January 1 age cut-off, one trophy method (gold, then silver, then bronze), protests, medical cover and parent consent.' },
      { type: 'fix', text: 'What the original sheet was missing is filled in — 3x3 ten minutes / 21 points / 12-second shot clock, table tennis 11 points best of five with the card error fixed, badminton 3x21, chess Rapid 30+10, futsal sixth-foul 10m kick and even groups, taekwondo forms first.' },
      { type: 'improve', text: 'Dates, venues and points nobody has confirmed yet are marked (အတည်ပြုရန်) rather than guessed. The rules are searchable and work offline.' },
    ],
  },
  {
    version: 'v24.38',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၈ ရက်',
    isLatest: false,
    title: 'v24.38 — App ဖွင့်မရသော အမှား ပြင်ခြင်း၊ မျက်နှာပြင်အပြည့်နှင့် အားလုံးရှာဖွေမှု',
    changes: [
      { type: 'fix', text: 'App ဖွင့်မရတဲ့ အမှားကို ပြင်ထားပါသည်။ အရင် သိမ်းထားတဲ့ မိတ္တူကြောင့် ဖွင့်မရဖြစ်နေသူများ အင်တာနက် ရှိချိန် App ကို ပြန်ဖွင့်ပါ — ပထမတစ်ခါ မပွင့်သေးပါက နောက်တစ်ခါ ထပ်ဖွင့်လိုက်ပါက ပွင့်လာပါမည်။' },
      { type: 'improve', text: 'ကွန်ပျူတာ မျက်နှာပြင် ကြီးကြီးမှာ App က အလယ်မှာ ကျဉ်းကျဉ်းလေး မဟုတ်တော့ဘဲ မျက်နှာပြင် အကျယ် အပြည့် ပြပါသည်။ ဥပဒေ၊ ဓာတ်ပုံနဲ့ စာရင်းတွေလည်း ကော်လံ ပိုများလာပါသည်။ ဖုန်းမှာ မပြောင်းပါ။' },
      { type: 'feat', text: 'ရှာဖွေမှု — ဘာရိုက်ရိုက် ရှာနိုင်ပါပြီ။ ကျောင်းအမည်သာမက တာဝန်ခံအမည်၊ ဖုန်းနံပါတ် အပိုင်းအစ (မြန်မာဂဏန်းဖြင့်လည်း ရိုက်နိုင်ပါသည်)၊ လိပ်စာ၊ မြို့နယ်၊ မှတ်ချက်အထိ ရိုက်ထည့်လိုက်တာနဲ့ ကျောင်း ပေါ်လာပါသည်။' },
      { type: 'feat', text: 'အပေါ်က ရှာဖွေရန် နေရာတစ်ခုတည်းကနေ အသင်းဝင်ကျောင်း၊ နိုင်ငံတစ်ဝန်း ကျောင်းစာရင်း၊ ကြေညာချက်၊ အသင်း၊ ဥပဒေ၊ ပွဲ၊ စာရွက်စာတမ်း၊ ဓာတ်ပုံနဲ့ အားကစား အားလုံးကို ရှာနိုင်ပါသည်။ ပွဲ၊ ဓာတ်ပုံ၊ အားကစားနဲ့ ဆွေးနွေးခန်းမှာလည်း ရှာဖွေရန် နေရာ ပါလာပါသည်။' },
      { type: 'fix', text: 'The app not opening is fixed. Anyone stuck because of the copy stored earlier: open the app again with internet — if the first try still fails, open it once more and it will open.' },
      { type: 'improve', text: 'On a big computer screen the app no longer sits as a narrow column in the middle — it fills the width, and laws, photos and lists gain columns. Phones are unchanged.' },
      { type: 'feat', text: 'Search — type anything. Not just a school name: a responsible person, part of a phone number (Myanmar digits work too), an address, a township or a note brings the school up as you type.' },
      { type: 'feat', text: 'The one search at the top now covers member schools, the nationwide list, announcements, associations, laws, events, documents, photos and sports. Events, photos, sports and the chat room gained a search box of their own.' },
    ],
  },
  {
    version: 'v24.37',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၈ ရက်',
    isLatest: false,
    title: 'v24.37 — အင်တာနက် မရှိလည်း App ပွင့်ခြင်း (Offline First)',
    changes: [
      { type: 'fix', text: 'အကြောင်းရင်း — App က ပထမစာမျက်နှာနဲ့ Logo တွေပဲ သိမ်းထားပြီး စာမျက်နှာတွေကိုယ်တိုင် မသိမ်းထားပါ။ မဖွင့်ဖူးတဲ့ စာမျက်နှာဆို လိုင်းမရှိချိန် မပွင့်ဘဲ၊ လိုင်းနှေးချိန်မှာလည်း စက္ကန့် ၁၀ လောက် စောင့်ပြီးမှ သိမ်းထားတာ ပြပါသည်။ Version အသစ်တက်တိုင်းလည်း ဖတ်ထားတဲ့ ဥပဒေ စာရွက်တွေ ပျက်သွားပါသည်။' },
      { type: 'feat', text: 'ပြင်ထားပုံ — လိုင်းရှိချိန် App ကို တစ်ခါ ဖွင့်လိုက်တာနဲ့ စာမျက်နှာ အားလုံးနီးပါး ဖုန်းထဲ သိမ်းပြီးသား ဖြစ်သွားပါသည်။ နောက်ပိုင်း လိုင်းမရှိလည်း၊ လိုင်းနှေးလည်း App က ချက်ချင်း ပွင့်ပါသည်။ နိုင်ငံတစ်ဝန်း ကျောင်းစာရင်းလည်း မဖွင့်ဖူးသေးရင်တောင် လိုင်းမရှိချိန် ကြည့်နိုင်ပါသည်။' },
      { type: 'feat', text: 'ပြင်ထားပုံ — ကျောင်းများ၊ ကြေညာချက်၊ အသင်း၊ ပွဲ/အခမ်းအနား၊ စာရွက်စာတမ်း၊ ဓာတ်ပုံ စာရင်းနဲ့ အားကစား အချက်အလက်တွေကို နောက်ကွယ်ကနေ ကြိုသိမ်းထားပေးလို့ လိုင်းမရှိချိန် နောက်ဆုံး ရထားတဲ့ အချက်အလက် ပြပါသည်။ တစ်ခါ ဖတ်ပြီးတဲ့ ဥပဒေ စာရွက်နဲ့ မြင်ပြီးသား ဓာတ်ပုံ၊ ကျောင်း Logo တွေလည်း Version အသစ်တက်ရင်တောင် မပျက်တော့ပါ။' },
      { type: 'improve', text: 'သတိပြုရန် — ပထမဆုံး တစ်ခါတော့ အင်တာနက် လိုပါသည်။ ဥပဒေ စာရွက် ဖတ်တဲ့အပိုင်းနဲ့ Excel ထုတ်တဲ့အပိုင်းလို ကြီးတဲ့ အပိုင်းတွေကို App ပေါ့အောင် ကြိုမထည့်ထားဘဲ လိုင်းရှိချိန် တစ်ခါ သုံးပြီးမှ လိုင်းမရှိချိန် သုံးနိုင်ပါမည်။ မရသေးတဲ့ အပိုင်းကို လိုင်းမရှိချိန် ဖွင့်မိရင် စာမျက်နှာ အလွတ်ကြီး မဖြစ်ဘဲ အကြောင်းရင်းနဲ့ ပြန်သွားစရာ ပြပေးပါသည်။ အချက်အလက် အသစ်ဝင်ဖို့နဲ့ စာရင်းသွင်းတာ၊ စာပို့တာတွေကတော့ လိုင်း လိုနေဆဲ ဖြစ်ပါသည်။' },
      { type: 'improve', text: 'စစ်ဆေးထားပုံ — လိုင်းရှိချိန် ဖွင့်၊ ပြီးမှ လိုင်းကို တကယ်ဖြတ်ပြီး ပင်မစာမျက်နှာ၊ ကျောင်းစာရင်းနဲ့ ရှာဖွေမှု၊ ကျောင်းအသေးစိတ်၊ နိုင်ငံတစ်ဝန်း စာရင်း၊ ဥပဒေနဲ့ ဖတ်ထားတဲ့ စာရွက်၊ ကြေညာချက်၊ ပွဲ၊ စာရွက်စာတမ်း၊ ဓာတ်ပုံတို့ကို ပြန်ဖွင့်ကြည့်ထားပါသည်။ လိုင်းမရှိတာကိုလည်း အောက်ခြေမှာ ပြထားပါသည်။' },
      { type: 'fix', text: 'Cause — the app stored only its first page and logos, not the pages themselves. A page never opened could not open with no line, a slow line waited about ten seconds before the stored copy was even tried, and every new version threw away law documents already read.' },
      { type: 'feat', text: 'Fix — open the app once with a line and nearly every page is stored on the phone. After that the app opens at once, with no line or a slow one. The nationwide school list works offline even if it was never opened.' },
      { type: 'feat', text: 'Fix — schools, announcements, associations, events, documents, the photo list and sports are kept up to date in the background, so offline shows the latest data received. A law already read and photos and school logos already seen now survive app updates.' },
      { type: 'improve', text: 'Please note — the very first open needs internet. Large parts such as the law reader and Excel export are not carried up front, to keep the app light; use each once with a line and it works offline after that. Opening one too early offline explains itself with a way back, never a blank page. New data, registrations and messages still need a line.' },
      { type: 'improve', text: 'Checked — opened online, then with the network really cut: home, schools and search, a school page, the nationwide list, the laws and a law already read, announcements, events, documents and photos. The offline notice shows at the bottom.' },
    ],
  },
  {
    version: 'v24.36',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၈ ရက်',
    isLatest: false,
    title: 'v24.36 — ဥပဒေ စာမျက်နှာများကို App ထဲမှာပဲ ဖတ်ခြင်း',
    changes: [
      { type: 'fix', text: 'အကြောင်းရင်း — v24.35 မှာလည်း iPhone မှာ ဥပဒေ PDF ပွင့်သွားရင် ပြန်ထွက်စရာ ခလုတ် မရှိဘဲ ပိတ်မိနေတုန်း ဖြစ်ပါသည်။ PDF ကို App ထဲ ထည့်ပြတာနဲ့ တိုက်ရိုက် ဖွင့်တဲ့ လင့်ခ် နှစ်ခုစလုံးက ဖုန်းရဲ့ PDF စာမျက်နှာဆီ ရောက်သွားနိုင်ပါသည်။' },
      { type: 'fix', text: 'ပြင်ထားပုံ — PDF ဆီ လုံးဝ မသွားတော့ပါ။ စာမျက်နှာတွေကို ပုံတွေအဖြစ် App ထဲမှာပဲ အောက်ဆွဲဖတ်ရမှာ ဖြစ်ပြီး အပေါ်မှာ “ပြန်သွားရန်” ခလုတ် အမြဲရှိနေပါသည်။ ဖတ်၊ ပြီးရင် ပြန်ထွက်ရုံပါပဲ။' },
      { type: 'fix', text: 'ပြင်ထားပုံ — စာမျက်နှာ ၈၈ မျက်နှာပါတဲ့ နည်းဥပဒေကိုလည်း မြင်ရတဲ့ စာမျက်နှာတွေပဲ ဖွင့်ပြတာမို့ ဖုန်း မလေးပါ။ ဘယ် စာမျက်နှာ ရောက်နေလဲလည်း အပေါ်မှာ ပြထားပါသည်။' },
      { type: 'improve', text: 'စစ်ဆေးထားပုံ — ဥပဒေ နှစ်ခုစလုံးကို တကယ်ဖွင့်၊ စာမျက်နှာ ပေါ်တာ၊ အောက်ဆွဲရင် နောက်စာမျက်နှာ ပေါ်တာ၊ ပြန်ထွက်လို့ရတာတွေကို စစ်ထားပါသည်။ ဤ App မှာ ပါသော PDF ဆီ ဘယ်နေရာကမှ တိုက်ရိုက် မသွားတော့ပါ — စာရွက်စာတမ်းနဲ့ ကြေညာချက် ပူးတွဲဖိုင် PDF တွေပါ App ထဲမှာပဲ ပွင့်ပါသည်။ လိုင်းနှေးလို့ စာရွက် မပွင့်ပါကလည်း အကြာကြီး စောင့်မနေရဘဲ ပြန်ကြိုးစားရန် ခလုတ် ပေါ်လာပါသည်။' },
      { type: 'fix', text: 'Cause — even in v24.35, opening a law PDF on iPhone could still leave the reader stuck with no button to get back: both the embedded PDF and the direct link could end in the phone\'s own PDF view.' },
      { type: 'fix', text: 'Fix — the app no longer goes to a PDF at all. The pages are shown as pictures inside the app in a simple vertical scroll, with the “ပြန်သွားရန်” button always pinned at the top. Read, then go back.' },
      { type: 'fix', text: 'Fix — the 88-page rules draw only the pages on screen, so the phone stays light, and the page you are on is shown at the top.' },
      { type: 'improve', text: 'Checked — both laws were opened for real: pages appear, scrolling draws later pages, and back returns to the laws page. Nothing navigates straight to a PDF this app serves any more — document and announcement-attachment PDFs open in the same reader, and a load that stalls on a slow line offers a retry instead of waiting forever.' },
      { type: 'improve', text: 'ပြင်ထားပုံ — အပေါ်ပိုင်းက Filter တွေ နေရာ အရမ်းယူနေလို့ ကျဉ်းထားပါသည်။ ကျောင်းစာရင်းမှာ ရှာဖွေရန်၊ ကဏ္ဍနဲ့ စီရန်၊ ကြည့်ပုံနဲ့ စစ်ထုတ်ရန်/Excel ဆိုပြီး (၃) တန်းပဲ ရှိတော့ပြီး ကျောင်းတွေ ချက်ချင်း မြင်ရပါသည်။ နိုင်ငံတစ်ဝန်း စာရင်း၊ ကြေညာချက်၊ အသင်း၊ စာရွက်စာတမ်း၊ ဓာတ်ပုံ၊ ဥပဒေနဲ့ ပြက္ခဒိန်မှာလည်း အလားတူ ကျဉ်းထားပါသည် — ဘာမှ ဖြုတ်မထားပါ။ “စစ်ထုတ်ရန်” ထဲမှာ နှစ်စဉ်ကြေး သွင်းပြီး / မသွင်းရသေး (လက်ရှိ ပညာသင်နှစ်အတိုင်း၊ အရေအတွက်ပါ) လည်း ဆက်ပါနေပါသည်။' },
      { type: 'improve', text: 'Fix — the top filters took too much room, so they are compact now: on the schools page three rows (search; category + sort; view + filter + Excel) and the schools are visible at once. The nationwide list, announcements, associations, documents, photos, laws and calendar got the same treatment — nothing was removed. The စစ်ထုတ်ရန် panel still carries annual-fee paid / not paid for the current academic year, with counts.' },
    ],
  },
  {
    version: 'v24.35',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၈ ရက်',
    isLatest: false,
    title: 'v24.35 — ဥပဒေ မူရင်း ဖတ်ပြီး ပြန်ထွက်လို့ရခြင်း',
    changes: [
      { type: 'fix', text: 'အကြောင်းရင်း — ဖုန်းမှာ ဥပဒေ PDF ကို “မူရင်း ဖတ်ရန်” နှိပ်လိုက်ရင် App နေရာမှာ စာရွက်ပဲ ပေါ်လာပြီး ပြန်ထွက်စရာ ခလုတ် မရှိတော့ပါ။' },
      { type: 'fix', text: 'ပြင်ထားပုံ — App ထဲမှာ ပါသော ဥပဒေ PDF နှစ်ခုကို App ထဲမှာပဲ ဖတ်ရအောင် လုပ်ထားပါသည်။ အပေါ်မှာ “ပြန်သွားရန်” ခလုတ် အမြဲရှိနေပြီး စာရွက် မပေါ်ပါက “PDF တိုက်ရိုက် ဖွင့်ရန်” ကိုလည်း နှိပ်နိုင်ပါသည်။' },
      { type: 'fix', text: 'ပြင်ထားပုံ — လိုင်းနှေးချိန်မှာ ဥပဒေ PDF အစား App စာမျက်နှာ ပြန်ပေါ်လာနိုင်သော အချက်ကိုလည်း ပြင်ထားပြီး တစ်ခါ ဖတ်ပြီးသော ဥပဒေကို လိုင်းမရှိချိန်တွင်ပါ ပြန်ဖွင့်နိုင်ပါသည်။' },
      { type: 'improve', text: 'စစ်ဆေးထားပုံ — App တစ်လျှောက် အပြင်ထွက်သော လင့်ခ်အားလုံးကို စစ်ထားပါသည်။ တရားဝင် website လင့်ခ်များ၊ စာရွက်စာတမ်း၊ ဓာတ်ပုံနှင့် ကြေညာချက် ပူးတွဲဖိုင်များသည် App ကို မပိတ်ဘဲ ပွင့်ပြီး ဖုန်းနံပါတ် နှိပ်ခေါ်ခြင်းမှာ မပြောင်းပါ။' },
      { type: 'fix', text: 'Cause — on a phone, tapping “မူရင်း ဖတ်ရန်” for a law PDF replaced the app with the bare document, with no button to get back.' },
      { type: 'fix', text: 'Fix — the two law PDFs bundled with the app are now read inside the app, with a “ပြန်သွားရန်” button always pinned at the top and a “PDF တိုက်ရိုက် ဖွင့်ရန်” link beside it if the document does not show.' },
      { type: 'fix', text: 'Fix — a slow line could also answer a law PDF with the app page itself; that is corrected, and a law read once still opens with no line.' },
      { type: 'improve', text: 'Checked — every link that leaves the app was swept: official websites, documents, photos and announcement attachments open without closing the app, and tap-to-call numbers are unchanged.' },
    ],
  },
  {
    version: 'v24.34',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၇ ရက်',
    isLatest: false,
    title: 'v24.34 — အသင်း Logo အသစ်နှင့် ချယ်ရီပန်း အလှဆင်',
    changes: [
      { type: 'feat', text: 'အသင်း၏ Logo အသစ် — ချယ်ရီပန်းဝိုင်း၊ စာအုပ်နှင့် ကျောင်းသားများ — ကို App တစ်လျှောက် သုံးထားပါသည်။' },
      { type: 'feat', text: 'App အတွင်းတွင်လည်း Logo ကို ပင်မစာမျက်နှာ၊ ဘေးမီနူး၊ အကောင့်ဝင်စာမျက်နှာများနှင့် စာမျက်နှာအောက်ခြေတို့တွင် ထည့်ထားပါသည်။' },
      { type: 'improve', text: 'App တစ်လျှောက် ချယ်ရီပန်းလေးများဖြင့် အလှဆင်ထားပါသည် — Logo ၏ ပန်းရောင်၊ ရွှေရောင်နှင့် ခရမ်းရောင်အတိုင်း ဖြစ်ပြီး လုပ်ဆောင်ချက်များ မပြောင်းပါ။' },
      { type: 'feat', text: 'The association\'s new logo — cherry-blossom wreath, open book and students — is now used throughout the app.' },
      { type: 'feat', text: 'The logo also appears inside the app: home hero, side menu, sign-in pages and footer.' },
      { type: 'improve', text: 'Cherry blossoms in the logo\'s pink, gold and purple decorate the app throughout — nothing about how it works has changed.' },
    ],
  },
  {
    version: 'v24.33',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၇ ရက်',
    isLatest: false,
    title: 'v24.33 — ဘာသာရပ်သင်ကိုယ်ပိုင်သင်တန်း ညွှန်ကြားချက် (၁/၂၀၂၆)',
    changes: [
      { type: 'feat', text: 'ပညာရေးဝန်ကြီးဌာန၏ ဘာသာရပ်သင်ကိုယ်ပိုင်သင်တန်းများ မှတ်ပုံတင်ခွင့်ပြုလုပ်ရာတွင် လိုက်နာဆောင်ရွက်ရမည့် ညွှန်ကြားချက် (၁/၂၀၂၆၊ ဒီဇင်ဘာလ ၁၀ ရက်) ကို ဥပဒေစာမျက်နှာ ထိပ်ဆုံးတွင် ထည့်ထားပါသည် — မူရင်း စာမျက်နှာ ၄ မျက်နှာလုံး PDF ဖြင့် တန်းဖတ်နိုင်ပါသည်။' },
      { type: 'feat', text: 'The Ministry of Education private tuition registration directive (1/2026, 10 December) now sits at the top of the laws page, with all four original pages as a PDF.' },
    ],
  },
  {
    version: 'v24.32',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၇ ရက်',
    isLatest: false,
    title: 'v24.32 — Excel ဖိုင်ဖြင့် ကျောင်းသားဦးရေနှင့် နှစ်စဉ်ကြေး Update လုပ်နိုင်ခြင်း',
    changes: [
      { type: 'feat', text: 'Excel ဖိုင်တင်ပြီး ရှိပြီးသားကျောင်းများ၏ ကျောင်းသားဦးရေ Range၊ တိကျသော ဦးရေ၊ နှစ်စဉ်ကြေး ပမာဏ၊ သွင်းပြီး/မသွင်းရသေး နှင့် ပညာသင်နှစ်ကိုပါ တစ်ခါတည်း Update လုပ်နိုင်ပါပြီ — ကျောင်းအမည်တူတဲ့ ကျောင်းကိုပဲ ပြင်ပြီး ကျောင်းအသစ် မထည့်ပါ။' },
      { type: 'improve', text: 'Excel အကွက်လွတ်ထားရင် ရှိပြီးသား အချက်အလက်ကို မပြောင်းဘဲ ထားပါတယ် — သွင်းပြီးလို့ ပါရင် ငွေသွင်းမှတ်တမ်း (voucher) ပါ တစ်ခါတည်း ရေးပြီး သွင်းပြီးသား ကျောင်းအတွက် မှတ်တမ်း ထပ်မရေးပါ။' },
      { type: 'improve', text: 'မသိမ်းခင် ပြောင်းလဲမည့် အချက်အားလုံးကို အဟောင်း → အသစ် ပြပြီး ကျောင်းရှာမတွေ့တဲ့၊ အမည်တူတဲ့၊ အချက်အလက် မမှန်တဲ့၊ ဖိုင်ထဲမှာ ထပ်ပါနေတဲ့ အတန်းတွေနှင့် သတိပြုရန်အချက်တွေကိုပါ ပြပေးပါသည်။' },
      { type: 'feat', text: 'An Excel file can now also update the student range, exact student count, annual-fee amount, paid status and academic year of schools that already exist — it only changes the school with the matching name and never adds a new school.' },
      { type: 'improve', text: 'Empty Excel cells leave the stored value untouched — a paid mark records the payment and its voucher together, and a school that already paid never gets a duplicate record.' },
      { type: 'improve', text: 'Before saving, every change is listed old → new, together with the rows that will be skipped (not found, same name, invalid, or repeated in the file) and every warning.' },
    ],
  },
  {
    version: 'v24.31',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၇ ရက်',
    isLatest: false,
    title: 'v24.31 — အသင်းအဖွဲ့ နည်းဥပဒေများ (၂၀၂၆ နောက်ဆုံး)',
    changes: [
      { type: 'feat', text: 'အသင်းအဖွဲ့ မှတ်ပုံတင်ခြင်းဆိုင်ရာ နည်းဥပဒေများ (၂၀၂၆ နောက်ဆုံး၊ ပြည်ထဲရေးဝန်ကြီးဌာန အမိန့်ကြော်ငြာစာ ၂၄၁/၂၀၂၆) ကို ထိပ်ဆုံးတွင် ထည့်ထားပါသည် — PDF စာသား အပြည့်အစုံကို တန်းဖတ်နိုင်ပါသည်။' },
      { type: 'feat', text: 'ပင်မစာမျက်နှာ Hero တွင် "ဥပဒေ ပြဋ္ဌာန်းချက်များ" ခလုတ် သီးခြားအရောင်ဖြင့် ထည့်ထားပြီး "နိုင်ငံတစ်ဝန်း ကျောင်းစာရင်း" ခလုတ်ကိုလည်း သီးခြားအရောင် ပေးထားပါသည်။' },
      { type: 'feat', text: 'The Registration of Associations Rules 2026 (latest, MOHA Notification 241/2026) now sit at the top with the full PDF text.' },
      { type: 'feat', text: 'The home Hero gains a distinct-colour "Laws and regulations" button, and the nationwide school list button has its own distinct colour.' },
    ],
  },
  {
    version: 'v24.30',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၇ ရက်',
    isLatest: false,
    title: 'v24.30 — အသင်းအဖွဲ့ မှတ်ပုံတင်ခြင်းဆိုင်ရာ ဥပဒေ',
    changes: [
      { type: 'feat', text: '"ပညာရေးဥပဒေများ" စာမျက်နှာတွင် နောက်ဆုံး အသင်းအဖွဲ့ မှတ်ပုံတင်ခြင်းဆိုင်ရာ ဥပဒေ (၂၀၂၂) ကို "အသင်းအဖွဲ့" အမျိုးအစားဖြင့် ထည့်ထားပါသည် — တရားဝင် မှတ်ပုံတင်ရေးစာမျက်နှာသို့ လင့်ခ် ပါဝင်ပါသည်။' },
      { type: 'feat', text: 'The latest Registration of Associations Law (2022) was added to the "Education Laws" page under its own "Associations" category, with a link to the official registration page.' },
    ],
  },
  {
    version: 'v24.29',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၇ ရက်',
    isLatest: false,
    title: 'v24.29 — ပညာရေးဥပဒေများ စာမျက်နှာ',
    changes: [
      { type: 'feat', text: '"ပညာရေးဥပဒေများ" စာမျက်နှာ အသစ် ထည့်ထားပါသည် — မြန်မာနိုင်ငံ ပညာရေးဆိုင်ရာ ဥပဒေများကို အမျိုးအစားအလိုက် ရှာဖွေကြည့်ရှုနိုင်ပြီး ဥပဒေမူရင်းကို တရားဝင် website တွင် ဖတ်ရှုနိုင်ပါသည်။' },
      { type: 'feat', text: 'ဘေးမီနူး "မှတ်တမ်းများ" အုပ်စုထဲတွင် "ပညာရေးဥပဒေများ" ဝင်ရောက်ရန် လင့်ခ် ထည့်ထားပါသည်။' },
      { type: 'feat', text: 'A new "Education Laws" page lists Myanmar education laws by category, with links to read the original text on official websites.' },
      { type: 'feat', text: 'An "Education Laws" link was added under the "Records" group in the side menu.' },
    ],
  },
  {
    version: 'v24.28',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၅ ရက်',
    isLatest: false,
    title: 'v24.28 — ဘေးမီနူးကို အုပ်စုခွဲပြီး ပေါင်းစည်းခြင်း',
    changes: [
      { type: 'improve', text: 'ဘေးမီနူးကို "ကျောင်းများ"၊ "သတင်းနှင့် ပွဲများ"၊ "မှတ်တမ်းများ" အုပ်စုများဖြင့် စနစ်တကျ ခွဲထားပါသည် — လိုချင်တာကို ပိုလွယ်လွယ် ရှာနိုင်ပါမယ်။' },
      { type: 'improve', text: '"ပွဲနှင့် ပြက္ခဒိန်" နှင့် "အားကစားနှင့် ဆုတံဆိပ်" ဟု ပေါင်းထားပါသည် — ပြက္ခဒိန်ကို ပွဲစာမျက်နှာထိပ်က "ပြက္ခဒိန် ကြည့်ရန်" ခလုတ်မှ၊ ဆုတံဆိပ်ဇယားကို အားကစားစာမျက်နှာထိပ်က "ဆုတံဆိပ်ဇယား ကြည့်ရန်" ခလုတ်မှ ဆက်လက် ကြည့်ရှုနိုင်ပါသည်။' },
      { type: 'improve', text: 'The side menu is now grouped under "Schools", "News & Events" and "Records" — easier to find what you need.' },
      { type: 'improve', text: '"Events & Calendar" and "Sports & Medals" are merged into single entries — the calendar is still reachable from the "View calendar" button at the top of the Events page, and the medal tally from the "View medal tally" button at the top of the Sports page.' },
    ],
  },
  {
    version: 'v24.27',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၅ ရက်',
    isLatest: false,
    title: 'v24.27 — ပင်မစာမျက်နှာတွင် နိုင်ငံတစ်ဝန်း ကျောင်းစာရင်း ခလုတ်',
    changes: [
      { type: 'feat', text: 'ပင်မစာမျက်နှာ ထိပ်ပိုင်းတွင် "နိုင်ငံတစ်ဝန်း ကျောင်းစာရင်း" ခလုတ် ထည့်ထားပါသည် — နှိပ်လိုက်ရင် နိုင်ငံတစ်ဝန်း ကျောင်းစာရင်း စာမျက်နှာကို တန်းရောက်ပါမယ်။' },
      { type: 'improve', text: 'ထိပ်ပိုင်းက အားကစားနှင့် ဆုတံဆိပ် ခလုတ်များကို ဖယ်ထားပါသည် — အဲဒီစာမျက်နှာများကို မီနူးကနေ ဆက်လက် ကြည့်ရှုနိုင်ပါသည်။' },
      { type: 'feat', text: 'A "Nationwide school list" button now sits at the top of the home page — tap it to go straight to the nationwide school list.' },
      { type: 'improve', text: 'The Sports and Medals shortcuts were removed from the top of the home page — both pages are still available from the menu.' },
    ],
  },
  {
    version: 'v24.26',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၅ ရက်',
    isLatest: false,
    title: 'v24.26 — နိုင်ငံတစ်ဝန်း ကျောင်းစာရင်း',
    changes: [
      { type: 'feat', text: 'နိုင်ငံတစ်ဝန်း တရားဝင် ခွင့်ပြုချက်ရ ကိုယ်ပိုင်ကျောင်းစာရင်း (၂၀၂၆–၂၀၂၇) ကို သီးသန့်စာမျက်နှာအဖြစ် ထည့်သွင်းထားပါသည် — အကောင့်မဝင်ဘဲ လူတိုင်း ကြည့်ရှုနိုင်ပြီး အသင်းဝင်ကျောင်းစာရင်းနှင့် မရောပါ။' },
      { type: 'feat', text: 'အစိုးရသင်ရိုး ကျောင်း (၁,၇၄၉) နှင့် နိုင်ငံတကာသင်ရိုး ကျောင်း (၂၇၁) ကို သင်ရိုးအလိုက် သီးသန့် ခွဲခြား ကြည့်ရှုနိုင်ပါသည်။' },
      { type: 'feat', text: 'ကျောင်းအမည်၊ လိပ်စာ၊ မြို့နယ်ဖြင့် ရှာဖွေနိုင်ပြီး တိုင်း/ပြည်နယ်၊ မြို့နယ်၊ ကျောင်းအဆင့်အလိုက် စစ်ထုတ်နိုင်ပါသည်။' },
      { type: 'feat', text: 'ပိတ်သိမ်းနှင့် ပိတ်သိမ်းခွင့်ပြု ကျောင်းစာရင်းကို သီးသန့် တက်ဘ်ဖြင့် ဖော်ပြထားပြီး ခွင့်ပြုကျောင်းစာရင်းနှင့် မရောပါ။' },
      { type: 'improve', text: 'သင်ရိုးအလိုက် စာရင်း၏ အရင်းအမြစ်နှင့် သတိပြုရန်အချက်များကို စာမျက်နှာပေါ်တွင် ဖော်ပြထားပါသည်။' },
      { type: 'feat', text: 'The nationwide list of officially approved private schools (2026-2027) is now on its own page — everyone can view it without signing in, and it is kept separate from the member-school list.' },
      { type: 'feat', text: 'Government-curriculum schools (1,749) and international-curriculum schools (271) can be viewed separately by curriculum.' },
      { type: 'feat', text: 'Search by school name, address or township, and filter by region/state, township and school level.' },
      { type: 'feat', text: 'Closed and closure-permitted schools are shown on a separate tab and never mixed into the approved list.' },
      { type: 'improve', text: 'The source of each curriculum list and its caveats are shown on the page.' },
    ],
  },
  {
    version: 'v24.25',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၅ ရက်',
    isLatest: false,
    title: 'v24.25 — Excel ဖိုင်ဖြင့် ရှိပြီးသားကျောင်းများ Update လုပ်နိုင်ခြင်း',
    changes: [
      { type: 'feat', text: 'Excel ဖိုင်တင်ပြီး ရှိပြီးသားကျောင်းများ၏ ကျောင်းအဆင့်၊ လိပ်စာ၊ မြို့နယ်၊ မြို့နှင့် ဇုန်ကို တစ်ခါတည်း Update လုပ်နိုင်ပါပြီ — ကျောင်းအမည်တူတဲ့ ကျောင်းကိုပဲ ပြင်ပြီး ကျောင်းအသစ် မထည့်ပါ။' },
      { type: 'feat', text: 'မသိမ်းခင် ပြောင်းလဲမည့် အချက်အလက်စာရင်းကို အဟောင်း → အသစ် ပုံစံဖြင့် အရင်ပြပြီး အတည်ပြုမှသာ သိမ်းပါသည်။' },
      { type: 'improve', text: 'Excel အကွက်လွတ်ထားရင် ရှိပြီးသား အချက်အလက်ကို မပြောင်းဘဲ ထားပြီး နှစ်စဉ်ကြေး အချက်အလက်တွေကို လုံးဝ မထိပါ။' },
      { type: 'improve', text: 'ကျောင်းရှာမတွေ့တဲ့ အတန်းနဲ့ အမည်တူ ကျောင်းများနေတဲ့ အတန်းတွေကို ကျော်ထားပြီး ဘယ်အတန်းတွေလဲဆိုတာ ပြပေးပါသည်။' },
      { type: 'feat', text: 'An Excel file can now update the level, address, township, city and zone of schools that already exist — it only changes the school with the matching name and never adds a new school.' },
      { type: 'feat', text: 'Before saving, every change is listed old → new for confirmation.' },
      { type: 'improve', text: 'Empty Excel cells leave the stored value untouched, and annual-fee information is never changed by this update.' },
      { type: 'improve', text: 'Rows whose school cannot be found, or whose name matches several schools, are skipped and listed by row.' },
    ],
  },
  {
    version: 'v24.24',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၄ ရက်',
    isLatest: false,
    title: 'v24.24 — မျက်နှာပြင်ကြီးများတွင် ကော်လံခွဲပြခြင်းနှင့် စာသားရှင်းလင်းခြင်း',
    changes: [
      { type: 'improve', text: 'မျက်နှာပြင်ကြီးများတွင် စာမျက်နှာကို ကော်လံများဖြင့် ခွဲပြထားသည် — ဖုန်းတွင် ယခင်အတိုင်း တစ်ကော်လံတည်း ဖြစ်သည်။' },
      { type: 'improve', text: 'ကွန်ပျူတာ မျက်နှာပြင်ကျယ်တွင် ညာဘက်ဘား ပါလာပြီး လာမည့် ပွဲများ၊ အမြန်လင့်ခ်များနှင့် ဆုတံဆိပ် ထိပ်ဆုံးစာရင်းကို ပင်မစာမျက်နှာတွင် ကြည့်နိုင်သည်။' },
      { type: 'improve', text: 'ကျောင်းစာရင်းတွင် ဇုန်အလိုက် စစ်ထုတ်မှုကို ညာဘက်ဘားမှာပါ အရေအတွက်နှင့်တကွ သုံးနိုင်သည်။' },
      { type: 'improve', text: 'ကြေညာချက်များတွင် ကဏ္ဍအလိုက် စစ်ထုတ်မှုနှင့် နောက်ဆုံးရ ကြေညာချက်များကို ညာဘက်ဘားတွင် ပြထားသည်။' },
      { type: 'improve', text: 'ဆွေးနွေးခန်းတွင် ခန်းစာရင်းကို ညာဘက်ဘားသို့ ရွှေ့ထားပြီး စကားပြောနေရာကို ပိုကျယ်ပြထားသည်။' },
      { type: 'improve', text: 'ဇယားနှင့် စာရင်းစာမျက်နှာများတွင် မျက်နှာပြင်ကျယ်လျှင် အကြောင်းအရာကို ပိုကျယ်ကျယ် ပြထားသည်။' },
      { type: 'improve', text: 'ခေါင်းစဉ်နှင့် ခလုတ်စာသားများကို မြန်မာလို တစ်ကြောင်းတည်း ပြထားပါပြီ။' },
      { type: 'improve', text: 'ရှင်းလင်းချက် အသေးလေးများကို ⓘ ခလုတ်နှိပ်မှ ကြည့်နိုင်အောင် စုထားပါပြီ။' },
      { type: 'improve', text: 'Big screens now split pages into columns — phones keep the exact same single column as before.' },
      { type: 'improve', text: 'On wide computer screens a right-hand bar appears; the home page shows upcoming events, quick links and the top medal schools there.' },
      { type: 'improve', text: 'The school list can be filtered by zone from the right-hand bar too, with counts.' },
      { type: 'improve', text: 'Announcements show category filtering and the latest announcements in the right-hand bar.' },
      { type: 'improve', text: 'In the chat room the room list moves to the right-hand bar and the message area is taller.' },
      { type: 'improve', text: 'Table and list pages use the extra width on wide screens.' },
      { type: 'improve', text: 'Headings and button labels now show in Burmese only, on a single line.' },
      { type: 'improve', text: 'Small explanations are collected behind the ⓘ button — tap it to read them.' },
    ],
  },
  {
    version: 'v24.23',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၄ ရက်',
    isLatest: false,
    title: 'v24.23 — ဖုန်းအပေါ်ဘား ပိုရှင်းလာခြင်း',
    changes: [
      { type: 'fix', text: 'ဖုန်းအသေးမှာ အပေါ်ဘားက အသင်းအမည်ကို ပိုပြီး အပြည့်အဝ မြင်ရပါပြီ — ရှာဖွေတဲ့ ခလုတ်က မှန်ဘီလူး ပုံလေးပဲ ပြတော့ပြီး နေရာပိုရလာပါတယ်။' },
      { type: 'improve', text: 'ကျောင်းလိုဂိုနဲ့ ပုံလေးတွေကို အရွယ်အစားသေးနဲ့ ဆွဲယူပါတော့မယ် — စာမျက်နှာတွေ ပိုမြန်လာပါမယ်။' },
    ],
  },
  {
    version: 'v24.22',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၀ ရက်',
    isLatest: false,
    title: 'v24.22 — စီမံခန့်ခွဲမှု စာမျက်နှာမှာ ဘေးဘား တစ်ခုတည်း ပြခြင်း',
    changes: [
      { type: 'improve', text: 'စီမံခန့်ခွဲမှု စာမျက်နှာ ဖွင့်ထားချိန်မှာ ဘေးက ဆိုက်မီနူး မပေါ်တော့ပါ — စီမံခန့်ခွဲမှု ဘေးဘား တစ်ခုတည်းသာ ပြပါမယ်။ ဖုန်းမှာလည်း အဲဒီစာမျက်နှာထဲမှာ ဆိုက်မီနူး ဖွင့်တဲ့ ခလုတ် မပါတော့ဘဲ တက်ဘ်ရွေးတဲ့ အကွက်၊ စကားဝှက်ပြောင်းတဲ့ ခလုတ်နဲ့ အကောင့်မှ ထွက်တဲ့ ခလုတ်တို့က အပေါ်ဘားမှာပဲ ပါပါမယ်။' },
      { type: 'improve', text: 'အခြား စာမျက်နှာတွေမှာတော့ ဆိုက်မီနူးက အရင်အတိုင်း ပြပါမယ်။' },
    ],
  },
  {
    version: 'v24.21',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၀ ရက်',
    isLatest: false,
    title: 'v24.21 — အသင်းအဖွဲ့ ဖောင် ပိုရှင်းလင်းလာခြင်း',
    changes: [
      { type: 'improve', text: 'အသင်းအဖွဲ့ ပြင်ဆင်တဲ့ ဖောင်မှာ အမှုဆောင် အဖွဲ့ဝင်တစ်ဦးစီကို ကတ်တစ်ခုစီအဖြစ် ရှင်းရှင်းလင်းလင်း ပြထားပါပြီ — အမည်၊ ရာထူး၊ ကိုယ်စားပြုကျောင်း၊ ဖုန်းနံပါတ်၊ ပုံ Link ဆိုပြီး အညွှန်းစာလေးတွေနဲ့အတူ ဖုန်းမှာလည်း အပြည့်အဝ မြင်ရပါမယ်။' },
      { type: 'improve', text: 'အခြား ဖောင်အချို့မှာလည်း ဖုန်းကျဉ်းမှာ စာရိုက်တဲ့ အကွက်တွေ ဘေးကို မထွက်တော့အောင် ပြင်ထားပါပြီ။' },
    ],
  },
  {
    version: 'v24.20',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၀ ရက်',
    isLatest: false,
    title: 'v24.20 — စကားဝှက် ပြန်လည်သတ်မှတ်ခြင်း email ပို့ရန် ခလုတ် ထပ်တိုးခြင်း',
    changes: [
      { type: 'feat', text: 'အကောင့်စာရင်းမှာ ကိုယ်တိုင်မဟုတ်တဲ့ အခြားအကောင့်တိုင်းအတွက် "စကားဝှက် ပြန်ပို့မည်" ခလုတ် ပါလာပါပြီ — နှိပ်လိုက်ရင် အတည်ပြုမေးပြီး အဲဒီအကောင့်ရဲ့ email သို့ စကားဝှက် ပြန်လည်သတ်မှတ်ခြင်း email ပို့ပေးပါမယ်။ ကိုယ့်အကောင့်အတွက်ကတော့ အရင်အတိုင်း "စကားဝှက် ပြောင်းမည်" ကနေ ပြောင်းလို့ရပါမယ်။' },
    ],
  },
  {
    version: 'v24.19',
    date: '၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၀ ရက်',
    isLatest: false,
    title: 'v24.19 — App ပိုမြန်လာခြင်း',
    changes: [
      { type: 'improve', text: 'App ဖွင့်တာနဲ့ စာမျက်နှာတွေ ပိုမြန်လာပါပြီ — အစမှာ လိုအပ်တဲ့ အပိုင်းကိုပဲ အရင်ဖွင့်ပြီး ဗားရှင်းမှတ်တမ်းလို အပိုင်းတွေကို လိုမှသာ ခေါ်ပါတော့မယ်။' },
      { type: 'improve', text: 'ကျောင်းစာရင်း Excel ထုတ်ယူခြင်းနဲ့ ဖြတ်ပိုင်း PDF ထုတ်ယူခြင်းအတွက် လိုအပ်တဲ့ အပိုင်းတွေကို ခလုတ်နှိပ်မှသာ ခေါ်ပါတော့မယ် — စာမျက်နှာ ဖွင့်ချိန် ပိုမြန်လာပြီး ထုတ်ယူတဲ့ အလုပ်ကတော့ အရင်အတိုင်းပါပဲ။' },
    ],
  },
  {
    version: 'v24.18',
    date: '၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ ၇ ရက်',
    isLatest: false,
    title: 'v24.18 — အားကစား ပွဲစဉ် ရက်စွဲ/အချိန်/နေရာ ဖုန်းမှာ ထပ်နေတာ ပြင်ခြင်း',
    changes: [
      { type: 'fix', text: 'အားကစား ပွဲစဉ်အသစ် ဖောင်မှာ ရက်စွဲနဲ့ ကျင်းပမည့်နေရာ ဖုန်းမှာ ထပ်နေတာ ပြင်ပြီးပါပြီ — ဖုန်း/တက်ဘလက်မှာ ရက်စွဲ၊ ပွဲချိန်၊ နေရာ တစ်ကြောင်းစီ အပြည့်ပြပါမယ်၊ ကွန်ပျူတာမှာသာ ရက်စွဲနဲ့ ပွဲချိန် ဘေးချင်းယှဉ်ပြပါမယ်။' },
      { type: 'feat', text: 'ပွဲစဉ်မှာ ပွဲချိန် (အချိန်) ထည့်လို့ရပါပြီ — မဖြစ်မနေ မဟုတ်ပါ၊ အချိန်မရှိတဲ့ ပွဲဟောင်းတွေလည်း အရင်အတိုင်း ပြပါမယ်။ ပွဲချိန်ကို ပွဲစဉ်စာရင်းနဲ့ အားကစားစာမျက်နှာမှာ ရက်စွဲ/နေရာဘေးမှာ ပြပါမယ်။' },
      { type: 'fix', text: 'ရလဒ်ဖောင် (အသင်း က/ခ၊ အနိုင်ရသူ/ဆုတံဆိပ်၊ ဒုတိယ/တတိယ) နဲ့ အားကစားသမား ဖောင်တွေလည်း ဖုန်းကျဉ်းမှာ မထပ်တော့အောင် စစ်ပြီး ပြင်ထားပါပြီ။' },
    ],
  },
  {
    version: 'v24.17',
    date: '၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ ၅ ရက်',
    isLatest: false,
    title: 'v24.17 — Admin ဒေတာ tab အသစ် (ဧည့်သည် စာရင်း + အကောင့်စာရင်း + Offline Cache)',
    changes: [
      { type: 'feat', text: 'Admin "ဒေတာ" tab အသစ် (Admin သာ ကြည့်လို့ရပါတယ်) — ဧည့်သည် အလည်အပတ် စာရင်း (စုစုပေါင်း/ဒီနေ့/ဒီအပတ်/ဒီလ၊ ဖုန်း/ကွန်ပျူတာ ခွဲခြားမှု၊ အများဆုံး လာချိန်၊ နေ့စဉ် အရေအတွက်၊ CSV ထုတ်လို့ရပါတယ်)။ တစ်ရက်လျှင် session တစ်ခုကို တစ်ကြိမ်သာ ရေတွက်ပြီး ကိုယ်ရေးအချက်အလက် (IP/email) လုံးဝ မသိမ်းပါ၊ နိုင်ငံ မခွဲပါ။ လာရောက်မှု အရေအတွက်သည် ခန့်မှန်းခြေ သတင်းအချက်အလက်သာ ဖြစ်သည် — ဧည့်သည် မှတ်တမ်းကို login မလိုဘဲ ရေးခွင့်ပေးထားသောကြောင့် (ဧည့်သည်များ အကောင့်မဝင်ဘဲ ရေတွက်နိုင်ရန်) မည်သူမဆို အရေအတွက်ကို ရေးသွင်းနိုင်သည်။' },
      { type: 'feat', text: 'အကောင့်စာရင်း တစ်နေရာတည်း — Admin/Moderator နဲ့ ကျောင်းအကောင့်တွေ အားလုံး တစ်စုတည်း မြင်ရပြီး CSV ထုတ်လို့ရပါတယ်။' },
      { type: 'feat', text: 'ပင်မစာမျက်နှာ Hero မှာ လာရောက်ကြည့်ရှုသူ အရေအတွက် (စုစုပေါင်း/ဒီနေ့) ကို လူတိုင်း မြင်ရပါပြီ (Directory App လိုပဲ) — Hero မှာ ပြနိုင်ရန် ဖတ်ခွင့်ကို အများပြည်သူအတွက် ဖွင့်ထားပါတယ် (မှတ်တမ်းမှာ ကိုယ်ရေးအချက်အလက် လုံးဝ မပါပါ)။ ဖတ်လို့ မရသေးရင် "—" လို့သာ ပြပါမယ် (0 အတု မပြပါ)။' },
      { type: 'feat', text: 'Offline Cache panel — သိမ်းထားတဲ့ အရွယ်အစား/အရေအတွက်/နောက်ဆုံး sync ချိန် အမှန်ကို ပြပြီး refresh/clear လုပ်လို့ရပါတယ်။' },
      { type: 'fix', text: '⚠️ firestore.rules ကို deploy ပြီးရင် ပြန်တင်ပေးရပါမယ် — page_views collection အသစ်အတွက် စည်းမျဉ်းအသစ် ပါလို့ပါ (မတင်ရင် ဧည့်သည် အလည်အပတ် မှတ်တမ်း မရေးနိုင်ပါ)။' },
    ],
  },
  {
    version: 'v24.16',
    date: '၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ ၃ ရက်',
    isLatest: false,
    title: 'v24.16 — UI/UX စစ်ဆေးချက် တွေ့ရှိချက် အားလုံး ပြင်ခြင်း',
    changes: [
      { type: 'fix', text: 'Contacts — ဖွင့်တာနဲ့ ကျောင်းတွေ ပေါ်ပါပြီ (အရင်က ကဏ္ဍတွေ ပိတ်နေတာ)။ စာတန်းပြေး မပြတ်တော့ဘဲ ဆက်တိုက် ရွေ့ပါမယ်၊ ပိတ်ရန် ခလုတ်လည်း ဖုန်းမှာ ထိရလွယ်ပါပြီ။' },
      { type: 'fix', text: 'ငွေကြေး — "မသွင်းရသေး" နှိပ်ရုံနဲ့ ငွေသွင်းမှတ်တမ်း ချက်ချင်း မဖြစ်တော့ပါ (ပမာဏ/ရက်စွဲ/နှစ် ဖြည့်တဲ့ modal ပေါ်ပါမယ်)။ "သွင်းပြီး" ပယ်ဖျက်ရင် ဖြတ်ပိုင်းအမှတ်နဲ့ transaction id ပါ ရှင်းပါမယ်။ Finance ဖောင်နဲ့ Portal မှာ မြန်မာဂဏန်း ပမာဏ/ကျောင်းသားဦးရေ ရိုက်လို့ရပါပြီ။ ဘောင်ချာနံပါတ် ထပ်နေရင် ပြန်တွက်ပါမယ်။ ဖြတ်ပိုင်း နံပါတ် တွက်နည်း တစ်မျိုးတည်း ဖြစ်ပါပြီ။' },
      { type: 'fix', text: 'ကျောင်း Portal — ဖုန်း ၅ ခုလုံး ကိုယ်တိုင် တိုက်ရိုက်ပြင်လို့ရပါပြီ (ကျောင်းပိုင်ရှင် အကောင့်သာ ပြင်နိုင်ပါတယ်)။ ပြင်တိုင်း မှတ်တမ်းမှာ အဟောင်း → အသစ် ကျန်ပါမယ် (Moderator နဲ့ ကျောင်းပိုင်ရှင်ရဲ့ မှတ်တမ်းပါ အလိုအလျောက် ရေးပါမယ် — ဖတ်တာက Admin ပဲ ဖတ်လို့ရပါမယ်)။ ဖုန်းမရှိတဲ့ ကျောင်းလည်း လိပ်စာ/ဇုန် ပြင်ပြီး သိမ်းလို့ရပါပြီ။ ⚠️ firestore.rules ကို ပြန်တင်ပေးရပါမယ်။' },
      { type: 'fix', text: 'Chat — ဧည့်သည်လည်း စာတွေ ဖတ်လို့ရပါပြီ (ပို့ရန် အကောင့် ဝင်ရပါမယ်)။ အခန်း ၃ ခန်း (အထွေထွေ/အားကစား/ကြေညာချက်) ခွဲထားပါမယ်။ ကိုယ့်စာကို ပြင်/ဖျက်လို့ရပါပြီ။ Admin/Moderator badge ကို စည်းမျဉ်းက အစစ်အမှန် role နဲ့ စစ်ပါပြီ (အတု ရေးလို့ မရတော့ပါ)။ ⚠️ firestore.rules ကို ပြန်တင်ပေးရပါမယ်။' },
      { type: 'fix', text: 'ဘောင်ချာနံပါတ် — တစ်နေ့တည်း အများဆုံး နံပါတ်ကို ကောင်တာနဲ့ သိမ်းပါပြီ (မှတ်တမ်းဖျက်လိုက်ရင် နံပါတ်အဟောင်း ပြန်မထွက်တော့ပါ)။ ငွေသွင်းတိုင်း နံပါတ် ထပ်မနေတာ သေချာပါမယ်။ ⚠️ firestore.rules ကို code deploy မလုပ်ခင် အရင် ပြန်တင်ပေးရပါမယ် (မဟုတ်ရင် ငွေသွင်းလို့ မရပါ)။ Chat အခန်း ၂ ခုအတွက် Firebase Console မှာ index တစ်ခု ထည့်ပေးရပါမယ် (အခန်းဖွင့်တိုင်း အမှားပြရင် console လင့်ခ်က တစ်ချက်နှိပ်ရုံနဲ့ ထည့်ပေးပါတယ်)။' },
      { type: 'fix', text: 'Chat — အရင်က အတုရေးထားတဲ့ Admin/Moderator badge တွေ ရှိခဲ့ရင် Backup စာမျက်နှာက "Chat Badge များ စစ်ဆေးပြီး ပြင်ဆင်မည်" နဲ့ အမှန် role အတိုင်း ပြန်ပြင်လို့ရပါပြီ (စာသား/အခန်း မထိပါ၊ ထပ်လုပ်လို့ရပါတယ်)။ ⚠️ firestore.rules ကို ပြန်တင်ပေးရပါမယ်။' },
      { type: 'fix', text: 'ကျောင်း ဖျက်ခြင်း — Admin သာ ဖျက်နိုင်ပါတော့မယ် (Moderator မရတော့ပါ)။ ⚠️ firestore.rules ကို ပြန်တင်ပေးရပါမယ်။' },
      { type: 'improve', text: 'ဖုန်းမှာ Logout ခလုတ် (Admin header + sidebar) ပါလာပြီ။ Version အသစ် ရောက်ရင် အဟောင်း changelog အစား အမှန်အတိုင်း ပြပါမယ်။ Force Reload က အတည်ပြုမေးပြီးမှ လုပ်ပါမယ်။ ဖောင်ဖြည့်နေတုန်း version အသစ် တက်လာရင် ရိုက်ထားတာ မပျောက်တော့ပါ။ Back ခလုတ် အရင် စာမျက်နှာကို ပြန်ပါမယ်။' },
      { type: 'improve', text: 'Dashboard/Calendar/Announcements — ရပ်နားကျောင်းတွေ ရေတွက်မှုမှာ မပါတော့ပါ။ ရက်စွဲတွေ မြန်မာလို အမြဲ ပြပါမယ်။ ပမာဏတွေ မြန်မာဂဏန်းနဲ့ ပြပါမယ်။ ခလုတ်တွေ ဖုန်းမှာ ထိရလွယ်အောင် ကြီးပေးထားပါမယ်။' },
      { type: 'improve', text: 'Admin — Tab ၉ ခုရဲ့ ပြုပြင်မှုတွေ Audit Log မှာ ရေးပါတော့မယ်။ ကျောင်း အခြေအနေ ပြောင်းရင် မှတ်တမ်းကျန်ပြီး ရပ်နားဖို့ အတည်ပြုမေးပါမယ်။ Role တိုက်ရိုက် ပြောင်းလို့ရပါပြီ။ တောင်းဆိုမှု ပယ်ချရင် အကြောင်းပြချက် ပါပါမယ်။ Moderator နဲ့ ကျောင်းပိုင်ရှင်တို့ရဲ့ လုပ်ဆောင်ချက်တွေလည်း မှတ်တမ်းမှာ အလိုအလျောက် ရေးပါတော့မယ် (ဖတ်တာက Admin ပဲ ဖတ်လို့ရပါမယ်)။' },
    ],
  },
  {
    version: 'v24.15',
    date: '၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ ၃ ရက်',
    isLatest: false,
    title: 'v24.15 — သေချာပြန်စစ်ပြီး တွေ့တဲ့ ပြဿနာ အားလုံး ပြင်ခြင်း',
    changes: [
      { type: 'fix', text: 'Login / အကောင့် — လက်မှတ်ထိုးဝင်ထားတဲ့ ကျောင်းအကောင့်တိုင်းကို Admin လို့ မှားထင်နေတာ ပြင်ခြင်း။ အခု မီနူးမှာ "School Portal" ပြန်ပေါ်ပါမယ်၊ တခြားကျောင်းရဲ့ စာမျက်နှာမှာ Admin Controls တွေ မမြင်ရတော့ပါ။ role မမှန်တဲ့ admin အကောင့်ကိုလည်း admin လို့ မသတ်မှတ်တော့ပါ။ /school-login က ကျောင်းအကောင့် ရှိမှသာ portal ကို ပို့ပါမယ်။' },
      { type: 'fix', text: 'အကောင့်အဟောင်း — email ပဲ ရှိတဲ့ ကျောင်းအကောင့်တွေ (authUid မရှိတာ) ဖုန်း/လိပ်စာ ပြင်ပြီး သိမ်းလို့မရတာ ပြင်ခြင်း။ အကောင့်ကို တစ်ကြိမ် အလိုအလျောက် ချိတ်ဆက်ပေးပါမယ်။ ✅ firestore.rules ကို ၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ ၃ ရက်နေ့မှာ ပြန်တင်ပြီးပါပြီ။' },
      { type: 'fix', text: 'ကျောင်း Portal — ကျောင်းရှာမတွေ့ရင် ဘာမှမပါတဲ့ စာမျက်နှာအလွတ်နဲ့ လမ်းပိတ်မနေတော့ပါ (ဘာဖြစ်လဲ ရှင်းပြပြီး ထွက်ရန်ခလုတ်နဲ့ ဆက်သွယ်ရန် လင့်ခ်များ ပါပါမယ်)။ ပေးပြီးသား ကျောင်းတွေ ဖြတ်ပိုင်း/ဘောင်ချာနံပါတ် ပြန်မြင်ရပါပြီ။' },
      { type: 'fix', text: 'ပွဲစာရင်းသွင်း — ဧည့်သည် စာရင်းသွင်းလို့မရတာ ပြင်ခြင်း (v24.13 က ဖျက်မိခဲ့တာပါ)။ ပြက္ခဒိန်က လင့်ခ်နှိပ်ရင် ပွဲ ပြီးသွားပြီ/ပိတ်ထားတယ် ဆိုတဲ့ အကြောင်းရင်းအမှန်ကို ပြပါမယ်။' },
      { type: 'fix', text: 'Version အသစ် — app ဖွင့်တိုင်း၊ ၅ မိနစ်တိုင်း၊ tab ပြန်လာတိုင်း version အသစ် ရှိမရှိ စစ်ပြီး တွေ့ရင် အသိပေးပါမယ် (အဟောင်း ဆက်သုံးနေတဲ့ ပြဿနာ ပြင်ခြင်း)။ Version အသစ်ရောက်ရင် service worker အသစ်က အလိုအလျောက် ပြန်ဖွင့်ပေးပါမယ်။' },
      { type: 'fix', text: 'ငွေကြေး — နှစ်စဉ်ကြေး နှစ်ကူးပြောင်းရင် မှတ်တမ်းတွေ နှစ်အဟောင်းမှာ ကျန်တာ၊ တစ်နှစ်တည်း နှစ်ခါ သွင်းမိတာ၊ မြန်မာဂဏန်းနဲ့ ရိုက်တဲ့ ပမာဏ ၀ ဖြစ်သွားတာ၊ အနုတ်ပမာဏ အပေါင်းဖြစ်သွားတာ၊ ဘောင်ချာနံပါတ် မှားတာ၊ မှတ်တမ်းဖျက်ရင် "သွင်းပြီး" အမှတ် မှားကျန်တာ ပြင်ခြင်း။ ပညာသင်နှစ်ကို ပုံစံတစ်မျိုးတည်း သုံးပါတော့မယ် (လက်တင်ဂဏန်း ရိုက်လည်း မြန်မာဂဏန်းနဲ့ တူညီစွာ သိမ်းပါမယ်)။' },
      { type: 'fix', text: 'ပြေစာ — ဖြတ်ပိုင်း Print နှိပ်ရင် ပြေစာသက်သက် ထွက်ပါမယ် (နောက်ခံ စာမျက်နှာ/အမှောင်ရောင် နောက်ခံ မပါတော့ပါ)။ ပြေစာမှာ သိမ်းထားတဲ့ မှတ်တမ်းအစစ်ရဲ့ ပမာဏနဲ့ ရက်စွဲကို ပြပါမယ် (ရက်စွဲ မရှိရင် ယနေ့ကို အစားမထိုးတော့ပါ)။' },
      { type: 'fix', text: 'Chat — ကိုယ်ပို့လိုက်တဲ့ စာက အပေါ်ဆုံး ခုန်တက်မသွားတော့ဘူး (အောက်ဆုံးမှာ တန်းနေပါမယ်)၊ ပို့နေတုန်း "ပို့နေသည်…" ပြမယ်၊ အချိန်ကို မြန်မာလို ပြမယ်။ ဧည့်သည်က Chat ဝင်ဖို့ ကျောင်း login ကို ရောက်ပါမယ် (Admin login မဟုတ်တော့ပါ)။' },
      { type: 'fix', text: 'ဆုတံဆိပ် — တစ်ပွဲတည်းက ရွှေ/ငွေ/ကြေး နှစ်ခါ ရေတွက်တာ၊ သရေပွဲမှာ ဒုတိယ/တတိယ ထည့်လို့ရတာ ပြင်ခြင်း။ အနိုင်ရသူ = ရွှေ၊ ဒုတိယ = ငွေ၊ တတိယ = ကြေး လို့ အမြဲ တွက်ပါမယ်။' },
      { type: 'fix', text: 'တောင်းဆိုချက် — Admin အတည်ပြုတိုင်း တန်ဖိုးကို စစ်ဆေးပါတော့မယ် (ဖုန်း/အဆင့်/ကျောင်းသားဦးရေ အမှားတွေ ဝင်မလာနိုင်တော့ပါ)။ အတည်ပြုပြီး အခြေအနေ မှတ်တမ်းတင်တာ ပျက်ရင်လည်း အမှန်အတိုင်း ပြောပါမယ်။' },
      { type: 'improve', text: 'အခြား — ဒေတာ ဖတ်မရရင် "မရှိသေးပါ" လို့ အယောင်ဆောင် မပြတော့ဘဲ အမှားကို ရိုးရိုးရှင်းရှင်း ပြပါမယ်။ Loading ဖြစ်နေချိန် 0 အစား "—" ပြမယ်။ Back ခလုတ်တွေ app အပြင်ကို ထွက်မသွားတော့ဘူး။ ဖုန်းနံပါတ် (မြန်မာဂဏန်း အပါအဝင်) နှိပ်ခေါ်လို့ရမယ်။ Contacts ရှာဖွေရေးမှာ မြို့နယ်/မြို့/လိပ်စာ ရှာလို့ရမယ်။' },
      { type: 'fix', text: 'Backup — "Full Backup" မှာ sport_info ပါလာပြီ (collection ၁၇ မျိုး)။ ပြန်သွင်းတာ တစ်ဝက်ပျက်ရင် ဘယ်လောက်ရပြီးလဲ၊ ဘာတွေ ကျန်လဲ အတိအကျ ပြပါမယ်။' },
    ],
  },
  {
    version: 'v24.14',
    date: '၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ ၃ ရက်',
    isLatest: false,
    title: 'v24.14 — ကျန်နေသေးတဲ့ ပြဿနာတွေ ဆက်ပြင်ခြင်း',
    changes: [
      { type: 'fix', text: 'ကျောင်းစာရင်းထဲက တစ်ကျောင်းချင်းစီ ပြေစာ print ခလုတ် — သိမ်းထားတဲ့ voucher နံပါတ် အစစ်ကို ပြပါပြီ (အရင် ခန့်မှန်းနံပါတ် ပြနေတာပါ)။' },
      { type: 'fix', text: 'Finance မှာ နှစ်စဉ်ကြေး မှတ်တမ်း ဖျက်ပြီးရင် ကျောင်းရဲ့ "သွင်းပြီး" အမှတ် ချက်ချင်း ပျက်သွားပါပြီ (အရင် ဒေတာ ပြန်ဖတ်မှ ပျက်တာပါ)။' },
      { type: 'improve', text: 'Build စနစ် — Vite 8 ရဲ့ codeSplitting ကို သုံးပါပြီ (အရင် advancedChunks က deprecated ဖြစ်သွားလို့ပါ)။ chunk အရွယ်အစားတွေ အရင်အတိုင်းပဲ ဖြစ်ပါတယ်။' },
    ],
  },
  {
    version: 'v24.13',
    date: '၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ ၃ ရက်',
    isLatest: false,
    title: 'v24.13 — ခရီးစဉ်စစ်ဆေးမှုမှာ တွေ့တဲ့ ပြဿနာ အားလုံး ပြင်ခြင်း',
    changes: [
      { type: 'fix', text: 'ငွေကြေး — နှစ်စဉ်ကြေး ခလုတ်တွေ (ကျောင်းအသေးစိတ်၊ SchoolForm၊ Excel import) က flag ပဲ ပြောင်းပြီး ငွေသွင်းမှတ်တမ်း မရှိတာ ပြင်ခြင်း — အခု မှတ်တမ်း + voucher ပါတဲ့ လမ်းကြောင်းတစ်ခုတည်းပဲ သုံးပါတော့မယ်။ Excel က နှစ်စဉ်ကြေး column ၃ မျိုးလုံးကို ဖတ်ပြီး ပေးပြီးအမှတ်ပါတဲ့ အတန်းတွေအတွက် မှတ်တမ်းအစစ် ရေးပါမယ်။' },
      { type: 'fix', text: 'ငွေကြေး — နှစ်စဉ်ကြေး modal မှာ ပမာဏ 200,000 + နှစ် 2025–2026 အလိုအလျောက် ဖြည့်ထားတာ ပြင်ခြင်း (အခု ကျောင်းရဲ့ ပမာဏ/နှစ်ကိုပဲ ပြပါမယ်၊ မရှိရင် လွတ်နေပါမယ်)။ နှစ်ကူးပြောင်းရင် ငွေသွင်းမှတ်တမ်းတွေရဲ့ နှစ်လည်း လိုက်ပြောင်းလို့ နှစ်ခါ ရေတွက်တာ ပျောက်ပါပြီ။' },
      { type: 'fix', text: 'ငွေကြေး — ငွေသွင်းမှတ်တမ်း ဖျက်ရင် ကျောင်း \"သွင်းပြီး\" အမှတ် ကျန်နေတာ၊ ပြန်အမှတ်အသားလုပ်ရင် မှတ်တမ်း နှစ်ခု ဖြစ်တာ ပြင်ခြင်း — ဖျက်ရင် အမှတ်လည်း ပျက်ပြီး ပြန်လုပ်ရင် ရှိပြီးသား မှတ်တမ်းကို ပြန်သုံးပါမယ်။ ပမာဏ 0/အနုတ် လက်မခံတော့ပါ။ ပြေစာမှာ သိမ်းထားတဲ့ voucher နံပါတ် အစစ်ကို ပြပါမယ်။' },
      { type: 'fix', text: '\"Full Backup\" က ၅ မျိုးပဲ ပါပြီး ပြန်သွင်းလို့ မရတာ ပြင်ခြင်း — အခု collection ၁၆ မျိုးလုံး ပါပြီး JSON ကနေ ပြန်သွင်းလို့ ရပါပြီ (အရေအတွက်နဲ့ အမှားပါ ပြပါတယ်)။' },
      { type: 'fix', text: 'Admin form တွေ (ကျောင်း၊ ကြေညာချက်၊ အသင်း) — လိုအပ်တဲ့ အကွက် လွတ်နေရင် ဘာမှ မဖြစ်ဘဲ တိတ်တိတ်နေတာ ပြင်ခြင်း — အခု အမှားကို အကွက်အောက်မှာ ပြပြီး ဘာလိုနေလဲ toast နဲ့ ပြောပါမယ်။' },
      { type: 'improve', text: 'Admin — ပွဲ၊ အားကစားရလဒ်၊ စာရွက်စာတမ်းတွေကို ပြင်လို့ ရပါပြီ (အရင် ဖျက်ပြီး ပြန်လုပ်ရတာပါ)။ ပွဲ စာရင်းသွင်းထားသူတွေ စာရင်း ကြည့်လို့ ရပြီး နှစ်ခါ သွင်းလို့ မရတော့ပါ။ အားကစား ရလဒ်မှာ ဒုတိယ/တတိယဆု (ငွေ/ကြေး) ထည့်လို့ ရပါပြီ။' },
      { type: 'fix', text: 'Admin — ကျောင်း အကောင့် \"အသစ်ပြန်ဖွင့်မည်\" ဘယ်တော့မှ မအောင်တာ ပြင်ခြင်း — အခု ချိတ်ဆက်မှု ဖြုတ်ပြီး အကောင့်အသစ် ဖွင့်လို့ ရပါပြီ။ ကျောင်း အကောင့် password ရိုက်တဲ့ အကွက် စာမြင်နေတာ ပြင်ခြင်း။ ကျောင်း ဖျက်ရင် ငွေမှတ်တမ်း/ပွဲ/အားကစားသမားတွေပါ ဖျက်ပြီး အရေအတွက်ကို အတည်ပြုချက် (confirm) မှာ ပြပါမယ်။' },
      { type: 'fix', text: 'ကျောင်း Portal — refresh လုပ်ရင် login ကို ပြန်ရောက်သွားတာ၊ ပြင်ပြီး သိမ်းရင် မျက်နှာပြင် အဟောင်းကျန်နေတာ၊ အကောင့်အဟောင်းတွေ ဝင်ပြီး ကျောင်းရှာမတွေ့တာ ပြင်ခြင်း။ စကားဝှက် မေ့ရင် ပြန်လုပ်လို့ ရပါပြီ။ နှစ်စဉ်ကြေး အခြေအနေ ကတ်အသစ် ပါပြီး zone/ဖုန်းတွေကို တောင်းဆိုလို့ ရပါပြီ။' },
      { type: 'fix', text: 'အများ ကြည့်တဲ့ နေရာ — ပြက္ခဒိန်မှာ Admin ပွဲတွေ ပျောက်တာ၊ ပြေစာ \"နောက်သို့\" က login ကို ပို့တာ၊ ရှာဖွေရာမှာ အသင်း ပျောက်တာ၊ ဖုန်းနံပါတ် နှိပ်ရင် ခေါ်မရတာ၊ ပြေစာ Print မှာ header/sidebar ပါလာတာ ပြင်ခြင်း။' },
      { type: 'fix', text: 'Chat — စာအသစ် ရောက်တိုင်း အောက်ဆုံး ဆွဲချတာ ပြင်ခြင်း (အောက်နားရောက်နေမှသာ ဆွဲချပါမယ်)၊ စာတိုင်းမှာ အချိန်ပြပါပြီ။ Help စာမျက်နှာမှာ Chat ကို login မလိုဘူးလို့ မှားရေးထားတာ ပြင်ပြီး Admin ဆက်သွယ်ရန် Contacts စာမျက်နှာကို ညွှန်ပါပြီ။' },
      { type: 'fix', text: 'အခြား — ပွဲ စာရင်းသွင်းတဲ့ စာမျက်နှာကနေ ပွဲတန်းစာရင်းသွင်းလို့ ရပါပြီ။ Documents ဒေါင်းလုဒ်က ဖိုင်အတိုင်း ဆွဲယူပါမယ်။ ပျက်နေတဲ့ ဓာတ်ပုံကို အလွတ်တိုင် မပြတော့ပါ။ Ticker ပိတ်ထားတာ ပြန်ပေါ်မလာတော့ပါ။ ကြေညာချက် စာမျက်နှာ ၇ ကျော်သွားရင် ဆက်ကြည့်လို့ ရပါပြီ။' },
    ],
  },
  {
    version: 'v24.12',
    date: '၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ',
    isLatest: false,
    title: 'v24.12 — ကျောင်းအသေးစိတ်ကနေ ပြင်ဆင်ရန် နှိပ်ရင် form တန်းပွင့်ခြင်း',
    changes: [
      { type: 'fix', text: 'ကျောင်းအသေးစိတ် စာမျက်နှာက "ပြင်ဆင်ရန် (Edit)" ခလုတ်ကို နှိပ်ရင် Admin ကျောင်းစာရင်းထဲပဲ ပြန်ရောက်ပြီး ကျောင်းကို ပြန်ရှာ၊ ပြင်ဆင်ရန် ထပ်နှိပ်ရတာ ပြင်ခြင်း — အခု Admin/Moderator ဆို ပြင်ဆင်တဲ့ form က အဲဒီကျောင်းနဲ့ တန်းပွင့်ပါမယ်။' },
      { type: 'improve', text: 'ကိုယ့်ကျောင်း အကောင့်နဲ့ ကြည့်နေရင် "ပြင်ဆင်ရန်" က ကျောင်း Portal (ကိုယ့်အချက်အလက် ပြင်တဲ့နေရာ) ကို ရောက်ပါမယ် — Admin Console ကို သုံးလို့ မရတဲ့ အကောင့်ဖြစ်လို့ပါ။' },
      { type: 'fix', text: 'Admin Controls bar ကို Admin/Moderator နဲ့ သက်ဆိုင်ရာ ကျောင်းအကောင့်ပဲ မြင်ရတော့မယ် — အရင် login ဝင်ထားတဲ့ မည်သူမဆို မြင်နေရတာပါ။ ဖျက်ရန်နဲ့ နှစ်စဉ်ကြေး ခလုတ်တွေက Admin/Moderator ပဲ မြင်ရပါမယ်။' },
    ],
  },
  {
    version: 'v24.11',
    date: '၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ',
    isLatest: false,
    title: 'v24.11 — Admin Console bar က ခေါင်းစဉ် ဖုံးနေတာ ပြင်ခြင်း',
    changes: [
      { type: 'fix', text: 'Admin Console bar (အမှောင်ရောင် bar) က အောက်က ခေါင်းစဉ် (Dashboard banner နဲ့ ကြေညာချက် form ခေါင်းစဉ်) ကို ဖုံးပြီး အပေါ်ပိုင်း ပြတ်နေတာ ပြင်ခြင်း — အကြောင်းရင်းက Admin အကြောင်းအရာက သူ့ဘာသာ သီးသန့် box ထဲမှာ scroll ဆွဲလို့ bar နဲ့ ထပ်မလိုက်တာပါ။ အခု စာမျက်နှာတစ်ခုလုံး တစ်ခါတည်း scroll ဆွဲတော့မှာ ဖြစ်ပြီး bar က app header အောက်မှာ ကပ်နေပါမယ်။' },
      { type: 'fix', text: 'v24.9 မှာ bar ကို ကပ်နေအောင် (sticky) ပြင်ခဲ့ပေမဲ့ အလုပ်မဖြစ်ခဲ့တာ ပြင်ခြင်း — စာမျက်နှာရဲ့ wrapper တွေမှာ overflow-x-hidden ပါလို့ sticky ကို ပိတ်မိနေခဲ့ပါတယ်။ overflow-x-clip လို့ ပြောင်းလိုက်လို့ ဘေးတိုက် ပြန့်တာလည်း တားဆဲ ဖြစ်ပြီး sticky လည်း အလုပ်လုပ်ပါတော့မယ်။' },
    ],
  },
  {
    version: 'v24.10',
    date: '၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ',
    isLatest: false,
    title: 'v24.10 — Admin Console မိုဘိုင်းမှာ အဆင်ပြေအောင် (ကျောင်းစာရင်း)',
    changes: [
      { type: 'improve', text: 'Admin ကျောင်းစာရင်းမှာ ထပ်နေတဲ့ ဇုန် filter bar တစ်ခု ဖြုတ်ခြင်း — အပေါ်က bar နဲ့ စာရင်းထဲက filter နှစ်ခု ထပ်နေလို့ နေရာဖြုန်းနေတာ။ အခု စာရင်းထဲက filter တစ်ခုတည်းနဲ့ စစ်လို့ ရပါတယ်။' },
      { type: 'improve', text: 'Admin စာမျက်နှာတွေမှာ သတင်းစာတန်း (ticker) မပြတော့ခြင်း — Admin အလုပ်မှာ မလိုတဲ့ စာတန်းအတွက် နေရာ ၃၆px သက်သာသွားခြင်း။' },
      { type: 'improve', text: 'ဖုန်းမှာ filter ၃ ခု (ဇုန်၊ အခြေအနေ၊ စီပုံ) ကို "စစ်ထုတ်ရန်" ခလုတ်နောက်မှာ ခေါက်ထားခြင်း — ရှာဖွေတဲ့ အကွက်တော့ အမြဲ ပေါ်နေပြီး ရွေးထားတဲ့ filter အရေအတွက်ကို ခလုတ်ပေါ်မှာ ပြပါတယ်။ ပထမဆုံး ကျောင်းကို ရောက်ဖို့ scroll ဆွဲရတာ အများကြီး သက်သာသွားခြင်း။' },
      { type: 'improve', text: 'ကျောင်းတစ်ကျောင်းချင်းစီရဲ့ ခလုတ်များ (ပြေစာ၊ ကြည့်ရန်၊ အကောင့်၊ ပြင်ရန်၊ ဖျက်ရန်) ကို သီးသန့် တစ်တန်းခွဲ၊ 40px အထိ ကြီးပေးခြင်း — အရင် ၃၂px ခလုတ်တွေ နှစ်တန်းခွဲ ပြန့်ကျဲနေတာ ပျောက်သွားခြင်း။' },
      { type: 'improve', text: 'ခေါင်းစဉ်ကတ် ကျစ်ကျစ်လစ်လစ် ဖြစ်အောင် ပြုပြင်ခြင်းနဲ့ ရှာဖွေတဲ့ စာသား တိုအောင် ပြင်ခြင်း — စာသား အလယ်မှာ ပြတ်နေတာ ပျောက်သွားခြင်း။' },
    ],
  },
  {
    version: 'v24.9',
    date: '၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ',
    isLatest: false,
    title: 'v24.9 — မိုဘိုင်းမှာ zoom မဖြစ်တော့ခြင်း (Mobile UX)',
    changes: [
      { type: 'improve', text: 'ဖုန်းမှာ စာရိုက်အကွက် နှိပ်တိုင်း zoom ဆွဲတာ ပျောက်သွားခြင်း — မိုဘိုင်းမှာ စာရိုက်အကွက် အားလုံး 16px ဖြစ်သွားလို့ iPhone က အလိုအလျောက် zoom မဆွဲတော့ပါ။ ပင်မစာမျက်နှာ ရှာဖွေတဲ့ အကွက်လည်း ပါဝင်ပါတယ်။' },
      { type: 'improve', text: 'Admin မိုဘိုင်း header (tab ရွေးတဲ့ bar) က scroll ဆွဲရင် အပေါ် header နောက်မှာ ပျောက်သွားတာ ပြင်ခြင်း — အခု header အောက်မှာ ကပ်ပြီး အမြဲ ပေါ်နေပါတယ်။' },
      { type: 'improve', text: 'ဖြတ်ပိုင်း (Receipt) က ဖုန်း အကျယ်နဲ့ ကိုက်သွားခြင်း — အရင် 700px အသေ သတ်မှတ်ထားလို့ ဘေးတိုက် ဆွဲဖတ်ရတာ ပျောက်သွားပြီး ဖြတ်ပိုင်းနံပါတ်၊ လက်မှတ်လိုင်းတွေ ဘေးမှာ မပြတ်တော့ပါ။' },
      { type: 'improve', text: 'မိုဘိုင်းမှာ အပေါ်ဘားက ရှာဖွေတဲ့ ခလုတ် ပေါ်လာခြင်း — အရင် desktop မှာပဲ ပေါ်ပြီး ဖုန်းမှာ မပေါ်ခဲ့ပါ။' },
      { type: 'improve', text: 'Menu ဖွင့်ထားရင် နောက်က စာမျက်နှာ scroll ဆွဲလို့ မရတော့ခြင်း။' },
      { type: 'improve', text: 'ဖုန်းနံပါတ် ရိုက်တဲ့ အကွက် ၁၆ ခုမှာ ဖုန်းကီးဘုတ် (number keypad) ပေါ်လာခြင်း — အရင် စာလုံးကီးဘုတ် ပေါ်ခဲ့ပါတယ်။' },
      { type: 'improve', text: 'ဖြတ်ပိုင်း စာမျက်နှာ (Receipt page) လည်း ဖုန်း အကျယ်နဲ့ ကိုက်သွားခြင်း — ဖြတ်ပိုင်းနံပါတ်နဲ့ လက်မှတ်လိုင်းတွေ ဘေးမှာ မပြတ်တော့ပါ။' },
      { type: 'improve', text: 'အားကစား toggle ခလုတ် ၃ ခု ဘေးမှာ ပြတ်နေတာ ပြင်ခြင်း — အခု နှစ်တန်းခွဲ ပေါ်ပြီး ခလုတ်အားလုံး နှိပ်လို့ ရပါတယ်။' },
      { type: 'improve', text: 'ခလုတ် နှိပ်တိုင်း ကျုံ့သွားတဲ့ animation ဖြုတ်ခြင်း — အခု နှိပ်ရတာ တည်ငြိမ်သွားပါတယ်။' },
      { type: 'improve', text: 'စာရိုက်အကွက် အားလုံး 16px ကို desktop မှာပါ အကျုံးဝင်အောင် ချဲ့ခြင်း — iPad ကို အလျားလိုက် ကိုင်သုံးရင်လည်း zoom မဖြစ်တော့ပါ။ Chat ရိုက်တဲ့ အကွက်ကို ကီးဘုတ်က မဖုံးတော့ပါ။' },
      { type: 'improve', text: 'ပွဲစာရင်းသွင်းတဲ့ form နဲ့ နှစ်စဉ်ကြေး ပေးသွင်းတဲ့ form တို့ကို ဖုန်း အလျားလိုက် ကိုင်ထားရင်လည်း scroll ဆွဲပြီး အောက်ဆုံးအထိ ရောက်အောင် ပြင်ခြင်း။' },
      { type: 'improve', text: 'ကြေညာချက် ခေါင်းစဉ်၊ Dashboard ငွေစုစုပေါင်း၊ Finance ခေါင်းစဉ်နဲ့ ပွဲအချက်အလက် ဘေးမှာ ပြတ်/ညှပ်နေတာတွေ ပြင်ခြင်း။' },
      { type: 'improve', text: 'နှိပ်ရလွယ်အောင် ခလုတ်တွေ ကြီးပေးခြင်း — ဇုန်ခလုတ်များ၊ ကျောင်းစာရင်း ခလုတ်များ၊ ပိတ်တဲ့ (✕) ခလုတ်များ၊ Menu ခလုတ်နဲ့ Admin ခလုတ်။ သတင်း ticker ရဲ့ အညွှန်းစာသား ပြန်ပေါ်လာခြင်း။' },
    ],
  },
  {
    version: 'v24.8',
    date: '၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ',
    isLatest: false,
    title: 'v24.8 — စာလုံးများ ကြီးပေးခြင်း (ဖတ်ရလွယ်အောင်)',
    changes: [
      { type: 'improve', text: 'App တစ်ခုလုံးမှာ စာလုံး အရမ်းသေးနေတာတွေ (8px၊ 9px၊ 10px၊ 11px) ကို ကြီးပေးခြင်း — အသေးဆုံးတွေ 11–12px ဖြစ်ပြီး အများစုက 12–14px ဖြစ်သွားခြင်း။ ပင်မစာမျက်နှာရဲ့ ခေါင်းစဉ်တွေ၊ အဆင့်စာရင်းတွေ၊ \"ကြည့်မည်\"/\"ဝင်မည်\" ခလုတ်တွေကို ပိုကြီးပေးခြင်း။ စာသား သိပ်ထူတဲ့ Admin ဇယားတွေကတော့ အရင်အတိုင်း 12px ပဲ ထားခြင်း (ကြီးလွန်းရင် ဇယား ကွဲမှာစိုးလို့)။' },
    ],
  },
  {
    version: 'v24.7',
    date: '၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ',
    isLatest: false,
    title: 'v24.7 — ငွေစာရင်း တခုတည်းဖြစ်အောင် ညှိခြင်း၊ Audit Logs နှင့် တောင်းဆိုမှုများ အသက်သွင်းခြင်း၊ Admin/ကျောင်းအကောင့် လုံခြုံရေးနှင့် အမှန်အတိုင်း ပြခြင်း',
    changes: [
      { type: 'fix', text: 'ငွေစာရင်း နှစ်နေရာ မကိုက်တာ ပြင်ခြင်း — ငွေသွင်းတဲ့ form က transaction ပဲ ရေးပြီး ကျောင်း ပေးပြီးအမှတ် မပြင်ဘူး၊ fee modal က ကျောင်းအမှတ်ပဲ ပြင်ပြီး transaction မရေးဘူးဆိုတာ နှစ်ခုလုံးကို တစ်ပြိုင်တည်း ရေးတဲ့ လမ်းကြောင်း တစ်ခုတည်း ဖြစ်အောင် ပြောင်းခြင်း။ ကျောင်းတစ်ကျောင်းရဲ့ စုစုပေါင်း ငွေပမာဏကိုလည်း နှစ်ခါ ရေတွက်နေတာ ရပ်ခြင်း (transaction ရှိရင် အဲဒါကိုပဲ ယူပြီး flag card ကို ဖျောက်ထားခြင်း)။' },
      { type: 'fix', text: 'Voucher နံပါတ် ထပ်နေနိုင်တာ ပြင်ခြင်း — ငွေသွင်းခါနီးတိုင်း စာရင်းအသစ်ကို ပြန်ဖတ်ပြီး အကြီးဆုံး နံပါတ်ရဲ့ နောက်တစ်ခု ယူခြင်း။ ငွေသွင်းမှတ်တမ်းဟောင်း ရွှေ့ပြောင်းတာ ထပ်ခါ run ရင် ထပ်ပွားနေတာ ပြင်ခြင်း (ရှိနှပြီးသား မှတ်တမ်းကို ကျော်ခြင်း၊ voucher နံပါတ်ပါ ထည့်ခြင်း)။' },
      { type: 'feat', text: 'Audit Logs tab အသက်သွင်းခြင်း — ကျောင်း ထည့်/ပြင်/ဖျက်၊ ငွေသွင်းမှု၊ Admin ခန့်အပ်/ဖယ်ရှား၊ ကျောင်းအကောင့် ဖွင့်ခြင်း၊ ကြေညာချက် ထည့်/ပြင်/ဖျက်၊ တောင်းဆိုမှု အတည်ပြု/ပယ်ဖျက်ခြင်းတို့ကို မှတ်တမ်းတင်ခြင်း။' },
      { type: 'feat', text: 'တောင်းဆိုမှုများ (Update Requests) tab အသက်သွင်းခြင်း — School Portal မှာ ကျောင်းအမည်၊ အဆင့်၊ ကျောင်းသားဦးရေ Range တို့ကို Admin ထံ တောင်းဆိုနိုင်ပြီး Admin က အတည်ပြု/ပယ်ဖျက်နိုင်ခြင်း။ တောင်းဆိုထားတာတွေရဲ့ အခြေအနေကိုလည်း Portal မှာ ကြည့်နိုင်ခြင်း။ ဖုန်း/လိပ်စာတို့ကိုတော့ အရင်လို တိုက်ရိုက် ပြင်နိုင်ဆဲ။' },
      { type: 'fix', text: 'ပညာသင်နှစ် သတ်မှတ်ချက် နှစ်မျိုးကွဲတာ ပြင်ခြင်း — form တိုင်းက Global Academic Year သတ်မှတ်ချက်ကို အသုံးပြုတော့ခြင်း (လက်ရှိနှစ်ကို ဇွန်လအစ တွက်ချက်ခြင်း)။ ကျောင်းအသစ်ထည့်ရင် နှစ်စဉ်ကြေး ပမာဏ ၂၀၀,၀၀၀ ကျပ် အလိုအလျောက် ထည့်နေတာ၊ ကျောင်းသားဦးရေ ပြောင်းရင် ပမာဏ အလိုအလျောက် ပြောင်းနေတာတို့ကို ရပ်ခြင်း — မထည့်ရင် အလွတ်ပဲ ထားခြင်း။' },
      { type: 'fix', text: 'Dashboard ငွေစာရင်း အမှန်အတိုင်း ပြခြင်း — ကျောင်းသားဦးရေအလိုက် ခန့်မှန်းကြေး / ၂၀၀,၀၀၀ ကျပ် အစားထိုး တွက်နေတာကို ရပ်ပြီး မှတ်တမ်းဝင်ထားတဲ့ ပမာဏပဲ ရေတွက်ခြင်း။ ယာယီရပ်နားထားတဲ့ ကျောင်းတွေကို ငွေစုစုပေါင်းထဲက ဖယ်ခြင်း။ Guest မြင်ရတဲ့ \"အခြားရရှိငွေ\" ဆိုတဲ့ ခေါင်းစဉ်အမှားကို \"ကောက်ခံရရှိငွေ (နှစ်စဉ်ကြေး)\" လို့ ပြင်ခြင်း။ အားကစား/ပွဲ အရေအတွက် ဖတ်မရရင် ၀ လို့ မှားမပြတော့ဘဲ \"—\" ပြခြင်း။' },
      { type: 'fix', text: 'Admin role ပြန်ဖွင့်တိုင်း moderator ဖြစ်သွားနိုင်တာ ပြင်ခြင်း — login/logout/role ပြောင်းတိုင်း session ကို ပြန်ဖတ်ခြင်း။ စကားဝှက် ပြောင်းတဲ့အခါ reset email ပဲ ပို့ပြီး \"ပြောင်းပြီးပါပြီ\" လို့ မှားပြနေတာ ပြင်ခြင်း (အခုတော့ email ပို့တယ်ဆိုတာ အမှန်အတိုင်း ပြခြင်း)။ စကားဝှက် ရိုက်တဲ့ အကွက်တွေကို စာသားအစား အစက်အဖြစ်ပြခြင်း။' },
      { type: 'fix', text: 'ကျောင်းအကောင့် / Admin အကောင့် ဖန်တီးရာမှာ ကျန်ရစ်နေတဲ့ အကောင့် (orphan) မဖြစ်အောင် ပြင်ခြင်း — ကျောင်းမှာ အကောင့် ရှိနှပြီးသားဆို ထပ်မဖွင့်တော့ခြင်း၊ ကျောင်းနဲ့ ချိတ်ဆက်မှု ပျက်ရင် ဖန်တီးထားတဲ့ အကောင့်ကို ပြန်ဖျက်ခြင်း၊ Admin မှတ်တမ်း သိမ်း၍မရရင်လည်း အကောင့်ကို ပြန်ဖျက်ခြင်း။ Admin ဖျက်တဲ့အခါ Firebase Console မှာ Auth အကောင့်ကိုလည်း ဖျက်ရမယ်ဆိုတာ သတိပေးခြင်း။' },
      { type: 'fix', text: 'ကျောင်း ဖျက်/ပြင်တဲ့အခါ Firestore က ငြင်းရင် UI မှာ သိမ်းပြီးသလို မှားပြနေတာ ပြင်ခြင်း — ပျက်ရင် မူလ အခြေအနေကို ပြန်ထားခြင်း (ကျောင်း၊ ကြေညာချက် နှစ်ခုလုံး)။' },
      { type: 'fix', text: 'Excel တင်သွင်းရာမှာ ဖိုင်အတူတူ ထပ်တင်ရင် ကျောင်းထပ်ပွားနေတာ ပြင်ခြင်း (အမည်+မြို့နယ် တူရင် ကျော်ခြင်း)၊ အတန်းတစ်တန်း ပျက်ရင် တစ်ခုလုံး ပျက်သွားတာ ပြင်ခြင်း (ဘယ်အတန်း ပျက်လဲ ပြခြင်း)။ ထပ်နေတဲ့ ကျောင်းရှင်းလင်းတာကိုလည်း အမည်တူရုံမဟုတ်ဘဲ အမည်+မြို့နယ်+ဇုန် နဲ့ စစ်ခြင်း။ အားကစားသမား Excel တင်တာ ၅၀၀ တန်း ကျော်ရင် တစ်ခုလုံး ပျက်သွားတာ ပြင်ခြင်း (အစု ၄၀၀ စီ ခွဲတင်ခြင်း)။' },
      { type: 'fix', text: 'Admin မှာ try/catch မပါဘဲ တိတ်တဆိတ် ပျက်နေတဲ့ ခလုတ်များ (ပွဲ အဖွင့်/အပိတ်၊ ပွဲ ဖျက်ခြင်း၊ အားကစားပွဲ ဖျက်ခြင်း/အခြေအနေ ပြောင်းခြင်း၊ အားကစားသမား ဖျက်ခြင်း၊ တောင်းဆိုမှု ဖျက်ခြင်း) ကို အမှားပြတတ်အောင် ပြင်ခြင်း။' },
      { type: 'fix', text: 'School Login / School Portal ကို menu ထဲ ထည့်ခြင်း — အရင် Help စာမျက်နှာထဲမှာပဲ လင့်ခ် ရှိနေလို့ ကျောင်းတွေက URL သိမှ ဝင်လို့ရနေခြင်း။ Receipt စာမျက်နှာမှာ ရက်စွဲ/ပမာဏ မပါတဲ့ မှတ်တမ်းဟောင်းကြောင့် ပျက်သွားနိုင်တာ ပြင်ခြင်း၊ Receipt က \"နောက်သို့\" ခလုတ်က Admin Finance tab ကို တိုက်ရိုက် ရောက်အောင် ပြင်ခြင်း။' },
      { type: 'fix', text: 'School Portal မှာ အားကစားသမား စာရင်းကို ကျောင်းအမည် စာသားနဲ့ တိုက်နေတာ ပြင်ခြင်း — ကျောင်းရဲ့ ID နဲ့ တိုက်ပြီး အဟောင်းတွေကိုသာ အမည်နဲ့ တိုက်ခြင်း။ ကိုယ်တင်ထားတဲ့ လှုပ်ရှားမှုကို ဖျက်နိုင်အောင် ထည့်ခြင်း။' },
      { type: 'improve', text: 'firestore.rules အသစ် ထုတ်ပေးထားခြင်း — ကျောင်းတစ်ကျောင်းက သူ့ကိုယ်ပိုင် တောင်းဆိုမှုတွေရဲ့ အခြေအနေကို ကြည့်နိုင်အောင် (school_update_requests read)။ Firebase Console > Firestore > Rules မှာ Publish လုပ်ပေးရန် လိုအပ်ပါသည်။' },
    ],
  },
  {
    version: 'v24.6',
    date: '၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ',
    isLatest: false,
    title: 'v24.6 — အစအဆုံး စစ်ဆေးမှုမှ တွေ့ရှိချက်များ ပြင်ဆင်ခြင်း (ကျောင်းစာရင်း၊ ဆုတံဆိပ်ဇယား၊ အားကစား၊ ကြေညာချက်၊ ပြက္ခဒိန်)',
    changes: [
      { type: 'fix', text: 'ကျောင်းစာရင်း (Contacts) အုပ်စုခွဲပြတဲ့ ပုံစံတွင် စာမျက်နှာ ၁ ပဲ အထက်တန်းကျောင်း ၂၀ သာ ပြနေပြီး "နောက်သို့" နှိပ်လည်း မပြောင်းလဲသော အမှားကို ပြင်ဆင်ခြင်း — အခုတော့ အဆင့်အားလုံးကို အုပ်စုလိုက် အကုန်ပြပြီး စာမျက်နှာ ခွဲခြားခြင်းကို စာရင်းပုံစံ (List view) တွင်သာ သုံးခြင်း။' },
      { type: 'fix', text: 'ဆုတံဆိပ်ဇယား (Medal Tally) က အနိုင်ရသူ မရွေးထားတဲ့ ပွဲရလဒ်ကို ရမှတ်ကနေ ခန့်မှန်းပြီး ဆုပေးနေခြင်း၊ ဆုတံဆိပ် မရွေးထားတဲ့ ရလဒ်ကို ၀ ဆုတန်းအဖြစ် ပြနေခြင်းတို့ကို ပြင်ဆင်ခြင်း — အနိုင်ရသူနှင့် ဆုတံဆိပ် တိတိကျကျ ရှိမှသာ ရေတွက်ပြီး ရလဒ်ထည့်ရာတွင်လည်း အနိုင်ရသူနှင့် ဆုတံဆိပ် မရွေးရင် မသိမ်းတော့ခြင်း။' },
      { type: 'fix', text: 'အားကစားသမား စာရင်းတွင် sports အချက်အလက် မပါတဲ့ မှတ်တမ်းတစ်ခုကြောင့် စာရင်းတစ်ခုလုံး ပျက်နေခြင်းကို ပြင်ဆင်ခြင်း (အားကစားစာမျက်နှာနှင့် Admin အားကစားသမား စီမံခန့်ခွဲမှု နှစ်ခုလုံး)။' },
      { type: 'fix', text: 'အားကစား၊ ဆုတံဆိပ်ဇယားနှင့် ပြက္ခဒိန်တို့ ဖတ်မရတဲ့အခါ အမြဲတမ်း လည်နေတဲ့ spinner ပဲ ပြနေပြီး ဘာမှ မပြောသော အမှားကို ပြင်ဆင်ခြင်း — အခုတော့ "ဖတ်မရပါ၊ အင်တာနက် စစ်ပြီး ပြန်ဖွင့်ပါ" လို့ ပြခြင်း။ ပြက္ခဒိန်တွင် အားကစား အမျိုးအစား စစ်ထုတ်ရန် ရွေးချယ်စရာ ထည့်သွင်းခြင်း။' },
      { type: 'fix', text: 'ဇုန် မသတ်မှတ်ထားတဲ့ ကြေညာချက်နှင့် ပွဲများ ဇုန်အလိုက် စစ်ထုတ်ရင် ပျောက်နေခြင်း (ဇုန်အားလုံးနှင့် သက်ဆိုင်တဲ့ အကြောင်းအရာဖြစ်ရမဲ့ ဟာကို "အခြား" ဇုန်အောက်မှာပဲ ပြနေခြင်း) ကို ပြင်ဆင်ခြင်း။' },
      { type: 'fix', text: 'ကျောင်းအသေးစိတ် စာမျက်နှာတွင် အချက်အလက် မရှိရင် ကျောင်းသားဦးရေ "၁ - ၁၀၀ ဦး"၊ နှစ်စဉ်ကြေး "၅၀,၀၀၀ ကျပ်"၊ ပညာသင်နှစ် "၂၀၂၄-၂၀၂၅" လို့ အမှန်အတိုင်း မဟုတ်တာကို ပြနေခြင်းကို ပြင်ဆင်ခြင်း — အခုတော့ "မဖော်ပြထားပါ" လို့ ပြခြင်း။' },
      { type: 'fix', text: 'အသင်းအဖွဲ့ ရှာဖွေရာတွင် အမည် မပါတဲ့ မှတ်တမ်းကြောင့် app တစ်ခုလုံး မျက်နှာပြင် အဖြူရောင် ဖြစ်သွားနိုင်ခြင်းကို ပြင်ဆင်ခြင်း။' },
      { type: 'fix', text: 'ဓာတ်ပုံနှင့် စာရွက်စာတမ်း စာမျက်နှာများတွင် ရက်စွဲ မပါတဲ့ မှတ်တမ်းများ လုံးဝ မပေါ်ခြင်း (orderBy ကြောင့်) ကို ပြင်ဆင်ခြင်း — အခုတော့ အကုန်ဖတ်ပြီး ရက်စွဲအလိုက် ကိုယ်တိုင် စီခြင်း၊ ရက်စွဲ မပါတာကို နောက်ဆုံးထားခြင်း။ ကြေညာချက် sync တွင်လည်း အလားတူ ပြင်ဆင်ခြင်း။ ဓာတ်ပုံ လင့်ခ် ပျက်နေရင် ကွဲအက်တဲ့ ပုံအစား ဖျောက်ထားခြင်း၊ ဖိုင် လင့်ခ် မရှိတဲ့ စာရွက်စာတမ်းကို နှိပ်ရင် အလွတ် tab မဖွင့်တော့ခြင်း။' },
      { type: 'fix', text: 'ကြေညာချက် စာမျက်နှာ ၈ မျက်နှာကျော်ရင် စာမျက်နှာ နံပါတ်ခလုတ် မပေါ်ခြင်း မဟုတ်ဘဲ စာရင်း လျော့သွားတဲ့အခါ စာမျက်နှာ မြင့်နေပြီး "ကြေညာချက် မရှိပါ" လို့ မှားပြနေခြင်းကို ပြင်ဆင်ခြင်း — စာမျက်နှာကို အလိုအလျောက် ပြန်ညှိပေးခြင်း။' },
      { type: 'fix', text: 'ပွဲ/အခမ်းအနား စာမျက်နှာတွင် ပြီးသွားတဲ့ ပွဲဟောင်းများ အမြဲပြနေပြီး စာရင်းသွင်းလို့ ရနေခြင်းကို ပြင်ဆင်ခြင်း — အခုတော့ လာမည့်ပွဲများသာ ပြပြီး ပြီးသွားတဲ့ ပွဲကို စာရင်းသွင်း၍ မရတော့ခြင်း (ရက်စွဲ မပါတဲ့ မှတ်တမ်းဟောင်းများကိုတော့ ဆက်ပြထားခြင်း)။' },
      { type: 'fix', text: 'Chat တွင် စာလုံး ၂၀၀၀ ကျော်ရင် ဘာမှ မပြောဘဲ ပို့၍ မရခြင်း၊ ပို့မရတဲ့အခါ တိတ်တဆိတ် ပျက်နေခြင်းတို့ကို ပြင်ဆင်ခြင်း — စာလုံး အကန့်အသတ် ပြထားပြီး ပို့မရရင် အကြောင်းပြချက်နဲ့ ပြခြင်း။ Guest ဝင်ကြည့်တဲ့အခါ မက်ဆေ့ခ်ျ ဖတ်မရတာကို "မက်ဆေ့ခ်ျ မရှိသေးပါ" လို့ မှားပြနေခြင်းကိုလည်း ပြင်ဆင်ခြင်း။' },
      { type: 'fix', text: 'Admin ကြေညာချက် တင်တဲ့အခါ ရက်စွဲ default က UTC ရက်စွဲ ဖြစ်နေလို့ မနက် ၀၀:၀၀–၀၆:၂၉ ကြား တင်ရင် မနေ့က ရက်စွဲ ဖြစ်နေခြင်းကို ပြင်ဆင်ခြင်း — မြန်မာ ဒေသစံတော်ချိန် ရက်စွဲကို သုံးခြင်း။' },
      { type: 'fix', text: 'Sidebar တွင် လက်ရှိ စာမျက်နှာ၏ icon က အဖြူရောင် ဖြစ်နေလို့ မမြင်ရခြင်း၊ နောက်သို့ ခလုတ်စာသား မပေါ်ခြင်းတို့ကို ပြင်ဆင်ခြင်း။ Version History တွင် Latest badge ကို စာရင်းစဉ်အလိုက် မဟုတ်ဘဲ isLatest အမှတ်အသားအလိုက် ပြခြင်း။ Global Search အောက်ခြေတွင် မရှိတဲ့ ကီးဘုတ် လမ်းညွှန် (↑↓/Enter) ကို ဖြုတ်ခြင်း။' },
    ],
  },
  {
    version: 'v24.5',
    date: '၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ',
    isLatest: false,
    title: 'v24.5 — Cloudflare Build တွင် Bun Version ပျက်နေခြင်းကို ပြင်ဆင်ခြင်း',
    changes: [
      { type: 'fix', text: 'Cloudflare build တွင် Bun version စာရင်း တောင်းရာမှ 403 error ဖြစ်ပြီး build ပျက်နေခြင်းကို ပြင်ဆင်ခြင်း — package.json တွင် Bun version 1.4.4 ကို တိတိကျကျ သတ်မှတ်လိုက်သဖြင့် Cloudflare က version စာရင်း ပြန်တောင်းစရာ မလိုတော့ခြင်း။' },
      { type: 'improve', text: 'npm ဖြင့်ပဲ install လုပ်ဆဲဖြစ်သည် (package-lock.json အတိုင်း) — Bun version သတ်မှတ်ခြင်းက install လုပ်တဲ့ tool ကို မပြောင်းလဲပါ။' },
    ],
  },
  {
    version: 'v24.4',
    date: '၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ',
    isLatest: false,
    title: 'v24.4 — Main Chunk ခွဲခြားခြင်း၊ Tests ထည့်သွင်းခြင်းနှင့် ဖိုင်ရှင်းလင်းခြင်း',
    changes: [
      { type: 'improve', text: 'Main chunk (~998 kB) ကို ခွဲခြားခြင်း — React, Firestore နှင့် Firebase ကျန်အစိတ်အပိုင်းများကို သီးသန့် cached chunk များအဖြစ် ခွဲလိုက်သဖြင့် entry chunk က ~192 kB ပဲ ကျန်ပြီး app ပွင့်တာ ပိုမြန်သွားခြင်း။' },
      { type: 'feat', text: 'Tests ထည့်သွင်းခြင်း (Vitest) — role စည်းမျဉ်းများ (ဘယ် role က ဘယ် tab ဖွင့်လို့ရလဲ) နှင့် Version History မှန်ကန်မှုကို အလိုအလျောက် စစ်ဆေးခြင်း။ `npm test` ဖြင့် အချိန်မရွေး run နိုင်ခြင်း။' },
      { type: 'improve', text: 'ဖိုင်ရှင်းလင်းခြင်း — အဟောင်း fix script များနှင့် *.bak backup ဖိုင်များကို ဖျက်ပစ်ခြင်း။' },
    ],
  },
  {
    version: 'v24.3',
    date: '၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ',
    isLatest: false,
    title: 'v24.3 — အသုံးပြုသူ အမျိုးအစား ၄ မျိုးတည်း (Admin / Moderator / User / Guest)',
    changes: [
      { type: 'improve', text: 'Super Admin ကို ဖျက်သိမ်းခြင်း — အသုံးပြုသူ အမျိုးအစားကို Admin, Moderator, User (ကျောင်းအကောင့်), Guest (အကောင့်မရှိသူ) ၄ မျိုးတည်းသာ ထားခြင်း။ အဟောင်း super_admin အကောင့်များက Admin ဖြစ်သွားပြီး၊ editor / sports_moderator / news_editor များက Moderator ဖြစ်သွားခြင်း။' },
      { type: 'fix', text: 'Firestore Rules တွင် role အလိုက် တင်းကျပ်ခြင်း — Moderator က Admin အကောင့် ခန့်ခြင်း၊ Backup၊ Audit logs တို့ကို လုပ်လို့ မရတော့ခြင်း (အရင်က app ထဲမှာပဲ ခွဲထားပြီး Rules က ခွဲမထားပါ)။ Admin အကောင့် ခန့်ခြင်းနှင့် Backup ကို Admin ပဲ လုပ်နိုင်ခြင်း။' },
      { type: 'improve', text: 'အသုံးပြုနည်းစာမျက်နှာတွင် ၄ မျိုးတည်း role များကို ရှင်းပြထားခြင်း — ဘယ်သူက ဘာလုပ်နိုင်လဲ။' },
    ],
  },
  {
    version: 'v24.2',
    date: '၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ',
    isLatest: false,
    title: 'v24.2 — Admin စာမျက်နှာ ခွဲခြားခြင်းနှင့် အသုံးပြုနည်းစာမျက်နှာ',
    changes: [
      { type: 'improve', text: 'Admin စာမျက်နှာ (၁၂၀၄ ကြောင်း) ကို Dashboard, ကြေညာချက်, အသင်း, Levels, Tickers, Accounts, Audit logs, Backup ဆိုတဲ့ သီးသန့် file တွေအဖြစ် ခွဲခြားခြင်း — Admin.tsx က ၄၄၃ ကြောင်းပဲ ကျန်ပြီး ပြင်ရတာ ပိုလွယ်သွားခြင်း။ မျက်နှာပြင်နှင့် အလုပ်လုပ်ပုံ ဘာမှ မပြောင်းလဲပါ။' },
      { type: 'feat', text: 'အသုံးပြုနည်း (/help) စာမျက်နှာအသစ် — app က ဘာလဲ၊ login မလိုဘဲ ဘာတွေ ကြည့်လို့ရလဲ၊ ကျောင်းက School Portal မှာ ဘာပြင်လို့ရလဲ၊ Admin က ဘာလုပ်လဲ၊ မေးလေ့ရှိတာတွေ မြန်မာလို ရှင်းပြထားခြင်း။ Menu ထဲမှာ link ပါဝင်သည်။' },
    ],
  },
  {
    version: 'v24.1',
    date: '၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ',
    isLatest: false,
    title: 'v24.1 — လူတိုင်းမြင်ရမည့် Data နှင့် School Portal ပြင်ဆင်မှုများ',
    changes: [
      { type: 'fix', text: 'Contacts၊ ကျောင်းစာရင်း၊ ကြေညာချက်များနှင့် မြင်သင့်သော Data များကို login မဝင်ဘဲ လူတိုင်း မြင်နိုင်အောင် ပြန်လည်ဖွင့်ပေးခြင်း — ပြင်ဆင်လိုသူများသာ Account ဖြင့် login ဝင်ရန် လိုအပ်ခြင်း။' },
      { type: 'feat', text: 'ကျောင်းကိုယ်တိုင် မိမိကျောင်း၏ ဆက်သွယ်ရန် အချက်အလက် (ဖုန်း၊ လိပ်စာ၊ မြို့နယ်၊ ဇုန်၊ ကျောင်းသားဦးရေ) ကို School Portal မှ ပြင်ဆင်သိမ်းဆည်းနိုင်စေခြင်း — ကျေးငွေ၊ အခြေအနေစသည့် အခြား field များကို ပြင်၍မရစေရန် Rules ဖြင့် ကန့်သတ်ထားခြင်း။' },
      { type: 'feat', text: 'ကျောင်းကိုယ်တိုင် မိမိတို့၏ လှုပ်ရှားမှု/အခမ်းအနား (Events) များကို တင်နိုင်စေခြင်း — မိမိကျောင်း၏ ပွဲများကိုသာ စီမံခန့်ခွဲနိုင်စေရန် Rules ဖြင့် ကန့်သတ်ထားခြင်း။' },
      { type: 'improve', text: 'ဖျက်ခြင်း/အတည်ပြုခြင်းများတွင် browser ၏ native confirm() အစား သပ်ရပ်သော Modal Dialog ကို အသုံးပြုစေခြင်း။' },
      { type: 'improve', text: 'အသင်း၏ အတွင်းပိုင်းအသုံးပြုမှုအတွက်သာ ဖြစ်သဖြင့် Search Engine များ ရှာမတွေ့စေရန် noindex, nofollow ထည့်သွင်းခြင်း။' },
      { type: 'fix', text: 'Dashboard ငွေစာရင်း ကိန်းဂဏန်းများ Guest အနေဖြင့် ကြည့်သည့်အခါ တိတ်တိတ်လေး 0 ပြနေခြင်းကို ပြင်ဆင်ခြင်း — data ဆွဲ၍မရပါက အမှားအခြေအနေကို ရှင်းလင်းစွာ ပြသစေခြင်း။' }
    ],
  },
  {
    version: 'v24.0',
    date: '၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ',
    isLatest: false,
    title: 'v24.0 — အရေးကြီး ပြင်ဆင်မှုများ (Rules, Receipt, Permissions, Documents, Gallery, PWA)',
    changes: [
      { type: 'fix', text: 'Firestore Rules တွင် ပျောက်နေသော collection ၇ ခု (sports_events, athletes, transactions, events, event_registrations, documents, school_update_requests) အတွက် ခွင့်ပြုချက်များ ထည့်သွင်းခြင်း — အားကစား၊ ပွဲ၊ ငွေစာရင်း၊ စာရွက်စာတမ်း စနစ်များ ပြန်လည် အလုပ်လုပ်နိုင်စေခြင်း။' },
      { type: 'fix', text: 'ဖုန်းနံပါတ်ပါသော contacts data ကို login ဝင်ထားသူများသာ ဖတ်ရှုနိုင်စေရန် တင်းကျပ်ခြင်း။' },
      { type: 'fix', text: 'Receipt (ဖြတ်ပိုင်း) စာမျက်နှာ ဖွင့်တာနှင့် crash ဖြစ်နေခြင်းကို ပြင်ဆင်ခြင်း — data မရသေးချိန် spinner၊ မတွေ့ပါက "ဖြတ်ပိုင်း မတွေ့ပါ" ပြသခြင်း။' },
      { type: 'fix', text: 'Admin/Moderator ခွင့်ပြုချက်များ (permissions) ကို AdminSession တွင် တကယ်ထည့်သွင်းခြင်း — v23 တွင် UI တွင်သာ ရှိပြီး အလုပ်မလုပ်ခဲ့သော granular permissions ပြန်လည် အလုပ်လုပ်စေခြင်း။' },
      { type: 'feat', text: 'Documents စာမျက်နှာကို အစစ်အမှန် Firestore data နှင့် ချိတ်ဆက်ခြင်း — အတု (mock) စာရင်း ၃ ခု ဖြုတ်ပြီး Admin တင်ထားသော စာရွက်စာတမ်းများ အမှန်ပြသခြင်း၊ Download ခလုတ် အလုပ်လုပ်စေခြင်း။' },
      { type: 'feat', text: 'Gallery စာမျက်နှာကို အစစ်အမှန် ပြခန်းအဖြစ် ဖော်ဆောင်ခြင်း — ဓာတ်ပုံများ ကြည့်ရှုနိုင်ပြီး Menu တွင် ထည့်သွင်းခြင်း။' },
      { type: 'fix', text: 'PWA / Service Worker ကို တစ်မျိုးတည်းသော စနစ်ဖြင့် ပြန်လည်ရေးသားခြင်း — cache အမှန်သိမ်းခြင်း၊ update စစ်ဆေးခြင်း အလုပ်လုပ်စေခြင်း။' },
      { type: 'improve', text: 'Firebase config ကို VITE_FIREBASE_* env vars မှ ဖတ်ယူစေခြင်း (မရှိပါက မူလတန်ဖိုးများ သုံးခြင်း)။' },
      { type: 'improve', text: 'Version History တွင် "Latest" badge ကို ပထမဆုံး entry (index 0) ကို အခြေခံ၍ ပြသစေခြင်း — ဗားရှင်းများစွာ Latest ဖြစ်နေသော အမှားကို ဖြေရှင်းခြင်း။' }
    ],
  },
  {
    version: 'v23.0',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Ultimate Admin Layout & Account Center',
    changes: [
      { type: 'fix', text: 'Admin.tsx ၏ ကုဒ်များ ပျက်စီးနေခြင်းနှင့် Build Error တက်နေခြင်းကို အပြည့်အဝ ပြင်ဆင်ခြင်း။' },
      { type: 'feat', text: 'Admin Area ကို ဘေးဘက် Sidebar (Menu) စနစ်သို့ ပြောင်းလဲပြီး ပိုမိုသပ်ရပ်စွာ အသုံးပြုနိုင်စေရန် ပြင်ဆင်ခြင်း။' },
      { type: 'feat', text: 'Admin/Moderator နှင့် ကျောင်း(User) အကောင့်များကို တစ်နေရာတည်းတွင် စီမံခန့်ခွဲနိုင်သည့် Account Control Center အသစ် ထည့်သွင်းခြင်း။' },
      { type: 'feat', text: 'Moderator များအတွက် ခွင့်ပြုချက်များကို Checkbox ဖြင့် သီးသန့်သတ်မှတ်ပေးနိုင်ခြင်း။' }
    ],
  },
  {
    version: 'v22.8',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Ultimate Account Control Center & SW Fixes',
    changes: [
      { type: 'fix', text: 'Service Worker တွင် chrome-extension နှင့် Redirect ဖြစ်နေသော Response များကြောင့် Error တက်နေခြင်းကို ပြင်ဆင်ခြင်း။' },
      { type: 'feat', text: 'Admin/Moderator နှင့် ကျောင်း(User) အကောင့်များကို တစ်နေရာတည်းတွင် စီမံခန့်ခွဲနိုင်သည့် Account Control Center အသစ် ထည့်သွင်းခြင်း။' },
      { type: 'feat', text: 'Moderator များအတွက် ကျောင်းဖျက်ခွင့်၊ ငွေစာရင်းထည့်ခွင့် စသည့် ခွင့်ပြုချက်များကို Checkbox ဖြင့် သီးသန့်သတ်မှတ်ပေးနိုင်ခြင်း။' },
      { type: 'improve', text: 'ကျောင်းအကောင့်ဖွင့်ရာတွင် prompt() အစား သပ်ရပ်သော Popup (Modal) ဖြင့် ဖန်တီးနိုင်စေရန် ပြင်ဆင်ခြင်း။' }
    ],
  },
  {
    version: 'v22.7',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Account Control Center & Granular Permissions',
    changes: [
      { type: 'feat', text: 'Admin/Moderator နှင့် ကျောင်း(User) အကောင့်များကို တစ်နေရာတည်းတွင် စီမံခန့်ခွဲနိုင်သည့် Account Control Center အသစ် ထည့်သွင်းခြင်း။' },
      { type: 'feat', text: 'Moderator များအတွက် ကျောင်းဖျက်ခွင့်၊ ငွေစာရင်းထည့်ခွင့် စသည့် ခွင့်ပြုချက်များကို Checkbox ဖြင့် သီးသန့်သတ်မှတ်ပေးနိုင်ခြင်း။' },
      { type: 'improve', text: 'ကျောင်းအကောင့်ဖွင့်ရာတွင် prompt() အစား သပ်ရပ်သော Popup (Modal) ဖြင့် ဖန်တီးနိုင်စေရန် ပြင်ဆင်ခြင်း။' }
    ],
  },
  {
    version: 'v22.5',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Immutable Finance Records & Running Voucher No',
    changes: [
      { type: 'feat', text: 'Voucher / Receipt နံပါတ်များကို နေ့စဉ် Reset ဖြစ်သည့် Running Number (SSSPSFV-YYYYMMDD-0001) ဖြင့် စနစ်တကျ ထုတ်ပေးခြင်း။' },
      { type: 'improve', text: 'ငွေသွင်းမှတ်တမ်းများ (Date နှင့် Vr ID) ကို Database တွင် တိုက်ရိုက်သိမ်းဆည်းထားသဖြင့် နောက်ပိုင်း မည်သူမှ ပြန်လည်ပြင်ဆင်၍ မရတော့ခြင်း (Immutable)။' },
      { type: 'improve', text: 'နှစ်စဉ်ကြေး သွင်းသည့်အခါ ရက်စွဲနှင့် ပမာဏကို ထည့်သွင်းနိုင်သည့် Popup စနစ် ထည့်သွင်းခြင်း။' }
    ],
  },
  {
    version: 'v22.1',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Restore School Account Creation',
    changes: [
      { type: 'fix', text: 'ကျောင်းစီမံခန့်ခွဲမှု (School Manager) တွင် ကျောင်းအကောင့် (School Portal Account) ဖန်တီးပေးနိုင်သည့် ခလုတ် ပျောက်ဆုံးနေခြင်းကို ပြန်လည်ဖြည့်စွက်ခြင်း။' }
    ],
  },
  {
    version: 'v22.0',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Global Academic Year & Voucher Formatting',
    changes: [
      { type: 'feat', text: 'ငွေစာရင်းတွင် ပညာသင်နှစ်ကို ဗဟိုမှ (Global) သတ်မှတ်နိုင်ပြီး Form များတွင် Default အဖြစ် အသုံးပြုနိုင်ခြင်း။' },
      { type: 'feat', text: 'သွင်းပြီးသား ကျောင်းများအားလုံးကို ပညာသင်နှစ်အသစ်သို့ တစ်ချက်တည်း Batch ပြောင်းလဲနိုင်သည့် စနစ် ထည့်သွင်းခြင်း။' },
      { type: 'improve', text: 'Voucher/Receipt နံပါတ်များကို SSSPSFV-YYYYMMDD ဖော်မတ်ဖြင့် စနစ်တကျ ထုတ်ပေးခြင်း။' },
      { type: 'improve', text: 'Receipt တွင် မှတ်စု (Note) နှင့် ပညာသင်နှစ်ကို ရှင်းလင်းစွာ ပြသခြင်း။' }
    ],
  },
  {
    version: 'v21.9',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Receipt Details Update',
    changes: [
      { type: 'improve', text: 'ကျောင်းအချက်အလက် ပြင်ဆင်သည့်နေရာတွင် ပညာသင်နှစ် (Academic Year) ထည့်သွင်းနိုင်စေရန် ပြင်ဆင်ခြင်း။' },
      { type: 'feat', text: 'နှစ်စဉ်ကြေး ဖြတ်ပိုင်းတွင် ကျောင်းသားဦးရေ (Range) ကို ထည့်သွင်းပြသခြင်း။' },
      { type: 'improve', text: '"ငွေကိုင်ဌာန" နေရာတွင် "ဘဏ္ဍာရေးမှူး" ဟု ပြောင်းလဲပြသခြင်း။' }
    ],
  },
  {
    version: 'v21.8',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Ultimate Finance Sync & Receipt Fixes',
    changes: [
      { type: 'fix', text: 'နှစ်စဉ်ကြေး သွင်းထားသော ကျောင်းများ၏ အချက်အလက်များ ငွေစာရင်းတွင် ချက်ချင်း Sync ဖြစ်ပြီး ဖြတ်ပိုင်း (Printer) ခလုတ် ပေါ်လာစေရန် အပြည့်အဝ ပြင်ဆင်ခြင်း။' },
      { type: 'feat', text: 'Receipt (ဖြတ်ပိုင်း) များကို PDF နှင့် JPEG အဖြစ် တိုက်ရိုက် ဒေါင်းလုဒ်ဆွဲနိုင်သည့် စနစ်ကို အသစ်တည်ဆောက်ခြင်း။' },
      { type: 'improve', text: 'ငွေသွင်းမှတ်တမ်း တင်သည့်အခါ ရက်စွဲ (Payment Date) ကို မဖြစ်မနေ ထည့်သွင်းရန် ပြင်ဆင်ခြင်း။' }
    ],
  },
  {
    version: 'v21.7',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Finance Manager Receipts Fix & Mandatory Dates',
    changes: [
      { type: 'fix', text: 'နှစ်စဉ်ကြေး (Annual Fee) သွင်းထားသော ကျောင်းများအတွက် ငွေစာရင်းတွင် Printer ပုံပေါ်လာစေရန် ပြင်ဆင်ခြင်း။' },
      { type: 'improve', text: 'ငွေသွင်းမှတ်တမ်း တင်သည့်အခါ မည်သည့်ကြေးမဆို ရက်စွဲ (Payment Date) မဖြစ်မနေ ထည့်သွင်းရန် ပြင်ဆင်ခြင်း။' },
      { type: 'feat', text: 'Receipt (ဖြတ်ပိုင်း) များကို PDF နှင့် JPEG အဖြစ် ဒေါင်းလုဒ်ဆွဲနိုင်သည့် ခလုတ်များ ထည့်သွင်းခြင်း။' }
    ],
  },
  {
    version: 'v21.6',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Finance Manager Receipts & Date Fixes',
    changes: [
      { type: 'feat', text: 'ငွေစာရင်း Manager တွင် နှစ်စဉ်ကြေး (Annual Fee) ကို မှတ်တမ်းအနေဖြင့် ပြသပြီး ဖြတ်ပိုင်း တိုက်ရိုက်ထုတ်ယူနိုင်စေရန် ပြင်ဆင်ခြင်း။' },
      { type: 'improve', text: 'အခြားကြေး သွင်းသည့်အခါ လက်ခံရရှိ ရက်စွဲ (Paid Date) ကို ကိုယ်တိုင်ရွေးချယ်နိုင်စေရန် ထည့်သွင်းခြင်း။' },
      { type: 'improve', text: 'Receipt (ဖြတ်ပိုင်း) များကို PDF နှင့် JPEG အဖြစ် တိုက်ရိုက် ဒေါင်းလုဒ်ဆွဲနိုင်သည့် စနစ် ထည့်သွင်းခြင်း။' }
    ],
  },
  {
    version: 'v21.5',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Annual Fee Receipts & Date Tracking',
    changes: [
      { type: 'feat', text: 'နှစ်စဉ်ကြေး သွင်းပြီးပါက ကျောင်းတစ်ခုချင်းစီအတွက် ဖြတ်ပိုင်း (Receipt) ကို PDF သို့မဟုတ် JPEG အဖြစ် ထုတ်ယူနိုင်သည့် စနစ် ထည့်သွင်းခြင်း။' },
      { type: 'improve', text: 'နှစ်စဉ်ကြေး သွင်းသည့်အခါ ရက်စွဲ (Payment Date) ကို ထည့်သွင်းနိုင်စေရန် ပြင်ဆင်ခြင်း။' }
    ],
  },
  {
    version: 'v21.4',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Finance Export Feature',
    changes: [
      { type: 'feat', text: 'ငွေစာရင်း မှတ်တမ်းအားလုံးကို တစ်ခါတည်း Excel ဖိုင်အဖြစ် ထုတ်ယူနိုင်သည့် Export All စနစ် ထည့်သွင်းခြင်း။' }
    ],
  },
  {
    version: 'v21.3',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Finance Update: Annual Fee & Spelling Fix',
    changes: [
      { type: 'feat', text: 'ငွေစာရင်း ထည့်သွင်းရာတွင် နှစ်စဉ်ကြေး (Annual Fee) ကို Certificate/Voucher ထုတ်ပေးနိုင်ရန် ထည့်သွင်းပေးခြင်း။' },
      { type: 'fix', text: '"အခြေး/အခြားကြေး" ဟု စာလုံးပေါင်းမှားနေခြင်းကို "အခြားကြေး (Other Fee)" ဟု ပြင်ဆင်ခြင်း။' }
    ],
  },
  {
    version: 'v21.2',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'UI Cleanup: Zone Badges in School Manager',
    changes: [
      { type: 'improve', text: 'ကျောင်းစီမံခန့်ခွဲမှု (School Manager) တွင် မြို့နယ်မသတ်မှတ်ထားသော ကျောင်းများအတွက် "မြို့နယ်မသတ်မှတ်" ဆိုသော စာသားများကို ဖယ်ရှားခြင်း။' },
      { type: 'improve', text: 'မြို့နယ်/ဇုန် အချက်အလက်များကို ပိုမိုရှင်းလင်းသော Badge ပုံစံဖြင့် ပြသစေရန် ပြင်ဆင်ခြင်း။' }
    ],
  },
  {
    version: 'v21.1',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Global Button UX & Feedback Enhancement',
    changes: [
      { type: 'improve', text: 'ခလုတ်များကို နှိပ်လိုက်ပါက ချက်ချင်း တုံ့ပြန်မှုရှိစေရန် (Active state နှင့် Transition) စနစ်တကျ ထည့်သွင်းခြင်း။' },
      { type: 'improve', text: 'Loading ဖြစ်နေစဉ်အတွင်း ခလုတ်များ အလုပ်မလုပ်တော့ခြင်းနှင့် Spinner ပြသခြင်းတို့ကို ပိုမိုရှင်းလင်းစွာ မြင်တွေ့နိုင်စေရန် ပြင်ဆင်ခြင်း။' },
      { type: 'fix', text: 'ခလုတ်များ နှိပ်လိုက်ပါက အသံတိတ်နေခြင်း (No feedback) ပြဿနာကို ဖြေရှင်းခြင်း။' }
    ],
  },
  {
    version: 'v21.0',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Performance Optimization & Lazy Loading',
    changes: [
      { type: 'improve', text: 'App ၏ performance ကို မြှင့်တင်ရန် Lazy Loading (Code Splitting) စနစ် ထည့်သွင်းခြင်း' },
      { type: 'fix', text: 'စာမျက်နှာများ ကူးပြောင်းရာတွင် ထစ်နေခြင်း (Lagging) ပြဿနာကို ဖြေရှင်းခြင်း' },
      { type: 'fix', text: 'Service Worker Cache Version ကို v2 သို့ မြှင့်တင်ပြီး Cache အဟောင်းများကို ရှင်းလင်းခြင်း' }
    ],
  },
  {
    version: 'v20.0',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Major PWA Overhaul (Custom Service Worker)',
    changes: [
      { type: 'fix', text: 'iOS နှင့် Windows တွင် ချိတ်ဆက်မှု ပြတ်တောက်ခြင်းကို ဖြေရှင်းရန် Workbox ကို ဖယ်ရှားပြီး Custom Service Worker သို့ ပြောင်းလဲခြင်း' },
      { type: 'improve', text: 'ကွန်ရက်နှေးသွားပါက ၁.၅ စက္ကန့်အတွင်း Cache မှ အလိုအလျောက် ပြန်လည်ဖွင့်ပေးသည့် fetchWithTimeout စနစ် ထည့်သွင်းခြင်း' }
    ],
  },
  {
    version: 'v19.4',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'iOS Cache Bypass & Normal PWA Restore',
    changes: [
      { type: 'fix', text: 'iOS Safari တွင် sw.js ကို Cache မလုပ်စေရန် _headers ဖိုင်အား ဘေးကင်းစွာ ပြန်လည်ထည့်သွင်းခြင်း' },
      { type: 'improve', text: 'PWA စနစ်အား Force Update (skipWaiting + clientsClaim) ဖြင့် ပုံမှန်အတိုင်း ပြန်လည်ထူထောင်ခြင်း' }
    ],
  },
  {
    version: 'v19.3',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Zombie Service Worker Killer (Force Reset)',
    changes: [
      { type: 'fix', text: 'iOS နှင့် Windows တွင် ပိတ်မိနေသော Service Worker များကို ကိုယ်တိုင် ဖျက်ဆီးပစ်သည့် Self-Destructing SW စနစ် ထည့်သွင်းခြင်း' }
    ],
  },
  {
    version: 'v19.0',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Emergency PWA Core Fix & iOS/Windows Compatibility',
    changes: [
      { type: 'fix', text: 'iOS နှင့် Windows တွင် Error တက်စေသော _headers ဖိုင်အား လုံးဝ ဖယ်ရှားခြင်း' },
      { type: 'fix', text: 'main.tsx ရှိ Force Reload (Self-healing) ကုဒ်များအား ဖယ်ရှားပြီး မူလ Vite PWA AutoUpdate စနစ်အတိုင်း ပြန်လည်ထားရှိခြင်း' },
      { type: 'improve', text: 'Version များကို စနစ်တကျ ပြန်လည်သတ်မှတ်ပြီး တည်ငြိမ်မှုရှိစေရန် ပြင်ဆင်ခြင်း' }
    ],
  },
  {
    version: 'v17.0',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Auto Cache Clearing & Self-Healing System',
    changes: [
      { type: 'fix', text: 'iOS နှင့် Windows များတွင် အဟောင်း PWA Cache များ စွဲကျန်နေခြင်းကို အလိုအလျောက် ရှင်းလင်းပြီး အသစ်သို့ တိုက်ရိုက်ပြောင်းလဲပေးသည့် Self-Healing စနစ် ထည့်သွင်းခြင်း' },
      { type: 'improve', text: 'အသုံးပြုသူများအနေဖြင့် လက်ဖြင့် Cache ရှင်းလင်းရန် မလိုအပ်တော့ဘဲ App ဖွင့်တိုင်း အသစ်ဆုံး Version ကို အလိုအလျောက် ရရှိစေခြင်း' },
    ],
  },
  {
    version: 'v16.3',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'PWA Auto-Update တည်ငြိမ်စေရန် နှင့် Cloudflare Block ပြဿနာ ဖြေရှင်းခြင်း',
    changes: [
      { type: 'fix', text: 'Cloudflare Rate Limit ဖြစ်စေသော ပိုလျှံနေသည့် visibilitychange ကုဒ်များအား ဖယ်ရှားခြင်း' },
      { type: 'improve', text: 'Vite PWA ၏ မူလ Auto-Update စနစ်အတိုင်း ပြန်လည်ထားရှိခြင်း' },
    ],
  },
  {
    version: 'v15.6',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'ဖုန်း (Mobile) များတွင် PWA Auto-Update အပြည့်အစုံ အလုပ်လုပ်နိုင်စေရန် ပြင်ဆင်ခြင်း',
    changes: [
      { type: 'fix', text: 'App ဖွင့်တိုင်း နှင့် ဖုန်း Screen ပြန်ဖွင့်တိုင်း Cloud နှင့် Local Version ကို အလိုအလျောက် တိုက်စစ်ပြီး အသစ်ရှိပါက ချက်ချင်း Update ဖြစ်စေခြင်း' },
      { type: 'improve', text: 'Cloudflare မှ sw.js နှင့် index.html ဖိုင်များကို Cache မလုပ်တော့ဘဲ အမြဲတမ်း အသစ်ဆုံး Version ကို ဆွဲယူစေခြင်း' },
    ],
  },
  {
    version: 'v15.5',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'PWA Auto Update စနစ် အပြည့်အစုံ ပြန်လည်ထည့်သွင်းခြင်း',
    changes: [
      { type: 'fix', text: 'PWA စနစ် (App ကဲ့သို့ သွင်းယူနိုင်ခြင်း) ပြန်လည်အလုပ်လုပ်နိုင်ရန် Service Worker အား မှန်ကန်စွာ ပြန်လည်မှတ်ပုံတင်ခြင်း' },
      { type: 'feat', text: 'App ဖွင့်ဖွင့်ချင်း Cloud နှင့် Local Version ကို အလိုအလျောက် တိုက်စစ်ပြီး Version အသစ်ရှိပါက ချက်ချင်း Update ဖြစ်စေခြင်း' },
    ],
  },
  {
    version: 'v15.4',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'ပွဲစဉ်များ၏ အမည်ကို ပြောင်းလဲခြင်း (Rename Events)',
    changes: [
      { type: 'improve', text: 'Sidebar နှင့် စာမျက်နှာအတွင်းရှိ "ပွဲတော်များ" နှင့် "ပွဲစဉ်များ" ဆိုသော စာသားများကို "ပွဲနှင့် အခမ်းအနားများ" ဟု ပြောင်းလဲခြင်း' },
    ],
  },
  {
    version: 'v15.3',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'ဆိုက်အား ပုံမှန်အခြေအနေသို့ ပြန်လည်ရောက်ရှိစေခြင်း (Final Cleanup)',
    changes: [
      { type: 'fix', text: 'Cloudflare Rate Limit ဖြစ်စေသော ပိုလျှံနေသည့် Service Worker Loop ကုဒ်များအား လုံးဝ ဖယ်ရှားခြင်း' },
      { type: 'improve', text: 'မူလ Vite PWA AutoUpdate စနစ်အား ပြန်လည်ထည့်သွင်းပြီး အလိုအလျောက် Update ဖြစ်စေရန် ပြင်ဆင်ခြင်း' },
    ],
  },
  {
    version: 'v15.2',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'PWA စနစ် မူလအတိုင်း ပြန်လည်ထူထောင်ခြင်း (Restore)',
    changes: [
      { type: 'fix', text: 'မူလက အလုပ်လုပ်နေသော Vite PWA autoUpdate စနစ်အား မူလအတိုင်း ပြန်လည်ထည့်သွင်းခြင်း' },
      { type: 'improve', text: 'Cloudflare Rate Limit ဖြစ်စေသော ပိုလျှံနေသည့် Manual Polling ကုဒ်များအား လုံးဝ ဖယ်ရှားခြင်း' },
    ],
  },
  {
    version: 'v15.1',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'PWA Auto-Update ပိတ်သိမ်းခြင်း (Emergency Fix)',
    changes: [
      { type: 'fix', text: 'PWA Service Worker ကြောင့် ဖြစ်ပေါ်နေသော Cloudflare ERR_CONNECTION_RESET ပြဿနာကို ရပ်တန့်ရန် PWA စနစ်အား ယာယီပိတ်သိမ်းခြင်း' },
      { type: 'improve', text: 'ဆိုက်အား ပုံမှန်အခြေအနေသို့ ပြန်လည်ရောက်ရှိစေရန် Core စနစ်များကိုသာ ဦးစားပေးလုပ်ဆောင်ခြင်း' },
    ],
  },
  {
    version: 'v15.0',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Cloudflare Rate Limit ပြဿနာ ဖြေရှင်းခြင်း (Connection Reset Fix)',
    changes: [
      { type: 'fix', text: 'Service Worker ကို ၃၀ စက္ကန့်တိုင်း လှမ်းမေးနေသည့် စနစ်ကို ဖယ်ရှားပြီး Cloudflare မှ IP ပိတ်ခံရခြင်းကို ရပ်တန့်စေခြင်း' },
      { type: 'fix', text: 'မလိုအပ်တော့သည့် _headers ဖိုင်ကို ဖယ်ရှားပြီး Edge Connection ပြန်လည်ကောင်းမွန်စေခြင်း' },
      { type: 'improve', text: 'Page စတင်ဖွင့်ချိန်တွင်သာ Update စစ်ဆေးမည်ဖြစ်ပြီး လိုအပ်မှသာ Manual Force Update နှိပ်နိုင်စေခြင်း' },
    ],
  },
  {
    version: 'v14.9',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'PWA Auto-Update အပြည့်အစုံ ပြင်ဆင်ခြင်း (Cloudflare Cache Bypass)',
    changes: [
      { type: 'fix', text: 'Cloudflare Pages တွင် sw.js နှင့် index.html ကို Cache မ လုပ်စေရန် _headers ဖိုင် ထည့်သွင်းခြင်း' },
      { type: 'feat', text: 'Service Worker အသစ် Activate ဖြစ်သည်နှင့် Page ကို အလိုအလျောက် Reload လုပ်သည့် controllerchange စနစ် ထည့်သွင်းခြင်း' },
      { type: 'feat', text: 'Page load တိုင်းနှင့် ၃၀ စက္ကန့်တိုင်း SW Update ကို အလိုအလျောက် စစ်ဆေးခြင်း' },
      { type: 'feat', text: 'VersionUpdateModal တွင် Update Now နှင့် Force Reload ခလုတ်များ ထည့်သွင်းခြင်း' },
    ],
  },
  {
    version: 'v14.8',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Event Smart Calendar နှင့် ကျောင်း Activity တင်ခြင်းစနစ်',
    changes: [
      { type: 'feat', text: 'Home Page တွင်သာ Share နှင့် QR စနစ်ကို ထည့်သွင်းပြီး အခြားစာမျက်နှာများမှ ဖယ်ရှားခြင်း' },
      { type: 'feat', text: 'ပွဲတော်နှင့် လှုပ်ရှားမှုများကို ကြည့်ရှုနိုင်သည့် ပြက္ခဒိန် (/calendar) စနစ်သစ် ထည့်သွင်းခြင်း' },
      { type: 'feat', text: 'ပြက္ခဒိန်တွင် လအလိုက် (Month View) နှင့် ရက်အပိုင်းအခြား (Date Range) အလိုက် စစ်ထုတ်ကြည့်ရှုနိုင်ခြင်း' },
      { type: 'feat', text: 'အသင်းဝင်ကျောင်းများကိုယ်တိုင် ၎င်းတို့၏ Activity များကို ဓာတ်ပုံများနှင့်တကွ တင်နိုင်သည့် စနစ် (SchoolPortal)' },
      { type: 'improve', text: 'Sidebar ရှိ "အားကစားရလဒ်များ" ကို "အားကစား" နှင့် "ပွဲစဉ်များ" ကို "ပွဲတော်များ" အဖြစ် ပြောင်းလဲခြင်း' },
    ],
  },
  {
    version: 'v14.7',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'PWA Update စနစ် အပြည့်အစုံ ပြင်ဆင်ခြင်း (Real Force Update)',
    changes: [
      { type: 'fix', text: 'Force Update ခလုတ်သည် Service Worker Update ကို တကယ်လုပ်ဆောင်ပေးပြီး Cloudflare Cache ကို ကျော်ဖြတ်နိုင်သည်' },
      { type: 'feat', text: 'VersionUpdateModal တွင် "Update Now" နှင့် "Force Reload (Hard Reset)" ခလုတ်များ ထည့်သွင်းခြင်း' },
      { type: 'fix', text: 'Cloudflare Pages တွင် sw.js ကို Cache မလုပ်စေရန် _headers ဖိုင် ထည့်သွင်းခြင်း' },
      { type: 'improve', text: 'Service Worker တွင် cleanupOutdatedCaches ဖွင့်ခြင်းဖြင့် version ဟောင်း Cache များ အလိုအလျောက် ရှင်းလင်းခြင်း' },
    ],
  },
  {
    version: 'v14.6',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Share/QR စနစ်နှင့် ပွဲချိန် (Match Time) Optional ထည့်သွင်းခြင်း',
    changes: [
      { type: 'feat', text: 'Share Button (Native Share + Copy Link + QR Code) ကို ကျောင်းအသေးစိတ်၊ အားကစားပြိုင်ပွဲနှင့် အားကစားသမားစာရင်းတွင် ထည့်သွင်းခြင်း' },
      { type: 'feat', text: 'အားကစားပွဲစဉ်များတွင် ပွဲချိန် (Match Time) ကို Optional ထည့်သွင်းနိုင်ခြင်း' },
      { type: 'improve', text: 'အားကစားသမား စာရင်းကို Public (အမည်၊ အတန်း၊ အသက်၊ ကိုယ်စားပြုကျောင်း) သာ ပြသနိုင်စေရန် ပြင်ဆင်ခြင်း' },
    ],
  },
  {
    version: 'v14.5',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'ကြေညာချက်နှင့် ပွဲစဉ်များတွင် ဇုန် (Optional) ထည့်သွင်းခြင်း',
    changes: [
      { type: 'feat', text: 'Announcements နှင့် Events တွင် ဇုန် (Optional) သတ်မှတ်နိုင်ခြင်း' },
      { type: 'feat', text: 'ဇုန် မသတ်မှတ်ပါက Association-wide အနေဖြင့် အားလုံးအတွက် ပြသခြင်း' },
    ],
  },
  {
    version: 'v14.4',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'အားကစား၊ တောင်းဆိုမှုနှင့် ကျောင်း Portal တွင် ဇုန်စနစ်',
    changes: [
      { type: 'feat', text: 'AdminSportsManager — ဇုန်အလိုက် ကျောင်းစစ်ထုတ်မှု' },
      { type: 'feat', text: 'AdminRequestsManager — ဇုန်အလိုက် တောင်းဆိုမှုစစ်ထုတ်မှု' },
      { type: 'feat', text: 'SchoolPortal — ကျောင်း ကိုယ်တိုင် ဇုန်ရွေးနိုင်ခြင်း' },
    ],
  },
  {
    version: 'v14.3',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Contacts Page တွင် ဇုန်စစ်ထုတ်မှု',
    changes: [
      { type: 'feat', text: 'Contacts တွင် ဇုန်စစ်ထုတ်မှု + URL sync' },
    ],
  },
  {
    version: 'v14.2',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Dashboard နှင့် Admin Managers တွင် ဇုန်စနစ်',
    changes: [
      { type: 'feat', text: 'Dashboard, AdminSchoolManager, AdminFinanceManager, SchoolForm တွင် ဇုန်စနစ်' },
    ],
  },
  {
    version: 'v14.1',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Global Zone Filters + PWA Auto-Update Hardening',
    changes: [
      { type: 'feat', text: 'Home နှင့် Admin တွင် ဇုန် Filter' },
      { type: 'fix', text: 'PWA autoUpdate hardening (skipWaiting + clientsClaim)' },
    ],
  },
  {
    version: 'v13.0',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'ဇုန်ဒေတာများ အပြည့်အစုံ ချိတ်ဆက်ခြင်း (Zone Data Flow)',
    changes: [
      { type: 'feat', text: 'ကျောင်းအချက်အလက် ထည့်သွင်းရာတွင် ဇုန်ကို စာသားရိုက်ထည့်ခြင်းမှ Dropdown ဖြင့် ရွေးချယ်နိုင်စေရန် ပြင်ဆင်ခြင်း' },
      { type: 'feat', text: 'Admin ကျောင်းစီမံခန့်ခွဲမှု စာမျက်နှာတွင် ဇုန်အလိုက် စစ်ထုတ်ကြည့်ရှုနိုင်သည့် Filter စနစ် ထည့်သွင်းခြင်း' },
      { type: 'improve', text: 'ဇုန်အမည်များကို တစ်နေရာတည်းတွင် သတ်မှတ်ထားသဖြင့် စာလုံးပေါင်းမှားယွင်းမှုကြောင့် Data မကိုက်ညီခြင်းများ လုံးဝ မဖြစ်ပေါ်တော့ခြင်း' }
    ],
  },
  {
    version: 'v12.5',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'ဇုန်အလိုက် ကျောင်းအဆင့် ခွဲခြမ်းမှုစနစ် (Zone-based Level Breakdown)',
    changes: [
      { type: 'feat', text: 'ပင်မစာမျက်နှာတွင် တောင်ကြီးဇုန်၊ ကလောဇုန်နှင့် လွိုင်လင်/နမ့်စန်ဇုန်များအလိုက် ကျောင်းအဆင့် ခွဲခြမ်းမှုကို ကြည့်ရှုနိုင်စေရန် ထည့်သွင်းခြင်း' },
      { type: 'feat', text: 'ဇုန်တစ်ခုချင်းစီအတွက် ကျောင်းအဆင့်များကို သီးသန့် ခွဲခြမ်းပြသပေးပြီး အရေအတွက်များကို တိကျစွာ တွက်ချက်ပေးခြင်း' },
      { type: 'improve', text: 'ကျောင်းစာရင်းအားလုံးကို List ပုံစံဖြင့် အလွယ်တကူ ကြည့်ရှုနိုင်ရန် လင့်ခ်များ ထည့်သွင်းပေးခြင်း' }
    ],
  },
  {
    version: 'v12.0',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'ဘုံဒက်ရှ်ဘုတ် (Unified Dashboard) နှင့် စနစ်တကျ စာရင်းအင်းများ ထည့်သွင်းခြင်း',
    changes: [
      { type: 'feat', text: 'Dashboard တွင် အားကစားသမား ဦးရေ၊ အားကစားပွဲစဉ် အရေအတွက်၊ ရရှိထားသော အားကစားကြေးနှင့် စာရင်းသွင်းနိုင်သော ပွဲစဉ်များကို တစ်ချက်တည်း မြင်နိုင်စေရန် ထည့်သွင်းခြင်း' },
      { type: 'improve', text: 'ဒက်ရှ်ဘုတ်ကို ပိုမိုအသုံးဝင်စေရန် အချက်အလက်အသစ်များကို Grid ပုံစံဖြင့် သပ်ရပ်စွာ စီစဉ်ပြသခြင်း' },
      { type: 'fix', text: 'ဒေတာများ ဆွဲယူရာတွင် Firebase Permission Error မတက်စေရန် ကာကွယ်မှုများ ထည့်သွင်းခြင်း' }
    ],
  },
  {
    version: 'v11.0',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'အားကစား စီမံခန့်ခွဲမှုစနစ် အပြည့်အစုံနှင့် ငွေစာရင်း ဒေတာခွဲထုတ်ခြင်း (Comprehensive Sports & Finance System)',
    changes: [
      { type: 'feat', text: 'အားကစားသမားများ၏ အမည်၊ အဖအမည်၊ မွေးသက္ကရာဇ် (အသက်အလိုအလျောက်တွက်)၊ အတန်း၊ ကျောင်းဝင်အမှတ်နှင့် ကိုယ်စားပြုကျောင်းများကို အပြည့်အစုံ ထည့်သွင်းနိုင်သည့် စနစ်သစ်' },
      { type: 'feat', text: 'အားကစားနည်းတစ်ခုချင်းစီအတွက် စည်းမျဉ်းစည်းကမ်းများ၊ ဒိုင်လူကြီးများနှင့် ကော်မတီဝင်များကို သီးသန့် သိမ်းဆည်းနိုင်သည့် စနစ်' },
      { type: 'improve', text: 'ရလဒ်ထည့်သွင်းရာတွင် ကျောင်းအမည်နှင့် အားကစားသမားကို Dropdown မှ ချိတ်ဆက်ရွေးချယ်နိုင်ပြီး အမှားအယွင်းမရှိစေရန် ပြင်ဆင်ခြင်း' },
      { type: 'feat', text: 'ငွေစာရင်းများကို ကျောင်း Document အောက်မှ မထားတော့ဘဲ သီးသန့် transactions Collection အဖြစ် ခွဲထုတ်ပြီး ငွေလက်ခံဖြတ်ပိုင်း တစ်ခုချင်းစီ ထုတ်ယူနိုင်သည့် စနစ်' },
      { type: 'improve', text: 'အသုံးပြုသူ (Public) မျက်နှာပြင်တွင် အားကစားနည်းအလိုက် ရလဒ်များ၊ စည်းမျဉ်းများ၊ ဒိုင်များနှင့် အားကစားသမားစာရင်းများကို Tab များဖြင့် သပ်ရပ်စွာ ကြည့်ရှုနိုင်စေရန် ပြင်ဆင်ခြင်း' }
    ],
  },
  {
    version: 'v10.0',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'ငွေစာရင်း ဒေတာများကို သီးသန့် ခွဲထုတ်ခြင်း (Finance Data Separation)',
    changes: [
      { type: 'improve', text: 'ငွေသွင်းမှတ်တမ်းများကို သီးသန့် transactions Collection အဖြစ် ခွဲထုတ်ခြင်းဖြင့် ဒေတာများပြားလာချိန်တွင် စနစ်တည်ငြိမ်မှုရှိစေရန် ပြုလုပ်ခြင်း' },
      { type: 'feat', text: 'ယခင်က ကျောင်း Document အောက်တွင် သိမ်းဆည်းထားသော ငွေသွင်းမှတ်တမ်းများကို စနစ်အသစ်သို့ အလိုအလျောက် ရွှေ့ပြောင်းပေးသည့် (Migrate) စနစ် ထည့်သွင်းခြင်း' }
    ],
  },
  {
    version: 'v9.1',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'အားကစား အချက်အလက်၊ စည်းမျဉ်းနှင့် ဒိုင်များ စီမံခန့်ခွဲမှုစနစ်',
    changes: [
      { type: 'feat', text: 'အားကစားနည်းတစ်ခုချင်းစီအတွက် စည်းမျဉ်းများ၊ ဒိုင်များနှင့် အားကစားသမားများကို သီးသန့် ထည့်သွင်းနိုင်သည့် AdminSportInfoManager စနစ် ထည့်သွင်းခြင်း' }
    ],
  },
  {
    version: 'v9.0',
    date: '၂၀၂၆ ခုနှစ်၊ အောက်တိုဘာလ',
    isLatest: false,
    title: 'Role-Based Access Control (RBAC) နှင့် အားကစားစနစ် အခြေခံ',
    changes: [
      { type: 'feat', text: 'Admin များကို ရာထူးအလိုက် (Sports Moderator, News Editor စသဖြင့်) ခွဲခြားပြီး သက်ဆိုင်ရာ လုပ်ဆောင်ချက်များကိုသာ မြင်တွေ့ခွင့်ပြုသည့် စနစ် ထည့်သွင်းခြင်း' },
      { type: 'feat', text: 'ကျောင်းများ ကိုယ်တိုင်ဝင်ရောက်ပြင်ဆင်နိုင်သည့် Member Portal စနစ် ထည့်သွင်းခြင်း' }
    ],
  }
];
