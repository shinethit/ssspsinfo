// v24.35: read a bundled law PDF inside the app.
//
// Before this page the card linked straight to /laws/*.pdf. In the
// installed app on iPhone (standalone, scope "/") that file is in scope,
// so it replaced the app view with the phone's bare PDF view — no browser
// bar, no tab, no back button — and the reader could not get back.
// Here the PDF sits under the app's own back button, which stays pinned
// under the header however far the reader scrolls, and a plain direct
// link stays visible beside it in case the phone will not embed the file.
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { resolveLawViewer, viewerBackTarget } from '../lib/educationLaws';
import { EXTERNAL_LINK_PROPS } from '../lib/linkTargets';

export default function EducationLawReader() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const law = resolveLawViewer(id);

  // Tapped through from the laws page: one step back. Opened directly
  // (no in-app history): the laws page, never out of the app.
  const goBack = () => {
    const target = viewerBackTarget(location.key);
    if (target === -1) navigate(-1);
    else navigate(target);
  };

  if (!law) {
    return (
      <div className="w-full max-w-full pb-10 overflow-x-clip">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-4">
          <p className="text-sm text-slate-600">ဤဥပဒေစာရွက်ကို မတွေ့ပါ။</p>
          <Link
            to="/education-laws"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] rounded-xl bg-sky-900 hover:bg-sky-800 text-white text-xs sm:text-sm font-bold transition"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>ပညာရေးဥပဒေများသို့ ပြန်သွားရန်</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-full pb-6 overflow-x-clip">
      {/* Pinned under the fixed h-16 header: the way back is always on
          screen, and the direct link is always there if the embedded
          PDF does not show. */}
      <div className="sticky top-16 z-30 -mx-1 px-1 py-2 bg-slate-50/95 backdrop-blur-md flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={goBack}
          className="px-3 py-2.5 min-h-[44px] rounded-xl bg-sky-900 hover:bg-sky-800 text-white transition flex items-center gap-1.5 text-xs sm:text-sm font-bold shrink-0 cursor-pointer shadow-2xs"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>ပြန်သွားရန်</span>
        </button>
        <a
          href={law.sourceUrl}
          {...EXTERNAL_LINK_PROPS}
          className="px-3 py-2.5 min-h-[44px] rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-950 transition inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold shrink-0"
        >
          <ExternalLink className="w-4 h-4 shrink-0" />
          <span>PDF တိုက်ရိုက် ဖွင့်ရန်</span>
        </a>
      </div>

      <h2 className="text-sm sm:text-base font-extrabold text-sky-950 leading-snug pt-1 pb-2">
        {law.titleMy}
      </h2>

      <iframe
        src={law.sourceUrl}
        title={law.titleMy}
        className="block w-full max-w-full h-[calc(100dvh-15rem)] min-h-[420px] rounded-2xl border border-slate-200 bg-white"
      />

      <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed pt-2">
        ရင်းမြစ် — {law.sourceLabelMy}။ စာရွက် မပေါ်ပါက အပေါ်ရှိ “PDF တိုက်ရိုက်
        ဖွင့်ရန်” ကို နှိပ်ပါ။
      </p>
    </div>
  );
}
