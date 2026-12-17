// v24.25: Excel merge-update planning for EXISTING schools.
// v24.32: extended to backfill annual-fee data in one upload — student
// range, exact student count, annual-fee amount, paid status and the
// fee academic year join the five original fields, under the same rules.
//
// The plain Excel import (Admin.tsx handleExcelUpload) only ever creates
// schools and skips name+township duplicates, so it can never backfill a
// field (township, zone, level, fee...) onto a school that already
// exists. This module plans the opposite operation: match each Excel row
// to an existing school and diff ONLY the fields below. It is pure logic
// — no Firestore, no React — so the matching/fee rules are unit-tested
// in excelMerge.test.ts and the Admin page only renders the plan and
// writes the confirmed changes through the normal write paths
// (updateSchool, recordAnnualFeePayment, and the toggle-OFF clear).
//
// Deliberately NOT used here: normalizeSchoolRow (src/lib/excel.ts). It
// fills defaults for empty cells (an empty level becomes '၁။ အထက်တန်း',
// an empty studentRange becomes '0-100', a missing year becomes the
// global year) — in merge mode an empty cell must mean "leave the stored
// value alone", so rows are read raw and only non-empty allowed cells are
// considered. The cell PARSERS are shared with the plain import
// (parseSchoolFeePaid / parseSchoolStudentRange / parseSchoolNumber), so
// both paths accept exactly the same paid tokens, range bands, headers
// and Myanmar digits. Every other column (phones, notes...) is ignored.
//
// Fee semantics mirror the existing manual paths exactly (v24.32):
//  - Marking paid is NEVER a bare flag: the plan carries a `payment`
//    action and Admin records it through recordAnnualFeePayment
//    (transaction + voucher + flag together, src/lib/finance.ts), the
//    same path as the fee modal and the plain Excel import.
//  - Already paid for the same year with the same amount: nothing is
//    planned and no payment is recorded again (no duplicate voucher).
//  - Amount/year edited on an already-paid school without a new payment
//    (same year, or paid cell blank) is what the per-school edit form
//    does: the school doc changes, the old transaction/voucher does not.
//    The preview flags it with a warning. (Calling
//    recordAnnualFeePayment here would REUSE the old transaction and
//    silently revert the amount the preview just showed.)
//  - Explicit 'မသွင်းရသေး' on a paid school mirrors toggle-OFF
//    (Admin.tsx handleToggleSchoolFee): flag off, fee amount / paid date
//    / year / voucher / transaction id cleared, transaction history
//    kept. A fee amount or year typed in the SAME row is kept (written
//    back after the clear) instead of being wiped; blank ones are shown
//    in the preview as cleared.
//  - Paid with no usable amount: warning, no payment record, the row's
//    other changes still apply (the plain import keeps the row too).
//  - A BLANK year cell on a payment row means the CURRENT year, never the
//    stored one (v24.32 audit A1). The fee modal deliberately prefills
//    getCurrentAcademicYear() unless the stored year already is this year
//    (AdminSchoolManager.tsx openFeeModal: "prefilling a stale stored year
//    let the admin record last year's payment by mistake"). Reusing a
//    stale stored year here recorded the payment for last year — or, on a
//    school paid last year for the same amount, silently did nothing at
//    all. The fallback applies ONLY when a payment needs a year: a row
//    with no paid flag and a blank year never touches feeAcademicYear.

import {
  getCurrentAcademicYear,
  isValidAcademicYear,
  normalizeAcademicYear,
} from './academicYear';
import { parseSchoolFeePaid, parseSchoolNumber, parseSchoolStudentRange } from './excel';
import { parseStoredDate } from './myanmarDate';
import { toMyanmarDigits } from './myanmarDigits';
import { STUDENT_RANGE_TIERS } from '../types';

export type MergeTextField = 'level' | 'address' | 'township' | 'city' | 'zone';
export type MergeField =
  | MergeTextField
  | 'studentRange'
  | 'studentCount'
  | 'feeAmount'
  | 'isAnnualFeePaid'
  | 'feeAcademicYear';

export interface MergeFieldDef {
  field: MergeTextField;
  label: string;
  headers: string[];
}

