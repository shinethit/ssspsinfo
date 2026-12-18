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

// v24.35: in-app reading of the bundled law PDFs. The two PDFs served
// from this app's own origin are in the installed app's scope, so on
// iPhone a plain link to them (even target="_blank") replaces the app
// with the phone's bare PDF view and no way back. They are read on the
// viewer route instead, under the app's own back button. Laws hosted on
// official websites stay ordinary external links.

/** True only for a PDF bundled with this app under /laws/. */
export function isRepoLawPdf(url: string): boolean {
  return /^\/laws\/[a-z0-9-]+\.pdf$/.test(url);
}

/** Route that reads one bundled law inside the app. */
export function lawViewerPath(law: EducationLaw): string {
  return `/education-laws/read/${law.id}`;
}

/**
 * The law a viewer route id may show, or null. Unknown ids and laws
 * whose text lives on an official website resolve to null, so the
 * viewer can never embed an arbitrary or external URL.
 */
export function resolveLawViewer(id: string | undefined): EducationLaw | null {
  if (!id) return null;
  const law = EDUCATION_LAWS.find((l) => l.id === id);
  return law && isRepoLawPdf(law.sourceUrl) ? law : null;
}

/**
 * Where the viewer's back button goes. React Router gives the entry the
 * app was opened on the key "default"; any in-app navigation replaces it.
 * So a reader who tapped through from the laws page goes one step back
 * to the page they came from, and a reader who opened the viewer
 * link directly lands on the laws page instead of leaving the app.
 */
export function viewerBackTarget(locationKey: string): -1 | '/education-laws' {
  return locationKey === 'default' ? '/education-laws' : -1;
}
