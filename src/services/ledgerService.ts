import {
  doc,
  query,
  collection,
  where,
  getDocs,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import { LedgerEntry, Tally } from "../types/models";

export const ledgerService = {
  async createLedgerEntry(
    fromUserId: string,
    toUserId: string,
    amount: number,
    unit: string,
    betId: string
  ): Promise<LedgerEntry> {
    const entryId = doc(collection(db, "ledger")).id;

    const entry: LedgerEntry = {
      id: entryId,
      fromUserId,
      toUserId,
      amount,
      unit,
      betId,
      status: "unsettled",
      createdAt: Date.now(),
    };

    await setDoc(doc(db, "ledger", entryId), entry);
    return entry;
  },

  async getLedgerEntriesForUser(userId: string): Promise<LedgerEntry[]> {
    const q1 = query(
      collection(db, "ledger"),
      where("fromUserId", "==", userId)
    );
    const q2 = query(collection(db, "ledger"), where("toUserId", "==", userId));

    const snap1 = await getDocs(q1);
    const snap2 = await getDocs(q2);

    const entries: LedgerEntry[] = [];
    snap1.forEach((doc) => entries.push(doc.data() as LedgerEntry));
    snap2.forEach((doc) => entries.push(doc.data() as LedgerEntry));

    return entries.sort((a, b) => b.createdAt - a.createdAt);
  },

  async getLedgerEntriesBetweenUsers(
    userId1: string,
    userId2: string
  ): Promise<LedgerEntry[]> {
    const entries = await this.getLedgerEntriesForUser(userId1);
    return entries.filter(
      (e) =>
        (e.fromUserId === userId1 && e.toUserId === userId2) ||
        (e.fromUserId === userId2 && e.toUserId === userId1)
    );
  },

  async markLedgerEntrySettled(entryId: string): Promise<void> {
    await updateDoc(doc(db, "ledger", entryId), {
      status: "settled",
      settledAt: Date.now(),
    });
  },

  async computeTallies(
    userId: string,
    entries: LedgerEntry[]
  ): Promise<Tally[]> {
    // Only count unsettled entries for active tallies
    const unsettledEntries = entries.filter((e) => e.status === "unsettled");
    const tallyMap: Record<string, number> = {};

    unsettledEntries.forEach((entry) => {
      const unit = entry.unit;
      if (!tallyMap[unit]) {
        tallyMap[unit] = 0;
      }

      if (entry.fromUserId === userId) {
        // User owes this amount
        tallyMap[unit] -= entry.amount;
      } else {
        // User is owed this amount
        tallyMap[unit] += entry.amount;
      }
    });

    return Object.entries(tallyMap)
      .map(([unit, amount]) => ({ unit, amount }))
      .sort((a, b) => a.unit.localeCompare(b.unit));
  },
};
