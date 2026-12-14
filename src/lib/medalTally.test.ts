import { describe, it, expect } from 'vitest';
import { calculateMedalTally } from './medalTally';
import { SportsEvent } from '../types';

const event = (partial: Partial<SportsEvent>): SportsEvent => ({
  id: 'e1',
  title: 'ပွဲ',
  sportType: 'ဘောလုံး',
  status: 'finished',
  startDate: '2026-01-01',
  location: 'တောင်ကြီး',
  results: [],
  createdAt: '2026-01-01',
  ...partial,
});

const match = (partial: Record<string, unknown>) => ({
  id: 'm1',
  teamA: 'A',
  scoreA: 1,
  teamB: 'B',
  scoreB: 0,
  ...partial,
}) as SportsEvent['results'][number];

describe('calculateMedalTally (shared by Medal Tally page + Home rail)', () => {
  it('derives gold/silver/bronze from places and ignores the stored medal', () => {
    const { tally, finishedMatches, unmedaledMatches } = calculateMedalTally([
      event({
        results: [
          match({ winner: 'ကျောင်း A', secondPlace: 'ကျောင်း B', thirdPlace: 'ကျောင်း C', medal: 'silver' }),
        ],
      }),
    ]);
    expect(finishedMatches).toBe(1);
    expect(unmedaledMatches).toBe(0);
    expect(tally).toEqual([
      { schoolName: 'ကျောင်း A', gold: 1, silver: 0, bronze: 0, total: 1 },
      { schoolName: 'ကျောင်း B', gold: 0, silver: 1, bronze: 0, total: 1 },
      { schoolName: 'ကျောင်း C', gold: 0, silver: 0, bronze: 1, total: 1 },
    ]);
  });

  it('counts the stored medal only when there are no places (legacy data)', () => {
    const { tally } = calculateMedalTally([
      event({ results: [match({ winner: 'ကျောင်း A', medal: 'bronze' })] }),
    ]);
    expect(tally).toEqual([{ schoolName: 'ကျောင်း A', gold: 0, silver: 0, bronze: 1, total: 1 }]);
  });

  it('a Draw counts nothing, and a winner without medal/places is unmedaled', () => {
    const { tally, finishedMatches, unmedaledMatches } = calculateMedalTally([
      event({
        results: [
          match({ id: 'm1', winner: 'သရေ', secondPlace: 'ကျောင်း B' }),
          match({ id: 'm2', winner: 'Draw' }),
          match({ id: 'm3', winner: 'ကျောင်း A' }),
          match({ id: 'm4' }),
        ],
      }),
    ]);
    expect(tally).toEqual([]);
    expect(finishedMatches).toBe(4);
    expect(unmedaledMatches).toBe(1);
  });

  it('ignores unfinished events entirely', () => {
    const { tally, finishedMatches } = calculateMedalTally([
      event({ status: 'ongoing', results: [match({ winner: 'ကျောင်း A', medal: 'gold' })] }),
      event({ status: 'upcoming', results: [match({ winner: 'ကျောင်း B', medal: 'gold' })] }),
    ]);
    expect(tally).toEqual([]);
    expect(finishedMatches).toBe(0);
  });

  it('groups spelling variants of one school and sorts gold, then silver, then bronze', () => {
    const { tally } = calculateMedalTally([
      event({
        results: [
          match({ id: 'm1', winner: 'School ၁', medal: 'gold' }),
          match({ id: 'm2', winner: 'school 1', medal: 'silver' }),
          match({ id: 'm3', winner: 'ကျောင်း B', medal: 'gold' }),
          match({ id: 'm4', winner: 'ကျောင်း B', medal: 'gold' }),
        ],
      }),
    ]);
    expect(tally[0]).toEqual({ schoolName: 'ကျောင်း B', gold: 2, silver: 0, bronze: 0, total: 2 });
    expect(tally[1]).toEqual({ schoolName: 'School ၁', gold: 1, silver: 1, bronze: 0, total: 2 });
    expect(tally).toHaveLength(2);
  });

  it('never double-counts the winner as their own second/third place', () => {
    const { tally } = calculateMedalTally([
      event({
        results: [match({ winner: 'ကျောင်း A', secondPlace: 'ကျောင်း A', thirdPlace: 'ကျောင်း A' })],
      }),
    ]);
    expect(tally).toEqual([{ schoolName: 'ကျောင်း A', gold: 1, silver: 0, bronze: 0, total: 1 }]);
  });
});
