import { NextResponse } from "next/server";
import { DEFAULT_AI_PERSONAS } from "@/data/ai-personas";
import { findRelevantKnowledge } from "@/lib/ai/knowledge";
import { generateAssistantResponse, generateConversationSummary } from "@/lib/ai/gemini";
import { getAiRuntimeConfiguration, getResolvedPersona } from "@/lib/ai/personas";
import { getJsonRequestError, isRecord, readRequestJson, requireUserSession } from "@/lib/chat/api";
import {
  failAssistantMessage,
  finishAssistantMessage,
  getConversationMetadata,
  loadRecentMessages,
  maybeUpdateConversationSummary,
  reserveMessage,
  type ReservedMessage,
} from "@/lib/chat/store";
import { consumeRateLimit } from "@/lib/chat/rate-limit";
import { CHAT_MESSAGE_ID_PATTERN, cleanUserMessage, isChatLanguage, isValidConversationId } from "@/lib/chat/validation";

export const runtime = "nodejs";
export const maxDuration = 60;

const encoder = new TextEncoder();

export async function POST(
  request: Request,
  { params }: { params: Promise<{ conversationId: string }> },
) {
  const requestError = getJsonRequestError(request, 8192);
  if (requestError) return requestError;
  const { session, response } = await requireUserSession();
  if (response) return response;
  const { conversationId } = await params;
  if (!isValidConversationId(conversationId)) {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }

  const parsed = await readRequestJson(request, 8192);
  if (parsed.error) return NextResponse.json({ error: parsed.error.message }, { status: parsed.error.status });
  if (!isRecord(parsed.body)) return NextResponse.json({ error: "Invalid message request." }, { status: 400 });

  const text = cleanUserMessage(parsed.body.text);
  const { language, messageId } = parsed.body;
  if (!text) {
    return NextResponse.json({ error: "Write a message up to 2,000 characters." }, { status: 400 });
  }
  if (!isChatLanguage(language) || typeof messageId !== "string" || !CHAT_MESSAGE_ID_PATTERN.test(messageId)) {
    return NextResponse.json({ error: "Choose a supported language and provide a valid message ID." }, { status: 400 });
  }

  let authorized;
  try {
    authorized = await getConversationMetadata(session.uid, conversationId);
  } catch (error) {
    console.error("Could not verify conversation ownership.", { code: errorCode(error) });
    return NextResponse.json({ error: "Conversation is temporarily unavailable." }, { status: 503 });
  }
  if (!authorized) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  const personaDefaults = DEFAULT_AI_PERSONAS[authorized.conversation.astrologerId];
  if (!personaDefaults) return NextResponse.json({ error: "AI consultant not found." }, { status: 404 });

  let reservation: ReservedMessage | null = null;
  try {
    if (!await consumeRateLimit(session.uid, "chat-message", 12, 60_000)) {
      return NextResponse.json({ error: "You have sent several messages recently. Please wait a moment." }, { status: 429 });
    }
    const [persona, runtime] = await Promise.all([
      getResolvedPersona(authorized.conversation.astrologerId),
      getAiRuntimeConfiguration(),
    ]);
    if (!persona) return NextResponse.json({ error: "AI consultant not found." }, { status: 404 });
    if (!runtime.supportedLanguages.includes(language) || !persona.configuration.languages.includes(language)) {
      return NextResponse.json({ error: "That language is not currently enabled for this consultant." }, { status: 400 });
    }

    const messageReservation = await reserveMessage(session.uid, conversationId, messageId, text, language);
    if (messageReservation === "not-found") return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    if (messageReservation === "busy") {
      return NextResponse.json({ error: "A response is already being prepared for this conversation." }, { status: 409 });
    }
    if (messageReservation === "conflict") {
      return NextResponse.json({ error: "This message was already sent or cannot be retried." }, { status: 409 });
    }
    if ("alreadyCompleted" in messageReservation) {
      const responseStream = createResponseStream(async (emit) => {
        for (const chunk of chunkByCodePoint(messageReservation.text, 36)) {
          emit("delta", { text: chunk });
        }
        emit("done", { messageId: messageReservation.assistantMessageId, status: messageReservation.status });
      });
      return new Response(responseStream, {
        headers: {
          "Cache-Control": "no-cache, no-transform",
          "Connection": "keep-alive",
          "Content-Type": "text/event-stream; charset=utf-8",
          "X-Accel-Buffering": "no",
        },
      });
    }
    const activeReservation = messageReservation;
    reservation = activeReservation;

    const recentMessages = await loadRecentMessages(activeReservation.conversationReference, activeReservation.userMessageSequence);
    const knowledge = await findRelevantKnowledge(text, persona.configuration.knowledgeCategories);
    const responseStream = createResponseStream(async (emit) => {
      let stage = "generation";
      try {
        const generated = await generateAssistantResponse({
          persona: persona.configuration,
          runtime,
          language,
          currentMessage: text,
          conversationSummary: activeReservation.summary,
          recentMessages,
          knowledge,
        });
        stage = "persistence";
        await finishAssistantMessage(activeReservation, generated.text, generated.status);
        if (generated.status === "complete") {
          try {
            await maybeUpdateConversationSummary(activeReservation, (summary, messages) =>
              generateConversationSummary(runtime, summary, messages),
            );
          } catch (error) {
            console.warn("Could not refresh a conversation summary.", { code: errorCode(error) });
          }
        }
        for (const chunk of chunkByCodePoint(generated.text, 36)) {
          emit("delta", { text: chunk });
        }
        emit("done", { messageId: activeReservation.assistantMessageId, status: generated.status });
      } catch (error) {
        console.error("Chat message request failed.", { code: errorCode(error), stage });
        try {
          await failAssistantMessage(activeReservation);
        } catch (persistError) {
          console.error("Could not mark a failed assistant message.", { code: errorCode(persistError) });
        }
        emit("error", {
          message: getUserFacingError(error),
          retryable: true,
        });
      }
    });

    return new Response(responseStream, {
      headers: {
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
        "Content-Type": "text/event-stream; charset=utf-8",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    if (reservation) {
      try {
        await failAssistantMessage(reservation);
      } catch (persistError) {
        console.error("Could not release a failed chat request.", { code: errorCode(persistError) });
      }
    }
    console.error("Could not prepare chat request.", { code: errorCode(error) });
    const message = ["model-not-configured", "api-key-not-configured"].includes(errorCode(error))
      ? "AI chat is not configured yet. Please contact the site administrator."
      : "Chat is temporarily unavailable. Please try again.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}

function createResponseStream(
  generate: (emit: (event: string, value: Record<string, unknown>) => void) => Promise<void>,
) {
  let disconnected = false;
  return new ReadableStream<Uint8Array>({
    start(controller) {
      const emit = (event: string, value: Record<string, unknown>) => {
        if (disconnected) return;
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(value)}\n\n`));
      };
      void generate(emit).catch((error) => {
        console.error("Chat response stream failed.", { code: errorCode(error) });
        emit("error", { message: getUserFacingError(error), retryable: true });
      }).finally(() => {
        if (!disconnected) controller.close();
      });
    },
    cancel() {
      disconnected = true;
    },
  });
}

function chunkByCodePoint(value: string, size: number) {
  const characters = Array.from(value);
  const chunks: string[] = [];
  for (let index = 0; index < characters.length; index += size) {
    chunks.push(characters.slice(index, index + size).join(""));
  }
  return chunks;
}

function errorCode(error: unknown) {
  if (typeof error === "object" && error !== null && "code" in error) return String(error.code);
  if (error instanceof Error && error.message.includes("GEMINI_MODEL")) return "model-not-configured";
  if (error instanceof Error && error.message.includes("GEMINI_API_KEY")) return "api-key-not-configured";
  return "unknown";
}

function getUserFacingError(error: unknown) {
  const code = errorCode(error);
  if (code === "model-not-configured" || code === "api-key-not-configured") {
    return "AI chat is not configured yet. Please contact the site administrator.";
  }
  return "We couldn't generate a response just now. Your message is saved; please retry.";
}
