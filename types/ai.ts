import type { Astrologer } from "@/types";
import type { ChatLanguage } from "@/types/chat";
import type { FirestoreTimestamp } from "@/types/firestore";

export const ASTROLOGY_KNOWLEDGE_CATEGORIES = [
  "zodiac-signs",
  "astrology-houses",
  "planetary-meanings",
  "nakshatras",
  "vedic-astrology",
  "birth-chart-interpretation",
  "marriage-compatibility",
  "career-astrology",
  "relationship-astrology",
  "numerology",
  "tarot-meanings",
] as const;

export type AstrologyKnowledgeCategory = (typeof ASTROLOGY_KNOWLEDGE_CATEGORIES)[number];

export interface AstrologyKnowledgeArticle {
  id: string;
  category: AstrologyKnowledgeCategory;
  title: string;
  content: string;
  keywords: string[];
  source: string;
  sourceType: "traditional-interpretation" | "educational-overview";
  uncertainty: string;
  published: boolean;
}

export interface AiPersonaConfiguration {
  astrologerId: string;
  name: string;
  specialty: string;
  systemInstruction: string;
  communicationStyle: string;
  responsePersonality: string;
  languages: ChatLanguage[];
  knowledgeCategories: AstrologyKnowledgeCategory[];
}

export interface AiRuntimeConfiguration {
  model: string;
  temperature: number;
  maxOutputTokens: number;
  maxResponseCharacters: number;
  supportedLanguages: ChatLanguage[];
}

export interface AiRuntimeConfigurationDocument extends AiRuntimeConfiguration {
  updatedAt: FirestoreTimestamp;
}

export interface AiPersonaConfigurationDocument extends AiPersonaConfiguration {
  updatedAt: FirestoreTimestamp;
}

export interface AstrologyKnowledgeDocument extends AstrologyKnowledgeArticle {
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export interface ServerRateLimitDocument {
  bucket: string;
  count: number;
  windowStartedAt: number;
  expiresAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export interface ResolvedPersona {
  profile: Astrologer;
  configuration: AiPersonaConfiguration;
}
