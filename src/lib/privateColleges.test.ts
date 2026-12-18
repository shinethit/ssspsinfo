import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { PRIVATE_COLLEGES, PRIVATE_COLLEGES_SOURCE_URL } from '../data/privateColleges';
import { collegeTownship, collegeTownships, filterPrivateColleges } from './privateColleges';

// v24.40 private colleges. Windows: repo paths are split on BOTH
// separators and re-joined with join() (native separators), and no
// filesystem path is ever compared to a string literal, so backslash
// paths on the user's Windows machine behave exactly as here.
function readRepoFile(rel: string): string {
  return readFileSync(join(process.cwd(), ...rel.split(/[\\/]/)), 'utf8').replace(/\r\n/g, '\n');
}
const serials = (rows: { serial: number }[]) => rows.map((r) => r.serial);

describe('the ministry list as printed (v24.40)', () => {
  it('has exactly 72 colleges, serials 1-72 once each, nothing blank', () => {
    expect(PRIVATE_COLLEGES).toHaveLength(72);
    expect(serials(PRIVATE_COLLEGES)).toEqual(Array.from({ length: 72 }, (_, i) => i + 1));
    for (const c of PRIVATE_COLLEGES) {
      expect(c.name.trim()).not.toBe('');
      expect(c.address.trim().length).toBeGreaterThan(15);
      expect(c.period).toMatch(/^[၀-၉]{1,2}-[၀-၉]{1,2}-[၀-၉]{4} မှ [၀-၉]{1,2}-[၀-၉]{1,2}-[၀-၉]{4} ?အထိ$/);
      expect(collegeTownship(c)).not.toBe('');
    }
  });

  it('anchors: 63 MAHAR, 72 ACUMEN, 1 GUSTO, 62 the Taunggyi college', () => {
    const by = (n: number) => PRIVATE_COLLEGES[n - 1];
    expect(by(63).name).toBe('MAHAR International College');
    expect(by(63).period).toBe('၁၁-၂-၂၀၂၆ မှ ၁၀-၂-၂၀၃၁အထိ');
    expect(by(72).period).toBe('၁၁-၈-၂၀၂၆ မှ ၁၀-၈-၂၀၂၈အထိ');
    expect(by(72).name).toBe('ACUMEN International College');
    expect(by(72).address).toContain('Times City Condo');
    expect(by(1).name).toBe('GUSTO College');
    expect(by(62).name).toBe('Chindwin College');
    expect(by(62).address).toContain('တောင်ကြီးမြို့နယ်၊ ရှမ်းပြည်နယ် (တောင်ပိုင်း)');
    expect(by(69).address).toContain('နေပြည်တော်');
  });

  it('full periods are the five the ministry page shows (v24.41)', () => {
    const counts = new Map<string, number>();
    for (const c of PRIVATE_COLLEGES) counts.set(c.period, (counts.get(c.period) ?? 0) + 1);
    expect(Object.fromEntries(counts)).toEqual({
      '၁၀-၉-၂၀၂၄ မှ ၉-၉-၂၀၂၆ အထိ': 62,
      '၁၁-၂-၂၀၂၆ မှ ၁၀-၂-၂၀၃၁အထိ': 1,
      '၁၁-၂-၂၀၂၆ မှ ၁၀-၂-၂၀၃၁ အထိ': 3,
      '၂၅-၅-၂၀၂၆ မှ ၂၄-၅-၂၀၃၁ အထိ': 1,
      '၁၁-၈-၂၀၂၆ မှ ၁၀-၈-၂၀၂၈အထိ': 5,
    });
    // Boundaries by serial, spacing exactly as the page shows it.
    const by = (n: number) => PRIVATE_COLLEGES[n - 1];
    expect(by(62).period).toBe('၁၀-၉-၂၀၂၄ မှ ၉-၉-၂၀၂၆ အထိ');
    expect(by(64).period).toBe('၁၁-၂-၂၀၂၆ မှ ၁၀-၂-၂၀၃၁ အထိ');
    expect(by(66).period).toBe('၁၁-၂-၂၀၂၆ မှ ၁၀-၂-၂၀၃၁ အထိ');
    expect(by(67).period).toBe('၂၅-၅-၂၀၂၆ မှ ၂၄-၅-၂၀၃၁ အထိ');
    expect(by(68).period).toBe('၁၁-၈-၂၀၂၆ မှ ၁၀-၈-၂၀၂၈အထိ');
    // No expired/current labelling is baked into the data.
    expect(readRepoFile('src/data/privateColleges.ts')).not.toMatch(/expired: true/);
  });

  it('ministry spellings are kept, not tidied into different colleges', () => {
    expect(PRIVATE_COLLEGES[3].address).toContain('Junction Square Compond');
    expect(PRIVATE_COLLEGES[34].name).toContain('Tourrism');
    expect(PRIVATE_COLLEGES[35].address).toContain('အမှတ် ၈၄၃');
  });
});

