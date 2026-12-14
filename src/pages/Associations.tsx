import { useState, useMemo, useEffect, useDeferredValue } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Association, CommitteeMember } from '../types';
import { useData } from '../context/DataContext';
import { Building2, Users, Phone, MapPin, Search, Mail, Send, Award, School as SchoolIcon, ArrowLeft } from 'lucide-react';
import SortSelect from '../components/ui/SortSelect';
import { cleanDialNumber } from '../lib/phoneUtils';
import { cloudinaryThumbUrl } from '../lib/cloudinary';
import { useInAppBack } from '../hooks/useInAppBack';

export default function Associations() {
  const goBack = useInAppBack();
  const { associations, loading } = useData();
  // v24.13 P3: GlobalSearch links here with ?search=<name> — read it as the
  // initial search (same pattern as Admin ?tab=).
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [selectedTownship, setSelectedTownship] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name_asc' | 'name_desc'>('name_asc');
  // v24.15 P26: the card GlobalSearch pointed at — scrolled to + highlighted.
  const [highlightId, setHighlightId] = useState<string | null>(null);
  // v24.16 (E-A2): logos / member photos that fail to load show a
  // replacement icon instead of a broken-image icon.
  const [brokenLogos, setBrokenLogos] = useState<Set<string>>(new Set());
  const [brokenMemberPhotos, setBrokenMemberPhotos] = useState<Set<string>>(new Set());
  useEffect(() => {
    const s = searchParams.get('search');
    if (s !== null) {
      if (s !== searchQuery) setSearchQuery(s);
      // v24.15 P26: a new ?search= resets the township filter, or the
      // target card could be filtered out of view.
      if (selectedTownship !== 'all') setSelectedTownship('all');
    } else if (searchQuery !== '') {
      // v24.15 P26: navigating here WITHOUT ?search= clears a previous search.
      setSearchQuery('');
      setHighlightId(null);
    }
  }, [searchParams]);

  // Extract unique townships for filtering
  const townships = useMemo(() => {
    const set = new Set<string>();
    associations.forEach(a => {
      if (a.township && a.township.trim()) {
        set.add(a.township.trim());
      }
    });
    // v24.16 (E-A3): townships in Myanmar alphabetical order.
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'my'));
  }, [associations]);

  // v24.19 (F14): filter on the deferred query; the input stays
  // bound to the raw query and the URL sync below still uses it.
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const filteredAssociations = useMemo(() => {
    return associations.filter(a => {
      const matchTownship = selectedTownship === 'all' || a.township === selectedTownship;
      const q = deferredSearchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        (a.name || '').toLowerCase().includes(q) ||
        (a.township && a.township.toLowerCase().includes(q)) ||
        (a.members && a.members.some(m => (m.name || '').toLowerCase().includes(q) || (m.role || '').toLowerCase().includes(q)));

      return matchTownship && matchSearch;
    }).sort((a, b) => {
      if (sortBy === 'name_asc') return (a.name || '').localeCompare(b.name || '', 'my');
      if (sortBy === 'name_desc') return (b.name || '').localeCompare(a.name || '', 'my');
      return 0;
    });
  }, [associations, selectedTownship, deferredSearchQuery, sortBy]);

  // v24.15 P26: after a GlobalSearch navigation, scroll to the first
  // matched card and highlight it.
  useEffect(() => {
    if (searchParams.get('search') === null || filteredAssociations.length === 0) return;
    const target = filteredAssociations[0];
    setHighlightId(target.id);
    // Wait a tick for the card to render, then scroll it into view.
    const t = window.setTimeout(() => {
      document.getElementById(`assoc-${target.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
    return () => window.clearTimeout(t);
  }, [filteredAssociations, searchParams]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Action Bar with Back Button */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <button
          type="button"
          onClick={goBack}
          className="inline-flex items-center gap-1.5 px-3 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-sky-950 font-bold text-xs sm:text-sm transition cursor-pointer shadow-2xs"
          title="နောက်သို့"
        >
          <ArrowLeft className="w-4 h-4 text-sky-800" />
          <span>နောက်သို့</span>
        </button>

        <Link
          to="/"
          className="text-xs font-semibold text-slate-600 hover:text-sky-800 px-2.5 py-1 rounded-lg hover:bg-slate-100 transition"
        >
          ပင်မစာမျက်နှာ ➔
        </Link>
      </div>

      {/* Page Header */}
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-3xl font-extrabold text-sky-950 flex items-center gap-3">
          <Building2 className="w-8 h-8 text-sky-600" />
          အသင်းများနှင့် အမှုဆောင်အဖွဲ့ဝင်များ <span className="text-lg font-normal text-slate-500">(Associations & EC Members)</span>
        </h2>
        <p className="text-slate-600 mt-2 text-sm sm:text-base">
          ရှမ်းပြည်နယ် (တောင်ပိုင်း) ကိုယ်ပိုင်ကျောင်းများအသင်း ဗဟိုနှင့် မြို့နယ်အသင်းများ၏ အမှုဆောင်အဖွဲ့ဝင်များ အချက်အလက်
        </p>
      </div>

      {/* Search & Township Filter */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="အသင်းအမည်၊ မြို့နယ် (သို့) အမှုဆောင်အဖွဲ့ဝင် အမည်ဖြင့် ရှာရန်..."
            aria-label="အသင်းအမည်၊ မြို့နယ် သို့မဟုတ် အမှုဆောင်အဖွဲ့ဝင် အမည်ဖြင့် ရှာရန်"
            className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-hidden text-sm sm:text-base"
          />
        </div>
        <div className="mt-3">
          <SortSelect
            value={sortBy}
            onChange={(val) => setSortBy(val as any)}
            options={[
              { value: 'name_asc', label: 'အသင်းအမည် (က မှ အ)' },
              { value: 'name_desc', label: 'အသင်းအမည် (အ မှ က)' }
            ]}
          />
        </div>

        {townships.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-semibold text-slate-500 mr-1">မြို့နယ်အလိုက်:</span>
            <button
              onClick={() => setSelectedTownship('all')}
              type="button"
              className={`px-3.5 py-2.5 rounded-full text-sm font-medium border transition cursor-pointer ${
                selectedTownship === 'all'
                  ? 'bg-sky-900 text-white border-sky-900 shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              အားလုံး
            </button>
            {townships.map(t => (
              <button
                key={t}
                onClick={() => setSelectedTownship(t)}
                type="button"
                className={`px-3.5 py-2.5 rounded-full text-sm font-medium border transition cursor-pointer ${
                  selectedTownship === t
                    ? 'bg-sky-900 text-white border-sky-900 shadow-xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Associations List */}
      {loading ? (
        <div className="space-y-6">
          {[1, 2].map(i => (
            <div key={i} className="bg-white p-8 rounded-2xl border border-slate-200 animate-pulse space-y-4">
              <div className="h-7 bg-slate-200 rounded-md w-1/3"></div>
              <div className="h-4 bg-slate-100 rounded-md w-1/2"></div>
              <div className="grid grid-cols-2 gap-4 pt-4">
                <div className="h-20 bg-slate-100 rounded-xl"></div>
                <div className="h-20 bg-slate-100 rounded-xl"></div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredAssociations.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto" />
          <p className="text-slate-600 font-semibold text-lg">ဒေတာ မရှိသေးပါ (No associations found)</p>
          <p className="text-slate-500 text-sm">
            {searchQuery || selectedTownship !== 'all'
              ? 'ရှာဖွေမှုနှင့် ကိုက်ညီသော အသင်း သို့မဟုတ် အမှုဆောင် မတွေ့ရှိပါ။'
              : 'လက်ရှိအချိန်တွင် အသင်းများနှင့် အမှုဆောင်အဖွဲ့ဝင်များ ထည့်သွင်းထားခြင်း မရှိသေးပါ။'}
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {filteredAssociations.map(assoc => (
            <article
              key={assoc.id}
              id={`assoc-${assoc.id}`}
              className={`bg-white rounded-2xl border shadow-xs overflow-hidden transition hover:border-sky-300 scroll-mt-24 ${highlightId === assoc.id ? 'border-amber-400 ring-2 ring-amber-400' : 'border-slate-200'}`}
            >
              {/* Association Banner / Header */}
              <div className="p-6 sm:p-8 bg-gradient-to-r from-sky-50/70 to-slate-50 border-b border-slate-200/80">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3 sm:gap-4 min-w-0">
                    {assoc.logoUrl && !brokenLogos.has(assoc.id) ? (
                      <img
                        src={cloudinaryThumbUrl(assoc.logoUrl, 128)}
                        alt={assoc.name}
                        loading="lazy"
                        decoding="async"
                        width={64}
                        height={64}
                        onError={() => setBrokenLogos(prev => new Set(prev).add(assoc.id))}
                        className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border border-slate-200 bg-white p-1 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-sky-900 text-white flex items-center justify-center shrink-0 shadow-sm">
                        <Building2 className="w-7 h-7 sm:w-8 sm:h-8" />
                      </div>
                    )}
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-xl sm:text-2xl font-bold text-sky-950 break-words">{assoc.name}</h3>
                        {assoc.township && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-800 border border-sky-200 shrink-0">
                            {assoc.township}
                          </span>
                        )}
                      </div>
                      {assoc.description && (
                        <p className="text-sm text-slate-600 break-words">{assoc.description}</p>
                      )}
                    </div>
                  </div>

                  {/* Association Contacts */}
                  <div className="space-y-1.5 text-xs text-slate-600 sm:text-right shrink-0 max-w-full overflow-hidden">
                    {assoc.phone && (
                      <div className="flex items-center sm:justify-end gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <a href={`tel:${cleanDialNumber(assoc.phone)}`} className="hover:text-sky-800 font-medium break-all">
                          {assoc.phone}
                        </a>
                      </div>
                    )}
                    {assoc.email && (
                      <div className="flex items-center sm:justify-end gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <a href={`mailto:${assoc.email}`} className="hover:text-sky-800 break-all">
                          {assoc.email}
                        </a>
                      </div>
                    )}
                    {assoc.address && (
                      <div className="flex items-center sm:justify-end gap-1.5 text-slate-500">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="break-words">{assoc.address}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Executive Committee Members Section */}
              <div className="p-5 sm:p-8 space-y-4">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-base sm:text-lg border-b border-slate-100 pb-3">
                  <Award className="w-5 h-5 text-amber-600 shrink-0" />
                  <span className="break-words">အမှုဆောင်အဖွဲ့ဝင်များ (Executive Committee)</span>
                  <span className="text-xs font-normal text-slate-500 shrink-0 ml-1">
                    ({assoc.members ? assoc.members.length : 0} ဦး)
                  </span>
                </div>

                {!assoc.members || assoc.members.length === 0 ? (
                  <p className="text-slate-500 text-sm italic py-2">
                    အမှုဆောင်အဖွဲ့ဝင် စာရင်း ထည့်သွင်းထားခြင်း မရှိသေးပါ။
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
                    {assoc.members.map((member: CommitteeMember, mIdx: number) => (
                      <div
                        key={mIdx}
                        className="bg-slate-50/80 p-4 rounded-xl border border-slate-200/90 hover:border-sky-300 hover:bg-white transition space-y-2.5 min-w-0"
                      >
                        <div className="flex items-start justify-between gap-2 min-w-0">
                          <div className="min-w-0">
                            <span className="inline-block px-2.5 py-0.5 rounded-md text-xs font-bold bg-amber-100 text-amber-900 border border-amber-200">
                              {member.role || 'အဖွဲ့ဝင်'}
                            </span>
                            <h4 className="font-bold text-slate-900 text-base mt-1.5 break-words">
                              {member.name}
                            </h4>
                          </div>
                          {member.photoUrl && !brokenMemberPhotos.has(`${assoc.id}-${mIdx}`) ? (
                            <img
                              src={cloudinaryThumbUrl(member.photoUrl, 96)}
                              alt={member.name}
                              loading="lazy"
                              decoding="async"
                              width={48}
                              height={48}
                              onError={() => setBrokenMemberPhotos(prev => new Set(prev).add(`${assoc.id}-${mIdx}`))}
                              className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-slate-200 text-slate-500 flex items-center justify-center shrink-0">
                              <Users className="w-5 h-5" />
                            </div>
                          )}
                        </div>

                        {member.school && (
                          <p className="text-xs text-slate-700 flex items-start gap-1.5 min-w-0 font-medium">
                            <SchoolIcon className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                            <span className="break-words leading-snug">{member.school}</span>
                          </p>
                        )}

                        {member.phone && (
                          <div className="pt-1 flex items-center justify-between text-xs border-t border-slate-200/60 min-w-0 gap-2">
                            <a
                              href={`tel:${cleanDialNumber(member.phone)}`}
                              className="text-sky-700 font-semibold hover:underline inline-flex items-center gap-1 break-all"
                            >
                              <Phone className="w-3 h-3 shrink-0" /> {member.phone}
                            </a>
                            <div className="flex items-center gap-1.5 text-slate-400 shrink-0">
                              {member.viber && (
                                <a
                                  href={`viber://chat?number=${cleanDialNumber(member.viber)}`}
                                  className="inline-flex items-center px-2.5 py-2.5 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 text-xs font-bold hover:bg-purple-100"
                                  title={`Viber: ${member.viber}`}
                                >
                                  Viber
                                </a>
                              )}
                              {member.telegram && (
                                <a
                                  href={`https://t.me/${member.telegram.replace('@', '')}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-sky-500 hover:text-sky-700"
                                  title={`Telegram: ${member.telegram}`}
                                >
                                  <Send className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
