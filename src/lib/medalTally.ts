import { SportsEvent } from '../types';
import { toLatinDigits } from './myanmarDigits';

export interface MedalCount {
  schoolName: string;
  gold: number;
  silver: number;
  bronze: number;
  total: number;
}

// Big-screen layout build: the tally calculation moved here verbatim from
// MedalTally.tsx so the Home right rail (xl only) and the Medal Tally page
// share ONE calculation — the two surfaces can never disagree. Behaviour
// is unchanged from the page-local version (v24.15 P8 / v24.16 E-M3..E-M5).
export function calculateMedalTally(events: SportsEvent[]): {
  tally: MedalCount[];
  finishedMatches: number;
  unmedaledMatches: number;
} {
  // v24.16 follow-up (E-M5): group by NORMALISED team name — the exact
  // string key split one school into two rows on a spelling variant
  // (case / extra spacing / Myanmar digits). The displayed name stays
  // the first-seen original spelling.
  const normalizeTeamName = (name: string) => toLatinDigits(name.trim().toLowerCase());

  const tallyMap = new Map<string, MedalCount>();
  let finishedMatches = 0;
  let unmedaledMatches = 0;

  events.forEach(event => {
    if (event.status !== 'finished') return;
    const matches = event.results ?? [];
    finishedMatches += matches.length;
    matches.forEach(match => {
      // v24.15 P8: medals are DERIVED from places when 2nd/3rd places
      // exist (winner = gold, 2nd = silver, 3rd = bronze) and the stored
      // medal field is IGNORED — so a match can never double-count
      // (winner's silver + 2nd's silver). With no places, the stored
      // medal counts as before (legacy data). A Draw never counts
      // anything — the admin form refuses 2nd/3rd places on a Draw, and
      // any legacy Draw carrying places is ignored here.
      // v24.6: only an explicitly recorded winner counts — never guess
      // from scores (a tie/blank used to credit teamB).
      const winningTeam = match.winner;
      if (!winningTeam || winningTeam === 'သရေ' || winningTeam === 'Draw') return;

      const addMedal = (school: string | undefined, medal: 'gold' | 'silver' | 'bronze') => {
        if (!school) return;
        const key = normalizeTeamName(school);
        if (!tallyMap.has(key)) {
          tallyMap.set(key, { schoolName: school, gold: 0, silver: 0, bronze: 0, total: 0 });
        }
        const record = tallyMap.get(key)!;
        if (medal === 'gold') record.gold += 1;
        else if (medal === 'silver') record.silver += 1;
        else record.bronze += 1;
        record.total = record.gold + record.silver + record.bronze;
      };

      // secondPlace/thirdPlace are declared fields on SportsMatchResult
      // (since v24.13) — read them directly, no cast needed.
      if (match.secondPlace || match.thirdPlace) {
        addMedal(winningTeam, 'gold');
        if (match.secondPlace && normalizeTeamName(match.secondPlace) !== normalizeTeamName(winningTeam)) {
          addMedal(match.secondPlace, 'silver');
        }
        if (match.thirdPlace && normalizeTeamName(match.thirdPlace) !== normalizeTeamName(winningTeam) && (!match.secondPlace || normalizeTeamName(match.thirdPlace) !== normalizeTeamName(match.secondPlace))) {
          addMedal(match.thirdPlace, 'bronze');
        }
        return;
      }

      // No places — count the stored medal as before.
      if (match.medal !== 'gold' && match.medal !== 'silver' && match.medal !== 'bronze') {
        // v24.16 (E-M3): a finished match with a winner but no medal set
        // is counted, not silently skipped.
        unmedaledMatches += 1;
        return;
      }
      addMedal(winningTeam, match.medal);
    });
  });

  // Convert to array and sort by Gold, then Silver, then Bronze
  const tally = Array.from(tallyMap.values()).sort((a, b) => {
    if (b.gold !== a.gold) return b.gold - a.gold;
    if (b.silver !== a.silver) return b.silver - a.silver;
    return b.bronze - a.bronze;
  });
  return { tally, finishedMatches, unmedaledMatches };
}
