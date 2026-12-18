// v24.26: pure search/filter logic for the nationwide school list page.
// Kept separate from the dataset module so it is unit-testable without
// loading 2,020 rows, and so the dataset is imported only by the lazy
// page chunk. Two curricula (အစိုးရသင်ရိုး / နိုင်ငံတကာသင်ရိုး) are never
// mixed: curriculum is filtered first, then status — closed schools
// (ပိတ်သိမ်း / ပိတ်သိမ်းခွင့်ပြု, labelled exactly as printed) NEVER
// appear in the approved view or its search results.

import { toLatinDigits } from './myanmarDigits';
import { matchesUniversalQuery, type SearchField } from './universalSearch';

export interface NationwideSchool {
  curriculum: string;
  serial: number;
  serialPrinted: string;
  region: string;
  township: string;
  name: string;
  level: string;
  grades: string;
  address: string;
  note: string;
  status: string;
  closed: boolean;
  source: string;
  sourcePhotoNo: number | null;
  sourcePageRow: number | null;
}

export type NationwideTab = 'approved' | 'closed';

export interface NationwideFilters {
  curriculum: string;
  tab: NationwideTab;
  query: string;
  region: string; // '' = all, printed value within the curriculum
  township: string; // '' = all
  level: string; // '' = all, level as printed in the list
}

export const NATIONAL_CURRICULUM = 'အစိုးရသင်ရိုး';
export const INTERNATIONAL_CURRICULUM = 'နိုင်ငံတကာသင်ရိုး';
export const APPROVED_STATUS = 'ခွင့်ပြု';

export const EMPTY_NATIONWIDE_FILTERS: NationwideFilters = {
  curriculum: NATIONAL_CURRICULUM,
  tab: 'approved',
  query: '',
  region: '',
  township: '',
  level: '',
};

export const NATIONWIDE_PAGE_SIZE = 30;

type NationwideTuple = readonly [
  number, number, number, number, string, number, number,
  string, string, number, number, number, number,
];

/** Decode dictionary-encoded tuples (src/data/nationwideSchools.ts). */
export function decodeNationwideRows(
  rows: ReadonlyArray<NationwideTuple>,
  curricula: string[],
  statuses: string[],
  sources: string[],
  regions: string[],
  townships: string[],
  levels: string[],
  grades: string[],
): NationwideSchool[] {
  return rows.map((r) => {
    const status = statuses[r[9]] ?? '';
    return {
      curriculum: curricula[r[0]] ?? '',
      serial: r[1],
      // serial_printed in the source JSON is the Myanmar-digit serial.
      serialPrinted: String(r[1]).replace(/[0-9]/g, (d) => '၀၁၂၃၄၅၆၇၈၉'[Number(d)]),
      region: regions[r[2]] ?? '',
      township: townships[r[3]] ?? '',
      name: r[4],
      level: levels[r[5]] ?? '',
      grades: grades[r[6]] ?? '',
      address: r[7],
      note: r[8],
      status,
      closed: status !== APPROVED_STATUS,
      source: sources[r[10]] ?? '',
      sourcePhotoNo: r[11] === 0 ? null : r[11],
      sourcePageRow: r[12] === 0 ? null : r[12],
    };
  });
}

// Search fold: lowercase + Myanmar digits -> Latin, so "၁၂" finds "12"
// and English names match case-insensitively (Contacts precedent).
export const foldNationwideSearch = (value: string): string =>
  toLatinDigits(String(value ?? '').toLowerCase());

const inView = (s: NationwideSchool, curriculum: string, tab: NationwideTab): boolean =>
  s.curriculum === curriculum && (tab === 'approved' ? !s.closed : s.closed);

/** v24.38: every printed field — serial, level, grades, note, status
 *  and curriculum included (the old haystack was name/address/
 *  township/region only, so a level or a serial found nothing). The
 *  curriculum + closed-tab guard in filterNationwideSchools still runs
 *  FIRST: no query leaks a closed school into the approved view. */
export function nationwideSearchFields(s: NationwideSchool): SearchField[] {
  return [
    s.name, s.address, s.township, s.region, s.level, s.grades,
    s.note, s.status, s.curriculum, s.serial, s.serialPrinted, s.source,
  ];
}

