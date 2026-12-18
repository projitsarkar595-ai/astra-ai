import { NextResponse } from "next/server";
import { DEFAULT_AI_PERSONAS } from "@/data/ai-personas";
import { requireUserSession, getJsonRequestError, isRecord, readRequestJson } from "@/lib/chat/api";
import { createConversation, listConversations } from "@/lib/chat/store";
import { consumeRateLimit } from "@/lib/chat/rate-limit";
import { isChatLanguage } from "@/lib/chat/validation";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { session, response } = await requireUserSession();
  if (response) return response;
  const astrologerId = new URL(request.url).searchParams.get("astrologerId") ?? undefined;
  if (astrologerId && !DEFAULT_AI_PERSONAS[astrologerId]) {
    return NextResponse.json({ error: "Unknown AI consultant." }, { status: 400 });
  }

  try {
    const conversations = await listConversations(session.uid, astrologerId);
    return NextResponse.json({ conversations }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load conversations.", { code: getErrorCode(error) });
    return NextResponse.json({ error: "Conversations are temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const requestError = getJsonRequestError(request, 2048);
  if (requestError) return requestError;
  const { session, response } = await requireUserSession();
  if (response) return response;
  const parsed = await readRequestJson(request, 2048);
  if (parsed.error) return NextResponse.json({ error: parsed.error.message }, { status: parsed.error.status });
  if (!isRecord(parsed.body)) {
    return NextResponse.json({ error: "Invalid conversation request." }, { status: 400 });
  }

  const { astrologerId, language } = parsed.body;
  if (typeof astrologerId !== "string" || !DEFAULT_AI_PERSONAS[astrologerId] || !isChatLanguage(language)) {
    return NextResponse.json({ error: "Choose an AI consultant and a supported language." }, { status: 400 });
  }

  try {
    if (!await consumeRateLimit(session.uid, "conversation-create", 12, 60_000)) {
      return NextResponse.json({ error: "Please wait before creating another conversation." }, { status: 429 });
    }
    const conversation = await createConversation(session.uid, astrologerId, language);
    return NextResponse.json({ conversation }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not create conversation.", { code: getErrorCode(error) });
    return NextResponse.json({ error: "A new conversation could not be created." }, { status: 503 });
  }
}

function getErrorCode(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error ? String(error.code) : "unknown";
}
