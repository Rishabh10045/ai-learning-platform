// Chromium: old progress loads, Read/Recall mode, grading, Due today, readiness, Start here + streak, AI Tutor Prompts.
// Screenshots go to STUDY_SCREENSHOTS (or the first argument) when set.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { mkdirSync } from 'node:fs';
import { createStudyServer } from '../backend/server.mjs';
import { openStudyDatabase } from '../backend/database.mjs';
import { topicIndexV2 } from '../topic-index-v2.js';
import { topicPagesStory } from '../topic-pages-story.js';
import { topicPagesSql } from '../topic-pages-sql.js';
import { topicPagesJava } from '../topic-pages-java.js';

const puppeteer = createRequire(import.meta.url)('puppeteer-core');
const KEY = 'ai-learning-platform.study-desk.v1';
const shots = process.env.STUDY_SCREENSHOTS || process.argv[2] || '';
if (shots) mkdirSync(shots, { recursive: true });
const db = openStudyDatabase(':memory:');
const { server } = createStudyServer({ db, sendReminder: null });
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port + '/';
let passed = 0;
const ok = (cond, label, detail) => { assert.ok(cond, label + (detail ? ' · ' + detail : '')); passed++; console.log('PASS  ' + label); };
const snap = async (page, name) => { if (shots) await page.screenshot({ path: shots + '/' + name + '.png', fullPage: false }); };

// Progress saved by the app before recall existed (no `recall`, no `recallDays`).
const oldProgress = {
  sessions: { 1: { startedOn: '2026-11-30', completedOn: '', checked: [], evidence: '', notes: '' } },
  unavailable: [], videoProgress: {}, personalNotes: { 1: 'Old note from before recall mode' }, udemyLectures: {},
  assessments: {}, planned: {}, topicTakeaways: {}, preferences: { weekdayMinutes: 120, saturdayMinutes: 240, sundayMinutes: 240, emailReminders: false }
};

