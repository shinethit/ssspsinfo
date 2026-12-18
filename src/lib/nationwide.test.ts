import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import {
  NATIONWIDE_CURRICULA,
  NATIONWIDE_GRADES,
  NATIONWIDE_LEVELS,
  NATIONWIDE_REGIONS,
  NATIONWIDE_ROWS,
  NATIONWIDE_ROW_SOURCES,
  NATIONWIDE_STATUSES,
  NATIONWIDE_TOWNSHIPS,
} from '../data/nationwideSchools';
import {
  decodeNationwideRows,
  filterNationwideSchools,
  nationwideLevels,
  nationwideRegionCounts,
  nationwideTownships,
  normalizeNationwidePath,
  paginateNationwide,
  parseNationwideUrl,
  EMPTY_NATIONWIDE_FILTERS,
  INTERNATIONAL_CURRICULUM,
  NATIONAL_CURRICULUM,
  type NationwideSchool,
} from './nationwide';

const schools = decodeNationwideRows(
  NATIONWIDE_ROWS,
  NATIONWIDE_CURRICULA,
  NATIONWIDE_STATUSES,
  NATIONWIDE_ROW_SOURCES,
  NATIONWIDE_REGIONS,
  NATIONWIDE_TOWNSHIPS,
  NATIONWIDE_LEVELS,
  NATIONWIDE_GRADES,
);
const national = schools.filter((s) => s.curriculum === NATIONAL_CURRICULUM);
const international = schools.filter((s) => s.curriculum === INTERNATIONAL_CURRICULUM);

describe('nationwide dataset integrity (gated source, as published)', () => {
  it('has 2,020 rows: national 1,749 + international 271', () => {
    expect(schools).toHaveLength(2020);
    expect(national).toHaveLength(1749);
    expect(international).toHaveLength(271);
    expect(schools.filter((s) => !s.closed)).toHaveLength(2016);
    expect(schools.filter((s) => s.closed)).toHaveLength(4);
  });

  it('status counts per curriculum close exactly', () => {
    const count = (c: string, st: string) =>
      schools.filter((s) => s.curriculum === c && s.status === st).length;
    expect(count(NATIONAL_CURRICULUM, 'ခွင့်ပြု')).toBe(1747);
    expect(count(NATIONAL_CURRICULUM, 'ပိတ်သိမ်း')).toBe(2);
    expect(count(INTERNATIONAL_CURRICULUM, 'ခွင့်ပြု')).toBe(269);
    expect(count(INTERNATIONAL_CURRICULUM, 'ပိတ်သိမ်းခွင့်ပြု')).toBe(2);
    expect(NATIONWIDE_STATUSES).toEqual(['ခွင့်ပြု', 'ပိတ်သိမ်း', 'ပိတ်သိမ်းခွင့်ပြု']);
  });

  it('serials are continuous within each curriculum', () => {
    expect(national.map((s) => s.serial)).toEqual(
      Array.from({ length: 1749 }, (_, i) => i + 1),
    );
    expect(international.map((s) => s.serial)).toEqual(
      Array.from({ length: 271 }, (_, i) => i + 1),
    );
    expect(international[270].serialPrinted).toBe('၂၇၁');
  });

  it('closed schools are exactly national 75/76 and international 118/229', () => {
    const closed = schools.filter((s) => s.closed);
    expect(closed.map((s) => [s.curriculum, s.serial, s.status])).toEqual([
      [NATIONAL_CURRICULUM, 75, 'ပိတ်သိမ်း'],
      [NATIONAL_CURRICULUM, 76, 'ပိတ်သိမ်း'],
      [INTERNATIONAL_CURRICULUM, 118, 'ပိတ်သိမ်းခွင့်ပြု'],
      [INTERNATIONAL_CURRICULUM, 229, 'ပိတ်သိမ်းခွင့်ပြု'],
    ]);
    expect(closed[0].name).toBe('PSM');
    expect(closed[1].name).toBe('Victory');
    expect(closed[2].name).toContain('Warriors');
    expect(closed[2].township).toBe('ဗဟန်း');
    expect(closed[3].name).toContain('Central International School (South of Dagon)');
  });

  it('sources are per curriculum and region names stay as printed', () => {
    expect(national.every((s) => s.source.includes('MSSK Facebook'))).toBe(true);
    expect(international.every((s) => s.source.includes('moe.gov.mm'))).toBe(true);
    expect(national.some((s) => s.region === 'ရှမ်း(တ)')).toBe(true);
    expect(national.some((s) => s.region === 'ရှမ်း(တောင်)')).toBe(false);
    expect(international.some((s) => s.region === 'ရှမ်း(တောင်)')).toBe(true);
    expect(international.some((s) => s.region === 'ရှမ်း(တ)')).toBe(false);
    expect(international.every((s) => s.sourcePhotoNo === null)).toBe(true);
  });

  it('Shan South block serials 1413-1520 is exactly 108 schools', () => {
    const shan = national.filter((s) => s.serial >= 1413 && s.serial <= 1520);
    expect(shan).toHaveLength(108);
    expect(shan.every((s) => s.region === 'ရှမ်း(တ)')).toBe(true);
    expect(national.filter((s) => s.region === 'ရှမ်း(တ)')).toHaveLength(108);
  });

  it('carries the 7 unreadable U+FFFD cells exactly as published', () => {
    const cells = schools.flatMap((s) =>
      [s.name, s.address, s.note].filter((v) => v.includes('\uFFFD')),
    );
    expect(cells).toHaveLength(7);
  });

  it('every row has region, township, name, level, grades and address', () => {
    for (const s of schools) {
      expect(s.region).not.toBe('');
      expect(s.township).not.toBe('');
      expect(s.name).not.toBe('');
      expect(s.level).not.toBe('');
      expect(s.grades).not.toBe('');
      expect(s.address).not.toBe('');
    }
  });
});

