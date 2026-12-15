import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { ADDRESS_MATCH_ROWS } from '../data/addressMatchTable';
import {
  buildAddressPayload,
  decodeAddressMatchRows,
  normalizeAddressPath,
  planAddressUpdate,
  type AddressMatchEntry,
  type AddressSchoolLike,
} from './addressUpdate';

const entries = decodeAddressMatchRows(ADDRESS_MATCH_ROWS);

describe('bundled match table (from the gated လိပ်စာ-update sheet)', () => {
  it('has 109 entries: 98 auto + 11 manual', () => {
    expect(entries).toHaveLength(109);
    expect(entries.filter((e) => !e.manual)).toHaveLength(98);
    expect(entries.filter((e) => e.manual)).toHaveLength(11);
  });

  it('manual rows are exactly the named exclusions', () => {
    expect(entries.filter((e) => e.manual).map((e) => e.name).sort()).toEqual(
      [
        'Aung Ban-Future Star Global School',
        'Future Star Global School',
        'Hopong-Future Star Global School',
        'Htet Mahar',
        'Nyaung Shwe-New Light',
        'Shining Stars-မသွယ်(၁)',
        'Shining Stars-မသွယ်(၂)',
        'Taunggyi-New Light',
        'UTE',
        'လမ်းပြကြယ်',
        'အောင်ဘရားသား',
      ].sort(),
    );
  });

  it('auto entries all carry township + address; city may be empty (10)', () => {
    const auto = entries.filter((e) => !e.manual);
    expect(auto.every((e) => e.township !== '' && e.address !== '' && e.serial > 0)).toBe(true);
    expect(auto.filter((e) => e.city === '')).toHaveLength(10);
    expect(auto.filter((e) => e.city !== '')).toHaveLength(88);
  });

  it('no duplicate entry names or list serials', () => {
    expect(new Set(entries.map((e) => e.name)).size).toBe(109);
    const serials = entries.filter((e) => e.serial > 0).map((e) => e.serial);
    expect(new Set(serials).size).toBe(serials.length);
  });
});

const entry = (over: Partial<AddressMatchEntry>): AddressMatchEntry => ({
  name: 'ကျောင်း A',
  township: 'တောင်ကြီး',
  address: 'အမှတ်(၁)၊ တောင်ကြီးမြို့',
  city: 'တောင်ကြီး',
  serial: 1400,
  manual: false,
  ...over,
});
const school = (over: Partial<AddressSchoolLike>): AddressSchoolLike => ({
  id: 's1',
  name: 'ကျောင်း A',
  ...over,
});

