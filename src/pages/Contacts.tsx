import { useState, useEffect, useMemo, useCallback, useRef, useDeferredValue, memo } from 'react';
import { School } from '../types';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useData } from '../context/DataContext';
import { isCurrentYearPaid } from '../lib/academicYear';
import { cloudinaryThumbUrl } from '../lib/cloudinary';
import {
  Search,
  School as SchoolIcon,
  ArrowRight,
  ArrowLeft,
  Download,
  Upload,
  CheckCircle2,
  XCircle,
  SlidersHorizontal,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  BookOpen,
  Sparkles,
  Building2,
  ArrowUpDown,
  Layers,
  LayoutGrid,
  List,
  Phone,
  UserCheck,
  MapPin,
} from 'lucide-react';
import { downloadSchoolTemplate, exportSchoolsToExcel } from '../lib/excel';
import { getCategorizedSchoolPhones, toBurmeseNumber } from '../lib/phoneUtils';
import { toLatinDigits } from '../lib/myanmarDigits';
import { useInAppBack } from '../hooks/useInAppBack';
import {
  getUnifiedSchoolLevels,
  UnifiedSchoolLevel,
  isSchoolInLevel,
} from '../lib/schoolLevels';
import { ZONE_FILTER_OPTIONS, isSchoolInZone, countSchoolsByZone } from '../constants';
import { RightRail, RailCard } from '../components/RightRail';

export type SortOption = 'category_name' | 'name_asc' | 'name_desc' | 'newest' | 'oldest';


interface ContactsGroupedRowProps {
  school: School;
  index: number;
  config: UnifiedSchoolLevel;
  isPhoneOpen: boolean;
  onTogglePhone: (schoolId: string) => void;
  isLogoBroken: boolean;
  onLogoError: (schoolId: string) => void;
}

