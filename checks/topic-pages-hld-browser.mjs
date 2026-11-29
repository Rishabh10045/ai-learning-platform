// Chromium checks through the account server, including its public module allowlist.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { request } from 'node:http';
import { createStudyServer } from '../backend/server.mjs';
import { openStudyDatabase } from '../backend/database.mjs';
import { topicIndexV2 } from '../topic-index-v2.js';

const puppeteer = createRequire(import.meta.url)('puppeteer-core');
const parents = topicIndexV2.subjects.find(subject => subject.id === 'hld').topics;
const entries = parents.flatMap(parent => [parent, ...(parent.subtopics || [])]);
const db = openStudyDatabase(':memory:');
const { server } = createStudyServer({ db, sendReminder: null });
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const { port } = server.address();
const base = 'http://127.0.0.1:' + port + '/';

const navigate = async (page, hash, heading) => {
  await page.evaluate(hash => { location.hash = hash; }, hash);
  await page.waitForFunction(heading => document.querySelector('main h1')?.textContent === heading, { timeout: 10000 }, heading);
};
const checkWidth = async (page, width, route) => assert.ok(await page.evaluate(
  width => innerWidth === width && document.documentElement.scrollWidth <= width + 1, width
), width + 'px ' + route);

let browser;
try {
  for (const name of ['topic-pages-hld', 'topic-pages-hld-cases', 'topic-pages-hld-format', 'topic-pages-hld-media', 'topic-pages-hld-code']) {
    assert.equal((await fetch(base + name + '.js', { method: 'HEAD' })).status, 200, name);
  }
  const traversal = await new Promise((resolve, reject) => {
    request({ host: '127.0.0.1', port, path: '/../package.json' }, res => {
      res.resume();
      resolve(res.statusCode);
    }).on('error', reject).end();
  });
  assert.equal(traversal, 404);
  browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  for (const width of [1366, 390, 320]) {
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    try {
      await page.setViewport({ width, height: 900, isMobile: width < 500, hasTouch: width < 500 });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
      page.on('requestfailed', r => errors.push(r.url() + ' ' + r.failure()?.errorText));
      await page.goto(base + '#index', { waitUntil: 'load' });
      await page.waitForFunction(() => document.body.dataset.ready === 'true', { timeout: 10000 });
      await page.$eval('.sd-filters', e => [...e.querySelectorAll('button')].find(b => b.textContent === 'HLD (System Design)').click());
      assert.match(await page.$eval('#sd-index-count', e => e.textContent), /^51 rows match\. 0 still coming\./);
      const cutoff = await page.$eval('a[href="#topic/hld-url-shortener"]', a => a.closest('.sd-topic').textContent);
      assert.match(cutoff, /Not studied/);
      assert.match(cutoff, /Not in the 56-day plan/);
      await page.type('#sd-index-search', 'url shortener');
      assert.match(await page.$eval('#sd-index-count', e => e.textContent), /^1 row matches|^1 row match\./);
      await checkWidth(page, width, 'Index');
      for (const entry of entries) {
        await navigate(page, 'topic/' + entry.id, entry.title);
        assert.equal(await page.$$eval('main .sd-qa', nodes => nodes.length), 10, entry.id);
        assert.ok(await page.$eval('main figure.sd-diagram', node => node.getBoundingClientRect().height > 0), entry.id);
        const content = await page.$eval('main', main => main.textContent);
        assert.doesNotMatch(content, /full page.*not written yet|next pull request/, entry.id);
        assert.match(content, /Why interviewers ask/, entry.id);
        const meta = await page.$eval('main header .sd-meta', el => el.textContent);
        assert.match(meta, /Not studied/, entry.id);
        assert.match(meta, entry.days.length ? new RegExp('Day ' + entry.days[0]) : /Not in the 56-day plan/, entry.id);
        const headings = await page.$$eval('main h2', nodes => nodes.map(n => n.textContent));
        assert.ok(headings.indexOf('Videos') >= 0 && headings.indexOf('Videos') < headings.indexOf('Sources'), entry.id);
        if (!parents.includes(entry)) {
          assert.ok(await page.$eval('[id="' + entry.id + '"]', node => {
            const box = node.getBoundingClientRect();
            return box.height > 0 && box.bottom > 0 && box.top < innerHeight;
          }), entry.id + ' is scrolled into view');
        }
        await checkWidth(page, width, entry.id);
      }
      await navigate(page, 'topic/hld-caching', 'Caching');
      assert.ok(await page.$('main header a[href="#day-22"]'));
      await navigate(page, 'topic/hld-rate-limiting', 'Rate limiting');
      assert.ok(await page.$('main a[href="#topic/hld-rate-limiter-case"]'));
      for (const id of ['lld-oop', 'lld-solid', 'lld-uml']) {
        const topic = topicIndexV2.subjects.find(s => s.id === 'lld').topics.find(t => t.id === id);
        await navigate(page, 'topic/' + id, topic.title);
        assert.ok(await page.$('main figure.sd-diagram'), id);
        await checkWidth(page, width, id);
      }
      assert.deepEqual(errors, [], width + 'px browser errors');
      console.log(width + 'px: 51 HLD routes, Index and search, and 3 LLD routes passed');
    } finally {
      await context.close();
    }
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
  db.close();
}
