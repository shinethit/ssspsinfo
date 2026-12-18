// v24.38: universal search — typing ANY information a person can see
// surfaces the record, as they type (user order, the Shining Stars
// pattern). One matcher for every search box and the header search, so
// no box can quietly stay name-only while another is fixed.
//
// What the matcher does:
//  - Myanmar digits fold to Latin both ways (၀၉၁၂၃ finds 09123 and a
//    Latin query finds a Myanmar-digit stored value), case folds.
//  - Every word typed must be found SOMEWHERE in the record, so
//    "တောင်ကြီး ဦးစိုး" finds the Taunggyi school whose person is U Soe
//    even though no single field holds both words.
//  - Numbers also match digits-only, per field: "09 123 456",
//    "09-123456" and "09123456" all find a phone stored any of those
//    ways, and a partial number finds it too. Per field, never across
//    fields, so a fee and a phone cannot join into a false number.
//
// What is deliberately NOT searchable (the allowlists below are the
// point — a search box must not become a way to probe what the page
// never shows): account emails and auth ids, document ids, fee
// transaction ids, image/file URLs, an athlete's date of birth,
// father's name and roll number (the public sports page shows none of
// them), announcement author ids. Everything listed here is shown on
// a public page of this app already; role scoping is unchanged because
// no new data is read — these are the records the pages already load.

import { toLatinDigits } from './myanmarDigits';
import type {
  Announcement,
  Association,
  Athlete,
  DocumentItem,
  EventItem,
  Gallery,
  School,
  SportsEvent,
} from '../types';

export type SearchField = string | number | null | undefined | readonly (string | null | undefined)[];

export const foldSearch = (value: unknown): string =>
  toLatinDigits(String(value ?? '').toLowerCase());

const digitsOf = (value: string): string => value.replace(/[^0-9]/g, '');

function flatten(fields: readonly SearchField[]): string[] {
  const out: string[] = [];
  for (const f of fields) {
    if (Array.isArray(f)) {
      for (const v of f) if (v != null && String(v).trim()) out.push(foldSearch(v));
    } else if (f != null && String(f).trim()) {
      out.push(foldSearch(f));
    }
  }
  return out;
}

/** True when every word of `query` is found somewhere in `fields`. */
export function matchesUniversalQuery(fields: readonly SearchField[], query: string): boolean {
  const q = foldSearch(query).trim();
  if (!q) return true;
  const values = flatten(fields);
  if (values.length === 0) return false;
  const haystack = values.join('\n');
  if (haystack.includes(q)) return true;

  // A number typed with separators ("09 123 456", "09-123-456") is one
  // number, not three words.
  const qDigits = digitsOf(q);
  if (qDigits.length >= 4 && /^[\d\s+\-()./]+$/.test(q)) {
    if (values.some((v) => digitsOf(v).includes(qDigits))) return true;
  }

  return q
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => {
      if (haystack.includes(term)) return true;
      // Digits-only fallback for a NUMBER term only — an alphanumeric
      // term ("doc-id-123") must never match a phone that happens to
      // contain 123.
      if (!/^[\d+\-()./]+$/.test(term)) return false;
      const d = digitsOf(term);
      return d.length >= 3 && values.some((v) => digitsOf(v).includes(d));
    });
}

/** A member school: every public field — people, roles, every phone,
 *  Viber/Telegram, address, level, counts, notes, fee year. */
export function schoolSearchFields(s: School): SearchField[] {
  return [
    s.name, s.level, s.category, s.status,
    s.address, s.township, s.city, s.zone,
    s.studentRange, s.studentCount,
    s.feeAcademicYear, s.feePaidDate, s.feeAmount,
    s.schoolPhone, s.schoolPhone2, s.schoolPhones,
    s.founderName, s.founderPhone, s.founderPhone2, s.founderPhones,
    s.founderViber, s.founderTelegram,
    s.adminName, s.adminPhone, s.adminPhone2, s.adminPhones,
    s.adminViber, s.adminTelegram,
    s.contactName, s.contactRole, s.contactPhone, s.contactPhone2, s.contactPhones,
    s.contactViber, s.contactTelegram,
    s.responsiblePerson1Name, s.responsiblePerson1Role,
    s.responsiblePerson1Phone, s.responsiblePerson1Phone2, s.responsiblePerson1Phones,
    s.responsiblePerson1Viber, s.responsiblePerson1Telegram,
    s.contact2Name, s.contact2Role, s.contact2Phone, s.contact2Phone2, s.contact2Phones,
    s.contact2Viber, s.contact2Telegram,
    s.responsiblePerson2Name, s.responsiblePerson2Role,
    s.responsiblePerson2Phone, s.responsiblePerson2Phone2, s.responsiblePerson2Phones,
    s.responsiblePerson2Viber, s.responsiblePerson2Telegram,
    ...(Array.isArray(s.otherContacts)
      ? s.otherContacts.flatMap((c) => [c?.name, c?.role, c?.phone, c?.viber, c?.telegram])
      : []),
    s.schoolNote, s.note,
  ];
}

export const schoolMatchesQuery = (s: School, query: string): boolean =>
  matchesUniversalQuery(schoolSearchFields(s), query);

export function announcementSearchFields(a: Announcement): SearchField[] {
  return [
    a.title, a.body, a.category, a.eventDate, a.publishedAt,
    (a as { zone?: string }).zone,
  ];
}

export function associationSearchFields(a: Association): SearchField[] {
  return [
    a.name, a.township, a.address, a.phone, a.email, a.description,
    ...(Array.isArray(a.members)
      ? a.members.flatMap((m) => [m?.name, m?.role, m?.school, m?.phone, m?.viber, m?.telegram])
      : []),
  ];
}

export function eventSearchFields(e: EventItem): SearchField[] {
  return [
    e.title, e.description, e.date, e.time, e.location,
    e.schoolName, e.zone, e.eventType, e.capacity,
  ];
}

export function documentSearchFields(d: DocumentItem): SearchField[] {
  return [d.title, d.category, d.fileType, d.fileSize, d.uploadedAt];
}

export function gallerySearchFields(g: Gallery): SearchField[] {
  return [g.title, g.album, g.createdAt];
}

export function sportsEventSearchFields(e: SportsEvent): SearchField[] {
  return [
    e.title, e.sportType, e.status, e.startDate, e.startTime, e.location,
    ...(Array.isArray(e.results)
      ? e.results.flatMap((r) => [
          r?.teamA, r?.playerA, r?.scoreA, r?.teamB, r?.playerB, r?.scoreB,
          r?.winner, r?.medal, r?.secondPlace, r?.thirdPlace, r?.matchTime,
        ])
      : []),
  ];
}

/** Public athlete fields only — never date of birth, father's name or
 *  roll number, which no public page shows. */
export function athleteSearchFields(a: Athlete): SearchField[] {
  return [a.name, a.age, a.grade, a.school, a.gender, a.sports];
}
