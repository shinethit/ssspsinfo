// v24.25: Excel merge-update planning for EXISTING schools.
//
// The plain Excel import (Admin.tsx handleExcelUpload) only ever creates
// schools and skips name+township duplicates, so it can never backfill a
// field (township, zone, level...) onto a school that already exists.
// This module plans the opposite operation: match each Excel row to an
// existing school and diff ONLY the five safe fields below. It is pure
// logic — no Firestore, no React — so the matching rules are unit-tested
// in excelMerge.test.ts and the Admin page only renders the plan and
// writes the confirmed changes through the normal updateSchool path.
//
// Deliberately NOT used here: normalizeSchoolRow (src/lib/excel.ts). It
// fills defaults for empty cells (an empty level becomes '၁။ အထက်တန်း',
// an empty studentRange becomes '0-100', fees/year/status are parsed) —
// in merge mode an empty cell must mean "leave the stored value alone",
// so rows are read raw and only non-empty allowed cells are considered.
// Every other column (all fee columns included) is ignored.

export type MergeField = 'level' | 'address' | 'township' | 'city' | 'zone';

export interface MergeFieldDef {
  field: MergeField;
  label: string;
  headers: string[];
}

// The ONLY fields merge mode may change, with the template header first
// and the spellings normalizeSchoolRow also accepts after it.
export const MERGE_FIELDS: MergeFieldDef[] = [
  { field: 'level', label: 'ကျောင်းအဆင့်', headers: ['ကျောင်းအဆင့် *', 'ကျောင်းအဆင့်', 'level'] },
  { field: 'address', label: 'ကျောင်းလိပ်စာ', headers: ['ကျောင်းလိပ်စာ', 'လိပ်စာ', 'address'] },
  { field: 'township', label: 'မြို့နယ်', headers: ['မြို့နယ်', 'township'] },
  { field: 'city', label: 'မြို့', headers: ['မြို့', 'city'] },
  { field: 'zone', label: 'ဇုန်', headers: ['ဇုန်', 'ဇုံ', 'zone'] },
];

const NAME_HEADERS = ['ကျောင်းအမည် *', 'ကျောင်းအမည်', 'name'];

export interface MergeSchoolLike {
  id: string;
  name: string;
  level?: string;
  address?: string;
  township?: string;
  city?: string;
  zone?: string;
}

export interface MergeChange {
  field: MergeField;
  label: string;
  oldValue: string;
  newValue: string;
}

export interface MergeUpdate {
  schoolId: string;
  schoolName: string;
  rowNumbers: number[];
  changes: MergeChange[];
}

export interface MergeRowIssue {
  rowNumber: number;
  name: string;
  // For ambiguous rows: the same-name candidates that could not be
  // separated, shown in the preview so the admin sees why it was skipped.
  candidates?: string[];
}

export interface ExcelMergePlan {
  totalRows: number;
  updates: MergeUpdate[];
  unchanged: { rowNumber: number; name: string; schoolName: string }[];
  noMatch: MergeRowIssue[];
  ambiguous: MergeRowIssue[];
  updateSchoolCount: number;
  updateFieldCount: number;
}

const ZERO_WIDTH = /[\u200B\u200C\u200D\uFEFF]/g;