describe('search and township filter (v24.40)', () => {
  it('English name, Burmese name, township and address all find the row', () => {
    expect(serials(filterPrivateColleges(PRIVATE_COLLEGES, 'ACUMEN', ''))).toEqual([60, 72]);
    expect(serials(filterPrivateColleges(PRIVATE_COLLEGES, 'Strategy First', ''))).toEqual([10, 11, 12, 52]);
    expect(serials(filterPrivateColleges(PRIVATE_COLLEGES, 'ချင်းတွင်းနည်းပညာ', ''))).toEqual([51]);
    expect(serials(filterPrivateColleges(PRIVATE_COLLEGES, 'တောင်ကြီး', ''))).toEqual([62]);
    expect(serials(filterPrivateColleges(PRIVATE_COLLEGES, 'Times City', ''))).toEqual([1, 72]);
    expect(filterPrivateColleges(PRIVATE_COLLEGES, '', '')).toHaveLength(72);
    expect(filterPrivateColleges(PRIVATE_COLLEGES, 'no-such-college-xyz', '')).toHaveLength(0);
  });

  it('township dropdown comes from the addresses and adds back to 72', () => {
    const townships = collegeTownships(PRIVATE_COLLEGES);
    expect(townships.reduce((a, t) => a + t.count, 0)).toBe(72);
    expect(townships.find((t) => t.township === 'ကမာရွတ်မြို့နယ်')?.count).toBe(9);
    expect(townships.find((t) => t.township === 'ချမ်းမြသာစည်မြို့နယ်')?.count).toBe(13);
    expect(serials(filterPrivateColleges(PRIVATE_COLLEGES, '', 'တောင်ကြီးမြို့နယ်'))).toEqual([62]);
    // Query and township narrow together, never widen.
    expect(serials(filterPrivateColleges(PRIVATE_COLLEGES, 'ACUMEN', 'ကမာရွတ်မြို့နယ်'))).toEqual([72]);
    expect(collegeTownship(PRIVATE_COLLEGES[17])).toBe('ဒဂုံမြို့သစ်(အရှေ့ပိုင်း)မြို့နယ်');
  });
});

describe('wiring (v24.40)', () => {
  it('own route and menu item, precached, in the universal search', () => {
    expect(readRepoFile('src/App.tsx')).toContain('path="private-colleges"');
    expect(readRepoFile('src/components/Layout.tsx')).toContain("to: '/private-colleges', label: 'ပုဂ္ဂလိကကောလိပ်များ'");
    expect(readRepoFile('src/components/GlobalSearch.tsx')).toContain("import('../data/privateColleges')");
    expect(readRepoFile('vite.config.ts')).not.toContain('PrivateColleges-'); // precached, offline
  });

  it('no horizontal scroll, honest source link, count from the data', () => {
    const page = readRepoFile('src/pages/PrivateColleges.tsx');
    expect(page).not.toMatch(/overflow-x-(auto|scroll)/);
    expect(page).toContain('target="_blank"');
    expect(page).toContain('rel="noopener noreferrer"');
    expect(page).toContain('num(PRIVATE_COLLEGES.length)');
    expect(page).toContain('သက်တမ်းကုန်/မကုန် မသတ်မှတ်ထားပါ');
    expect(PRIVATE_COLLEGES_SOURCE_URL).toBe('https://www.moe.gov.mm/my/node/5354');
  });

  it('changelog is short bullets, both languages, no management wording', () => {
    const v = readRepoFile('src/data/versions.ts');
    const entry = v.slice(v.indexOf("version: 'v24.40'"), v.indexOf("version: 'v24.39'"));
    expect(entry).toContain('၇၂ ကျောင်း');
    expect(entry).toContain('72 approved private colleges');
    expect(entry).not.toMatch(/Admin|အက်ဒမင်|Firestore/);
    const latest = v.slice(v.indexOf("version: 'v24.41'"), v.indexOf("version: 'v24.40'"));
    expect(latest).toContain('ကာလအပြည့်အစုံ');
    expect(latest).toContain('full approved period');
    expect(latest).not.toMatch(/Admin|အက်ဒမင်|Firestore/);
  });

  it('Windows backslash repo paths read the same file', () => {
    expect(readRepoFile('src\\data\\privateColleges.ts')).toBe(
      readRepoFile('src/data/privateColleges.ts'),
    );
  });
});
