import { NextResponse } from "next/server";
import { requireUserSession } from "@/lib/chat/api";
import { getConversation } from "@/lib/chat/store";
import { isValidConversationId } from "@/lib/chat/validation";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ conversationId: string }> },
) {
  const { session, response } = await requireUserSession();
  if (response) return response;
  const { conversationId } = await params;
  if (!isValidConversationId(conversationId)) {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }

  const beforeValue = new URL(request.url).searchParams.get("beforeSequence");
  const beforeSequence = beforeValue === null ? undefined : Number(beforeValue);
  if (beforeSequence !== undefined && (!Number.isSafeInteger(beforeSequence) || beforeSequence < 1)) {
    return NextResponse.json({ error: "Invalid message cursor." }, { status: 400 });
  }

  try {
    const result = await getConversation(session.uid, conversationId, beforeSequence);
    if (!result) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load conversation.", { code: getErrorCode(error) });
    return NextResponse.json({ error: "Conversation is temporarily unavailable." }, { status: 503 });
  }
}

function getErrorCode(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error ? String(error.code) : "unknown";
}
