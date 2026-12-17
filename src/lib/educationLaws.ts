// v24.29: pure search/filter logic for the education laws page.
import {
  EDUCATION_LAWS,
  type EducationLaw,
  type EducationLawCategory,
} from '../data/educationLaws';

export type EducationLawCategoryFilter = EducationLawCategory | 'all';

export function filterEducationLaws(
  laws: EducationLaw[],
  query: string,
  category: EducationLawCategoryFilter,
): EducationLaw[] {
  const q = query.trim().toLowerCase();
  return laws.filter((law) => {
    if (category !== 'all' && law.category !== category) return false;
    if (!q) return true;
    const haystack = [
      law.titleMy,
      law.titleEn,
      String(law.year),
      law.lawNumber ?? '',
      law.category,
      law.summaryMy,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function educationLawCategoryCounts(
  laws: EducationLaw[] = EDUCATION_LAWS,
): Record<EducationLawCategory, number> {
  const counts = {} as Record<EducationLawCategory, number>;
  for (const law of laws) {
    counts[law.category] = (counts[law.category] ?? 0) + 1;
  }
  return counts;
}
