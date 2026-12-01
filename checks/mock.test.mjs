// Timed mock interview: question picking, summary with weak topics, storage under the existing key with migration,
// and grades flowing into the same recall queue and readiness.
import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyProgress, readProgress, storageKey } from '../progress.js';
import { applyStudyAction } from '../study-actions.js';
import { questionCatalog, recallReadiness, dueQuestions } from '../topic-recall.js';
import { pickMockQuestions, mockSummary, cleanMocks, saveMock, MOCK_LEVELS, MOCK_KEEP } from '../topic-mock.js';
import { topicIndexV2 } from '../topic-index-v2.js';
import { topicPagesHld } from '../topic-pages-hld.js';
import { topicPagesJava } from '../topic-pages-java.js';
import { topicPagesSql } from '../topic-pages-sql.js';

const memory = value => ({ getItem: key => (key === storageKey ? value : null) });
const pages = { ...topicPagesHld, ...topicPagesJava, ...topicPagesSql };
const catalog = questionCatalog(topicIndexV2, pages);
const session = { subjects: ['java'], level: 'senior', count: 5, seconds: 120, got: 2, partly: 1, missed: 2, weak: ['java-gc', 'java-jwt'] };

test('storage key and levels are as documented', () => {
  assert.equal(storageKey, 'ai-learning-platform.study-desk.v1');
  assert.deepEqual(MOCK_LEVELS, ['all', 'basic', 'mid', 'senior', 'scenario']);
});

test('picks the requested number of questions for the chosen subject and level, deterministically', () => {
  const a = pickMockQuestions(catalog, { subjects: ['java'], level: 'senior', count: 10 }, {}, 42);
  const b = pickMockQuestions(catalog, { subjects: ['java'], level: 'senior', count: 10 }, {}, 42);
  assert.equal(a.length, 10);
  assert.deepEqual(a.map(x => x.id), b.map(x => x.id));
  assert.ok(a.every(x => x.subject === 'java' && x.question.level === 'senior'));
  assert.equal(new Set(a.map(x => x.id)).size, 10);
  const perTopic = {}; a.forEach(x => { perTopic[x.topicId] = (perTopic[x.topicId] || 0) + 1; });
  assert.ok(Object.values(perTopic).every(n => n <= 2), 'at most two questions per topic page');
  const all = pickMockQuestions(catalog, { subjects: [], level: 'all', count: 15 }, {}, 7);
  assert.equal(all.length, 15);
  assert.ok(new Set(all.map(x => x.subject)).size >= 2, 'no subject ticked means every subject');
  assert.throws(() => pickMockQuestions(catalog, { level: 'expert' }));
  assert.deepEqual(pickMockQuestions(catalog, { subjects: ['nope'], level: 'all', count: 5 }, {}, 1), []);
});

test('missed and partly questions come first, then new ones, then Got it', () => {
  const java = catalog.filter(x => x.subject === 'java' && x.question.level === 'scenario');
  const recall = {
    [java[0].id]: { grade: 'missed', step: 0, at: '2026-12-01', due: '2026-12-02', n: 1 },
    [java[5].id]: { grade: 'partly', step: 0, at: '2026-12-01', due: '2026-12-02', n: 1 },
    [java[9].id]: { grade: 'got', step: 0, at: '2026-12-01', due: '2026-12-02', n: 1 }
  };
  const picked = pickMockQuestions(catalog, { subjects: ['java'], level: 'scenario', count: 5 }, recall, 3);
  assert.deepEqual(new Set(picked.slice(0, 2).map(x => x.id)), new Set([java[0].id, java[5].id]));
  assert.ok(!picked.some(x => x.id === java[9].id), 'Got it questions wait until everything else is used');
});

test('summary counts grades, skips and lists weak topics worst first', () => {
  const items = pickMockQuestions(catalog, { subjects: ['java'], level: 'all', count: 6 }, {}, 11);
  const grades = { [items[0].id]: 'got', [items[1].id]: 'partly', [items[2].id]: 'missed', [items[3].id]: 'got' };
  const sum = mockSummary(items, grades);
  assert.equal(sum.total, 6); assert.equal(sum.graded, 4); assert.equal(sum.skipped, 2);
  assert.equal(sum.got, 2); assert.equal(sum.partly, 1); assert.equal(sum.missed, 1);
  assert.equal(sum.score, 62.5);
  assert.equal(sum.weak[0].topicId, items[2].topicId, 'missed outranks partly');
  assert.ok(sum.weak.some(w => w.topicId === items[1].topicId));
  assert.ok(sum.weak.every(w => w.topicTitle && w.subjectTitle));
  assert.equal(mockSummary(items, {}).score, 0);
});

