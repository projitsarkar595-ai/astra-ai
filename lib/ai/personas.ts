import "server-only";

import { getAstrologer } from "@/data/astrologers";
import { DEFAULT_AI_PERSONAS, DEFAULT_AI_RUNTIME_CONFIGURATION } from "@/data/ai-personas";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { SUPPORTED_CHAT_LANGUAGES } from "@/data/ai-personas";
import type { AiPersonaConfiguration, AiRuntimeConfiguration, ResolvedPersona } from "@/types/ai";
import type { ChatLanguage } from "@/types/chat";

const PERSONA_COLLECTION = "aiConfiguration";
const LANGUAGE_SET = new Set<ChatLanguage>(SUPPORTED_CHAT_LANGUAGES);

function isLanguage(value: unknown): value is ChatLanguage {
  return typeof value === "string" && LANGUAGE_SET.has(value as ChatLanguage);
}

function parseRuntimeConfiguration(
  value: FirebaseFirestore.DocumentData | undefined,
): AiRuntimeConfiguration {
  const environmentModel = process.env.GEMINI_MODEL?.trim();
  const model = typeof value?.model === "string" ? value.model.trim() : environmentModel;
  if (!model || model.length > 100) {
    throw new Error("GEMINI_MODEL must name a supported Gemini model.");
  }

  const temperature = typeof value?.temperature === "number" && value.temperature >= 0 && value.temperature <= 1
    ? value.temperature
    : DEFAULT_AI_RUNTIME_CONFIGURATION.temperature;
  const maxOutputTokens = typeof value?.maxOutputTokens === "number"
    ? Math.max(100, Math.min(1500, Math.floor(value.maxOutputTokens)))
    : DEFAULT_AI_RUNTIME_CONFIGURATION.maxOutputTokens;
  const maxResponseCharacters = typeof value?.maxResponseCharacters === "number"
    ? Math.max(300, Math.min(6000, Math.floor(value.maxResponseCharacters)))
    : DEFAULT_AI_RUNTIME_CONFIGURATION.maxResponseCharacters;
  const configuredLanguages = Array.isArray(value?.supportedLanguages)
    ? value.supportedLanguages.filter(isLanguage)
    : DEFAULT_AI_RUNTIME_CONFIGURATION.supportedLanguages;

  return {
    model,
    temperature,
    maxOutputTokens,
    maxResponseCharacters,
    supportedLanguages: configuredLanguages.length > 0 ? configuredLanguages : SUPPORTED_CHAT_LANGUAGES,
  };
}

function parsePersonaConfiguration(
  value: FirebaseFirestore.DocumentData | undefined,
  fallback: AiPersonaConfiguration,
): AiPersonaConfiguration {
  if (!value) return fallback;
  const languages = Array.isArray(value.languages) ? value.languages.filter(isLanguage) : fallback.languages;
  const categories = Array.isArray(value.knowledgeCategories)
    ? value.knowledgeCategories.filter((category): category is AiPersonaConfiguration["knowledgeCategories"][number] =>
      fallback.knowledgeCategories.includes(category),
    )
    : fallback.knowledgeCategories;

  return {
    ...fallback,
    specialty: typeof value.specialty === "string" && value.specialty.trim()
      ? value.specialty.trim().slice(0, 120)
      : fallback.specialty,
    systemInstruction: typeof value.systemInstruction === "string" && value.systemInstruction.trim()
      ? value.systemInstruction.trim().slice(0, 8000)
      : fallback.systemInstruction,
    communicationStyle: typeof value.communicationStyle === "string" && value.communicationStyle.trim()
      ? value.communicationStyle.trim().slice(0, 1000)
      : fallback.communicationStyle,
    responsePersonality: typeof value.responsePersonality === "string" && value.responsePersonality.trim()
      ? value.responsePersonality.trim().slice(0, 1000)
      : fallback.responsePersonality,
    languages: languages.length > 0 ? languages : fallback.languages,
    knowledgeCategories: categories.length > 0 ? categories : fallback.knowledgeCategories,
  };
}

export async function getResolvedPersona(slug: string): Promise<ResolvedPersona | null> {
  const profile = getAstrologer(slug);
  const defaults = DEFAULT_AI_PERSONAS[slug];
  if (!profile || !defaults) return null;
  const snapshot = await getAdminFirestore().collection(PERSONA_COLLECTION).doc("personas")
    .collection("items").doc(slug).get();
  return {
    profile,
    configuration: parsePersonaConfiguration(snapshot.data(), defaults),
  };
}

export async function getAiRuntimeConfiguration(): Promise<AiRuntimeConfiguration> {
  const snapshot = await getAdminFirestore().collection(PERSONA_COLLECTION).doc("runtime").get();
  return parseRuntimeConfiguration(snapshot.data());
}

export { PERSONA_COLLECTION };
