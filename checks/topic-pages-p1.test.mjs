// P1 subjects (new Index ids approved by Deepak): Kafka & Messaging, Redis & Caching, Resilience & Observability,
// Spring AI & RAG plus the other LLM pages (filling the existing LLM rows) and DSA Patterns. Every page fills a parent Index row, meets the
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
import { topicPagesLlm } from '../topic-pages-llm.js';
import { topicPagesDsa } from '../topic-pages-dsa.js';
import { dsaProblems, leetcodeUrl } from '../topic-dsa-problems.js';

const repo = new URL('../', import.meta.url);
export const p1 = [
  { subject: 'kafka', pages: topicPagesKafka, prefix: 'Kafka', count: 5 },
  { subject: 'redis', pages: topicPagesRedis, prefix: 'Redis', count: 5 },
  { subject: 'resilience', pages: topicPagesResilience, prefix: 'Resil', count: 5 },
  { subject: 'llm', pages: topicPagesSai, prefix: 'Sai', count: 8 },
  { subject: 'llm', pages: topicPagesLlm, prefix: 'Llm', count: 10 },
  { subject: 'dsa', pages: topicPagesDsa, prefix: 'Dsa', count: 16 }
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

test('DSA practice lists match the saved LeetCode GraphQL response: Medium, free, unique, about 150', () => {
  const fixture = JSON.parse(readFileSync(new URL('checks/dsa-leetcode.json', repo), 'utf8'));
  const dsa = topicIndexV2.subjects.find(s => s.id === 'dsa');
  assert.deepEqual(Object.keys(dsaProblems), dsa.topics.map(t => t.id));
  assert.deepEqual(Object.keys(fixture.patterns), dsa.topics.map(t => t.id));
  const all = Object.values(dsaProblems).flat();
  // About 150 before Dec 2026 (158); tries and union-find added 10 each without removing anyone's saved problems.
  assert.ok(all.length >= 140 && all.length <= 180, 'about 150-180 problems, got ' + all.length);
  assert.equal(new Set(all.map(p => p.slug)).size, all.length, 'no problem is listed twice');
  for (const [pattern, list] of Object.entries(dsaProblems)) {
    assert.ok(list.length >= 10, pattern + ' has at least 10 problems');
    const saved = fixture.patterns[pattern];
    assert.equal(list.length, saved.length, pattern);
    list.forEach((p, i) => {
      const f = saved[i];
      assert.deepEqual([p.id, p.title, p.slug], [f.id, f.title, f.slug], pattern + ' ' + p.slug);
      assert.equal(f.difficulty, 'Medium', p.slug);
      assert.equal(f.paid, false, p.slug);
      assert.match(p.slug, /^[a-z0-9-]+$/u);
    });
    const page = topicPagesDsa[pattern];
    assert.deepEqual(page.problems, list.map(p => ({ id: p.id, title: p.title, url: 'https://leetcode.com/problems/' + p.slug + '/' })), pattern);
    assert.equal(leetcodeUrl(list[0].slug), page.problems[0].url);
  }
});

test('DSA templates and sources only cite listed problems', () => {
  const bySlug = new Map(Object.values(dsaProblems).flat().map(p => [p.slug, p]));
  for (const [id, page] of Object.entries(topicPagesDsa)) {
    const ids = new Set(page.problems.map(p => p.id));
    const cited = [...page.code.text.matchAll(/LeetCode (\d+)/gu)].map(m => Number(m[1]));
    assert.ok(cited.length >= 3, id + ' template solves at least three problems');
    for (const n of cited) assert.ok(ids.has(n), id + ' cites LeetCode ' + n + ' from its own list');
    for (const doc of page.docs.filter(d => d.url.startsWith('https://leetcode.com/'))) {
      const slug = doc.url.match(/problems\/([a-z0-9-]+)\/$/u)[1];
      const p = bySlug.get(slug);
      assert.ok(p, id + ' source ' + slug + ' is a verified problem');
      assert.equal(doc.title, 'LeetCode ' + p.id + ' · ' + p.title, id);
    }
  }
});

test('LLM rows: every row has a page, including llm-basics (Day 35) with its Day 1 subtopic as a section', () => {
  const llm = topicIndexV2.subjects.find(s => s.id === 'llm');
  const pages = { ...topicPagesSai, ...topicPagesLlm };
  assert.equal(Object.keys(topicPagesSai).filter(id => topicPagesLlm[id]).length, 0, 'no LLM page is defined twice');
  assert.deepEqual(llm.topics.filter(t => !pages[t.id]).map(t => t.id), []);
  const basics = llm.topics.find(t => t.id === 'llm-basics');
  assert.deepEqual(basics.days, [35]);
  for (const sub of basics.subtopics) assert.ok(pages['llm-basics'].sections.find(s => s.id === sub.id)?.paragraphs.length >= 2, sub.id);
});
