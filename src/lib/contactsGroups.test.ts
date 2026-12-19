import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  autoExpandKey,
  expandGroups,
  initialCollapsedGroups,
  isContactsFilterActive,
} from './contactsGroups';
import { getUnifiedSchoolLevels } from './schoolLevels';

// v24.43 compact level headers + auto-expand. Windows: repo paths are
// split on BOTH separators and re-joined with join() (native
// separators), and no filesystem path is ever compared to a string
// literal, so backslash paths on the user's Windows machine behave
// exactly as here. The backslash form is exercised directly below.
function readRepoFile(rel: string): string {
  return readFileSync(join(process.cwd(), ...rel.split(/[\\/]/)), 'utf8').replace(/\r\n/g, '\n');
}

const NONE = { search: '', feeFilter: 'all', zone: 'all', category: 'all' };

describe('which groups are open (v24.43)', () => {
  it('default: first level open only, never an empty page, never two levels deep', () => {
    expect(initialCollapsedGroups(['a', 'b', 'c', 'd'])).toEqual({
      a: false, b: true, c: true, d: true,
    });
    expect(initialCollapsedGroups(['only'])).toEqual({ only: false });
    expect(initialCollapsedGroups([])).toEqual({});
  });

  it('every filter counts, not search alone (the screenshot bug)', () => {
    expect(isContactsFilterActive(NONE)).toBe(false);
    expect(isContactsFilterActive({ ...NONE, search: '   ' })).toBe(false);
    expect(isContactsFilterActive({ ...NONE, search: 'ချယ်ရီ' })).toBe(true);
    expect(isContactsFilterActive({ ...NONE, feeFilter: 'unpaid' })).toBe(true);
    expect(isContactsFilterActive({ ...NONE, feeFilter: 'paid' })).toBe(true);
    expect(isContactsFilterActive({ ...NONE, zone: 'ကလောဇုန်' })).toBe(true);
    expect(isContactsFilterActive({ ...NONE, category: 'lvl4' })).toBe(true);
  });

  it('a filter opens every matching group and leaves the rest as left', () => {
    // Unpaid filter, matches in a/c/d, b has none and was open by hand.
    const prev = { a: false, b: false, c: true, d: true };
    expect(expandGroups(prev, ['a', 'c', 'd'])).toEqual({
      a: false, b: false, c: false, d: false,
    });
    // A group the user closed that does not match stays closed.
    expect(expandGroups({ a: true, b: true }, ['a'])).toEqual({ a: false, b: true });
    // Already open: same map back, so the effect cannot loop renders.
    const open = { a: false, b: true };
    expect(expandGroups(open, ['a'])).toBe(open);
  });

  it('the key changes with the filter, not with sorting or re-rendering', () => {
    const unpaid = { ...NONE, feeFilter: 'unpaid' };
    expect(autoExpandKey(NONE, ['a', 'b'])).toBeNull();
    expect(autoExpandKey(unpaid, [])).toBeNull();
    const k = autoExpandKey(unpaid, ['a', 'c', 'd']);
    expect(k).not.toBeNull();
    // Same filter + same groups = same key: a hand-closed group (or
    // ခေါက်) is not re-opened until the filter itself changes.
    expect(autoExpandKey({ ...unpaid }, ['a', 'c', 'd'])).toBe(k);
    expect(autoExpandKey({ ...NONE, feeFilter: 'paid' }, ['a', 'c', 'd'])).not.toBe(k);
    expect(autoExpandKey({ ...unpaid, search: 'ချယ်' }, ['a', 'c', 'd'])).not.toBe(k);
    expect(autoExpandKey({ ...unpaid, search: 'ချယ်ရီ' }, ['a', 'c', 'd']))
      .not.toBe(autoExpandKey({ ...unpaid, search: 'ချယ်' }, ['a', 'c', 'd']));
    expect(autoExpandKey(unpaid, ['a', 'c'])).not.toBe(k);
    expect(autoExpandKey({ ...NONE, zone: 'ကလောဇုန်' }, ['a']))
      .not.toBe(autoExpandKey({ ...NONE, zone: 'တောင်ကြီးဇုန်' }, ['a']));
  });

  it('counts stay honest: groups partition the schools, totals add up', () => {
    const levels = [
      { id: 'l1', name: '၁။ အထက်တန်း', order: 1 },
      { id: 'l2', name: '၄။ မူလတန်း', order: 2 },
    ] as never[];
    const schools = [
      { id: '1', name: 'A', level: '၁။ အထက်တန်း' },
      { id: '2', name: 'B', level: '၁။ အထက်တန်း' },
      { id: '3', name: 'C', level: '၄။ မူလတန်း' },
      { id: '4', name: 'D', level: '' },
    ] as never[];
    const unified = getUnifiedSchoolLevels(levels, schools).filter((l) => l.total > 0);
    expect(unified.map((l) => l.total)).toEqual([2, 1, 1]);
    expect(unified.reduce((n, l) => n + l.total, 0)).toBe(4);
    expect(unified.map((l) => l.name)).toContain('၁။ အထက်တန်း');
  });
});

