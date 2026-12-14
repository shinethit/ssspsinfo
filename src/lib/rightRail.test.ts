import { describe, it, expect } from 'vitest';
import { upcomingAnnouncements, recentAnnouncements } from './rightRail';
import { Announcement } from '../types';

const ann = (partial: Partial<Announcement>): Announcement => ({
  id: 'a1',
  title: 'ခေါင်းစဉ်',
  body: 'အကြောင်းအရာ',
  category: 'general',
  attachments: [],
  publishedAt: '2026-12-01T00:00:00.000Z',
  ...partial,
});

// Fixed "now": 2026-12-14 10:00 local.
const NOW = new Date(2026, 11, 14, 10, 0, 0).getTime();

describe('upcomingAnnouncements (Home rail လာမည့် ပွဲများ)', () => {
  it('keeps today-and-later eventDates, soonest first, capped at the limit', () => {
    const list = [
      ann({ id: 'later', eventDate: '2026-12-20' }),
      ann({ id: 'today', eventDate: '2026-12-14' }),
      ann({ id: 'soon', eventDate: '2026-12-16' }),
      ann({ id: 'extra', eventDate: '2026-12-25' }),
    ];
    expect(upcomingAnnouncements(list, NOW, 3).map((a) => a.id)).toEqual(['today', 'soon', 'later']);
  });

  it('excludes past events and notices without an eventDate', () => {
    const list = [
      ann({ id: 'past', eventDate: '2026-12-13' }),
      ann({ id: 'notice', publishedAt: '2026-12-14T09:00:00.000Z' }),
      ann({ id: 'future', eventDate: '2026-12-15' }),
    ];
    expect(upcomingAnnouncements(list, NOW, 4).map((a) => a.id)).toEqual(['future']);
  });

  it('returns empty for an empty list', () => {
    expect(upcomingAnnouncements([], NOW, 4)).toEqual([]);
  });
});

describe('recentAnnouncements (Announcements rail)', () => {
  it('sorts newest first by eventDate with publishedAt fallback, capped', () => {
    const list = [
      ann({ id: 'old', eventDate: '2026-11-01' }),
      ann({ id: 'newest', eventDate: '2026-12-13' }),
      ann({ id: 'mid', publishedAt: '2026-12-10T00:00:00.000Z' }),
    ];
    expect(recentAnnouncements(list, 2).map((a) => a.id)).toEqual(['newest', 'mid']);
  });

  it('does not mutate the input list', () => {
    const list = [ann({ id: 'a', eventDate: '2026-12-01' }), ann({ id: 'b', eventDate: '2026-12-12' })];
    recentAnnouncements(list, 5);
    expect(list.map((a) => a.id)).toEqual(['a', 'b']);
  });
});