describe('planAddressUpdate fill-empty-only semantics', () => {
  it('fills all three empty fields', () => {
    const plan = planAddressUpdate([entry({})], [school({})]);
    expect(plan.fillSchoolCount).toBe(1);
    expect(plan.fillFieldCount).toBe(3);
    expect(buildAddressPayload(plan.willFill[0])).toEqual({
      address: 'အမှတ်(၁)၊ တောင်ကြီးမြို့',
      township: 'တောင်ကြီး',
      city: 'တောင်ကြီး',
    });
  });

  it('never overwrites a stored non-empty value; differing value is a conflict', () => {
    const plan = planAddressUpdate(
      [entry({})],
      [school({ address: 'လိပ်စာအဟောင်း', township: 'ကလော', city: 'အောင်ပန်း' })],
    );
    expect(plan.fillSchoolCount).toBe(0);
    expect(plan.conflictOnly).toHaveLength(1);
    expect(plan.conflictOnly[0].conflicts.map((c) => c.field)).toEqual([
      'address',
      'township',
      'city',
    ]);
    expect(plan.conflictFieldCount).toBe(3);
  });

  it('fills empty fields while listing conflicts on the same school', () => {
    const plan = planAddressUpdate([entry({})], [school({ address: 'လိပ်စာအဟောင်း' })]);
    expect(plan.willFill).toHaveLength(1);
    expect(plan.willFill[0].fills.map((f) => f.field)).toEqual(['township', 'city']);
    expect(plan.willFill[0].conflicts.map((c) => c.field)).toEqual(['address']);
    expect(buildAddressPayload(plan.willFill[0])).not.toHaveProperty('address');
  });

  it('identical stored values are skip-identical, incl. township suffix variant', () => {
    const plan = planAddressUpdate(
      [entry({})],
      [school({ address: 'အမှတ်(၁)၊ တောင်ကြီးမြို့', township: 'တောင်ကြီးမြို့နယ်', city: 'တောင်ကြီး' })],
    );
    expect(plan.skipIdentical).toEqual(['ကျောင်း A']);
    expect(plan.fillSchoolCount).toBe(0);
    expect(plan.conflictFieldCount).toBe(0);
  });

  it('manual entries and duplicate live names are never auto-applied', () => {
    const manualPlan = planAddressUpdate([entry({ manual: true })], [school({})]);
    expect(manualPlan.manual).toHaveLength(1);
    expect(manualPlan.fillSchoolCount).toBe(0);

    const dupPlan = planAddressUpdate(
      [entry({ name: 'UTE' })],
      [school({ id: 'a', name: 'UTE' }), school({ id: 'b', name: 'U T E' })],
    );
    expect(dupPlan.manual.map((m) => m.name).sort()).toEqual(['U T E', 'UTE']);
    expect(dupPlan.fillSchoolCount).toBe(0);
  });

  it('live school with no entry is not-found; entry with no school is listed', () => {
    const plan = planAddressUpdate(
      [entry({})],
      [school({ id: 'x', name: 'စာရင်းမပါကျောင်း' })],
    );
    expect(plan.notFound).toEqual(['စာရင်းမပါကျောင်း']);
    expect(plan.entriesNotFound).toEqual(['ကျောင်း A']);
  });

  it('payload contains only address/township/city — never fees/phones/logo/zone/level', () => {
    const plan = planAddressUpdate([entry({})], [school({})]);
    expect(Object.keys(buildAddressPayload(plan.willFill[0])).sort()).toEqual([
      'address',
      'city',
      'township',
    ]);
  });

  it('counts close: willFill + skip + conflictOnly + notFound + manual = scanned', () => {
    const plan = planAddressUpdate(
      [entry({}), entry({ name: 'ကျောင်း B', manual: true }), entry({ name: 'ကျောင်း C' })],
      [
        school({ id: '1', name: 'ကျောင်း A' }),
        school({ id: '2', name: 'ကျောင်း B' }),
        school({ id: '3', name: 'ကျောင်း C', address: 'x', township: 'y', city: 'z' }),
        school({ id: '4', name: 'အခြားကျောင်း' }),
      ],
    );
    const sum =
      plan.willFill.length +
      plan.skipIdentical.length +
      plan.conflictOnly.length +
      plan.notFound.length +
      plan.manual.length;
    expect(sum).toBe(plan.scanned);
    expect(plan.scanned).toBe(4);
  });
});

