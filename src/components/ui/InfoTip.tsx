import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Info } from 'lucide-react';

// Small Burmese explanations live behind this ⓘ button instead of inline
// under every heading/label (user rule 2026-12-14). Tap to open, tap again
// or tap outside to close. Same pattern as the Family Health Track
// InfoTip, SSSPS colours. The panel is shifted on open so it always stays
// inside the viewport (390px render showed right-edge clipping when the
// ⓘ sits mid-heading).
export const InfoTip: React.FC<{ text: React.ReactNode; label?: string }> = ({ text, label }) => {
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (!open || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const panelWidth = Math.min(256, window.innerWidth * 0.8);
    let next = 0;
    if (rect.left + panelWidth > window.innerWidth - 8) {
      next = window.innerWidth - 8 - (rect.left + panelWidth);
    }
    if (rect.left + next < 8) next = 8 - rect.left;
    setShift(next);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!text) return null;
  return (
    <span ref={ref} className="relative inline-flex align-middle shrink-0">
      <button
        type="button"
        aria-label={label || 'ရှင်းလင်းချက် ကြည့်ရန်'}
        aria-expanded={open}
        title="ရှင်းလင်းချက်"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="inline-flex items-center justify-center w-8 h-8 -my-1 rounded-full text-sky-600 hover:bg-sky-50 hover:text-sky-800 transition cursor-pointer shrink-0"
      >
        <Info className="w-4 h-4" />
      </button>
      {open && (
        <span
          role="note"
          style={{ transform: `translateX(${shift}px)` }}
          className="absolute left-0 top-full mt-1 z-50 block w-64 max-w-[80vw] rounded-xl border border-sky-200 bg-white shadow-lg p-3 text-xs font-normal leading-relaxed text-slate-600 whitespace-normal text-left"
        >
          {text}
        </span>
      )}
    </span>
  );
};

export default InfoTip;
