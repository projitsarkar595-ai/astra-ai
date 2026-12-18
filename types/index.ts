export interface User {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  avatar: string;
}

export interface Astrologer {
  id: string;
  slug: string;
  name: string;
  specialty: string;
  personality: string;
  description: string;
  topics: string[];
  questions: string[];
  rate: number;
  avatar: string;
  initials: string;
  color: string;
}

export interface Message {
  id: string;
  sender: "user" | "consultant";
  text: string;
  time: string;
}

export interface Conversation {
  id: string;
  consultantSlug: string;
  date: string;
  preview: string;
}

export interface Wallet {
  balance: number;
  freeMinutesRemaining: number;
}

export interface Transaction {
  id: string;
  label: string;
  date: string;
  amount: number;
  status: "Demo" | "Illustrative";
  kind: "credit" | "debit";
}

export interface ConsultationSession {
  id: string;
  consultantSlug: string;
  startedAt: string;
  durationMinutes: number;
  status: "demo";
}

export interface Receipt {
  id: string;
  transactionId: string;
  issuedAt: string;
  total: number;
  status: "illustrative";
}
