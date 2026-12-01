// LLM in Java (GenAI) pages added in the P1 audit: tokens, temperature, prompts, agents, cost, LangChain4j,
// RAG chatbot and support assistant. Each id is an existing Index row; days and coming flags stay as they were.
// llm-basics stays without a page on purpose: the HLD browser check (checks/topic-pages-hld-browser.mjs) uses it as the fixture for the
// "Coming" pill on a scheduled row (Day 35) and for the parent-day fallback of llm-train-infer.
import { llmPagesA } from './topic-pages-llm-a.js';
import { llmPagesB } from './topic-pages-llm-b.js';

export const topicPagesLlm = { ...llmPagesA, ...llmPagesB };
