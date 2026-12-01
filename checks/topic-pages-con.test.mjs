import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { topicIndexV2, topicProgressStatus } from '../topic-index-v2.js';
import { topicPagesCon } from '../topic-pages-con.js';
import { topicPagesHld } from '../topic-pages-hld.js';
import { topicPagesHldCases } from '../topic-pages-hld-cases.js';
import { topicPagesLld } from '../topic-pages-lld.js';

const repo = new URL('../', import.meta.url);
const concurrency = topicIndexV2.subjects.find(subject => subject.id === 'concurrency');
const expectedDays = {
  'con-threads': [2], 'con-jmm': [3], 'con-volatile': [3], 'con-synchronized': [3], 'con-locks': [3, 46],
  'con-intrinsic': [3], 'con-reentrant': [46], 'con-rw': [], 'con-stamped': [],
  'con-cas': [], 'con-deadlock': [46], 'con-livelock': [], 'con-starvation': [], 'con-executors': [7],
  'con-cf': [37], 'con-virtual': [46], 'con-chm': [], 'con-bq': [], 'con-pc': [],
  'con-latch': [2], 'con-barrier': [17], 'con-semaphore': [46], 'con-threadlocal': [46],
  'con-buffer': [], 'con-philosophers': [], 'con-oddeven': [], 'con-forkjoin': []
};

test('23 concurrency pages (22 + Fork/Join, Dec 2026) cover all 27 Index routes and keep assignments', () => {
  const parents = concurrency.topics;
  assert.equal(concurrency.title, 'Concurrency + Multithreading');
  assert.equal(parents.length, 23);
  assert.deepEqual(new Set(Object.keys(topicPagesCon)), new Set(parents.map(p => p.id)));
  const otherPages = { ...topicPagesLld, ...topicPagesHld, ...topicPagesHldCases };
  const ids = [];
  for (const parent of parents) {
    const page = topicPagesCon[parent.id];
    assert.equal(page.id, parent.id);
    assert.ok(!Object.hasOwn(otherPages, parent.id), parent.id);
    const sections = page.sections.map(section => section.id);
    assert.equal(new Set(sections).size, sections.length, parent.id);
    for (const entry of [parent, ...parent.subtopics]) {
      ids.push(entry.id);
      assert.deepEqual(entry.days, expectedDays[entry.id], entry.id);
      assert.equal(entry.coming, entry.days.length === 0, entry.id);
      if (entry !== parent) {
        const section = page.sections.find(s => s.id === entry.id);
        assert.ok(section?.paragraphs.length >= 2, entry.id);
      }
      assert.equal(topicProgressStatus(entry, {}, {}, true), 'not-studied', entry.id);
      assert.equal(topicProgressStatus(entry, {}, {}, false), 'coming', entry.id);
      if (entry.days.length) {
        const sessions = { [entry.days[0]]: { id: 'session', lessonId: 'lesson' } };
        const progress = { lessons: { lesson: { status: 'complete' } } };
        assert.equal(topicProgressStatus(entry, progress, sessions, true), 'studied', entry.id);
      }
    }
  }
  assert.deepEqual(ids, Object.keys(expectedDays));
});

test('every page teaches a worked topic and has ten distinct authored interview packets', () => {
  const levels = ['basic', 'basic', 'mid', 'mid', 'senior', 'senior', 'senior', 'scenario', 'scenario', 'scenario'];
  const normalize = text => text.trim().replace(/\s+/g, ' ').toLowerCase();
  for (const page of Object.values(topicPagesCon)) {
    const id = page.id;
    assert.ok(page.why && page.visual && page.prompt, id);
    assert.ok(page.sections.length >= 3, id);
    assert.ok(page.sections.flatMap(s => s.paragraphs).join('\n').length >= 2400, id);
    for (const section of page.sections) {
      assert.ok(section.title && section.paragraphs.length >= 2, section.id);
      assert.ok(section.paragraphs.every(p => p.length > 40), section.id);
    }
    assert.equal(page.diagram.kind, 'sequence', id);
    assert.ok(page.diagram.steps.length >= 3, id);
    assert.ok(page.mistakes.length && page.failures.length && page.tradeoffs.length, id);
    assert.ok(page.tradeoffs.every(row => row.choice && row.use && row.avoid && row.alternative), id);
    assert.ok(page.revision.length >= 5 && page.revision.length <= 8, id);
    assert.ok(page.docs.length && page.docs.every(d => d.title && new URL(d.url).protocol === 'https:'), id);
    assert.deepEqual(page.questions.map(q => q.level), levels, id);
    const top = new Set(page.questions.map(q => normalize(q.q)));
    assert.equal(top.size, 10, id);
    for (const question of page.questions) {
      const label = id + ' · ' + question.q;
      const sentences = question.senior.match(/[.!?](?=\s|$)/g) || [];
      assert.ok(question.short && question.red && sentences.length >= 2 && sentences.length <= 4, label);
      assert.ok(!normalize(question.senior).startsWith(normalize(question.short)), label);
      assert.ok(question.followups.length >= 2, label);
      const followups = question.followups.map(row => normalize(row.q));
      assert.equal(new Set(followups).size, followups.length, label);
      assert.ok(followups.every(q => q && !top.has(q)), label);
      assert.ok(question.followups.every(row => row.a.trim()), label);
    }
  }
});

test('each YouTube card matches the verified oEmbed fixture', () => {
  const fixture = JSON.parse(readFileSync(new URL('./con-video-oembed.json', import.meta.url), 'utf8'));
  const byId = new Map(fixture.map(item => [item.id, item]));
  assert.equal(byId.size, fixture.length);
  assert.ok(byId.size > 0);
  const seen = new Set();
  for (const page of Object.values(topicPagesCon)) {
    assert.ok(Array.isArray(page.videos) && page.videos.length <= 3, page.id);
    for (const card of page.videos) {
      assert.match(card.url, /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/u, page.id);
      const id = new URL(card.url).searchParams.get('v');
      const record = byId.get(id);
      assert.ok(record && card.focus, page.id + ' ' + id);
      assert.equal(card.kind, 'video');
      assert.equal(card.source, 'YouTube');
      assert.equal(card.title, record.title);
      assert.equal(card.channel, record.author_name);
      assert.ok(card.minutes === null || card.minutes > 0);
      seen.add(id);
    }
  }
  assert.deepEqual(seen, new Set(byId.keys()));
});

test('all Con Java models match their displayed source and deterministic JDK 21 stdout', () => {
  const java = process.env.JAVA || 'java';
  assert.match(execFileSync(java, ['--version'], { encoding: 'utf8' }), /^(?:openjdk|java) 21\./u);
  const code = Object.values(topicPagesCon).flatMap(page => page.code ? [page.code] : []);
  const samples = new Map(code.map(model => [model.file, model]));
  const filenames = readdirSync(new URL('notes/java-examples/', repo)).filter(file => /^Con[A-Z]\w*\.java$/u.test(file));
  assert.deepEqual(new Set(samples.keys()), new Set(filenames.map(file => 'notes/java-examples/' + file)));
  assert.equal(samples.size, 20);
  for (const model of samples.values()) {
    assert.equal(model.run, 'java ' + model.file);
    assert.equal(model.text, readFileSync(new URL(model.file, repo), 'utf8'));
    assert.equal(model.expected, execFileSync(java, [model.file], { cwd: repo, encoding: 'utf8', timeout: 20000 }));
  }
});
