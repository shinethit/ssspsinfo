// v24.26: Admin address fill from the bundled nationwide-list match
// table (src/data/addressMatchTable.ts). Pure planning logic — no
// Firestore, no React — unit-tested in addressUpdate.test.ts; the Admin
// page renders the preview and writes confirmed fills through the
// normal updateSchool path.
//
// Semantics are FILL-EMPTY-ONLY, per field (address / township / city):
// a stored non-empty value is never overwritten. If it differs from the
// list value it is listed as a conflict for manual checking. Manual
// rows (မသွယ်(၁)/(၂), New Light / Future Star campuses, လမ်းပြကြယ်,
// UTE duplicate, Htet Mahar, အောင်ဘရားသား) and duplicate live names are
// never auto-applied. Schools are never created; fees, phones, logo,
// zone and level are never touched. Re-running after a successful apply
// plans zero writes (everything becomes skip-identical).
//
// This is deliberately different from excelMerge (v24.25), which diffs
// and overwrites from an uploaded file; that behaviour is unchanged.

export type AddressField = 'address' | 'township' | 'city';

export const ADDRESS_FIELD_LABELS: Record<AddressField, string> = {
  address: 'လိပ်စာ',
  township: 'မြို့နယ်',
  city: 'မြို့',
};

export interface AddressMatchEntry {
  name: string;
  township: string;
  address: string;
  city: string;
  serial: number;
  manual: boolean;
}

export interface AddressSchoolLike {
  id: string;
  name: string;
  address?: string;
  township?: string;
  city?: string;
}

export interface AddressFill {
  field: AddressField;
  label: string;
  newValue: string;
}

export interface AddressConflict {
  field: AddressField;
  label: string;
  storedValue: string;
  listValue: string;
}

export interface AddressSchoolPlan {
  schoolId: string;
  schoolName: string;
  serial: number;
  fills: AddressFill[];
  conflicts: AddressConflict[];
}

export interface AddressUpdatePlan {
  /** Live schools scanned; the five counts below sum to this. */
  scanned: number;
  /** Schools with at least one empty field to fill. */
  willFill: AddressSchoolPlan[];
  /** Matched, nothing to fill, no conflict (already identical/empty-list). */
  skipIdentical: string[];
  /** Matched, nothing to fill, but a stored value differs (never overwritten). */
  conflictOnly: AddressSchoolPlan[];
  /** Live schools with no match-table entry at all. */
  notFound: string[];
  /** Manual-table rows + duplicate live names: listed, never applied. */
  manual: { name: string; reason: string }[];
  /** Match-table entries whose school is not in the live list. */
  entriesNotFound: string[];
  fillSchoolCount: number;
  fillFieldCount: number;
  conflictFieldCount: number;
}

const ZERO_WIDTH = /[\u200B\u200C\u200D\uFEFF]/g;

