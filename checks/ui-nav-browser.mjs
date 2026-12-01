// Chromium: the simple layout of the root app (ui/study-desk.js with layout "simple").
// 4 main tabs (Home, My Plan, Practice, Library) + a More menu with every secondary page, Home with one primary CTA
// and a 4-step checklist, Library subject cards and topic lists, the topic page as a lesson (breadcrumb, progress,
// Read → Recall → Code → Done, Prev/Next), old hash routes still resolving, a phone bottom bar with no horizontal
// overflow at 390 px, light theme by default and readable contrast. Screenshots go to STUDY_SCREENSHOTS or argv[2].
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
const allIds = new Set(topicIndexV2.subjects.flatMap(s => s.topics.flatMap(t => [t.id, ...(t.subtopics || []).map(x => x.id)])));
const db = openStudyDatabase(':memory:');
const { server } = createStudyServer({ db, sendReminder: null });
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port + '/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let passed = 0;
const ok = (cond, label, detail) => { assert.ok(cond, label + (detail ? ' · ' + detail : '')); passed++; console.log('PASS  ' + label); };
const snap = async (page, name) => { if (shots) await page.screenshot({ path: shots + '/' + name + '.png' }); };
// Old progress: one recall grade due on 1 Dec, a Day 1 note, nothing about the new layout.
const oldProgress = { sessions: {}, unavailable: [], videoProgress: {}, personalNotes: { 1: 'Kept from before the simple UI' }, udemyLectures: {}, assessments: {}, planned: {}, topicTakeaways: {},
  recall: { 'java-gc:q1': { grade: 'got', step: 0, at: '2026-11-30', due: '2026-12-01', n: 1 } }, recallDays: { '2026-11-30': 1 }, mocks: [] };

