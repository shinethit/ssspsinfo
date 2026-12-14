import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { openForceUpdate } from './forceUpdate';

// Windows: paths built with join() use backslashes there, so every path
// comparison in this file goes through normalizeSeparators first.
export function normalizeSeparators(p: string): string {
  return p.replace(/\\/g, '/');
}

function readRepoFile(rel: string): string {
  // Split on '/' and re-join so Windows gets native backslash separators
  // (join(process.cwd(), 'src/index.css') would mix separators there).
  return readFileSync(join(process.cwd(), ...rel.split('/')), 'utf8');
}

describe('normalizeSeparators (Windows backslash paths)', () => {
  it('converts a Windows backslash path to forward slashes', () => {
    expect(normalizeSeparators('src\\components\\admin\\AdminNavigation.tsx')).toBe(
      'src/components/admin/AdminNavigation.tsx'
    );
    expect(normalizeSeparators('D:\\repo\\src\\index.css').endsWith('src/index.css')).toBe(true);
  });
});

describe('openForceUpdate (K3)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('dispatches sssps_open_version_modal even with no SW registration', async () => {
    const dispatchEvent = vi.fn();
    vi.stubGlobal('window', { dispatchEvent });
    vi.stubGlobal('CustomEvent', class {
      type: string;
      constructor(type: string) { this.type = type; }
    });
    await openForceUpdate();
    expect(dispatchEvent).toHaveBeenCalledTimes(1);
    expect(dispatchEvent.mock.calls[0][0].type).toBe('sssps_open_version_modal');
  });

  it('runs the SW update check before opening the modal', async () => {
    const order: string[] = [];
    const dispatchEvent = vi.fn(() => { order.push('modal'); });
    vi.stubGlobal('window', {
      dispatchEvent,
      __swReg: { update: async () => { order.push('update'); } },
    });
    vi.stubGlobal('CustomEvent', class {
      type: string;
      constructor(type: string) { this.type = type; }
    });
    await openForceUpdate();
    expect(order).toEqual(['update', 'modal']);
  });

  it('still opens the modal when the SW update check throws', async () => {
    const dispatchEvent = vi.fn();
    vi.stubGlobal('window', {
      dispatchEvent,
      __swReg: { update: async () => { throw new Error('no network'); } },
    });
    vi.stubGlobal('CustomEvent', class {
      type: string;
      constructor(type: string) { this.type = type; }
    });
    await openForceUpdate();
    expect(dispatchEvent).toHaveBeenCalledTimes(1);
  });
});

describe('residuals wiring (K2/R2/K3 + chat index)', () => {
  it('R2: index.css has no overflow-x on html/body/#root (sticky trap)', () => {
    // Strip comments first: the R2 warning comment itself names the
    // banned declaration, and must not trip this assertion.
    const css = readRepoFile('src/index.css').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const selector of ['html', 'body', '#root']) {
      const block = new RegExp(`(?:^|\\n)${selector.replace('#', '\\#')} \\{([^}]*)\\}`).exec(css);
      expect(block, `${selector} block`).not.toBeNull();
      expect(block![1]).not.toMatch(/overflow-x\s*:/);
    }
  });

  it('R2: index.html roots use overflow-x-clip, never overflow-x-hidden', () => {
    // The v24.23 first attempt fixed index.css only and missed these
    // Tailwind classes; computed overflow stayed hidden and the sticky
    // phone Admin bar stayed trapped. Guard the actual root tags.
    const html = readRepoFile('index.html');
    const tags: Record<string, RegExp> = {
      html: /<html\b[^>]*>/,
      body: /<body\b[^>]*>/,
      '#root': /<div\b[^>]*\bid="root"[^>]*>/,
    };
    for (const [name, re] of Object.entries(tags)) {
      const tag = re.exec(html);
      expect(tag, `${name} tag in index.html`).not.toBeNull();
      expect(tag![0], `${name} must not trap sticky`).not.toContain('overflow-x-hidden');
      expect(tag![0], `${name} keeps horizontal-overflow guard`).toContain('overflow-x-clip');
      expect(tag![0], `${name} no inline overflow style`).not.toMatch(/style="[^"]*overflow/);
    }
  });

  it('K3: Force Update is reachable from AdminNavigation and the site sidebar', () => {
    const admin = readRepoFile('src/components/admin/AdminNavigation.tsx');
    expect(admin).toContain('openForceUpdate');
    expect(admin).toContain('Update စစ်ဆေးရန်');
    const layout = readRepoFile('src/components/Layout.tsx');
    expect(layout).toContain('openForceUpdate');
    expect(layout).toContain('Update စစ်ဆေးရန်');
  });

  it('K2: phone search button is icon-only (no phone label span)', () => {
    const search = readRepoFile('src/components/GlobalSearch.tsx');
    expect(search).not.toContain('sm:hidden text-xs font-bold');
  });

  it('chat composite index is declared (room ASC, createdAt DESC)', () => {
    const raw = readRepoFile('firestore.indexes.json');
    const parsed = JSON.parse(raw);
    expect(parsed.indexes).toHaveLength(1);
    expect(parsed.indexes[0].collectionGroup).toBe('messages');
    expect(parsed.indexes[0].fields).toEqual([
      { fieldPath: 'room', order: 'ASCENDING' },
      { fieldPath: 'createdAt', order: 'DESCENDING' },
    ]);
    const firebase = JSON.parse(readRepoFile('firebase.json'));
    expect(normalizeSeparators(firebase.firestore.indexes)).toBe('firestore.indexes.json');
  });
});
