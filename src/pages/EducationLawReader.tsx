// v24.36: read a bundled law inside the app, as pages on screen.
//
// v24.35 put the PDF in an iframe under a back button, with a direct
// "PDF တိုက်ရိုက် ဖွင့်ရန်" link beside it. On the user's iPhone
// (2026-12-18) that still ended in the phone's bare full-screen PDF
// view with no way back — the app had to be killed. From the code
// there are three ways that can happen in the installed app
// (standalone, scope "/"), and the phone does not say which one it was:
//   1. iOS does not reliably keep an in-scope PDF inside an iframe —
//      it can hand the file to its own full-screen PDF view;
//   2. the direct link pointed at the same in-scope .pdf, so
//      target="_blank" had no tab to open and the file replaced the app;
//   3. a phone still running the previous bundle had the old plain
//      link straight to the file.
// So this page no longer navigates to a .pdf at all, in any way: no
// iframe, no link, no download. The file is fetched as data with
// fetch() and each page is drawn by pdf.js onto a canvas — pictures
// in an ordinary vertical scroll, under the app's own back button,
// which stays pinned however far the reader scrolls. Read, then go
// back. There is nothing for the phone to take over.
//
// pdf.js: pdfjs-dist 4.10.38, LEGACY build, exact pin. The legacy
// build is the one Mozilla transpiles and polyfills for older Safari;
// the current 6.x line assumes a much newer browser than some readers'
// iPhones have. The worker is bundled by Vite (?worker) into our own
// /assets/*.js — same origin, ordinary JavaScript, no CDN and no .mjs
// content-type question on the host. This whole page is a lazy route,
// so pdf.js is downloaded only by someone who opens a law.
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import PdfWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker';
import { resolveLawViewer, viewerBackTarget } from '../lib/educationLaws';
import { sameOriginPdfPath } from '../lib/linkTargets';

type PdfDocument = Awaited<ReturnType<typeof pdfjs.getDocument>['promise']>;

// Pages are drawn only when they are on screen or nearly on screen,
// and released again when they are far away: the 88-page rules must
// never sit in an iPhone's memory as 88 full-size pictures at once.
const NEAR_MARGIN = '1200px 0px';
// Crisp on a phone without wasting memory on a 3x bitmap.
const MAX_DPR = 2;
// v24.36 (audit R1): a load that never finishes must say so. A failed
// worker request used to leave "စာရွက် ဖွင့်နေပါသည်…" on screen forever
// (back worked, retry never appeared). 45s covers a slow first open —
// reader chunk, worker and the file itself — and the service worker no
// longer 10s-errors the worker or this chunk, so slow is not failed.
const LOAD_TIMEOUT_MS = 45000;

function LawPage({
  doc,
  pageNumber,
  width,
  defaultRatio,
  onCurrent,
}: {
  doc: PdfDocument;
  pageNumber: number;
  width: number;
  defaultRatio: number;
  onCurrent: (page: number) => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const [ratio, setRatio] = useState(defaultRatio);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const nearObserver = new IntersectionObserver(
      (entries) => setNear(entries.some((e) => e.isIntersecting)),
      { rootMargin: NEAR_MARGIN },
    );
    // The page crossing the middle of the screen is the page being read.
    const currentObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) onCurrent(pageNumber);
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    nearObserver.observe(box);
    currentObserver.observe(box);
    return () => {
      nearObserver.disconnect();
      currentObserver.disconnect();
    };
  }, [pageNumber, onCurrent]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!near || width <= 0) {
      // Far away again: give the picture's memory back. The box keeps
      // its height, so the scroll position never jumps.
      canvas.width = 0;
      canvas.height = 0;
      setDrawn(false);
      return;
    }
    let cancelled = false;
    let task: { cancel: () => void; promise: Promise<void> } | null = null;
    doc
      .getPage(pageNumber)
      .then((page) => {
        if (cancelled) return;
        const base = page.getViewport({ scale: 1 });
        setRatio(base.height / base.width);
        const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
        const viewport = page.getViewport({ scale: (width / base.width) * dpr });
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const context = canvas.getContext('2d');
        if (!context) return;
        // Scanned pages are pictures on white paper.
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        task = page.render({ canvasContext: context, viewport });
        return task.promise;
      })
      .then(() => {
        if (!cancelled) setDrawn(true);
      })
      .catch(() => {
        // A cancelled draw (scrolled away, width changed) is normal;
        // the page is drawn again when it comes near.
      });
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [doc, pageNumber, near, width]);

  return (
    <div
      ref={boxRef}
      data-law-page={pageNumber}
      data-drawn={drawn ? '1' : '0'}
      className="relative w-full max-w-full bg-white rounded-lg border border-slate-200 overflow-hidden"
      style={{ aspectRatio: `1 / ${ratio}` }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 block w-full h-full" />
      {!drawn && (
        <span className="absolute inset-0 flex items-center justify-center text-xs text-slate-400">
          စာမျက်နှာ {pageNumber}
        </span>
      )}
    </div>
  );
}

