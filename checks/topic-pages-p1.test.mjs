// P1 subjects (new Index ids approved by Deepak): Kafka & Messaging, Redis & Caching, Resilience & Observability,
// Spring AI & RAG (filling the existing LLM rows) and DSA Patterns. Every page fills a parent Index row, meets the
// topic-page bar, and shows a Java 21 model whose source and stdout match the file on disk exactly.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { topicIndexV2, topicProgressStatus } from '../topic-index-v2.js';
import { assertPage } from './page-rules.mjs';
import { topicPagesKafka } from '../topic-pages-kafka.js';
import { topicPagesRedis } from '../topic-pages-redis.js';
import { topicPagesResilience } from '../topic-pages-resilience.js';
import { topicPagesSai } from '../topic-pages-sai.js';

const repo = new URL('../', import.meta.url);
export const p1 = [
  { subject: 'kafka', pages: topicPagesKafka, prefix: 'Kafka', count: 5 },
  { subject: 'redis', pages: topicPagesRedis, prefix: 'Redis', count: 5 },
  { subject: 'resilience', pages: topicPagesResilience, prefix: 'Resil', count: 5 },
  { subject: 'llm', pages: topicPagesSai, prefix: 'Sai', count: 8 }
];

test('P1 pages fill parent rows of their subject; scheduled days and the coming rule are unchanged', () => {
  for (const { subject, pages, count } of p1) {
    const s = topicIndexV2.subjects.find(x => x.id === subject);
    assert.ok(s, subject);
    const parents = new Map(s.topics.map(t => [t.id, t]));
    assert.equal(Object.keys(pages).length, count, subject + ' page count');
    for (const [id, page] of Object.entries(pages)) {
      assert.ok(parents.has(id), id + ' is a parent row of ' + subject);
      assert.equal(page.id, id);
      const row = parents.get(id);
      assert.equal(row.coming, row.days.length === 0, id);
      assert.equal(topicProgressStatus(row, {}, {}, true), 'not-studied', id);
    }
  }
});

test('P1 pages meet the topic-page bar (10 questions: 2 basic, 2 mid, 3 senior, 3 scenario)', () => {
  for (const { pages } of p1) for (const [id, page] of Object.entries(pages)) {
    assertPage(page, id);
    assert.deepEqual(page.questions.map(q => q.level), ['basic', 'basic', 'mid', 'mid', 'senior', 'senior', 'senior', 'scenario', 'scenario', 'scenario'], id);
    assert.ok(page.questions.every(q => q.followups.length >= 2), id);
  }
});

test('P1 Java models match their files and deterministic JDK 21 stdout', () => {
  const java = process.env.JAVA || 'java';
  assert.match(execFileSync(java, ['--version'], { encoding: 'utf8' }), /^(?:openjdk|java) 21\./u);
  const files = readdirSync(new URL('notes/java-examples/', repo));
  for (const { pages, prefix } of p1) {
    const models = Object.values(pages).map(p => p.code);
    assert.ok(models.every(Boolean), prefix + ': every page has a model');
    const mine = files.filter(f => f.startsWith(prefix) && f.endsWith('.java')).map(f => 'notes/java-examples/' + f);
    assert.deepEqual(new Set(models.map(m => m.file)), new Set(mine), prefix + ' files');
    for (const model of models) {
      assert.equal(model.text, readFileSync(new URL(model.file, repo), 'utf8'), model.file);
      assert.equal(execFileSync(java, [model.file], { cwd: repo, encoding: 'utf8', timeout: 30000 }), model.expected, model.file);
    }
  }
});