// The original five text fields, with the template header first and the
// spellings normalizeSchoolRow also accepts after it.
export const MERGE_FIELDS: MergeFieldDef[] = [
  { field: 'level', label: 'ကျောင်းအဆင့်', headers: ['ကျောင်းအဆင့် *', 'ကျောင်းအဆင့်', 'level'] },
  { field: 'address', label: 'ကျောင်းလိပ်စာ', headers: ['ကျောင်းလိပ်စာ', 'လိပ်စာ', 'address'] },
  { field: 'township', label: 'မြို့နယ်', headers: ['မြို့နယ်', 'township'] },
  { field: 'city', label: 'မြို့', headers: ['မြို့', 'city'] },
  { field: 'zone', label: 'ဇုန်', headers: ['ဇုန်', 'ဇုံ', 'zone'] },
];

// v24.32: the backfill columns. Header lists are exactly the aliases
// normalizeSchoolRow accepts (template header first), including the
// export header 'နှစ်စဉ်ကြေး အခြေအနေ', so a re-uploaded export and the
// import template both read the same way here.
export const MERGE_STUDENT_RANGE_HEADERS = ['ကျောင်းသားဦးရေ Range', 'studentRange', 'Range', 'ကျောင်းသား Range'];
export const MERGE_STUDENT_COUNT_HEADERS = ['တိကျသော ကျောင်းသားဦးရေ', 'studentCount', 'ကျောင်းသားဦးရေ'];
export const MERGE_FEE_AMOUNT_HEADERS = ['နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)', 'feeAmount', 'ပမာဏ', 'နှုန်းထား'];
export const MERGE_FEE_PAID_HEADERS = [
  'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)',
  'နှစ်စဉ်ကြေး (ပေးပြီး / မပေးရသေး)',
  'နှစ်စဉ်ကြေး အခြေအနေ',
  'isAnnualFeePaid',
  'နှစ်စဉ်ကြေး',
  'annualFee',
];
export const MERGE_FEE_YEAR_HEADERS = ['ပညာသင်နှစ်', 'feeAcademicYear'];
export const MERGE_FEE_DATE_HEADERS = ['ကြေးပေးသွင်းသည့်ရက်', 'feePaidDate'];

const NAME_HEADERS = ['ကျောင်းအမည် *', 'ကျောင်းအမည်', 'name'];

// parseSchoolFeePaid answers only true/false, so an unknown word would
// read as unpaid. In merge mode "unpaid" must be said explicitly — these
// tokens set paid=false, the paid tokens set true, anything else in a
// non-empty cell makes the row invalid instead of being guessed.
const UNPAID_TOKENS = new Set([
  'မသွင်းရသေး', 'မပေးရသေး', 'မပေးသွင်းရသေး', 'မဟုတ်',
  'no', 'false', '0', 'unpaid', '✗', '✘', '×',
]);

export interface MergeSchoolLike {
  id: string;
  name: string;
  level?: string;
  address?: string;
  township?: string;
  city?: string;
  zone?: string;
  studentRange?: string;
  studentCount?: number | null;
  feeAmount?: number | null;
  isAnnualFeePaid?: boolean;
  feeAcademicYear?: string;
  feePaidDate?: string;
}

export interface MergeChange {
  field: MergeField;
  label: string;
  oldValue: string;
  newValue: string;
  // Typed value to write (string / number / boolean). Absent on a
  // `cleared` change, which is display-only: the toggle-OFF clear in
  // Admin removes the stored field.
  value?: string | number | boolean;
  cleared?: boolean;
}

// What Admin must do about the fee, beyond the plain school-doc payload.
//  - payment: recordAnnualFeePayment(amount, academicYear, paidDate or
//    today) — it writes isAnnualFeePaid / feeAmount / feeAcademicYear /
//    feePaidDate / voucher itself, so those fields stay OUT of the plain
//    payload (a reused transaction mirrors its own amount; the payload
//    must not overwrite that mirror).
//  - clear: the toggle-OFF deleteField() write, then keepFeeAmount /
//    keepFeeAcademicYear (typed in the same row) go back in the payload.
export type MergeFeeAction =
  | { kind: 'payment'; amount: number; academicYear: string; paidDate?: string }
  | { kind: 'clear'; keepFeeAmount?: number; keepFeeAcademicYear?: string };

