import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { COMMON_RULES, SPORTS_RULES } from '../data/sportsRules';
import { applyOverrides, sanitizeOverrides, searchRules, sportById } from './sportsRules';

// v24.39 sports rules. Windows: repo files are addressed by splitting
// on '/' and re-joining with join() (native separators); no filesystem
// path is ever compared to a string literal, so backslash paths on the
// user's Windows machine behave exactly as here.
function readRepoFile(rel: string): string {
  return readFileSync(join(process.cwd(), ...rel.split('/')), 'utf8').replace(/\r\n/g, '\n');
}
const text = (sections: { title: string; body: string }[]) =>
  sections.map((x) => `${x.title}\n${x.body}`).join('\n');
const local = (id: string) => text(sportById(id)!.local);
const intl = (id: string) => text(sportById(id)!.intl);

describe('the six sports and the common section (v24.39)', () => {
  it('has exactly the six docx sports, each with both tabs in full', () => {
    expect(SPORTS_RULES.map((s) => s.id)).toEqual([
      'basketball-3x3', 'table-tennis', 'taekwondo', 'badminton', 'chess', 'futsal',
    ]);
    for (const sp of SPORTS_RULES) {
      expect(sp.local.length).toBeGreaterThanOrEqual(5);
      expect(sp.intl.length).toBeGreaterThanOrEqual(5); // never a stub
      expect(sp.sourceUrl).toMatch(/^https:\/\//);
      // every sport opens with the approved international reference line
      expect(sp.local[0].body).toContain('နိုင်ငံတကာ အဖွဲ့ချုပ် စည်းမျဉ်းအတိုင်း၊ ဒေသခံ ပြင်ဆင်ချက်မှအပ');
      const ids = [...sp.local, ...sp.intl].map((x) => x.id);
      for (const sec of [...sp.local, ...sp.intl]) {
        expect(sec.title.trim()).not.toBe('');
        expect(sec.body.trim().length).toBeGreaterThan(80);
      }
      expect(new Set(sp.local.map((x) => x.id)).size).toBe(sp.local.length);
      expect(new Set(sp.intl.map((x) => x.id)).size).toBe(sp.intl.length);
      expect(ids.length).toBe(sp.local.length + sp.intl.length);
    }
  });

  it('common: Jan 1 cut-off, one trophy method, protest/medical/consent', () => {
    const c = text(COMMON_RULES);
    expect(c).toContain('ဇန်နဝါရီ ၁');
    expect(c).toContain('ရွှေတံဆိပ် အများဆုံး');
    expect(c).toContain('ကန့်ကွက်');
    expect(c).toContain('ဆေးအဖွဲ့');
    expect(c).toContain('မိဘ/အုပ်ထိန်းသူ သဘောတူညီချက်');
    expect(c).toContain('ကန့်ကွက်ခ မကောက်ပါ');
  });

  it('unknowns are honest placeholders, never invented dates', () => {
    for (const id of ['basketball-3x3', 'badminton', 'chess', 'futsal']) {
      expect(local(id)).toContain('(အတည်ပြုရန်)');
    }
    expect(local('table-tennis')).toContain('၉.၁၁.၂၀၂၆'); // docx date kept
    expect(local('table-tennis')).toContain('ကျောက်တိုင်ကွင်း');
    expect(local('taekwondo')).toContain('10.11.2026');
    expect(local('taekwondo')).toContain('WT Poomsae လား၊ ITF tul လား');
  });
});

describe('approved per-sport fixes (v24.39)', () => {
  it('basketball: 5 kept with the 4 note, 10 min, 21, 12s, forfeit 10', () => {
    const t = local('basketball-3x3');
    for (const k of ['ကစားသမား ၅ ဦး', 'အများဆုံး ၄ ဦး', 'Grade 6', 'Grade 12', '၁၀ မိနစ် တစ်ပိုင်းတည်း',
      '၂၁ မှတ်', 'arc အတွင်းမှ သွင်းလျှင် ၁ မှတ်', '၁၂ စက္ကန့်', 'check-ball', 'အသင်း foul ၇',
      'round robin', '၁၀ မိနစ် ကျော်', 'နှစ်ကွင်းလုံး အတိုင်းအတာ တူ', 'ကြီးကြပ်သူ', 'တတိယနေရာလုပွဲ']) {
      expect(t, k).toContain(k);
    }
  });

  it('table tennis: card error fixed, team split, 11/best of 5, walkover', () => {
    const t = local('table-tennis');
    for (const k of ['U12', 'U15', 'U19', '၁၅ မိနစ် နောက်ကျ', 'တတိယအကြိမ် Yellow + Red Card — ပြိုင်ဘက်အား ၂ မှတ်',
      'အသင်းလိုက်ကို ကျား/မ ခွဲမည်', '၁၁ မှတ်', 'best of 5', '၁၆ စင်တီမီတာ', 'Swaythling', 'ခေါင်းစဉ်ခွဲ ၁ နှင့် ၂ ပျောက်နေသည်']) {
      expect(t, k).toContain(k);
    }
    expect(t).toContain('"less Power" ဟူသော စကားလုံးကို ဖယ်ထားသည်');
  });

  it('taekwondo: forms first, no sparring this year, three bands, 10.0', () => {
    const t = local('taekwondo');
    for (const k of ['ထိတွေ့ယှဉ်ပြိုင် (sparring) ကို ဒီနှစ် မထည့်ပါ', '၁၂ နှစ်အောက်', '၁၂–၁၄', '၁၅–၁၇',
      '၁၀.၀', 'ကွက်စာရင်း (အတည်ပြုရန်)', 'အကဲဖြတ်ဒိုင် ၅ ဦး', 'ခေါင်းကာ + ရင်ဘတ်ကာ + သွားကာ']) {
      expect(t, k).toContain(k);
    }
  });

  it('badminton: U11-U19, 3x21 for 2026, supporters one number', () => {
    const t = local('badminton');
    for (const k of ['U11 / U13 / U15 / U17 / U19', '3×21 ဒီအတိုင်း', '၂၀၂၇ ဇန်နဝါရီ ၄',
      'Single ဝင်ခွင့် ၃ နေရာ', 'Double ၁ တွဲ', 'မိမိကျောင်းပွဲကို မိမိဆရာ ဒိုင် မလုပ်ရပါ',
      '၁၀ ဦး တစ်ခုတည်းအဖြစ် ပြင်ထားသည်', '၁၀ မိနစ်အတွင်း ကွင်း မရောက်လျှင် walkover']) {
      expect(t, k).toContain(k);
    }
  });

  it('chess: Rapid 30+10, illegal move, phone, rounds, gap closed', () => {
    const t = local('chess');
    for (const k of ['30+10', 'အချိန် ၁ မိနစ် ထပ်ပေး', 'ဒုတိယအကြိမ် အရှုံး', 'ဖုန်းအသံမြည်/ထုတ်သုံးလျှင် ထိုပွဲ အရှုံး',
      '၅ လှည့်', '၆ လှည့်', '၇ လှည့်', 'U10 / U12 / U14 / U16 / U20', 'Buchholz Cut-1', 'နောက်ကျချိန် — ၁၀ မိနစ်']) {
      expect(t, k).toContain(k);
    }
    expect(t).not.toContain('CASTELING');
  });

  it('futsal: FIFA line, key 8, even groups, no fines, QF3 fixed', () => {
    const t = local('futsal');
    for (const k of ['FIFA Futsal Laws of the Game 2025-26 အတိုင်း', 'အဓိက အချက် ၈ ချက်',
      '၁၅ မိနစ် × ၂', '၂၀ မိနစ် × ၂', 'running clock', 'training bibs', '၅၀ ဦး',
      '၄ သင်း × ၄ အုပ်စု', '၆ ကြိမ်မြောက်မှစ၍', '10m', 'ဒဏ်ကြေး ဖယ်ထားသည်',
      'တတိယလုပွဲ', 'shinguards မဖြစ်မနေ', 'QF3 ကူးမှား']) {
      expect(t, k).toContain(k);
    }
    expect(t).not.toContain('၅၀၀၀');
    expect(t).not.toContain('၅,၀၀၀');
  });

  it('international tabs carry the federation facts, in our own words', () => {
    expect(intl('basketball-3x3')).toContain('၁၅ မီတာ');
    expect(intl('table-tennis')).toContain('၂.၇၄ မီတာ');
    expect(intl('taekwondo')).toContain('gam-jeom');
    expect(intl('badminton')).toContain('၁.၁၅ မီတာ');
    expect(intl('chess')).toContain('Stalemate');
    expect(intl('futsal')).toContain('Offside မရှိပါ');
    // source links copied exactly from the comparison record
    expect(sportById('chess')!.sourceUrl).toBe('https://handbook.fide.com/chapter/E012023');
    expect(sportById('futsal')!.sourceUrl).toBe('https://www.tff.org/Resources/TFF/Documents/MHK/2025-2026/futsal-laws-of-the-game.pdf');
  });
});

describe('overrides never blank a section (v24.39)', () => {
  it('a good override replaces only its own section', () => {
    const sp = sportById('chess')!;
    const out = applyOverrides(sp.local, 'local', { 'local:general': { title: 'အသစ်', body: '- ပြင်ထားသည်' } });
    expect(out[0].title).toBe('အသစ်');
    expect(out[1]).toEqual(sp.local[1]);
    // the same id on the other tab is untouched
    expect(applyOverrides(sp.intl, 'intl', { 'local:general': { title: 'x', body: 'y' } })).toEqual(sp.intl);
  });

  it('malformed, empty and oversized docs are ignored', () => {
    expect(sanitizeOverrides(null)).toEqual({});
    expect(sanitizeOverrides('nope')).toEqual({});
    expect(sanitizeOverrides({ sections: { a: { title: '', body: 'x' }, b: { title: 't' }, c: 3 } })).toEqual({});
    expect(sanitizeOverrides({ sections: { a: { title: 't', body: 'x'.repeat(20001) } } })).toEqual({});
    expect(sanitizeOverrides({ sections: { 'local:general': { title: 't', body: 'b' } } }))
      .toEqual({ 'local:general': { title: 't', body: 'b' } });
  });

  it('search finds sections across common and both tabs', () => {
    expect(searchRules('shot clock').some((h) => h.sportId === 'basketball-3x3')).toBe(true);
    expect(searchRules('တံခွန်စိုက်').some((h) => h.tab === 'common')).toBe(true);
    expect(searchRules('  ')).toEqual([]);
  });
});

describe('wiring (v24.39)', () => {
  it('routes, sports-page link, admin-only edit, no horizontal scroll', () => {
    const app = readRepoFile('src/App.tsx');
    expect(app).toContain('path="sports/rules"');
    expect(app).toContain('path="sports/rules/:id"');
    expect(readRepoFile('src/pages/Sports.tsx')).toContain('to="/sports/rules"');
    const page = readRepoFile('src/pages/SportsRules.tsx');
    expect(page).not.toContain('overflow-x-auto');
    expect(page).not.toContain('overflow-x-scroll');
    expect(page).toContain('flex flex-wrap');
    expect(page).toContain('target="_blank" rel="noopener noreferrer"');
    expect(page).toContain("session.role === 'admin'");
    expect(page).toContain('isAdmin && !editing');
  });

  it('firestore: public read, admin-only write; chunk not heavy-excluded', () => {
    expect(readRepoFile('firestore.rules')).toContain(
      'match /sports_rules/{id}   { allow read: if true; allow write: if isAdmin(); }');
    const vite = readRepoFile('vite.config.ts');
    expect(vite).not.toContain('SportsRules-'); // precached, offline
  });

  it('public changelog carries no admin internals', () => {
    const v = readRepoFile('src/data/versions.ts');
    const entry = v.slice(v.indexOf("version: 'v24.39'"), v.indexOf("version: 'v24.38'"));
    expect(entry).toContain('အားကစား စည်းမျဉ်းများ');
    expect(entry.toLowerCase()).not.toMatch(/\badmin\b/); // badminton is not an admin
    expect(entry).not.toContain('အက်ဒမင်');
    expect(entry).not.toContain('Firestore');
  });
});
