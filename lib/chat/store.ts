import "server-only";

import { FieldValue, Timestamp, type DocumentReference, type Transaction } from "firebase-admin/firestore";
import { getAdminFirestore } from "@/lib/firebase/admin";
import type { ChatLanguage, ChatMessageStatus, ChatRole, ConversationListItem, ConversationMessage } from "@/types/chat";

const USERS_COLLECTION = "users";
const CONVERSATIONS_COLLECTION = "conversations";
const MESSAGES_COLLECTION = "messages";

function getConversationReference(uid: string, conversationId: string): DocumentReference {
  return getAdminFirestore().collection(USERS_COLLECTION).doc(uid)
    .collection(CONVERSATIONS_COLLECTION).doc(conversationId);
}

function toISOString(value: unknown): string | null {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  return typeof value === "string" ? value : null;
}

function toConversationItem(
  id: string,
  data: FirebaseFirestore.DocumentData,
): ConversationListItem {
  return {
    conversationId: id,
    astrologerId: typeof data.astrologerId === "string" ? data.astrologerId : "",
    title: typeof data.title === "string" ? data.title : "New conversation",
    lastMessage: typeof data.lastMessage === "string" ? data.lastMessage : "",
    messageCount: typeof data.messageCount === "number" ? data.messageCount : 0,
    conversationStatus: data.conversationStatus === "archived" ? "archived" : "active",
    preferredLanguage: data.preferredLanguage === "hi" || data.preferredLanguage === "bn" ? data.preferredLanguage : "en",
    updatedAt: toISOString(data.updatedAt),
  };
}

function toConversationMessage(
  id: string,
  data: FirebaseFirestore.DocumentData,
): ConversationMessage {
  const role: ChatRole = data.role === "assistant" ? "assistant" : "user";
  const status: ChatMessageStatus = data.status === "complete"
    || data.status === "fallback"
    || data.status === "failed"
    ? data.status
    : "pending";
  const language: ChatLanguage = data.language === "hi" || data.language === "bn" ? data.language : "en";
  return {
    messageId: id,
    sequence: typeof data.sequence === "number" ? data.sequence : 0,
    role,
    content: typeof data.content === "string" ? data.content : "",
    createdAt: toISOString(data.createdAt),
    status,
    language,
  };
}

export async function createConversation(uid: string, astrologerId: string, language: ChatLanguage) {
  const reference = getAdminFirestore().collection(USERS_COLLECTION).doc(uid)
    .collection(CONVERSATIONS_COLLECTION).doc();
  const now = FieldValue.serverTimestamp();
  const document = {
    conversationId: reference.id,
    astrologerId,
    title: "New conversation",
    createdAt: now,
    updatedAt: now,
    lastMessage: "",
    messageCount: 0,
    conversationStatus: "active",
    preferredLanguage: language,
    summary: "",
    summaryMessageCount: 0,
  };
  await reference.create(document);
  return toConversationItem(reference.id, { ...document, updatedAt: new Date() });
}

export async function listConversations(uid: string, astrologerId?: string) {
  const snapshot = await getAdminFirestore().collection(USERS_COLLECTION).doc(uid)
    .collection(CONVERSATIONS_COLLECTION)
    .orderBy("updatedAt", "desc")
    .limit(50)
    .get();
  return snapshot.docs
    .map((document) => toConversationItem(document.id, document.data()))
    .filter((conversation) => !astrologerId || conversation.astrologerId === astrologerId);
}

export async function getConversationMetadata(uid: string, conversationId: string) {
  const reference = getConversationReference(uid, conversationId);
  const snapshot = await reference.get();
  if (!snapshot.exists) return null;
  const data = snapshot.data();
  if (!data || typeof data.astrologerId !== "string") return null;
  return {
    reference,
    conversation: toConversationItem(snapshot.id, data),
  };
}

export async function getConversation(uid: string, conversationId: string, beforeSequence?: number) {
  const metadata = await getConversationMetadata(uid, conversationId);
  if (!metadata) return null;
  await releaseStalledResponse(metadata.reference);

  let messageQuery = metadata.reference.collection(MESSAGES_COLLECTION).orderBy("sequence", "desc");
  if (beforeSequence !== undefined) messageQuery = messageQuery.where("sequence", "<", beforeSequence);
  const messagesSnapshot = await messageQuery.limit(51).get();
  const hasMore = messagesSnapshot.docs.length > 50;
  return {
    conversation: metadata.conversation,
    messages: messagesSnapshot.docs.slice(0, 50)
      .map((message) => toConversationMessage(message.id, message.data()))
      .reverse(),
    hasMore,
  };
}

export interface ReservedMessage {
  conversationReference: DocumentReference;
  userMessageId: string;
  assistantMessageId: string;
  userMessageSequence: number;
  messageCount: number;
  summary: string;
  summaryMessageCount: number;
  retry: boolean;
}

