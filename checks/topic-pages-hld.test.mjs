import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { topicIndexV2, topicProgressStatus } from '../topic-index-v2.js';
import { topicPagesHld } from '../topic-pages-hld.js';
import { topicPagesHldCases } from '../topic-pages-hld-cases.js';

const parents = topicIndexV2.subjects.find(subject => subject.id === 'hld').topics;
const pages = { ...topicPagesHld, ...topicPagesHldCases };
const repo = new URL('../', import.meta.url);

test('all 27 HLD parent pages and 24 sections use the unchanged Index entries', () => {
  assert.equal(Object.keys(topicPagesHld).length, 16);
  assert.equal(Object.keys(topicPagesHldCases).length, 11);
  assert.deepEqual(Object.keys(pages), parents.map(parent => parent.id));
  const entries = parents.flatMap(parent => [parent, ...(parent.subtopics || [])]);
  assert.equal(entries.length, 51);
  for (const parent of parents) {
    const page = pages[parent.id];
    assert.equal(page.id, parent.id);
    const sections = page.sections.map(section => section.id);
    assert.equal(new Set(sections).size, sections.length);
    for (const entry of [parent, ...(parent.subtopics || [])]) {
      assert.equal(entry.coming, entry.days.length === 0, entry.id);
      assert.ok(entry.summary.length > 40, entry.id);
      assert.equal(topicProgressStatus(entry, {}, {}, true), 'not-studied', entry.id);
      if (entry !== parent) assert.ok(sections.includes(entry.id), entry.id);
    }
  }
});

test('HLD notes, authored interviews, diagrams and media match the topic renderer', () => {
  const expectedLevels = ['basic', 'basic', 'mid', 'mid', 'senior', 'senior', 'senior', 'scenario', 'scenario', 'scenario'];
  for (const page of Object.values(pages)) {
    assert.ok(page.why.length > 80 && page.visual.length > 40, page.id);
    assert.ok(page.sections.every(section => section.title && section.paragraphs.every(p => p.length > 40)), page.id);
    assert.equal(page.diagram.kind, 'sequence');
    assert.ok(page.diagram.steps.length >= 3, page.id);
    assert.ok(page.mistakes.length && page.failures.length && page.tradeoffs.length, page.id);
    assert.ok(page.tradeoffs.every(t => t.choice && t.use && t.avoid && t.alternative), page.id);
    assert.deepEqual(page.questions.map(question => question.level), expectedLevels, page.id);
    assert.equal(new Set(page.questions.map(question => question.q)).size, 10, page.id);
    for (const question of page.questions) {
      assert.ok(question.q && question.short && question.senior.length > question.short.length && question.red, page.id);
      assert.ok(question.followups.length >= 2 && question.followups.every(f => f.q !== question.q && f.a), page.id);
    }
    assert.ok(page.revision.length >= 5 && page.revision.length <= 8, page.id);
    assert.ok(page.prompt && !/api[_ -]?key|call an api/i.test(page.prompt), page.id);
    assert.ok(page.docs.length && page.docs.every(d => d.title && new URL(d.url).protocol === 'https:'), page.id);
    assert.ok(Array.isArray(page.videos) && page.videos.length <= 3, page.id);
    for (const v of page.videos) {
      assert.equal(v.kind, 'video');
      assert.ok(v.source && v.channel && v.title && v.focus && (v.minutes === null || v.minutes > 0), page.id);
      assert.equal(new URL(v.url).protocol, 'https:');
      if (v.source === 'YouTube') assert.match(v.url, /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
      if (v.source === 'Udemy') {
        assert.match(v.url, /^https:\/\/www\.udemy\.com\/course\/[\w-]+\/$/);
        assert.match(v.title, /paid course/);
      }
    }
  }
});

test('JDK 21 runs the five HLD examples with exact displayed source and stdout', () => {
  const java = process.env.JAVA || '/tmp/jdk/jdk-21.0.13.1+2/bin/java';
  assert.match(execFileSync(java, ['--version'], { encoding: 'utf8' }), /^(?:openjdk|java) 21\./);
  const models = Object.values(pages).flatMap(page => page.code ? [page.code] : []);
  assert.equal(models.length, 5);
  for (const model of models) {
    assert.match(model.file, /^notes\/java-examples\/Hld\w+\.java$/);
    assert.equal(model.run, 'java ' + model.file);
    assert.equal(model.text, readFileSync(new URL(model.file, repo), 'utf8'));
    assert.equal(model.expected, execFileSync(java, [model.file], { cwd: repo, encoding: 'utf8' }));
  }
});
