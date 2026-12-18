import type { FirestoreTimestamp } from "@/types/firestore";

export type ChatLanguage = "en" | "hi" | "bn";
export type ChatRole = "user" | "assistant";
export type ChatMessageStatus = "pending" | "complete" | "fallback" | "failed";
export type ConversationStatus = "active" | "archived";
export type AstrologySystem = "vedic" | "western" | "not-specified";

export interface ConversationDocument {
  conversationId: string;
  astrologerId: string;
  title: string;
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
  lastMessage: string;
  messageCount: number;
  conversationStatus: ConversationStatus;
  preferredLanguage: ChatLanguage;
  summary: string;
  summaryMessageCount: number;
  activeMessageId?: string;
  activeSince?: FirestoreTimestamp;
}

export interface ConversationMessageDocument {
  messageId: string;
  sequence: number;
  role: ChatRole;
  content: string;
  createdAt: FirestoreTimestamp;
  status: ChatMessageStatus;
  language: ChatLanguage;
  validationReason?: string;
}

export interface ConversationListItem {
  conversationId: string;
  astrologerId: string;
  title: string;
  lastMessage: string;
  messageCount: number;
  conversationStatus: ConversationStatus;
  preferredLanguage: ChatLanguage;
  updatedAt: string | null;
}

export interface ConversationMessage {
  messageId: string;
  sequence: number;
  role: ChatRole;
  content: string;
  createdAt: string | null;
  status: ChatMessageStatus;
  language: ChatLanguage;
}

export interface BirthInformationDocument {
  dateOfBirth: string;
  birthTime: string;
  birthLocation: string;
  preferredSystem: AstrologySystem;
  consentTextVersion: "birth-info-v1";
  consentedAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}
