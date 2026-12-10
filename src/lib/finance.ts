// Finance single-source-of-truth helpers (v24.7).
// Before v24.7 the money lived in two places that disagreed: the payment
// form wrote only a transaction (the school still showed unpaid), the fee
// modal wrote only the school flag (the money never appeared in the
// transactions list), and the per-school total badge added both — so a fee
// recorded both ways was counted twice. The rule now: a payment is ONE
// transaction AND the school flag, written together by recordAnnualFeePayment.
// The transactions collection is the record; the flag is just the summary
// the Dashboard and the school list read quickly.

import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, where, writeBatch, runTransaction } from 'firebase/firestore';
import { db, auth } from './firebase';
import { School, TransactionRecord } from '../types';
import { generateVoucherNo } from '../utils/voucher';
import { normalizeAcademicYear } from './academicYear';

export const ANNUAL_FEE_TYPE = 'နှစ်စဉ်ကြေး (Annual Fee)';

// v24.15 (V30): what recordAnnualFeePayment reports back. `reused` is true
// when a transaction for this school+year already existed — no new money
// moved, the flag was just mirrored to the existing transaction. Callers
// MUST use `reused` for the toast wording ('update' on reuse) and the
// audit-log action ('update' on reuse vs 'create' on new). On reuse,
// `amount` / `paidDate` are the EXISTING transaction's values, never the
// new args' values.
export interface RecordAnnualFeePaymentResult {
  transactionId: string;
  voucherNo: string;
  reused: boolean;
  amount: number;
  paidDate: string;
  academicYear: string;
}

// v24.16 (D-N5a): voucher numbers are per-day (SSSPSFV-<date>-<seq>), so
// minting only ever needs ONE day's transactions — never the whole
// collection. The reuse check below only needs THIS school's transactions.
// v24.16 follow-up (R-LOW-1 + N4): minting goes through a per-day
// counter doc `voucher_counters/YYYYMMDD` ({ maxSeq }), bumped inside a
// Firestore transaction. The minted sequence is
// max(counter + 1, live day-list max + 1), so:
//  - two admins minting in the same second can no longer collide — the
//    counter read+write is transactional, so the loser retries and sees
//    the bumped counter (the old 5-retry loop fell through and RETURNED
//    the colliding number after 5 collisions). A mint failure now THROWS;
//    every caller already handles mint errors (AdminFinanceManager
//    handleAddPayment, AdminSchoolManager handleConfirmFeePayment,
//    Admin.tsx Excel import all wrap recordAnnualFeePayment /
//    generateUniqueVoucherNo in try/catch and show an error toast).
//  - deleting the day's highest voucher can no longer free its number —
//    the counter only ever moves forward, even when the transaction that
//    held the number is gone. The counter bootstraps from the live day
//    list, so days minted before this shipped need no migration.
//    The day list is read OUTSIDE the transaction on purpose: the web
//    SDK's Transaction.get accepts only a DocumentReference, not a
//    query. That is safe here because the counter — not the list — is
//    the authority for monotonicity; the list only bootstraps days the
//    counter has never seen.
//    RESIDUAL GAP: a voucher deleted BEFORE this version shipped may
//    still be re-minted once — no durable record of its number exists
//    (the audit log is admin-only readable, its delete entries never
//    recorded the voucher number, and its rules are pending a user
//    decision, so the log cannot be the source here).
//    The legacy migration in AdminFinanceManager now mints through this
//    function (generateUniqueVoucherNo, AdminFinanceManager.tsx:448).
//    Raw generateVoucherNo remains only as the max+1 helper inside
//    this function — no minting caller uses it directly anymore.
export async function generateUniqueVoucherNo(paidDate: string): Promise<string> {
  const daySnap = await getDocs(query(collection(db, 'transactions'), where('paidDate', '==', paidDate)));
  const dayList = daySnap.docs.map((d) => ({ id: d.id, ...d.data() }) as TransactionRecord);
  // generateVoucherNo is max+1 over the live list; its prefix also
  // carries the effective date (an invalid paidDate falls back to
  // today), so parse the candidate instead of re-deriving the date.
  const candidate = generateVoucherNo(paidDate, dayList);
  const parts = candidate.split('-');
  const dateStr = parts[1];
  const liveSeq = Number(parts[2]) || 0;
  return runTransaction(db, async (transaction) => {
    const counterRef = doc(db, 'voucher_counters', dateStr);
    const counterSnap = await transaction.get(counterRef);
    const counterSeq = counterSnap.exists()
      ? Number((counterSnap.data() as { maxSeq?: unknown }).maxSeq) || 0
      : 0;
    // max(counter + 1, live + 1): the +1 on the counter side matters —
    // a counter of 6 means 0006 was already minted (its transaction may
    // not be in the day list yet), so the next number is 7, not 6.
    const seq = Math.max(counterSeq + 1, liveSeq);
    transaction.set(counterRef, { maxSeq: seq, updatedAt: new Date().toISOString() }, { merge: true });
    return `${parts[0]}-${dateStr}-${String(seq).padStart(4, '0')}`;
  });
}

