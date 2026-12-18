import { ASTROLOGY_KNOWLEDGE_CATEGORIES, type AstrologyKnowledgeArticle } from "@/types/ai";

export function validateKnowledgeArticle(value: Record<string, unknown>): AstrologyKnowledgeArticle | null {
  const categories = new Set<string>(ASTROLOGY_KNOWLEDGE_CATEGORIES);
  if (
    typeof value.id !== "string"
    || !/^[a-z0-9-]{2,80}$/.test(value.id)
    || typeof value.category !== "string"
    || !categories.has(value.category)
    || typeof value.title !== "string"
    || !value.title.trim()
    || value.title.length > 140
    || typeof value.content !== "string"
    || !value.content.trim()
    || value.content.length > 5000
    || !Array.isArray(value.keywords)
    || value.keywords.length > 30
    || value.keywords.some((keyword) => typeof keyword !== "string" || !keyword.trim() || keyword.length > 80)
    || typeof value.source !== "string"
    || !value.source.trim()
    || value.source.length > 200
    || (value.sourceType !== "traditional-interpretation" && value.sourceType !== "educational-overview")
    || typeof value.uncertainty !== "string"
    || !value.uncertainty.trim()
    || value.uncertainty.length > 500
    || typeof value.published !== "boolean"
  ) {
    return null;
  }
  return {
    id: value.id,
    category: value.category as AstrologyKnowledgeArticle["category"],
    title: value.title.trim(),
    content: value.content.trim(),
    keywords: value.keywords.map((keyword) => (keyword as string).trim()),
    source: value.source.trim(),
    sourceType: value.sourceType,
    uncertainty: value.uncertainty.trim(),
    published: value.published,
  };
}
