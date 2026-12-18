import "server-only";

import { getAdminFirestore } from "@/lib/firebase/admin";
import { rankKnowledgeArticles } from "@/lib/ai/knowledge-search";
import { ASTROLOGY_KNOWLEDGE_CATEGORIES, type AstrologyKnowledgeArticle, type AstrologyKnowledgeCategory } from "@/types/ai";

function asArticle(value: FirebaseFirestore.DocumentData): AstrologyKnowledgeArticle | null {
  const category = ASTROLOGY_KNOWLEDGE_CATEGORIES.find((candidate) => candidate === value.category);
  if (
    typeof value.id !== "string"
    || !category
    || typeof value.title !== "string"
    || typeof value.content !== "string"
    || !Array.isArray(value.keywords)
    || typeof value.source !== "string"
    || typeof value.uncertainty !== "string"
    || value.published !== true
  ) {
    return null;
  }
  return {
    id: value.id,
    category,
    title: value.title,
    content: value.content,
    keywords: value.keywords.filter((keyword: unknown): keyword is string => typeof keyword === "string"),
    source: value.source,
    sourceType: value.sourceType === "traditional-interpretation" ? value.sourceType : "educational-overview",
    uncertainty: value.uncertainty,
    published: true,
  };
}

export async function findRelevantKnowledge(
  question: string,
  allowedCategories: AstrologyKnowledgeCategory[],
) {
  const snapshot = await getAdminFirestore().collection("astrologyKnowledge")
    .where("published", "==", true)
    .limit(100)
    .get();
  const articles = snapshot.docs
    .map((document) => asArticle(document.data()))
    .filter((article): article is AstrologyKnowledgeArticle => article !== null);
  return rankKnowledgeArticles(question, articles, allowedCategories);
}

export function formatKnowledgeContext(articles: AstrologyKnowledgeArticle[]) {
  if (articles.length === 0) return "No relevant knowledge notes were found. Do not invent a tradition-specific fact; answer generally or ask a useful follow-up.";
  return articles.map((article) => [
    `Topic: ${article.title}`,
    `Interpretive context: ${article.content}`,
    `Source metadata: ${article.source} (${article.sourceType}).`,
    `Uncertainty: ${article.uncertainty}`,
  ].join("\n")).join("\n\n");
}
