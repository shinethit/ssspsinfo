import { Announcement } from '../types';
import { getAnnouncementTimestamp } from '../context/DataContext';

// Big-screen layout build: pure selectors for the xl right rails. They
// read ONLY data the page already loaded (DataContext announcements) —
// no new Firestore query is introduced for these lists.

// လာမည့် ပွဲများ: announcements whose admin-set eventDate is today or
// later, soonest first. An announcement without an eventDate is a notice,
// not an upcoming event, so it never appears here (its publishedAt is
// deliberately NOT used as a stand-in date).
export function upcomingAnnouncements(
  list: Announcement[],
  now: number,
  limit: number,
): Announcement[] {
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const from = startOfToday.getTime();
  return list
    .filter((a) => !!a.eventDate && getAnnouncementTimestamp(a) >= from)
    .sort((a, b) => getAnnouncementTimestamp(a) - getAnnouncementTimestamp(b))
    .slice(0, limit);
}

// နောက်ဆုံးရ ကြေညာချက်များ: newest first by the same timestamp rule the
// Announcements page sorts with (eventDate, fallback publishedAt).
export function recentAnnouncements(list: Announcement[], limit: number): Announcement[] {
  return [...list]
    .sort((a, b) => getAnnouncementTimestamp(b) - getAnnouncementTimestamp(a))
    .slice(0, limit);
}
