// SQL & Databases subject: 5 pages, 50 questions, 5 deterministic Java 21 models.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { topicIndexV2, topicProgressStatus } from '../topic-index-v2.js';
import { topicPagesSql } from '../topic-pages-sql.js';
import { topicPagesStory } from '../topic-pages-story.js';
import { topicPagesHld } from '../topic-pages-hld.js';
import { topicPagesCon } from '../topic-pages-con.js';
import { assertPage } from './page-rules.mjs';

const repo = new URL('../', import.meta.url);
const subject = topicIndexV2.subjects.find(s => s.id === 'sql');

test('sql subject: every Index row has a written page, no invented days', () => {
  assert.equal(subject.title, 'SQL & Databases');
  assert.deepEqual(Object.keys(topicPagesSql).sort(), subject.topics.map(t => t.id).sort());
  const others = { ...topicPagesStory, ...topicPagesHld, ...topicPagesCon };
  for (const parent of subject.topics) {
    assert.ok(!Object.hasOwn(others, parent.id), parent.id);
    for (const entry of [parent, ...parent.subtopics]) {
      assert.deepEqual(entry.days, [], entry.id);
      assert.equal(entry.coming, true, entry.id);
      assert.equal(topicProgressStatus(entry, {}, {}, true), 'not-studied', entry.id);
    }
  }
});

test('sql pages meet the topic-page bar', () => {
  for (const [id, page] of Object.entries(topicPagesSql)) assertPage(page, id);
  assert.equal(Object.values(topicPagesSql).flatMap(p => p.questions).length, 50);
});

test('all SQL Java models match their displayed source and deterministic JDK 21 stdout', () => {
  const java = process.env.JAVA || 'java';
  assert.match(execFileSync(java, ['--version'], { encoding: 'utf8' }), /^(?:openjdk|java) 21\./u);
  const models = Object.values(topicPagesSql).map(p => p.code);
  assert.ok(models.every(Boolean));
  const files = readdirSync(new URL('notes/java-examples/', repo)).filter(f => /^Sql[A-Z]\w*\.java$/u.test(f));
  assert.deepEqual(new Set(models.map(m => m.file)), new Set(files.map(f => 'notes/java-examples/' + f)));
  for (const model of models) {
    assert.equal(model.run, 'java ' + model.file);
    assert.equal(model.text, readFileSync(new URL(model.file, repo), 'utf8'));
    assert.equal(execFileSync(java, [model.file], { cwd: repo, encoding: 'utf8', timeout: 30000 }), model.expected, model.file);
  }
});