export function filterNationwideSchools(
  schools: NationwideSchool[],
  filters: NationwideFilters,
): NationwideSchool[] {
  const q = foldNationwideSearch(filters.query.trim());
  return schools.filter((s) => {
    // Curriculum + tab first: no query can leak another curriculum or
    // a closed school into the approved view.
    if (!inView(s, filters.curriculum, filters.tab)) return false;
    if (filters.region && s.region !== filters.region) return false;
    if (filters.township && s.township !== filters.township) return false;
    if (filters.level && s.level !== filters.level) return false;
    if (q && !matchesUniversalQuery(nationwideSearchFields(s), filters.query)) return false;
    return true;
  });
}

/** Regions in the current curriculum+tab, dataset order, with counts.
 *  Printed values differ per curriculum (ရှမ်း(တ) vs ရှမ်း(တောင်)) and
 *  are never harmonised. */
export function nationwideRegionCounts(
  schools: NationwideSchool[],
  curriculum: string,
  tab: NationwideTab,
): { region: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const s of schools) {
    if (!inView(s, curriculum, tab)) continue;
    counts.set(s.region, (counts.get(s.region) ?? 0) + 1);
  }
  return [...counts.entries()].map(([region, count]) => ({ region, count }));
}

/**
 * Townships for the cascade: only townships that actually occur in the
 * selected region (within curriculum+tab), dataset order. A township
 * name can occur in two regions, so this scans rows, not the dictionary.
 */
export function nationwideTownships(
  schools: NationwideSchool[],
  curriculum: string,
  tab: NationwideTab,
  region: string,
): string[] {
  const seen: string[] = [];
  for (const s of schools) {
    if (!inView(s, curriculum, tab)) continue;
    if (region && s.region !== region) continue;
    if (!seen.includes(s.township)) seen.push(s.township);
  }
  return seen;
}

/** Levels as printed, present in the current curriculum+tab, dataset order. */
export function nationwideLevels(
  schools: NationwideSchool[],
  curriculum: string,
  tab: NationwideTab,
): string[] {
  const seen: string[] = [];
  for (const s of schools) {
    if (!inView(s, curriculum, tab)) continue;
    if (!seen.includes(s.level)) seen.push(s.level);
  }
  return seen;
}

/** One page slice; page is clamped into range. Never renders all rows. */
export function paginateNationwide<T>(
  items: T[],
  page: number,
  pageSize: number = NATIONWIDE_PAGE_SIZE,
): { pageItems: T[]; page: number; pageCount: number } {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const clamped = Math.min(Math.max(1, page), pageCount);
  const start = (clamped - 1) * pageSize;
  return { pageItems: items.slice(start, start + pageSize), page: clamped, pageCount };
}

/** Windows path separator normalisation (delivery-time path checks). */
export const normalizeNationwidePath = (p: string): string => p.split('\\').join('/');

/**
 * v24.42 (audit defect): what a /nationwide-schools URL asks the page
 * to show. The header (universal) search navigates to this SAME route
 * while the page is already open, and react-router does not remount it,
 * so the page must re-read the URL on every navigation instead of
 * trusting useState initialisers that ran once at first mount.
 *  - ?tab=colleges[&search=..]      -> the colleges tab + its query
 *  - ?search=/&curriculum=/&tab=approved|closed -> that school list
 *  - a clean URL (manual tab taps clear the params) -> null: keep
 *    whatever the person just tapped, never snap back to a default.
 */
export type NationwideUrlIntent =
  | { kind: 'colleges'; query: string }
  | { kind: 'schools'; curriculum: string; tab: NationwideTab; query: string }
  | null;

export function parseNationwideUrl(params: URLSearchParams): NationwideUrlIntent {
  const tab = params.get('tab');
  const search = params.get('search') || '';
  if (tab === 'colleges') return { kind: 'colleges', query: search };
  const curriculum = params.get('curriculum');
  if (!search && !curriculum && tab !== 'approved' && tab !== 'closed') return null;
  return {
    kind: 'schools',
    curriculum: curriculum === INTERNATIONAL_CURRICULUM ? INTERNATIONAL_CURRICULUM : NATIONAL_CURRICULUM,
    tab: tab === 'closed' ? 'closed' : 'approved',
    query: search,
  };
}
