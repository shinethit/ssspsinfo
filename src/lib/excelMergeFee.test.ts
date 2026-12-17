// v24.32: Excel merge-update annual-fee backfill.
// Mocked schools only — no Firestore anywhere in this file. The write
// path is proven through applyExcelMergeUpdate with mock deps (the same
// helper Admin.tsx calls with the real updateSchool /
// recordAnnualFeePayment / toggle-OFF clear), and parsing is proven
// end-to-end through real .xlsx bytes from the app's own xlsx library.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import * as XLSX from 'xlsx';
import {
  planExcelMerge,
  buildMergePayload,
  applyExcelMergeUpdate,
  type MergeSchoolLike,
  type MergeWriteDeps,
} from './excelMerge';
import { normalizeSchoolRow } from './excel';

// Windows paths use backslashes; normalize before comparing so path
// checks behave the same on the user's Windows machine.
const normalizePath = (p: string): string => p.split('\\').join('/');

const YEAR = '၂၀၂၆-၂၀၂၇';
const OPTS = { defaultAcademicYear: YEAR };

const school = (partial: Partial<MergeSchoolLike> & { id: string; name: string }): MergeSchoolLike => ({
  level: '၂။ အလယ်တန်း',
  address: '',
  township: 'တောင်ကြီး',
  city: '',
  zone: 'တောင်ကြီးဇုန်',
  studentRange: '401-600',
  studentCount: null,
  feeAmount: null,
  isAnnualFeePaid: false,
  feeAcademicYear: '',
  ...partial,
});

const mockDeps = () => {
  const calls: string[] = [];
  const deps: MergeWriteDeps = {
    updateSchool: vi.fn(async () => { calls.push('updateSchool'); }),
    recordPayment: vi.fn(async () => { calls.push('recordPayment'); return { reused: false, amount: 0, voucherNo: 'V1' }; }),
    clearFeeFlag: vi.fn(async () => { calls.push('clearFeeFlag'); }),
  };
  return { deps, calls };
};

describe('v24.32 blank cells never overwrite (no creation defaults)', () => {
  it('blank level/range/count/fee/paid/year leave every stored value alone', () => {
    const schools = [school({
      id: 's1', name: 'ကောင်းစံ', studentCount: 450, feeAmount: 500000,
      isAnnualFeePaid: true, feeAcademicYear: YEAR,
    })];
    const plan = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'ကျောင်းအဆင့် *': '', 'ကျောင်းသားဦးရေ Range': '',
      'တိကျသော ကျောင်းသားဦးရေ': '', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': '',
      'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)': '', 'ပညာသင်နှစ်': '', 'မြို့': 'တောင်ကြီး',
    }], schools, OPTS);
    // normalizeSchoolRow would default level to '၁။ အထက်တန်း' and range
    // to '0-100' — merge must plan ONLY the filled city cell.
    expect(plan.updates[0].changes.map((c) => c.field)).toEqual(['city']);
    expect(plan.updates[0].feeAction).toBeUndefined();
  });

  it('creation path defaults are unchanged (upload-all untouched)', () => {
    const row = normalizeSchoolRow({ 'ကျောင်းအမည် *': 'ကျောင်းအသစ်' });
    expect(row.level).toBe('၁။ အထက်တန်း');
    expect(row.studentRange).toBe('0-100');
    expect(row.isAnnualFeePaid).toBe(false);
    expect(row.feeAmount).toBeNull();
  });
});

