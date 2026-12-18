import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, BookOpen, CircleDot, Crown, ExternalLink, Feather, Globe, Goal,
  Pencil, Scale, Search, Swords, Trophy, Volleyball, X,
} from 'lucide-react';
import { COMMON_RULES, SPORTS_RULES, type RuleSection } from '../data/sportsRules';
import {
  applyOverrides, searchRules, sportById,
  type RuleTab, type SectionOverrides,
} from '../lib/sportsRules';
import { loadRuleOverrides, saveRuleSection } from '../lib/sportsRulesStore';
import { getAdminSession } from '../lib/adminAuth';
import { useInAppBack } from '../hooks/useInAppBack';
import { CherryCluster } from '../components/Cherry';

// v24.39: အားကစား စည်းမျဉ်းများ — six sports, the association's rules
// (approved fixes applied) beside an original Burmese write-up of the
// international federation's rules, plus the common section.
// Bundled defaults render immediately and offline; admin edits arrive
// as Firestore overrides and merge over them. No horizontal scroll
// anywhere: tabs wrap, cards stack, long words break.

const ICONS: Record<string, typeof Trophy> = {
  'basketball-3x3': Volleyball,
  'table-tennis': CircleDot,
  taekwondo: Swords,
  badminton: Feather,
  chess: Crown,
  futsal: Goal,
};

export interface SportsRulesDeps {
  isAdmin?: boolean;
  loadOverrides?: (docId: string) => Promise<SectionOverrides>;
  saveSection?: (docId: string, key: string, title: string, body: string) => Promise<void>;
}

function useIsAdmin(forced?: boolean): boolean {
  const [session, setSession] = useState(() => getAdminSession());
  useEffect(() => {
    const h = () => setSession(getAdminSession());
    window.addEventListener('sssps_admin_auth_changed', h);
    return () => window.removeEventListener('sssps_admin_auth_changed', h);
  }, []);
  return forced ?? (session.isLoggedIn && session.role === 'admin');
}

function useOverrides(docId: string, load: (id: string) => Promise<SectionOverrides>) {
  const [overrides, setOverrides] = useState<SectionOverrides>({});
  useEffect(() => {
    let live = true;
    setOverrides({});
    load(docId).then((o) => { if (live) setOverrides(o); }).catch(() => {});
    return () => { live = false; };
  }, [docId, load]);
  return [overrides, setOverrides] as const;
}

