// Display-only helper: stored values such as 'နှစ်စဉ်ကြေး (Annual Fee)'
// and 'ဘောလုံး (Football)' must keep their exact stored form (Firestore
// matching), but the screen shows the Burmese part only (user rule,
// 2026-12-14: paired MY–EN labels show one line, the user's language).
// A trailing English parenthetical is stripped only when the remaining
// text contains Myanmar; Burmese parentheticals and counts are kept.
export function stripEnParenthetical(value: string): string {
  const stripped = value.replace(/\s*\([A-Za-z][A-Za-z /&-]*\)\s*$/, '');
  return /[\u1000-\u109F]/.test(stripped) ? stripped : value;
}
