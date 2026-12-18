import type { AstrologyKnowledgeArticle, AstrologyKnowledgeCategory } from "@/types/ai";

function tokenize(value: string) {
  return value.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

export function rankKnowledgeArticles(
  question: string,
  articles: AstrologyKnowledgeArticle[],
  allowedCategories: AstrologyKnowledgeCategory[],
  limit = 4,
) {
  const queryTokens = new Set(tokenize(question));
  if (queryTokens.size === 0) return [];

  return articles
    .filter((article) => article.published && allowedCategories.includes(article.category))
    .map((article) => {
      const keywordTokens = new Set(article.keywords.flatMap(tokenize));
      const titleTokens = new Set(tokenize(article.title));
      let score = 0;
      for (const token of queryTokens) {
        if (keywordTokens.has(token)) score += 3;
        if (titleTokens.has(token)) score += 2;
      }
      return { article, score };
    })
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, Math.max(0, limit))
    .map(({ article }) => article);
}
