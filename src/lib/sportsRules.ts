// v24.39: sports-rules overrides, pure half.
//
// The bundled defaults (src/data/sportsRules.ts) always render first and
// offline. An admin edit lives in Firestore `sports_rules/{sportId}` as
// { sections: { 'local:<sectionId>': {title, body}, 'intl:...': ... } }
// ('common' for the shared page) and is merged over the defaults here.
// Anything malformed, empty or oversized in a stored doc is IGNORED, so
// a bad doc can never blank a section — the default simply stays.
import type { RuleSection, SportRules } from '../data/sportsRules';
import { COMMON_RULES, SPORTS_RULES } from '../data/sportsRules';

export type RuleTab = 'local' | 'intl';
export type SectionOverrides = Record<string, { title: string; body: string }>;

const MAX_TITLE = 300;
const MAX_BODY = 20000;

export function sanitizeOverrides(raw: unknown): SectionOverrides {
  const out: SectionOverrides = {};
  if (!raw || typeof raw !== 'object') return out;
  const sections = (raw as { sections?: unknown }).sections;
  if (!sections || typeof sections !== 'object') return out;
  for (const [key, value] of Object.entries(sections as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue;
    const { title, body } = value as { title?: unknown; body?: unknown };
    if (typeof title !== 'string' || typeof body !== 'string') continue;
    if (!title.trim() || !body.trim()) continue;
    if (title.length > MAX_TITLE || body.length > MAX_BODY) continue;
    out[key] = { title, body };
  }
  return out;
}

export function applyOverrides(
  sections: RuleSection[],
  prefix: string,
  overrides: SectionOverrides,
): RuleSection[] {
  return sections.map((section) => {
    const o = overrides[`${prefix}:${section.id}`];
    return o ? { ...section, title: o.title, body: o.body } : section;
  });
}

export function sportById(id: string | undefined): SportRules | undefined {
  return SPORTS_RULES.find((sp) => sp.id === id);
}

export interface RuleHit {
  sportId: string;
  sportName: string;
  tab: RuleTab | 'common';
  sectionId: string;
  title: string;
  snippet: string;
}

/** Search every bundled section (common + both tabs of every sport). */
export function searchRules(query: string): RuleHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const hits: RuleHit[] = [];
  const scan = (sportId: string, sportName: string, tab: RuleHit['tab'], sections: RuleSection[]) => {
    for (const section of sections) {
      const hay = `${section.title}\n${section.body}`.toLowerCase();
      const at = hay.indexOf(q);
      if (at < 0) continue;
      const line = section.body.split('\n').find((l) => l.toLowerCase().includes(q)) || section.title;
      hits.push({ sportId, sportName, tab, sectionId: section.id, title: section.title, snippet: line.replace(/^- /, '') });
    }
  };
  scan('common', 'ဘုံစည်းမျဉ်းများ', 'common', COMMON_RULES);
  for (const sp of SPORTS_RULES) {
    scan(sp.id, sp.name, 'local', sp.local);
    scan(sp.id, sp.name, 'intl', sp.intl);
  }
  return hits;
}