describe('live-shape simulation (109 schools, UTE duplicate, pre-filled addresses)', () => {
  // Live shape: the 108 canonical schools + the "U T E" duplicate = 109.
  // အောင်ဘရားသား is a manual entry with no auto fill. Some schools
  // already carry addresses (identical or conflicting).
  const liveNames = entries.filter((e) => e.name !== 'အောင်ဘရားသား').map((e) => e.name);
  const autoEntries = entries.filter((e) => !e.manual);
  const live: AddressSchoolLike[] = [
    ...liveNames.map((name, i) => ({ id: `live-${i + 1}`, name })),
    { id: 'live-ute-dup', name: 'U T E' },
  ];
  // First 5 auto schools: address already identical. Next 5: conflicting
  // address. One more: everything filled differently (conflict-only).
  for (let i = 0; i < 5; i++) {
    const s = live.find((x) => x.name === autoEntries[i].name)!;
    s.address = autoEntries[i].address;
  }
  for (let i = 5; i < 10; i++) {
    const s = live.find((x) => x.name === autoEntries[i].name)!;
    s.address = 'လိပ်စာအဟောင်း (ကွဲလွဲ)';
  }
  const conflictSchool = live.find((x) => x.name === autoEntries[10].name)!;
  conflictSchool.address = 'လိပ်စာအဟောင်း';
  conflictSchool.township = 'မြို့နယ်အဟောင်း';
  conflictSchool.city = 'မြို့အဟောင်း';

  it('plans fills/conflicts/manual with counts closing at 109', () => {
    expect(live).toHaveLength(109);
    const plan = planAddressUpdate(entries, live);
    const sum =
      plan.willFill.length +
      plan.skipIdentical.length +
      plan.conflictOnly.length +
      plan.notFound.length +
      plan.manual.length;
    expect(sum).toBe(109);
    expect(plan.scanned).toBe(109);
    // Manual: 10 manual entries present in live (all but အောင်ဘရားသား)
    // + the U T E duplicate.
    expect(plan.manual).toHaveLength(11);
    expect(plan.manual.map((m) => m.name)).toContain('U T E');
    expect(plan.manual.map((m) => m.name)).toContain('UTE');
    expect(plan.entriesNotFound).toEqual(['အောင်ဘရားသား']);
    expect(plan.notFound).toEqual([]);
    expect(plan.conflictOnly.map((p) => p.schoolName)).toEqual([autoEntries[10].name]);
    // 98 auto - 1 conflict-only = 97 will-fill (identical-address schools
    // still fill township/city).
    expect(plan.fillSchoolCount).toBe(97);
    expect(plan.conflictFieldCount).toBe(5 + 3);
  });

  it('applying the plan then re-planning yields zero writes (idempotent)', () => {
    const plan = planAddressUpdate(entries, live);
    const after = live.map((s) => ({ ...s }));
    for (const item of plan.willFill) {
      const target = after.find((s) => s.id === item.schoolId)!;
      Object.assign(target, buildAddressPayload(item));
    }
    const rerun = planAddressUpdate(entries, after);
    expect(rerun.fillSchoolCount).toBe(0);
    expect(rerun.fillFieldCount).toBe(0);
    expect(rerun.willFill).toHaveLength(0);
    // Conflicts remain listed (never overwritten), manual unchanged.
    expect(rerun.conflictFieldCount).toBe(plan.conflictFieldCount);
    expect(rerun.manual).toHaveLength(11);
  });
});

describe('address fill wiring (source scans, path-normalised)', () => {
  const read = (rel: string) =>
    readFileSync(normalizeAddressPath(`${process.cwd()}/${rel}`), 'utf8');

  it('normalizes Windows backslash paths', () => {
    expect(normalizeAddressPath('src\\lib\\addressUpdate.ts')).toBe(
      'src/lib/addressUpdate.ts',
    );
    expect(normalizeAddressPath('D:\\repo\\src\\pages\\Admin.tsx')).toBe(
      'D:/repo/src/pages/Admin.tsx',
    );
  });

  it('button is Admin-only in the manager and re-checked in Admin handler', () => {
    const manager = read('src/components/admin/AdminSchoolManager.tsx');
    expect(manager).toContain("role === 'admin' && onAddressFill");
    const admin = read('src/pages/Admin.tsx');
    expect(admin).toContain("role === 'admin' && sessionResolved ? handleOpenAddressFill");
    expect(admin).toContain("if (role !== 'admin' || !sessionResolved");
    expect(admin).toContain("import('../data/addressMatchTable')");
  });

  it('excelMerge behaviour file is untouched by this feature', () => {
    const merge = read('src/lib/excelMerge.ts');
    expect(merge).not.toContain('addressUpdate');
    expect(merge).not.toContain('ADDRESS_MATCH');
  });
});
