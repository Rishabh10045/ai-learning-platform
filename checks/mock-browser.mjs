// Chromium: timed mock interview. Old progress loads, setup, timer auto-reveal, self-grades saved as recall grades,
// summary with weak topics, history under the existing storage key, and a phone-width layout.
// Screenshots go to STUDY_SCREENSHOTS (or the first argument) when set.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { mkdirSync } from 'node:fs';
import { createStudyServer } from '../backend/server.mjs';
import { openStudyDatabase } from '../backend/database.mjs';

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
const oldProgress = { sessions: {}, unavailable: [], videoProgress: {}, personalNotes: { 1: 'Kept from before mock mode' }, udemyLectures: {}, assessments: {}, planned: {}, topicTakeaways: {},
  recall: { 'java-gc:q1': { grade: 'got', step: 0, at: '2026-11-30', due: '2026-12-01', n: 1 } }, recallDays: { '2026-11-30': 1 } };

let browser;
try {
  browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await (await browser.createBrowserContext()).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.setViewport({ width: 1366, height: 900 });
  ok((await fetch(base + 'topic-mock.js', { method: 'HEAD' })).status === 200, 'server allowlist serves topic-mock.js');
  await page.goto(base + '?today=2026-12-01#today', { waitUntil: 'load' });
  await page.evaluate((k, v) => { localStorage.clear(); localStorage.setItem(k, v); }, KEY, JSON.stringify(oldProgress));
  const go = async hash => { await page.goto('about:blank'); await page.goto(base + '?today=2026-12-01' + hash, { waitUntil: 'load' }); await page.waitForFunction(() => document.body.dataset.ready === 'true'); };

  await go('#mock');
  const nav = await page.evaluate(() => ({ tab: document.querySelector('.sd-maintabs a[aria-current="page"]')?.getAttribute('href'), sub: [...document.querySelectorAll('.sd-subtabs a')].map(a => [a.getAttribute('href'), a.textContent, a.getAttribute('aria-current')]) }));
  ok(nav.tab === '#practice' && nav.sub.some(([h, t, c]) => h === '#mock' && /Mock interview/.test(t) && c === 'page'), 'Practice tab is current and has a Mock interview sub-tab', JSON.stringify(nav));
  const setup = await page.evaluate(() => ({ subjects: [...document.querySelectorAll('.sd-mock-subjects input')].map(i => i.value), level: !!document.getElementById('sd-mock-level'), count: !!document.getElementById('sd-mock-count'), secs: !!document.getElementById('sd-mock-seconds'), hist: document.getElementById('sd-mock-history').textContent }));
  ok(setup.subjects.includes('java') && setup.subjects.includes('hld') && setup.level && setup.count && setup.secs, 'setup offers subjects, level, count and timer', JSON.stringify(setup.subjects));
  ok(/No mock interviews yet/.test(setup.hist), 'old progress without mocks shows an empty history');
  await snap(page, 'mock-01-setup');

  await page.click('#sd-mock-s-java');
  await page.select('#sd-mock-level', 'senior');
  await page.select('#sd-mock-count', '5');
  await page.select('#sd-mock-seconds', '60');
  await page.click('#sd-mock-start');
  await page.waitForSelector('.sd-mock-q');
  const run = await page.evaluate(() => ({ eyebrow: document.querySelector('.sd-eyebrow').textContent, timer: document.getElementById('sd-mock-timer').textContent, answer: !!document.querySelector('.sd-mock-q .sd-answer'), meta: document.querySelector('.sd-mock-q .sd-muted').textContent }));
  ok(/question 1 of 5/.test(run.eyebrow) && /^(1:00|0:5\d)$/.test(run.timer) && !run.answer, 'question 1 of 5 with a running 1:00 timer and the answer hidden', JSON.stringify(run));
  ok(/senior/.test(run.meta) && /Java/.test(run.meta), 'question is a senior Java question', run.meta);
  await page.type('#sd-mock-answer', 'G1 splits the heap into regions and collects the ones with most garbage first.');
  await snap(page, 'mock-02-question-timer');

  // Timer: fast-forward the deadline and let the countdown reveal the answer on its own.
  await page.evaluate(() => { const real = Date.now; Date.now = () => real() + 61000; });
  await page.waitForSelector('.sd-mock-q .sd-answer', { timeout: 3000 });
  const timed = await page.evaluate(() => ({ warn: document.querySelector('.sd-mock-q .sd-callout-warn')?.textContent || '', ta: document.getElementById('sd-mock-answer').value }));
  ok(/Time is up/.test(timed.warn) && /G1 splits/.test(timed.ta), 'timer runs out: model answer revealed, typed answer kept', JSON.stringify(timed));
  await snap(page, 'mock-03-revealed');

  const qids = [];
  for (const g of ['missed', 'partly', 'got', 'missed', 'got']) {
    await page.waitForSelector('.sd-mock-q');
    if (!(await page.$('.sd-mock-q .sd-answer'))) await page.click('#sd-mock-reveal');
    await page.waitForSelector('.sd-mock-q .sd-grade button');
    qids.push(await page.$eval('.sd-mock-q', el => el.dataset.qid));
    await page.click('.sd-mock-q .sd-grade-' + g);
  }
  await page.waitForSelector('#sd-mock-summary');
  await new Promise(r => setTimeout(r, 300));
  const sum = await page.evaluate(() => ({ score: document.getElementById('sd-mock-score').textContent, counts: document.querySelector('.sd-mock-counts').textContent, weak: [...document.querySelectorAll('.sd-mock-weaklist a')].map(a => a.getAttribute('href')) }));
  ok(sum.score === '50%' && /2 Got it/.test(sum.counts) && /1 Partly/.test(sum.counts) && /2 Missed/.test(sum.counts), 'summary shows score and counts', JSON.stringify(sum));
  ok(sum.weak.length >= 1 && sum.weak.length <= 3 && sum.weak.every(h => /^#topic\/java-/.test(h)), 'summary lists weak Java topics with links', sum.weak.join(' '));
  await snap(page, 'mock-04-summary');

  const saved = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  ok(saved.mocks?.length === 1 && saved.mocks[0].count === 5 && saved.mocks[0].level === 'senior' && saved.mocks[0].seconds === 60 && saved.mocks[0].missed === 2, 'mock summary saved under the existing key', JSON.stringify(saved.mocks));
  ok(qids.every(id => saved.recall[id]) && saved.recall[qids[0]].grade === 'missed' && saved.recall[qids[0]].due === '2026-12-02', 'every grade is a recall grade in the same queue', qids.join(','));
  ok(saved.personalNotes['1'] === 'Kept from before mock mode' && saved.recall['java-gc:q1'], 'older progress kept');
  ok(saved.recallDays['2026-12-01'] === 5, 'grades count for the streak', JSON.stringify(saved.recallDays));

  await go('#revise');
  const due = await page.$eval('#sd-due-list', el => el.querySelectorAll('.sd-recall').length);
  ok(due >= 1, 'Due today shows the question due from before (java-gc:q1)', String(due));
  await go('#mock');
  const hist = await page.$eval('#sd-mock-history', el => el.textContent);
  ok(/50%/.test(hist) && /5 questions/.test(hist), 'history lists the finished mock interview', hist);

  // Phone width: setup and a question fit without horizontal scrolling.
  await page.setViewport({ width: 390, height: 844, isMobile: true });
  await go('#mock');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'setup fits a 390 px phone');
  await snap(page, 'mock-05-phone-setup');
  await page.click('#sd-mock-start');
  await page.waitForSelector('.sd-mock-q');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'question fits a 390 px phone');
  await snap(page, 'mock-06-phone-question');
  await page.click('#sd-mock-stop');
  await page.waitForSelector('#sd-mock-summary');
  const stopped = await page.evaluate(k => JSON.parse(localStorage.getItem(k)).mocks.length, KEY);
  ok(stopped === 1, 'ending early without grades saves nothing', String(stopped));
  ok(errors.length === 0, 'no page errors', errors.join(' | '));
  console.log(passed + ' mock browser checks passed');
} finally {
  await browser?.close();
  server.close();
}
