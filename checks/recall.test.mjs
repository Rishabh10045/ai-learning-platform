// Recall mode: grading, the +1/+3/+7/+21 queue, storage inside the existing key, migration, readiness, streak and AI prompts.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { emptyProgress, readProgress, storageKey } from '../progress.js';
import { applyStudyAction } from '../study-actions.js';
import {
  RECALL_INTERVALS, nextRecall, cleanRecall, saveRecall, questionCatalog, dueQuestions, recallReadiness, recallId, studyStreak, addDays
} from '../topic-recall.js';
import { aiPrompts, masterTutorPrompt, fillPrompt } from '../topic-ai-prompts.js';
import { topicIndexV2 } from '../topic-index-v2.js';
import { topicPagesHld } from '../topic-pages-hld.js';
import { topicPagesCon } from '../topic-pages-con.js';
import { topicPagesHldCases } from '../topic-pages-hld-cases.js';

const memory = value => ({ getItem: key => (key === storageKey ? value : null) });

test('storage key is unchanged', () => {
  assert.equal(storageKey, 'ai-learning-platform.study-desk.v1');
});

test('Got it advances, Partly repeats, Missed resets to +1', () => {
  assert.deepEqual(RECALL_INTERVALS, [1, 3, 7, 21]);
  let r = nextRecall(undefined, 'got', '2026-12-01');
  assert.deepEqual(r, { grade: 'got', step: 0, at: '2026-12-01', due: '2026-12-02', n: 1 });
  r = nextRecall(r, 'got', '2026-12-02'); assert.equal(r.due, '2026-12-05');
  r = nextRecall(r, 'got', '2026-12-05'); assert.equal(r.due, '2026-12-12');
  r = nextRecall(r, 'got', '2026-12-12'); assert.equal(r.due, '2027-01-02');
  r = nextRecall(r, 'got', '2027-01-02'); assert.equal(r.step, 3); assert.equal(r.due, '2027-01-23');
  const partly = nextRecall({ ...r, step: 2 }, 'partly', '2026-12-20');
  assert.equal(partly.step, 2); assert.equal(partly.due, '2026-12-27');
  const missed = nextRecall(r, 'missed', '2026-12-20');
  assert.equal(missed.step, 0); assert.equal(missed.due, '2026-12-21'); assert.equal(missed.n, r.n + 1);
  assert.equal(nextRecall(undefined, 'partly', '2026-12-01').due, '2026-12-02');
  assert.throws(() => nextRecall(undefined, 'maybe', '2026-12-01'));
  assert.throws(() => nextRecall(undefined, 'got', '2026-13-01'));
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('old progress without recall still loads, and broken recall entries are dropped', () => {
  const old = { sessions: { 1: { startedOn: '2026-11-22', completedOn: '', checked: [], evidence: 'e', notes: '' } }, personalNotes: { 1: 'old note' }, topicTakeaways: {} };
  const state = readProgress(memory(JSON.stringify(old)));
  assert.equal(state.personalNotes[1], 'old note');
  assert.equal(state.sessions[1].startedOn, '2026-11-22');
  assert.deepEqual(state.recall, {});
  assert.deepEqual(state.recallDays, {});
  assert.deepEqual(emptyProgress().recall, {});
  const mixed = { recall: {
    'hld-caching:q1': { grade: 'got', step: 1, at: '2026-12-01', due: '2026-12-04', n: 2 },
    'hld-caching:q11': { grade: 'got', step: 0, at: '2026-12-01', due: '2026-12-02', n: 1 },
    'Bad Id:q1': { grade: 'got', step: 0, at: '2026-12-01', due: '2026-12-02', n: 1 },
    'hld-caching:q2': { grade: 'great', step: 0, at: '2026-12-01', due: '2026-12-02' },
    'hld-caching:q3': { grade: 'missed', step: 9, at: '2026-12-01', due: '2026-12-02' },
    'hld-caching:q4': { grade: 'missed', step: 0, at: '2026-12-05', due: '2026-12-02' }
  }, recallDays: { '2026-12-01': 3, nope: 1, '2026-12-02': -1 } };
  const loaded = readProgress(memory(JSON.stringify(mixed)));
  assert.deepEqual(Object.keys(loaded.recall), ['hld-caching:q1']);
  assert.deepEqual(loaded.recallDays, { '2026-12-01': 3 });
  assert.deepEqual(cleanRecall(null), {});
  assert.deepEqual(cleanRecall([]), {});
});

test('the recall study action saves into the existing progress object and survives a reload', () => {
  const state = readProgress(memory(JSON.stringify({ personalNotes: { 2: 'keep me' } })));
  applyStudyAction(state, { kind: 'recall', id: 'con-cas:q3', grade: 'missed' }, '2026-12-01');
  applyStudyAction(state, { kind: 'recall', id: 'con-cas:q3', grade: 'got' }, '2026-12-02');
  assert.deepEqual(state.recall['con-cas:q3'], { grade: 'got', step: 1, at: '2026-12-02', due: '2026-12-05', n: 2 });
  assert.deepEqual(state.recallDays, { '2026-12-01': 1, '2026-12-02': 1 });
  const again = readProgress(memory(JSON.stringify(state)));
  assert.deepEqual(again.recall, state.recall);
  assert.equal(again.personalNotes[2], 'keep me');
  assert.throws(() => applyStudyAction(state, { kind: 'recall', id: 'con-cas', grade: 'got' }, '2026-12-02'), /Unknown interview question/);
  assert.throws(() => applyStudyAction(state, { kind: 'recall', id: 'con-cas:q1', grade: 'yes' }, '2026-12-02'), /Got it, Partly or Missed/);
});

test('adapter translates a recall change into the Codex action and exposes recall + study days', async () => {
  globalThis.window = globalThis.window || {};
  const require = createRequire(import.meta.url);
  const S = require('../ui/engine/schedule-engine.js');
  const E = require('../ui/engine/engagement-engine.js');
  const src = readFileSync(new URL('../ui/adapters/codex-adapter.js', import.meta.url), 'utf8');
  assert.match(src, /case 'recall':/);
  assert.match(src, /p\.recall = clone\(state\.recall \|\| \{\}\)/);
  assert.ok(S && E);
});

test('catalog, due list and readiness use recall grades per subject', () => {
  const pages = { ...topicPagesHld, ...topicPagesHldCases, ...topicPagesCon };
  const catalog = questionCatalog(topicIndexV2, pages);
  const hld = catalog.filter(q => q.subject === 'hld'), con = catalog.filter(q => q.subject === 'concurrency');
  assert.equal(hld.length, 320); // 32 HLD pages after the Dec 2026 cases
  assert.equal(con.length, 230); // 23 concurrency pages after Fork/Join
  assert.equal(new Set(catalog.map(q => q.id)).size, catalog.length);
  assert.equal(recallId('hld-caching', 0), 'hld-caching:q1');
  const state = {};
  saveRecall(state, { id: 'hld-caching:q1', grade: 'got' }, '2026-12-01');
  saveRecall(state, { id: 'hld-caching:q2', grade: 'partly' }, '2026-12-01');
  saveRecall(state, { id: 'hld-caching:q3', grade: 'missed' }, '2026-12-01');
  saveRecall(state, { id: 'con-cas:q1', grade: 'got' }, '2026-12-01');
  saveRecall(state, { id: 'con-cas:q1', grade: 'got' }, '2026-12-02');
  assert.deepEqual(dueQuestions(catalog, state.recall, '2026-12-01').map(q => q.id), []);
  assert.deepEqual(dueQuestions(catalog, state.recall, '2026-12-02').map(q => q.id), ['hld-caching:q1', 'hld-caching:q2', 'hld-caching:q3']);
  assert.ok(dueQuestions(catalog, state.recall, '2026-12-05').some(q => q.id === 'con-cas:q1'));
  const rd = recallReadiness(catalog, state.recall, '2026-12-02');
  const h = rd.rows.find(r => r.subject === 'hld'), c = rd.rows.find(r => r.subject === 'concurrency');
  assert.deepEqual([h.graded, h.got, h.partly, h.missed, h.due], [3, 1, 1, 1, 3]);
  assert.equal(h.score, 0.5); // 1.5 points over 320 HLD questions
  assert.equal(c.score, 0.4); // 1 point over 230 concurrency questions
  // A Got it overdue by more than its own gap counts half.
  const late = recallReadiness(catalog, { 'con-cas:q1': { grade: 'got', step: 0, at: '2026-12-01', due: '2026-12-02', n: 1 } }, '2026-12-10');
  assert.equal(late.rows.find(r => r.subject === 'concurrency').points, 0.5);
  // Opening pages without grading gives 0.
  assert.equal(recallReadiness(catalog, {}, '2026-12-02').overall, 0);
});

test('streak counts consecutive study days ending today or yesterday', () => {
  assert.deepEqual(studyStreak(['2026-11-29', '2026-11-30', '2026-12-01'], '2026-12-01'), { current: 3, best: 3, today: true });
  assert.deepEqual(studyStreak(['2026-11-29', '2026-11-30'], '2026-12-01'), { current: 2, best: 2, today: false });
  assert.deepEqual(studyStreak(['2026-11-20', '2026-11-21', '2026-11-22', '2026-11-30'], '2026-12-02'), { current: 0, best: 3, today: false });
  assert.deepEqual(studyStreak([], '2026-12-01'), { current: 0, best: 0, today: false });
});

test('AI tutor prompts: master prompt has the fixed structure and anti-drift rules, all modes present', () => {
  const ids = aiPrompts.map(p => p.id);
  assert.deepEqual(ids, ['master', 'explain', 'mock', 'lld', 'star', 'quiz', 'code-review']);
  for (let i = 1; i <= 8; i++) assert.match(masterTutorPrompt, new RegExp('Step ' + i + '/8'));
  assert.match(masterTutorPrompt, /ANTI-DRIFT RULES/);
  assert.match(masterTutorPrompt, /ONE question at a time/);
  assert.match(masterTutorPrompt, /Re-anchoring/);
  assert.match(masterTutorPrompt, /Hinglish/);
  for (const p of aiPrompts) {
    assert.ok(p.title && p.use && p.text.length > 300, p.id);
    assert.match(p.text, /one (question )?at a time|ONE at a time|ONE question at a time/i, p.id);
  }
  const filled = fillPrompt(masterTutorPrompt, 'HashMap internals');
  assert.doesNotMatch(filled, /\[TOPIC\]/);
  assert.match(filled, /ONE topic: HashMap internals/);
  assert.equal(fillPrompt('x [TOPIC]', ''), 'x [TOPIC]');
});
