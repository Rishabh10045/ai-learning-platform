// Java + Spring pages: written for existing Index rows, existing days unchanged, deterministic Java 21 models.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { topicIndexV2, topicProgressStatus } from '../topic-index-v2.js';
import { topicPagesJava } from '../topic-pages-java.js';
import { topicPagesSql } from '../topic-pages-sql.js';
import { topicPagesStory } from '../topic-pages-story.js';
import { topicPagesHld } from '../topic-pages-hld.js';
import { topicPagesHldCases } from '../topic-pages-hld-cases.js';
import { topicPagesCon } from '../topic-pages-con.js';
import { topicPagesLld } from '../topic-pages-lld.js';
import { assertPage } from './page-rules.mjs';

const repo = new URL('../', import.meta.url);
const subject = topicIndexV2.subjects.find(s => s.id === 'java');
const expectedDays = {
  'java-oop': [1], 'java-equals': [4], 'java-collections': [4], 'java-hashmap': [4], 'java-chm': [],
  'java-generics': [6], 'java-streams': [6], 'java-records': [], 'java-sealed': [], 'java-exceptions': [5], 'java-immutability': [4],
  'java-jvm-memory': [7, 46], 'java-stacks': [7], 'java-heap-layout': [], 'java-gc': [], 'java-g1': [], 'java-zgc': [],
  'java-classloading': [], 'java-heapdump': [], 'java-threaddump': [46],
  'java-di': [9], 'java-lifecycle': [], 'java-scopes': [], 'java-autoconfig': [], 'java-aop': [], 'java-transactional': [47],
  'java-profiles': [], 'java-actuator': [34],
  'java-rest': [10], 'java-validation': [11], 'java-rfc9457': [], 'java-security': [33, 48], 'java-jwt': [48], 'java-oauth': [48],
  'java-nplus1': [16], 'java-dirty': [], 'java-lazy': [16], 'java-unit': [8], 'java-slice': [], 'java-testcontainers': [47],
  'java-string-pool': [], 'java-optional': [], 'java-iterators': [], 'java-list-impl': [], 'java-comparators': [], 'java-functional': [],
  'java-boot-startup': [], 'java-scheduling': [], 'java-filters': [], 'java-webflux': [], 'java-http-clients': []
};

test('java pages fill existing Index rows without changing their days', () => {
  const rows = new Map();
  for (const t of subject.topics) { rows.set(t.id, { entry: t, parent: t }); for (const s of t.subtopics) rows.set(s.id, { entry: s, parent: t }); }
  const others = { ...topicPagesSql, ...topicPagesStory, ...topicPagesHld, ...topicPagesHldCases, ...topicPagesCon, ...topicPagesLld };
  for (const [id, page] of Object.entries(topicPagesJava)) {
    assert.ok(rows.has(id), id);
    assert.equal(rows.get(id).parent.id, id, id + ' is a parent row');
    assert.ok(!Object.hasOwn(others, id), id);
    assert.equal(page.id, id);
  }
  for (const [id, days] of Object.entries(expectedDays)) {
    const { entry, parent } = rows.get(id);
    assert.deepEqual(entry.days, days, id);
    assert.equal(entry.coming, entry.days.length === 0, id);
    if (entry !== parent) assert.ok(topicPagesJava[parent.id].sections.find(s => s.id === id)?.paragraphs.length >= 2, id);
    assert.equal(topicProgressStatus(entry, {}, {}, true), 'not-studied', id);
  }
  assert.equal(rows.size, Object.keys(expectedDays).length, 'every Java row has its days pinned');
  const parents = subject.topics.map(t => t.id);
  assert.deepEqual(Object.keys(topicPagesJava).sort(), [...parents].sort(), 'every Java + Spring parent row has a page');
  assert.equal(parents.length, 45);
});

test('java pages meet the topic-page bar', () => {
  for (const [id, page] of Object.entries(topicPagesJava)) assertPage(page, id);
  assert.equal(Object.values(topicPagesJava).flatMap(p => p.questions).length, 10 * Object.keys(topicPagesJava).length);
});

test('all Java page models match their displayed source and deterministic JDK 21 stdout', () => {
  const java = process.env.JAVA || 'java';
  assert.match(execFileSync(java, ['--version'], { encoding: 'utf8' }), /^(?:openjdk|java) 21\./u);
  const models = Object.values(topicPagesJava).map(p => p.code);
  assert.ok(models.every(Boolean));
  const files = readdirSync(new URL('notes/java-examples/', repo)).filter(f => /^Java[A-Z]\w*\.java$/u.test(f));
  assert.deepEqual(new Set(models.map(m => m.file)), new Set(files.map(f => 'notes/java-examples/' + f)));
  for (const model of models) {
    assert.equal(model.text, readFileSync(new URL(model.file, repo), 'utf8'));
    assert.equal(execFileSync(java, [model.file], { cwd: repo, encoding: 'utf8', timeout: 30000 }), model.expected, model.file);
  }
});
