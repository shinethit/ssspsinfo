import React from 'react';
import { Link, useLocation } from 'react-router-dom';

// v24.37 (offline-first): there was no error boundary anywhere in the
// app, so one failed lazy chunk — the pdf.js reader opened for the first
// time with no line, say, since the heavy chunks are cached on first use
// rather than at install — unmounted the whole tree and left a blank
// white page with no way back. The boundary sits around the page only
// (Layout's <Outlet />), so the header, menu and offline indicator stay
// standing, and it resets itself when the route changes.
class Boundary extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn('Page failed to load:', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const offline = typeof navigator !== 'undefined' && !navigator.onLine;
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-amber-200 bg-amber-50 px-4 py-5 text-center">
        <p className="font-bold text-amber-950">ဤစာမျက်နှာ ဖွင့်မရပါ</p>
        <p className="mt-1.5 text-sm leading-relaxed text-amber-900">
          {offline
            ? 'အင်တာနက် မရှိပါ — ဤအပိုင်းကို လိုင်းရှိချိန် တစ်ခါ ဖွင့်ထားပြီးမှ လိုင်းမရှိချိန် သုံးနိုင်ပါမည်။ ကျန်စာမျက်နှာများ ဆက်သုံးနိုင်ပါသည်။'
            : 'လိုင်း နှေးနေခြင်း ဖြစ်နိုင်ပါသည် — ပြန်ကြိုးစားကြည့်ပါ။'}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-11 rounded-xl bg-sky-900 px-4 py-2 text-sm font-bold text-white hover:bg-sky-800 cursor-pointer"
          >
            ပြန်ကြိုးစားရန်
          </button>
          <Link
            to="/"
            className="inline-flex min-h-11 items-center rounded-xl border border-sky-200 bg-white px-4 py-2 text-sm font-bold text-sky-950 hover:bg-sky-50"
          >
            ပင်မစာမျက်နှာသို့
          </Link>
        </div>
      </div>
    );
  }
}

export const PageErrorBoundary: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  // Keyed by route: leaving a failed page clears the failure.
  return <Boundary key={pathname}>{children}</Boundary>;
};