describe('nationwide search/filter logic', () => {
  const base = { ...EMPTY_NATIONWIDE_FILTERS };

  it('approved view never contains closed schools, even when searched by name', () => {
    const all = filterNationwideSchools(schools, base);
    expect(all).toHaveLength(1747);
    expect(all.some((s) => s.closed)).toBe(false);
    // Other approved schools also carry "Victory" in their name; the
    // closed Victory (serial 76) must not be among the results.
    const searched = filterNationwideSchools(schools, { ...base, query: 'Victory' });
    expect(searched.map((x) => x.serial)).toEqual([682, 770]);
    expect(searched.some((x) => x.closed)).toBe(false);
    const searchedPsm = filterNationwideSchools(schools, { ...base, query: 'PSM' });
    expect(searchedPsm.some((s) => s.serial === 75)).toBe(false);
  });

  it('closed tab contains only that curriculum closed schools, labelled as printed', () => {
    const closed = filterNationwideSchools(schools, { ...base, tab: 'closed' });
    expect(closed.map((s) => s.serial)).toEqual([75, 76]);
    expect(closed.every((s) => s.status === 'ပိတ်သိမ်း')).toBe(true);
    const intlClosed = filterNationwideSchools(schools, {
      ...base, curriculum: INTERNATIONAL_CURRICULUM, tab: 'closed',
    });
    expect(intlClosed.map((s) => s.serial)).toEqual([118, 229]);
    expect(intlClosed.every((s) => s.status === 'ပိတ်သိမ်းခွင့်ပြု')).toBe(true);
    expect(intlClosed.every((s) => s.curriculum === INTERNATIONAL_CURRICULUM)).toBe(true);
  });

  it('curricula never mix in search or approved view', () => {
    const intl = filterNationwideSchools(schools, {
      ...base, curriculum: INTERNATIONAL_CURRICULUM,
    });
    expect(intl).toHaveLength(269);
    expect(intl.every((s) => s.curriculum === INTERNATIONAL_CURRICULUM && !s.closed)).toBe(true);
    // Warriors is closure-permitted: absent from international approved search.
    const warriors = filterNationwideSchools(schools, {
      ...base, curriculum: INTERNATIONAL_CURRICULUM, query: 'Warriors',
    });
    expect(warriors.some((s) => s.serial === 118)).toBe(false);
    // A national-only name does not leak into the international view.
    expect(filterNationwideSchools(schools, {
      ...base, curriculum: INTERNATIONAL_CURRICULUM, query: 'Hting-Nu',
    })).toHaveLength(0);
    expect(filterNationwideSchools(schools, { ...base, query: 'ILBC' })
      .every((s) => s.curriculum === NATIONAL_CURRICULUM)).toBe(true);
  });

  it('search matches name (English, case-insensitive), address and township', () => {
    expect(
      filterNationwideSchools(schools, { ...base, query: 'hting-nu' }).map((s) => s.serial),
    ).toEqual([1]);
    const byTownship = filterNationwideSchools(schools, { ...base, query: 'တောင်ကြီး' });
    expect(byTownship.length).toBeGreaterThan(0);
    expect(
      byTownship.every(
        (s) =>
          s.name.includes('တောင်ကြီး') ||
          s.address.includes('တောင်ကြီး') ||
          s.township.includes('တောင်ကြီး') ||
          s.region.includes('တောင်ကြီး'),
      ),
    ).toBe(true);
  });

  it('search folds Myanmar digits to Latin digits', () => {
    const latin = filterNationwideSchools(schools, { ...base, query: 'G-12' });
    const myanmar = filterNationwideSchools(schools, { ...base, query: 'G-၁၂' });
    // Grades are not a search field; digit folding is proven on addresses:
    const addrLatin = filterNationwideSchools(schools, { ...base, query: '12' });
    const addrMyanmar = filterNationwideSchools(schools, { ...base, query: '၁၂' });
    expect(addrMyanmar.map((s) => s.serial)).toEqual(addrLatin.map((s) => s.serial));
    expect(latin.length).toBe(myanmar.length);
  });

  it('region -> township cascade only offers townships in that region', () => {
    const shanTownships = nationwideTownships(schools, NATIONAL_CURRICULUM, 'approved', 'ရှမ်း(တ)');
    expect(shanTownships).toContain('တောင်ကြီး');
    expect(shanTownships).not.toContain('မြစ်ကြီးနား');
    const filtered = filterNationwideSchools(schools, {
      ...base,
      region: 'ရှမ်း(တ)',
      township: 'တောင်ကြီး',
    });
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.every((s) => s.region === 'ရှမ်း(တ)' && s.township === 'တောင်ကြီး')).toBe(true);
  });

  it('level filter uses the level as printed', () => {
    const levels = nationwideLevels(schools, NATIONAL_CURRICULUM, 'approved');
    expect(levels).toContain('အထက်တန်း (မူဆင့်ပါ)');
    const filtered = filterNationwideSchools(schools, { ...base, level: 'မူလတန်း' });
    expect(filtered).toHaveLength(360);
    expect(filtered.every((s) => s.level === 'မူလတန်း')).toBe(true);
  });

  it('cascade uses printed values per curriculum', () => {
    const intlRegions = nationwideRegionCounts(schools, INTERNATIONAL_CURRICULUM, 'approved');
    expect(intlRegions.reduce((n, r) => n + r.count, 0)).toBe(269);
    expect(intlRegions.some((r) => r.region === 'ရှမ်း(တောင်)')).toBe(true);
    expect(intlRegions.some((r) => r.region === 'ရှမ်း(တ)')).toBe(false);
    const shanSouthIntl = nationwideTownships(
      schools, INTERNATIONAL_CURRICULUM, 'approved', 'ရှမ်း(တောင်)',
    );
    expect(shanSouthIntl.length).toBeGreaterThan(0);
    const filtered = filterNationwideSchools(schools, {
      ...base, curriculum: INTERNATIONAL_CURRICULUM, region: 'ရှမ်း(တောင်)',
    });
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.every((s) => s.region === 'ရှမ်း(တောင်)')).toBe(true);
    const intlLevels = nationwideLevels(schools, INTERNATIONAL_CURRICULUM, 'approved');
    expect(intlLevels).toContain('Secondary');
    expect(intlLevels).not.toContain('ထက်ဆင့်သင်');
  });

  it('region counts close to the tab total', () => {
    const approved = nationwideRegionCounts(schools, NATIONAL_CURRICULUM, 'approved');
    expect(approved.reduce((n, r) => n + r.count, 0)).toBe(1747);
    expect(approved.find((r) => r.region === 'ရှမ်း(တ)')?.count).toBe(108);
    const closed = nationwideRegionCounts(schools, NATIONAL_CURRICULUM, 'closed');
    expect(closed).toEqual([{ region: 'ကချင်', count: 2 }]);
  });

  it('clear-all (empty filters) returns the full approved list', () => {
    const filtered = filterNationwideSchools(schools, {
      curriculum: NATIONAL_CURRICULUM,
      tab: 'approved',
      query: 'zzz-no-match',
      region: 'ရှမ်း(တ)',
      township: 'တောင်ကြီး',
      level: 'မူလတန်း',
    });
    expect(filtered).toHaveLength(0);
    expect(filterNationwideSchools(schools, EMPTY_NATIONWIDE_FILTERS)).toHaveLength(1747);
  });

  it('pagination slices 30 per page and clamps out-of-range pages', () => {
    const all = filterNationwideSchools(schools, base);
    const p1 = paginateNationwide(all, 1);
    expect(p1.pageItems).toHaveLength(30);
    expect(p1.pageCount).toBe(Math.ceil(1747 / 30));
    const last = paginateNationwide(all, 9999);
    expect(last.page).toBe(p1.pageCount);
    expect(last.pageItems.length).toBeLessThanOrEqual(30);
    expect(paginateNationwide(all, 0).page).toBe(1);
    const closed = paginateNationwide(
      filterNationwideSchools(schools, { ...base, tab: 'closed' }),
      1,
    );
    expect(closed.pageItems).toHaveLength(2);
  });
});