// Record an annual-fee payment: transaction + school flag, together.
// The voucher number is minted by generateUniqueVoucherNo inside a
// Firestore transaction against the per-day counter, so two admins
// recording on the same day no longer collide. If the flag update fails,
// the transaction is rolled back so the two can never disagree. Throws
// on failure.
export async function recordAnnualFeePayment(args: {
  school: School;
  amount: number;
  paidDate: string;
  academicYear: string;
  note?: string;
  recordedBy?: string;
}): Promise<RecordAnnualFeePaymentResult> {
  // v24.13 (F6): never record a zero/negative/invented amount — the guard
  // lives here so every caller (fee modal, Finance form, toggles, Excel
  // import) is covered, not just the one form that was fixed before.
  if (!Number.isFinite(args.amount) || args.amount <= 0) {
    throw new Error('နှစ်စဉ်ကြေး ပမာဏ ၀ ထက် ကြီးရပါမည်');
  }
  // v24.15 (V14): the year is stored normalized (Myanmar digits,
  // '၂၀၂၆-၂၀၂၇') on every write path, so a Latin-digit / spaced year can
  // never defeat the duplicate guard again.
  const academicYear = normalizeAcademicYear(args.academicYear);
  // v24.16 (D-N5a): the reuse check only needs THIS school's transactions —
  // the old full-collection read is gone. Voucher minting below fetches
  // only the payment day's transactions (see fetchDayTransactions).
  const schoolSnap = await getDocs(query(collection(db, 'transactions'), where('schoolId', '==', args.school.id)));
  const existing = schoolSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as TransactionRecord);
  // v24.13 (F5b): a school + academic year has at most ONE annual-fee
  // transaction. If one already exists, reuse it — just make sure the flag
  // matches — instead of writing a second transaction for the same payment
  // (toggling, re-marking, or re-importing used to duplicate it).
  const already = findAnnualFeeTransaction(existing, args.school.id, academicYear);
  if (already) {
    let voucherNo = already.voucherNo || '';
    const voucherWasMissing = !voucherNo;
    if (voucherWasMissing) {
      // v24.15 (V26): a reuse voucher is generated from the EXISTING
      // transaction's own paidDate — never the new args' date, which may
      // be today while the payment is old. Guard an invalid stored date
      // by falling back to the transaction's createdAt, then today.
      const reuseDate = isValidDateString(already.paidDate)
        ? already.paidDate
        : isValidDateString(already.createdAt)
          ? already.createdAt
          : new Date().toISOString().split('T')[0];
      // v24.16 follow-up: minted inside a transaction against the
      // per-day counter (generateUniqueVoucherNo) — never a duplicate.
      voucherNo = await generateUniqueVoucherNo(reuseDate);
    }
    // v24.15 (V15 + P4): on reuse the flag MIRRORS the existing
    // transaction (its amount and date, not the new args), and the school
    // doc stores the voucher + transaction id so the portal/receipt can
    // load them from the school doc alone. (A legacy transaction missing
    // its date/amount falls back to '' / the new amount so updateDoc never
    // receives undefined.)
    const mirrorAmount = Number.isFinite(already.amount) ? already.amount : args.amount;
    const mirrorDate = already.paidDate || '';
    // v24.16 (D-S1): the voucher write and the flag write go in ONE batch
    // — the old order wrote the voucher first, so a failed flag update
    // left the transaction carrying a new voucher while the flag stayed
    // old, breaking the "transaction + flag together" guarantee (only the
    // new-record path had a rollback). A failed batch writes nothing.
    const batch = writeBatch(db);
    if (voucherWasMissing) batch.update(doc(db, 'transactions', already.id), { voucherNo });
    batch.update(doc(db, 'schools', args.school.id), {
      isAnnualFeePaid: true,
      feePaidDate: mirrorDate,
      feeAmount: mirrorAmount,
      feeAcademicYear: academicYear,
      feeVoucherNo: voucherNo,
      feeTransactionId: already.id,
      updatedAt: new Date().toISOString(),
    });
    await batch.commit();
    return { transactionId: already.id, voucherNo, reused: true, amount: mirrorAmount, paidDate: mirrorDate, academicYear };
  }
  // v24.16 follow-up: minted inside a transaction against the per-day
  // counter (generateUniqueVoucherNo) — never a duplicate.
  const voucherNo = await generateUniqueVoucherNo(args.paidDate);
  const ref = await addDoc(collection(db, 'transactions'), {
    schoolId: args.school.id,
    schoolName: args.school.name,
    feeType: ANNUAL_FEE_TYPE,
    amount: args.amount,
    paidDate: args.paidDate,
    note: args.note || '',
    academicYear,
    recordedBy: args.recordedBy || auth.currentUser?.email || 'Admin',
    createdAt: new Date().toISOString(),
    voucherNo,
  });
  try {
    // v24.15 (P4): store the voucher + transaction id on the school doc in
    // the same update as the flag (moderator write, allowed by the rules).
    await updateDoc(doc(db, 'schools', args.school.id), {
      isAnnualFeePaid: true,
      feePaidDate: args.paidDate,
      feeAmount: args.amount,
      feeAcademicYear: academicYear,
      feeVoucherNo: voucherNo,
      feeTransactionId: ref.id,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    // Flag update failed — remove the transaction again so the money and
    // the flag can never disagree.
    try {
      await deleteDoc(doc(db, 'transactions', ref.id));
    } catch {
      // Rollback itself failed; the caller still reports the error.
    }
    throw err;
  }
  return { transactionId: ref.id, voucherNo, reused: false, amount: args.amount, paidDate: args.paidDate, academicYear };
}

function isValidDateString(value: string | undefined): value is string {
  return !!value && !Number.isNaN(new Date(value).getTime());
}

// All annual-fee transactions for a school (+ year when given), in list order.
export function findAllAnnualFeeTransactions(
  transactions: TransactionRecord[],
  schoolId: string,
  academicYear?: string
): TransactionRecord[] {
  const wantYear = academicYear ? normalizeAcademicYear(academicYear) : '';
  return transactions.filter(
    (t) =>
      t.schoolId === schoolId &&
      t.feeType === ANNUAL_FEE_TYPE &&
      (!wantYear || !t.academicYear || normalizeAcademicYear(t.academicYear) === wantYear)
  );
}

// The annual-fee transaction for a school + academic year, if one exists.
// The Finance tab uses this so the old flag-only card is hidden when the
// same payment already shows as a transaction row (otherwise it is shown
// twice and the total badge counts it twice).
export function findAnnualFeeTransaction(
  transactions: TransactionRecord[],
  schoolId: string,
  academicYear?: string
): TransactionRecord | undefined {
  // v24.15 (V14): normalize BOTH sides before comparing — a Latin-digit
  // year ('2026-2027') and a Myanmar-digit year ('၂၀၂၆-၂၀၂၇') are the
  // same year. A missing year on either side still matches (legacy
  // leniency for year-less transactions).
  return findAllAnnualFeeTransactions(transactions, schoolId, academicYear)[0];
}
