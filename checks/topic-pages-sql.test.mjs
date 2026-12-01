// SQL & Databases subject: 11 pages, 110 questions. Concept pages carry deterministic Java 21 models; the query-writing
// pages (Dec 2026 gaps) carry Runnable SQL labs whose results are re-run here on SQLite and on PostgreSQL (PGlite).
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
  assert.equal(Object.values(topicPagesSql).flatMap(p => p.questions).length, 110);
});

test('all SQL Java models match their displayed source and deterministic JDK 21 stdout', () => {
  const java = process.env.JAVA || 'java';
  assert.match(execFileSync(java, ['--version'], { encoding: 'utf8' }), /^(?:openjdk|java) 21\./u);
  const models = Object.values(topicPagesSql).map(p => p.code).filter(Boolean);
  assert.ok(Object.values(topicPagesSql).every(p => p.code || p.sqlLab), 'every SQL page has a Java model or a Runnable SQL lab');
  const files = readdirSync(new URL('notes/java-examples/', repo)).filter(f => /^Sql[A-Z]\w*\.java$/u.test(f));
  assert.deepEqual(new Set(models.map(m => m.file)), new Set(files.map(f => 'notes/java-examples/' + f)));
  for (const model of models) {
    assert.equal(model.run, 'java ' + model.file);
    assert.equal(model.text, readFileSync(new URL(model.file, repo), 'utf8'));
    assert.equal(execFileSync(java, [model.file], { cwd: repo, encoding: 'utf8', timeout: 30000 }), model.expected, model.file);
  }
});

test('Runnable SQL labs: generated from content-src and their stored results match SQLite and PostgreSQL', async () => {
  const { labs } = await import('../content-src/sql-labs.mjs');
  const { runLab } = await import('../content-src/gen-sql-labs.mjs');
  const withLab = Object.entries(topicPagesSql).filter(([, p]) => p.sqlLab);
  assert.deepEqual(withLab.map(([id]) => id).sort(), Object.keys(labs).sort());
  let pg = null;
  try {
    const { createRequire } = await import('node:module');
    const { pathToFileURL } = await import('node:url');
    const resolved = createRequire(new URL('../ci/package.json', import.meta.url)).resolve('@electric-sql/pglite');
    ({ PGlite: pg } = await import(pathToFileURL(resolved).href));
  } catch { pg = null; }
  assert.ok(pg || !process.env.CI, 'PGlite is installed in CI (ci/package.json)');
  const norm = v => v === null || v === undefined ? null : typeof v === 'bigint' ? Number(v) : typeof v === 'string' && /^-?\d+(\.\d+)?$/u.test(v) ? Number(v) : v;
  for (const [id, page] of withLab) {
    assert.equal(page.sqlLab.setup, labs[id].setup, id);
    assert.deepEqual(page.sqlLab.queries.map(q => [q.title, q.sql]), labs[id].queries, id);
    assert.ok(page.sqlLab.queries.length >= 4, id + ' has at least 4 queries');
    const db = pg ? new pg() : null;
    if (db) await db.exec(page.sqlLab.setup);
    for (const q of page.sqlLab.queries) {
      assert.deepEqual(runLab(page.sqlLab.setup, q.sql), { columns: q.columns, rows: q.rows }, id + ' · ' + q.title + ' (SQLite)');
      if (db) {
        const r = await db.query(q.sql, [], { rowMode: 'array' });
        assert.deepEqual(r.fields.map(f => f.name), q.columns, id + ' · ' + q.title + ' (PostgreSQL columns)');
        assert.deepEqual(r.rows.map(row => row.map(norm)), q.rows.map(row => row.map(norm)), id + ' · ' + q.title + ' (PostgreSQL rows)');
      }
    }
    if (db) await db.close();
  }
});
