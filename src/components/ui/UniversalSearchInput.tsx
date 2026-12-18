import { Search, X } from 'lucide-react';

// v24.38: the one search box for pages that had none (events, gallery,
// sports, chat). Same look as the laws page input; filtering is the
// caller's, through src/lib/universalSearch.ts — results change as the
// person types, and the × clears it in one tap.
export default function UniversalSearchInput({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  label: string;
}) {
  return (
    <div className="relative min-w-0">
      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="w-full min-w-0 min-h-[42px] pl-9 pr-9 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-400"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="ရှာဖွေမှု ရှင်းရန်"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