describe('v24.32 fee backfill planning', () => {
  it('count/range/fee/paid/year: payment action, typed payload without fee fields', () => {
    const plan = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ',
      'ကျောင်းသားဦးရေ Range': '၁၀၁ - ၁၅၀ ဦး',
      'တိကျသော ကျောင်းသားဦးရေ': '၁၂၀',
      'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': '၂၅၀,၀၀၀',
      'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)': 'သွင်းပြီး',
      'ပညာသင်နှစ်': YEAR,
    }], [school({ id: 's1', name: 'ကောင်းစံ' })], OPTS);
    expect(plan.updateSchoolCount).toBe(1);
    const u = plan.updates[0];
    expect(u.changes.map((c) => c.field)).toEqual(
      ['studentRange', 'studentCount', 'feeAmount', 'feeAcademicYear', 'isAnnualFeePaid']);
    expect(u.feeAction).toEqual({ kind: 'payment', amount: 250000, academicYear: YEAR });
    // recordAnnualFeePayment owns paid/amount/year — payload must not
    // carry them (a reused transaction mirrors its own amount).
    expect(buildMergePayload(u)).toEqual({ studentRange: '101-150', studentCount: 120 });
    const fee = u.changes.find((c) => c.field === 'feeAmount')!;
    expect(fee.newValue).toBe('၂၅၀,၀၀၀ ကျပ်');
  });

  it('Myanmar digits, Latin year and the export paid header are accepted', () => {
    const plan = planExcelMerge([{
      'ကျောင်းအမည်': 'ကောင်းစံ',
      'တိကျသော ကျောင်းသားဦးရေ': '၃၂၀',
      'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': '၄၀၀၀၀၀',
      'နှစ်စဉ်ကြေး အခြေအနေ': 'သွင်းပြီး', // export header
      'ပညာသင်နှစ်': '2026-2027',
    }], [school({ id: 's1', name: 'ကောင်းစံ' })], OPTS);
    expect(plan.invalid).toEqual([]);
    expect(plan.updates[0].feeAction).toEqual({ kind: 'payment', amount: 400000, academicYear: YEAR });
    expect(buildMergePayload(plan.updates[0])).toEqual({ studentCount: 320 });
  });

  it('every paid token the plain import accepts also works here', () => {
    for (const token of ['သွင်းပြီး', 'ပေးသွင်းပြီး', 'ပေးပြီး', 'ဟုတ်', 'yes', 'true', '1', 'paid', '✓', '✔']) {
      const plan = planExcelMerge([{
        'ကျောင်းအမည် *': 'ကောင်းစံ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 250000,
        'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)': token, 'ပညာသင်နှစ်': YEAR,
      }], [school({ id: 's1', name: 'ကောင်းစံ' })], OPTS);
      expect(plan.updates[0]?.feeAction?.kind, token).toBe('payment');
    }
  });

  it('explicit မသွင်းရသေး on a paid school clears like toggle-OFF; same-row fee/year are kept', () => {
    const paid = school({ id: 's1', name: 'ကောင်းစံ', feeAmount: 250000, isAnnualFeePaid: true, feeAcademicYear: YEAR });
    const kept = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 250000,
      'နှစ်စဉ်ကြေး အခြေအနေ': 'မသွင်းရသေး', 'ပညာသင်နှစ်': YEAR,
    }], [paid], OPTS);
    expect(kept.updates[0].feeAction).toEqual({ kind: 'clear', keepFeeAmount: 250000, keepFeeAcademicYear: YEAR });
    expect(kept.updates[0].changes.map((c) => c.field)).toEqual(['isAnnualFeePaid']);
    // Equal to the old values, but the clear removed them — written back.
    expect(buildMergePayload(kept.updates[0])).toEqual({ feeAmount: 250000, feeAcademicYear: YEAR });

    const blank = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'နှစ်စဉ်ကြေး အခြေအနေ': 'မသွင်းရသေး',
    }], [paid], OPTS);
    expect(blank.updates[0].feeAction).toEqual({ kind: 'clear' });
    expect(blank.updates[0].changes.filter((c) => c.cleared).map((c) => c.field))
      .toEqual(['feeAmount', 'feeAcademicYear']);
    expect(buildMergePayload(blank.updates[0])).toEqual({});
    expect(blank.warnings).toHaveLength(1);
  });

  it('paid without an amount: warning, no payment record, other changes still apply', async () => {
    const plan = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'တိကျသော ကျောင်းသားဦးရေ': 120,
      'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)': 'သွင်းပြီး', 'ပညာသင်နှစ်': YEAR,
    }], [school({ id: 's1', name: 'ကောင်းစံ' })], OPTS);
    expect(plan.warnings).toHaveLength(1);
    expect(plan.updates[0].feeAction).toBeUndefined();
    expect(plan.updates[0].changes.map((c) => c.field)).toEqual(['studentCount', 'feeAcademicYear']);
    const { deps } = mockDeps();
    await applyExcelMergeUpdate(plan.updates[0], deps);
    expect(deps.recordPayment).not.toHaveBeenCalled();
  });

  it('unchanged paid + amount + year: nothing planned, no duplicate voucher', async () => {
    const plan = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 250000,
      'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)': 'သွင်းပြီး', 'ပညာသင်နှစ်': YEAR,
    }], [school({ id: 's1', name: 'ကောင်းစံ', feeAmount: 250000, isAnnualFeePaid: true, feeAcademicYear: YEAR })], OPTS);
    expect(plan.updates).toEqual([]);
    expect(plan.unchanged).toHaveLength(1);
    expect(plan.warnings).toEqual([]);
  });

  it('amount change on an already-paid school: plain edit, flagged, no new payment', async () => {
    const plan = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 300000,
      'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)': 'သွင်းပြီး', 'ပညာသင်နှစ်': YEAR,
    }], [school({ id: 's1', name: 'ကောင်းစံ', feeAmount: 250000, isAnnualFeePaid: true, feeAcademicYear: YEAR })], OPTS);
    expect(plan.updates[0].feeAction).toBeUndefined();
    expect(buildMergePayload(plan.updates[0])).toEqual({ feeAmount: 300000 });
    expect(plan.warnings).toHaveLength(1);
    expect(plan.warnings[0].message).toContain('voucher');
    const { deps } = mockDeps();
    await applyExcelMergeUpdate(plan.updates[0], deps);
    expect(deps.recordPayment).not.toHaveBeenCalled();
    expect(deps.updateSchool).toHaveBeenCalledWith('s1', { feeAmount: 300000 });
  });

  it('a paid school paying a NEW year records a new payment', () => {
    const plan = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 300000,
      'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)': 'သွင်းပြီး', 'ပညာသင်နှစ်': YEAR,
    }], [school({ id: 's1', name: 'ကောင်းစံ', feeAmount: 250000, isAnnualFeePaid: true, feeAcademicYear: '၂၀၂၅-၂၀၂၆' })], OPTS);
    expect(plan.updates[0].feeAction).toEqual({ kind: 'payment', amount: 300000, academicYear: YEAR });
  });

  it('blank paid cell with a fee edit on a paid school is flagged, never a payment', () => {
    const plan = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 300000,
    }], [school({ id: 's1', name: 'ကောင်းစံ', feeAmount: 250000, isAnnualFeePaid: true, feeAcademicYear: YEAR })], OPTS);
    expect(plan.updates[0].feeAction).toBeUndefined();
    expect(plan.warnings).toHaveLength(1);
  });
});

