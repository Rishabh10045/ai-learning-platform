import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { topicIndexV2 } from '../topic-index-v2.js';
import { topicPagesLld } from '../topic-pages-lld.js';
import { topicPagesLldPatterns } from '../topic-pages-lld-patterns.js';
import { topicPagesLldMachines } from '../topic-pages-lld-machines.js';
import { topicPagesLldCases } from '../topic-pages-lld-cases.js';

const pages = { ...topicPagesLld, ...topicPagesLldPatterns, ...topicPagesLldMachines, ...topicPagesLldCases };
const lld = topicIndexV2.subjects.find(s => s.id === 'lld');
const parents = lld.topics.map(t => t.id);
const oembed = JSON.parse(readFileSync(new URL('./lld-video-oembed.json', import.meta.url), 'utf8'));

test('every LLD parent has a full page and every subtopic is a section', () => {
  assert.equal(parents.length, 24); // 18 + six machine-coding cases added Dec 2026
  for (const id of parents) {
    const topic = lld.topics.find(t => t.id === id);
    const page = pages[id];
    assert.ok(page, id);
    assert.ok(page.why.length > 80, id);
    assert.ok(page.visual.length > 40, id);
    assert.ok(page.diagram && (page.diagram.boxes || page.diagram.steps), id);
    assert.equal(page.questions.length, 10, id);
    const counts = {};
    for (const q of page.questions) counts[q.level] = (counts[q.level] || 0) + 1;
    assert.deepEqual(counts, { basic: 2, mid: 2, senior: 3, scenario: 3 }, id);
    for (const q of page.questions) {
      assert.ok(q.short && q.senior && q.followups.length >= 2 && q.red, q.q);
      for (const f of q.followups) assert.ok(f.q && f.a, q.q);
    }
    assert.ok(page.revision.length >= 5 && page.revision.length <= 8, id);
    assert.ok(page.prompt && !/api[_-]?key/i.test(page.prompt), id);
    assert.ok(page.docs.length >= 1, id);
    const sectionIds = new Set(page.sections.map(s => s.id));
    for (const sub of topic.subtopics) assert.ok(sectionIds.has(sub.id), sub.id);
    const file = readFileSync(new URL('../' + page.code.file, import.meta.url), 'utf8').trim();
    assert.equal(page.code.text.trim(), file, page.code.file);
    assert.match(page.code.expected, /\S/);
    for (const video of page.videos || []) {
      assert.equal(video.kind, 'video');
      assert.match(video.url, /^https:\/\//);
      assert.ok(video.source && video.title && video.channel && video.focus, id);
      if (video.source === 'YouTube') {
        const vid = new URL(video.url).searchParams.get('v');
        assert.ok(oembed[vid], vid);
        assert.equal(video.title, oembed[vid].title, vid);
        assert.equal(video.channel, oembed[vid].author, vid);
      }
      if (video.source === 'Udemy') {
        assert.equal(video.url, 'https://www.udemy.com/course/design-patterns-java/');
        assert.match(video.focus, /[Pp]aid course/);
        assert.doesNotMatch(video.focus, /you are enrolled/i);
        assert.doesNotMatch(video.url, /\/learn\/lecture\//);
      }
    }
  }
});

test('every LLD row resolves to a written page, so the unwritten placeholder is not used', () => {
  function hasPage(id, parentId) {
    return Boolean(pages[id] || (parentId && pages[parentId]));
  }
  for (const topic of lld.topics) {
    assert.equal(hasPage(topic.id, null), true, topic.id);
    for (const sub of topic.subtopics) assert.equal(hasPage(sub.id, topic.id), true, sub.id);
    assert.equal(topic.coming, topic.days.length === 0, topic.id);
    for (const sub of topic.subtopics) assert.equal(sub.coming, sub.days.length === 0, sub.id);
  }
  const ui = readFileSync(new URL('../ui/study-desk.js', import.meta.url), 'utf8');
  assert.match(ui, /Not in the 56-day plan/);
  assert.match(ui, /notes are on the session page/);
  assert.doesNotMatch(ui, /next pull request/);
  assert.match(ui, /Coming means the full page is not written yet/);
  const behavioral = readFileSync(new URL('../notes/java-examples/LldBehavioral.java', import.meta.url), 'utf8');
  assert.match(behavioral, /interface SeatState/);
  assert.doesNotMatch(behavioral, /String state/);
  assert.match(behavioral, /final String render\(\)/);
  const stateText = pages['lld-behavioral'].sections.find(s => s.id === 'lld-state').paragraphs.join(' ');
  assert.doesNotMatch(stateText, /string state/i);
  assert.match(stateText, /EmptyState/);
  const templateText = pages['lld-behavioral'].sections.find(s => s.id === 'lld-template').paragraphs.join(' ');
  assert.doesNotMatch(templateText, /final in spirit/);
  assert.match(templateText, /final/);
  const snake = pages['lld-snake'];
  assert.equal(snake.sections.some(s => s.title === 'Clarify') || snake.sections.some(s => s.id === 'clarify'), true);
  assert.doesNotMatch(JSON.stringify(snake), /ladders are not/i);
  assert.match(JSON.stringify(snake), /Snake and Ladder/);
  const snakeJava = readFileSync(new URL('../notes/java-examples/LldSnake.java', import.meta.url), 'utf8');
  assert.doesNotMatch(snakeJava, /food/);
  assert.match(snakeJava, /ladder/);
  const machines = ['lld-parking','lld-elevator','lld-vending','lld-lru','lld-splitwise','lld-bookmyshow','lld-rate-limiter','lld-chess','lld-snake','lld-library','lld-logger','lld-notification',
    'lld-tictactoe','lld-atm','lld-food-delivery','lld-cab','lld-pubsub','lld-kv-ttl'];
  for (const id of machines) {
    const page = pages[id];
    const ids = new Set(page.sections.map(s => s.id));
    for (const need of ['clarify','entities','classes','walk','hard','concurrency','extensions']) assert.ok(ids.has(need), id + ' ' + need);
    assert.ok(page.diagram.relations && page.diagram.relations.length >= 1, id);
    assert.ok(page.docs.length >= 2, id);
    for (const section of page.sections) assert.ok(section.paragraphs.join(' ').length > 400, id + ' ' + section.id);
  }
  for (const page of Object.values(pages)) {
    if (!page.sections) continue;
  }
  for (const id of ['lld-creational','lld-structural','lld-behavioral']) {
    for (const section of pages[id].sections) {
      assert.ok(section.paragraphs.length >= 3, section.id);
      assert.ok(section.paragraphs.join(' ').length > 700, section.id);
    }
  }
});

test('JDK 21 runs every LLD program and matches the page output', () => {
  const java = process.env.JAVA || 'java';
  const version = spawnSync(java, ['-version'], { encoding: 'utf8' });
  if (version.error) assert.fail('JDK 21 was not found at ' + java + '. Set JAVA to a JDK 21 binary.');
  assert.match(version.stderr || '', /version "21\./, version.stderr || version.stdout);
  for (const id of parents) {
    const page = pages[id];
    const file = new URL('../' + page.code.file, import.meta.url);
    const out = execFileSync(java, [file.pathname], { encoding: 'utf8' }).trim();
    assert.equal(out, page.code.expected.trim(), id);
  }
});

