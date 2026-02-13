// User model
export interface User {
  uid: string;
  email: string;
  displayName: string;
  createdAt: number; // timestamp
}

// Friendship model
export interface Friendship {
  id: string;
  userAId: string;
  userBId: string;
  createdAt: number;
  status: "accepted"; // MVP: always accepted
}

// Bet outcome result
export type BetResult = "creator_wins" | "opponent_wins" | "void";

// Proposed outcome
export interface ProposedOutcome {
  proposedById: string;
  result: BetResult;
  proposedAt: number;
}

// Bet confirmations
export interface BetConfirmations {
  creator: boolean;
  opponent: boolean;
}

// Bet status
export type BetStatus =
  | "pending" // awaiting opponent acceptance
  | "accepted" // opponent accepted
  | "declined" // opponent declined
  | "expired" // deadline passed
  | "proposed_result" // outcome proposed, awaiting confirmation
  | "resolved" // both confirmed outcome
  | "disputed"; // marked as disputed

// Bet model
export interface Bet {
  id: string;
  creatorId: string;
  opponentId: string;
  statement: string;
  stakeAmount: number;
  stakeUnit: string; // e.g., "USD", "pushups", "coffee"
  deadline?: number; // optional timestamp
  status: BetStatus;
  createdAt: number;
  updatedAt: number;
  proposedOutcome?: ProposedOutcome;
  confirmations: BetConfirmations;
}

// Ledger entry
export type LedgerStatus = "unsettled" | "settled";

export interface LedgerEntry {
  id: string;
  fromUserId: string; // who owes
  toUserId: string; // who is owed
  amount: number;
  unit: string;
  betId: string;
  status: LedgerStatus;
  createdAt: number;
  settledAt?: number;
}

// Computed tally per unit
export interface Tally {
  unit: string;
  amount: number; // positive = you are owed, negative = you owe
}

// Friend with tally
export interface FriendWithTally {
  friend: User;
  tallies: Tally[];
}