// v24.32 audit A1: a blank year cell on a payment row is the CURRENT
// year, never a stale stored year — the fee modal's openFeeModal rule
// (AdminSchoolManager.tsx: stored only if it already is this year).
// Deterministic on any run date: OPTS injects defaultAcademicYear =
// YEAR as "current"; Admin passes no options, so production falls back
// to getCurrentAcademicYear().
describe('v24.32 A1 blank year = current year, never stale stored year', () => {
  const yearLine = (u: { changes: { field: string; oldValue: string; newValue: string }[] }) =>
    u.changes.find((c) => c.field === 'feeAcademicYear');

  it('auditor 1: unpaid, stale stored year, blank year → payment for current year, preview year line', () => {
    const plan = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 250000,
      'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)': 'သွင်းပြီး', 'ပညာသင်နှစ်': '',
    }], [school({ id: 's1', name: 'ကောင်းစံ', isAnnualFeePaid: false, feeAcademicYear: '၂၀၂၄-၂၀၂၅' })], OPTS);
    expect(plan.updates[0].feeAction).toEqual({ kind: 'payment', amount: 250000, academicYear: YEAR });
    expect(yearLine(plan.updates[0])).toMatchObject({ oldValue: '၂၀၂၄-၂၀၂၅', newValue: YEAR });
    expect(plan.updates[0].changes.map((c) => c.field))
      .toEqual(['feeAmount', 'feeAcademicYear', 'isAnnualFeePaid']);
  });

  it('auditor 2: paid last year, same amount, blank year → current-year payment, not a silent no-op', () => {
    const plan = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 200000,
      'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)': 'သွင်းပြီး',
    }], [school({ id: 's1', name: 'ကောင်းစံ', feeAmount: 200000, isAnnualFeePaid: true, feeAcademicYear: '၂၀၂၅-၂၀၂၆' })], OPTS);
    expect(plan.unchanged).toEqual([]);
    expect(plan.updates[0].feeAction).toEqual({ kind: 'payment', amount: 200000, academicYear: YEAR });
    expect(yearLine(plan.updates[0])).toMatchObject({ oldValue: '၂၀၂၅-၂၀၂၆', newValue: YEAR });
    expect(plan.warnings).toEqual([]);
  });

  it('auditor 3: paid last year, different amount, blank year → current-year payment, not a plain edit', () => {
    const plan = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 250000,
      'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)': 'သွင်းပြီး',
    }], [school({ id: 's1', name: 'ကောင်းစံ', feeAmount: 200000, isAnnualFeePaid: true, feeAcademicYear: '၂၀၂၅-၂၀၂၆' })], OPTS);
    expect(plan.updates[0].feeAction).toEqual({ kind: 'payment', amount: 250000, academicYear: YEAR });
    expect(yearLine(plan.updates[0])).toMatchObject({ oldValue: '၂၀၂၅-၂၀၂၆', newValue: YEAR });
    expect(buildMergePayload(plan.updates[0])).toEqual({}); // payment path owns fee/year
    expect(plan.warnings).toEqual([]); // no voucher-edit warning: this IS a new payment
  });

  it('same-year paid + blank year + same amount = no-op, no duplicate voucher; different amount stays a flagged plain edit', () => {
    const paid = school({ id: 's1', name: 'ကောင်းစံ', feeAmount: 250000, isAnnualFeePaid: true, feeAcademicYear: YEAR });
    const same = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 250000,
      'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)': 'သွင်းပြီး',
    }], [paid], OPTS);
    expect(same.updates).toEqual([]);
    expect(same.unchanged).toHaveLength(1);
    expect(same.warnings).toEqual([]);

    const edited = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 300000,
      'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)': 'သွင်းပြီး',
    }], [paid], OPTS);
    expect(edited.updates[0].feeAction).toBeUndefined();
    expect(buildMergePayload(edited.updates[0])).toEqual({ feeAmount: 300000 });
    expect(edited.warnings).toHaveLength(1);
  });

  it('blank year WITHOUT a payment never touches feeAcademicYear (fee-only, unpaid, paid-no-amount)', () => {
    // No paid flag, fee only: fee changes, stored (stale) year untouched.
    const feeOnly = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 300000,
    }], [school({ id: 's1', name: 'ကောင်းစံ', feeAmount: 200000, feeAcademicYear: '၂၀၂၄-၂၀၂၅' })], OPTS);
    expect(feeOnly.updates[0].changes.map((c) => c.field)).toEqual(['feeAmount']);
    expect(buildMergePayload(feeOnly.updates[0])).toEqual({ feeAmount: 300000 });

    // Explicit unpaid on an unpaid school: still no year write.
    const unpaid = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 300000,
      'နှစ်စဉ်ကြေး အခြေအနေ': 'မသွင်းရသေး',
    }], [school({ id: 's1', name: 'ကောင်းစံ', feeAmount: 200000, feeAcademicYear: '၂၀၂၄-၂၀၂၅' })], OPTS);
    expect(unpaid.updates[0].feeAction).toBeUndefined();
    expect(buildMergePayload(unpaid.updates[0])).toEqual({ feeAmount: 300000 });

    // Paid flag but no usable amount: warning, no payment, and the
    // fallback year must NOT be written either.
    const noAmount = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'တိကျသော ကျောင်းသားဦးရေ': 120,
      'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)': 'သွင်းပြီး',
    }], [school({ id: 's1', name: 'ကောင်းစံ', feeAcademicYear: '၂၀၂၄-၂၀၂၅' })], OPTS);
    expect(noAmount.warnings).toHaveLength(1);
    expect(noAmount.updates[0].feeAction).toBeUndefined();
    expect(noAmount.updates[0].changes.map((c) => c.field)).toEqual(['studentCount']);
  });

  it('paid + amount + blank year + no stored year (and legacy paid-no-year) → current year', () => {
    const fresh = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 250000,
      'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)': 'သွင်းပြီး',
    }], [school({ id: 's1', name: 'ကောင်းစံ' })], OPTS);
    expect(fresh.updates[0].feeAction).toEqual({ kind: 'payment', amount: 250000, academicYear: YEAR });
    expect(yearLine(fresh.updates[0])).toMatchObject({ oldValue: '', newValue: YEAR });

    const legacy = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 250000,
      'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)': 'သွင်းပြီး',
    }], [school({ id: 's1', name: 'ကောင်းစံ', feeAmount: 250000, isAnnualFeePaid: true, feeAcademicYear: '' })], OPTS);
    expect(legacy.updates[0].feeAction).toEqual({ kind: 'payment', amount: 250000, academicYear: YEAR });
    expect(legacy.updates[0].changes.map((c) => c.field)).toEqual(['feeAcademicYear']);
  });

  it('explicit year always wins over the fallback — including an explicit OLD year', () => {
    const explicit = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 250000,
      'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)': 'သွင်းပြီး', 'ပညာသင်နှစ်': '၂၀၂၄-၂၀၂၅',
    }], [school({ id: 's1', name: 'ကောင်းစံ' })], OPTS);
    expect(explicit.updates[0].feeAction).toEqual({ kind: 'payment', amount: 250000, academicYear: '၂၀၂၄-၂၀၂၅' });
    // The user's 52-row shape (explicit current year) is untouched by A1 —
    // proven in full by the real .xlsx test below.
  });
});

