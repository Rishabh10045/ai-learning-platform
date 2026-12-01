// Chromium: P1 topic pages (Java + Spring, Kafka, Redis, Resilience, Spring AI in the LLM rows, DSA) render with
// 10 questions, a renderer diagram, a Java 21 example, and for DSA the Practice problems card with LeetCode links.
// Also checks a phone-width layout. Screenshots go to STUDY_SCREENSHOTS or the first argument.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { mkdirSync } from 'node:fs';
import { createStudyServer } from '../backend/server.mjs';
import { openStudyDatabase } from '../backend/database.mjs';
import { dsaProblems } from '../topic-dsa-problems.js';

const puppeteer = createRequire(import.meta.url)('puppeteer-core');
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
const pages = ['java-transactional', 'kafka-outbox', 'redis-locks', 'res-circuit', 'llm-rag', 'llm-guardrails', 'dsa-sliding-window', 'dsa-graphs'];

let browser;
try {
  browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await (await browser.createBrowserContext()).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  for (const f of ['topic-pages-kafka.js', 'topic-pages-redis.js', 'topic-pages-resilience.js', 'topic-pages-sai.js', 'topic-pages-dsa.js', 'topic-dsa-problems.js', 'topic-mock.js', 'topic-plan.js'])
    ok((await fetch(base + f, { method: 'HEAD' })).status === 200, 'server allowlist serves ' + f);
  const go = async hash => { await page.goto('about:blank'); await page.goto(base + '?today=2026-12-01' + hash, { waitUntil: 'load' }); await page.waitForFunction(() => document.body.dataset.ready === 'true'); };
  for (const [w, hgt, tag] of [[1366, 900, 'desktop'], [390, 844, 'phone']]) {
    await page.setViewport({ width: w, height: hgt, isMobile: w < 500 });
    for (const id of pages) {
      await go('#topic/' + id);
      await page.waitForFunction(() => document.querySelector('main h1') && document.querySelectorAll('details.sd-qa').length > 0);
      const s = await page.$eval('main', main => ({
        h1: main.querySelector('h1').textContent, qa: main.querySelectorAll('details.sd-qa').length, diagram: !!main.querySelector('figure.sd-diagram'),
        java: [...main.querySelectorAll('pre.sd-code code')].some(c => /public (final )?class \w+|record \w+|static void main/.test(c.textContent)), mermaid: /mermaid/i.test(main.innerHTML),
        problems: [...main.querySelectorAll('.sd-problist a')].map(a => a.href), fits: document.documentElement.scrollWidth <= window.innerWidth + 1
      }));
      ok(s.qa === 10 && s.diagram && s.java && !s.mermaid, `${tag} ${id}: 10 questions, renderer diagram, Java example`, JSON.stringify({ h1: s.h1, qa: s.qa, diagram: s.diagram, java: s.java }));
      if (id.startsWith('dsa-')) {
        const want = dsaProblems[id].map(p => 'https://leetcode.com/problems/' + p.slug + '/');
        ok(JSON.stringify(s.problems) === JSON.stringify(want) && want.length >= 11, `${tag} ${id}: Practice problems card lists the verified LeetCode problems`, s.problems.length + ' links');
      } else ok(s.problems.length === 0, `${tag} ${id}: no Practice problems card outside DSA`);
      ok(s.fits, `${tag} ${id}: no horizontal scroll`);
      if (id === 'dsa-sliding-window' || id === 'llm-rag' || id === 'kafka-outbox') await snap(page, `p1-${tag}-${id}`);
      if (id === 'dsa-sliding-window') { await page.$eval('.sd-problems', el => el.scrollIntoView({ block: 'start' })); await snap(page, `p1-${tag}-${id}-problems`); }
    }
  }
  ok(errors.length === 0, 'no page errors', errors.join(' | '));
  console.log(passed + ' P1 browser checks passed');
} finally {
  await browser?.close();
  server.close();
}
