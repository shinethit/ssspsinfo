import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  normalizeMergeKey,
  cleanMergeValue,
  planExcelMerge,
  buildMergePayload,
  MERGE_FIELDS,
  type MergeSchoolLike,
} from './excelMerge';

// Windows paths use backslashes; normalize before comparing so path
// checks in this file behave the same on the user's Windows machine.
export function normalizePath(p: string): string {
  return p.split('\\').join('/');
}

const school = (partial: Partial<MergeSchoolLike> & { id: string; name: string }): MergeSchoolLike => ({
  level: '၁။ အထက်တန်း',
  address: '',
  township: '',
  city: '',
  zone: 'တောင်ကြီးဇုန်',
  ...partial,
});

describe('normalizeMergeKey / cleanMergeValue', () => {
  it('trims, collapses whitespace and lowercases', () => {
    expect(normalizeMergeKey('  New   Light ')).toBe('new light');
    expect(normalizeMergeKey('TREASURES\'  GARDEN')).toBe("treasures' garden");
  });

  it('strips zero-width characters (U+200B/U+200C/U+200D/U+FEFF)', () => {
    expect(normalizeMergeKey('ကောင်း\u200Bစံ')).toBe(normalizeMergeKey('ကောင်းစံ'));
    expect(normalizeMergeKey('\uFEFFABC\u200C\u200D')).toBe('abc');
    expect(cleanMergeValue('  ဖြူ\u200Bစင်မေတ္တာ ')).toBe('ဖြူစင်မေတ္တာ');
  });

  it('cleanMergeValue preserves case', () => {
    expect(cleanMergeValue('  New   Light ')).toBe('New Light');
  });
});

describe('planExcelMerge matching', () => {
  it('matches by normalized name and diffs only filled allowed cells', () => {
    const schools = [school({ id: 's1', name: 'ကောင်းစံ' })];
    const plan = planExcelMerge(
      [{ 'ကျောင်းအမည် *': ' ကောင်း\u200Bစံ ', 'မြို့နယ်': 'တောင်ကြီး' }],
      schools,
    );
    expect(plan.updateSchoolCount).toBe(1);
    expect(plan.updateFieldCount).toBe(1);
    expect(plan.updates[0].schoolId).toBe('s1');
    expect(plan.updates[0].changes).toEqual([
      { field: 'township', label: 'မြို့နယ်', oldValue: '', newValue: 'တောင်ကြီး', value: 'တောင်ကြီး' },
    ]);
    expect(plan.noMatch).toEqual([]);
    expect(plan.ambiguous).toEqual([]);
  });

  it('New Light duplicate: zone disambiguation picks the Taunggyi school', () => {
    // Live case: "New Light" exists twice — Taunggyi (township empty,
    // zone တောင်ကြီးဇုန်) and Nyaung Shwe (township ညောင်ရွှေ, zone
    // ကလောဇုန်). The backfill row carries township တောင်ကြီး and zone
    // တောင်ကြီးဇုန်; neither township matches, the zone must select
    // the Taunggyi school and the zone cell itself lands unchanged.
    const schools = [
      school({ id: 'tg', name: 'New Light', township: '', zone: 'တောင်ကြီးဇုန်' }),
      school({ id: 'ns', name: 'New Light', township: 'ညောင်ရွှေ', zone: 'ကလောဇုန်' }),
    ];
    const plan = planExcelMerge(
      [{ 'ကျောင်းအမည် *': 'New Light', 'မြို့နယ်': 'တောင်ကြီး', 'ဇုန်': 'တောင်ကြီးဇုန်' }],
      schools,
    );
    expect(plan.ambiguous).toEqual([]);
    expect(plan.updateSchoolCount).toBe(1);
    expect(plan.updates[0].schoolId).toBe('tg');
    expect(plan.updates[0].changes).toEqual([
      { field: 'township', label: 'မြို့နယ်', oldValue: '', newValue: 'တောင်ကြီး', value: 'တောင်ကြီး' },
    ]);
  });

  it('township disambiguation picks the matching duplicate', () => {
    const schools = [
      school({ id: 'a', name: 'Future Star', township: 'တောင်ကြီး', zone: 'တောင်ကြီးဇုန်' }),
      school({ id: 'b', name: 'Future Star', township: 'ဟိုပုံး', zone: 'တောင်ကြီးဇုန်' }),
    ];
    const plan = planExcelMerge(
      [{ 'ကျောင်းအမည် *': 'Future Star', 'မြို့': 'ဟိုပုံး', 'မြို့နယ်': 'ဟိုပုံး' }],
      schools,
    );
    expect(plan.updates).toHaveLength(1);
    expect(plan.updates[0].schoolId).toBe('b');
  });

  it('ambiguous duplicate without a disambiguator is skipped and listed', () => {
    const schools = [
      school({ id: 'a', name: 'New Light', township: '', zone: 'တောင်ကြီးဇုန်' }),
      school({ id: 'b', name: 'New Light', township: 'ညောင်ရွှေ', zone: 'ကလောဇုန်' }),
    ];
    const plan = planExcelMerge(
      [{ 'ကျောင်းအမည် *': 'New Light', 'ကျောင်းလိပ်စာ': 'လိပ်စာအသစ်' }],
      schools,
    );
    expect(plan.updates).toEqual([]);
    expect(plan.ambiguous).toHaveLength(1);
    expect(plan.ambiguous[0].rowNumber).toBe(2);
    expect(plan.ambiguous[0].candidates).toHaveLength(2);
  });

  it('no-match row is skipped and listed by name and row; nothing is created', () => {
    const schools = [school({ id: 's1', name: 'ကောင်းစံ' })];
    const plan = planExcelMerge(
      [
        { 'ကျောင်းအမည် *': 'မရှိသောကျောင်း', 'မြို့နယ်': 'ကလော' },
        { 'ကျောင်းအမည် *': '', 'မြို့နယ်': 'ကလော' },
      ],
      schools,
    );
    expect(plan.updates).toEqual([]);
    expect(plan.noMatch).toEqual([
      { rowNumber: 2, name: 'မရှိသောကျောင်း' },
      { rowNumber: 3, name: '(အမည်မပါ)' },
    ]);
  });
});