describe('v24.32 skipped rows', () => {
  it('duplicate in file: first row only, one payment, rest skipped with warning', () => {
    const row = {
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 250000,
      'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)': 'သွင်းပြီး', 'ပညာသင်နှစ်': YEAR,
    };
    const plan = planExcelMerge([row, { ...row, 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 999000 }],
      [school({ id: 's1', name: 'ကောင်းစံ' })], OPTS);
    expect(plan.updates).toHaveLength(1);
    expect(plan.updates[0].feeAction).toEqual({ kind: 'payment', amount: 250000, academicYear: YEAR });
    expect(plan.duplicates).toEqual([{ rowNumber: 3, name: 'ကောင်းစံ' }]);
    expect(plan.warnings).toHaveLength(1);
  });

  it('ambiguous and not-found fee rows are skipped, never created or guessed', () => {
    const schools = [
      school({ id: 'a', name: 'New Light', township: '', zone: 'တောင်ကြီးဇုန်' }),
      school({ id: 'b', name: 'New Light', township: 'ညောင်ရွှေ', zone: 'ကလောဇုန်' }),
    ];
    const plan = planExcelMerge([
      { 'ကျောင်းအမည် *': 'New Light', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 250000, 'နှစ်စဉ်ကြေး အခြေအနေ': 'သွင်းပြီး' },
      { 'ကျောင်းအမည် *': 'မရှိသောကျောင်း', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 250000, 'နှစ်စဉ်ကြေး အခြေအနေ': 'သွင်းပြီး' },
    ], schools, OPTS);
    expect(plan.updates).toEqual([]);
    expect(plan.ambiguous).toHaveLength(1);
    expect(plan.noMatch).toHaveLength(1);
  });

  it('invalid rows are skipped whole without aborting the file', () => {
    const schools = ['က', 'ခ', 'ဂ', 'ဃ', 'င', 'စ'].map((n, i) => school({ id: `s${i}`, name: `ကျောင်း${n}` }));
    const plan = planExcelMerge([
      { 'ကျောင်းအမည် *': 'ကျောင်းက', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': '-5000', 'မြို့': 'X' },
      { 'ကျောင်းအမည် *': 'ကျောင်းခ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': -5000 }, // numeric negative
      { 'ကျောင်းအမည် *': 'ကျောင်းဂ', 'ပညာသင်နှစ်': 'abc' },
      { 'ကျောင်းအမည် *': 'ကျောင်းဃ', 'တိကျသော ကျောင်းသားဦးရေ': '၅၀.၅' },
      { 'ကျောင်းအမည် *': 'ကျောင်းင', 'နှစ်စဉ်ကြေး အခြေအနေ': 'မသိ' },
      { 'ကျောင်းအမည် *': 'ကျောင်းစ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 250000, 'နှစ်စဉ်ကြေး အခြေအနေ': 'သွင်းပြီး', 'ပညာသင်နှစ်': YEAR },
    ], schools, OPTS);
    expect(plan.invalid.map((r) => r.rowNumber)).toEqual([2, 3, 4, 5, 6]);
    expect(plan.invalid.every((r) => !!r.reason)).toBe(true);
    expect(plan.updates).toHaveLength(1); // the good row still applies, no partial city write
    expect(plan.totalRows).toBe(
      plan.matchedRowCount + plan.noMatch.length + plan.ambiguous.length
      + plan.invalid.length + plan.duplicates.length);
  });
});

describe('v24.32 write path (mock deps, same helper Admin calls)', () => {
  it('plain fields first, then the payment with exact arguments', async () => {
    const plan = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'တိကျသော ကျောင်းသားဦးရေ': 120,
      'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 250000, 'နှစ်စဉ်ကြေး အခြေအနေ': 'သွင်းပြီး',
      'ပညာသင်နှစ်': YEAR, 'ကြေးပေးသွင်းသည့်ရက်': '2026-06-15',
    }], [school({ id: 's1', name: 'ကောင်းစံ' })], OPTS);
    const { deps, calls } = mockDeps();
    await applyExcelMergeUpdate(plan.updates[0], deps);
    expect(calls).toEqual(['updateSchool', 'recordPayment']);
    expect(deps.updateSchool).toHaveBeenCalledWith('s1', { studentCount: 120 });
    expect(deps.recordPayment).toHaveBeenCalledWith({
      schoolId: 's1', schoolName: 'ကောင်းစံ', amount: 250000,
      academicYear: YEAR, paidDate: '2026-06-15',
    });
    expect(deps.clearFeeFlag).not.toHaveBeenCalled();
  });

  it('clear runs before the payload that writes the kept amount back', async () => {
    const plan = planExcelMerge([{
      'ကျောင်းအမည် *': 'ကောင်းစံ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 250000,
      'နှစ်စဉ်ကြေး အခြေအနေ': 'မသွင်းရသေး', 'ပညာသင်နှစ်': YEAR,
    }], [school({ id: 's1', name: 'ကောင်းစံ', feeAmount: 250000, isAnnualFeePaid: true, feeAcademicYear: YEAR })], OPTS);
    const { deps, calls } = mockDeps();
    await applyExcelMergeUpdate(plan.updates[0], deps);
    expect(calls).toEqual(['clearFeeFlag', 'updateSchool']);
  });

  it('Admin wiring: recordAnnualFeePayment + toggle-OFF clear + updateSchool; Windows paths', () => {
    expect(normalizePath('src\\pages\\Admin.tsx')).toBe('src/pages/Admin.tsx');
    expect(normalizePath(join('src', 'lib', 'excelMerge.ts'))).toBe('src/lib/excelMerge.ts');
    const text = readFileSync(join(process.cwd(), 'src', 'pages', 'Admin.tsx'), 'utf-8');
    const confirm = text.slice(text.indexOf('handleConfirmExcelMerge'));
    expect(confirm).toContain('applyExcelMergeUpdate');
    expect(confirm).toContain('recordAnnualFeePayment');
    expect(confirm).toContain('feeVoucherNo: deleteField()');
    expect(confirm).toContain('updateSchool');
  });

  it('the 43 template headers and their order are unchanged', () => {
    const text = readFileSync(join(process.cwd(), 'src', 'lib', 'excel.ts'), 'utf-8');
    const block = text.slice(text.indexOf('const templateData'), text.indexOf('];', text.indexOf('const templateData')));
    const headers = [...block.matchAll(/^ {6}'(.+?)':/gm)].map((m) => m[1]);
    expect(headers).toHaveLength(43);
    // Audit B5: the WHOLE header list in order, not just the first 11 —
    // TEMPLATE_HEADERS below is also what the real .xlsx test writes.
    expect(headers).toEqual(TEMPLATE_HEADERS);
    expect(text).toContain("'SchoolTemplate'");
  });
});

