import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { validateKnowledgeArticle } from "@/lib/ai/knowledge-validation";
import { getJsonRequestError, isRecord, readRequestJson, requireAdminSession } from "@/lib/chat/api";

export const runtime = "nodejs";

export async function GET() {
  const { response } = await requireAdminSession();
  if (response) return response;
  try {
    const snapshot = await getAdminFirestore().collection("astrologyKnowledge").limit(100).get();
    const articles = snapshot.docs.map((document) => document.data())
      .sort((left, right) => String(left.category).localeCompare(String(right.category)));
    return NextResponse.json({ articles }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load AI knowledge articles.", { code: errorCode(error) });
    return NextResponse.json({ error: "Knowledge articles are temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const requestError = getJsonRequestError(request, 12_288);
  if (requestError) return requestError;
  const { response } = await requireAdminSession();
  if (response) return response;
  const parsed = await readRequestJson(request, 12_288);
  if (parsed.error) return NextResponse.json({ error: parsed.error.message }, { status: parsed.error.status });
  const article = isRecord(parsed.body) ? validateKnowledgeArticle(parsed.body) : null;
  if (!article) return NextResponse.json({ error: "Knowledge article contains invalid values." }, { status: 400 });

  try {
    await getAdminFirestore().collection("astrologyKnowledge").doc(article.id).create({
      ...article,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return NextResponse.json({ created: true }, { status: 201 });
  } catch (error) {
    if (errorCode(error) === "6" || errorCode(error) === "already-exists") {
      return NextResponse.json({ error: "An article with that ID already exists." }, { status: 409 });
    }
    console.error("Could not create an AI knowledge article.", { code: errorCode(error) });
    return NextResponse.json({ error: "Knowledge article could not be created." }, { status: 503 });
  }
}

function errorCode(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error ? String(error.code) : "unknown";
}
