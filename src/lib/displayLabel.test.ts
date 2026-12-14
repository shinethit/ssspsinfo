import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { stripEnParenthetical } from './displayLabel';
import { ANNUAL_FEE_TYPE } from './finance';
import { DEFAULT_SPORTS_TYPES } from '../data/sports';
import { ZONE_FILTER_OPTIONS } from '../constants';
import { getCategoryBadge, ANNOUNCEMENT_CATEGORIES } from '../pages/Announcements';

describe('stripEnParenthetical (display only)', () => {
  it.each([
    ['နှစ်စဉ်ကြေး (Annual Fee)', 'နှစ်စဉ်ကြေး'],
    ['ဘောလုံး (Football)', 'ဘောလုံး'],
    ['စားပွဲတင်တင်းနစ် (Table Tennis)', 'စားပွဲတင်တင်းနစ်'],
    ['ဒက်ရှ်ဘုတ် (စာရင်းအင်း)', 'ဒက်ရှ်ဘုတ် (စာရင်းအင်း)'], // Burmese parenthetical kept
    ['ကျောင်းအကောင့်များ (12)', 'ကျောင်းအကောင့်များ (12)'], // count kept
    ['အခြား', 'အခြား'],
    ['Offline Sync (Cache)', 'Offline Sync (Cache)'], // no Myanmar -> untouched
  ])('%s -> %s', (input, expected) => {
    expect(stripEnParenthetical(input)).toBe(expected);
  });

  it('stored values keep their exact paired form', () => {
    expect(ANNUAL_FEE_TYPE).toBe('နှစ်စဉ်ကြေး (Annual Fee)');
    expect(DEFAULT_SPORTS_TYPES).toContain('ဘောလုံး (Football)');
  });

  it('zone filter label is Burmese only, value unchanged', () => {
    const other = ZONE_FILTER_OPTIONS.find((o) => o.value === 'အခြား');
    expect(other?.label).toBe('အခြား');
  });

  it('announcement badge shows Burmese only but English matching still works', () => {
    expect(getCategoryBadge('Important').label).toBe('အရေးကြီး');
    expect(getCategoryBadge('အရေးကြီး').label).toBe('အရေးကြီး');
    expect(getCategoryBadge('unknown-xyz').label).toBe('အထွေထွေ');
    // labelEn data is retained for matching stored categories
    expect(ANNOUNCEMENT_CATEGORIES.map((c) => c.labelEn)).toContain('General');
  });
});

// Paired MY–EN display labels removed 2026-12-14 must not come back.
// Receipt/print documents keep bilingual labels by decision, and
// Excel/export headers + stored values are excluded from this guard.
const REMOVED_PAIRED = [
  '(Zone Filter)', '(Filter by Category)', '(Filter by Zone)',
  '(Announcements)', '(Associations & EC Members)', '(Executive Committee)',
  '(No announcements found)', '(No associations found)', '(Attachments)',
  '(School Login)', '(Help)', '(Menu)', '(System)', '(Force Update)',
  '(Offline Mode)', '(Close)', '(Logo / Image)', '(Image or Link)', '(Order Number)', '(Template) ရယူရန်',
  '(Active)', '(Inactive)', '(Under Review)', '(Review)',
  '(Info)', '(Warning)', '(Urgent)', '(Create)', '(Update)', '(Delete)',
  '(Bulk Delete)', '(Payment Date)', '(Global Setting)', '(Migrate)', '(Visitor Stats)',
  '(Peak Hour)', '(Offline Cache)', '(Admin Role Repair)',
  '(Version History & Changelog)', '(Latest Version)', '(Other Zones)',
  '(Founder)', '(Principal)', '(Admin/Principal)', '(School Office)',
  '(Ticker)', '(Events)', '(Gallery)', '(Finance)', '(Audit Logs)',
  '(Activities)', '(Zone)', '(Email)', '(Password)', '(Cancel)',
  '(Login)', '(Password Assistance)', '(Reset Password)',
  '(Permission Denied)', '(Admin Controls)', '(Edit)', '(Delete)',
  '(EC members)', 'labelEn: \'Home\'',
];
const ALLOWLIST = new Set([
  'src/pages/Receipt.tsx',
  'src/components/admin/AnnualFeeReceipt.tsx',
  'src/data/versions.ts',
  'src/lib/displayLabel.test.ts',
]);

// Windows paths use backslashes; normalize before comparing so the
// allowlist matches on the user's Windows machine too.
export function normalizePath(p: string): string {
  return p.split('\\').join('/');
}

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(name)) out.push(full);
  }
  return out;
}

describe('paired-label guard', () => {
  it('normalizePath handles Windows backslash paths', () => {
    expect(normalizePath('src\\pages\\Receipt.tsx')).toBe('src/pages/Receipt.tsx');
    expect(ALLOWLIST.has(normalizePath('src\\pages\\Receipt.tsx'))).toBe(true);
  });

  it('no removed paired label reappears outside the allowlist', () => {
    const srcDir = join(process.cwd(), 'src');
    const hits: string[] = [];
    for (const file of walk(srcDir)) {
      const rel = normalizePath(relative(process.cwd(), file));
      if (ALLOWLIST.has(rel)) continue;
      const text = readFileSync(file, 'utf-8');
      for (const needle of REMOVED_PAIRED) {
        if (text.includes(needle)) hits.push(`${rel}: ${needle}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it('receipt documents keep bilingual labels (decision)', () => {
    const receipt = readFileSync(join(process.cwd(), 'src/pages/Receipt.tsx'), 'utf-8');
    expect(receipt).toContain('ဖြတ်ပိုင်းအမှတ် (Receipt No)');
    const annual = readFileSync(
      join(process.cwd(), 'src/components/admin/AnnualFeeReceipt.tsx'), 'utf-8');
    expect(annual).toContain('အကြောင်းအရာ (Description)');
  });
});