let browser;
try {
  browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.setViewport({ width: 1366, height: 900 });
  for (const name of ['topic-recall.js', 'topic-ai-prompts.js']) ok((await fetch(base + name, { method: 'HEAD' })).status === 200, 'server allowlist serves ' + name);

  await page.goto(base + '?today=2026-12-01#today', { waitUntil: 'load' });
  await page.evaluate((k, v) => { localStorage.clear(); localStorage.setItem(k, v); }, KEY, JSON.stringify(oldProgress));
  const go = async (today, hash) => {
    await page.goto('about:blank');   // a hash-only change would not reload the app
    await page.goto(base + '?today=' + today + hash, { waitUntil: 'load' });
    await page.waitForFunction(() => document.body.dataset.ready === 'true');
  };
  await go('2026-12-01', '#day-1/my-notes');
  const noteVal = await page.$eval('#sd-notes-ta', el => el.value).catch(e => 'ERR ' + e.message);
  ok(noteVal === 'Old note from before recall mode', 'old progress loads (Day 1 note kept)', noteVal + ' / ' + await page.evaluate(k => localStorage.getItem(k), KEY));

  // Today: Start here with motivation, plan, notebook prompt, streak from the existing session start.
  await go('2026-12-01', '#today');
  const start = await page.$eval('#sd-start', el => ({ text: el.textContent, steps: el.querySelectorAll('.sd-start-steps li').length, notes: el.querySelectorAll('.sd-notebook li').length, streak: document.querySelector('.sd-stat-streak').textContent, chips: el.querySelectorAll('.sd-streak').length }));
  ok(start.steps === 4 && start.notes >= 3, 'Start here shows a 4-step plan and a notebook prompt', JSON.stringify(start));
  ok(/1-day streak/.test(start.streak), 'streak counts yesterday’s session start', start.streak);
  ok(start.chips === 0 && (await page.$$('.sd-stat-streak')).length === 1, 'Today shows the streak once (stat card only, no second chip in Start here)');
  ok(/Revision/.test(start.text) && /Speak 4 questions/.test(start.text) && start.text.includes('Notebook prompt'), 'Start here names revision, new topic, code and speaking');
  await snap(page, '01-today-start-here');

  // Topic page: Read mode default, no answer open.
  await go('2026-12-01', '#topic/hld-caching');
  const read = await page.evaluate(() => ({ qa: document.querySelectorAll('details.sd-qa').length, open: document.querySelectorAll('details.sd-qa[open]').length, mode: document.querySelector('.sd-mode button[aria-pressed="true"]').dataset.mode }));
  ok(read.qa === 10 && read.open === 0 && read.mode === 'read', 'topic page opens in Read mode with every answer closed', JSON.stringify(read));
  await page.$eval('#sd-qa', el => el.scrollIntoView());
  await snap(page, '02-topic-read-mode');

  // Recall mode: answer hidden until Reveal, then grade.
  await page.$eval('.sd-mode button[data-mode="recall"]', el => el.click());
  await page.waitForSelector('.sd-recall');
  const recall = await page.evaluate(() => ({ cards: document.querySelectorAll('.sd-recall').length, answers: document.querySelectorAll('.sd-recall .sd-answer').length, ta: document.querySelectorAll('.sd-recall textarea').length }));
  ok(recall.cards === 10 && recall.answers === 0 && recall.ta === 10, 'Recall mode hides all 10 answers behind Reveal', JSON.stringify(recall));
  await page.type('.sd-recall[data-qid="hld-caching:q1"] textarea', 'Cache-aside: read cache, miss goes to DB, then fill with TTL.');
  await page.$eval('#sd-qa', el => el.scrollIntoView());
  await snap(page, '03-recall-before-reveal');
  const gradeQ = async (qid, grade) => {
    await page.$eval('.sd-recall[data-qid="' + qid + '"] .sd-reveal-btn', el => el.click());
    await page.waitForSelector('.sd-recall[data-qid="' + qid + '"] .sd-answer');
    if (qid === 'hld-caching:q1') { await page.$eval('.sd-recall[data-qid="hld-caching:q1"]', el => el.scrollIntoView()); await snap(page, '04-recall-revealed-grade'); }
    await page.$eval('.sd-recall[data-qid="' + qid + '"] button[data-grade="' + grade + '"]', el => el.click());
    await page.waitForFunction((qid, k) => (JSON.parse(localStorage.getItem(k)).recall || {})[qid], { timeout: 5000 }, qid, KEY)
      .catch(async e => { throw new Error('grade not saved for ' + qid + ': toast=' + await page.$eval('.sd-toast', el => el.textContent).catch(() => '?') + ' errors=' + errors.join('|')); });
  };
  await gradeQ('hld-caching:q1', 'got');
  await gradeQ('hld-caching:q2', 'partly');
  await gradeQ('hld-caching:q3', 'missed');
  await gradeQ('con-cas:q1'.replace('con-cas', 'hld-caching').replace('q1', 'q4'), 'got');
  const stored = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  ok(stored.recall['hld-caching:q1'].due === '2026-12-02' && stored.recall['hld-caching:q3'].grade === 'missed', 'grades are saved inside ' + KEY, JSON.stringify(stored.recall));
  ok(stored.personalNotes[1] === 'Old note from before recall mode' && stored.sessions[1].startedOn === '2026-11-30', 'old progress is kept after grading');
  ok(stored.recallDays['2026-12-01'] === 4, 'today’s grades are counted for the streak');
  await page.waitForFunction(() => document.querySelector('.sd-recall[data-qid="hld-caching:q1"] .sd-recall-h')?.textContent.includes('Got it'));
  ok(true, 'graded card shows its grade and next date');
  const nav = await page.$eval('.sd-maintab[data-tab="practice"]', el => el.getAttribute('aria-label') + ' | badge ' + (el.querySelector('.sd-maintab-badge')?.textContent || 'none'));
  ok(/Practice, 0 due today/.test(nav) && /badge none/.test(nav), 'nothing is due on the day of grading', nav);

  // Next day: everything graded yesterday is due.
  await go('2026-12-02', '#revise');
  const due = await page.$$eval('#sd-due-list .sd-recall', els => els.map(e => e.dataset.qid));
  ok(due.length === 4 && due.includes('hld-caching:q3'), 'Due today lists yesterday’s questions', JSON.stringify(due));
  const row = await page.$eval('.sd-ready-table tr[data-subject="hld"]', tr => [...tr.children].map(td => td.textContent.trim()));
  ok(row[2] === '4/320' && row[3] === '2' && row[4] === '1' && row[5] === '1', 'readiness counts grades per subject', JSON.stringify(row));
  const overallBefore = await page.$eval('.sd-ready-table tr[data-subject="hld"] .sd-ready-pct', el => el.textContent);
  await snap(page, '05-due-today-readiness');
  await page.$eval('.sd-recall[data-qid="hld-caching:q3"] .sd-reveal-btn', el => el.click());
  await page.$eval('.sd-recall[data-qid="hld-caching:q3"] button[data-grade="got"]', el => el.click());
  await page.waitForFunction(() => document.querySelectorAll('#sd-due-list .sd-recall').length === 3);
  ok(true, 'grading a due question removes it from Due today');
  const after = await page.evaluate(k => JSON.parse(localStorage.getItem(k)).recall['hld-caching:q3'], KEY);
  ok(after.grade === 'got' && after.step === 1 && after.due === '2026-12-05', 'Missed (+1) then Got it advances to +3 days', JSON.stringify(after));
  const overallAfter = await page.$eval('.sd-ready-table tr[data-subject="hld"] .sd-ready-pct', el => el.textContent);
  ok(overallBefore !== overallAfter && parseFloat(overallAfter) > parseFloat(overallBefore), 'HLD readiness rises after a Missed becomes Got it', overallBefore + ' → ' + overallAfter);

  // Streak: 30 Nov session start, 1 and 2 Dec recall grades.
  await go('2026-12-02', '#today');
  const streak = await page.$eval('.sd-stat-streak', el => el.textContent);
  ok(/3-day streak/.test(streak), 'streak grows with daily recall', streak);

  // Index shows the readiness card.
  await go('2026-12-02', '#index');
  ok(await page.$('.sd-readiness') !== null, 'Index shows recall readiness');

  // AI Tutor Prompts page.
  await go('2026-12-02', '#prompts');
  const prompts = await page.$$eval('.sd-prompt', els => els.map(e => e.dataset.prompt));
  ok(prompts.length === 7 && prompts[0] === 'master', 'AI Tutor Prompts shows 7 prompts', JSON.stringify(prompts));
  await page.type('#sd-prompt-topic', 'HashMap internals');
  const filled = await page.$eval('#sd-prompt-master', el => el.value);
  ok(filled.includes('ONE topic: HashMap internals') && !filled.includes('[TOPIC]'), 'typing a topic fills every prompt');
  await snap(page, '06-ai-tutor-prompts');
  await go('2026-12-02', '#topic/con-cas');
  ok((await page.$eval('#sd-tutor-prompt', el => el.value)).includes('ONE topic: '), 'topic page has a filled tutor prompt');

  // New subjects (Dec 2026): every row has a page, none shows Coming, pages render with 10 questions.
  for (const [sid, pages] of [['story', topicPagesStory], ['sql', topicPagesSql]]) {
    const subj = topicIndexV2.subjects.find(s => s.id === sid);
    const rows = subj.topics.flatMap(t => [t, ...t.subtopics]);
    await go('2026-12-02', '#index');
    await page.$eval('.sd-index-tools .sd-filters', (el, name) => [...el.querySelectorAll('button')].find(b => b.textContent === name).click(), subj.title);
    const count = await page.$eval('#sd-index-count', el => el.textContent);
    ok(count === rows.length + ' rows match. 0 still coming.', subj.title + ' Index rows all have pages', count);
    await page.setViewport({ width: 320, height: 800, isMobile: true, hasTouch: true });
    for (const entry of rows) {
      await go('2026-12-02', '#topic/' + entry.id);
      const st = await page.evaluate(() => ({ h1: document.querySelector('main h1')?.textContent, qa: document.querySelectorAll('details.sd-qa').length, coming: /A full topic page is coming/.test(document.querySelector('main').textContent), over: document.documentElement.scrollWidth - innerWidth, code: !!document.querySelector('main pre.sd-code'), status: document.querySelector('header .sd-meta')?.textContent || '' }));
      assert.ok(st.h1 === entry.title && st.qa === 10 && !st.coming && st.over <= 1 && /Not studied/.test(st.status), entry.id + ' ' + JSON.stringify(st));
      const parent = subj.topics.find(t => t.id === entry.id || t.subtopics.includes(entry));
      if (pages[parent.id].code) assert.ok(st.code, entry.id + ' shows its Java model');
    }
    ok(true, rows.length + ' ' + subj.title + ' routes render at 320 px with 10 questions and no Coming text');
    await page.setViewport({ width: 1366, height: 900 });
  }
  await go('2026-12-02', '#topic/story-star-delivery');
  await page.$eval('#story-star-incident', el => el.scrollIntoView());
  await snap(page, '08-story-star-page');
  await go('2026-12-02', '#topic/sql-locking');
  await page.$eval('main pre.sd-code', el => el.scrollIntoView());
  await snap(page, '09-sql-locking-java');

  // Java + Spring pages on existing Index rows (days unchanged, so day links still show).
  {
    const javaSubject = topicIndexV2.subjects.find(s => s.id === 'java');
    const javaRows = javaSubject.topics.filter(t => topicPagesJava[t.id]).flatMap(t => [t, ...t.subtopics]);
    await page.setViewport({ width: 320, height: 800, isMobile: true, hasTouch: true });
    for (const entry of javaRows) {
      await go('2026-12-02', '#topic/' + entry.id);
      const st = await page.evaluate(() => ({ h1: document.querySelector('main h1')?.textContent, qa: document.querySelectorAll('details.sd-qa').length, coming: /A full topic page is coming/.test(document.querySelector('main').textContent), over: document.documentElement.scrollWidth - innerWidth, code: !!document.querySelector('main pre.sd-code'), status: document.querySelector('header .sd-meta')?.textContent || '' }));
      assert.ok(st.h1 === entry.title && st.qa === 10 && !st.coming && st.over <= 1 && st.code && /Not studied/.test(st.status), entry.id + ' ' + JSON.stringify(st));
    }
    ok(true, javaRows.length + ' Java + Spring routes render at 320 px with 10 questions, Java model and no Coming text');
    await page.setViewport({ width: 1366, height: 900 });
    await go('2026-12-02', '#topic/java-transactional');
    await page.$eval('main pre.sd-code', el => el.scrollIntoView());
    await snap(page, '10-java-transactional');
  }

  // Narrow screens.
  for (const hash of ['#today', '#revise', '#prompts', '#topic/hld-caching']) {
    await page.setViewport({ width: 320, height: 800, isMobile: true, hasTouch: true });
    await go('2026-12-02', hash);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok(over <= 1, '320 px no horizontal overflow on ' + hash, String(over));
  }
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await go('2026-12-02', '#revise');
  await snap(page, '07-due-today-390');
  ok(errors.length === 0, 'no console errors', errors.join(' | '));
  console.log(passed + ' recall browser checks passed');
} finally {
  await browser?.close();
  server.close();
}
