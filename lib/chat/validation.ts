import type { ChatLanguage } from "@/types/chat";

export const MAX_CHAT_MESSAGE_CHARACTERS = 2000;
export const CHAT_MESSAGE_ID_PATTERN = /^[A-Za-z0-9_-]{8,80}$/;

export function isChatLanguage(value: unknown): value is ChatLanguage {
  return value === "en" || value === "hi" || value === "bn";
}

export function cleanUserMessage(value: unknown) {
  if (typeof value !== "string") return null;
  const cleaned = value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim();
  if (!cleaned || cleaned.length > MAX_CHAT_MESSAGE_CHARACTERS) return null;
  return cleaned;
}

export function isValidConversationId(value: string) {
  return /^[A-Za-z0-9_-]{1,128}$/.test(value);
}
