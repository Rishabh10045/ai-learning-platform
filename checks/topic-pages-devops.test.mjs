// DevOps & Cloud subject (Dec 2026 gaps audit): every Index row has a written page that meets the shared bar.
import assert from 'node:assert/strict';
import test from 'node:test';
import { topicIndexV2, topicProgressStatus } from '../topic-index-v2.js';
import { topicPagesDevops } from '../topic-pages-devops.js';
import { assertPage } from './page-rules.mjs';

const devops = topicIndexV2.subjects.find(s => s.id === 'devops');

test('DevOps subject: five Index rows, each with a page, no invented days', () => {
  assert.ok(devops, 'devops subject exists');
  assert.deepEqual(devops.topics.map(t => t.id), ['devops-docker', 'devops-kubernetes', 'devops-aws', 'devops-cicd', 'devops-git']);
  assert.deepEqual(Object.keys(topicPagesDevops), devops.topics.map(t => t.id));
  for (const row of devops.topics) {
    assert.deepEqual(row.days, [], row.id);
    assert.equal(row.coming, true, row.id);
    assert.equal(topicProgressStatus(row, {}, {}, true), 'not-studied', row.id);
  }
});

test('DevOps pages meet the topic-page bar and cite official documentation', () => {
  const official = /^https:\/\/(docs\.docker\.com|docs\.spring\.io|docs\.oracle\.com|kubernetes\.io|docs\.aws\.amazon\.com|aws\.amazon\.com|docs\.github\.com|git-scm\.com)\//u;
  for (const [id, page] of Object.entries(topicPagesDevops)) {
    assertPage(page, id);
    assert.ok(page.docs.length >= 2, id);
    for (const d of page.docs) assert.match(d.url, official, id + ' ' + d.url);
    assert.equal(page.videos, undefined, id + ' has no unverified video');
  }
});
