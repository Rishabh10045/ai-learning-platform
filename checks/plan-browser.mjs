// Chromium: My Plan dashboard (#plan). Old progress loads, sidebar and Start here link, today's plan-day highlighted,
// week sections, item links to real topic pages, ticking saves under the existing key, the plan-day moves only on a
// tick (not with the calendar), and a phone-width layout. Screenshots go to STUDY_SCREENSHOTS or the first argument.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { mkdirSync } from 'node:fs';
import { createStudyServer } from '../backend/server.mjs';
import { openStudyDatabase } from '../backend/database.mjs';
import { topicIndexV2 } from '../topic-index-v2.js';

const puppeteer = createRequire(import.meta.url)('puppeteer-core');
const KEY = 'ai-learning-platform.study-desk.v1';
const shots = process.env.STUDY_SCREENSHOTS || process.argv[2] || '';
if (shots) mkdirSync(shots, { recursive: true });
const topicIds = new Set(topicIndexV2.subjects.flatMap(s => s.topics.map(t => t.id)));
const db = openStudyDatabase(':memory:');
const { server } = createStudyServer({ db, sendReminder: null });
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port + '/';
let passed = 0;
const ok = (cond, label, detail) => { assert.ok(cond, label + (detail ? ' · ' + detail : '')); passed++; console.log('PASS  ' + label); };
const snap = async (page, name, full) => { if (shots) await page.screenshot({ path: shots + '/' + name + '.png', fullPage: !!full }); };
const oldProgress = { sessions: {}, unavailable: [], videoProgress: {}, personalNotes: { 1: 'Kept from before My Plan' }, udemyLectures: {}, assessments: {}, planned: {}, topicTakeaways: {},
  recall: { 'java-gc:q1': { grade: 'got', step: 0, at: '2026-11-30', due: '2026-12-01', n: 1 } }, recallDays: { '2026-11-30': 1 }, mocks: [] };