// Matching key: trim, collapse internal whitespace, strip zero-width
// characters, lowercase. The association list carries zero-width chars
// inside some names and the app names were typed separately, so exact
// string equality would miss real matches.
export const normalizeMergeKey = (value: unknown): string =>
  String(value ?? '')
    .replace(ZERO_WIDTH, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

// Stored/new value form: same cleanup as the key but case is preserved.
export const cleanMergeValue = (value: unknown): string =>
  String(value ?? '')
    .replace(ZERO_WIDTH, '')
    .replace(/\s+/g, ' ')
    .trim();

const cellValue = (row: Record<string, any>, headers: string[]): string => {
  for (const h of headers) {
    const v = cleanMergeValue(row[h]);
    if (v) return v;
  }
  return '';
};

const candidateLabel = (s: MergeSchoolLike): string => {
  const parts = [s.name];
  if (cleanMergeValue(s.township)) parts.push(`မြို့နယ်: ${cleanMergeValue(s.township)}`);
  if (cleanMergeValue(s.zone)) parts.push(`ဇုန်: ${cleanMergeValue(s.zone)}`);
  return parts.join(' · ');
};

/**
 * Plan a merge-update from raw Excel rows (sheet_to_json output, header
 * row already consumed; first data row is spreadsheet row 2).
 *
 * Matching: normalized name. When several existing schools share that
 * name, keep only candidates whose township matches the row township or
 * whose zone matches the row zone (each filter applies only when the row
 * actually carries that value); exactly one survivor matches, anything
 * else is ambiguous and skipped. No name match is skipped. A school is
 * NEVER created here.
 *
 * Diff: only MERGE_FIELDS, only non-empty cells, old == new is
 * unchanged and not written. Two rows hitting the same school are
 * planned against a working copy, so the school appears once with the
 * net change per field.
 */
export const planExcelMerge = (
  rows: Record<string, any>[],
  schools: MergeSchoolLike[],
): ExcelMergePlan => {
  const working = new Map<string, MergeSchoolLike>();
  for (const s of schools) working.set(s.id, { ...s });
  const updatesById = new Map<string, MergeUpdate>();
  const unchanged: ExcelMergePlan['unchanged'] = [];
  const noMatch: MergeRowIssue[] = [];
  const ambiguous: MergeRowIssue[] = [];

  rows.forEach((row, i) => {
    const rowNumber = i + 2; // +1 header row, +1 for 1-based numbering
    const name = cellValue(row, NAME_HEADERS);
    if (!name) {
      noMatch.push({ rowNumber, name: '(အမည်မပါ)' });
      return;
    }
    const nameKey = normalizeMergeKey(name);
    const candidates = [...working.values()].filter(
      (s) => normalizeMergeKey(s.name) === nameKey,
    );
    if (candidates.length === 0) {
      noMatch.push({ rowNumber, name });
      return;
    }
    let school: MergeSchoolLike | undefined;
    if (candidates.length === 1) {
      school = candidates[0];
    } else {
      const rowTownship = cellValue(row, MERGE_FIELDS[2].headers);
      const rowZone = cellValue(row, MERGE_FIELDS[4].headers);
      const survivors = candidates.filter(
        (s) =>
          (rowTownship !== '' &&
            normalizeMergeKey(s.township) === normalizeMergeKey(rowTownship)) ||
          (rowZone !== '' &&
            normalizeMergeKey(s.zone) === normalizeMergeKey(rowZone)),
      );
      if (survivors.length !== 1) {
        ambiguous.push({
          rowNumber,
          name,
          candidates: candidates.map(candidateLabel),
        });
        return;
      }
      school = survivors[0];
    }

    const changes: MergeChange[] = [];
    for (const def of MERGE_FIELDS) {
      const newValue = cellValue(row, def.headers);
      if (!newValue) continue; // empty cell = leave stored value alone
      const oldValue = cleanMergeValue(school[def.field]);
      if (oldValue === newValue) continue; // unchanged, not written
      changes.push({ field: def.field, label: def.label, oldValue, newValue });
    }
    if (changes.length === 0) {
      unchanged.push({ rowNumber, name, schoolName: school.name });
      return;
    }

    // Apply to the working copy so a later row for the same school diffs
    // against the planned state, and fold into one update entry whose
    // oldValue stays the ORIGINAL stored value.
    const target = working.get(school.id)!;
    let entry = updatesById.get(school.id);
    if (!entry) {
      entry = { schoolId: school.id, schoolName: school.name, rowNumbers: [], changes: [] };
      updatesById.set(school.id, entry);
    }
    entry.rowNumbers.push(rowNumber);
    for (const change of changes) {
      target[change.field] = change.newValue;
      const existing = entry.changes.find((c) => c.field === change.field);
      if (existing) {
        existing.newValue = change.newValue;
      } else {
        entry.changes.push({ ...change });
      }
    }
    // A later row may revert a field to its original value; drop the
    // net-zero change so it is never written.
    entry.changes = entry.changes.filter((c) => c.oldValue !== c.newValue);
  });

  const updates = [...updatesById.values()].filter((u) => u.changes.length > 0);
  return {
    totalRows: rows.length,
    updates,
    unchanged,
    noMatch,
    ambiguous,
    updateSchoolCount: updates.length,
    updateFieldCount: updates.reduce((n, u) => n + u.changes.length, 0),
  };
};

// The exact write payload for one planned update: allowed fields only,
// nothing else (no fees, no status, no owner, no timestamps — the
// updateSchool path stamps updatedAt itself).
export const buildMergePayload = (update: MergeUpdate): Partial<Record<MergeField, string>> => {
  const payload: Partial<Record<MergeField, string>> = {};
  for (const change of update.changes) payload[change.field] = change.newValue;
  return payload;
};