// Same name-matching key as excelMerge: trim, collapse whitespace,
// strip zero-width characters, lowercase.
export const normalizeAddressKey = (value: unknown): string =>
  String(value ?? '')
    .replace(ZERO_WIDTH, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

// Space-insensitive key, used ONLY to detect duplicates like the live
// "UTE" / "U T E" pair: both must be treated as ambiguous, never
// auto-filled.
const compactKey = (value: unknown): string =>
  normalizeAddressKey(value).replace(/\s+/g, '');

const cleanValue = (value: unknown): string =>
  String(value ?? '')
    .replace(ZERO_WIDTH, '')
    .replace(/\s+/g, ' ')
    .trim();

// Stored township may carry the မြို့နယ် suffix ("တောင်ကြီးမြို့နယ်") while
// the list prints the bare name ("တောင်ကြီး") — same township, not a
// conflict. Comparison only; the stored value is never rewritten.
const townshipKey = (value: unknown): string =>
  normalizeAddressKey(value).replace(/မြို့နယ်$/, '').trim();

function fieldState(
  field: AddressField,
  storedRaw: string | undefined,
  listValue: string,
): 'fill' | 'identical' | 'conflict' | 'no-list-value' {
  const list = cleanValue(listValue);
  if (!list) return 'no-list-value';
  const stored = cleanValue(storedRaw);
  if (!stored) return 'fill';
  const same =
    field === 'township'
      ? townshipKey(stored) === townshipKey(list)
      : normalizeAddressKey(stored) === normalizeAddressKey(list);
  return same ? 'identical' : 'conflict';
}

export function planAddressUpdate(
  entries: AddressMatchEntry[],
  schools: AddressSchoolLike[],
): AddressUpdatePlan {
  const entryByKey = new Map<string, AddressMatchEntry>();
  for (const e of entries) entryByKey.set(normalizeAddressKey(e.name), e);

  // Duplicate live names (exact key or space-insensitive) are ambiguous.
  const compactCounts = new Map<string, number>();
  for (const s of schools) {
    const k = compactKey(s.name);
    compactCounts.set(k, (compactCounts.get(k) ?? 0) + 1);
  }

  const willFill: AddressSchoolPlan[] = [];
  const skipIdentical: string[] = [];
  const conflictOnly: AddressSchoolPlan[] = [];
  const notFound: string[] = [];
  const manual: { name: string; reason: string }[] = [];
  const matchedEntryKeys = new Set<string>();

  for (const school of schools) {
    const entry = entryByKey.get(normalizeAddressKey(school.name));
    if (entry) matchedEntryKeys.add(normalizeAddressKey(entry.name));

    if ((compactCounts.get(compactKey(school.name)) ?? 0) > 1) {
      manual.push({ name: school.name, reason: 'အမည်တူ ကျောင်း နှစ်ကျောင်း ရှိနေသည်' });
      continue;
    }
    if (!entry) {
      notFound.push(school.name);
      continue;
    }
    if (entry.manual) {
      manual.push({ name: school.name, reason: 'ကိုယ်တိုင် စစ်ဆေးရန် သတ်မှတ်ထားသည်' });
      continue;
    }

    const fills: AddressFill[] = [];
    const conflicts: AddressConflict[] = [];
    const targets: [AddressField, string | undefined, string][] = [
      ['address', school.address, entry.address],
      ['township', school.township, entry.township],
      ['city', school.city, entry.city],
    ];
    for (const [field, stored, listValue] of targets) {
      const state = fieldState(field, stored, listValue);
      if (state === 'fill') {
        fills.push({ field, label: ADDRESS_FIELD_LABELS[field], newValue: cleanValue(listValue) });
      } else if (state === 'conflict') {
        conflicts.push({
          field,
          label: ADDRESS_FIELD_LABELS[field],
          storedValue: cleanValue(stored),
          listValue: cleanValue(listValue),
        });
      }
    }

    const plan: AddressSchoolPlan = {
      schoolId: school.id,
      schoolName: school.name,
      serial: entry.serial,
      fills,
      conflicts,
    };
    if (fills.length > 0) willFill.push(plan);
    else if (conflicts.length > 0) conflictOnly.push(plan);
    else skipIdentical.push(school.name);
  }

  const entriesNotFound = entries
    .filter((e) => !matchedEntryKeys.has(normalizeAddressKey(e.name)))
    .map((e) => e.name);

  return {
    scanned: schools.length,
    willFill,
    skipIdentical,
    conflictOnly,
    notFound,
    manual,
    entriesNotFound,
    fillSchoolCount: willFill.length,
    fillFieldCount: willFill.reduce((n, p) => n + p.fills.length, 0),
    conflictFieldCount:
      willFill.reduce((n, p) => n + p.conflicts.length, 0) +
      conflictOnly.reduce((n, p) => n + p.conflicts.length, 0),
  };
}

/** The exact partial update for one school: fill fields only, nothing else. */
export function buildAddressPayload(
  plan: AddressSchoolPlan,
): Partial<Record<AddressField, string>> {
  const payload: Partial<Record<AddressField, string>> = {};
  for (const fill of plan.fills) payload[fill.field] = fill.newValue;
  return payload;
}

/** Decode match-table tuples (src/data/addressMatchTable.ts). */
export function decodeAddressMatchRows(
  rows: ReadonlyArray<readonly [string, string, string, string, number, number]>,
): AddressMatchEntry[] {
  return rows.map((r) => ({
    name: r[0],
    township: r[1],
    address: r[2],
    city: r[3],
    serial: r[4],
    manual: r[5] === 1,
  }));
}

/** Windows path separator normalisation (delivery-time path checks). */
export const normalizeAddressPath = (p: string): string => p.split('\\').join('/');
