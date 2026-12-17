import { describe, expect, it } from 'vitest';
import { EDUCATION_LAWS, EDUCATION_LAW_CATEGORIES } from '../data/educationLaws';
import { educationLawCategoryCounts, filterEducationLaws } from './educationLaws';

describe('education laws dataset integrity', () => {
  it('has at least one law and no duplicate ids or titles', () => {
    expect(EDUCATION_LAWS.length).toBeGreaterThan(0);
    const ids = EDUCATION_LAWS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    const titles = EDUCATION_LAWS.map((l) => l.titleMy);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('every law has title, year, category, summary and a well-formed official URL', () => {
    for (const law of EDUCATION_LAWS) {
      expect(law.titleMy.trim().length).toBeGreaterThan(0);
      expect(law.year).toBeGreaterThan(1900);
      expect(law.year).toBeLessThan(2100);
      expect(EDUCATION_LAW_CATEGORIES).toContain(law.category);
      expect(law.summaryMy.trim().length).toBeGreaterThan(20);
      expect(law.enactedMy.trim().length).toBeGreaterThan(0);
      if (law.sourceUrl.startsWith('/')) {
        // Bundled official document (2026 Rules PDF).
        expect(law.sourceUrl).toMatch(/^\/laws\/[a-z0-9-]+\.pdf$/);
      } else {
        const url = new URL(law.sourceUrl);
        expect(['http:', 'https:']).toContain(url.protocol);
        expect(url.hostname.endsWith('.gov.mm') || url.hostname === 'www.gnlm.com.mm').toBe(true);
      }
      if (law.extraUrl) expect(new URL(law.extraUrl).hostname.endsWith('.gov.mm')).toBe(true);
      expect(law.sourceLabelMy.trim().length).toBeGreaterThan(0);
    }
  });

  it('2026 tuition directive first, Rules + 2022 law (8 entries)', () => {
    expect(EDUCATION_LAWS).toHaveLength(8);
    const directive = EDUCATION_LAWS[0];
    expect(directive.id).toBe('tuition-registration-directive-2026');
    expect(directive.year).toBe(2026);
    expect(directive.lawNumber).toContain('၁/၂၀၂၆');
    expect(directive.category).toBe('ကိုယ်ပိုင်ကျောင်း');
    expect(directive.fullText).toBe(true);
    expect(directive.sourceUrl).toBe('/laws/tuition-registration-directive-2026.pdf');
    expect(educationLawCategoryCounts()['ကိုယ်ပိုင်ကျောင်း']).toBe(2);
    const rules = EDUCATION_LAWS[1];
    expect(rules.id).toBe('registration-of-associations-rules-2026');
    expect(rules.year).toBe(2026);
    expect(rules.lawNumber).toContain('၂၄၁/၂၀၂၆');
    expect(rules.fullText).toBe(true);
    expect(rules.sourceUrl).toBe('/laws/association-rules-2026.pdf');
    expect(rules.category).toBe('အသင်းအဖွဲ့');
    const assoc = EDUCATION_LAWS.find(
      (l) => l.id === 'registration-of-associations-law',
    );
    expect(assoc).toBeDefined();
    expect(assoc?.category).toBe('အသင်းအဖွဲ့');
    expect(assoc?.year).toBe(2022);
    // Number was secondary-only at build time — deliberately not shown.
    expect(assoc?.lawNumber).toBeNull();
    expect(assoc?.fullText).toBe(false);
    expect(new URL(assoc!.sourceUrl).hostname.endsWith('.gov.mm')).toBe(true);
    expect(educationLawCategoryCounts()['အသင်းအဖွဲ့']).toBe(2);
    expect(filterEducationLaws(EDUCATION_LAWS, '', 'အသင်းအဖွဲ့')).toHaveLength(2);
  });

  it('category counts add up to the total', () => {
    const counts = educationLawCategoryCounts();
    const sum = Object.values(counts).reduce((a, b) => a + b, 0);
    expect(sum).toBe(EDUCATION_LAWS.length);
  });
});

describe('filterEducationLaws', () => {
  it('returns all laws for empty query and all categories', () => {
    expect(filterEducationLaws(EDUCATION_LAWS, '', 'all')).toHaveLength(
      EDUCATION_LAWS.length,
    );
  });

  it('filters by category', () => {
    const result = filterEducationLaws(EDUCATION_LAWS, '', 'ကိုယ်ပိုင်ကျောင်း');
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((l) => l.category === 'ကိုယ်ပိုင်ကျောင်း')).toBe(true);
  });

  it('searches Burmese title, English title and year', () => {
    expect(
      filterEducationLaws(EDUCATION_LAWS, 'အခြေခံပညာ', 'all').some(
        (l) => l.id === 'basic-education-law',
      ),
    ).toBe(true);
    expect(
      filterEducationLaws(EDUCATION_LAWS, 'national education', 'all').some(
        (l) => l.id === 'national-education-law',
      ),
    ).toBe(true);
    expect(
      filterEducationLaws(EDUCATION_LAWS, '2023', 'all').every((l) => l.year === 2023),
    ).toBe(true);
  });

  it('returns nothing for a nonsense query', () => {
    expect(filterEducationLaws(EDUCATION_LAWS, 'zzzz-not-a-law', 'all')).toHaveLength(0);
  });
});
