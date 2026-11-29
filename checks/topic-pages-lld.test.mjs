import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { topicIndexV2 } from '../topic-index-v2.js';
import { topicPagesLld } from '../topic-pages-lld.js';

const parents = ['lld-oop', 'lld-solid', 'lld-uml'];

test('batch 1 pages cover OOP, SOLID and UML, including every subtopic as a section', () => {
  const lld = topicIndexV2.subjects.find(s => s.id === 'lld');
  for (const id of parents) {
    const topic = lld.topics.find(t => t.id === id);
    const page = topicPagesLld[id];
    assert.ok(page, id);
    assert.ok(page.why.length > 80, id);
    assert.ok(page.visual.length > 40, id);
    assert.ok(page.diagram && page.diagram.boxes || page.diagram.steps, id);
    assert.equal(page.questions.length >= 10, true, id);
    assert.ok(page.revision.length >= 5 && page.revision.length <= 8, id);
    assert.ok(page.prompt && !/api[_-]?key/i.test(page.prompt), id);
    assert.ok(page.docs.length >= 1, id);
    const levels = new Set(page.questions.map(q => q.level));
    for (const level of ['basic', 'mid', 'senior', 'scenario']) assert.ok(levels.has(level), id + ' ' + level);
    for (const q of page.questions) {
      assert.ok(q.short && q.senior && q.followups.length >= 2 && q.red, q.q);
    }
    const sectionIds = new Set(page.sections.map(s => s.id));
    for (const sub of topic.subtopics) assert.ok(sectionIds.has(sub.id), sub.id);
    const file = readFileSync(new URL('../' + page.code.file, import.meta.url), 'utf8').trim();
    assert.equal(page.code.text.trim(), file, page.code.file);
    assert.match(page.code.expected, /\S/);
  }
});

test('JDK 21 runs each batch-1 program and matches the page output', () => {
  const java = process.env.JAVA || '/tmp/jdk/jdk-21.0.13.1+2/bin/java';
  const version = spawnSync(java, ['-version'], { encoding: 'utf8' });
  assert.match(version.stderr || '', /version "21\./);
  for (const id of parents) {
    const page = topicPagesLld[id];
    const file = new URL('../' + page.code.file, import.meta.url);
    const out = execFileSync(java, [file.pathname], { encoding: 'utf8' }).trim();
    assert.equal(out, page.code.expected.trim(), id);
  }
});
