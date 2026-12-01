// My Plan: the 84-day plan data (70 days plus weeks 11–12 appended in Dec 2026), the tick that is saved under the existing storage key (backward-compatible), and the
// rule that the current plan-day moves only when a day is ticked, never with the calendar.
import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyProgress, readProgress, storageKey } from '../progress.js';
import { applyStudyAction } from '../study-actions.js';
import { topicIndexV2 } from '../topic-index-v2.js';
import { planDays, PLAN_WEEKS, PLAN_START, PLAN_LENGTH, cleanMyPlan, setMyPlanDay, currentPlanDay, planDaysBehind } from '../topic-plan.js';

const memory = value => ({ getItem: key => (key === storageKey ? value : null) });
const topicIds = new Set(topicIndexV2.subjects.flatMap(s => s.topics.map(t => t.id)));

test('84 days over 12 weeks from Tue 1 Dec 2026; weekdays 2 h, Saturday and Sunday 6.5 h', () => {
  assert.equal(PLAN_START, '2026-12-01');
  assert.equal(PLAN_LENGTH, 84);
  assert.equal(PLAN_WEEKS.length, 12);
  assert.equal(planDays[0].date, '2026-12-01'); assert.equal(planDays[0].dow, 'Tue');
  assert.equal(planDays[69].date, '2027-02-08');
  assert.equal(planDays[83].date, '2027-02-22'); assert.equal(planDays[83].dow, 'Mon');
  planDays.forEach((d, i) => {
    assert.equal(d.n, i + 1);
    assert.equal(d.week, Math.floor(i / 7) + 1);
    assert.equal(d.weekend, d.dow === 'Sat' || d.dow === 'Sun');
    assert.equal(d.minutes, d.weekend ? 390 : 120);
    assert.equal(d.items[0].kind, 'revise', 'every day starts with Due today');
    assert.ok(d.items.some(it => it.kind === 'code'), 'every day has code');
    assert.ok(d.items.some(it => it.kind === 'speak'), 'every day has spoken questions');
    assert.ok(d.topics.length >= 1);
  });
});

test('every plan item links to a real Index topic, and every Index topic is in the plan', () => {
  const used = new Set();
  for (const d of planDays) for (const it of d.items) if (it.topic) { assert.ok(topicIds.has(it.topic), `day ${d.n}: ${it.topic}`); used.add(it.topic); }
  assert.deepEqual([...topicIds].filter(id => !used.has(id)), []);
});

test('one timed mock interview every week; applying starts in week 6; the RAG project runs in weeks 8–9', () => {
  for (let w = 1; w <= 12; w++) assert.ok(planDays.some(d => d.week === w && d.items.some(it => it.kind === 'mock')), `week ${w} has a mock`);
  assert.ok(!planDays.some(d => d.week < 6 && d.items.some(it => it.kind === 'apply')));
  assert.ok(planDays.some(d => d.week === 6 && d.items.some(it => it.kind === 'apply')));
  const project = planDays.filter(d => d.items.some(it => it.kind === 'project')).map(d => d.week);
  assert.ok(project.length >= 5 && project.every(w => w === 8 || w === 9));
});

test('weeks follow the requested order: story + core Java, Spring, data/messaging, LLD+HLD, Spring AI + DSA', () => {
  const firstWeek = prefix => planDays.find(d => d.topics.some(t => t.startsWith(prefix))).week;
  assert.equal(firstWeek('story-'), 1); assert.equal(firstWeek('java-oop'), 1);
  assert.equal(firstWeek('java-di'), 3);
  assert.equal(firstWeek('sql-'), 5); assert.equal(firstWeek('kafka-'), 5); assert.equal(firstWeek('redis-'), 5); assert.equal(firstWeek('res-'), 5);
  assert.equal(firstWeek('lld-'), 6); assert.equal(firstWeek('hld-'), 6);
  assert.equal(firstWeek('llm-spring-ai'), 8);
  assert.equal(firstWeek('devops-'), 11);
});

test('Dec 2026 gaps: the first 70 days keep their order and every original topic; new pages join the week of their subject', async () => {
  const before = { 1: ['story-intro', 'java-oop'], 2: ['story-project', 'java-equals'], 12: ['con-virtual', 'con-chm', 'con-bq', 'con-pc', 'con-deadlock', 'con-livelock', 'con-starvation'], 50: ['llm-basics', 'llm-tokens'], 70: ['story-salary', 'res-slo'] };
  for (const [n, topics] of Object.entries(before)) assert.deepEqual(planDays[n - 1].topics, topics, 'day ' + n + ' unchanged');
  const weekOf = id => planDays.find(d => d.topics.includes(id) && !d.revise).week;
  for (const id of ['java-string-pool', 'java-optional', 'java-iterators', 'java-list-impl', 'java-comparators', 'java-functional']) assert.equal(weekOf(id), 1, id);
  assert.equal(weekOf('con-forkjoin'), 2);
  for (const id of ['java-boot-startup', 'java-scheduling', 'java-filters', 'java-http-clients', 'java-webflux']) assert.equal(weekOf(id), 3, id);
  for (const id of ['sql-joins', 'sql-aggregation', 'sql-subqueries', 'sql-window', 'sql-query-practice', 'sql-nosql']) assert.equal(weekOf(id), 5, id);
  assert.equal(weekOf('llm-mcp'), 8);
  for (const id of ['lld-tictactoe', 'lld-atm', 'lld-food-delivery', 'lld-cab', 'lld-pubsub', 'lld-kv-ttl', 'dsa-union-find', 'devops-git', 'devops-docker', 'devops-kubernetes', 'devops-cicd', 'devops-aws']) assert.equal(weekOf(id), 11, id);
  for (const id of ['hld-video-streaming', 'hld-google-docs', 'hld-flash-sale']) assert.equal(weekOf(id), 12, id);
  assert.ok(planDays.some(d => d.items.some(it => it.kind === 'dsa' && it.topic === 'dsa-trie')));
});

