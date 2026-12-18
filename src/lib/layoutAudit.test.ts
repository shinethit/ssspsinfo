import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';

// Big-screen layout build: source audit that locks the phone-identical
// contract — every layout change is gated at md (768) / lg (1024) /
// xl (1280), the right rail cannot appear below xl, and no new root
// overflow is introduced (sticky rails, v24.11 lesson).
//
// Windows rule: filesystem paths are NEVER compared raw. Every path is
// normalised (backslashes -> slashes) before any comparison, and the
// backslash case is unit-tested directly below.

export function normalizePathSeparators(p: string): string {
  return p.replace(/\\/g, '/');
}

export function isSourceFile(p: string, suffix: string): boolean {
  return normalizePathSeparators(p).endsWith(normalizePathSeparators(suffix));
}

function readSource(rel: string): string {
  const abs = join(process.cwd(), rel);
  // The comparison goes through the normalising predicate, never a raw
  // string compare — on Windows `abs` contains backslashes.
  if (!isSourceFile(abs, rel)) throw new Error(`unexpected path: ${abs}`);
  // CRLF -> LF so line-based checks behave identically on Windows.
  return readFileSync(abs, 'utf8').replace(/\r\n/g, '\n');
}

describe('normalizePathSeparators / isSourceFile (Windows paths)', () => {
  it('matches a Windows backslash path against a slash suffix', () => {
    expect(isSourceFile('D:\\repo\\src\\components\\Layout.tsx', 'src/components/Layout.tsx')).toBe(true);
    expect(isSourceFile('D:\\repo\\src\\pages\\Home.tsx', 'src/components/Layout.tsx')).toBe(false);
  });

  it('matches a POSIX path unchanged', () => {
    expect(isSourceFile('/home/user/repo/src/pages/Chat.tsx', 'src/pages/Chat.tsx')).toBe(true);
  });
});

