import { ReactNode } from 'react';

// Big-screen layout build (Facebook-idea 3 columns, SSSPS identity):
// the right rail exists ONLY at xl (>=1280px) — `hidden xl:block` — so
// phone/tablet rendering is exactly as before. The page root is an xl
// grid (centre + 320px rail, gap 24); this aside stretches the full
// grid-row height and its inner column sticks below the fixed h-16
// header (top 88px = 64 header + 24 breathing room; the ticker has
// scrolled away by then) with its own scroll when the cards are taller
// than the viewport. No overflow is added to any ancestor — the
// overflow-x-clip wrappers in Layout (v24.11) keep sticky alive.
// print:hidden (index.css also hides every aside in print).
export function RightRail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <aside aria-label={label} className="hidden xl:block w-full min-w-0 print:hidden">
      <div className="sticky top-[88px] max-h-[calc(100vh-112px)] overflow-y-auto space-y-4 pb-2">
        {children}
      </div>
    </aside>
  );
}

// One white rounded-2xl card in the rail — the app's existing card
// identity (white, slate-200 border, sky-950 heading).
export function RailCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 space-y-3">
      <h3 className="font-bold text-sm text-sky-950 border-b border-slate-100 pb-2">{title}</h3>
      {children}
    </section>
  );
}