describe('nationwide wiring (source scans, path-normalised)', () => {
  const read = (rel: string) =>
    readFileSync(normalizeNationwidePath(`${process.cwd()}/${rel}`), 'utf8');

  it('normalizes Windows backslash paths', () => {
    expect(normalizeNationwidePath('src\\pages\\NationwideSchools.tsx')).toBe(
      'src/pages/NationwideSchools.tsx',
    );
    expect(normalizeNationwidePath('D:\\repo\\src\\App.tsx')).toBe('D:/repo/src/App.tsx');
  });

  it('route is public: outside ProtectedRoute, nav entry after member schools', () => {
    const app = read('src/App.tsx');
    expect(app).toContain('path="nationwide-schools"');
    expect(app.indexOf('path="nationwide-schools"')).toBeLessThan(
      app.indexOf('<Route element={<ProtectedRoute />}>'),
    );
    const layout = read('src/components/Layout.tsx');
    expect(layout.indexOf("to: '/nationwide-schools'")).toBeGreaterThan(
      layout.indexOf("to: '/contacts'"),
    );
    expect(layout).toContain('နိုင်ငံတစ်ဝန်း ကျောင်းစာရင်း');
  });

  it('dataset is imported only by the lazy page, never DataProvider/main', () => {
    expect(read('src/pages/NationwideSchools.tsx')).toContain("from '../data/nationwideSchools'");
    expect(read('src/context/DataContext.tsx')).not.toContain('nationwideSchools');
    expect(read('src/main.tsx')).not.toContain('nationwideSchools');
    expect(read('src/App.tsx')).not.toContain('nationwideSchools');
  });
});

