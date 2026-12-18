import React, { useState, useEffect, useRef, useMemo, useDeferredValue } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, School, GraduationCap, FileText, Building2, X, Command, CornerDownLeft, Scale, CalendarDays, FolderOpen, Images, Trophy, UserCheck, Globe2 } from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useData } from '../context/DataContext';
import {
  announcementSearchFields,
  associationSearchFields,
  athleteSearchFields,
  documentSearchFields,
  eventSearchFields,
  gallerySearchFields,
  matchesUniversalQuery,
  schoolMatchesQuery,
  sportsEventSearchFields,
} from '../lib/universalSearch';
import type { Athlete, DocumentItem, EventItem, Gallery, SportsEvent } from '../types';
import type { EducationLaw } from '../data/educationLaws';
import type { NationwideSchool } from '../lib/nationwide';
import type { PrivateCollege } from '../data/privateColleges';

// v24.38: the header search is UNIVERSAL (user order). It used to scan
// school name + founder, announcement title and association name only,
// so a phone number, a township, a law, a document or a nationwide
// school found nothing. Now every public field of everything a person
// can see in this app is searchable as they type (the allowlists and
// the privacy exclusions live in src/lib/universalSearch.ts):
// member schools, the nationwide list, announcements, associations,
// education laws, events, documents, photos, sports and athletes.
// Chat is searched inside the chat room itself, where the loaded
// messages are — this box never reads the whole messages collection.
//
// Cost control: schools/announcements/associations are already in the
// data context. The rest is read ONCE, the first time the box is
// opened — laws and the nationwide dataset by dynamic import (they
// stay out of the main chunk and are precached, so they work offline),
// the public Firestore collections with one getDocs each (warmed into
// the persistent cache by the v24.37 prefetch, so offline they answer
// from the phone; a collection that cannot be read is simply absent,
// never an error over the whole search). No new data exposure: every
// collection here is `allow read: if true` and already shown on a
// public page.
interface ExtraData {
  laws: EducationLaw[];
  nationwide: NationwideSchool[];
  colleges: PrivateCollege[];
  events: EventItem[];
  documents: DocumentItem[];
  photos: Gallery[];
  sports: SportsEvent[];
  athletes: Athlete[];
}

const EMPTY_EXTRA: ExtraData = { laws: [], nationwide: [], colleges: [], events: [], documents: [], photos: [], sports: [], athletes: [] };

async function loadExtra(apply: (patch: Partial<ExtraData>) => void): Promise<void> {
  // Incremental on purpose: laws and the nationwide list are on the
  // phone already and must appear at once, never wait behind a slow
  // Firestore read; each collection lands as it arrives.
  const read = async <T,>(name: string): Promise<T[]> => {
    try {
      const snap = await getDocs(collection(db, name));
      return snap.docs.map((d) => ({ id: d.id, ...d.data() } as T));
    } catch {
      return [];
    }
  };
  const n = new Date();
  const today = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
  await Promise.all([
    import('../data/privateColleges').then((m) => apply({ colleges: m.PRIVATE_COLLEGES })).catch(() => {}),
    import('../data/educationLaws').then((m) => apply({ laws: m.EDUCATION_LAWS })).catch(() => {}),
    Promise.all([import('../data/nationwideSchools'), import('../lib/nationwide')])
      .then(([d, l]) => apply({
        nationwide: l.decodeNationwideRows(
          d.NATIONWIDE_ROWS, d.NATIONWIDE_CURRICULA, d.NATIONWIDE_STATUSES,
          d.NATIONWIDE_ROW_SOURCES, d.NATIONWIDE_REGIONS, d.NATIONWIDE_TOWNSHIPS,
          d.NATIONWIDE_LEVELS, d.NATIONWIDE_GRADES,
        ),
      }))
      .catch(() => {}),
    // The events page shows active, not-yet-past events — search must
    // not offer a row that page would then hide.
    read<EventItem>('events').then((events) => apply({
      events: events.filter((e) => e.isActive !== false).filter((e) => !e.date || e.date >= today),
    })),
    read<DocumentItem>('documents').then((documents) => apply({ documents })),
    read<Gallery>('gallery').then((photos) => apply({ photos })),
    read<SportsEvent>('sports_events').then((sports) => apply({ sports })),
    read<Athlete>('athletes').then((athletes) => apply({ athletes })),
  ]);
}

interface ResultRow { key: string; title: string; sub: string; path: string }
interface ResultGroup { label: string; icon: React.ReactNode; rows: ResultRow[] }