describe('planExcelMerge diff rules', () => {
  it('empty cells never touch stored values (no parser defaults)', () => {
    const schools = [
      school({ id: 's1', name: 'ပညာဓိက', level: '၁။ အထက်တန်း', township: '', zone: 'တောင်ကြီးဇုန်' }),
    ];
    // Level cell empty: normalizeSchoolRow would default it to
    // '၁။ အထက်တန်း' — merge mode must leave the level alone entirely.
    const plan = planExcelMerge(
      [{ 'ကျောင်းအမည် *': 'ပညာဓိက', 'ကျောင်းအဆင့် *': '', 'မြို့နယ်': 'တောင်ကြီး', 'ဇုန်': '  ' }],
      schools,
    );
    expect(plan.updates[0].changes.map((c) => c.field)).toEqual(['township']);
  });

  it('non-allowed columns are ignored completely (v24.32: fee columns now apply — see excelMergeFee.test.ts)', () => {
    const schools = [school({ id: 's1', name: 'ကောင်းစံ', township: 'တောင်ကြီး' })];
    const plan = planExcelMerge(
      [{
        'ကျောင်းအမည် *': 'ကောင်းစံ',
        'ကျောင်းဖုန်း (၁)': '09123456789',
        'တည်ထောင်သူအမည်': 'ဦးစံရှား',
        'မှတ်စုတို': 'note',
        'အခြေအနေ': 'ရပ်နား',
      }],
      schools,
    );
    expect(plan.updates).toEqual([]);
    expect(plan.unchanged).toHaveLength(1);
  });

  it('old == new is unchanged, counted separately and not written', () => {
    const schools = [school({ id: 's1', name: 'ဖြူစင်မေတ္တာ', township: '', zone: 'တောင်ကြီးဇုန်' })];
    const plan = planExcelMerge(
      [{ 'ကျောင်းအမည် *': 'ဖြူစင်မေတ္တာ', 'မြို့နယ်': 'ကလော', 'ဇုန်': 'ကလောဇုန်' }],
      schools,
    );
    expect(plan.updates[0].changes).toEqual([
      { field: 'township', label: 'မြို့နယ်', oldValue: '', newValue: 'ကလော', value: 'ကလော' },
      { field: 'zone', label: 'ဇုန်', oldValue: 'တောင်ကြီးဇုန်', newValue: 'ကလောဇုန်', value: 'ကလောဇုန်' },
    ]);
    const same = planExcelMerge(
      [{ 'ကျောင်းအမည် *': 'ဖြူစင်မေတ္တာ', 'ဇုန်': 'တောင်ကြီးဇုန်' }],
      schools,
    );
    expect(same.updates).toEqual([]);
    expect(same.unchanged).toEqual([{ rowNumber: 2, name: 'ဖြူစင်မေတ္တာ', schoolName: 'ဖြူစင်မေတ္တာ' }]);
  });

  it('level change is planned with old and new values', () => {
    const schools = [school({ id: 's1', name: 'လင်းလက်ကြယ်', level: '၁။ အထက်တန်း' })];
    const plan = planExcelMerge(
      [{ 'ကျောင်းအမည် *': 'လင်းလက်ကြယ်', 'ကျောင်းအဆင့် *': '၃။ အထက်တန်းဆင့်', 'မြို့နယ်': 'တောင်ကြီး' }],
      schools,
    );
    expect(plan.updateFieldCount).toBe(2);
    expect(plan.updates[0].changes[0]).toEqual({
      field: 'level', label: 'ကျောင်းအဆင့်', oldValue: '၁။ အထက်တန်း', newValue: '၃။ အထက်တန်းဆင့်', value: '၃။ အထက်တန်းဆင့်',
    });
  });

  it('v24.32: two rows for the same school — only the first applies, the rest are skipped', () => {
    const schools = [school({ id: 's1', name: 'ကောင်းစံ', township: '', city: '' })];
    const plan = planExcelMerge(
      [
        { 'ကျောင်းအမည် *': 'ကောင်းစံ', 'မြို့နယ်': 'တောင်ကြီး' },
        { 'ကျောင်းအမည် *': 'ကောင်းစံ', 'မြို့': 'တောင်ကြီး', 'မြို့နယ်': 'တောင်ကြီး' },
      ],
      schools,
    );
    expect(plan.updateSchoolCount).toBe(1);
    expect(plan.updates[0].rowNumbers).toEqual([2]);
    expect(plan.updates[0].changes.map((c) => c.field)).toEqual(['township']);
    expect(plan.duplicates).toEqual([{ rowNumber: 3, name: 'ကောင်းစံ' }]);
    expect(plan.warnings).toHaveLength(1);
  });

  it('buildMergePayload carries allowed fields only', () => {
    const schools = [school({ id: 's1', name: 'ကောင်းစံ' })];
    const plan = planExcelMerge(
      [{
        'ကျောင်းအမည် *': 'ကောင်းစံ', 'မြို့နယ်': 'တောင်ကြီး',
        'နှစ်စဉ်ကြေး ပမာဏ (ကျပ်)': '999999', 'ကျောင်းဖုန်း (၁)': '09000000000',
      }],
      schools,
    );
    const payload = buildMergePayload(plan.updates[0]);
    // v24.32: a fee amount with a blank paid cell is a plain edit; the
    // phone column is still ignored.
    expect(payload).toEqual({ township: 'တောင်ကြီး', feeAmount: 999999 });
    const allowed = new Set<string>([...MERGE_FIELDS.map((f) => f.field), 'studentRange', 'studentCount', 'feeAmount', 'isAnnualFeePaid', 'feeAcademicYear']);
    for (const key of Object.keys(payload)) expect(allowed.has(key as any)).toBe(true);
  });
});

