import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { DEFAULT_AI_PERSONAS, DEFAULT_AI_RUNTIME_CONFIGURATION } from "@/data/ai-personas";
import { getAiRuntimeConfiguration, getResolvedPersona, PERSONA_COLLECTION } from "@/lib/ai/personas";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { getJsonRequestError, isRecord, readRequestJson, requireAdminSession } from "@/lib/chat/api";
import { ASTROLOGY_KNOWLEDGE_CATEGORIES } from "@/types/ai";
import type { ChatLanguage } from "@/types/chat";

export const runtime = "nodejs";

const languages = new Set<ChatLanguage>(["en", "hi", "bn"]);

export async function GET() {
  const { response } = await requireAdminSession();
  if (response) return response;
  try {
    const [runtime, personas] = await Promise.all([
      getAiRuntimeConfiguration(),
      Promise.all(Object.keys(DEFAULT_AI_PERSONAS).map(async (slug) => {
        const persona = await getResolvedPersona(slug);
        return persona?.configuration;
      })),
    ]);
    return NextResponse.json({
      runtime,
      defaults: DEFAULT_AI_RUNTIME_CONFIGURATION,
      personas: personas.filter((persona) => persona !== undefined),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load AI configuration.", { code: errorCode(error) });
    return NextResponse.json({ error: "AI configuration is temporarily unavailable." }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  const requestError = getJsonRequestError(request, 16_384);
  if (requestError) return requestError;
  const { response } = await requireAdminSession();
  if (response) return response;
  const parsed = await readRequestJson(request, 16_384);
  if (parsed.error) return NextResponse.json({ error: parsed.error.message }, { status: parsed.error.status });
  if (!isRecord(parsed.body) || !isRecord(parsed.body.configuration)) {
    return NextResponse.json({ error: "Invalid AI configuration." }, { status: 400 });
  }

  const { scope, id, configuration } = parsed.body;
  if (scope === "runtime") {
    const validated = validateRuntimeConfiguration(configuration);
    if (!validated) {
      return NextResponse.json({ error: "Runtime configuration contains invalid values." }, { status: 400 });
    }
    try {
      await getAdminFirestore().collection(PERSONA_COLLECTION).doc("runtime").set({
        ...validated,
        updatedAt: FieldValue.serverTimestamp(),
      }, { merge: true });
      return NextResponse.json({ saved: true });
    } catch (error) {
      console.error("Could not update AI runtime configuration.", { code: errorCode(error) });
      return NextResponse.json({ error: "AI configuration could not be saved." }, { status: 503 });
    }
  }

  if (scope === "persona" && typeof id === "string" && DEFAULT_AI_PERSONAS[id]) {
    const validated = validatePersonaConfiguration(configuration);
    if (!validated) {
      return NextResponse.json({ error: "Persona configuration contains invalid values." }, { status: 400 });
    }
    try {
      await getAdminFirestore().collection(PERSONA_COLLECTION).doc("personas")
        .collection("items").doc(id).set({
          ...validated,
          updatedAt: FieldValue.serverTimestamp(),
        }, { merge: true });
      return NextResponse.json({ saved: true });
    } catch (error) {
      console.error("Could not update an AI persona.", { code: errorCode(error) });
      return NextResponse.json({ error: "Persona configuration could not be saved." }, { status: 503 });
    }
  }

  return NextResponse.json({ error: "Choose a valid configuration scope." }, { status: 400 });
}

function validateRuntimeConfiguration(value: Record<string, unknown>) {
  if (
    typeof value.model !== "string"
    || !/^[A-Za-z0-9._-]{1,100}$/.test(value.model)
    || typeof value.temperature !== "number"
    || value.temperature < 0
    || value.temperature > 1
    || !Number.isInteger(value.maxOutputTokens)
    || Number(value.maxOutputTokens) < 100
    || Number(value.maxOutputTokens) > 1500
    || !Number.isInteger(value.maxResponseCharacters)
    || Number(value.maxResponseCharacters) < 300
    || Number(value.maxResponseCharacters) > 6000
    || !Array.isArray(value.supportedLanguages)
    || value.supportedLanguages.length === 0
    || value.supportedLanguages.length > 3
    || value.supportedLanguages.some((language) => typeof language !== "string" || !languages.has(language as ChatLanguage))
  ) {
    return null;
  }
  return {
    model: value.model,
    temperature: value.temperature,
    maxOutputTokens: value.maxOutputTokens,
    maxResponseCharacters: value.maxResponseCharacters,
    supportedLanguages: [...new Set(value.supportedLanguages as ChatLanguage[])],
  };
}

function validatePersonaConfiguration(value: Record<string, unknown>) {
  const validCategories = new Set<string>(ASTROLOGY_KNOWLEDGE_CATEGORIES);
  if (
    typeof value.specialty !== "string"
    || !value.specialty.trim()
    || value.specialty.length > 120
    || typeof value.systemInstruction !== "string"
    || !value.systemInstruction.trim()
    || value.systemInstruction.length > 8000
    || typeof value.communicationStyle !== "string"
    || !value.communicationStyle.trim()
    || value.communicationStyle.length > 1000
    || typeof value.responsePersonality !== "string"
    || !value.responsePersonality.trim()
    || value.responsePersonality.length > 1000
    || !Array.isArray(value.languages)
    || value.languages.length === 0
    || value.languages.length > 3
    || value.languages.some((language) => typeof language !== "string" || !languages.has(language as ChatLanguage))
    || !Array.isArray(value.knowledgeCategories)
    || value.knowledgeCategories.length === 0
    || value.knowledgeCategories.length > ASTROLOGY_KNOWLEDGE_CATEGORIES.length
    || value.knowledgeCategories.some((category) => typeof category !== "string" || !validCategories.has(category))
  ) {
    return null;
  }
  return {
    specialty: value.specialty.trim(),
    systemInstruction: value.systemInstruction.trim(),
    communicationStyle: value.communicationStyle.trim(),
    responsePersonality: value.responsePersonality.trim(),
    languages: [...new Set(value.languages as ChatLanguage[])],
    knowledgeCategories: [...new Set(value.knowledgeCategories as string[])],
  };
}

function errorCode(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error ? String(error.code) : "unknown";
}
