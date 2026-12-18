// v24.29: Myanmar education laws — public static list, no login.
// Dataset compiled from official sources (src/data/educationLaws.ts);
// each card links to the official source for the law text.
import { useDeferredValue, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, ExternalLink, Scale, Search } from 'lucide-react';
import {
  EDUCATION_LAWS,
  EDUCATION_LAW_CATEGORIES,
  EDUCATION_LAWS_NOTE_MY,
} from '../data/educationLaws';
import {
  educationLawCategoryCounts,
  filterEducationLaws,
  isRepoLawPdf,
  lawViewerPath,
  type EducationLawCategoryFilter,
} from '../lib/educationLaws';
import { EXTERNAL_LINK_PROPS } from '../lib/linkTargets';
import { toMyanmarDigits } from '../lib/myanmarDigits';
import { useInAppBack } from '../hooks/useInAppBack';
import InfoTip from '../components/ui/InfoTip';

const num = (n: number) => toMyanmarDigits(String(n));

export default function EducationLaws() {
  const goBack = useInAppBack();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('search') || ''); // v24.38: header search lands here
  const deferredQuery = useDeferredValue(query);
  const [category, setCategory] = useState<EducationLawCategoryFilter>('all');

  const counts = useMemo(() => educationLawCategoryCounts(), []);
  const laws = useMemo(
    () => filterEducationLaws(EDUCATION_LAWS, deferredQuery, category),
    [deferredQuery, category],
  );

  const chips: { value: EducationLawCategoryFilter; label: string; count: number }[] = [
    { value: 'all', label: 'အားလုံး', count: EDUCATION_LAWS.length },
    ...EDUCATION_LAW_CATEGORIES.filter((c) => (counts[c] ?? 0) > 0).map((c) => ({
      value: c as EducationLawCategoryFilter,
      label: c,
      count: counts[c] ?? 0,
    })),
  ];

  return (
    <div className="max-w-5xl mx-auto w-full pb-10 max-w-full overflow-x-clip xl:max-w-none">
      <div className="space-y-2.5 min-w-0">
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
            <Scale className="w-5 h-5 sm:w-6 sm:h-6 text-sky-600 shrink-0" />
            <h2 className="text-base sm:text-xl font-extrabold text-sky-950 leading-snug">
              ပညာရေးဥပဒေများ
            </h2>
            <span className="hidden sm:inline-block text-xs sm:text-sm font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 shrink-0">
              {num(EDUCATION_LAWS.length)} ခု
            </span>
            <InfoTip text={EDUCATION_LAWS_NOTE_MY} />
          </div>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          မြန်မာနိုင်ငံ ပညာရေးဆိုင်ရာ ဥပဒေများနှင့် အသင်းအဖွဲ့ မှတ်ပုံတင်ခြင်းဆိုင်ရာ ဥပဒေနှင့် ၂၀၂၆ နောက်ဆုံး နည်းဥပဒေများပါ ပါဝင်သည် — တရားဝင် အစိုးရ website များနှင့် ဝန်ကြီးဌာန မူရင်းစာရွက်များမှ စုစည်းထားပါသည်။
          ဥပဒေမူရင်းကို ကတ်ပါ လင့်ခ်မှ ဖတ်ပါ။
        </p>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ဥပဒေအမည် သို့မဟုတ် ခုနှစ်ဖြင့် ရှာဖွေရန်..."
            aria-label="ဥပဒေ ရှာဖွေရန်"
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-400"
          />
        </div>

        {/* v24.36: category dropdown + count in one row (chips wrapped,
            then the count owned another line). */}
        <div className="flex items-center gap-2">
          <label htmlFor="laws-category" className="sr-only">အမျိုးအစား</label>
          <select
            id="laws-category"
            aria-label="အမျိုးအစား"
            value={category}
            onChange={(e) => setCategory(e.target.value as EducationLawCategoryFilter)}
            className="min-w-0 min-h-[42px] px-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:border-sky-500 outline-hidden text-xs sm:text-sm font-bold text-slate-800 cursor-pointer flex-1 sm:max-w-sm bg-white"
          >
            {chips.map((chip) => (
              <option key={chip.value} value={chip.value}>
                {chip.value === 'all' ? 'အမျိုးအစားအားလုံး' : chip.label} ({num(chip.count)})
              </option>
            ))}
          </select>
          <span className="text-xs sm:text-sm font-semibold text-slate-600 shrink-0 whitespace-nowrap">
            တွေ့ရှိမှု {num(laws.length)} ခု
          </span>
        </div>

        {laws.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
            ရှာဖွေမှုနှင့် ကိုက်ညီသော ဥပဒေ မတွေ့ပါ။
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {laws.map((law) => (
              <li
                key={law.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex flex-col gap-2 min-w-0"
              >
                <div className="flex items-start gap-2 min-w-0">
                  <h3 className="text-sm sm:text-base font-extrabold text-sky-950 leading-snug flex-1 min-w-0">
                    {law.titleMy}
                  </h3>
                  <span className="shrink-0 text-[11px] sm:text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    {law.category}
                  </span>
                </div>
                {law.titleEn && (
                  <p className="text-xs text-slate-500 leading-snug">{law.titleEn}</p>
                )}
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {law.lawNumber ? `${law.lawNumber} · ` : ''}
                  ပြဋ္ဌာန်းသည့်ရက် — {law.enactedMy}
                  {law.amendedMy ? ` · ${law.amendedMy}` : ''}
                </p>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed flex-1">
                  {law.summaryMy}
                </p>
                <p className="text-[11px] sm:text-xs text-slate-400 leading-snug">
                  ရင်းမြစ် — {law.sourceLabelMy}
                </p>
                {/* v24.35: a PDF bundled with this app is read inside the
                    app, under its own back button — a plain link to it
                    trapped iPhone readers in the phone's bare PDF view
                    with no way back. Laws on official websites still open
                    out of the app, where the phone shows its own way back. */}
                {isRepoLawPdf(law.sourceUrl) ? (
                  <Link
                    to={lawViewerPath(law)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] rounded-xl bg-sky-900 hover:bg-sky-800 text-white text-xs sm:text-sm font-bold transition"
                  >
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span>မူရင်း ဖတ်ရန်</span>
                  </Link>
                ) : (
                  <a
                    href={law.sourceUrl}
                    {...EXTERNAL_LINK_PROPS}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] rounded-xl bg-sky-900 hover:bg-sky-800 text-white text-xs sm:text-sm font-bold transition"
                  >
                    <ExternalLink className="w-4 h-4 shrink-0" />
                    <span>{law.fullText ? 'မူရင်း ဖတ်ရန်' : 'တရားဝင် ဖော်ပြချက် ဖတ်ရန်'}</span>
                  </a>
                )}
                {law.extraUrl && (
                  <a href={law.extraUrl} {...EXTERNAL_LINK_PROPS} className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-950 text-xs sm:text-sm font-bold transition">
                    <ExternalLink className="w-4 h-4 shrink-0" /><span>{law.extraLabelMy}</span>
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}

        <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed">
          {EDUCATION_LAWS_NOTE_MY}
        </p>
      </div>
    </div>
  );
}