test('the current plan-day is the first day not ticked and never moves with the calendar', () => {
  assert.equal(currentPlanDay({ done: {} }).n, 1);
  assert.equal(currentPlanDay(undefined).n, 1);
  assert.equal(currentPlanDay({ done: { 1: '2026-12-01', 2: '2026-12-03' } }).n, 3);
  assert.equal(currentPlanDay({ done: { 1: '2026-12-01', 3: '2026-12-03' } }).n, 2, 'a skipped day stays current');
  const all = Object.fromEntries(planDays.map(d => [String(d.n), '2027-02-22']));
  assert.equal(currentPlanDay({ done: all }), null);
  const d1 = currentPlanDay({ done: {} });
  assert.equal(planDaysBehind(d1, '2026-12-05'), 4, 'missed days carry forward: Day 1 is still current, 4 days behind');
  assert.equal(planDaysBehind(d1, '2026-11-30'), 0);
});

test('old progress without myPlan loads as { done: {} } and keeps everything else; bad ticks are dropped', () => {
  const old = { personalNotes: { 1: 'kept' }, mocks: [], recall: { 'java-gc:q1': { grade: 'got', step: 1, at: '2026-12-01', due: '2026-12-04', n: 2 } } };
  const state = readProgress(memory(JSON.stringify(old)));
  assert.deepEqual(state.myPlan, { done: {} });
  assert.equal(state.personalNotes[1], 'kept');
  assert.equal(state.recall['java-gc:q1'].due, '2026-12-04');
  assert.deepEqual(emptyProgress().myPlan, { done: {} });
  assert.deepEqual(cleanMyPlan({ done: { 1: '2026-12-01', 0: '2026-12-01', 85: '2026-12-01', x: '2026-12-01', 2: '2026-02-30', 3: 5, '04': '2026-12-01' } }), { done: { 1: '2026-12-01' } });
  assert.deepEqual(cleanMyPlan('x'), { done: {} });
  assert.deepEqual(readProgress(memory(JSON.stringify({ myPlan: { done: { 5: '2026-12-06', 99: '2026-12-06' } } }))).myPlan, { done: { 5: '2026-12-06' } });
});

test('a myPlan action ticks and unticks one day on the IST date and round-trips through storage', () => {
  const state = emptyProgress();
  applyStudyAction(state, { kind: 'myPlan', day: 1, done: true }, '2026-12-01');
  applyStudyAction(state, { kind: 'myPlan', day: 2, done: true }, '2026-12-03');
  assert.deepEqual(state.myPlan.done, { 1: '2026-12-01', 2: '2026-12-03' });
  assert.equal(currentPlanDay(state.myPlan).n, 3);
  applyStudyAction(state, { kind: 'myPlan', day: 2, done: false }, '2026-12-03');
  assert.equal(currentPlanDay(state.myPlan).n, 2);
  assert.throws(() => applyStudyAction(state, { kind: 'myPlan', day: 85, done: true }, '2026-12-03'));
  assert.throws(() => setMyPlanDay(state, { day: 1, done: true }, 'today'));
  assert.deepEqual(readProgress(memory(JSON.stringify(state))).myPlan, state.myPlan);
});

test('the browser host saves a My Plan tick in the existing storage key and exposes it to the UI', async () => {
  const { S, E, codex, createCodexAdapter, createCodexHost, memoryStorage } = await import('../ui/checks/codex-load.mjs');
  const storage = memoryStorage();
  const A = createCodexAdapter({ S, E, codex });
  const host = createCodexHost({ S, E, adapter: A, codex, storage, today: () => '2026-12-01' });
  const r = await host.change({ type: 'myPlan', day: 1, done: true, at: '2026-12-01T16:00:00.000Z' });
  assert.equal(r.ok, true);
  assert.deepEqual(JSON.parse(storage.getItem(storageKey)).myPlan, { done: { 1: '2026-12-01' } });
  assert.deepEqual(host.progress().myPlan, { done: { 1: '2026-12-01' } });
  const refused = await host.change({ type: 'myPlan', day: 'x' });
  assert.equal(refused.ok, false);
  const off = await host.change({ type: 'myPlan', day: 1, done: false });
  assert.equal(off.ok, true);
  assert.deepEqual(JSON.parse(storage.getItem(storageKey)).myPlan, { done: {} });
});
