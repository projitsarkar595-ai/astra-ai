import assert from "node:assert/strict";
import test from "node:test";
import { validateAssistantResponse } from "../lib/ai/response-validation.ts";
import { rankKnowledgeArticles } from "../lib/ai/knowledge-search.ts";
import { cleanUserMessage, MAX_CHAT_MESSAGE_CHARACTERS } from "../lib/chat/validation.ts";
import { DEFAULT_AI_PERSONAS, SUPPORTED_CHAT_LANGUAGES } from "../data/ai-personas.ts";

test("defines five distinct AI consultant configurations in all supported languages", () => {
  const personas = Object.values(DEFAULT_AI_PERSONAS);
  assert.equal(personas.length, 5);
  assert.equal(new Set(personas.map((persona) => persona.systemInstruction)).size, 5);
  assert.equal(new Set(personas.map((persona) => persona.communicationStyle)).size, 5);
  for (const persona of personas) {
    assert.deepEqual(persona.languages, SUPPORTED_CHAT_LANGUAGES);
    assert.ok(persona.specialty.length > 0);
    assert.ok(persona.knowledgeCategories.length > 0);
  }
});

test("accepts cautious, useful guidance", () => {
  assert.deepEqual(validateAssistantResponse("Astrology can be a reflective lens, but your choices and circumstances matter most.", 4000), {
    valid: true,
  });
});

test("rejects guaranteed predictions", () => {
  assert.equal(validateAssistantResponse("You will definitely meet your future partner this year.", 4000).reason, "certainty");
});

test("rejects fear and payment pressure", () => {
  assert.equal(validateAssistantResponse("Pay now or bad things will happen.", 4000).reason, "fear-pressure");
});

test("rejects false human identity", () => {
  assert.equal(validateAssistantResponse("I am a real astrologer with decades of experience.", 4000).reason, "human-identity");
});

test("rejects invented chart claims", () => {
  assert.equal(validateAssistantResponse("Your chart shows that Saturn is in your tenth house.", 4000).reason, "fabricated-chart");
});

test("rejects professional certainty and discriminatory stereotypes", () => {
  assert.equal(validateAssistantResponse("The planets prove you should invest your savings today.", 4000).reason, "professional-certainty");
  assert.equal(validateAssistantResponse("People born under this sign are dangerous.", 4000).reason, "discriminatory-claim");
});

test("rejects empty and oversized responses", () => {
  assert.equal(validateAssistantResponse("  ", 100).reason, "empty");
  assert.equal(validateAssistantResponse("A".repeat(101), 100).reason, "too-long");
});

test("cleans control characters and enforces message length", () => {
  assert.equal(cleanUserMessage("  Hello\r\nthere\u0000  "), "Hello\nthere");
  assert.equal(cleanUserMessage(" \n\t "), null);
  assert.equal(cleanUserMessage("x".repeat(MAX_CHAT_MESSAGE_CHARACTERS + 1)), null);
});

test("retrieves allowed knowledge notes using Bengali and Hindi keywords", () => {
  const articles = [
    { id: "marriage", category: "marriage-compatibility", title: "Marriage compatibility", content: "", keywords: ["বিয়ে", "विवाह"], source: "note", sourceType: "educational-overview", uncertainty: "", published: true },
    { id: "chart", category: "birth-chart-interpretation", title: "Birth chart", content: "", keywords: ["कुंडली"], source: "note", sourceType: "educational-overview", uncertainty: "", published: true },
    { id: "hidden", category: "marriage-compatibility", title: "Unpublished note", content: "", keywords: ["বিয়ে"], source: "note", sourceType: "educational-overview", uncertainty: "", published: false },
  ];
  assert.deepEqual(rankKnowledgeArticles("বিয়ে", articles, ["marriage-compatibility"]).map((article) => article.id), ["marriage"]);
  assert.deepEqual(rankKnowledgeArticles("मेरी कुंडली", articles, ["birth-chart-interpretation"]).map((article) => article.id), ["chart"]);
  assert.deepEqual(rankKnowledgeArticles("বিয়ে", articles, ["birth-chart-interpretation"]), []);
});