export interface ExistingAssistantResponse {
  alreadyCompleted: true;
  assistantMessageId: string;
  text: string;
  status: "complete" | "fallback";
}

export async function reserveMessage(
  uid: string,
  conversationId: string,
  messageId: string,
  text: string,
  language: ChatLanguage,
): Promise<ReservedMessage | ExistingAssistantResponse | "not-found" | "busy" | "conflict"> {
  const database = getAdminFirestore();
  const conversationReference = getConversationReference(uid, conversationId);
  const userMessageReference = conversationReference.collection(MESSAGES_COLLECTION).doc(messageId);
  const assistantMessageId = `assistant-${messageId}`;
  const assistantMessageReference = conversationReference.collection(MESSAGES_COLLECTION).doc(assistantMessageId);

  return database.runTransaction(async (transaction) => {
    const conversationSnapshot = await transaction.get(conversationReference);
    const userSnapshot = await transaction.get(userMessageReference);
    const assistantSnapshot = await transaction.get(assistantMessageReference);
    if (!conversationSnapshot.exists) return "not-found";
    const conversation = conversationSnapshot.data();
    if (!conversation || conversation.conversationStatus !== "active") return "not-found";
    let stalledCurrentMessage = false;
    if (conversation.activeMessageId) {
      const activeSince = conversation.activeSince;
      const isTimestamp = activeSince instanceof Timestamp;
      if (isTimestamp && Date.now() - activeSince.toMillis() < 120_000) return "busy";
      if (conversation.activeMessageId === assistantMessageId) {
        stalledCurrentMessage = true;
      } else {
      const stalledAssistantReference = conversationReference
        .collection(MESSAGES_COLLECTION).doc(String(conversation.activeMessageId));
      const stalledAssistantSnapshot = await transaction.get(stalledAssistantReference);
      if (stalledAssistantSnapshot.exists && stalledAssistantSnapshot.data()?.status === "pending") {
        transaction.update(stalledAssistantReference, {
          content: "",
          status: "failed",
          createdAt: FieldValue.serverTimestamp(),
        });
      }
      }
    }

    if (userSnapshot.exists || assistantSnapshot.exists) {
      const savedUserMessage = userSnapshot.data();
      const savedAssistantMessage = assistantSnapshot.data();
      if (
        userSnapshot.exists
        && assistantSnapshot.exists
        && savedUserMessage?.content === text
        && (savedAssistantMessage?.status === "complete" || savedAssistantMessage?.status === "fallback")
      ) {
        return {
          alreadyCompleted: true,
          assistantMessageId,
          text: typeof savedAssistantMessage.content === "string" ? savedAssistantMessage.content : "",
          status: savedAssistantMessage.status,
        };
      }
      if (
        !userSnapshot.exists
        || !assistantSnapshot.exists
        || savedUserMessage?.content !== text
        || (savedAssistantMessage?.status !== "failed" && !(stalledCurrentMessage && savedAssistantMessage?.status === "pending"))
      ) {
        return "conflict";
      }
      const count = typeof conversation.messageCount === "number" ? conversation.messageCount : 0;
      transaction.update(assistantMessageReference, {
        status: "pending",
        content: "",
        validationReason: FieldValue.delete(),
        createdAt: FieldValue.serverTimestamp(),
      });
      transaction.update(conversationReference, {
        activeMessageId: assistantMessageId,
        activeSince: FieldValue.serverTimestamp(),
        preferredLanguage: language,
        updatedAt: FieldValue.serverTimestamp(),
      });
      return {
        conversationReference,
        userMessageId: messageId,
        assistantMessageId,
        userMessageSequence: typeof savedUserMessage.sequence === "number" ? savedUserMessage.sequence : count - 1,
        messageCount: count,
        summary: typeof conversation.summary === "string" ? conversation.summary : "",
        summaryMessageCount: typeof conversation.summaryMessageCount === "number" ? conversation.summaryMessageCount : 0,
        retry: true,
      };
    }

    const count = typeof conversation.messageCount === "number" ? conversation.messageCount : 0;
    const userMessageSequence = count + 1;
    transaction.create(userMessageReference, {
      messageId,
      sequence: userMessageSequence,
      role: "user",
      content: text,
      createdAt: FieldValue.serverTimestamp(),
      status: "complete",
      language,
    });
    transaction.create(assistantMessageReference, {
      messageId: assistantMessageId,
      sequence: userMessageSequence + 1,
      role: "assistant",
      content: "",
      createdAt: FieldValue.serverTimestamp(),
      status: "pending",
      language,
    });
    transaction.update(conversationReference, {
      title: count === 0 ? text.slice(0, 60) : conversation.title,
      lastMessage: text.slice(0, 300),
      messageCount: count + 2,
      preferredLanguage: language,
      activeMessageId: assistantMessageId,
      activeSince: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return {
      conversationReference,
      userMessageId: messageId,
      assistantMessageId,
      userMessageSequence,
      messageCount: count + 2,
      summary: typeof conversation.summary === "string" ? conversation.summary : "",
      summaryMessageCount: typeof conversation.summaryMessageCount === "number" ? conversation.summaryMessageCount : 0,
      retry: false,
    };
  });
}

async function releaseStalledResponse(reference: DocumentReference) {
  const database = getAdminFirestore();
  await database.runTransaction(async (transaction) => {
    const conversationSnapshot = await transaction.get(reference);
    const data = conversationSnapshot.data();
    if (!data || typeof data.activeMessageId !== "string") return;
    const activeSince = data.activeSince;
    if (activeSince instanceof Timestamp && Date.now() - activeSince.toMillis() < 120_000) return;
    const assistantReference = reference.collection(MESSAGES_COLLECTION).doc(data.activeMessageId);
    const assistantSnapshot = await transaction.get(assistantReference);
    if (assistantSnapshot.exists && assistantSnapshot.data()?.status === "pending") {
      transaction.update(assistantReference, {
        content: "",
        status: "failed",
        createdAt: FieldValue.serverTimestamp(),
      });
    }
    transaction.update(reference, {
      activeMessageId: FieldValue.delete(),
      activeSince: FieldValue.delete(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}

export async function loadRecentMessages(
  conversationReference: DocumentReference,
  beforeSequence: number,
  limit = 20,
) {
  const snapshot = await conversationReference.collection(MESSAGES_COLLECTION)
    .orderBy("sequence", "desc")
    .limit(limit + 2)
    .get();
  return snapshot.docs
    .map((document) => toConversationMessage(document.id, document.data()))
    .filter((message) => message.sequence < beforeSequence)
    .reverse()
    .slice(-limit);
}

export async function finishAssistantMessage(
  reservation: ReservedMessage,
  text: string,
  status: "complete" | "fallback",
) {
  const database = getAdminFirestore();
  const assistantReference = reservation.conversationReference
    .collection(MESSAGES_COLLECTION).doc(reservation.assistantMessageId);
  await database.runTransaction(async (transaction) => {
    const conversationSnapshot = await transaction.get(reservation.conversationReference);
    if (!conversationSnapshot.exists) throw new Error("Conversation disappeared before the response was saved.");
    if (conversationSnapshot.data()?.activeMessageId !== reservation.assistantMessageId) {
      throw new Error("Conversation response lock no longer belongs to this request.");
    }
    transaction.update(assistantReference, {
      content: text,
      status,
      createdAt: FieldValue.serverTimestamp(),
    });
    transaction.update(reservation.conversationReference, {
      lastMessage: text.slice(0, 300),
      activeMessageId: FieldValue.delete(),
      activeSince: FieldValue.delete(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}

export async function failAssistantMessage(reservation: ReservedMessage) {
  const database = getAdminFirestore();
  const assistantReference = reservation.conversationReference
    .collection(MESSAGES_COLLECTION).doc(reservation.assistantMessageId);
  await database.runTransaction(async (transaction) => {
    const conversationSnapshot = await transaction.get(reservation.conversationReference);
    if (!conversationSnapshot.exists) return;
    if (conversationSnapshot.data()?.activeMessageId !== reservation.assistantMessageId) return;
    transaction.update(assistantReference, {
      content: "",
      status: "failed",
      createdAt: FieldValue.serverTimestamp(),
    });
    transaction.update(reservation.conversationReference, {
      activeMessageId: FieldValue.delete(),
      activeSince: FieldValue.delete(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}

export async function maybeUpdateConversationSummary(
  reservation: ReservedMessage,
  generateSummary: (previousSummary: string, messages: ConversationMessage[]) => Promise<string>,
) {
  const throughSequence = reservation.messageCount - 12;
  if (throughSequence - reservation.summaryMessageCount < 20) return;
  const snapshot = await reservation.conversationReference.collection(MESSAGES_COLLECTION)
    .where("sequence", ">", reservation.summaryMessageCount)
    .where("sequence", "<=", throughSequence)
    .orderBy("sequence", "asc")
    .limit(60)
    .get();
  const messages = snapshot.docs.map((document) => toConversationMessage(document.id, document.data()))
    .filter((message) => message.status === "complete" && message.content.trim());
  if (messages.length === 0) return;

  const summary = await generateSummary(reservation.summary, messages);
  if (!summary) return;
  const summarizedThrough = snapshot.docs[snapshot.docs.length - 1].data().sequence;
  const database = getAdminFirestore();
  await database.runTransaction(async (transaction: Transaction) => {
    const current = await transaction.get(reservation.conversationReference);
    if (!current.exists || current.data()?.summaryMessageCount !== reservation.summaryMessageCount) return;
    transaction.update(reservation.conversationReference, {
      summary,
      summaryMessageCount: summarizedThrough,
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}