test('old progress without mocks loads as [] and keeps everything else', () => {
  const old = { sessions: {}, personalNotes: { 1: 'kept' }, recall: { 'java-gc:q1': { grade: 'got', step: 1, at: '2026-12-01', due: '2026-12-04', n: 2 } } };
  const state = readProgress(memory(JSON.stringify(old)));
  assert.deepEqual(state.mocks, []);
  assert.equal(state.personalNotes[1], 'kept');
  assert.equal(state.recall['java-gc:q1'].due, '2026-12-04');
  assert.deepEqual(emptyProgress().mocks, []);
});

test('broken mock summaries are dropped and the list is capped', () => {
  const good = { at: '2026-12-01', ...session };
  const bad = [null, { ...good, at: '2026-02-30' }, { ...good, level: 'hard' }, { ...good, got: 9 }, { ...good, weak: ['Bad Id'] }, { ...good, count: 0, got: 0, partly: 0, missed: 0 }];
  assert.deepEqual(cleanMocks([...bad, good]), [good]);
  assert.deepEqual(cleanMocks('x'), []);
  const many = Array.from({ length: MOCK_KEEP + 5 }, () => good);
  assert.equal(cleanMocks(many).length, MOCK_KEEP);
  const loaded = readProgress(memory(JSON.stringify({ mocks: [...bad, good] })));
  assert.deepEqual(loaded.mocks, [good]);
});

test('a mock action saves the summary; its grades are normal recall grades that feed Due today and readiness', () => {
  const state = emptyProgress();
  const items = pickMockQuestions(catalog, { subjects: ['java'], level: 'all', count: 3 }, {}, 5);
  for (const [i, g] of ['got', 'missed', 'partly'].entries()) applyStudyAction(state, { kind: 'recall', id: items[i].id, grade: g }, '2026-12-01');
  applyStudyAction(state, { kind: 'mock', session: { subjects: ['java'], level: 'all', count: 3, seconds: 60, got: 1, partly: 1, missed: 1, weak: [items[1].topicId] } }, '2026-12-01');
  assert.equal(state.mocks.length, 1);
  assert.equal(state.mocks[0].at, '2026-12-01');
  assert.equal(state.recall[items[1].id].due, '2026-12-02');
  assert.equal(state.recallDays['2026-12-01'], 3);
  assert.equal(dueQuestions(catalog, state.recall, '2026-12-02').length, 3);
  const java = recallReadiness(catalog, state.recall, '2026-12-01').rows.find(r => r.subject === 'java');
  assert.equal(java.graded, 3); assert.equal(java.got, 1);
  assert.throws(() => applyStudyAction(state, { kind: 'mock', session: { ...session, level: 'x' } }, '2026-12-01'));
  assert.throws(() => saveMock(state, session, 'today'));
  const roundTrip = readProgress(memory(JSON.stringify(state)));
  assert.deepEqual(roundTrip.mocks, state.mocks);
});

test('the browser host saves a mock change in the existing storage key and exposes it to the UI', async () => {
  const { S, E, codex, createCodexAdapter, createCodexHost, memoryStorage } = await import('../ui/checks/codex-load.mjs');
  const storage = memoryStorage();
  const A = createCodexAdapter({ S, E, codex });
  const host = createCodexHost({ S, E, adapter: A, codex, storage, today: () => '2026-12-01' });
  const grade = await host.change({ type: 'recall', id: 'java-gc:q4', grade: 'missed', at: '2026-12-01T15:00:00.000Z' });
  assert.equal(grade.ok, true);
  const r = await host.change({ type: 'mock', session: { subjects: ['java'], level: 'all', count: 1, seconds: 60, got: 0, partly: 0, missed: 1, weak: ['java-gc'] }, at: '2026-12-01T15:01:00.000Z' });
  assert.equal(r.ok, true);
  const saved = JSON.parse(storage.getItem(storageKey));
  assert.equal(saved.mocks.length, 1);
  assert.deepEqual(saved.mocks[0].weak, ['java-gc']);
  assert.equal(saved.recall['java-gc:q4'].grade, 'missed');
  assert.equal(host.progress().mocks.length, 1);
  const refused = await host.change({ type: 'mock', session: { level: 'x' } });
  assert.equal(refused.ok, false);
  assert.equal(JSON.parse(storage.getItem(storageKey)).mocks.length, 1, 'a refused summary leaves storage untouched');
});
