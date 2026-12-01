// LLM in Java (GenAI) pages added in the P1 audit: tokens, temperature, prompts, agents, cost, LangChain4j,
// RAG chatbot and support assistant. Each id is an existing Index row; days and coming flags stay as they were.
// Part C (Dec 2026 gaps) adds llm-basics (so every LLM row now has a page) and llm-mcp. The "Coming" pill check in
// checks/topic-pages-hld-browser.mjs now uses a synthetic fixture row instead of a real topic without a page.
import { llmPagesA } from './topic-pages-llm-a.js';
import { llmPagesB } from './topic-pages-llm-b.js';
import { llmPagesC } from './topic-pages-llm-c.js';

export const topicPagesLlm = { ...llmPagesA, ...llmPagesB, ...llmPagesC };