let browser;
try {
  browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await (await browser.createBrowserContext()).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.setViewport({ width: 1280, height: 900 });
  await page.goto(base + '?today=2026-12-01#today', { waitUntil: 'load' });
  await page.evaluate((k, v) => { localStorage.clear(); localStorage.setItem(k, v); }, KEY, JSON.stringify(oldProgress));
  const go = async hash => { await page.goto('about:blank'); await page.goto(base + '?today=2026-12-01' + hash, { waitUntil: 'load' }); await page.waitForFunction(() => document.body.dataset.ready === 'true'); await sleep(60); };
  const route = async hash => { await page.evaluate(h => { location.hash = h; }, hash); await sleep(150); };
  const tabs = () => page.$$eval('.sd-maintabs a', as => as.map(a => [a.getAttribute('href'), a.querySelector('.sd-maintab-t').textContent, a.getAttribute('aria-current')]));
  const currentTab = () => page.evaluate(() => document.querySelector('.sd-maintabs a[aria-current="page"]')?.getAttribute('href') || null);

  // 1. Four main tabs, Home current, no always-on sidebar.
  await go('#today');
  const t = await tabs();
  ok(JSON.stringify(t.map(x => x[0])) === '["#today","#plan","#practice","#library"]' && JSON.stringify(t.map(x => x[1])) === '["Home","My Plan","Practice","Library"]', 'exactly 4 main tabs: Home, My Plan, Practice, Library', JSON.stringify(t));
  ok(await currentTab() === '#today', 'Home tab is current on #today');
  const side = await page.evaluate(() => { const s = document.getElementById('sd-sidebar'), r = s.getBoundingClientRect(); return { vis: getComputedStyle(s).visibility, right: r.right, sideNav: document.querySelector('.sd-sidenav').hidden }; });
  ok(side.vis === 'hidden' && side.right <= 0 && side.sideNav, 'the long subject sidebar is not shown until asked for', JSON.stringify(side));
  ok(await page.evaluate(() => { const b = document.querySelector('.sd-navtoggle'); return !b || !b.isConnected || getComputedStyle(b).display === 'none'; }), 'old "☰ Course" toggle is not shown');

  // 2. Home: greeting, streak + motivation, one CTA from My Plan, 4-step checklist, Due today and readiness; nothing else.
  const home = await page.evaluate(() => ({
    h1: document.querySelector('h1').textContent, ctas: document.querySelectorAll('.sd-cta').length,
    cta: (a => a && { href: a.getAttribute('href'), text: a.textContent, bottom: a.getBoundingClientRect().bottom })(document.getElementById('sd-start-plan')),
    steps: [...document.querySelectorAll('#sd-start .sd-start-steps > li .sd-step-t')].map(e => e.textContent),
    streak: document.querySelectorAll('.sd-stat-streak').length, motivation: document.querySelector('.sd-motivation')?.textContent || '',
    due: document.getElementById('sd-home-due')?.textContent, ready: document.getElementById('sd-home-ready')?.textContent,
    stepsBottom: document.querySelector('#sd-start .sd-start-steps > li:last-child').getBoundingClientRect().bottom,
    legacy: ['.sd-eng-strip', '.sd-timeline', '.sd-continue', '.sd-tasks', '.sd-daycontrols'].filter(s => document.querySelector('#sd-main ' + s)),
    primaries: document.querySelectorAll('#sd-main .sd-btn-primary').length
  }));
  ok(/^Good (morning|afternoon|evening)/.test(home.h1), 'Home greets the learner', home.h1);
  ok(home.ctas === 1 && home.primaries === 0 && home.cta.href === '#plan' && /^Start Day 1: Self-introduction/.test(home.cta.text), 'one primary CTA: "Start Day 1: …" to My Plan', JSON.stringify(home.cta));
  ok(home.cta.bottom < 600, 'the CTA is in the first screen (above the fold)', String(home.cta.bottom));
  ok(JSON.stringify(home.steps.map(s => s.split(':')[0])) === '["Revise due","Learn","Code","Speak"]', '4-step checklist Revise due → Learn → Code → Speak', JSON.stringify(home.steps));
  ok(home.streak === 1 && home.motivation.length > 20, 'one streak card and one line of motivation');
  ok(/^1\s*Due today/.test(home.due) && /%\s*Interview readiness/.test(home.ready), 'small Due today (1) and readiness summaries', home.due + ' | ' + home.ready);
  ok(home.legacy.length === 0, 'no XP strip, session timeline, continue card or day controls on Home', home.legacy.join(','));
  await snap(page, 'nav-01-home');

  // 3. Practice badge counts what is due.
  const pr = await page.$eval('.sd-maintab[data-tab="practice"]', a => ({ label: a.getAttribute('aria-label'), badge: a.querySelector('.sd-maintab-badge')?.textContent }));
  ok(pr.label === 'Practice, 1 due today' && pr.badge === '1', 'Practice tab shows 1 due', JSON.stringify(pr));

  // 4. More menu: every secondary page, keyboard friendly.
  await page.click('#sd-morebtn');
  const more = await page.evaluate(() => ({ open: !document.getElementById('sd-more').hidden, exp: document.getElementById('sd-morebtn').getAttribute('aria-expanded'),
    links: [...document.querySelectorAll('#sd-more a')].map(a => a.getAttribute('href')), find: !!document.getElementById('sd-more-find'), focusIn: document.getElementById('sd-more').contains(document.activeElement) }));
  const want = ['#index', '#prompts', '#course', '#course-today', '#calendar', '#activity', '#settings', '#account'];
  ok(more.open && more.exp === 'true' && want.every(h => more.links.includes(h)) && more.find && more.focusIn, 'More opens with Index, AI Tutor Prompts, Course, Calendar, Activity, Reminders, Account and lesson search', JSON.stringify(more.links));
  await snap(page, 'nav-02-more-menu');
  await page.keyboard.press('Escape');
  ok(await page.evaluate(() => document.getElementById('sd-more').hidden && document.activeElement.id === 'sd-morebtn'), 'Escape closes More and returns focus to the button');
  await page.click('#sd-morebtn');
  await page.click('#sd-more a[href="#prompts"]');
  await page.waitForFunction(() => location.hash === '#prompts' && document.querySelector('h1').textContent === 'AI Tutor Prompts');
  ok(await page.evaluate(() => document.getElementById('sd-more').hidden) && await currentTab() === null, 'a More link opens its page and closes the menu');
  await page.click('#sd-morebtn');
  await page.click('#sd-more-find');
  await sleep(250);
  const drawer = await page.evaluate(() => ({ open: document.querySelector('.sd-root').classList.contains('sd-nav-open'), vis: getComputedStyle(document.getElementById('sd-sidebar')).visibility, focus: document.getElementById('sd-sidebar').contains(document.activeElement), search: !!document.getElementById('sd-search') }));
  ok(drawer.open && drawer.vis === 'visible' && drawer.focus && drawer.search, 'More → Find a lesson opens the course drawer with search', JSON.stringify(drawer));
  await page.keyboard.press('Escape');
  await sleep(250);
  ok(await page.evaluate(() => !document.querySelector('.sd-root').classList.contains('sd-nav-open') && document.activeElement.id === 'sd-morebtn'), 'Escape closes the drawer and focus returns to More');

  // 5. Every old deep link still resolves, and the right tab lights up.
  const routes = { '#topic/java-hashmap': '#library', '#plan': '#plan', '#mock': '#practice', '#revise': '#practice', '#practice': '#practice', '#prompts': null, '#index': '#library',
    '#course': null, '#calendar': null, '#activity': null, '#settings': null, '#account': null, '#course-today': null, '#day-1': null, '#day-1/learn': null, '#library': '#library', '#library/java': '#library', '#today': '#today' };
  for (const [hash, tab] of Object.entries(routes)) {
    await route(hash);
    const v = await page.evaluate(() => ({ view: document.getElementById('sd-main').dataset.view, h1: document.querySelector('#sd-main h1')?.textContent || '' }));
    ok(v.view !== 'not-found' && v.h1, hash + ' resolves (' + v.view + ')', JSON.stringify(v));
    ok(await currentTab() === tab, hash + ' marks tab ' + tab);
  }
  await route('#day-1/practice');
  ok(await page.evaluate(() => document.getElementById('sd-main').dataset.view === 'practice' && document.querySelector('#sd-main h1').textContent !== 'Due today' && !document.querySelector('.sd-subtabs')), '#day-1/practice is still the session practice page, not the Practice tab');
  await route('#activity');
  ok(await page.evaluate(() => /Activity/.test(document.querySelector('#sd-main h1').textContent) && !!document.querySelector('.sd-ledger, .sd-actlog, .sd-emptynote')), '#activity (More → Activity & XP) renders');
  await route('#course-today');
  ok(/Session 1 of 56/.test(await page.$eval('h1', e => e.textContent)), 'the older session-based Today is still reachable at #course-today');

  // 6. Library: subject cards, then a clean topic list.
  await go('#library');
  const cards = await page.$$eval('.sd-libcard', cs => cs.map(c => ({ id: c.dataset.subject, icon: c.querySelector('.sd-libicon')?.textContent, title: c.querySelector('.sd-libtitle')?.textContent,
    meta: c.querySelector('.sd-libmeta')?.textContent, meter: !!c.querySelector('.sd-meter'), cont: c.querySelector('.sd-libcont')?.getAttribute('href'), contText: c.querySelector('.sd-libcont')?.textContent })));
  ok(cards.length === topicIndexV2.subjects.length && cards.every(c => c.icon && c.title && /^\d+ pages · \d+ questions$/.test(c.meta) && c.meter), 'one card per subject with icon, name, pages, questions and progress', cards.length + ' cards');
  ok(cards.every(c => /^#topic\//.test(c.cont) && allIds.has(c.cont.slice(7)) && /^(Start|Continue)$/.test(c.contText)), 'every card has a Start/Continue button to a real topic page', JSON.stringify(cards.map(c => c.cont)));
  ok(cards.find(c => c.id === 'java').meta === '34 pages · 340 questions', 'Java + Spring Boot card: 34 pages · 340 questions');
  await snap(page, 'nav-03-library');
  await page.click('.sd-libcard[data-subject="java"] .sd-libcard-main');
  await page.waitForFunction(() => location.hash === '#library/java' && document.querySelector('.sd-toplist'));
  const list = await page.evaluate(() => ({ crumbs: [...document.querySelectorAll('.sd-crumbs li')].map(li => li.textContent.trim()), rows: [...document.querySelectorAll('.sd-toprow .sd-toprow-t')].map(a => a.getAttribute('href')), cont: document.getElementById('sd-subj-continue')?.getAttribute('href') }));
  ok(JSON.stringify(list.crumbs) === '["Library","Java + Spring Boot"]' && list.rows.length === 34 && list.rows.every(h => allIds.has(h.slice(7))) && list.cont, 'subject list: breadcrumb, 34 topic rows, Continue button', JSON.stringify(list.crumbs) + ' ' + list.rows.length);

  // 7. Topic page as a lesson.
  await go('#topic/java-hashmap');
  const lesson = await page.evaluate(() => ({
    crumbs: [...document.querySelectorAll('.sd-crumbs li')].map(li => li.textContent.trim()), crumbLinks: [...document.querySelectorAll('.sd-crumbs a')].map(a => a.getAttribute('href')),
    steps: [...document.querySelectorAll('.sd-steps > li')].map(li => li.dataset.step), prog: document.querySelector('.sd-lessonprog')?.textContent || '',
    prev: document.getElementById('sd-prev')?.getAttribute('href'), next: document.getElementById('sd-next')?.getAttribute('href'),
    mode: document.querySelector('.sd-mode button[aria-pressed="true"]')?.dataset.mode, qa: document.querySelectorAll('details.sd-qa').length, sticky: getComputedStyle(document.querySelector('.sd-steps')).position
  }));
  ok(lesson.crumbs[0] === 'Library' && lesson.crumbs[1] === 'Java + Spring Boot' && lesson.crumbs.at(-1) === 'HashMap' && lesson.crumbLinks.includes('#library/java'), 'breadcrumb Library › Java + Spring Boot › … › HashMap', JSON.stringify(lesson.crumbs));
  ok(JSON.stringify(lesson.steps) === '["read","recall","code","done"]' && lesson.sticky === 'sticky', 'sticky step bar Read → Recall → Code → Done');
  ok(/Page \d+ of 34 in Java \+ Spring Boot · 0\/10 questions graded/.test(lesson.prog), 'lesson progress line', lesson.prog);
  ok(allIds.has(lesson.prev?.slice(7)) && allIds.has(lesson.next?.slice(7)), 'Prev and Next topic buttons at the bottom', lesson.prev + ' ' + lesson.next);
  ok(lesson.mode === 'read' && lesson.qa === 10, 'Read mode by default with 10 questions');
  await snap(page, 'nav-04-topic-read');
  await page.click('.sd-steps li[data-step="recall"] a');
  await page.waitForSelector('.sd-recall');
  ok(await page.evaluate(() => document.querySelectorAll('.sd-recall').length === 10 && document.querySelector('.sd-mode button[aria-pressed="true"]').dataset.mode === 'recall' && document.querySelector('.sd-steps li[data-step="recall"]').classList.contains('is-now')), 'the Recall step switches the page to Recall mode');
  const pageId = await page.$eval('.sd-recall', el => el.dataset.qid.split(':')[0]);
  for (let i = 1; i <= 10; i++) {
    const qid = pageId + ':q' + i;
    await page.$eval('.sd-recall[data-qid="' + qid + '"] .sd-reveal-btn', el => el.click());
    await page.waitForSelector('.sd-recall[data-qid="' + qid + '"] button[data-grade="got"]');
    await page.$eval('.sd-recall[data-qid="' + qid + '"] button[data-grade="got"]', el => el.click());
    await page.waitForFunction((qid, k) => (JSON.parse(localStorage.getItem(k)).recall || {})[qid], { timeout: 5000 }, qid, KEY);
    if (i === 1) {
      await sleep(100);
      ok(/1\/10 questions graded/.test(await page.$eval('.sd-lessonprog', e => e.textContent)) && /1\/10/.test(await page.$eval('.sd-steps li[data-step="recall"]', e => e.textContent)), 'a grade updates lesson progress and the Recall step');
    }
  }
  await sleep(150);
  ok(await page.evaluate(() => document.querySelector('.sd-steps li[data-step="done"]').classList.contains('is-done') && /Lesson done/.test(document.getElementById('sd-lesson-end').textContent)), 'all 10 graded: Done step is ticked');
  const stored = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  ok(Object.keys(stored.recall).filter(k => k.startsWith(pageId + ':')).length === 10 && stored.personalNotes['1'] === 'Kept from before the simple UI' && stored.recall['java-gc:q1'], 'grades saved in ' + KEY + ', older progress kept');
  await page.click('#sd-next');
  await page.waitForFunction(h => location.hash === h, {}, lesson.next);
  ok(true, 'Next opens the next topic');
  await go('#library');
  ok(/1\/34 done/.test(await page.$eval('.sd-libcard[data-subject="java"] .sd-libprog', e => e.textContent)) && await page.$eval('.sd-libcard[data-subject="java"] .sd-libcont', e => e.textContent) === 'Continue', 'Library card shows 1/34 done and Continue');

  // 8. Light theme by default, even when the OS prefers dark; readable contrast.
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
  await go('#today');
  const contrast = await page.evaluate(() => {
    const rgb = s => s.match(/[\d.]+/g).slice(0, 3).map(Number);
    const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const ratio = (a, b) => { const x = lum(rgb(a)), y = lum(rgb(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const bgOf = el => { while (el) { const c = getComputedStyle(el).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; el = el.parentElement; } return 'rgb(255,255,255)'; };
    const pick = sel => { const el = document.querySelector(sel); return ratio(getComputedStyle(el).color, bgOf(el)); };
    return { paper: getComputedStyle(document.querySelector('.sd-root')).backgroundColor, cta: pick('.sd-cta-t'), tab: pick('.sd-maintab[aria-current="page"] .sd-maintab-t'), tabOff: pick('.sd-maintab:not([aria-current]) .sd-maintab-t'), muted: pick('.sd-step-body .sd-muted'), body: pick('.sd-motivation') };
  });
  ok(lumLight(contrast.paper), 'light theme even with prefers-color-scheme: dark', contrast.paper);
  ok(['cta', 'tab', 'tabOff', 'muted', 'body'].every(k => contrast[k] >= 4.5), 'text contrast ≥ 4.5:1 on CTA, tabs, muted and body text', JSON.stringify(contrast));
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);

  // 9. Phone 390 px: bottom tab bar, nothing wider than the screen.
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await go('#today');
  const bar = await page.evaluate(() => { const n = document.querySelector('.sd-maintabs'), r = n.getBoundingClientRect(); return { pos: getComputedStyle(n).position, bottom: Math.round(r.bottom), h: innerHeight, tabs: [...n.querySelectorAll('a')].map(a => Math.round(a.getBoundingClientRect().height)) }; });
  ok(bar.pos === 'fixed' && Math.abs(bar.bottom - bar.h) <= 1 && bar.tabs.length === 4 && bar.tabs.every(x => x >= 44), 'phone: fixed bottom bar with 4 tabs ≥ 44 px tall', JSON.stringify(bar));
  await snap(page, 'nav-05-phone-home');
  for (const hash of ['#today', '#plan', '#practice', '#mock', '#library', '#library/java', '#topic/java-hashmap', '#topic/dsa-sliding-window', '#index', '#prompts', '#course', '#course-today', '#day-1/learn', '#account']) {
    await go(hash);
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
    ok(fits, 'phone 390: ' + hash + ' has no horizontal overflow');
  }
  await go('#topic/java-hashmap');
  await page.click('.sd-steps li[data-step="recall"] a');
  await page.waitForSelector('.sd-recall');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'phone 390: topic in Recall mode fits');
  await page.click('#sd-morebtn');
  ok(await page.evaluate(() => { const r = document.getElementById('sd-more').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth + 1; }), 'phone 390: More menu fits the screen');
  await snap(page, 'nav-06-phone-more');
  ok(errors.length === 0, 'no page errors', errors.join(' | '));
  console.log(passed + ' ui-nav browser checks passed');
} finally {
  await browser?.close();
  server.close();
}
function lumLight(c) { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(Number); return r > 230 && g > 230 && b > 230; }