describe('big-screen layout gates (phone <768 unchanged)', () => {
  const layout = readSource('src/components/Layout.tsx');
  const rail = readSource('src/components/RightRail.tsx');

  it('Layout main caps are md/lg/xl-gated only', () => {
    expect(layout).toContain('md:max-w-[880px]');
    // v24.38 (user, Windows: a narrow column in big empty space): from
    // lg the column fills the width past the sidebar, capped only at
    // 1760 for ultrawide. The old 800/1144 caps must not return.
    expect(layout).toContain('lg:max-w-none');
    expect(layout).toContain('xl:max-w-[1760px]');
    expect(layout).not.toContain('lg:max-w-[800px]');
    expect(layout).not.toContain('xl:max-w-[1144px]');
    // The phone column classes are still the base.
    expect(layout).toContain('max-w-5xl mx-auto px-4 sm:px-6');
  });

  it('hamburger hides only at lg+ (docked rail), never on phone/tablet', () => {
    expect(layout).toContain('lg:hidden');
    expect(layout).toContain('aria-label="Toggle Sidebar Navigation"');
  });

  it('right rail is hidden below xl, sticky, own scroll, print-hidden', () => {
    expect(rail).toContain('hidden xl:block');
    expect(rail).toContain('sticky top-[88px]');
    expect(rail).toContain('overflow-y-auto');
    expect(rail).toContain('print:hidden');
  });

  it('no overflow-hidden is added above the sticky rail', () => {
    expect(rail).not.toContain('overflow-hidden');
    expect(rail).not.toContain('overflow-x-hidden');
    // Layout keeps the v24.11 overflow-x-clip wrappers.
    expect(layout).toContain('overflow-x-clip');
  });

  it('phased pages use the xl FLUID centre+rail grid (v24.38, no 680 cap)', () => {
    for (const page of ['src/pages/Home.tsx', 'src/pages/Announcements.tsx', 'src/pages/Chat.tsx']) {
      const src = readSource(page);
      expect(src, page).toContain('xl:grid-cols-[minmax(0,1fr)_320px]');
      expect(src, page).toContain('2xl:grid-cols-[minmax(0,1fr)_360px]');
      expect(src, page).not.toContain('minmax(0,680px)');
      expect(src, page).toContain('xl:max-w-none');
    }
    const contacts = readSource('src/pages/Contacts.tsx');
    expect(contacts).toContain('xl:grid-cols-[minmax(0,1fr)_320px]');
    expect(contacts).toContain('xl:max-w-none');
  });

  it('phased roots carry no space-y (it would margin under the centre, above the hidden rail)', () => {
    // Regression lock: root space-y-* puts margin-bottom on the centre
    // wrapper (not-last-child), adding 16-24px above the footer on
    // phones. The centre wrapper carries the space-y instead.
    for (const page of [
      'src/pages/Home.tsx',
      'src/pages/Announcements.tsx',
      'src/pages/Contacts.tsx',
      'src/pages/Chat.tsx',
    ]) {
      const src = readSource(page);
      expect(src, page).not.toMatch(/xl:grid[^"]*space-y/);
      expect(src, page).toContain('min-w-0');
    }
  });

  it('chat room tabs yield to the rail only at xl; pane height is xl-gated', () => {
    const chat = readSource('src/pages/Chat.tsx');
    expect(chat).toContain('xl:hidden');
    expect(chat).toContain('h-[65vh] min-h-[420px] max-h-[700px]');
    expect(chat).toContain('xl:h-[calc(100vh-220px)]');
  });

  it('admin centre widens only at xl and gains no right rail', () => {
    const admin = readSource('src/pages/Admin.tsx');
    expect(admin).toContain('max-w-6xl mx-auto');
    expect(admin).toContain('xl:max-w-[1600px]'); // v24.38 fills a Windows screen
    expect(admin).not.toContain('RightRail');
  });

  it('wide views drop their cap only at xl; gallery gains a column at md and xl', () => {
    for (const page of [
      'src/pages/Dashboard.tsx',
      'src/pages/Gallery.tsx',
      'src/pages/Sports.tsx',
      'src/pages/Associations.tsx',
      'src/pages/CalendarPage.tsx',
      'src/pages/Documents.tsx',
      'src/pages/MedalTally.tsx',
      'src/pages/Events.tsx',
    ]) {
      expect(readSource(page), page).toContain('xl:max-w-none');
    }
    const gallery = readSource('src/pages/Gallery.tsx');
    expect(gallery).toContain('md:grid-cols-4');
    expect(gallery).toContain('xl:grid-cols-5');
  });

  it('contacts rail zone buttons use the canonical handler (URL ?zone= sync, no silent reset)', () => {
    // Regression lock (auditor D2): the rail button once called
    // setSelectedZone directly, bypassing handleSelectZone, so no
    // ?zone= was written and the URL->state effect reset the zone to
    // 'all' on the next param change (e.g. centre category select).
    const contacts = readSource('src/pages/Contacts.tsx');
    const railStart = contacts.indexOf('<RightRail');
    expect(railStart).toBeGreaterThan(-1);
    const rail = contacts.slice(railStart);
    expect(rail).toContain('onClick={() => handleSelectZone(opt.value)}');
    expect(rail).toContain('aria-pressed={isSelected}');
    expect(rail).not.toContain('setSelectedZone');
    // The canonical handler writes ?zone= (and deletes it for 'all').
    const zoneHandler = contacts.slice(
      contacts.indexOf('const handleSelectZone'),
      contacts.indexOf('const handleSelectZone') + 400,
    );
    expect(zoneHandler).toContain("next.set('zone', zone)");
    expect(zoneHandler).toContain("next.delete('zone')");
    // The category handler builds from prev params, so an existing
    // ?zone= survives a centre category select (no zone reset).
    const categoryHandler = contacts.slice(
      contacts.indexOf('const handleSelectCategory'),
      contacts.indexOf('const handleSelectZone'),
    );
    expect(categoryHandler).toContain('new URLSearchParams(prev)');
    expect(categoryHandler).not.toContain("delete('zone')");
  });
});

describe('v24.38 big screen fills, header carries no big management button', () => {
  const layout = readSource('src/components/Layout.tsx');

  it('grid pages gain columns instead of stretching cards', () => {
    expect(readSource('src/pages/EducationLaws.tsx')).toContain('xl:grid-cols-3 2xl:grid-cols-4');
    expect(readSource('src/pages/EducationLaws.tsx')).toContain('xl:max-w-none');
    expect(readSource('src/pages/Gallery.tsx')).toContain('2xl:grid-cols-6');
    expect(readSource('src/pages/Associations.tsx')).toContain('2xl:grid-cols-5');
    expect(readSource('src/pages/Sports.tsx')).toContain('2xl:grid-cols-5');
    expect(readSource('src/pages/Dashboard.tsx')).toContain('2xl:grid-cols-6');
    expect(readSource('src/pages/Home.tsx')).toContain('2xl:grid-cols-3');
    // Every widening is lg/xl/2xl-gated: no base (phone) class changed.
    expect(layout).toContain('max-w-5xl mx-auto px-4 sm:px-6');
  });

  it('the header has search and sync only; the menu entry stays', () => {
    const header = layout.slice(layout.indexOf('<header'), layout.indexOf('</header>'));
    expect(header).not.toContain('to="/admin"');
    expect(header).toContain('<GlobalSearch />');
    expect(header).toContain('<OfflineSyncStatusBadge compact />');
    // Access unchanged: the sidebar utility entry is still there, with
    // the same route and no new auth condition around it.
    expect(layout).toContain("{ to: '/admin', label: 'အက်ဒမင် ဧရိယာ'");
    expect(layout).toContain('utilityLinks.map');
  });
});