export default function GlobalSearch() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { schools, announcements, associations } = useData();
  const [extra, setExtra] = useState<ExtraData>(EMPTY_EXTRA);
  const [extraState, setExtraState] = useState<'idle' | 'loading' | 'done'>('idle');

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsOpen((open) => !open);
      }
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      document.body.style.overflow = 'hidden';
      if (extraState === 'idle') {
        setExtraState('loading');
        loadExtra((patch) => setExtra((prev) => ({ ...prev, ...patch })))
          .then(() => setExtraState('done'))
          .catch(() => setExtraState('done'));
      }
    } else {
      document.body.style.overflow = 'unset';
      setQuery('');
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen, extraState]);

  // v24.19 (F9) kept: no scan while closed, deferred query while typing.
  const deferredQuery = useDeferredValue(query);
  const groups = useMemo<ResultGroup[]>(() => {
    const q = deferredQuery.trim();
    if (!isOpen || !q) return [];
    const enc = encodeURIComponent;
    const icon = (node: React.ReactNode) => node;
    const all: ResultGroup[] = [
      {
        label: 'ရှမ်း (တောင်) ကျောင်းစာရင်း',
        icon: icon(<School className="w-4 h-4" />),
        rows: schools.filter((s) => schoolMatchesQuery(s, q)).slice(0, 6).map((s) => ({
          key: s.id, title: s.name,
          sub: [s.level, s.township, s.zone].filter(Boolean).join(' • '),
          path: `/schools/${s.id}`,
        })),
      },
      {
        label: 'နိုင်ငံတစ်ဝန်း ကျောင်းစာရင်း',
        icon: icon(<Globe2 className="w-4 h-4" />),
        rows: extra.nationwide
          .filter((s) => matchesUniversalQuery([s.name, s.address, s.township, s.region, s.level, s.grades, s.note, s.status, s.curriculum, s.serial, s.serialPrinted, s.source], q))
          .slice(0, 6).map((s, i) => ({
            key: `${s.curriculum}-${s.serial}-${i}`, title: s.name,
            sub: [s.township, s.region, s.level, s.closed ? s.status : ''].filter(Boolean).join(' • '),
            path: `/nationwide-schools?search=${enc(s.name)}&curriculum=${enc(s.curriculum)}&tab=${s.closed ? 'closed' : 'approved'}`,
          })),
      },
      {
        label: 'ပုဂ္ဂလိကကောလိပ်များ',
        icon: icon(<GraduationCap className="w-4 h-4" />),
        rows: extra.colleges
          .filter((c) => matchesUniversalQuery([c.name, c.address, c.serial, c.period], q))
          .slice(0, 6).map((c) => ({
            key: `college-${c.serial}`, title: c.name,
            sub: c.address,
            path: `/nationwide-schools?tab=colleges&search=${enc(c.name)}`, // v24.42: colleges tab
          })),
      },
      {
        label: 'ကြေညာချက်များ',
        icon: icon(<FileText className="w-4 h-4" />),
        rows: announcements.filter((a) => matchesUniversalQuery(announcementSearchFields(a), q)).slice(0, 4).map((a) => ({
          key: a.id, title: a.title, sub: a.eventDate || a.category || '', path: `/announcements/${a.id}`,
        })),
      },
      {
        label: 'အသင်းများ',
        icon: icon(<Building2 className="w-4 h-4" />),
        rows: associations.filter((a) => matchesUniversalQuery(associationSearchFields(a), q)).slice(0, 4).map((a) => ({
          key: a.id, title: a.name, sub: a.township || '', path: `/associations?search=${enc(a.name)}`,
        })),
      },
      {
        label: 'ပညာရေးဥပဒေများ',
        icon: icon(<Scale className="w-4 h-4" />),
        rows: extra.laws
          .filter((l) => matchesUniversalQuery([l.titleMy, l.titleEn, l.year, l.lawNumber, l.enactedMy, l.amendedMy, l.category, l.summaryMy, l.sourceLabelMy, l.extraLabelMy], q))
          .slice(0, 4).map((l) => ({
            key: l.id, title: l.titleMy, sub: [l.category, String(l.year)].filter(Boolean).join(' • '),
            path: `/education-laws?search=${enc(l.titleMy)}`,
          })),
      },
      {
        label: 'ပွဲနှင့် အခမ်းအနားများ',
        icon: icon(<CalendarDays className="w-4 h-4" />),
        rows: extra.events.filter((e) => matchesUniversalQuery(eventSearchFields(e), q)).slice(0, 4).map((e) => ({
          key: e.id, title: e.title, sub: [e.date, e.location].filter(Boolean).join(' • '), path: `/events?search=${enc(e.title)}`,
        })),
      },
      {
        label: 'စာရွက်စာတမ်းများ',
        icon: icon(<FolderOpen className="w-4 h-4" />),
        rows: extra.documents.filter((d) => matchesUniversalQuery(documentSearchFields(d), q)).slice(0, 4).map((d) => ({
          key: d.id, title: d.title, sub: d.category || '', path: `/documents?search=${enc(d.title)}`,
        })),
      },
      {
        label: 'ဓာတ်ပုံများ',
        icon: icon(<Images className="w-4 h-4" />),
        rows: extra.photos.filter((p) => matchesUniversalQuery(gallerySearchFields(p), q)).slice(0, 4).map((p) => ({
          key: p.id, title: p.title || p.album || 'ဓာတ်ပုံ', sub: p.album || '',
          path: `/gallery?search=${enc(p.title || p.album || '')}`,
        })),
      },
      {
        label: 'အားကစားပွဲစဉ်များ',
        icon: icon(<Trophy className="w-4 h-4" />),
        rows: extra.sports.filter((e) => matchesUniversalQuery(sportsEventSearchFields(e), q)).slice(0, 4).map((e) => ({
          key: e.id, title: e.title, sub: [e.sportType, e.location].filter(Boolean).join(' • '), path: `/sports?search=${enc(e.title)}`,
        })),
      },
      {
        label: 'အားကစားသမားများ',
        icon: icon(<UserCheck className="w-4 h-4" />),
        rows: extra.athletes.filter((a) => matchesUniversalQuery(athleteSearchFields(a), q)).slice(0, 4).map((a) => ({
          key: a.id, title: a.name, sub: [a.school, a.grade].filter(Boolean).join(' • '), path: `/sports?search=${enc(a.name)}`,
        })),
      },
    ];
    return all.filter((g) => g.rows.length > 0);
  }, [isOpen, deferredQuery, schools, announcements, associations, extra]);

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        aria-label="ရှာဖွေရန်" className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-500 transition-colors text-sm"
      >
        <Search className="w-4 h-4" />
        <span className="hidden sm:block w-16 text-left">ရှာဖွေရန်...</span>
        <kbd className="pointer-events-none hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border bg-white px-1.5 font-mono text-xs font-medium text-slate-400">
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>
    );
  }

  const q = deferredQuery.trim();
  const handleNavigate = (path: string) => {
    setIsOpen(false);
    navigate(path);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[10vh] p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in">
      <div className="absolute inset-0" onClick={() => setIsOpen(false)} />

      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="flex items-center px-4 py-3 border-b border-slate-100">
          <Search className="w-5 h-5 text-sky-600 mr-3 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="အမည်၊ ဖုန်းနံပါတ်၊ မြို့နယ်၊ ဥပဒေ — ဘာရိုက်ရိုက် ရှာဖွေပါ..."
            aria-label="အားလုံး ရှာဖွေရန်"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 min-w-0 bg-transparent text-slate-900 outline-none placeholder:text-slate-400 text-base"
          />
          <button onClick={() => setIsOpen(false)} aria-label="ပိတ်ရန်" className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 ml-2">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {!q ? (
            <div className="py-14 text-center text-slate-500 flex flex-col items-center gap-2">
              <Command className="w-8 h-8 text-slate-300" />
              <p className="text-sm font-medium">ရှာဖွေလိုသော အကြောင်းအရာကို ရိုက်ထည့်ပါ</p>
              <p className="text-xs text-slate-400">(ကျောင်း၊ တာဝန်ခံ၊ ဖုန်းနံပါတ်၊ ဥပဒေ၊ ပွဲ၊ စာရွက်စာတမ်း — အားလုံး ရှာနိုင်ပါသည်)</p>
            </div>
          ) : groups.length === 0 ? (
            <div className="py-14 text-center text-slate-500">
              <p className="text-sm font-medium">{extraState === 'loading' ? 'ဖတ်နေသည်…' : 'ရှာဖွေမှုနှင့် ကိုက်ညီသော ရလဒ် မတွေ့ရှိပါ'}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {groups.map((group) => (
                <div key={group.label}>
                  <h3 className="px-3 py-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider">{group.label}</h3>
                  {group.rows.map((row) => (
                    <div
                      key={row.key}
                      onClick={() => handleNavigate(row.path)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-sky-50 cursor-pointer transition group"
                    >
                      <div className="p-2 rounded-lg bg-sky-100 text-sky-700 group-hover:bg-sky-200 shrink-0">{group.icon}</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">{row.title}</p>
                        {row.sub && <p className="text-xs text-slate-500 truncate">{row.sub}</p>}
                      </div>
                      <CornerDownLeft className="w-4 h-4 text-slate-300 opacity-0 group-hover:opacity-100 transition" />
                    </div>
                  ))}
                </div>
              ))}
              {extraState === 'loading' && (
                <p className="px-3 pb-2 text-xs text-slate-400">ကျန်အချက်အလက်များ ဖတ်နေသည်…</p>
              )}
            </div>
          )}
        </div>

        <div className="bg-slate-50 border-t border-slate-100 px-4 py-2 flex items-center justify-between text-sm text-slate-500">
          <span className="text-slate-400">ရိုက်ထည့်ပြီး ရွေးချယ်ပါ</span>
          <span className="flex items-center gap-1"><kbd className="bg-white border border-slate-200 rounded px-1">Esc</kbd> ပိတ်ရန်</span>
        </div>
      </div>
    </div>
  );
}
