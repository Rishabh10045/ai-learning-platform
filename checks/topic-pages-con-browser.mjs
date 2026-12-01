import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { readdirSync } from 'node:fs';
import { createStudyServer } from '../backend/server.mjs';
import { openStudyDatabase } from '../backend/database.mjs';
import { topicIndexV2 } from '../topic-index-v2.js';
import { topicPagesCon } from '../topic-pages-con.js';

const puppeteer = createRequire(import.meta.url)('puppeteer-core');
const subject = topicIndexV2.subjects.find(s => s.id === 'concurrency');
const routes = subject.topics.flatMap(parent => [parent, ...parent.subtopics].map(entry => ({ parent, entry })));
const db = openStudyDatabase(':memory:');
const { server } = createStudyServer({ db, sendReminder: null });
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port + '/';

async function navigate(page, id, title) {
  await page.evaluate(id => { location.hash = '#topic/' + id; }, id);
  await page.waitForFunction(title => document.querySelector('main h1')?.textContent === title, { timeout: 10000 }, title);
}

let browser;
try {
  const modules = readdirSync(new URL('../', import.meta.url)).filter(name => /^topic-pages-con(?:-[a-z]+)?\.js$/u.test(name));
  assert.equal(modules.length, 10); // + topic-pages-con-forkjoin.js and topic-pages-con-depth.js (Dec 2026)
  for (const name of modules) {
    assert.equal((await fetch(base + name, { method: 'HEAD' })).status, 200, name);
  }

  browser = await puppeteer.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });
  for (const width of [1366, 390, 320]) {
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    try {
      await page.setViewport({ width, height: 900, isMobile: width < 500, hasTouch: width < 500 });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
      page.on('response', res => { if (res.status() >= 400) errors.push(res.status() + ' ' + res.url()); });
      page.on('requestfailed', req => errors.push(req.url() + ' ' + req.failure()?.errorText));
      await page.goto(base + '#index', { waitUntil: 'load' });
      await page.waitForFunction(() => document.body.dataset.ready === 'true');
      await page.$eval('.sd-filters', (el, name) => [...el.querySelectorAll('button')].find(b => b.textContent === name).click(), subject.title);
      assert.equal(await page.$eval('#sd-index-count', el => el.textContent), '27 rows match. 0 still coming.');
      for (const { entry, parent } of routes) {
        const { id, title } = entry;
        const indexText = await page.$eval('a[href="#topic/' + id + '"]', el => el.closest('li, article').querySelector('.sd-meta').textContent);
        if (!entry.days.length) {
          assert.match(indexText, /Not studied/);
          assert.match(indexText, /Not in the 56-day plan/);
        }
      }

      let count = 0;
      for (const { entry, parent } of routes) {
        const { id, title } = entry;
        await navigate(page, id, title);
        const expected = topicPagesCon[parent.id];
        const pageState = await page.$eval('main', (main, id) => {
          const sourceTitle = [...main.querySelectorAll('h2')].map(h => h.textContent);
          const focus = document.getElementById(id)?.getBoundingClientRect();
          return {
            text: main.textContent,
            status: main.querySelector('header .sd-meta').textContent,
            days: [...main.querySelectorAll('header .sd-days a')].map(link => link.hash),
            note: main.querySelector('textarea#sd-notes-ta:enabled') !== null,
            notesLink: main.querySelector('.sd-mynotes-card a')?.hash,
            questions: main.querySelectorAll('details.sd-qa').length,
            steps: [...main.querySelectorAll('.sd-diagram-sequence li')].map(li => li.textContent),
            videoLinks: [...main.querySelectorAll('.sd-video a')].map(link => ({
              url: link.href, title: link.textContent,
              channel: link.closest('.sd-video').querySelector('.sd-source').textContent,
              external: link.target === '_blank' && link.relList.contains('noopener')
            })),
            headings: sourceTitle,
            iframe: main.querySelector('iframe') !== null,
            focusedSectionVisible: Boolean(focus && focus.top < innerHeight && focus.bottom > 0),
            overflow: document.documentElement.scrollWidth - innerWidth,
            width: innerWidth
          };
        }, id);
        assert.doesNotMatch(pageState.text, /full page.*not written yet|A full topic page is coming/u, id);
        assert.match(pageState.status, /Not studied/u, id);
        const days = entry.days.length ? entry.days : parent.days;
        assert.deepEqual(pageState.days, days.map(n => '#day-' + n), id);
        assert.equal(pageState.note, Boolean(days.length), id);
        assert.equal(pageState.notesLink, days.length ? '#day-' + days[0] + '/my-notes' : undefined, id);
        if (!entry.days.length) assert.match(id === parent.id ? pageState.status : pageState.text, /Not in the 56-day plan/u, id);
        if (id !== parent.id) assert.ok(pageState.focusedSectionVisible, id);
        if (id === 'con-barrier') assert.match(pageState.text, /do not make Day 17 a CyclicBarrier lesson/u);
        assert.equal(pageState.questions, 10, id);
        assert.deepEqual(pageState.steps, expected.diagram.steps, id);
        assert.equal(pageState.iframe, false, id);
        assert.deepEqual(pageState.videoLinks, expected.videos.map(card => ({
          url: card.url, title: card.title + ' ↗', channel: 'YouTube · ' + card.channel, external: true
        })), id);
        if (expected.videos.length) {
          assert.ok(pageState.headings.indexOf('Videos') >= 0 &&
            pageState.headings.indexOf('Videos') < pageState.headings.indexOf('Sources'), id);
        }
        assert.equal(pageState.width, width, id);
        assert.ok(pageState.overflow <= 1, id + ' at ' + width);
        count++;
      }
      assert.equal(count, 27);
      for (const [id, title] of [['lld-oop', 'OOP'], ['hld-load-balancing', 'Load balancing']]) {
        await navigate(page, id, title);
        assert.ok(await page.$('main figure.sd-diagram'), id);
      }
      assert.deepEqual(errors, [], width + 'px browser errors');
      console.log(width + 'px: 27 concurrency routes, Index, day links, notes, media and HLD/LLD spot checks passed');
    } finally {
      await context.close();
    }
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
  db.close();
}
