import { History, KeyRound, LogOut, ShieldCheck, type LucideIcon } from 'lucide-react';
import { openForceUpdate } from '../../lib/forceUpdate';

export interface AdminNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  show: boolean;
}

interface AdminNavigationProps {
  navItems: AdminNavItem[];
  activeTab: string;
  onSelectTab: (tab: string) => void;
  role: string;
  email: string;
  onChangePassword: () => void;
  onLogout: () => void;
}

export default function AdminNavigation({ navItems, activeTab, onSelectTab, role, email, onChangePassword, onLogout }: AdminNavigationProps) {
  return (
    <>
      {/* Sidebar — v24.22 docking: fixed to the viewport's left edge,
          starting below the fixed h-16 Layout header (top-16) so the
          dark title block is never covered by it. */}
      <aside className="hidden lg:flex w-72 flex-col bg-white border-r border-slate-200 fixed left-0 top-16 bottom-0 z-20 shadow-xs">
        <div className="p-5 border-b border-slate-200 bg-gradient-to-br from-sky-950 via-sky-900 to-slate-900 text-white">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-500/20 border border-emerald-400/30 rounded-xl">
              <ShieldCheck className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight">Admin Console</h2>
              <span className="text-sm uppercase tracking-wider font-bold text-emerald-300 bg-emerald-950/60 px-2 py-0.5 rounded-md">{role}</span>
            </div>
          </div>
          <p className="text-xs text-sky-200/90 mt-3 truncate font-medium">{email || 'admin@ssspsinfo'}</p>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.filter(i => i.show).map(item => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold transition flex items-center gap-3 cursor-pointer ${
                  active ? 'bg-sky-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-sky-300' : 'text-slate-400'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2 bg-slate-50">
          {/* v24.23 (K3): Force Update lives in the site sidebar footer,
              which is suppressed on /admin since the v24.22 docking — so
              it was unreachable here. Same action, admin sidebar footer. */}
          <button onClick={() => { void openForceUpdate(); }} className="min-h-[40px] w-full text-left px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-200/80 transition flex items-center gap-2 cursor-pointer">
            <History className="w-4 h-4 text-slate-500" /> Update စစ်ဆေးရန် (Force Update)
          </button>
          <button onClick={onChangePassword} className="min-h-[40px] w-full text-left px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-200/80 transition flex items-center gap-2 cursor-pointer">
            <KeyRound className="w-4 h-4 text-slate-500" /> စကားဝှက် ပြောင်းမည်
          </button>
          <button onClick={onLogout} className="min-h-[40px] w-full text-left px-4 py-2.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-100/70 transition flex items-center gap-2 cursor-pointer">
            <LogOut className="w-4 h-4" /> အကောင့်မှ ထွက်မည်
          </button>
        </div>
      </aside>

      {/* Mobile Header — v24.16 (C-1.1/C-1.2): the phone header had no
          logout and no change-password at all (both were desktop-sidebar
          only), and showed no account identity. The logout + password
          buttons sit next to the tab dropdown; the email + role show
          underneath so the admin knows which account is signed in. */}
      <header className="lg:hidden bg-sky-950 text-white p-4 sticky top-16 z-30 shadow-md space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-extrabold flex items-center gap-1.5 text-sm sm:text-base min-w-0 truncate">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" /> Admin Console
          </h2>
          <div className="flex items-center gap-1.5 shrink-0">
            <select
              value={activeTab}
              onChange={(e) => onSelectTab(e.target.value)}
              className="p-2 rounded-xl text-xs bg-sky-900 text-white border border-sky-700 font-bold outline-none max-w-[6.5rem] min-w-0"
            >
              {navItems.filter(i => i.show).map(item => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
            <button
              onClick={() => { void openForceUpdate(); }}
              title="Update စစ်ဆေးရန် (Force Update)"
              aria-label="Update စစ်ဆေးရန် (Force Update)"
              className="p-2.5 rounded-xl bg-sky-900 border border-sky-700 text-sky-200 hover:bg-sky-800 transition cursor-pointer"
            >
              <History className="w-4 h-4" />
            </button>
            <button
              onClick={onChangePassword}
              title="စကားဝှက် ပြောင်းမည်"
              aria-label="စကားဝှက် ပြောင်းမည်"
              className="p-2.5 rounded-xl bg-sky-900 border border-sky-700 text-sky-200 hover:bg-sky-800 transition cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
            </button>
            <button
              onClick={onLogout}
              title="အကောင့်မှ ထွက်မည်"
              aria-label="အကောင့်မှ ထွက်မည်"
              className="p-2.5 rounded-xl bg-rose-600/20 border border-rose-500/50 text-rose-300 hover:bg-rose-600/30 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
        <p className="text-xs text-sky-200/90 truncate font-medium flex items-center gap-2">
          <span className="truncate">{email || 'admin@ssspsinfo'}</span>
          <span className="text-xs uppercase tracking-wider font-bold text-emerald-300 bg-emerald-950/60 px-2 py-0.5 rounded-md shrink-0">{role}</span>
        </p>
      </header>
    </>
  );
}
