// v24.40: search/filter for the bundled private-college list. The
// township is read out of the printed address itself (every row states
// one) — no region/state is derived, because rows 63-72 do not state
// one and guessing it would put inference where the source is silent.
import type { PrivateCollege } from '../data/privateColleges';
import { matchesUniversalQuery } from './universalSearch';

/** Township exactly as printed in the address, e.g. ကမာရွတ်မြို့နယ်. */
export function collegeTownship(college: PrivateCollege): string {
  const matches = college.address.match(/[^\s၊,]+မြို့နယ်/g);
  return matches?.[matches.length - 1] ?? '';
}

/** Every stated township once, in list order, with its college count. */
export function collegeTownships(
  colleges: readonly PrivateCollege[],
): { township: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const c of colleges) {
    const t = collegeTownship(c);
    if (t) counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  return [...counts.entries()].map(([township, count]) => ({ township, count }));
}

export function filterPrivateColleges(
  colleges: readonly PrivateCollege[],
  query: string,
  township: string,
): PrivateCollege[] {
  return colleges.filter((c) => {
    if (township && collegeTownship(c) !== township) return false;
    // Name (Myanmar or English), address, township, serial and period —
    // the one universal matcher, so Myanmar digits find Latin digits too.
    return matchesUniversalQuery(
      [c.name, c.address, collegeTownship(c), c.serial, c.period],
      query,
    );
  });
}
