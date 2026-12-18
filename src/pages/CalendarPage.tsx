import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { EventItem } from '../types';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, MapPin, Clock, LayoutList, CalendarDays } from 'lucide-react';
import { ZONE_FILTER_OPTIONS, isSchoolInZone } from '../constants';
import { MYANMAR_MONTHS, formatMyanmarDate, parseStoredDate } from '../lib/myanmarDate';
import { cloudinaryThumbUrl } from '../lib/cloudinary';
import { toMyanmarDigits } from '../lib/myanmarDigits';

export default function CalendarPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  // v24.16 (C11): re-subscribe the listener on retry.
  const [retryKey, setRetryKey] = useState(0);
  
  const [zoneFilter, setZoneFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'month' | 'range'>('month');
  
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'events'), (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as EventItem));
      setEvents(data);
      setLoading(false);
    }, (err) => {
      // v24.6: without this a denied/failed read looked like "no events"
      console.error('Calendar listener error:', err);
      setLoadError(true);
      setLoading(false);
    });
    return () => unsub();
  }, [retryKey]);

  const filteredEvents = useMemo(() => {
    return events.filter(e => {
      if (e.isActive === false) return false;
      // v24.6: a zone-less event applies to all zones — it used to be hidden
      // under every specific zone filter and wrongly shown under "အခြား"
      if (e.zone && !isSchoolInZone(e.zone, zoneFilter)) return false;
      // v24.15 P25: the admin form stamps eventType ('general' by default,
      // selectable in the form) — a missing eventType only happens on
      // legacy docs, so treat it as 'general' here.
      if (typeFilter !== 'all' && (e.eventType || 'general') !== typeFilter) return false;
      return true;
    });
  }, [events, zoneFilter, typeFilter]);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  // v24.16 follow-up (N-1): the label follows the VIEWED month, not today
  // — browsing June 2027 while the current year is 2026–2027 showed the
  // wrong year. Same June-start rule as getCurrentAcademicYear (there is
  // no getAcademicYearForDate helper in academicYear.ts — computed inline
  // from the viewed year/month).
  const viewedYearStart = month >= 5 ? year : year - 1;
  const viewedAcademicYear = toMyanmarDigits(`${viewedYearStart}-${viewedYearStart + 1}`);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  const prevMonth = () => setCurrentMonth(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentMonth(new Date(year, month + 1, 1));

  const formatDate = (y: number, m: number, d: number) => {
    return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  };

  const todayStr = formatDate(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());

  // v24.19 (F6): date-keyed index built once per filteredEvents change —
  // a render (e.g. month navigation, which only changes currentMonth)
  // no longer rescans all events once per calendar cell. Order within a
  // day is the filteredEvents order, as the old per-cell filter gave.
  const eventsByDate = useMemo(() => {
    const map = new Map<string, EventItem[]>();
    filteredEvents.forEach((e) => {
      if (!e.date) return;
      const arr = map.get(e.date);
      if (arr) arr.push(e);
      else map.set(e.date, [e]);
    });
    return map;
  }, [filteredEvents]);

  const getEventsForDate = (dateStr: string) => {
    return eventsByDate.get(dateStr) ?? [];
  };

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let i = 1; i <= daysInMonth; i++) cells.push(i);

  const selectedEvents = selectedDate ? getEventsForDate(selectedDate) : [];

  const rangeEvents = useMemo(() => {
    if (!startDate || !endDate) return [];
    return [...filteredEvents]
      .filter(e => e.date >= startDate && e.date <= endDate)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredEvents, startDate, endDate]);

  // v24.16 (C3): events with no date vanish from the calendar entirely —
  // list them separately below instead of silently dropping them.
  const datelessEvents = useMemo(() => filteredEvents.filter(e => !e.date), [filteredEvents]);

  // v24.16 (C4): an end date before the start date is a user error, not
  // "no events in this period".
  const rangeInvalid = !!startDate && !!endDate && endDate < startDate;

  // v24.16 (C8): jump back to the current month (and select today).
  const goToToday = () => {
    const n = new Date();
    setCurrentMonth(new Date(n.getFullYear(), n.getMonth(), 1));
    setSelectedDate(formatDate(n.getFullYear(), n.getMonth(), n.getDate()));
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10 xl:max-w-none">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200 gap-2">
        <h2 className="text-xl font-extrabold text-sky-950 flex items-center gap-2">
          <CalendarIcon className="w-6 h-6 text-sky-600" /> ပွဲနှင့် အခမ်းအနား ပြက္ခဒိန်
        </h2>
        <Link to="/" className="text-xs font-semibold text-slate-600 hover:text-sky-800">ပင်မစာမျက်နှာ ➔</Link>
      </div>

      {/* v24.36: two compact rows on a phone — both dropdowns side by
          side, then clear + view toggle (was wrapped selects + a row). */}
      <div className="bg-white p-2.5 sm:p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-2">
        <div className="grid grid-cols-2 gap-2 lg:flex lg:items-center">
          <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="w-full min-w-0 min-h-[42px] px-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none cursor-pointer">
            <option value="all">အမျိုးအစား အားလုံး</option>
            <option value="festival">ပွဲ/အခမ်းအနား</option>
            <option value="school_activity">ကျောင်း လှုပ်ရှားမှု</option>
            <option value="sport">အားကစား</option>
            <option value="general">အထွေထွေ</option>
          </select>
          <select value={zoneFilter} onChange={e => setZoneFilter(e.target.value)} className="w-full min-w-0 min-h-[42px] px-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none cursor-pointer">
            {ZONE_FILTER_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center justify-between gap-2">
          {/* v24.16 (C7): clearing filters also clears the range dates. */}
          <button onClick={() => { setTypeFilter('all'); setZoneFilter('all'); setCurrentMonth(new Date()); setSelectedDate(null); setStartDate(''); setEndDate(''); }} className="px-3 min-h-[42px] whitespace-nowrap text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 cursor-pointer">Filter ရှင်းမည်</button>
        <div className="flex bg-slate-100 p-1 rounded-xl">
          <button onClick={() => setViewMode('month')} className={`px-2 sm:px-3 min-h-[40px] rounded-lg text-[11px] sm:text-xs font-bold flex items-center gap-1 whitespace-nowrap transition cursor-pointer ${viewMode === 'month' ? 'bg-white text-sky-900 shadow-sm' : 'text-slate-500'}`}>
            <CalendarDays className="w-3.5 h-3.5" /> လအလိုက်
          </button>
          <button onClick={() => setViewMode('range')} className={`px-2 sm:px-3 min-h-[40px] rounded-lg text-[11px] sm:text-xs font-bold flex items-center gap-1 whitespace-nowrap transition cursor-pointer ${viewMode === 'range' ? 'bg-white text-sky-900 shadow-sm' : 'text-slate-500'}`}>
            <LayoutList className="w-3.5 h-3.5" /> ရက်အပိုင်းအခြား
          </button>
        </div>
        </div>
      </div>

      {/* v24.6: loading/error states — the loading state existed but was never rendered */}
      {loading && (
        <div className="p-4 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 text-sm font-semibold">ပြက္ခဒိန် ဖွင့်နေပါသည်…</div>
      )}
      {loadError && (
        <div className="p-4 text-center bg-white rounded-2xl border border-rose-200 text-rose-700 text-sm font-semibold space-y-2">
          <p>ပြက္ခဒိန် ဖတ်မရပါ။ အင်တာနက် စစ်ပြီး ပြန်စမ်းပါ။</p>
          <button
            type="button"
            onClick={() => { setLoadError(false); setLoading(true); setRetryKey(k => k + 1); }}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
          >
            ပြန်စမ်းမည်
          </button>
        </div>
      )}

      {viewMode === 'month' ? (
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <button onClick={prevMonth} className="p-3 rounded-lg hover:bg-slate-100 cursor-pointer" aria-label="ရှေ့လ"><ChevronLeft className="w-5 h-5" /></button>
              <div className="text-center">
                {/* v24.16 (C2): hardcoded Myanmar month + digits — the old
                    toLocaleDateString('my-MM') fell back to English. */}
                <h3 className="font-bold text-lg text-sky-950">{MYANMAR_MONTHS[month]} {toMyanmarDigits(String(year))}</h3>
                {/* v24.16 (C9): which June-start academic year this month is in. */}
                <p className="text-xs text-slate-400 font-semibold">ပညာသင်နှစ် {viewedAcademicYear}</p>
              </div>
              <div className="flex items-center gap-1">
                {/* v24.16 (C8): jump back to today without clearing filters. */}
                <button onClick={goToToday} className="px-3 py-2.5 rounded-lg text-xs font-bold text-sky-700 bg-sky-50 border border-sky-200 hover:bg-sky-100 cursor-pointer">ယနေ့</button>
                <button onClick={nextMonth} className="p-3 rounded-lg hover:bg-slate-100 cursor-pointer" aria-label="နောက်လ"><ChevronRight className="w-5 h-5" /></button>
              </div>
            </div>
            {/* v24.16 (C1): the colored dots had no legend, and sport shared
                general's blue — sport is green now. */}
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-500">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" />ကျောင်း လှုပ်ရှားမှု</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" />ပွဲ/အခမ်းအနား</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" />အားကစား</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sky-500" />အထွေထွေ</span>
            </div>
            {/* v24.16 (C5): short weekday names on phone so "ဗုဒ္ဓဟူး" /
                "ကြာသပတေး" do not wrap to two lines in a ~48px column. */}
            <div className="grid grid-cols-7 gap-1 text-center font-bold text-xs sm:text-sm text-slate-500 mb-1">
              <div className="whitespace-nowrap" title="တနင်္ဂနွေ">နွေ</div><div className="whitespace-nowrap" title="တနင်္လာ">လာ</div><div className="whitespace-nowrap" title="အင်္ဂါ">ဂါ</div><div className="whitespace-nowrap" title="ဗုဒ္ဓဟူး">ဟူး</div><div className="whitespace-nowrap" title="ကြာသပတေး">တေး</div><div className="whitespace-nowrap" title="သောကြာ">ကြာ</div><div className="whitespace-nowrap" title="စနေ">စနေ</div>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {cells.map((day, idx) => {
                if (day === null) return <div key={`empty-${idx}`} className="h-14 sm:h-20" />;
                const dateStr = formatDate(year, month, day);
                const dayEvents = getEventsForDate(dateStr);
                const isToday = dateStr === todayStr;
                const isSelected = dateStr === selectedDate;
                
                return (
                  <div 
                    key={dateStr} 
                    onClick={() => setSelectedDate(dateStr)}
                    className={`h-14 sm:h-20 rounded-lg border flex flex-col items-center justify-start p-1 cursor-pointer transition ${isSelected ? 'border-sky-600 bg-sky-50 ring-2 ring-sky-200' : isToday ? 'border-sky-300 bg-sky-50/50' : 'border-slate-100 hover:bg-slate-50'}`}
                  >
                    <span className={`text-xs sm:text-sm font-bold ${isToday ? 'text-sky-700' : 'text-slate-700'}`}>{toMyanmarDigits(String(day))}</span>
                    {dayEvents.length > 0 && (
                      <div className="flex gap-0.5 mt-1 flex-wrap justify-center">
                        {dayEvents.slice(0, 3).map((e, i) => (
                          <div key={i} className={`w-1.5 h-1.5 rounded-full ${e.eventType === 'school_activity' ? 'bg-amber-500' : e.eventType === 'festival' ? 'bg-rose-500' : e.eventType === 'sport' ? 'bg-emerald-500' : 'bg-sky-500'}`} />
                        ))}
                        {dayEvents.length > 3 && <span className="text-[11px] font-bold text-slate-500">+{dayEvents.length - 3}</span>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-4">
            <h3 className="font-bold text-base text-sky-950 border-b pb-2">
              {selectedDate ? formatMyanmarDate(parseStoredDate(selectedDate)) : 'ရက်ရွေးပါ'}
            </h3>
            {!selectedDate ? (
              <p className="text-xs text-slate-400">ကြည့်ရှုရန် ပြက္ခဒိန်မှ ရက်တစ်ရက်ကို နှိပ်ပါ</p>
            ) : selectedEvents.length === 0 ? (
              <p className="text-xs text-slate-400 italic">ဤရက်တွင် ပွဲ/အခမ်းအနား မရှိပါ</p>
            ) : (
              <div className="space-y-3">
                {selectedEvents.map(ev => (
                  <div key={ev.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded border ${ev.eventType === 'school_activity' ? 'bg-amber-50 text-amber-800 border-amber-200' : ev.eventType === 'festival' ? 'bg-rose-50 text-rose-800 border-rose-200' : ev.eventType === 'sport' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-sky-50 text-sky-800 border-sky-200'}`}>
                        {ev.eventType === 'school_activity' ? 'ကျောင်း လှုပ်ရှားမှု' : ev.eventType === 'festival' ? 'ပွဲ/အခမ်းအနား' : ev.eventType === 'sport' ? 'အားကစား' : 'အထွေထွေ'}
                      </span>
                      {ev.time && <span className="text-xs text-slate-500 font-bold flex items-center gap-1"><Clock className="w-3 h-3"/>{ev.time}</span>}
                    </div>
                    <h4 className="font-bold text-sm text-slate-900">{ev.title}</h4>
                    {ev.imageUrl && <img src={cloudinaryThumbUrl(ev.imageUrl, 720)} alt={ev.title} loading="lazy" decoding="async" className="w-full h-32 object-cover rounded-lg border" />}
                    {ev.description && <p className="text-xs text-slate-600">{ev.description}</p>}
                    <div className="text-xs text-slate-500 flex flex-wrap gap-2 pt-1 border-t border-slate-200/60">
                      {ev.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3"/>{ev.location}</span>}
                      {ev.schoolName && <span>ကျောင်း: <strong className="text-slate-700">{ev.schoolName}</strong></span>}
                      {ev.zone && <span className="text-sky-800 bg-sky-100 px-1.5 rounded">{ev.zone}</span>}
                    </div>
                    {/* v24.13 P6: register for this event */}
                    <Link to={`/events?register=${ev.id}`} className="inline-flex items-center justify-center gap-1 w-full bg-sky-900 hover:bg-sky-800 text-white px-3 py-2 rounded-xl font-bold text-xs transition">
                      စာရင်းသွင်းမည်
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold w-full sm:w-auto" />
            <span className="text-slate-400 text-xs font-bold">မှ</span>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold w-full sm:w-auto" />
            <button onClick={() => { setStartDate(''); setEndDate(''); }} className="px-3 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 rounded-xl w-full sm:w-auto cursor-pointer">ရှင်းမည်</button>
          </div>
          {!startDate || !endDate ? (
            <p className="text-xs text-slate-400 italic text-center py-6">ရက်အပိုင်းအခြား ရွေးချယ်ပါ</p>
          ) : rangeInvalid ? (
            <p className="text-xs text-rose-600 font-semibold text-center py-6">အဆုံးရက်သည် အစရက်ထက် နောက်ကျရပါမည်</p>
          ) : rangeEvents.length === 0 ? (
            <p className="text-xs text-slate-400 italic text-center py-6">ဤကာလအတွင်း ပွဲ/အခမ်းအနား မရှိပါ</p>
          ) : (
            <div className="space-y-3">
              {rangeEvents.map(ev => (
                <div key={ev.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row gap-3">
                  {ev.imageUrl && <img src={cloudinaryThumbUrl(ev.imageUrl, 720)} alt={ev.title} loading="lazy" decoding="async" className="w-full sm:w-24 h-32 sm:h-24 object-cover rounded-lg border shrink-0" />}
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded border ${ev.eventType === 'school_activity' ? 'bg-amber-50 text-amber-800 border-amber-200' : ev.eventType === 'festival' ? 'bg-rose-50 text-rose-800 border-rose-200' : ev.eventType === 'sport' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-sky-50 text-sky-800 border-sky-200'}`}>
                        {ev.eventType === 'school_activity' ? 'ကျောင်း လှုပ်ရှားမှု' : ev.eventType === 'festival' ? 'ပွဲ/အခမ်းအနား' : ev.eventType === 'sport' ? 'အားကစား' : 'အထွေထွေ'}
                      </span>
                      <span className="text-xs font-bold text-sky-900">{formatMyanmarDate(parseStoredDate(ev.date))} {ev.time && `• ${ev.time}`}</span>
                    </div>
                    <h4 className="font-bold text-sm text-slate-900">{ev.title}</h4>
                    {ev.description && <p className="text-xs text-slate-600">{ev.description}</p>}
                    <div className="text-xs text-slate-500 flex flex-wrap gap-2">
                      {ev.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3"/>{ev.location}</span>}
                      {ev.schoolName && <span>ကျောင်း: <strong className="text-slate-700">{ev.schoolName}</strong></span>}
                      {ev.zone && <span className="text-sky-800 bg-sky-100 px-1.5 rounded">{ev.zone}</span>}
                    </div>
                    {/* v24.13 P6: register for this event */}
                    <Link to={`/events?register=${ev.id}`} className="inline-flex items-center justify-center gap-1 bg-sky-900 hover:bg-sky-800 text-white px-3 py-2 rounded-xl font-bold text-xs transition shrink-0">
                      စာရင်းသွင်းမည်
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* v24.16 (C3): events without a date never appear on the calendar —
          list them here so they are not silently lost. */}
      {datelessEvents.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-3">
          <h3 className="font-bold text-sm text-sky-950">ရက်စွဲ မဖော်ပြထားသော ပွဲများ ({datelessEvents.length} ခု)</h3>
          <div className="space-y-2">
            {datelessEvents.map(ev => (
              <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="min-w-0">
                  <p className="font-bold text-sm text-slate-900">{ev.title}</p>
                  {ev.location && <p className="text-xs text-slate-500">{ev.location}</p>}
                </div>
                <Link to={`/events?register=${ev.id}`} className="inline-flex items-center justify-center gap-1 bg-sky-900 hover:bg-sky-800 text-white px-3 py-2 rounded-xl font-bold text-xs transition shrink-0">
                  စာရင်းသွင်းမည်
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
