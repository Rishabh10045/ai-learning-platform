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

test('all 32 HLD parent pages (27 + five Dec 2026 cases) and 24 sections use the Index entries', () => {
  assert.equal(Object.keys(topicPagesHld).length, 16);
  assert.equal(Object.keys(topicPagesHldCases).length, 16);
  assert.deepEqual(Object.keys(pages), parents.map(parent => parent.id));
  const entries = parents.flatMap(parent => [parent, ...(parent.subtopics || [])]);
  assert.equal(entries.length, 56);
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
    const flow = page.sequence || page.diagram;
    assert.equal(flow.kind, 'sequence', page.id);
    assert.ok(flow.steps.length >= 3, page.id);
    assert.ok(page.mistakes.length && page.failures.length && page.tradeoffs.length, page.id);
    assert.ok(page.tradeoffs.every(t => t.choice && t.use && t.avoid && t.alternative), page.id);
    assert.deepEqual(page.questions.map(question => question.level), expectedLevels, page.id);
    const normalize = text => text.trim().replace(/\s+/g, ' ').toLowerCase();
    const titles = new Set(page.questions.map(question => normalize(question.q)));
    assert.equal(titles.size, 10, page.id);
    for (const question of page.questions) {
      const label = page.id + ' · ' + question.q;
      assert.ok(question.q && question.short && question.senior.length > question.short.length && question.red, label);
      assert.ok(!normalize(question.senior).startsWith(normalize(question.short)), label + ' senior answer repeats the short answer');
      assert.equal(question.followups.length, 2, label);
      assert.equal(new Set(question.followups.map(f => normalize(f.q))).size, 2, label);
      for (const followup of question.followups) {
        assert.ok(followup.q.trim() && followup.a.trim(), label);
        assert.ok(!titles.has(normalize(followup.q)), label + ' follow-up recycles a page question');
      }
    }
    assert.ok(page.revision.length >= 5 && page.revision.length <= 8, page.id);
    assert.ok(page.prompt && !/api[_ -]?key|call an api/i.test(page.prompt), page.id);
    assert.ok(page.docs.length && page.docs.every(d => d.title && new URL(d.url).protocol === 'https:'), page.id);
    // Dec 2026 cases carry no video until one is verified, so videos may be absent.
    assert.ok((page.videos || []).length <= 3, page.id);
    for (const v of page.videos || []) {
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

test('all HLD YouTube URLs and card metadata match the five oEmbed records', () => {
  const fixture = JSON.parse(readFileSync(new URL('./hld-video-oembed.json', import.meta.url), 'utf8'));
  const byId = new Map(fixture.map(record => [record.id, record]));
  assert.equal(fixture.length, 5);
  assert.equal(byId.size, 5);
  const seen = new Set();
  for (const page of Object.values(pages)) {
    for (const video of page.videos || []) {
      const url = new URL(video.url);
      if (video.source !== 'YouTube' && url.hostname !== 'www.youtube.com') continue;
      const id = url.searchParams.get('v');
      const record = byId.get(id);
      assert.ok(record, page.id + ' ' + video.url);
      assert.equal(video.title, record.title, page.id);
      assert.equal(video.channel, record.author_name, page.id);
      seen.add(id);
    }
  }
  assert.deepEqual(seen, new Set(byId.keys()));
});

test('all sixteen design cases have named component boxes and a separate request sequence', () => {
  for (const page of Object.values(topicPagesHldCases)) {
    assert.equal(page.diagram.kind, 'class', page.id);
    const names = new Set(page.diagram.boxes.map(box => box.name));
    assert.equal(names.size, page.diagram.boxes.length, page.id);
    assert.ok(names.size >= 5 && page.diagram.relations.length >= 5, page.id);
    for (const relation of page.diagram.relations) {
      const [from, to] = relation.split(' · ')[0].split(' → ');
      assert.ok(names.has(from) && names.has(to), page.id + ' ' + relation);
    }
    assert.equal(page.sequence.kind, 'sequence', page.id);
    assert.ok(page.sequence.steps.length >= 3, page.id);
  }
});

test('concept bodies meet the depth floor and cases have notes for all six steps', () => {
  for (const page of Object.values(topicPagesHld)) {
    const body = page.sections.flatMap(section => section.paragraphs).join('\n');
    assert.ok(body.length >= 2400, page.id);
  }
  for (const page of Object.values(topicPagesHldCases)) {
    assert.equal(page.sections.length, 6, page.id);
    assert.ok(page.sections.every(section => section.paragraphs.length >= 2), page.id);
  }
});

test('direct subtopic sections have room for their own worked trace', () => {
  const expected = {
    'hld-caching': ['hld-cdn', 'hld-http-cache', 'hld-stampede', 'hld-ttl'],
    'hld-databases': ['hld-sql-nosql', 'hld-indexes', 'hld-replication', 'hld-sharding', 'hld-consistent-hashing'],
    'hld-queues': ['hld-kafka-order', 'hld-exactly-once', 'hld-dlq']
  };
  for (const [parent, ids] of Object.entries(expected)) {
    for (const id of ids) {
      const section = topicPagesHld[parent].sections.find(item => item.id === id);
      assert.ok(section?.paragraphs.length >= 2, id);
    }
  }
});

test('JDK 21 runs the seven HLD examples (five concept models + two case demos) with exact displayed source and stdout', () => {
  const java = process.env.JAVA || '/tmp/jdk/jdk-21.0.13.1+2/bin/java';
  assert.match(execFileSync(java, ['--version'], { encoding: 'utf8' }), /^(?:openjdk|java) 21\./);
  const models = Object.values(pages).flatMap(page => page.code ? [page.code] : []);
  assert.equal(models.length, 7);
  for (const model of models) {
    assert.match(model.file, /^notes\/java-examples\/Hld\w+\.java$/);
    assert.equal(model.run, 'java ' + model.file);
    assert.equal(model.text, readFileSync(new URL(model.file, repo), 'utf8'));
    assert.equal(model.expected, execFileSync(java, [model.file], { cwd: repo, encoding: 'utf8' }));
  }
});