// ---- Real .xlsx end-to-end (app xlsx lib, first sheet, sheet_to_json) ----
const TEMPLATE_HEADERS = [
  'ကျောင်းအမည် *', 'ကျောင်းအဆင့် *', 'ကျောင်းလိပ်စာ', 'မြို့နယ်', 'မြို့', 'ဇုန်',
  'ကျောင်းသားဦးရေ Range', 'တိကျသော ကျောင်းသားဦးရေ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)',
  'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)', 'ပညာသင်နှစ်', 'ကျောင်းဖုန်း (၁)', 'ကျောင်းဖုန်း (၂)',
  'နောက်ထပ် ကျောင်းဖုန်းများ', 'ကျောင်း Logo URL', 'တည်ထောင်သူအမည်', 'တည်ထောင်သူဖုန်း (၁)',
  'တည်ထောင်သူဖုန်း (၂)', 'နောက်ထပ် တည်ထောင်သူဖုန်းများ', 'တည်ထောင်သူ Viber', 'တည်ထောင်သူ Telegram',
  'စီမံအုပ်ချုပ်သူအမည်', 'စီမံအုပ်ချုပ်သူဖုန်း (၁)', 'စီမံအုပ်ချုပ်သူဖုန်း (၂)', 'နောက်ထပ် စီမံအုပ်ချုပ်သူဖုန်းများ',
  'စီမံအုပ်ချုပ်သူ Viber', 'စီမံအုပ်ချုပ်သူ Telegram', 'တာဝန်ခံ ပုဂ္ဂိုလ် (၁) အမည်', 'တာဝန်ခံ ပုဂ္ဂိုလ် (၁) ရာထူး',
  'တာဝန်ခံ ပုဂ္ဂိုလ် (၁) ဖုန်း (၁)', 'တာဝန်ခံ ပုဂ္ဂိုလ် (၁) ဖုန်း (၂)', 'နောက်ထပ် တာဝန်ခံ ပုဂ္ဂိုလ် (၁) ဖုန်းများ',
  'တာဝန်ခံ ပုဂ္ဂိုလ် (၁) Viber', 'တာဝန်ခံ ပုဂ္ဂိုလ် (၁) Telegram', 'တာဝန်ခံ ပုဂ္ဂိုလ် (၂) အမည်', 'တာဝန်ခံ ပုဂ္ဂိုလ် (၂) ရာထူး',
  'တာဝန်ခံ ပုဂ္ဂိုလ် (၂) ဖုန်း (၁)', 'တာဝန်ခံ ပုဂ္ဂိုလ် (၂) ဖုန်း (၂)', 'နောက်ထပ် တာဝန်ခံ ပုဂ္ဂိုလ် (၂) ဖုန်းများ',
  'တာဝန်ခံ ပုဂ္ဂိုလ် (၂) Viber', 'တာဝန်ခံ ပုဂ္ဂိုလ် (၂) Telegram', 'ကျောင်းဘက်မှ မှတ်ချက်', 'မှတ်စုတို',
];