function SectionBody({ body }: { body: string }) {
  return (
    <div className="space-y-2">
      {body.split('\n').filter((l) => l.trim()).map((line, i) =>
        line.startsWith('- ') ? (
          <p key={i} className="flex gap-2 text-sm leading-7 text-slate-700 break-words">
            <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-pink-400" />
            <span className="min-w-0">{line.slice(2)}</span>
          </p>
        ) : (
          <p key={i} className="text-sm leading-7 text-slate-700 break-words">{line.replace(/^## /, '')}</p>
        ),
      )}
    </div>
  );
}

function SectionCard({ section, docId, prefix, isAdmin, save, onSaved }: {
  section: RuleSection;
  docId: string;
  prefix: string;
  isAdmin: boolean;
  save: NonNullable<SportsRulesDeps['saveSection']>;
  onSaved: (key: string, title: string, body: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [title, setTitle] = useState(section.title);
  const [body, setBody] = useState(section.body);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const start = () => { setTitle(section.title); setBody(section.body); setError(''); setConfirming(false); setEditing(true); };
  const doSave = async () => {
    setBusy(true); setError('');
    try {
      const key = `${prefix}:${section.id}`;
      await save(docId, key, title.trim(), body.trim());
      onSaved(key, title.trim(), body.trim());
      setEditing(false); setConfirming(false);
    } catch {
      setError('သိမ်းမရပါ။ အင်တာနက်နှင့် အကောင့်ကို စစ်ပြီး ပြန်ကြိုးစားပါ။');
      setConfirming(false);
    } finally { setBusy(false); }
  };

  return (
    <section id={`rule-${prefix}-${section.id}`} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex items-start justify-between gap-2 border-b border-pink-100 pb-2">
        <h2 className="min-w-0 break-words text-base font-black text-sky-950">{section.title}</h2>
        {isAdmin && !editing && (
          <button type="button" onClick={start} data-rule-edit={`${prefix}:${section.id}`}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-sky-900 hover:bg-slate-100 cursor-pointer">
            <Pencil className="h-3.5 w-3.5" /> ပြင်ရန်
          </button>
        )}
      </div>
      {!editing ? <SectionBody body={section.body} /> : (
        <div className="space-y-3">
          <label className="block text-xs font-bold text-slate-500">ခေါင်းစဉ်
            <input value={title} onChange={(e) => setTitle(e.target.value)} data-rule-title
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900" />
          </label>
          <label className="block text-xs font-bold text-slate-500">စာသား — တစ်ကြောင်းလျှင် တစ်ချက်၊ "- " ဖြင့်စလျှင် အချက်ပြဖြစ်မည်
            <textarea value={body} onChange={(e) => setBody(e.target.value)} data-rule-body rows={12}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm leading-6 text-slate-900" />
          </label>
          {error && <p className="text-sm font-bold text-rose-700">{error}</p>}
          {!confirming ? (
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={!title.trim() || !body.trim()} onClick={() => setConfirming(true)} data-rule-save
                className="rounded-xl bg-sky-900 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40 cursor-pointer">သိမ်းရန်</button>
              <button type="button" onClick={() => setEditing(false)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 cursor-pointer"><X className="h-4 w-4" /> မလုပ်တော့ပါ</button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3">
              <p className="w-full text-sm font-bold text-amber-900">ဤအပိုင်းကို အခုပြင်ထားသည့်အတိုင်း သိမ်းမည်မှာ သေချာပါသလား။</p>
              <button type="button" disabled={busy} onClick={doSave} data-rule-confirm
                className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40 cursor-pointer">{busy ? 'သိမ်းနေသည်…' : 'သေချာပါသည်၊ သိမ်းပါ'}</button>
              <button type="button" onClick={() => setConfirming(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 cursor-pointer">ပြန်စစ်ဦးမည်</button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function Header({ title, sub }: { title: string; sub: string }) {
  const goBack = useInAppBack();
  return (
    <>
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <button onClick={goBack} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs font-bold text-sky-950 hover:bg-slate-100 sm:text-sm cursor-pointer">
          <ArrowLeft className="h-4 w-4 text-sky-800" /> နောက်သို့
        </button>
        <Link to="/sports/rules" className="text-xs font-semibold text-slate-600 hover:text-sky-800">စည်းမျဉ်းများ အားလုံး ➔</Link>
      </div>
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-900 to-sky-900 p-5 text-white shadow-lg sm:p-7">
        <CherryCluster className="absolute -top-2 -right-2 w-24 -scale-x-100 sm:w-36" />
        <div className="relative flex items-center gap-3">
          <BookOpen className="h-8 w-8 shrink-0 text-amber-400" />
          <h1 className="min-w-0 break-words text-2xl font-black sm:text-3xl">{title}</h1>
        </div>
        <p className="relative mt-2 max-w-3xl text-sm leading-6 text-emerald-100">{sub}</p>
      </div>
    </>
  );
}

export default function SportsRules(deps: SportsRulesDeps = {}) {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const isAdmin = useIsAdmin(deps.isAdmin);
  const load = deps.loadOverrides ?? loadRuleOverrides;
  const save = deps.saveSection ?? saveRuleSection;
  const [query, setQuery] = useState('');
  const hits = useMemo(() => searchRules(query), [query]);
  const sport = sportById(id);
  const docId = id === 'common' ? 'common' : sport ? sport.id : '';
  const [overrides, setOverrides] = useOverrides(docId || 'common', load);
  const tab: RuleTab = params.get('tab') === 'intl' ? 'intl' : 'local';

  useEffect(() => {
    if (!location.hash) return;
    const el = document.getElementById(location.hash.slice(1));
    if (el) el.scrollIntoView({ block: 'start' });
  }, [location.hash, tab, id]);

  const onSaved = (key: string, title: string, body: string) =>
    setOverrides((prev) => ({ ...prev, [key]: { title, body } }));

  // ---- list -------------------------------------------------------------
  if (!id) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-5 pb-10 xl:max-w-none">
        <Header title="အားကစား စည်းမျဉ်းများ"
          sub="တောင်ကြီးဇုန် ကိုယ်ပိုင်ကျောင်းပေါင်းစုံ အားကစားပြိုင်ပွဲ — အားကစား ၆ မျိုး၏ အသင်း စည်းမျဉ်းနှင့် နိုင်ငံတကာ စည်းမျဉ်းများ ဘေးချင်းယှဉ်၍ ဖတ်နိုင်ပါသည်။ (အတည်ပြုရန်) ဟု ရေးထားသော အချက်များသည် အတည်ပြုချက် စောင့်နေဆဲ ဖြစ်သည်။" />
        <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <Search className="h-5 w-5 shrink-0 text-sky-700" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} data-rule-search
            placeholder="စည်းမျဉ်းများထဲတွင် ရှာဖွေပါ — ဥပမာ shot clock၊ walkover၊ တံခွန်စိုက်…"
            className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none" />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="ရှာဖွေမှု ရှင်းရန်" className="cursor-pointer"><X className="h-4 w-4 text-slate-500" /></button>}
        </label>
        {query.trim() ? (
          <div className="space-y-2" data-rule-hits>
            <p className="text-sm font-bold text-slate-500">{hits.length} နေရာ တွေ့ပါသည်</p>
            {hits.map((h, i) => (
              <Link key={i}
                to={h.tab === 'common' ? `/sports/rules/common#rule-common-${h.sectionId}` : `/sports/rules/${h.sportId}?tab=${h.tab}#rule-${h.tab}-${h.sectionId}`}
                className="block min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-pink-300">
                <p className="text-xs font-black text-pink-700">{h.sportName} · {h.tab === 'intl' ? 'နိုင်ငံတကာ စည်းမျဉ်း' : h.tab === 'common' ? 'ဘုံ' : 'အသင်း စည်းမျဉ်း'}</p>
                <p className="mt-1 break-words font-bold text-sky-950">{h.title}</p>
                <p className="mt-1 break-words text-sm leading-6 text-slate-600">{h.snippet}</p>
              </Link>
            ))}
            {!hits.length && <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">မတွေ့ပါ။ အခြားစကားလုံးဖြင့် ရှာကြည့်ပါ။</p>}
          </div>
        ) : (
          <>
            <Link to="/sports/rules/common" className="flex min-w-0 items-center gap-3 rounded-2xl border border-pink-200 bg-pink-50 p-4 shadow-sm hover:border-pink-300 sm:p-5">
              <span className="shrink-0 rounded-2xl bg-white p-3 text-pink-700 ring-1 ring-pink-200"><Scale className="h-6 w-6" /></span>
              <span className="min-w-0">
                <span className="block break-words text-base font-black text-sky-950">ဘုံစည်းမျဉ်းများ — အားကစားအားလုံး</span>
                <span className="mt-0.5 block text-sm leading-6 text-slate-600">အသက် ဖြတ်ရက် ဇန်နဝါရီ ၁၊ တံခွန်စိုက် တွက်နည်း၊ ကန့်ကွက်ခြင်း၊ ဆေးအဖွဲ့နှင့် မိဘ သဘောတူညီချက်</span>
              </span>
            </Link>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {SPORTS_RULES.map((sp) => {
                const Icon = ICONS[sp.id] ?? Trophy;
                return (
                  <Link key={sp.id} to={`/sports/rules/${sp.id}`} data-rule-sport={sp.id}
                    className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-pink-300 sm:p-5">
                    <span className="inline-block rounded-2xl bg-sky-50 p-3 text-sky-800 ring-1 ring-sky-100"><Icon className="h-7 w-7" /></span>
                    <span className="mt-3 block break-words text-base font-black text-sky-950">{sp.name}</span>
                    <span className="mt-0.5 block text-xs font-black text-pink-700">{sp.federation}</span>
                    <span className="mt-1.5 block text-sm leading-6 text-slate-600">{sp.summary}</span>
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </div>
    );
  }

  // ---- common -----------------------------------------------------------
  if (id === 'common') {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-5 pb-10 xl:max-w-none">
        <Header title="ဘုံစည်းမျဉ်းများ" sub="အားကစား ၆ မျိုးလုံးနှင့် သက်ဆိုင်သော အချက်များ — အသက် ဖြတ်ရက်၊ တံခွန်စိုက် တွက်နည်း၊ ကန့်ကွက်ခြင်း၊ ဆေးအဖွဲ့၊ မိဘ သဘောတူညီချက်။" />
        <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-2">
          {applyOverrides(COMMON_RULES, 'common', overrides).map((section) => (
            <SectionCard key={section.id} section={section} docId="common" prefix="common" isAdmin={isAdmin} save={save} onSaved={onSaved} />
          ))}
        </div>
      </div>
    );
  }

  if (!sport) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-5 pb-10">
        <Header title="အားကစား စည်းမျဉ်းများ" sub="ဤအားကစားကို မတွေ့ပါ။" />
        <Link to="/sports/rules" className="inline-flex rounded-xl bg-sky-900 px-4 py-3 text-sm font-bold text-white">စည်းမျဉ်းများ အားလုံးသို့ ပြန်သွားရန်</Link>
      </div>
    );
  }

  // ---- one sport --------------------------------------------------------
  const sections = applyOverrides(tab === 'intl' ? sport.intl : sport.local, tab, overrides);
  const tabBtn = (value: RuleTab, label: string, Icon: typeof Trophy) => (
    <button type="button" data-rule-tab={value} onClick={() => setParams(value === 'intl' ? { tab: 'intl' } : {})}
      className={`inline-flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-black cursor-pointer sm:flex-none sm:px-5 ${tab === value ? 'bg-sky-900 text-white shadow-md' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'}`}>
      <Icon className="h-4 w-4 shrink-0" /> <span className="break-words">{label}</span>
    </button>
  );

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 pb-10 xl:max-w-none">
      <Header title={sport.name} sub={`${sport.summary} · ${sport.federation}`} />
      <div className="flex flex-wrap gap-2">
        {tabBtn('local', 'အသင်း စည်းမျဉ်း', Trophy)}
        {tabBtn('intl', 'နိုင်ငံတကာ စည်းမျဉ်း', Globe)}
        <Link to="/sports/rules/common" className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-pink-200 bg-pink-50 px-4 py-3 text-sm font-black text-pink-800 sm:w-auto">
          <Scale className="h-4 w-4 shrink-0" /> ဘုံစည်းမျဉ်းများ
        </Link>
      </div>
      {tab === 'intl' && (
        <div className="min-w-0 rounded-2xl border border-sky-200 bg-sky-50 p-4">
          <p className="text-sm leading-6 text-slate-700">
            အောက်ပါတို့သည် {sport.federation} စည်းမျဉ်း၏ အချက်အလက်များကို မိမိတို့စကားဖြင့် မြန်မာလို ရေးသားထားခြင်း ဖြစ်သည်။ တရားဝင် စာသားအပြည့်အစုံကို အဖွဲ့ချုပ်၏ မူရင်းစာရွက်တွင် ဖတ်နိုင်ပါသည်။
          </p>
          <a href={sport.sourceUrl} target="_blank" rel="noopener noreferrer" data-rule-source
            className="mt-2 inline-flex max-w-full items-center gap-1.5 break-words text-sm font-black text-sky-900 underline">
            <ExternalLink className="h-4 w-4 shrink-0" /> {sport.sourceLabel}
          </a>
        </div>
      )}
      <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-2">
        {sections.map((section) => (
          <SectionCard key={`${tab}-${section.id}`} section={section} docId={sport.id} prefix={tab} isAdmin={isAdmin} save={save} onSaved={onSaved} />
        ))}
      </div>
      <nav className="flex flex-wrap gap-2" aria-label="အခြား အားကစားများ">
        {SPORTS_RULES.filter((sp) => sp.id !== sport.id).map((sp) => (
          <Link key={sp.id} to={`/sports/rules/${sp.id}`} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-sky-900 hover:bg-slate-100">{sp.name}</Link>
        ))}
      </nav>
    </div>
  );
}