// v24.19 (F2/F4): memoised grouped-view row. The phone list is parsed
// once per school (memoised on the school id + every phone/name/role
// field getCategorizedSchoolPhones reads) instead of on every render
// of every row; the row re-renders only when its own props change
// (stable handlers from the parent keep the memo effective).
const ContactsGroupedRow = memo(function ContactsGroupedRow({
  school, index, config, isPhoneOpen, onTogglePhone, isLogoBroken, onLogoError,
}: ContactsGroupedRowProps) {
  const categorizedPhones = useMemo(
    () => getCategorizedSchoolPhones(school),
    [school.id, school.founderPhone, school.founderPhone2, school.founderPhones, school.founderName, school.adminPhone, school.adminPhone2, school.adminPhones, school.adminName, school.responsiblePerson1Phone, school.contactPhone, school.responsiblePerson1Phone2, school.contactPhone2, school.responsiblePerson1Phones, school.contactPhones, school.responsiblePerson1Name, school.contactName, school.responsiblePerson1Role, school.contactRole, school.responsiblePerson2Phone, school.contact2Phone, school.responsiblePerson2Phone2, school.contact2Phone2, school.responsiblePerson2Phones, school.contact2Phones, school.responsiblePerson2Name, school.contact2Name, school.responsiblePerson2Role, school.contact2Role, school.schoolPhone, school.schoolPhone2, school.schoolPhones],
  );

                      return (
                        <div
                          key={school.id}
                          className="group py-3 px-2 sm:px-4 rounded-xl hover:bg-slate-50/80 transition flex flex-col gap-2.5 first:pt-1 last:pb-1"
                        >
                          {/* Index & Logo & Details + Actions */}
                          <div className="flex items-start gap-2.5 sm:gap-3.5">
                            {/* Sequential Number badge */}
                            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-slate-100 text-slate-700 font-extrabold text-xs sm:text-sm flex items-center justify-center shrink-0 group-hover:bg-sky-100 group-hover:text-sky-900 transition mt-0.5">
                              {toBurmeseNumber(index + 1)}
                            </div>

                            {/* Emblem / Logo (Clickable to detail) */}
                            <Link
                              to={`/schools/${school.id}`}
                              className="shrink-0 cursor-pointer block mt-0.5"
                              title={`${school.name} အသေးစိတ် ကြည့်ရှုရန်`}
                            >
                              {school.logoUrl && !isLogoBroken ? (
                                <img
                                  src={cloudinaryThumbUrl(school.logoUrl, 128)}
                                  alt={school.name}
                                  loading="lazy"
                                  decoding="async"
                                  width={48}
                                  height={48}
                                  onError={() => onLogoError(school.id)}
                                  className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl object-cover border border-slate-200 bg-white p-0.5 hover:scale-105 transition"
                                />
                              ) : (
                                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-sky-900 text-white flex items-center justify-center group-hover:bg-sky-800 transition shadow-2xs">
                                  <SchoolIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                                </div>
                              )}
                            </Link>

                            {/* School Details & Actions (Full width) */}
                            <div className="min-w-0 flex-1 space-y-1.5">
                              {/* Top Name Row (Desktop shows actions on right, Mobile wraps cleanly) */}
                              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1.5 sm:gap-3">
                                {/* School Name: ALWAYS completely visible, break-words, never crushed */}
                                <Link
                                  to={`/schools/${school.id}`}
                                  className="block font-bold text-sm sm:text-base text-sky-950 hover:text-sky-700 transition break-words leading-snug cursor-pointer"
                                  title={`${school.name} အသေးစိတ် ကြည့်ရှုရန်`}
                                >
                                  {school.name}
                                </Link>

                                {/* Action Buttons on Tablet/Desktop: Phone & Detail */}
                                <div className="hidden sm:flex items-center gap-2 shrink-0">
                                  {categorizedPhones.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => onTogglePhone(school.id)}
                                      className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-xs shadow-2xs hover:shadow transition cursor-pointer"
                                      title="ဖုန်းခေါ်ဆိုရန် Dropdown စာရင်း ကြည့်ရန်"
                                    >
                                      <Phone className="w-3.5 h-3.5" />
                                      <span>ဖုန်းခေါ်ရန် ({toBurmeseNumber(categorizedPhones.length)})</span>
                                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isPhoneOpen ? 'rotate-180' : ''}`} />
                                    </button>
                                  )}
                                  {/* v24.16 (Track A, C-S3): no-phone schools
                                      show "ဖုန်း မရှိပါ" on desktop too —
                                      before, only the mobile row showed it. */}
                                  {categorizedPhones.length === 0 && (
                                    <span className="text-xs text-slate-400 italic px-1">ဖုန်း မရှိပါ</span>
                                  )}

                                  <Link
                                    to={`/schools/${school.id}`}
                                    className="inline-flex items-center gap-1 text-xs font-bold text-sky-800 hover:text-sky-950 px-2.5 py-2.5 rounded-xl hover:bg-sky-50 transition shrink-0 cursor-pointer"
                                    title="ကျောင်းအသေးစိတ် ကြည့်ရှုရန်"
                                  >
                                    <span>အသေးစိတ်</span>
                                    <ArrowRight className="w-3.5 h-3.5 text-sky-600" />
                                  </Link>
                                </div>
                              </div>

                              {/* Badges */}
                              <div className="flex flex-wrap items-center gap-1.5 text-sm text-slate-500">
                                {/* Level badge */}
                                {school.level && (
                                  <span className={`inline-block px-2 py-0.5 rounded-md border font-semibold shrink-0 ${config.color.tagBadge}`}>
                                    {school.level}
                                  </span>
                                )}

                                {/* Student Range badge */}
                                {school.studentRange && (
                                  <span className="inline-block px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-100 font-medium shrink-0">
                                    ကျောင်းသား: {school.studentRange} ဦး
                                  </span>
                                )}

                                {/* Location Badge */}
                                {(school.township || school.city || school.zone) && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 text-sky-900 border border-sky-100 font-semibold shrink-0">
                                    <MapPin className="w-3 h-3 text-sky-600 shrink-0" />
                                    <span>{[school.township || school.city, school.zone ? `(${school.zone})` : null].filter(Boolean).join(' ')}</span>
                                  </span>
                                )}

                                {/* Annual Fee Badge */}
                                {isCurrentYearPaid(school) ? (
                                  <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold shrink-0">
                                    နှစ်စဉ်ကြေး သွင်းပြီး ✓
                                  </span>
                                ) : (
                                  <span className="inline-block px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-semibold shrink-0">
                                    နှစ်စဉ်ကြေး မသွင်းရသေး
                                  </span>
                                )}
                              </div>

                              {/* Action Buttons on Mobile: Dedicated Bottom Row */}
                              <div className="flex sm:hidden items-center justify-between gap-2 pt-1 border-t border-slate-100">
                                {categorizedPhones.length > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => onTogglePhone(school.id)}
                                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-xs shadow-2xs transition cursor-pointer"
                                    title="ဖုန်းခေါ်ဆိုရန် Dropdown စာရင်း ကြည့်ရန်"
                                  >
                                    <Phone className="w-3.5 h-3.5" />
                                    <span>ဖုန်းခေါ်ရန် ({toBurmeseNumber(categorizedPhones.length)})</span>
                                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isPhoneOpen ? 'rotate-180' : ''}`} />
                                  </button>
                                ) : (
                                  <span className="text-xs text-slate-400 italic">ဖုန်း မရှိပါ</span>
                                )}

                                <Link
                                  to={`/schools/${school.id}`}
                                  className="inline-flex items-center justify-center gap-1 text-xs font-bold text-sky-800 bg-sky-50 px-3 py-2.5 rounded-xl hover:bg-sky-100 transition shrink-0 cursor-pointer"
                                  title="ကျောင်းအသေးစိတ် ကြည့်ရှုရန်"
                                >
                                  <span>အသေးစိတ်</span>
                                  <ArrowRight className="w-3.5 h-3.5 text-sky-600" />
                                </Link>
                              </div>
                            </div>
                          </div>

                          {/* Categorized Phone Numbers Directory (Drop Down စနစ် - Over flow မဖြစ်အောင် ထိန်းချုပ်ထားသည်) */}
                          {isPhoneOpen && (
                            <div className="pt-2.5 border-t border-slate-100/90 animate-in fade-in slide-in-from-top-1 duration-150">
                              {categorizedPhones.length > 0 ? (
                                <div className="p-3 bg-slate-50/90 rounded-2xl border border-emerald-200/90 space-y-2">
                                  <div className="flex items-center justify-between border-b border-slate-200/80 pb-1.5 px-1">
                                    <span className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
                                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                                      <span>ဖုန်းနံပါတ်များ (တန်းပြီး ခေါ်ဆိုနိုင်သော Dropdown စာရင်း)</span>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => onTogglePhone(school.id)}
                                      className="text-sm text-slate-500 hover:text-slate-800 font-bold px-3 py-2 rounded-md bg-white border border-slate-200 cursor-pointer"
                                    >
                                      ခေါက်သိမ်းမည် ✕
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-2.5">
                                    {categorizedPhones.map((cp) => (
                                      <div
                                        key={cp.key}
                                        className="flex items-center justify-between gap-2.5 p-2.5 sm:px-3 sm:py-2.5 rounded-xl bg-white hover:bg-emerald-50/70 border border-slate-200 transition-colors shadow-2xs group/item"
                                      >
                                        <div className="min-w-0 flex-1 space-y-1">
                                          <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5 leading-snug">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                                            <span className="break-words font-extrabold text-emerald-950">{cp.fullLabel}</span>
                                          </div>
                                          {(cp.personName || cp.personRole) && (
                                            <div className="text-xs pl-3 font-semibold leading-relaxed break-words flex flex-wrap items-center gap-1.5">
                                              {cp.personName && (
                                                <span className="text-slate-900 font-bold bg-slate-100/90 px-2 py-0.5 rounded-md border border-slate-200">
                                                  {cp.personName}
                                                </span>
                                              )}
                                              {cp.personRole && (
                                                <span className="text-sky-900 font-semibold bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200 text-sm">
                                                  {cp.personRole}
                                                </span>
                                              )}
                                            </div>
                                          )}
                                        </div>
                                        <a
                                          href={`tel:${cp.cleanDial}`}
                                          className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-xs shadow-2xs hover:shadow transition shrink-0 cursor-pointer whitespace-nowrap"
                                          title={`တန်းပြီး ဖုန်းခေါ်မည် (${cp.fullLabel}: ${cp.number})`}
                                        >
                                          <Phone className="w-3.5 h-3.5 shrink-0" />
                                          <span className="font-mono tracking-tight text-xs">{cp.number}</span>
                                        </a>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400 italic">ဖုန်းနံပါတ် ထည့်သွင်းထားခြင်း မရှိသေးပါ</span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    });

interface ContactsListRowProps {
  school: School;
  displayIndex: number;
  cat: UnifiedSchoolLevel;
  isPhoneOpen: boolean;
  onTogglePhone: (schoolId: string) => void;
  isLogoBroken: boolean;
  onLogoError: (schoolId: string) => void;
}

// v24.19 (F2/F4): memoised list-view row — same phone memoisation as the
// grouped row. `cat` comes from the parent's O(1) category lookup so its
// identity is stable across renders.
const ContactsListRow = memo(function ContactsListRow({
  school, displayIndex, cat, isPhoneOpen, onTogglePhone, isLogoBroken, onLogoError,
}: ContactsListRowProps) {
  const categorizedPhones = useMemo(
    () => getCategorizedSchoolPhones(school),
    [school.id, school.founderPhone, school.founderPhone2, school.founderPhones, school.founderName, school.adminPhone, school.adminPhone2, school.adminPhones, school.adminName, school.responsiblePerson1Phone, school.contactPhone, school.responsiblePerson1Phone2, school.contactPhone2, school.responsiblePerson1Phones, school.contactPhones, school.responsiblePerson1Name, school.contactName, school.responsiblePerson1Role, school.contactRole, school.responsiblePerson2Phone, school.contact2Phone, school.responsiblePerson2Phone2, school.contact2Phone2, school.responsiblePerson2Phones, school.contact2Phones, school.responsiblePerson2Name, school.contact2Name, school.responsiblePerson2Role, school.contact2Role, school.schoolPhone, school.schoolPhone2, school.schoolPhones],
  );

            return (
              <div
                key={school.id}
                className="group bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs hover:border-sky-400 hover:shadow-md transition flex flex-col gap-3"
              >
                {/* Top Row: Index + Emblem / Logo + Title & Badges + Actions */}
                <div className="flex items-start gap-3 sm:gap-4">
                  {/* Sequential Number badge */}
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-slate-100 text-slate-700 font-extrabold text-xs sm:text-sm flex items-center justify-center shrink-0 group-hover:bg-sky-100 group-hover:text-sky-900 transition mt-0.5">
                    {toBurmeseNumber(displayIndex)}
                  </div>

                  {/* Emblem / Logo */}
                  <Link
                    to={`/schools/${school.id}`}
                    className="shrink-0 cursor-pointer block mt-0.5"
                    title={`${school.name} အသေးစိတ် ကြည့်ရှုရန်`}
                  >
                    {school.logoUrl && !isLogoBroken ? (
                      <img
                        src={cloudinaryThumbUrl(school.logoUrl, 128)}
                        alt={school.name}
                        loading="lazy"
                        decoding="async"
                        width={56}
                        height={56}
                        onError={() => onLogoError(school.id)}
                        className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl object-cover border border-slate-200 bg-white p-0.5 sm:p-1 hover:scale-105 transition"
                      />
                    ) : (
                      <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl bg-sky-900 text-white flex items-center justify-center group-hover:bg-sky-800 transition shadow-2xs">
                        <SchoolIcon className="w-5 h-5 sm:w-7 sm:h-7" />
                      </div>
                    )}
                  </Link>

                  {/* School Details & Actions (Full width) */}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    {/* Top Name Row (Desktop shows actions on right, Mobile wraps cleanly) */}
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1.5 sm:gap-3">
                      {/* School Name: ALWAYS completely visible, break-words, never crushed */}
                      <Link
                        to={`/schools/${school.id}`}
                        className="block font-bold text-sm sm:text-lg text-sky-950 hover:text-sky-700 transition break-words leading-snug cursor-pointer"
                        title={`${school.name} အသေးစိတ် ကြည့်ရှုရန်`}
                      >
                        {school.name}
                      </Link>

                      {/* Action Buttons on Tablet/Desktop: Phone & Detail */}
                      <div className="hidden sm:flex items-center gap-2 shrink-0">
                        {categorizedPhones.length > 0 && (
                          <button
                            type="button"
                            onClick={() => onTogglePhone(school.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-xs shadow-2xs hover:shadow transition cursor-pointer"
                            title="ဖုန်းခေါ်ဆိုရန် Dropdown စာရင်း ကြည့်ရန်"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>ဖုန်းခေါ်ရန် ({toBurmeseNumber(categorizedPhones.length)})</span>
                            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isPhoneOpen ? 'rotate-180' : ''}`} />
                          </button>
                        )}
                        {/* v24.16 (Track A, C-S3): see grouped view above —
                            same desktop no-phone text. */}
                        {categorizedPhones.length === 0 && (
                          <span className="text-xs text-slate-400 italic px-1">ဖုန်း မရှိပါ</span>
                        )}

                        <Link
                          to={`/schools/${school.id}`}
                          className="inline-flex items-center gap-1 text-xs font-bold text-sky-800 hover:text-sky-950 px-2.5 py-2.5 rounded-xl hover:bg-sky-50 transition shrink-0 cursor-pointer"
                          title="ကျောင်းအသေးစိတ် ကြည့်ရှုရန်"
                        >
                          <span>အသေးစိတ်</span>
                          <ArrowRight className="w-3.5 h-3.5 text-sky-600" />
                        </Link>
                      </div>
                    </div>

                    {/* Badges */}
                    <div className="flex flex-wrap items-center gap-1.5 text-sm">
                      {/* Category Badge */}
                      <span className={`px-2.5 py-0.5 rounded-full border font-bold shrink-0 ${cat.color.badge}`}>
                        {cat.shortLabel}
                      </span>

                      {/* Level if distinct */}
                      {school.level && school.level !== cat.shortLabel && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 font-medium shrink-0">
                          {school.level}
                        </span>
                      )}

                      {/* Student Range */}
                      {school.studentRange && (
                        <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-100 font-medium shrink-0">
                          ကျောင်းသား: {school.studentRange} ဦး
                        </span>
                      )}

                      {/* Fee Badge */}
                      {isCurrentYearPaid(school) ? (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold shrink-0">
                          နှစ်စဉ်ကြေး သွင်းပြီး ✓
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-semibold shrink-0">
                          နှစ်စဉ်ကြေး မသွင်းရသေး
                        </span>
                      )}

                      {/* Location Badge */}
                      {(school.township || school.city || school.zone) && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 text-sky-900 border border-sky-100 font-semibold shrink-0">
                          <MapPin className="w-3 h-3 text-sky-600 shrink-0" />
                          <span>{[school.township || school.city, school.zone ? `(${school.zone})` : null].filter(Boolean).join(' ')}</span>
                        </span>
                      )}
                    </div>

                    {/* Action Buttons on Mobile: Dedicated Bottom Row */}
                    <div className="flex sm:hidden items-center justify-between gap-2 pt-1 border-t border-slate-100">
                      {categorizedPhones.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => onTogglePhone(school.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-xs shadow-2xs transition cursor-pointer"
                          title="ဖုန်းခေါ်ဆိုရန် Dropdown စာရင်း ကြည့်ရန်"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>ဖုန်းခေါ်ရန် ({toBurmeseNumber(categorizedPhones.length)})</span>
                          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isPhoneOpen ? 'rotate-180' : ''}`} />
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 italic">ဖုန်း မရှိပါ</span>
                      )}

                      <Link
                        to={`/schools/${school.id}`}
                        className="inline-flex items-center justify-center gap-1 text-xs font-bold text-sky-800 bg-sky-50 px-3 py-2.5 rounded-xl hover:bg-sky-100 transition shrink-0 cursor-pointer"
                        title="ကျောင်းအသေးစိတ် ကြည့်ရှုရန်"
                      >
                        <span>အသေးစိတ်</span>
                        <ArrowRight className="w-3.5 h-3.5 text-sky-600" />
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Categorized Phone Numbers Directory (Drop Down စနစ် - Over flow မဖြစ်အောင် ထိန်းချုပ်ထားသည်) */}
                {isPhoneOpen && (
                  <div className="pt-2.5 border-t border-slate-100 animate-in fade-in slide-in-from-top-1 duration-150">
                    {categorizedPhones.length > 0 ? (
                      <div className="p-3 bg-slate-50/90 rounded-2xl border border-emerald-200/90 space-y-2">
                        <div className="flex items-center justify-between border-b border-slate-200/80 pb-1.5 px-1">
                          <span className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-emerald-600" />
                            <span>ဖုန်းနံပါတ်များ (တန်းပြီး ခေါ်ဆိုနိုင်သော Dropdown စာရင်း)</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => onTogglePhone(school.id)}
                            className="text-sm text-slate-500 hover:text-slate-800 font-bold px-3 py-2 rounded-md bg-white border border-slate-200 cursor-pointer"
                          >
                            ခေါက်သိမ်းမည် ✕
                          </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-2.5">
                          {categorizedPhones.map((cp) => (
                            <div
                              key={cp.key}
                              className="flex items-center justify-between gap-2.5 p-2.5 sm:px-3 sm:py-2.5 rounded-xl bg-white hover:bg-emerald-50/70 border border-slate-200 transition-colors shadow-2xs group/item"
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5 leading-snug">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                                  <span className="break-words font-extrabold text-emerald-950">{cp.fullLabel}</span>
                                </div>
                                {(cp.personName || cp.personRole) && (
                                  <div className="text-xs pl-3 font-semibold leading-relaxed break-words flex flex-wrap items-center gap-1.5">
                                    {cp.personName && (
                                      <span className="text-slate-900 font-bold bg-slate-100/90 px-2 py-0.5 rounded-md border border-slate-200">
                                        {cp.personName}
                                      </span>
                                    )}
                                    {cp.personRole && (
                                      <span className="text-sky-900 font-semibold bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200 text-sm">
                                        {cp.personRole}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                              <a
                                href={`tel:${cp.cleanDial}`}
                                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-xs shadow-2xs hover:shadow transition shrink-0 cursor-pointer whitespace-nowrap"
                                title={`တန်းပြီး ဖုန်းခေါ်မည် (${cp.fullLabel}: ${cp.number})`}
                              >
                                <Phone className="w-3.5 h-3.5 shrink-0" />
                                <span className="font-mono tracking-tight text-xs">{cp.number}</span>
                              </a>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400 italic">ဖုန်းနံပါတ် ထည့်သွင်းထားခြင်း မရှိသေးပါ</span>
                    )}
                  </div>
                )}
              </div>
            );
          });


export default function Contacts() {
  const goBack = useInAppBack();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const initialCategory = searchParams.get('category') || searchParams.get('level') || 'all';
  const initialZone = searchParams.get('zone') || 'all';

  const { schools, loading, isSyncing, syncData, schoolLevels, loadError } = useData();
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  // v24.19 (F4): the filter/sort/group memos below run on the deferred
  // query so typing stays responsive; the input, URL sync, page reset
  // and filter-count UI stay bound to the raw query.
  const deferredSearchTerm = useDeferredValue(searchTerm);
  const [selectedCategoryTab, setSelectedCategoryTab] = useState<string>(initialCategory);
  const [sortOption, setSortOption] = useState<SortOption>('category_name');
  const [viewMode, setViewMode] = useState<'grouped' | 'list'>('grouped');
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
  // v24.16 (Track A, C-M1): the first-run auto-expand lives in the effect
  // after the unifiedLevels memo below — see there.

  const [feeFilter, setFeeFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const [levelFilter, setLevelFilter] = useState<string>(initialCategory);
  const [selectedZone, setSelectedZone] = useState<string>(initialZone);
  const [showAdvancedFilter, setShowAdvancedFilter] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  // Phone Directory Drop Down State (Prevent vertical overflow by default)
  const [openPhoneDropdowns, setOpenPhoneDropdowns] = useState<Record<string, boolean>>({});

  // v24.16 (Track A, D-S3): logos whose URL is broken fall back to the
  // default icon instead of showing a broken-image glyph.
  const [brokenLogos, setBrokenLogos] = useState<Record<string, boolean>>({});
  const handleLogoError = useCallback((schoolId: string) => {
    setBrokenLogos((prev) => (prev[schoolId] ? prev : { ...prev, [schoolId]: true }));
  }, []);

  const togglePhoneDropdown = useCallback((schoolId: string) => {
    setOpenPhoneDropdowns((prev) => ({ ...prev, [schoolId]: !prev[schoolId] }));
  }, []);

  const expandAllPhoneDropdowns = useCallback(() => {
    const next: Record<string, boolean> = {};
    schools.forEach((s) => {
      next[s.id] = true;
    });
    setOpenPhoneDropdowns(next);
  }, [schools]);

  const collapseAllPhoneDropdowns = useCallback(() => {
    setOpenPhoneDropdowns({});
  }, []);

  // Dynamic School Levels unified from database & school records
  const unifiedLevels = useMemo(() => {
    return getUnifiedSchoolLevels(schoolLevels, schools).filter(l => l.total > 0);
  }, [schoolLevels, schools]);

  // v24.19 (F4): O(1) category lookup — one pass over the unified levels'
  // school lists. getUnifiedSchoolLevels assigns every school to exactly
  // one bucket (incl. the unassigned bucket), so the map covers every
  // school; getSchoolCategory keeps its loop only as a fallback.
  const categoryBySchoolId = useMemo(() => {
    const map = new Map<string, UnifiedSchoolLevel>();
    unifiedLevels.forEach((lvl) => {
      lvl.schools.forEach((s) => {
        if (!map.has(s.id)) map.set(s.id, lvl);
      });
    });
    return map;
  }, [unifiedLevels]);

  // v24.16 (Track A, C-M1): open the FIRST TWO categories by default once
  // the levels load — before, collapsedCategories started as {} so
  // `collapsedCategories[id] !== false` was true for everything and
  // /contacts opened with NO schools visible. Only the first run
  // initialises (collapsedInitRef); the user's own expand/collapse
  // choices afterwards are never overwritten.
  const collapsedInitRef = useRef(false);
  useEffect(() => {
    if (collapsedInitRef.current) return;
    if (unifiedLevels.length === 0) return;
    collapsedInitRef.current = true;
    const next: Record<string, boolean> = {};
    unifiedLevels.forEach((l, i) => {
      next[l.id] = i >= 2;
    });
    setCollapsedCategories(next);
  }, [unifiedLevels]);

  // v24.16 (Track A, C-N2): resolve a legacy name-based ?category= value
  // to its level id, so the select and the filter highlight stay correct
  // for old shared links (new links carry the id).
  const resolveCategoryValue = useCallback((v: string) => {
    if (v === 'all') return v;
    const lvl = unifiedLevels.find(l => l.id === v || l.name === v);
    return lvl ? lvl.id : v;
  }, [unifiedLevels]);

  // Helper to determine unified level category of any school
  const getSchoolCategory = useCallback(
    (school: School): UnifiedSchoolLevel => {
      const mapped = categoryBySchoolId.get(school.id);
      if (mapped) return mapped;
      for (const lvl of unifiedLevels) {
        if (lvl.isUnassigned) continue;
        if (lvl.schools.some((s) => s.id === school.id)) return lvl;
        if (isSchoolInLevel(school, lvl.name)) return lvl;
      }
      return (
        unifiedLevels.find((l) => l.isUnassigned) ||
        unifiedLevels[unifiedLevels.length - 1]
      );
    },
    [unifiedLevels, categoryBySchoolId]
  );

  // Unified Category/Level selection handler
  const handleSelectCategory = useCallback(
    (category: string) => {
      setSelectedCategoryTab(category);
      setLevelFilter(category);
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (category === 'all') {
          next.delete('category');
          next.delete('level');
        } else {
          next.set('category', category);
          next.delete('level');
        }
        return next;
      });
    },
    [setSearchParams]
  );

  const handleSelectZone = useCallback(
    (zone: string) => {
      setSelectedZone(zone);
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (zone === 'all') next.delete('zone');
        else next.set('zone', zone);
        return next;
      });
    },
    [setSearchParams]
  );

  // Update from URL params if changed
  useEffect(() => { setCurrentPage(1); }, [searchTerm, selectedCategoryTab, feeFilter, sortOption, viewMode, selectedZone]);

  // v24.15 P20: URL params sync BOTH directions — when ?search= / ?zone= /
  // category params are REMOVED from the URL, the filter resets to 'all'/''
  // (the old code only ever applied params, never cleared them).
  useEffect(() => {
    const urlSearch = searchParams.get('search');
    if (urlSearch !== null) {
      if (urlSearch !== searchTerm) setSearchTerm(urlSearch);
    } else if (searchTerm !== '') {
      setSearchTerm('');
    }
    const urlCategory = searchParams.get('category') || searchParams.get('level');
    if (urlCategory) {
      if (urlCategory !== selectedCategoryTab) {
        setSelectedCategoryTab(urlCategory);
        setLevelFilter(urlCategory);
      }
    } else if (selectedCategoryTab !== 'all') {
      setSelectedCategoryTab('all');
      setLevelFilter('all');
    }
    const urlZone = searchParams.get('zone');
    if (urlZone) {
      if (urlZone !== selectedZone) setSelectedZone(urlZone);
    } else if (selectedZone !== 'all') {
      setSelectedZone('all');
    }
  }, [searchParams]);

  // v24.15 P20: validate the ?zone= param — an unknown zone shows
  // "ဇုန် မသိပါ" instead of a silent empty list.
  const isUnknownZone = selectedZone !== 'all' && !ZONE_FILTER_OPTIONS.some(o => o.value === selectedZone);

  // v24.16 follow-up (C-M1): selecting a category must EXPAND it — the
  // first-run effect only opens the first two, so a ?category= deep link
  // (or a dropdown/chip pick) of a 3rd+ category landed on a collapsed
  // header with no schools visible. Fires only when the selection
  // changes, so a user's own manual collapse afterwards is never
  // overwritten.
  useEffect(() => {
    if (selectedCategoryTab === 'all') return;
    const id = resolveCategoryValue(selectedCategoryTab);
    setCollapsedCategories((prev) => (prev[id] === false ? prev : { ...prev, [id]: false }));
  }, [selectedCategoryTab, resolveCategoryValue]);

  // Distinct school levels for filter options (id for the URL, name for display)
  const availableLevels = useMemo(() => {
    return unifiedLevels.map((l) => ({ id: l.id, name: l.name }));
  }, [unifiedLevels]);

  // Fee counts — v24.15 re-audit (G1): paid means CURRENT-year paid (shared
  // helper), not the raw flag — a last-year payer used to count as paid here
  // while the Dashboard summary excluded it.
  const paidCount = useMemo(() => schools.filter(isCurrentYearPaid).length, [schools]);
  const unpaidCount = useMemo(() => schools.filter((s) => !isCurrentYearPaid(s)).length, [schools]);

  // Category counts across ALL schools
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: schools.length };
    unifiedLevels.forEach((lvl) => {
      counts[lvl.id] = lvl.total;
      counts[lvl.name] = lvl.total;
    });
    return counts;
  }, [schools.length, unifiedLevels]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (feeFilter !== 'all') count++;
    if (selectedCategoryTab !== 'all') count++;
    if (selectedZone !== 'all') count++;
    return count;
  }, [feeFilter, selectedCategoryTab, selectedZone]);

  const resetFilters = () => {
    setFeeFilter('all');
    setLevelFilter('all');
    setSearchTerm('');
    setSelectedCategoryTab('all');
    setSelectedZone('all');
    setSortOption('category_name');
    setSearchParams({});
  };

  const toggleCategoryCollapse = (categoryKey: string) => {
    setCollapsedCategories((prev) => {
      const isCurrentlyCollapsed = prev[categoryKey] !== false;
      return {
        ...prev,
        [categoryKey]: !isCurrentlyCollapsed ? true : false,
      };
    });
  };

  const expandAllCategories = () => {
    const allExpanded: Record<string, boolean> = {};
    unifiedLevels.forEach((l) => {
      allExpanded[l.id] = false;
    });
    setCollapsedCategories(allExpanded);
  };

  const collapseAllCategories = () => {
    const allCollapsed: Record<string, boolean> = {};
    unifiedLevels.forEach((l) => {
      allCollapsed[l.id] = true;
    });
    setCollapsedCategories(allCollapsed);
  };

  // 1. Filter schools based on search, category tab, fee status
  const filteredSchools = useMemo(() => {
    // v24.15 P13: convert Myanmar digits in the query (toLatinDigits) so a
    // Myanmar-digit phone query matches Latin-digit stored numbers, and
    // match township / city / address too (the placeholder promised
    // township search but matchSearch never checked it).
    const q = toLatinDigits(deferredSearchTerm.trim().toLowerCase());
    const matchText = (v?: string | null) => !!v && toLatinDigits(v.toLowerCase()).includes(q);
    const matchTextList = (arr?: string[]) => Array.isArray(arr) && arr.some(p => matchText(p));
    const activeCategory = selectedCategoryTab !== 'all' ? selectedCategoryTab : (levelFilter !== 'all' ? levelFilter : 'all');

    return schools.filter((s) => {
      const matchSearch =
        !q ||
        matchText(s.name) ||
        matchText(s.level) ||
        matchText(s.zone) ||
        matchText(s.category) ||
        matchText(s.township) ||
        matchText(s.city) ||
        matchText(s.address) ||
        matchText(s.founderName) ||
        matchText(s.adminName) ||
        matchText(s.contactName) ||
        matchText(s.responsiblePerson1Name) ||
        matchText(s.contact2Name) ||
        matchText(s.responsiblePerson2Name) ||
        matchText(s.schoolPhone) ||
        matchText(s.schoolPhone2) ||
        matchText(s.contactPhone) ||
        matchText(s.contactPhone2) ||
        matchText(s.responsiblePerson1Phone) ||
        matchText(s.contact2Phone) ||
        matchText(s.contact2Phone2) ||
        matchText(s.responsiblePerson2Phone) ||
        matchTextList(s.schoolPhones) ||
        matchTextList(s.contactPhones) ||
        matchTextList(s.responsiblePerson1Phones) ||
        matchTextList(s.contact2Phones) ||
        matchTextList(s.responsiblePerson2Phones) ||
        matchText(s.founderPhone) ||
        matchText(s.founderPhone2) ||
        matchTextList(s.founderPhones) ||
        matchText(s.adminPhone) ||
        matchText(s.adminPhone2) ||
        matchTextList(s.adminPhones);

      const schoolCat = getSchoolCategory(s);
      const matchCategoryTab =
        activeCategory === 'all'
          ? true
          : schoolCat.id === activeCategory ||
            schoolCat.name === activeCategory ||
            isSchoolInLevel(s, activeCategory) ||
            ((activeCategory === 'unassigned' || activeCategory === 'unassigned-level') && schoolCat.isUnassigned);

      const matchFee =
        feeFilter === 'all'
          ? true
          : feeFilter === 'paid'
          ? isCurrentYearPaid(s)
          : !isCurrentYearPaid(s);

      const matchZone = selectedZone === 'all' ? true : isSchoolInZone(s.zone, selectedZone);

      return matchSearch && matchCategoryTab && matchFee && matchZone;
    });
  }, [schools, deferredSearchTerm, selectedCategoryTab, levelFilter, feeFilter, selectedZone, getSchoolCategory]);

  // 2. Sort schools cleanly
  const sortedSchools = useMemo(() => {
    const list = [...filteredSchools];

    return list.sort((a, b) => {
      if (sortOption === 'name_asc') {
        const nameA = a.name || '';
        const nameB = b.name || '';
        const cmp = nameA.localeCompare(nameB, 'my', { sensitivity: 'base' });
        return cmp !== 0 ? cmp : nameA.localeCompare(nameB);
      }

      if (sortOption === 'name_desc') {
        const nameA = a.name || '';
        const nameB = b.name || '';
        const cmp = nameB.localeCompare(nameA, 'my', { sensitivity: 'base' });
        return cmp !== 0 ? cmp : nameB.localeCompare(nameA);
      }

      if (sortOption === 'newest') {
        const timeA = new Date(a.createdAt || 0).getTime();
        const timeB = new Date(b.createdAt || 0).getTime();
        return timeB - timeA;
      }

      if (sortOption === 'oldest') {
        const timeA = new Date(a.createdAt || 0).getTime();
        const timeB = new Date(b.createdAt || 0).getTime();
        return timeA - timeB;
      }

      // Default: 'category_name' (Category Priority order -> School name A to Z)
      const catA = getSchoolCategory(a);
      const catB = getSchoolCategory(b);
      if (catA.order !== catB.order) {
        return catA.order - catB.order;
      }

      const nameA = a.name || '';
      const nameB = b.name || '';
      const cmp = nameA.localeCompare(nameB, 'my', { sensitivity: 'base' });
      return cmp !== 0 ? cmp : nameA.localeCompare(nameB);
    });
  }, [filteredSchools, sortOption, getSchoolCategory]);

  // 3. Grouped Schools by Category for the Category View
  // v24.19 (F4): single pass — bucket each sorted school once via the
  // O(1) category lookup instead of one full scan per level. Group order
  // (unifiedLevels order) and order within a group (sortedSchools order)
  // are unchanged; empty groups are still skipped.
  const groupedCategories = useMemo(() => {
    const buckets = new Map<string, School[]>();
    sortedSchools.forEach((s) => {
      const cat = getSchoolCategory(s);
      const arr = buckets.get(cat.id);
      if (arr) arr.push(s);
      else buckets.set(cat.id, [s]);
    });
    const groups: { config: UnifiedSchoolLevel; schools: School[] }[] = [];
    unifiedLevels.forEach((lvl) => {
      const catSchools = buckets.get(lvl.id);
      if (catSchools && catSchools.length > 0) {
        groups.push({ config: lvl, schools: catSchools });
      }
    });
    return groups;
  }, [sortedSchools, unifiedLevels, getSchoolCategory]);

  // v24.15 P30: same shrink clamp as Announcements — when the list shrinks
  // (filter/delete), currentPage drops to the last valid page; never a
  // blank list with "စာမျက်နှာ 3 / 2".
  const listTotalPages = Math.ceil(sortedSchools.length / itemsPerPage);
  useEffect(() => {
    if (listTotalPages === 0) {
      if (currentPage !== 1) setCurrentPage(1);
    } else if (currentPage > listTotalPages) {
      setCurrentPage(listTotalPages);
    }
  }, [listTotalPages, currentPage]);

  // Big-screen layout: xl right-rail zone counts (existing helper).
  const railZoneCounts = useMemo(() => countSchoolsByZone(schools), [schools]);

  return (
    // Big-screen layout: Contacts is a wide view — at xl the centre is
    // fluid (1fr) beside the 320 right rail; below xl exactly the old
    // single column (centre wrapper carries the space-y-6 the
    // root used to; root space-y would add a margin under the
    // centre). Note: the
    // school list is full-width rows, not a card grid — the md:grid-
    // cols-2 grids in this file are the per-row phone lists.
    // overflow-x-hidden -> overflow-x-clip: 'hidden' makes this root a
    // scroll container and traps the sticky rail (v24.11 lesson);
    // 'clip' stops horizontal overflow identically on phones.
    <div className="max-w-5xl mx-auto w-full pb-10 max-w-full overflow-x-clip xl:max-w-none xl:grid xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-6">
      <div className="space-y-3 min-w-0">
      {/* 1. Page Header & Actions (Compact with Back button) */}
      <div className="flex items-center justify-between gap-2.5 pb-2 border-b border-slate-200/80">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={goBack}
            className="px-2.5 py-2.5 min-h-[40px] rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-950 transition flex items-center gap-1.5 text-xs font-bold shrink-0 cursor-pointer shadow-2xs"
            title="နောက်သို့"
          >
            <ArrowLeft className="w-4 h-4 text-sky-800" />
            <span>နောက်သို့</span>
          </button>

          <SchoolIcon className="w-5 h-5 sm:w-6 sm:h-6 text-sky-600 shrink-0" />
          <h2 className="text-base sm:text-xl font-extrabold text-sky-950 truncate">
            အသင်းဝင်ကျောင်းများ စာရင်း
          </h2>
          <span className="text-xs sm:text-sm font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 shrink-0">
            {loading || loadError ? '—' : `${toBurmeseNumber(schools.length)} ကျောင်း`}
          </span>
        </div>

        <Link
          to="/"
          className="hidden sm:block text-xs font-semibold text-slate-600 hover:text-sky-800 px-2 py-1 rounded-lg hover:bg-slate-100 transition shrink-0"
        >
          ပင်မစာမျက်နှာ ➔
        </Link>
      </div>

      {/* v24.36: filters in THREE compact rows (user, 2026-12-18:
          "အပေါ်ပိုင်းက Filter တွေ အရမ်းနေရာယူနေတယ်" — the old card was
          a label line, search, two stacked dropdowns, a wrapped view
          toggle and a second button row before any school showed).
          Row 1 search, row 2 category + sort side by side, row 3 view
          toggle + စစ်ထုတ်ရန် + Excel. Same controls, nothing removed;
          the category reset is the dropdown itself (ကဏ္ဍအားလုံး) and
          the grouped header's အားလုံး link, so no fourth button is
          needed in row 3. No horizontal scroll at any width. */}
      <div className="bg-white p-2.5 sm:p-3 rounded-2xl border border-slate-200 shadow-2xs space-y-2">
        {/* Main Search Input */}
        <div className="w-full relative">
          {/* v24.16 (Track A, C-N3): a visible label — before, only the
              placeholder said what this field searches. */}
          <label htmlFor="contacts-search" className="sr-only">
            ရှာဖွေရန်
          </label>
          <div className="relative flex items-center w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
            <input
              id="contacts-search"
              type="text"
              placeholder="ကျောင်းအမည်၊ တာဝန်ခံ၊ မြို့နယ် သို့မဟုတ် အဆင့်ဖြင့် ရှာဖွေရန်..."
              aria-label="ရှာဖွေရန်"
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-hidden text-xs sm:text-sm bg-white font-medium"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 cursor-pointer"
                title="ရှာဖွေမှု ရှင်းလင်းမည်"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Category & Sort Dropdowns in a single responsive row */}
        <div className="grid grid-cols-2 sm:grid-cols-12 gap-2">
          {/* Category Dropdown Select */}
          <div className="sm:col-span-7 relative min-w-0">
            <div className="relative flex items-center bg-slate-50 border border-slate-300 hover:border-sky-400 focus-within:border-sky-500 rounded-xl px-2 py-1.5 min-h-[42px] transition">
              <GraduationCap className="hidden sm:block w-4 h-4 text-sky-600 shrink-0 mr-1.5" />
              <select
                id="category-dropdown-select"
                value={resolveCategoryValue(selectedCategoryTab)}
                onChange={(e) => handleSelectCategory(e.target.value)}
                className="w-full min-w-0 bg-transparent font-bold text-slate-900 outline-hidden cursor-pointer text-[11px] sm:text-xs pr-5 truncate appearance-none"
              >
                <option value="all">
                  ကဏ္ဍအားလုံး ({loading || loadError ? '—' : toBurmeseNumber(categoryCounts.all || schools.length)})
                </option>
                {unifiedLevels.map((lvl) => {
                  const count = lvl.total;
                  if (lvl.isUnassigned && count === 0) return null;
                  return (
                    // v24.16 (Track A, C-N2): the URL carries lvl.id, not
                    // lvl.name — renaming a level used to break shared links.
                    // Old name-based links still work: the filter match
                    // accepts both id and name.
                    <option key={lvl.id} value={lvl.id}>
                      {lvl.name} ({toBurmeseNumber(count)})
                    </option>
                  );
                })}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 pointer-events-none shrink-0" />
            </div>
          </div>

          {/* Sort Selector Dropdown */}
          <div className="sm:col-span-5 relative min-w-0">
            <div className="relative flex items-center bg-slate-50 border border-slate-300 hover:border-sky-400 focus-within:border-sky-500 rounded-xl px-2 py-1.5 min-h-[42px] transition">
              <ArrowUpDown className="hidden sm:block w-3.5 h-3.5 text-sky-600 shrink-0 mr-1.5" />
              <select
                id="sort-select"
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value as SortOption)}
                className="w-full min-w-0 bg-transparent font-bold text-slate-800 outline-hidden cursor-pointer text-[11px] sm:text-xs pr-5 truncate appearance-none"
              >
                <option value="category_name">ကဏ္ဍ + အက္ခရာ</option>
                <option value="name_asc">အမည် (က→အ)</option>
                <option value="name_desc">အမည် (အ→က)</option>
                <option value="newest">အသစ်ဆုံး</option>
                <option value="oldest">ရှေးအကျဆုံး</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 pointer-events-none shrink-0" />
            </div>
          </div>
        </div>

        {/* Action Controls Toolbar: View Mode + Filter + Excel */}
        <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-100">
          {/* Left Controls: View Mode & Category Status */}
          <div className="flex items-center min-w-0">
            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('grouped')}
                title="ကဏ္ဍအလိုက် အုပ်စုဖွဲ့ပြရန်"
                className={`px-1.5 sm:px-2.5 min-h-[40px] rounded-md text-[11px] sm:text-xs font-bold flex items-center gap-1 whitespace-nowrap transition cursor-pointer ${
                  viewMode === 'grouped'
                    ? 'bg-white text-sky-900 shadow-2xs font-extrabold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="w-3 h-3" />
                <span className="sm:hidden">ကဏ္ဍ</span><span className="hidden sm:inline">ကဏ္ဍအလိုက်</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                title="စာရင်းအတိုင်း တစ်ဆက်တည်း ပြရန်"
                className={`px-1.5 sm:px-2.5 min-h-[40px] rounded-md text-[11px] sm:text-xs font-bold flex items-center gap-1 whitespace-nowrap transition cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-white text-sky-900 shadow-2xs font-extrabold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="w-3 h-3" />
                <span className="sm:hidden">စာရင်း</span><span className="hidden sm:inline">စာရင်းအတိုင်း</span>
              </button>
            </div>

          </div>

          {/* Right Controls: Advance Filter & Excel Export */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setShowAdvancedFilter((prev) => !prev)}
              type="button"
              className={`px-2 sm:px-2.5 min-h-[42px] rounded-xl border text-[11px] sm:text-xs font-bold flex items-center gap-1 whitespace-nowrap transition cursor-pointer ${
                showAdvancedFilter || activeFilterCount > 0
                  ? 'bg-sky-50 border-sky-300 text-sky-900 shadow-2xs'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3 text-sky-600" />
              <span>စစ်ထုတ်ရန်</span>
              {activeFilterCount > 0 && (
                <span className="w-3.5 h-3.5 rounded-full bg-sky-600 text-white text-xs font-bold flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
              {showAdvancedFilter ? (
                <ChevronUp className="hidden sm:block w-3 h-3 text-slate-400" />
              ) : (
                <ChevronDown className="hidden sm:block w-3 h-3 text-slate-400" />
              )}
            </button>

            <button
              onClick={() => exportSchoolsToExcel(filteredSchools, 'Schools_Directory.xlsx').catch(() => toast.error('ဖိုင်ထုတ်ယူရာတွင် အမှားဖြစ်ပွားပါသည်။'))}
              type="button"
              title="လက်ရှိစာရင်းအား Excel ထုတ်ယူမည်"
              className="px-2 sm:px-2.5 min-h-[42px] rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-[11px] sm:text-xs font-bold flex items-center gap-1 whitespace-nowrap transition cursor-pointer shadow-2xs"
            >
              <Download className="w-3 h-3 text-emerald-700" />
              <span>Excel</span>
            </button>
          </div>
        </div>

        {/* Advance Filter Collapsible Panel (နှစ်စဉ်ကြေး အခြေအနေ & ကျောင်းအဆင့် စစ်ထုတ်မှု) */}
        {showAdvancedFilter && (
          <div className="pt-4 border-t border-slate-100 space-y-4 animate-in fade-in duration-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Annual Fee Filter */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  နှစ်စဉ်ကြေး ပေးသွင်းမှု အခြေအနေ:
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => setFeeFilter('all')}
                    type="button"
                    className={`px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      feeFilter === 'all'
                        ? 'bg-sky-900 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    အားလုံး ({loading || loadError ? '—' : schools.length})
                  </button>
                  <button
                    onClick={() => setFeeFilter('paid')}
                    type="button"
                    className={`px-3 py-2.5 rounded-xl text-xs font-semibold transition flex items-center gap-1 cursor-pointer ${
                      feeFilter === 'paid'
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>နှစ်စဉ်ကြေး သွင်းပြီး ({loading || loadError ? '—' : paidCount})</span>
                  </button>
                  <button
                    onClick={() => setFeeFilter('unpaid')}
                    type="button"
                    className={`px-3 py-2.5 rounded-xl text-xs font-semibold transition flex items-center gap-1 cursor-pointer ${
                      feeFilter === 'unpaid'
                        ? 'bg-slate-800 text-white shadow-xs'
                        : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                    }`}
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>နှစ်စဉ်ကြေး မသွင်းရသေး ({loading || loadError ? '—' : unpaidCount})</span>
                  </button>
                </div>
              </div>

              {/* School Level Filter */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  ကျောင်းအဆင့် (မူလ သတ်မှတ်ချက်):
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => handleSelectCategory('all')}
                    type="button"
                    className={`px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      selectedCategoryTab === 'all'
                        ? 'bg-sky-900 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    အဆင့်အားလုံး
                  </button>
                  {availableLevels.map((lvl) => (
                    <button
                      key={lvl.id}
                      onClick={() => handleSelectCategory(lvl.id)}
                      type="button"
                      className={`px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        resolveCategoryValue(selectedCategoryTab) === lvl.id
                          ? 'bg-sky-700 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {lvl.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Zone Filter */}
            <div className="space-y-2 pt-3 border-t border-slate-100">
              <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                <span>ဇုန် အလိုက် စစ်ထုတ်ရန်:</span>
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {ZONE_FILTER_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => handleSelectZone(opt.value)}
                    type="button"
                    className={`px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ` +
                      (selectedZone === opt.value
                        ? 'bg-indigo-700 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200')}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Reset Filters Option */}
            {(activeFilterCount > 0 || searchTerm || selectedCategoryTab !== 'all' || sortOption !== 'category_name' || selectedZone !== 'all') && (
              <div className="flex justify-end pt-1">
                <button
                  onClick={resetFilters}
                  type="button"
                  className="text-xs text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> စစ်ထုတ်မှု အားလုံးကို မူလအတိုင်း ပြန်ထားရန်
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* v24.15 P20: unknown ?zone= — say so instead of a silent empty list. */}
      {isUnknownZone && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-center space-y-2">
          <p className="font-bold text-rose-800 text-sm">ဇုန် မသိပါ — “{selectedZone}” ဟူသော ဇုန် မရှိပါ</p>
          <p className="text-xs text-rose-700">လင့်ခ်ထဲမှ ဇုန်အမည်ကို ပြန်စစ်ပါ၊ သို့မဟုတ် ဇုန်အားလုံးကို ကြည့်ပါ။</p>
          <button
            type="button"
            onClick={() => handleSelectZone('all')}
            className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold rounded-lg transition cursor-pointer"
          >
            ဇုန်အားလုံး ပြန်ကြည့်မည်
          </button>
        </div>
      )}

      {/* 4. SCHOOLS CONTENT DISPLAY */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 animate-pulse">
              <div className="h-6 bg-slate-200 rounded-md w-1/4"></div>
              <div className="space-y-2">
                <div className="h-16 bg-slate-100 rounded-xl"></div>
                <div className="h-16 bg-slate-100 rounded-xl"></div>
              </div>
            </div>
          ))}
        </div>
      ) : loadError ? (
        <div className="p-16 text-center bg-rose-50 rounded-2xl border border-rose-200 shadow-xs space-y-3">
          <SchoolIcon className="w-12 h-12 text-rose-300 mx-auto" />
          <p className="font-bold text-lg text-rose-800">ဒေတာ ဖတ်မရပါ — ပြန်စမ်းကြည့်ပါ</p>
          <p className="text-xs text-rose-700 max-w-md mx-auto">
            ကျောင်းစာရင်း ဖတ်ယူ၍ မရပါ။ အင်တာနက် စစ်ပြီး ပြန်စမ်းကြည့်ပါ — ဤစာမျက်နှာက ပြသော “မရှိသေးပါ” သည် ဒေတာ မရှိခြင်းမဟုတ်ပါ။
          </p>
          <button
            type="button"
            onClick={() => syncData(true)}
            className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs font-bold transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> ပြန်စမ်းကြည့်မည်
          </button>
        </div>
      ) : sortedSchools.length === 0 ? (
        <div className="p-16 text-center text-slate-500 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <SchoolIcon className="w-12 h-12 text-slate-300 mx-auto" />
          <p className="font-bold text-lg text-slate-700">ရှာဖွေမှုနှင့် ကိုက်ညီသော ကျောင်း မတွေ့ရှိပါ</p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            {searchTerm || feeFilter !== 'all' || levelFilter !== 'all' || selectedCategoryTab !== 'all'
              ? 'ရွေးချယ်ထားသော စစ်ထုတ်မှုများ သို့မဟုတ် စာလုံးပေါင်းများကို ပြန်လည်စစ်ဆေးကြည့်ပါ။'
              : 'ကျောင်းအချက်အလက်များ ထည့်သွင်းထားခြင်း မရှိသေးပါ။'}
          </p>
          {(searchTerm || activeFilterCount > 0 || selectedCategoryTab !== 'all') && (
            <button
              onClick={resetFilters}
              type="button"
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 bg-sky-50 text-sky-800 rounded-xl text-xs font-bold hover:bg-sky-100 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> မူလအတိုင်း ပြန်ပြရန်
            </button>
          )}
        </div>
      ) : viewMode === 'grouped' ? (
        /* MODE A: GROUPED BY CATEGORY (Default & User Requested) */
        <div className="space-y-3">
          {/* v24.36: count + expand/collapse + phone toggles in ONE slim row. */}
          <div className="flex items-center gap-1 sm:gap-2 bg-white px-2 sm:px-3 py-1.5 rounded-xl border border-slate-200 text-xs">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="hidden sm:block p-1 rounded-md bg-sky-50 text-sky-700 border border-sky-100 shrink-0">
                <Layers className="w-3.5 h-3.5" />
              </div>
              <span className="font-bold text-slate-800 text-[11px] sm:text-xs whitespace-nowrap">
                ကဏ္ဍ {toBurmeseNumber(groupedCategories.length)} · {toBurmeseNumber(sortedSchools.length)}<span className="hidden sm:inline"> ကျောင်း</span>
              </span>
              {selectedCategoryTab !== 'all' && (
                <button
                  type="button"
                  onClick={() => handleSelectCategory('all')}
                  className="text-[11px] sm:text-xs text-sky-700 hover:text-sky-900 font-bold underline cursor-pointer whitespace-nowrap"
                >
                  အားလုံး
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 ml-auto shrink-0">
              <button
                type="button"
                onClick={expandAllCategories}
                className="px-1.5 sm:px-2.5 min-h-[40px] text-[11px] sm:text-xs font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 rounded-lg transition border border-sky-200 cursor-pointer flex items-center gap-0.5 whitespace-nowrap"
                title="ကျောင်းအဆင့် အားလုံး ဖွင့်ပြရန်"
              >
                <ChevronDown className="hidden sm:block w-3 h-3 text-sky-600" />
                <span>အားလုံးဖွင့်</span>
              </button>
              <button
                type="button"
                onClick={collapseAllCategories}
                className="px-1.5 sm:px-2.5 min-h-[40px] text-[11px] sm:text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition border border-slate-200 cursor-pointer flex items-center gap-0.5 whitespace-nowrap"
                title="ကျောင်းအဆင့် အားလုံး ခေါက်သိမ်းရန်"
              >
                <ChevronUp className="hidden sm:block w-3 h-3 text-slate-500" />
                <span>ခေါက်</span>
              </button>

              <button
                type="button"
                onClick={expandAllPhoneDropdowns}
                className="px-1.5 sm:px-2.5 min-h-[40px] text-[11px] sm:text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition border border-emerald-200 cursor-pointer flex items-center gap-0.5 whitespace-nowrap"
                title="ဖုန်းစာရင်း အားလုံး ဖွင့်ပြရန်"
              >
                <Phone className="hidden sm:block w-3 h-3 text-emerald-600" />
                <span>ဖုန်းဖွင့်</span>
              </button>
              <button
                type="button"
                onClick={collapseAllPhoneDropdowns}
                className="px-1.5 sm:px-2.5 min-h-[40px] text-[11px] sm:text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition border border-slate-200 cursor-pointer flex items-center gap-0.5 whitespace-nowrap"
                title="ဖုန်းစာရင်း အားလုံး ခေါက်ရန်"
              >
                <span>ဖုန်းခေါက်</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {groupedCategories.map((group) => {
            const { config, schools: catSchools } = group;
            const Icon = config.isUnassigned ? Building2 : GraduationCap;
            const isCollapsed = collapsedCategories[config.id] !== false;

            return (
              <section
                key={config.id}
                className={`rounded-2xl border ${config.color.border} bg-white shadow-2xs overflow-hidden transition-all`}
              >
                {/* Category Header */}
                <div
                  onClick={() => toggleCategoryCollapse(config.id)}
                  className={`bg-gradient-to-r ${config.color.headerGradient} p-3.5 sm:p-4.5 flex items-center justify-between gap-2.5 cursor-pointer select-none`}
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/15 backdrop-blur-xs flex items-center justify-center shrink-0 border border-white/20">
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm sm:text-lg font-bold flex flex-wrap items-center gap-1.5 sm:gap-2 leading-snug min-w-0">
                        <span className="truncate">{config.title}</span>
                        <span className="text-xs sm:text-sm font-extrabold px-2 py-0.5 rounded-full bg-white/20 text-white border border-white/30 shrink-0">
                          {toBurmeseNumber(catSchools.length)} ကျောင်း
                        </span>
                      </h3>
                      <p className="text-xs sm:text-sm text-white/80 line-clamp-1 font-normal">
                        {config.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <span className="text-sm font-medium text-white/80 hidden sm:inline">
                      {isCollapsed ? 'ဖွင့်ရန်' : 'ခေါက်ရန်'}
                    </span>
                    <button
                      type="button"
                      className="w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
                      aria-label={isCollapsed ? 'Expand category' : 'Collapse category'}
                    >
                      {isCollapsed ? (
                        <ChevronDown className="w-5 h-5 text-white" />
                      ) : (
                        <ChevronUp className="w-5 h-5 text-white" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Schools list inside this Category */}
                {!isCollapsed && (
                  <div className="p-2.5 sm:p-4 divide-y divide-slate-100 bg-white">
                    {catSchools.map((school, index) => (<ContactsGroupedRow key={school.id} school={school} index={index} config={config} isPhoneOpen={!!openPhoneDropdowns[school.id]} onTogglePhone={togglePhoneDropdown} isLogoBroken={!!brokenLogos[school.id]} onLogoError={handleLogoError} />))}
                  </div>
                )}
              </section>
            );
          })}
          </div>
        </div>
      ) : (
        /* MODE B: FLAT LIST VIEW (Sorted) */
        <div className="space-y-3">
          {sortedSchools.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((s, idx) => (<ContactsListRow key={s.id} school={s} displayIndex={(currentPage - 1) * itemsPerPage + idx + 1} cat={getSchoolCategory(s)} isPhoneOpen={!!openPhoneDropdowns[s.id]} onTogglePhone={togglePhoneDropdown} isLogoBroken={!!brokenLogos[s.id]} onLogoError={handleLogoError} />))}
        </div>
      )}
      {/* Global Pagination Controls — list view only (v24.6: grouped view shows all levels, no paging) */}
      {viewMode === 'list' && sortedSchools.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 mt-6 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">
            စာမျက်နှာ {currentPage} / {Math.ceil(sortedSchools.length / itemsPerPage)} (စုစုပေါင်း {sortedSchools.length} ကျောင်း)
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setCurrentPage(p => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              disabled={currentPage === 1}
              className="px-4 py-2 text-xs font-bold bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" /> ရှေ့သို့
            </button>
            <button
              onClick={() => { setCurrentPage(p => p + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              disabled={currentPage >= Math.ceil(sortedSchools.length / itemsPerPage)}
              className="px-4 py-2 text-xs font-bold bg-sky-100 text-sky-800 rounded-xl hover:bg-sky-200 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center gap-1"
            >
              နောက်သို့ <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
      </div>

      {/* Big-screen layout: xl right rail — zone filter with counts.
          ONE state (selectedZone) shared with the centre filter: picking
          a zone here filters the centre list, and the centre control
          shows the same selection. */}
      <RightRail label="ဘေးဘား">
        <RailCard title="ဇုန်အလိုက် စစ်ထုတ်ရန်">
          <ul className="space-y-1">
            {ZONE_FILTER_OPTIONS.map((opt) => {
              const isSelected = selectedZone === opt.value;
              return (
                <li key={opt.value}>
                  <button
                    type="button"
                    onClick={() => handleSelectZone(opt.value)}
                    aria-pressed={isSelected}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                      isSelected
                        ? 'bg-sky-900 text-white'
                        : 'text-slate-700 hover:bg-sky-50 hover:text-sky-950'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    <span
                      className={`shrink-0 text-xs font-bold px-1.5 py-0.5 rounded-full ${
                        isSelected ? 'bg-sky-700 text-sky-100' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {loading || loadError ? '—' : toBurmeseNumber(railZoneCounts[opt.value] ?? 0)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </RailCard>
        <RailCard title="ဆက်စပ် စာမျက်နှာများ">
          <ul className="space-y-1">
            <li>
              <Link to="/associations" className="block px-2.5 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-950 transition">
                မြို့နယ်အသင်းများ
              </Link>
            </li>
            <li>
              <Link to="/dashboard" className="block px-2.5 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-950 transition">
                ဒက်ရှ်ဘုတ် (စာရင်းအင်း)
              </Link>
            </li>
            <li>
              <Link to="/announcements" className="block px-2.5 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-950 transition">
                ကြေညာချက်များ
              </Link>
            </li>
          </ul>
        </RailCard>
      </RightRail>
    </div>
  );
}