// Type-only usage guard so the fixture type stays exercised.
const _typeCheck: NationwideSchool | null = null;
void _typeCheck;

describe('v24.42 same-route header search (audit defect)', () => {
  const parse = (q: string) => parseNationwideUrl(new URLSearchParams(q));
  const read = (rel: string) =>
    readFileSync(normalizeNationwidePath(`${process.cwd()}/${rel}`), 'utf8').replace(/\r\n/g, '\n');

  it('every navigation direction parses to what was tapped', () => {
    // national tab open -> college tapped in the header search
    expect(parse('tab=colleges&search=GUSTO%20College')).toEqual({ kind: 'colleges', query: 'GUSTO College' });
    // a second, different college while the colleges tab is open
    expect(parse('tab=colleges&search=Chindwin%20College')).toEqual({ kind: 'colleges', query: 'Chindwin College' });
    // colleges tab open -> a school tapped (its own curriculum + tab)
    expect(parse(`search=${encodeURIComponent('ပညာ့တံခွန်')}&curriculum=${encodeURIComponent(INTERNATIONAL_CURRICULUM)}&tab=closed`))
      .toEqual({ kind: 'schools', curriculum: INTERNATIONAL_CURRICULUM, tab: 'closed', query: 'ပညာ့တံခွန်' });
    expect(parse(`search=X&curriculum=${encodeURIComponent(NATIONAL_CURRICULUM)}&tab=approved`))
      .toEqual({ kind: 'schools', curriculum: NATIONAL_CURRICULUM, tab: 'approved', query: 'X' });
    // manual colleges tap / the old /private-colleges redirect
    expect(parse('tab=colleges')).toEqual({ kind: 'colleges', query: '' });
    // clean URL (manual curriculum tap) keeps the tapped list
    expect(parse('')).toBeNull();
    // unknown values fall back safely, never to a hidden list
    expect(parse('tab=nonsense&curriculum=nonsense&search=Y'))
      .toEqual({ kind: 'schools', curriculum: NATIONAL_CURRICULUM, tab: 'approved', query: 'Y' });
  });

  it('page derives the tab from the URL and re-applies it per navigation', () => {
    const page = read('src/pages/NationwideSchools.tsx');
    // the defect itself: tab state initialised once at first mount
    expect(page).not.toContain('useState(collegesFromUrl)');
    expect(page).not.toContain('setShowColleges');
    expect(page).toContain("const showColleges = urlIntent?.kind === 'colleges';");
    expect(page).toContain('}, [location.key]);');
    expect(page).toContain('<PrivateCollegesSection key={location.key} initialQuery={collegesQuery} />');
    // manual taps still write the URL the tab is derived from
    expect(page).toContain("setSearchParams({ tab: 'colleges' }, { replace: true });");
    expect(page).toContain('setSearchParams({}, { replace: true });');
  });
});
