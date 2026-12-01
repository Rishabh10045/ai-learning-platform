// Interview & Project Story subject: 7 pages, 70 questions, templates only (no invented facts about Deepak's job).
import assert from 'node:assert/strict';
import test from 'node:test';
import { topicIndexV2, topicProgressStatus } from '../topic-index-v2.js';
import { topicPagesStory } from '../topic-pages-story.js';
import { topicPagesLld } from '../topic-pages-lld.js';
import { topicPagesLldPatterns } from '../topic-pages-lld-patterns.js';
import { topicPagesLldMachines } from '../topic-pages-lld-machines.js';
import { topicPagesLldCases } from '../topic-pages-lld-cases.js';
import { topicPagesHld } from '../topic-pages-hld.js';
import { topicPagesHldCases } from '../topic-pages-hld-cases.js';
import { topicPagesCon } from '../topic-pages-con.js';
import { topicPagesSql } from '../topic-pages-sql.js';
import { assertPage } from './page-rules.mjs';

const subject = topicIndexV2.subjects.find(s => s.id === 'story');

test('story subject: every Index row has a written page, no invented days, coming means no day', () => {
  assert.equal(subject.title, 'Interview & Project Story');
  assert.deepEqual(Object.keys(topicPagesStory).sort(), subject.topics.map(t => t.id).sort());
  const others = { ...topicPagesLld, ...topicPagesLldPatterns, ...topicPagesLldMachines, ...topicPagesLldCases, ...topicPagesHld, ...topicPagesHldCases, ...topicPagesCon, ...topicPagesSql };
  for (const parent of subject.topics) {
    assert.ok(!Object.hasOwn(others, parent.id), parent.id);
    for (const entry of [parent, ...parent.subtopics]) {
      assert.deepEqual(entry.days, [], entry.id);
      assert.equal(entry.coming, entry.days.length === 0, entry.id);
      assert.equal(topicProgressStatus(entry, {}, {}, true), 'not-studied', entry.id);
      if (entry !== parent) assert.ok(topicPagesStory[parent.id].sections.some(s => s.id === entry.id && s.paragraphs.length >= 2), entry.id);
    }
  }
});

test('story pages meet the topic-page bar: 10 questions 2/2/3/3, >= 2 follow-ups, renderer diagram, sources', () => {
  for (const [id, page] of Object.entries(topicPagesStory)) assertPage(page, id);
  const all = Object.values(topicPagesStory).flatMap(p => p.questions);
  assert.equal(all.length, 70);
});

test('eight STAR story templates are covered', () => {
  const ids = Object.values(topicPagesStory).flatMap(p => p.sections.map(s => s.id));
  for (const kind of ['incident', 'ownership', 'deadline', 'performance', 'conflict', 'failure', 'mentoring', 'design']) {
    assert.ok(ids.includes('story-star-' + kind), kind);
  }
});

test('templates mark personal facts with brackets and label worked examples', () => {
  const text = JSON.stringify(topicPagesStory);
  assert.ok((text.match(/\[[a-z][^\]]{2,60}\]/gi) || []).length > 60, 'bracketed fill-ins');
  assert.match(text, /replace (it|with) (with )?your (real|own)/i);
  assert.doesNotMatch(text, /mermaid/i);
});