describe('merge wiring (Admin page) + Windows paths', () => {
  it('normalizePath handles Windows backslash paths', () => {
    expect(normalizePath('src\\pages\\Admin.tsx')).toBe('src/pages/Admin.tsx');
    expect(normalizePath('src\\lib\\excelMerge.ts')).toBe('src/lib/excelMerge.ts');
  });

  it('Admin page plans via planExcelMerge and writes via applyExcelMergeUpdate', () => {
    const adminPath = normalizePath(join('src', 'pages', 'Admin.tsx'));
    expect(adminPath).toBe('src/pages/Admin.tsx');
    const text = readFileSync(join(process.cwd(), 'src', 'pages', 'Admin.tsx'), 'utf-8');
    expect(text).toContain('planExcelMerge');
    expect(text).toContain('applyExcelMergeUpdate');
    expect(text).toContain('handleExcelMergeUpload');
    expect(text).toContain('handleConfirmExcelMerge');
  });

  it('Excel panel carries the merge action beside the import action', () => {
    const managerPath = normalizePath(join('src', 'components', 'admin', 'AdminSchoolManager.tsx'));
    expect(managerPath).toBe('src/components/admin/AdminSchoolManager.tsx');
    const text = readFileSync(
      join(process.cwd(), 'src', 'components', 'admin', 'AdminSchoolManager.tsx'), 'utf-8');
    expect(text).toContain('Excel ဖိုင်ဖြင့် အစုလိုက်တင်မည်');
    expect(text).toContain('ရှိပြီးသားကျောင်းများ Update လုပ်မည်');
    expect(text).toContain('onExcelMergeUpload');
  });
});
