// v24.43: which level groups of ရှမ်း (တောင်) ကျောင်းစာရင်း are open.
//
// The user (2026-12-19, with a screenshot): "ကြည့်ရခက်နေသလိုပဲ" — huge
// dark bars, and the filtered schools hidden behind taps. Two rules now:
//
//  1. By default only the FIRST level is open, so the page opens with
//     real schools visible (the v24.16 lesson: never open empty) while
//     every other level stays one compact row away, instead of the
//     first two levels pushing the rest far down the page.
//  2. Searching or filtering (search text, annual fee, zone, category)
//     OPENS every group that has a match, so a match is never hidden
//     behind an extra tap. Before, only search did this — a fee/zone
//     filter left most of its schools inside closed groups.
//
// Rule 2 fires when the filter CHANGES, not on every render, so a group
// the user then closes by hand (or ခေါက်, collapse all) stays closed
// until the filter changes again. `autoExpandKey` is what tells those
// apart: the same filter with the same matching groups is the same key,
// however the list is sorted or re-rendered.

export interface ContactsFilterState {
  search: string;
  feeFilter: string;
  zone: string;
  category: string;
}

export function isContactsFilterActive(f: ContactsFilterState): boolean {
  return (
    f.search.trim() !== '' ||
    f.feeFilter !== 'all' ||
    f.zone !== 'all' ||
    f.category !== 'all'
  );
}

/** Collapsed map for the first render: first level open, the rest closed. */
export function initialCollapsedGroups(levelIds: string[]): Record<string, boolean> {
  const next: Record<string, boolean> = {};
  levelIds.forEach((id, i) => {
    next[id] = i > 0;
  });
  return next;
}

/**
 * Identity of "this filter, these matching groups". Null when no filter
 * is active or nothing matches — nothing to auto-expand.
 */
export function autoExpandKey(f: ContactsFilterState, groupIds: string[]): string | null {
  if (!isContactsFilterActive(f) || groupIds.length === 0) return null;
  return [f.search.trim(), f.feeFilter, f.zone, f.category, groupIds.join(',')].join('|');
}

/**
 * Open the named groups, leaving every other group exactly as the user
 * left it. Returns the SAME map when they are already open, so the
 * effect that calls this never causes a render loop.
 */
export function expandGroups(
  prev: Record<string, boolean>,
  groupIds: string[],
): Record<string, boolean> {
  if (groupIds.every((id) => prev[id] === false)) return prev;
  const next = { ...prev };
  groupIds.forEach((id) => {
    next[id] = false;
  });
  return next;
}