export default function EducationLawReader() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  // Two doors, one reader: a bundled law by id, or (audit R2) any
  // other PDF this app serves — a document, an attachment — by ?src=.
  // The src is re-validated here, not trusted: same origin and .pdf
  // only, so this page can never be pointed at another site or file.
  const bundled = resolveLawViewer(id);
  const genericSrc = bundled ? null : sameOriginPdfPath(searchParams.get('src') ?? '');
  const law = bundled
    ? { id: bundled.id, titleMy: bundled.titleMy, sourceUrl: bundled.sourceUrl, sourceLabelMy: bundled.sourceLabelMy }
    : genericSrc
      ? {
          id: genericSrc,
          titleMy: searchParams.get('title') || 'စာရွက်စာတမ်း',
          sourceUrl: genericSrc,
          sourceLabelMy: 'အသင်း စာရွက်စာတမ်း',
        }
      : null;

  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [doc, setDoc] = useState<PdfDocument | null>(null);
  const [defaultRatio, setDefaultRatio] = useState(1.414);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [current, setCurrent] = useState(1);

  // Tapped through from the laws page: one step back. Opened directly
  // (no in-app history): the laws page, never out of the app.
  const goBack = () => {
    const target = viewerBackTarget(location.key);
    if (target === -1) navigate(-1);
    else navigate(bundled ? target : '/');
  };

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const measure = () => {
      // Bucketed, so a scrollbar appearing does not redraw every page.
      const w = Math.floor(wrap.clientWidth / 16) * 16;
      setWidth((prev) => (prev === w ? prev : w));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  const sourceUrl = law?.sourceUrl;
  useEffect(() => {
    if (!sourceUrl) return;
    let cancelled = false;
    let loadingTask: ReturnType<typeof pdfjs.getDocument> | null = null;
    let worker: Worker;
    setDoc(null);
    setFailed(false);
    setCurrent(1);
    try {
      worker = new PdfWorker();
    } catch {
      setFailed(true);
      return;
    }
    pdfjs.GlobalWorkerOptions.workerPort = worker;
    // Audit R1: worker script failed/aborted, or the whole load stalls
    // past the budget -> the plain error with ပြန်ကြိုးစားရန်, never an
    // indefinite spinner. The back button is outside all of this.
    const controller = new AbortController();
    const fail = () => { if (!cancelled) setFailed(true); };
    worker.onerror = fail;
    worker.onmessageerror = fail;
    const timer = window.setTimeout(() => { controller.abort(); fail(); }, LOAD_TIMEOUT_MS);

    // Data, not navigation: fetch() can never replace the app with the
    // phone's PDF view, and the service worker answers it with the
    // file (or its offline copy), never the app shell.
    fetch(sourceUrl, { credentials: 'same-origin', signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = new Uint8Array(await response.arrayBuffer());
        // "%PDF-" — if anything else came back (a shell page, an error
        // page), say so plainly instead of drawing nothing.
        if (String.fromCharCode(...data.subarray(0, 5)) !== '%PDF-') {
          throw new Error('not a PDF');
        }
        loadingTask = pdfjs.getDocument({ data });
        return loadingTask.promise;
      })
      .then(async (loaded) => {
        // The first page's shape holds every placeholder's height
        // until that page itself is drawn, so scrolling never jumps.
        const first = await loaded.getPage(1);
        const viewport = first.getViewport({ scale: 1 });
        if (cancelled) return;
        window.clearTimeout(timer);
        setDefaultRatio(viewport.height / viewport.width);
        setDoc(loaded);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
      loadingTask?.destroy().catch(() => {});
      worker.terminate();
    };
  }, [sourceUrl, attempt]);

  if (!law) {
    return (
      <div className="w-full max-w-full pb-10 overflow-x-clip">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-4">
          <p className="text-sm text-slate-600">ဤစာရွက်ကို မတွေ့ပါ။</p>
          <Link
            to={id ? '/education-laws' : '/'}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] rounded-xl bg-sky-900 hover:bg-sky-800 text-white text-xs sm:text-sm font-bold transition"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>{id ? 'ပညာရေးဥပဒေများသို့ ပြန်သွားရန်' : 'ပင်မစာမျက်နှာသို့ ပြန်သွားရန်'}</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-full pb-6 overflow-x-clip">
      {/* Pinned under the fixed h-16 header: the way back is always on
          screen, on every page, in every state. */}
      <div className="sticky top-16 z-30 -mx-1 px-1 py-2 bg-slate-50/95 backdrop-blur-md flex items-center gap-2">
        <button
          type="button"
          onClick={goBack}
          className="px-3 py-2.5 min-h-[44px] rounded-xl bg-sky-900 hover:bg-sky-800 text-white transition flex items-center gap-1.5 text-xs sm:text-sm font-bold shrink-0 cursor-pointer shadow-2xs"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>ပြန်သွားရန်</span>
        </button>
        {doc && (
          <span className="ml-auto text-xs sm:text-sm font-bold text-slate-500 shrink-0">
            စာမျက်နှာ {current} / {doc.numPages}
          </span>
        )}
      </div>

      <h2 className="text-sm sm:text-base font-extrabold text-sky-950 leading-snug pt-1 pb-2">
        {law.titleMy}
      </h2>

      <div ref={wrapRef} className="w-full max-w-[820px] mx-auto">
        {failed ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-4">
            <p className="text-sm text-slate-600 leading-relaxed">
              စာရွက် ဖွင့်မရပါ။ လိုင်း စစ်ပြီး ထပ်ကြိုးစားပါ။
            </p>
            <button
              type="button"
              onClick={() => setAttempt((n) => n + 1)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] rounded-xl bg-sky-900 hover:bg-sky-800 text-white text-xs sm:text-sm font-bold transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>ပြန်ကြိုးစားရန်</span>
            </button>
          </div>
        ) : !doc ? (
          <p className="text-sm text-slate-500 text-center py-16">စာရွက် ဖွင့်နေပါသည်…</p>
        ) : (
          <div className="flex flex-col gap-3">
            {Array.from({ length: doc.numPages }, (_, i) => (
              <LawPage
                key={`${law.id}-${i + 1}`}
                doc={doc}
                pageNumber={i + 1}
                width={width}
                defaultRatio={defaultRatio}
                onCurrent={setCurrent}
              />
            ))}
          </div>
        )}
      </div>

      <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed pt-3">
        ရင်းမြစ် — {law.sourceLabelMy}။
      </p>
    </div>
  );
}
