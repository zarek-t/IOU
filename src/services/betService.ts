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
import { Bet, BetResult } from "../types/models";
import { ledgerService } from "./ledgerService";

export const betService = {
  async createBet(
    creatorId: string,
    opponentId: string,
    statement: string,
    stakeAmount: number,
    stakeUnit: string,
    deadline?: number
  ): Promise<Bet> {
    const betId = doc(collection(db, "bets")).id;
    const now = Date.now();

    const bet: Bet = {
      id: betId,
      creatorId,
      opponentId,
      statement,
      stakeAmount,
      stakeUnit,
      deadline,
      status: "pending",
      createdAt: now,
      updatedAt: now,
      confirmations: { creator: false, opponent: false },
    };

    await setDoc(doc(db, "bets", betId), bet);
    return bet;
  },

  async getBetsForUser(userId: string): Promise<Bet[]> {
    const q1 = query(collection(db, "bets"), where("creatorId", "==", userId));
    const q2 = query(collection(db, "bets"), where("opponentId", "==", userId));

    const snap1 = await getDocs(q1);
    const snap2 = await getDocs(q2);

    const bets: Bet[] = [];
    snap1.forEach((doc) => bets.push(doc.data() as Bet));
    snap2.forEach((doc) => bets.push(doc.data() as Bet));

    return bets.sort((a, b) => b.createdAt - a.createdAt);
  },

  async getBetsBetweenUsers(userId1: string, userId2: string): Promise<Bet[]> {
    const bets = await this.getBetsForUser(userId1);
    return bets.filter(
      (b) =>
        (b.creatorId === userId1 && b.opponentId === userId2) ||
        (b.creatorId === userId2 && b.opponentId === userId1)
    );
  },

  async getBetById(betId: string): Promise<Bet | null> {
    const snap = await getDocs(
      query(collection(db, "bets"), where("id", "==", betId))
    );
    if (snap.empty) return null;
    return snap.docs[0].data() as Bet;
  },

  async acceptBet(betId: string): Promise<void> {
    await updateDoc(doc(db, "bets", betId), {
      status: "accepted",
      updatedAt: Date.now(),
    });
  },

  async declineBet(betId: string): Promise<void> {
    await updateDoc(doc(db, "bets", betId), {
      status: "declined",
      updatedAt: Date.now(),
    });
  },

  async proposeBetOutcome(
    betId: string,
    proposedById: string,
    result: BetResult
  ): Promise<void> {
    await updateDoc(doc(db, "bets", betId), {
      status: "proposed_result",
      proposedOutcome: {
        proposedById,
        result,
        proposedAt: Date.now(),
      },
      updatedAt: Date.now(),
    });
  },

  async confirmBetOutcome(betId: string, userId: string): Promise<void> {
    const bet = await this.getBetById(betId);
    if (!bet) throw new Error("Bet not found");

    const isCreator = bet.creatorId === userId;
    const newConfirmations = { ...bet.confirmations };
    newConfirmations[isCreator ? "creator" : "opponent"] = true;

    const isFullyConfirmed =
      newConfirmations.creator && newConfirmations.opponent;

    await updateDoc(doc(db, "bets", betId), {
      confirmations: newConfirmations,
      status: isFullyConfirmed ? "resolved" : "proposed_result",
      updatedAt: Date.now(),
    });

    // Auto-create ledger entry if both confirmed and result is not void
    if (isFullyConfirmed && bet.proposedOutcome) {
      const result = bet.proposedOutcome.result;
      if (result !== "void") {
        const loser =
          result === "creator_wins" ? bet.opponentId : bet.creatorId;
        const winner =
          result === "creator_wins" ? bet.creatorId : bet.opponentId;

        await ledgerService.createLedgerEntry(
          loser,
          winner,
          bet.stakeAmount,
          bet.stakeUnit,
          betId
        );
      }
    }
  },

  async disputeBet(betId: string): Promise<void> {
    await updateDoc(doc(db, "bets", betId), {
      status: "disputed",
      updatedAt: Date.now(),
    });
  },
};
