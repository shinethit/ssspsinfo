import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  athleteSearchFields,
  matchesUniversalQuery,
  schoolMatchesQuery,
  schoolSearchFields,
} from './universalSearch';
import { filterNationwideSchools, type NationwideSchool } from './nationwide';
import { filterEducationLaws } from './educationLaws';
import { EDUCATION_LAWS } from '../data/educationLaws';
import type { Athlete, School } from '../types';

// v24.38 universal search. Windows: repo files are addressed by
// splitting on '/' and re-joining with join() (native separators), and
// no filesystem path is compared to a string literal.
function readRepoFile(rel: string): string {
  return readFileSync(join(process.cwd(), ...rel.split('/')), 'utf8');
}

const school = {
  id: 'doc-id-123', authUid: 'uid-secret', accountEmail: 'school@example.com',
  logoUrl: 'https://cdn.example/logo.png', feeTransactionId: 'tx-9', feeVoucherNo: 'V-77',
  name: 'ပညာရောင် ကိုယ်ပိုင်အထက်တန်းကျောင်း', level: '၁။ အထက်တန်း', zone: 'တောင်ကြီးဇုန်',
  township: 'တောင်ကြီး', city: 'တောင်ကြီး', address: 'အမှတ် ၁၂၊ ဗိုလ်ချုပ်လမ်း',
  studentRange: '401-600', studentCount: 512, feeAcademicYear: '၂၀၂၆-၂၀၂၇',
  schoolPhone: '09-123 456 789', founderName: 'ဦးစိုးဝင်း', founderPhone: '၀၉၄၄၄၅၅၅၆၆၆',
  adminName: 'ဒေါ်မေသူ', contactName: 'ဦးကျော်စွာ', contactRole: 'ကျောင်းအုပ်',
  contact2Name: 'ဒေါ်နီနီ', contactTelegram: '@panyaraung',
  otherContacts: [{ name: 'ဦးထွန်းထွန်း', role: 'စာရင်းကိုင်', phone: '09777788888', viber: '', telegram: '' }],
  schoolNote: 'ဘောလုံးကွင်း ရှိသည်', note: '',
} as unknown as School;

describe('the matcher (v24.38)', () => {
  it('every typed word, anywhere in the record', () => {
    expect(schoolMatchesQuery(school, 'တောင်ကြီး ဦးစိုး')).toBe(true);
    expect(schoolMatchesQuery(school, 'တောင်ကြီး မရှိသောလူ')).toBe(false);
    expect(schoolMatchesQuery(school, '')).toBe(true);
    expect(schoolMatchesQuery(school, '   ')).toBe(true);
  });

  it('phones: partial, separators, Myanmar digits both ways', () => {
    expect(schoolMatchesQuery(school, '09123456')).toBe(true); // stored 09-123 456 789
    expect(schoolMatchesQuery(school, '09 123 456')).toBe(true);
    expect(schoolMatchesQuery(school, '၀၉၁၂၃၄၅၆')).toBe(true); // Myanmar query, Latin stored
    expect(schoolMatchesQuery(school, '09444555')).toBe(true); // Latin query, Myanmar stored
    expect(schoolMatchesQuery(school, '456789')).toBe(true); // partial
    expect(schoolMatchesQuery(school, '099999999')).toBe(false);
  });

  it('numbers never join across fields into a false number', () => {
    // 512 (count) + 09 (phone start) must not make 51209123 findable.
    expect(matchesUniversalQuery([512, '09123456789'], '51209123')).toBe(false);
  });

  it('people, roles, other contacts, notes, counts, handles', () => {
    for (const q of ['ဒေါ်မေသူ', 'ကျောင်းအုပ်', 'ဒေါ်နီနီ', 'စာရင်းကိုင်', 'ဦးထွန်းထွန်း',
      'ဘောလုံးကွင်း', '512', '၅၁၂', '@panyaraung', 'PANYARAUNG', 'ဗိုလ်ချုပ်လမ်း', '2026']) {
      expect(schoolMatchesQuery(school, q), q).toBe(true);
    }
  });

  it('what no public page shows is not searchable', () => {
    const fields = JSON.stringify(schoolSearchFields(school));
    for (const secret of ['uid-secret', 'school@example.com', 'doc-id-123', 'tx-9', 'V-77', 'cdn.example']) {
      expect(fields, secret).not.toContain(secret);
      expect(schoolMatchesQuery(school, secret), secret).toBe(false);
    }
    const athlete = {
      id: 'a1', name: 'မောင်အောင်', fatherName: 'ဦးဖေ', dob: '2012-03-04', age: '14',
      grade: 'Grade 9', rollNo: 'R-31', school: 'ပညာရောင်', gender: 'ကျား', sports: ['ဘောလုံး'],
    } as Athlete;
    const aFields = JSON.stringify(athleteSearchFields(athlete));
    for (const secret of ['ဦးဖေ', '2012-03-04', 'R-31']) expect(aFields, secret).not.toContain(secret);
    expect(matchesUniversalQuery(athleteSearchFields(athlete), 'ဘောလုံး ပညာရောင်')).toBe(true);
  });
});