let browser;
try {
  browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await (await browser.createBrowserContext()).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.setViewport({ width: 1366, height: 900 });
  ok((await fetch(base + 'topic-plan.js', { method: 'HEAD' })).status === 200, 'server allowlist serves topic-plan.js');
  await page.goto(base + '?today=2026-12-01#today', { waitUntil: 'load' });
  await page.evaluate((k, v) => { localStorage.clear(); localStorage.setItem(k, v); }, KEY, JSON.stringify(oldProgress));
  let today = '2026-12-01';
  const go = async hash => { await page.goto('about:blank'); await page.goto(base + '?today=' + today + hash, { waitUntil: 'load' }); await page.waitForFunction(() => document.body.dataset.ready === 'true'); };

  await go('#today');
  const link = await page.$eval('#sd-start-plan', a => ({ href: a.getAttribute('href'), text: a.textContent }));
  ok(link.href === '#plan' && /^Start Day 1: /.test(link.text) && /Your 60-second self-introduction|intro/i.test(link.text), 'Home CTA "Start Day 1" links to My Plan Day 1', JSON.stringify(link));
  const nav = await page.$$eval('.sd-maintabs a', as => as.map(a => [a.getAttribute('href'), a.textContent]));
  ok(nav.some(([h, t]) => h === '#plan' && /My Plan/.test(t)), 'main tabs have My Plan', JSON.stringify(nav));
  await snap(page, 'plan-01-start-here-link');

  await go('#plan');
  const v = await page.evaluate(() => ({
    title: document.querySelector('h1').textContent, current: document.getElementById('sd-plan-current').textContent,
    weeks: document.querySelectorAll('.sd-plan-week').length, openWeeks: [...document.querySelectorAll('.sd-plan-week')].filter(d => d.open).map(d => d.id),
    curDays: [...document.querySelectorAll('.sd-plan-day.is-current')].map(li => li.id), aria: document.querySelector('.sd-plan-day[aria-current="step"]')?.id,
    hrefs: [...document.querySelectorAll('#sd-main a[href^="#topic/"], main a[href^="#topic/"]')].map(a => a.getAttribute('href')),
    navCurrent: document.querySelector('.sd-maintabs a[aria-current="page"]')?.getAttribute('href')
  }));
  ok(v.title === 'My Plan' && v.navCurrent === '#plan', 'My Plan page opens and is marked current in the main tabs', JSON.stringify([v.title, v.navCurrent]));
  ok(/Up next: Day 1 of 84/.test(v.current) && /Tue 1 Dec 2026|1 Dec/.test(v.current), 'Day 1 is up next with its suggested date', v.current.slice(0, 160));
  ok(v.weeks === 12 && v.openWeeks.join() === 'sd-plan-week-1', 'twelve week sections, the current week open', JSON.stringify(v.openWeeks));
  ok(v.curDays.join() === 'sd-plan-day-1' && v.aria === 'sd-plan-day-1', 'today\'s plan-day is highlighted', JSON.stringify(v.curDays));
  const bad = v.hrefs.filter(h => !topicIds.has(h.slice(7)));
  ok(v.hrefs.length > 100 && bad.length === 0, 'every topic link points to a real Index topic', v.hrefs.length + ' links, bad: ' + bad.join(' '));
  await snap(page, 'plan-02-dashboard');

  // A topic link opens the real topic page.
  await page.click('#sd-plan-current a[href="#topic/java-oop"]');
  await page.waitForFunction(() => location.hash === '#topic/java-oop' && document.querySelector('h1') && document.querySelector('h1').textContent !== 'My Plan');
  ok(/OOP|object/i.test(await page.$eval('h1', el => el.textContent)), 'Day 1 item opens the java-oop topic page');

  // Calendar alone never moves the plan: three days later, Day 1 is still up next, with a gentle note.
  today = '2026-12-04';
  await go('#plan');
  const late = await page.$eval('#sd-plan-current', el => el.textContent);
  ok(/Up next: Day 1 of 84/.test(late) && /3 days behind/.test(late) && /That is fine/.test(late), 'missed days carry forward: still Day 1, 3 days behind', late.slice(0, 220));

  // Tick Day 1: saved under the existing key, Day 2 becomes current; older progress kept.
  await page.click('#sd-plan-tick-1');
  await page.waitForFunction(() => /Up next: Day 2 of 84/.test(document.getElementById('sd-plan-current')?.textContent || ''));
  const saved = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  ok(JSON.stringify(saved.myPlan) === JSON.stringify({ done: { 1: '2026-12-04' } }), 'tick saved under the existing key with the IST date', JSON.stringify(saved.myPlan));
  ok(saved.personalNotes['1'] === 'Kept from before My Plan' && saved.recall['java-gc:q1'], 'older progress kept');
  const after = await page.evaluate(() => ({ cur: [...document.querySelectorAll('.sd-plan-day.is-current')].map(li => li.id), done: document.getElementById('sd-plan-day-1').className, count: document.querySelector('.sd-plan-overall').textContent }));
  ok(after.cur.join() === 'sd-plan-day-2' && /is-done/.test(after.done) && /1 of 84 days done/.test(after.count), 'Day 2 is now highlighted and Day 1 shows done', JSON.stringify(after));
  await snap(page, 'plan-03-day1-ticked');
  await go('#today');
  ok(/^Start Day 2: /.test(await page.$eval('#sd-start-plan', a => a.textContent)), 'Home CTA now points to Day 2');

  // Untick returns to Day 1.
  await go('#plan');
  await page.click('#sd-plan-tick-1');
  await page.waitForFunction(() => /Up next: Day 1 of 84/.test(document.getElementById('sd-plan-current')?.textContent || ''));
  ok(JSON.stringify((await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY)).myPlan) === '{"done":{}}', 'unticking removes the day');

  // Phone width: the dashboard fits a 390 px screen and the tick target is at least 44 px tall.
  await page.setViewport({ width: 390, height: 844, isMobile: true });
  await go('#plan');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'My Plan fits a 390 px phone');
  const tickH = await page.$eval('label[for="sd-plan-tick-1"]', el => el.getBoundingClientRect().height);
  ok(tickH >= 44, 'tick target is at least 44 px tall on a phone', String(tickH));
  await snap(page, 'plan-04-phone');
  ok(errors.length === 0, 'no page errors', errors.join(' | '));
  console.log(passed + ' plan browser checks passed');
} finally {
  await browser?.close();
  server.close();
}
