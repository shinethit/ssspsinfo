import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';

// v24.36: the user, on the schools page — "အပေါ်ပိုင်းက Filter တွေ
// အရမ်းနေရာယူနေတယ်". Filters are three compact rows there and the
// same pattern everywhere a label line or a wrapped chip block used
// to push the list down. These are source guards; the pixel proof is
// the gate harness (before/after renders at 360 and 1280).
// Windows: repo files are addressed by splitting on '/' and re-joining
// with join(), so Windows gets native backslash separators; no
// filesystem path is ever compared to a string literal.
function readRepoFile(rel: string): string {
  return readFileSync(join(process.cwd(), ...rel.split('/')), 'utf8');
}

describe('compact top filters (v24.36)', () => {
  it('schools: no label line, dropdowns side by side, one toolbar row', () => {
    const s = readRepoFile('src/pages/Contacts.tsx');
    expect(s).toContain('<label htmlFor="contacts-search" className="sr-only">');
    expect(s).toContain('grid grid-cols-2 sm:grid-cols-12 gap-2');
    expect(s).not.toContain('စာရင်းအတိုင်း (အားလုံး တစ်ဆက်တည်း)');
    expect(s).not.toContain('flex flex-wrap items-center justify-between gap-2 pt-2');
    // Grouped header is one slim row, not flex-col on a phone.
    expect(s).not.toContain('flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white');
    // Every control is still there.
    for (const t of ['category-dropdown-select', 'sort-select', 'စစ်ထုတ်ရန်', 'Excel', 'အားလုံးဖွင့်', 'ဖုန်းဖွင့်', 'ဖုန်းခေါက်', 'ကဏ္ဍအလိုက်', 'စာရင်းအတိုင်း']) {
      expect(s, t).toContain(t);
    }
  });

  it('the same bloat is gone from the other list pages', () => {
    const nw = readRepoFile('src/pages/NationwideSchools.tsx');
    expect(nw).not.toContain('block text-xs font-bold text-slate-700 mb-1');
    expect(nw).toContain('တိုင်း/ပြည်နယ် အားလုံး');
    const ann = readRepoFile('src/pages/Announcements.tsx');
    expect(ann).toContain('id="ann-category"');
    expect(ann).toContain('id="ann-zone"');
    expect(ann).not.toContain('ကဏ္ဍအလိုက် ခွဲခြားကြည့်ရှုရန်');
    expect(readRepoFile('src/pages/Associations.tsx')).toContain('id="assoc-township"');
    expect(readRepoFile('src/pages/Documents.tsx')).toContain('id="doc-category"');
    expect(readRepoFile('src/pages/Gallery.tsx')).toContain('id="gallery-album"');
    expect(readRepoFile('src/pages/EducationLaws.tsx')).toContain('id="laws-category"');
    expect(readRepoFile('src/pages/CalendarPage.tsx')).toContain('grid grid-cols-2 gap-2 lg:flex');
  });

  it('no horizontal scroll row was introduced anywhere', () => {
    for (const f of [
      'src/pages/Contacts.tsx', 'src/pages/NationwideSchools.tsx',
      'src/pages/Announcements.tsx', 'src/pages/Associations.tsx',
      'src/pages/Documents.tsx', 'src/pages/Gallery.tsx',
      'src/pages/EducationLaws.tsx', 'src/pages/CalendarPage.tsx',
    ]) {
      const s = readRepoFile(f);
      expect(s, f).not.toContain('overflow-x-auto');
      expect(s, f).not.toContain('overflow-x-scroll');
    }
  });
});
