import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/auth/request";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { getJsonRequestError, isRecord, readRequestJson, requireAdminSession } from "@/lib/chat/api";
import { validateKnowledgeArticle } from "@/lib/ai/knowledge-validation";

export const runtime = "nodejs";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ articleId: string }> },
) {
  const requestError = getJsonRequestError(request, 12_288);
  if (requestError) return requestError;
  const { response } = await requireAdminSession();
  if (response) return response;
  const { articleId } = await params;
  const parsed = await readRequestJson(request, 12_288);
  if (parsed.error) return NextResponse.json({ error: parsed.error.message }, { status: parsed.error.status });
  const article = isRecord(parsed.body) ? validateKnowledgeArticle(parsed.body) : null;
  if (!article || article.id !== articleId) {
    return NextResponse.json({ error: "Knowledge article contains invalid values." }, { status: 400 });
  }
  try {
    await getAdminFirestore().collection("astrologyKnowledge").doc(articleId).set({
      ...article,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    return NextResponse.json({ updated: true });
  } catch (error) {
    console.error("Could not update an AI knowledge article.", { code: errorCode(error) });
    return NextResponse.json({ error: "Knowledge article could not be updated." }, { status: 503 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ articleId: string }> },
) {
  const { response } = await requireAdminSession();
  if (response) return response;
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Request origin was not accepted." }, { status: 403 });
  }
  const { articleId } = await params;
  if (!/^[a-z0-9-]{2,80}$/.test(articleId)) {
    return NextResponse.json({ error: "Knowledge article not found." }, { status: 404 });
  }
  try {
    const reference = getAdminFirestore().collection("astrologyKnowledge").doc(articleId);
    const snapshot = await reference.get();
    if (!snapshot.exists) return NextResponse.json({ error: "Knowledge article not found." }, { status: 404 });
    await reference.delete();
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Could not delete an AI knowledge article.", { code: errorCode(error) });
    return NextResponse.json({ error: "Knowledge article could not be deleted." }, { status: 503 });
  }
}

function errorCode(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error ? String(error.code) : "unknown";
}