const roundTripXlsx = (sheetName: string, headers: string[], rows: Record<string, any>[]) => {
  const ws = XLSX.utils.json_to_sheet(rows, { header: headers });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  const bytes = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  const read = XLSX.read(bytes); // exactly what Admin does with the upload
  return XLSX.utils.sheet_to_json(read.Sheets[read.SheetNames[0]]) as Record<string, any>[];
};

describe('v24.32 real .xlsx harness (mocked schools, no Firestore)', () => {
  it("52-row SchoolTemplate file: blank count/range rows change only fee + paid + year", () => {
    const schools = Array.from({ length: 52 }, (_, i) =>
      school({ id: `s${i + 1}`, name: `Mock School ${String(i + 1).padStart(2, '0')}`, studentRange: '0-100' }));
    const rows = schools.map((s, i) => ({
      'ကျောင်းအမည် *': s.name,
      ...(i < 26 ? { 'ကျောင်းသားဦးရေ Range': '၁၀၁ - ၁၅၀ ဦး', 'တိကျသော ကျောင်းသားဦးရေ': 101 + i } : {}),
      'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 250000,
      'နှစ်စဉ်ကြေး (သွင်းပြီး / မသွင်းရသေး)': 'သွင်းပြီး',
      'ပညာသင်နှစ်': YEAR,
    }));
    const parsed = roundTripXlsx('SchoolTemplate', TEMPLATE_HEADERS, rows);
    const plan = planExcelMerge(parsed, schools, OPTS);
    expect(TEMPLATE_HEADERS).toHaveLength(43);
    expect(plan.totalRows).toBe(52);
    expect(plan.updateSchoolCount).toBe(52);
    expect(plan.noMatch).toEqual([]);
    expect(plan.invalid).toEqual([]);
    expect(plan.updates.every((u) => u.feeAction?.kind === 'payment')).toBe(true);
    for (const u of plan.updates.slice(26)) {
      expect(u.changes.map((c) => c.field)).toEqual(['feeAmount', 'feeAcademicYear', 'isAnnualFeePaid']);
      expect(buildMergePayload(u)).toEqual({}); // payment path writes it all
    }
    for (const u of plan.updates.slice(0, 26)) {
      expect(Object.keys(buildMergePayload(u)).sort()).toEqual(['studentCount', 'studentRange']);
    }
  });

  it('export-shaped file: only the intended school changes; ambiguous duplicate skipped; nothing created', () => {
    const schools = [
      school({ id: 's1', name: 'ကောင်းစံ', studentRange: '0-100' }),
      school({ id: 'a', name: 'New Light', township: '', zone: 'တောင်ကြီးဇုန်' }),
      school({ id: 'b', name: 'New Light', township: 'ညောင်ရွှေ', zone: 'ကလောဇုန်' }),
    ];
    const headers = ['စဉ်', 'ကျောင်းအမည်', 'ကျောင်းအဆင့်', 'ကျောင်းလိပ်စာ', 'မြို့နယ်', 'မြို့', 'ဇုန်',
      'ကျောင်းသားဦးရေ Range', 'တိကျသော ကျောင်းသားဦးရေ', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)',
      'နှစ်စဉ်ကြေး အခြေအနေ', 'ပညာသင်နှစ်', 'ကြေးပေးသွင်းသည့်ရက်', 'ကျောင်းဖုန်း (၁)'];
    const parsed = roundTripXlsx('Schools', headers, [
      {
        'စဉ်': 1, 'ကျောင်းအမည်': 'ကောင်းစံ', 'ကျောင်းသားဦးရေ Range': '101-150 ဦး',
        'တိကျသော ကျောင်းသားဦးရေ': 120, 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 250000,
        'နှစ်စဉ်ကြေး အခြေအနေ': 'သွင်းပြီး', 'ပညာသင်နှစ်': YEAR, 'ကျောင်းဖုန်း (၁)': '09123456789',
      },
      { 'စဉ်': 2, 'ကျောင်းအမည်': 'New Light', 'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': 250000, 'နှစ်စဉ်ကြေး အခြေအနေ': 'သွင်းပြီး' },
    ]);
    const plan = planExcelMerge(parsed, schools, OPTS);
    expect(plan.updates).toHaveLength(1);
    expect(plan.updates[0].schoolId).toBe('s1');
    expect(plan.updates[0].changes.map((c) => c.field)).toEqual(
      ['studentRange', 'studentCount', 'feeAmount', 'feeAcademicYear', 'isAnnualFeePaid']);
    expect(plan.ambiguous).toHaveLength(1);
  });
});
