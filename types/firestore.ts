import type { Message } from "@/types";

export type AccountType = "guest" | "registered";
export type UserRole = "user" | "admin";
export type TrialState = "claimed";

export interface FirestoreTimestamp {
  seconds: number;
  nanoseconds: number;
}

export interface FirestoreUserProfile {
  uid: string;
  displayName: string;
  email: string | null;
  phoneNumber: string | null;
  photoURL: string | null;
  accountType: AccountType;
  role: UserRole;
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string | null;
  phoneNumber: string | null;
  photoURL: string | null;
  accountType: AccountType;
  role: UserRole;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface UserChatDocument {
  chatId: string;
  consultantId: string;
  title: string;
  messages: Message[];
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export interface UserTransactionDocument {
  transactionId: string;
  kind: "credit" | "debit";
  amount: number;
  currency: string;
  status: "pending" | "completed" | "failed";
  createdAt: FirestoreTimestamp;
}

export interface TrialStatusDocument {
  uid: string;
  status: TrialState;
  durationSeconds: 300;
  claimType: "verified_phone" | "firebase_uid";
  claimedAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export interface TrialClaimDocument {
  uid: string;
  claimType: TrialStatusDocument["claimType"];
  claimedAt: FirestoreTimestamp;
}