describe('nationwide and laws keep their guards (v24.38)', () => {
  const row = (over: Partial<NationwideSchool>): NationwideSchool => ({
    curriculum: 'အစိုးရသင်ရိုး', serial: 42, serialPrinted: '၄၂', region: 'ရှမ်း(တ)',
    township: 'တောင်ကြီး', name: 'နမူနာကျောင်း', level: 'အထက်တန်း (မူဆင့်ပါ)',
    grades: 'KG မှ G-12', address: 'ရပ်ကွက် ၃', note: 'မှတ်ချက်', status: 'ခွင့်ပြု',
    closed: false, source: 'MSSK', sourcePhotoNo: 1, sourcePageRow: 2, ...over,
  });
  const filters = { curriculum: 'အစိုးရသင်ရိုး', tab: 'approved' as const, region: '', township: '', level: '' };

  it('level, grades, serial and note find a row now', () => {
    for (const q of ['မူဆင့်ပါ', 'G-12', '၄၂', '42', 'မှတ်ချက်', 'တောင်ကြီး အထက်တန်း']) {
      expect(filterNationwideSchools([row({})], { ...filters, query: q }), q).toHaveLength(1);
    }
  });

  it('no query leaks a closed or other-curriculum school in', () => {
    const closed = row({ status: 'ပိတ်သိမ်း', closed: true });
    const intl = row({ curriculum: 'နိုင်ငံတကာသင်ရိုး' });
    expect(filterNationwideSchools([closed, intl], { ...filters, query: 'နမူနာကျောင်း' })).toHaveLength(0);
    expect(filterNationwideSchools([closed], { ...filters, tab: 'closed', query: 'နမူနာ' })).toHaveLength(1);
  });

  it('a law is found by Myanmar-digit year and source words', () => {
    const law = EDUCATION_LAWS[0];
    const myYear = String(law.year).replace(/[0-9]/g, (d) => '၀၁၂၃၄၅၆၇၈၉'[Number(d)]);
    expect(filterEducationLaws(EDUCATION_LAWS, myYear, 'all').length).toBeGreaterThan(0);
    expect(filterEducationLaws(EDUCATION_LAWS, law.sourceLabelMy.split(' ')[0], 'all').length).toBeGreaterThan(0);
  });
});

describe('every search box uses the one matcher (v24.38)', () => {
  it('public pages, header and admin lists', () => {
    for (const f of [
      'src/pages/Contacts.tsx', 'src/pages/Home.tsx', 'src/pages/Dashboard.tsx',
      'src/pages/Announcements.tsx', 'src/pages/Associations.tsx', 'src/pages/Documents.tsx',
      'src/pages/Events.tsx', 'src/pages/Gallery.tsx', 'src/pages/Sports.tsx',
      'src/pages/Chat.tsx', 'src/components/GlobalSearch.tsx',
      'src/components/admin/AdminSchoolManager.tsx',
      'src/components/admin/AdminFinanceManager.tsx',
      'src/components/admin/AdminAnnouncementsTab.tsx',
      'src/components/admin/AdminAccountsTab.tsx',
      'src/components/admin/AdminAuditLogsTab.tsx',
    ]) {
      expect(readRepoFile(f), f).toContain('universalSearch');
    }
    // The finance list was name-only; that exact filter must not return.
    expect(readRepoFile('src/components/admin/AdminFinanceManager.tsx'))
      .not.toContain('s.name.toLowerCase().includes(deferredSearch');
  });

  it('the header search reads the rest once, never chat, never the main chunk', () => {
    const g = readRepoFile('src/components/GlobalSearch.tsx');
    expect(g).toContain("import('../data/nationwideSchools')");
    expect(g).toContain("import('../data/educationLaws')");
    for (const c of ['events', 'documents', 'gallery', 'sports_events', 'athletes']) {
      expect(g, c).toContain(`read<`);
      expect(g, c).toContain(`'${c}'`);
    }
    expect(g).not.toContain("collection(db, 'messages')");
    expect(g).not.toContain('transactions');
    expect(g).not.toContain('event_registrations');
    // A tapped nationwide row carries its own curriculum and tab.
    expect(g).toContain("tab=${s.closed ? 'closed' : 'approved'}");
  });
});
