import type { Conversation, Receipt, Transaction, User, Wallet } from "@/types";

export const demoUser: User = {
  id: "demo-user",
  name: "Alex Morgan",
  email: "alex@example.test",
  avatar: "/avatars/guest.svg",
};

export const demoWallet: Wallet = { balance: 120, freeMinutesRemaining: 8 };

export const demoTransactions: Transaction[] = [
  { id: "DEMO-1042", label: "Welcome demo credit", date: "Today · 10:42 AM", amount: 120, status: "Illustrative", kind: "credit" },
  { id: "DEMO-1038", label: "Sample consultation", date: "Yesterday · 4:18 PM", amount: 36, status: "Illustrative", kind: "debit" },
  { id: "DEMO-1014", label: "Sample consultation", date: "12 Jun 2025 · 2:05 PM", amount: 22, status: "Illustrative", kind: "debit" },
];

export const demoConversations: Conversation[] = [
  { id: "CONV-001", consultantSlug: "meera", date: "Today · 10:42 AM", preview: "A gentle reminder to make space for your own needs, too." },
  { id: "CONV-002", consultantSlug: "acharya-dev", date: "Yesterday · 4:18 PM", preview: "You might use this as a prompt to reflect on what feels steady." },
];

export const demoReceipt: Receipt = {
  id: "RECEIPT-DEMO-1042",
  transactionId: "DEMO-1042",
  issuedAt: "18 Dec 2026",
  total: 120,
  status: "illustrative",
};