describe('one light compact row, wired (v24.43)', () => {
  const page = readRepoFile('src/pages/Contacts.tsx');
  const header = page.slice(
    page.indexOf('data-level-header='),
    page.indexOf('Schools list inside this Category'),
  );

  it('the dark bar, the repeating sub-line and the ဖွင့်ရန် word are gone', () => {
    expect(header.length).toBeGreaterThan(200);
    expect(page).not.toContain('headerGradient');
    expect(page).not.toContain('config.description');
    expect(page).not.toContain('config.title');
    expect(header).not.toContain('ဖွင့်ရန်');
    expect(header).not.toContain('ခေါက်ရန်');
    expect(header).not.toContain('gradient');
    expect(header).not.toContain('text-white');
    // The dark palette itself is gone, so nothing can reuse it.
    expect(readRepoFile('src/lib/schoolLevels.ts')).not.toContain('headerGradient');
    expect(readRepoFile('src/lib/schoolLevels.ts')).not.toContain('to-slate-950');
  });

  it('level name + count badge + chevron, whole row a 48px button', () => {
    expect(header).toContain('min-h-[48px]');
    expect(header).toContain('aria-expanded={!isCollapsed}');
    expect(header).toContain('{config.name}');
    expect(header).toContain('{toBurmeseNumber(catSchools.length)} ကျောင်း');
    expect(header).toContain('ChevronDown');
    expect(header).toContain('ChevronUp');
    expect(header).toContain('text-slate-900');
    // No nested button inside the header button.
    expect(header.match(/<button/g)).toBeNull();
  });

  it('the page uses the tested rules, and every control is still there', () => {
    expect(page).toContain('initialCollapsedGroups(unifiedLevels.map((l) => l.id))');
    expect(page).toContain('autoExpandKey(');
    expect(page).toContain('expandGroups(prev, groupIds)');
    expect(page).not.toContain("deferredSearchTerm.trim() === '' && collapsedCategories");
    for (const kept of [
      'id="contacts-search"', 'id="category-dropdown-select"', 'id="sort-select"',
      'exportSchoolsToExcel', 'စစ်ထုတ်ရန်', 'နှစ်စဉ်ကြေး မသွင်းရသေး (',
      'ကဏ္ဍအလိုက်', 'စာရင်းအတိုင်း', 'အားလုံးဖွင့်', 'ဖုန်းဖွင့်', 'ZONE_FILTER_OPTIONS',
      'schoolMatchesQuery',
    ]) expect(page, kept).toContain(kept);
    // Grouped rows drop only the repeated level badge; phone, township,
    // fee and student range all stay.
    const row = page.slice(page.indexOf('ContactsGroupedRow = memo'), page.indexOf('ContactsListRowProps'));
    expect(row).not.toContain('tagBadge');
    for (const kept of ['ဖုန်းခေါ်ရန်', 'school.township', 'နှစ်စဉ်ကြေး', 'studentRange', 'အသေးစိတ်'])
      expect(row, kept).toContain(kept);
  });

  it('no horizontal scroll is introduced, and no other page has the dark accordion', () => {
    expect(page).not.toContain('overflow-x-auto');
    expect(page).not.toContain('overflow-x-scroll');
    // Sweep (v24.43): headerGradient had exactly one user, this page.
    // Nationwide / sports rules / laws / help have no collapsible dark
    // bars; the admin school groups were already light.
    for (const f of [
      'src/pages/NationwideSchools.tsx', 'src/pages/SportsRules.tsx',
      'src/pages/EducationLaws.tsx', 'src/pages/Help.tsx',
      'src/components/admin/AdminSchoolManager.tsx',
    ]) expect(readRepoFile(f), f).not.toContain('headerGradient');
    expect(readRepoFile('src/components/admin/AdminSchoolManager.tsx'))
      .toContain("isCollapsed ? 'bg-slate-50 hover:bg-slate-100'");
  });

  it('Windows backslash paths read the same file', () => {
    expect(readRepoFile('src\\pages\\Contacts.tsx')).toBe(page);
  });

  it('version 24.43, bullets only, no admin internals, no vocational timetable', () => {
    expect(readRepoFile('package.json')).toContain('"version": "24.43.0"');
    expect(readRepoFile('public/version.json')).toContain('"24.43.0"');
    expect(readRepoFile('src/constants.ts')).toContain("'v24.43'");
    const v = readRepoFile('src/data/versions.ts');
    const entry = v.slice(v.indexOf("version: 'v24.43'"), v.indexOf("version: 'v24.42'"));
    expect(entry).toContain('isLatest: true');
    expect(entry.match(/\{ type:/g)?.length).toBe(8);
    expect(entry.toLowerCase()).not.toContain('admin');
    expect(entry).not.toContain('စက်မှု');
  });
});