export interface MergeUpdate {
  schoolId: string;
  schoolName: string;
  rowNumbers: number[];
  changes: MergeChange[];
  feeAction?: MergeFeeAction;
}

export interface MergeRowIssue {
  rowNumber: number;
  name: string;
  // For ambiguous rows: the same-name candidates that could not be
  // separated, shown in the preview so the admin sees why it was skipped.
  candidates?: string[];
  // For invalid rows: why the row was skipped, in plain Burmese.
  reason?: string;
}

export interface MergeWarning {
  rowNumber: number;
  name: string;
  message: string;
}

export interface ExcelMergePlan {
  totalRows: number;
  // Rows matched to one school and considered (updates + unchanged).
  // totalRows = matchedRowCount + noMatch + ambiguous + invalid +
  // duplicates, so every row is accounted for in the preview.
  matchedRowCount: number;
  updates: MergeUpdate[];
  unchanged: { rowNumber: number; name: string; schoolName: string }[];
  noMatch: MergeRowIssue[];
  ambiguous: MergeRowIssue[];
  invalid: MergeRowIssue[];
  duplicates: MergeRowIssue[];
  warnings: MergeWarning[];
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

const displayNumber = (n: number): string => toMyanmarDigits(n.toLocaleString('en-US'));
const displayFee = (n: number | null | undefined): string =>
  typeof n === 'number' && Number.isFinite(n) ? `${displayNumber(n)} ကျပ်` : '';
const displayCount = (n: number | null | undefined): string =>
  typeof n === 'number' && Number.isFinite(n) ? displayNumber(n) : '';
const displayRange = (key: string | undefined): string => {
  const raw = cleanMergeValue(key);
  if (!raw) return '';
  return STUDENT_RANGE_TIERS.find((t) => t.key === raw)?.label ?? raw;
};
const displayPaid = (paid: boolean): string => (paid ? 'သွင်းပြီး' : 'မသွင်းရသေး');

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
 * Diff: only the allowed fields, only non-empty cells, old == new is
 * unchanged and not written. v24.32: two rows hitting the same school no
 * longer fold together — only the FIRST row applies and the rest are
 * skipped with a warning, so one file can never record two payments (or
 * two different amounts) for one school. A row with an invalid non-empty
 * cell (negative / non-numeric fee or count, decimal count, invalid
 * year, unknown range or paid word) is skipped whole — never a partial
 * write, never aborting the rest of the file.
 */
export const planExcelMerge = (
  rows: Record<string, any>[],
  schools: MergeSchoolLike[],
  options?: { defaultAcademicYear?: string },
): ExcelMergePlan => {
  const updates: MergeUpdate[] = [];
  const unchanged: ExcelMergePlan['unchanged'] = [];
  const noMatch: MergeRowIssue[] = [];
  const ambiguous: MergeRowIssue[] = [];
  const invalid: MergeRowIssue[] = [];
  const duplicates: MergeRowIssue[] = [];
  const warnings: MergeWarning[] = [];
  const seenSchoolIds = new Set<string>();

  rows.forEach((row, i) => {
    const rowNumber = i + 2; // +1 header row, +1 for 1-based numbering
    const name = cellValue(row, NAME_HEADERS);
    if (!name) {
      noMatch.push({ rowNumber, name: '(အမည်မပါ)' });
      return;
    }
    const nameKey = normalizeMergeKey(name);
    const candidates = schools.filter((s) => normalizeMergeKey(s.name) === nameKey);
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

    if (seenSchoolIds.has(school.id)) {
      duplicates.push({ rowNumber, name });
      warnings.push({
        rowNumber,
        name,
        message: 'ဖိုင်ထဲမှာ ဤကျောင်း တစ်ခါ ပါပြီးသားမို့ ဤအတန်းကို ကျော်ထားပါတယ် — ပထမအတန်းကိုပဲ သုံးပါမယ်။',
      });
      return;
    }
    seenSchoolIds.add(school.id);

    // ---- Parse the backfill cells. Blank = undefined = untouched. ----
    const fail = (reason: string) => invalid.push({ rowNumber, name, reason });

    const rawRange = cellValue(row, MERGE_STUDENT_RANGE_HEADERS);
    let rowRange: string | undefined;
    if (rawRange) {
      const parsed = parseSchoolStudentRange(rawRange);
      if (!STUDENT_RANGE_TIERS.some((t) => t.key === parsed)) {
        fail(`ကျောင်းသားဦးရေ Range မမှန်ကန်ပါ: ${rawRange}`);
        return;
      }
      rowRange = parsed;
    }

    const rawCount = cellValue(row, MERGE_STUDENT_COUNT_HEADERS);
    let rowCount: number | undefined;
    if (rawCount) {
      const parsed = parseSchoolNumber(rawCount);
      // parseSchoolNumber rejects a negative TEXT cell but passes a
      // negative numeric cell through; the per-school form also demands
      // a whole number — check both here.
      if (parsed === undefined || parsed < 0 || !Number.isInteger(parsed)) {
        fail(`တိကျသော ကျောင်းသားဦးရေ မမှန်ကန်ပါ: ${rawCount}`);
        return;
      }
      rowCount = parsed;
    }

    const rawFee = cellValue(row, MERGE_FEE_AMOUNT_HEADERS);
    let rowFee: number | undefined;
    if (rawFee) {
      const parsed = parseSchoolNumber(rawFee);
      if (parsed === undefined || parsed < 0) {
        fail(`နှစ်စဉ်ကြေး ပမာဏ မမှန်ကန်ပါ: ${rawFee}`);
        return;
      }
      rowFee = parsed;
    }

    const rawYear = cellValue(row, MERGE_FEE_YEAR_HEADERS);
    let rowYear: string | undefined;
    if (rawYear) {
      const normalized = normalizeAcademicYear(rawYear);
      if (!isValidAcademicYear(normalized)) {
        fail(`ပညာသင်နှစ် မမှန်ကန်ပါ: ${rawYear}`);
        return;
      }
      rowYear = normalized;
    }

    const rawPaid = cellValue(row, MERGE_FEE_PAID_HEADERS);
    let rowPaid: boolean | undefined;
    if (rawPaid) {
      if (parseSchoolFeePaid(rawPaid)) rowPaid = true;
      else if (UNPAID_TOKENS.has(rawPaid.trim().toLowerCase())) rowPaid = false;
      else {
        fail(`နှစ်စဉ်ကြေး အခြေအနေ မမှန်ကန်ပါ: ${rawPaid}`);
        return;
      }
    }

    // A valid paid date in the row (export column) dates the payment,
    // like the plain import; missing/malformed falls back to today in
    // Admin, never invalidating the row.
    const rawDate = cellValue(row, MERGE_FEE_DATE_HEADERS).split('T')[0];
    const rowPaidDate = rawDate && parseStoredDate(rawDate) ? rawDate : undefined;

    // ---- Diff ----
    const changes: MergeChange[] = [];
    for (const def of MERGE_FIELDS) {
      const newValue = cellValue(row, def.headers);
      if (!newValue) continue; // empty cell = leave stored value alone
      const oldValue = cleanMergeValue(school[def.field]);
      if (oldValue === newValue) continue; // unchanged, not written
      changes.push({ field: def.field, label: def.label, oldValue, newValue, value: newValue });
    }
    if (rowRange !== undefined && cleanMergeValue(school.studentRange) !== rowRange) {
      changes.push({
        field: 'studentRange', label: 'ကျောင်းသားဦးရေ Range',
        oldValue: displayRange(school.studentRange), newValue: displayRange(rowRange),
        value: rowRange,
      });
    }
    if (rowCount !== undefined && school.studentCount !== rowCount) {
      changes.push({
        field: 'studentCount', label: 'တိကျသော ကျောင်းသားဦးရေ',
        oldValue: displayCount(school.studentCount), newValue: displayCount(rowCount),
        value: rowCount,
      });
    }

    const oldPaid = !!school.isAnnualFeePaid;
    const oldFee = typeof school.feeAmount === 'number' && Number.isFinite(school.feeAmount)
      ? school.feeAmount : undefined;
    const oldYear = normalizeAcademicYear(school.feeAcademicYear || '');
    let feeAction: MergeFeeAction | undefined;

    const feeChange = (amount: number) => {
      if (oldFee !== amount) {
        changes.push({
          field: 'feeAmount', label: 'နှစ်စဉ်ကြေး ပမာဏ',
          oldValue: displayFee(oldFee), newValue: displayFee(amount), value: amount,
        });
      }
    };
    const yearChange = (year: string) => {
      if (oldYear !== year) {
        changes.push({
          field: 'feeAcademicYear', label: 'ပညာသင်နှစ်',
          oldValue: oldYear, newValue: year, value: year,
        });
      }
    };
    const paidChange = (paid: boolean) => {
      if (oldPaid !== paid) {
        changes.push({
          field: 'isAnnualFeePaid', label: 'နှစ်စဉ်ကြေး အခြေအနေ',
          oldValue: displayPaid(oldPaid), newValue: displayPaid(paid), value: paid,
        });
      }
    };
    const warnPaidEdit = () => warnings.push({
      rowNumber,
      name,
      message: 'သွင်းပြီးသား ကျောင်းဖြစ်ပါတယ် — ကျောင်းအချက်အလက်ကိုပဲ ပြင်ပြီး ငွေသွင်းမှတ်တမ်းဟောင်း (voucher) ကို မပြောင်းပါ။ မှတ်တမ်းပါ ပြင်လိုရင် ငွေကြေးစာမျက်နှာမှာ ပြင်ပေးပါ။',
    });

    if (rowPaid === true) {
      const amount = rowFee ?? oldFee;
      // A1: explicit year wins; a blank year is the CURRENT year (the
      // fee modal's openFeeModal rule), NEVER a stale stored year. When
      // the stored year already is the current year the outcome is the
      // same string, so same-year paid + same amount stays a no-op below.
      // options.defaultAcademicYear is the test injection only — Admin
      // passes none, so production is getCurrentAcademicYear() (not the
      // per-browser global year; the modal prefill does not use that).
      // This year is used only in this paid branch: no amount means no
      // payment and no year write (rowYear only, below), and rows without
      // a paid flag never reach here, so their stored year stays alone.
      const year = rowYear
        ?? options?.defaultAcademicYear
        ?? getCurrentAcademicYear();
      if (amount === undefined || amount <= 0) {
        warnings.push({
          rowNumber,
          name,
          message: 'သွင်းပြီးလို့ ပါပေမယ့် ပမာဏ မရှိလို့ ငွေသွင်းမှတ်တမ်း မရေးပါ — ကျန်အချက်တွေကိုပဲ Update လုပ်ပါမယ်။',
        });
        if (rowFee !== undefined) feeChange(rowFee);
        if (rowYear !== undefined) yearChange(rowYear);
      } else if (oldPaid && oldYear === year) {
        // Same-year paid school: same amount = nothing (no duplicate
        // voucher); a different amount is a plain edit, flagged.
        if (oldFee !== amount) {
          feeChange(amount);
          warnPaidEdit();
        }
      } else {
        feeAction = { kind: 'payment', amount, academicYear: year, ...(rowPaidDate ? { paidDate: rowPaidDate } : {}) };
        feeChange(amount);
        yearChange(year);
        paidChange(true);
      }
    } else if (rowPaid === false && oldPaid) {
      feeAction = {
        kind: 'clear',
        ...(rowFee !== undefined ? { keepFeeAmount: rowFee } : {}),
        ...(rowYear !== undefined ? { keepFeeAcademicYear: rowYear } : {}),
      };
      paidChange(false);
      if (rowFee !== undefined) feeChange(rowFee);
      else if (oldFee !== undefined) {
        changes.push({
          field: 'feeAmount', label: 'နှစ်စဉ်ကြေး ပမာဏ',
          oldValue: displayFee(oldFee), newValue: '(ဖယ်ရှားမည်)', cleared: true,
        });
      }
      if (rowYear !== undefined) yearChange(rowYear);
      else if (oldYear) {
        changes.push({
          field: 'feeAcademicYear', label: 'ပညာသင်နှစ်',
          oldValue: oldYear, newValue: '(ဖယ်ရှားမည်)', cleared: true,
        });
      }
      warnings.push({
        rowNumber,
        name,
        message: 'သွင်းပြီး အမှတ်ကို ပယ်ဖျက်ပါမယ် — ငွေသွင်းမှတ်တမ်းကိုတော့ ငွေကြေးစာမျက်နှာတွင် ဆက်ထားပါတယ်။',
      });
    } else {
      // Paid cell blank, or explicit unpaid on an unpaid school: plain
      // fee/year edits, exactly like the per-school edit form.
      if (rowFee !== undefined) feeChange(rowFee);
      if (rowYear !== undefined) yearChange(rowYear);
      if (oldPaid && changes.some((c) => c.field === 'feeAmount' || c.field === 'feeAcademicYear')) {
        warnPaidEdit();
      }
    }

    if (changes.length === 0 && !feeAction) {
      unchanged.push({ rowNumber, name, schoolName: school.name });
      return;
    }
    updates.push({
      schoolId: school.id,
      schoolName: school.name,
      rowNumbers: [rowNumber],
      changes,
      ...(feeAction ? { feeAction } : {}),
    });
  });

  return {
    totalRows: rows.length,
    matchedRowCount: updates.length + unchanged.length,
    updates,
    unchanged,
    noMatch,
    ambiguous,
    invalid,
    duplicates,
    warnings,
    updateSchoolCount: updates.length,
    updateFieldCount: updates.reduce((n, u) => n + u.changes.length, 0),
  };
};

// The plain school-doc payload for one planned update: allowed fields
// only, typed values, nothing else (no owner, no timestamps — the
// updateSchool path stamps updatedAt itself). Fee fields a feeAction
// owns stay out: a payment writes paid/amount/year/date/voucher through
// recordAnnualFeePayment; a clear removes them, and only an amount/year
// typed in the same row goes back in.
export const buildMergePayload = (
  update: MergeUpdate,
): Partial<Record<MergeField, string | number | boolean>> => {
  const payload: Partial<Record<MergeField, string | number | boolean>> = {};
  for (const change of update.changes) {
    if (change.cleared || change.value === undefined) continue;
    if (update.feeAction?.kind === 'payment'
      && (change.field === 'isAnnualFeePaid' || change.field === 'feeAmount' || change.field === 'feeAcademicYear')) {
      continue;
    }
    if (update.feeAction?.kind === 'clear' && change.field === 'isAnnualFeePaid') continue;
    payload[change.field] = change.value;
  }
  if (update.feeAction?.kind === 'clear') {
    // Typed in the same row but equal to the old value, so no change was
    // planned — the clear still removed it, so it must be written back.
    if (update.feeAction.keepFeeAmount !== undefined) payload.feeAmount = update.feeAction.keepFeeAmount;
    if (update.feeAction.keepFeeAcademicYear !== undefined) payload.feeAcademicYear = update.feeAction.keepFeeAcademicYear;
  }
  return payload;
};

// v24.32: the confirmed write for one school, with the three real write
// paths injected by Admin (updateSchool, recordAnnualFeePayment, and the
// toggle-OFF deleteField() clear) so the order and arguments are
// unit-tested with mocks and Admin holds no second copy of the rules.
// Order is retry-safe: a clear goes first (its kept amount/year ride in
// the payload), plain fields next, and a payment last — if a step fails,
// re-uploading the same file re-plans only what is still missing.
export interface MergeWriteDeps {
  updateSchool: (id: string, payload: Partial<Record<MergeField, string | number | boolean>>) => Promise<void>;
  recordPayment: (args: {
    schoolId: string;
    schoolName: string;
    amount: number;
    academicYear: string;
    paidDate?: string;
  }) => Promise<{ reused: boolean; amount: number; voucherNo: string }>;
  clearFeeFlag: (id: string) => Promise<void>;
}

export const applyExcelMergeUpdate = async (
  update: MergeUpdate,
  deps: MergeWriteDeps,
): Promise<{ payment?: { reused: boolean; amount: number; voucherNo: string } }> => {
  if (update.feeAction?.kind === 'clear') await deps.clearFeeFlag(update.schoolId);
  const payload = buildMergePayload(update);
  if (Object.keys(payload).length > 0) await deps.updateSchool(update.schoolId, payload);
  if (update.feeAction?.kind === 'payment') {
    const payment = await deps.recordPayment({
      schoolId: update.schoolId,
      schoolName: update.schoolName,
      amount: update.feeAction.amount,
      academicYear: update.feeAction.academicYear,
      ...(update.feeAction.paidDate ? { paidDate: update.feeAction.paidDate } : {}),
    });
    return { payment };
  }
  return {};
};
