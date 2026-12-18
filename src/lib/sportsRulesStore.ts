// v24.39: Firestore side of the sports-rules overrides. Kept apart from
// src/lib/sportsRules.ts so the pure merge/search half stays testable
// without Firebase, and so the page can be harnessed with a mock store.
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { sanitizeOverrides, type SectionOverrides } from './sportsRules';

/** Overrides for one doc ('common' or a sport id). Never throws: a
 *  denied/offline/missing read returns {} and the defaults stay. */
export async function loadRuleOverrides(docId: string): Promise<SectionOverrides> {
  try {
    const snap = await getDoc(doc(db, 'sports_rules', docId));
    return snap.exists() ? sanitizeOverrides(snap.data()) : {};
  } catch {
    return {};
  }
}

/** Save one section. merge:true so other sections' edits are untouched. */
export async function saveRuleSection(
  docId: string,
  key: string,
  title: string,
  body: string,
): Promise<void> {
  await setDoc(
    doc(db, 'sports_rules', docId),
    { sections: { [key]: { title, body } }, updatedAt: new Date().toISOString() },
    { merge: true },
  );
}
