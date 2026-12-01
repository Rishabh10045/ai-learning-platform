// Chromium checks through the account server, including its public module allowlist.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { request } from 'node:http';
import { createStudyServer } from '../backend/server.mjs';
import { openStudyDatabase } from '../backend/database.mjs';
import { topicIndexV2 } from '../topic-index-v2.js';
import { topicPagesHld } from '../topic-pages-hld.js';
import { topicPagesHldCases } from '../topic-pages-hld-cases.js';

const puppeteer = createRequire(import.meta.url)('puppeteer-core');
const parents = topicIndexV2.subjects.find(subject => subject.id === 'hld').topics;
const entries = parents.flatMap(parent => [parent, ...(parent.subtopics || [])].map(entry => ({ parent, entry })));
const videoFixture = JSON.parse(readFileSync(new URL('./hld-video-oembed.json', import.meta.url), 'utf8'));
const youtubeByPage = {
  'hld-requirements': ['CtmBGH8MkX4'],
  'hld-caching': ['U3RkDLtS7uY'],
  'hld-databases': ['zaRkONvyGr8', 'b53huOGcsZ8'],
  'hld-rate-limiting': ['YXkOdWBwqaA'],
  'hld-distributed-cache': ['U3RkDLtS7uY'],
  'hld-rate-limiter-case': ['YXkOdWBwqaA']
};
const inheritedNotes = {
  'hld-cdn': 22,
  'hld-http-cache': 22,
  'hld-stampede': 22,
  'hld-vertical': 17,
  'hld-l4-l7': 24,
  'hld-sql-nosql': 12,
  'hld-dlq': 23,
  'hld-2pc': 17
};
// Synthetic fixture for the "Coming" pill: every real topic now has a page, so the browser check injects one fake
// scheduled row (Day 35, no page) into the served Index module instead of keeping a real topic unwritten. The row keeps
// the Index rule coming === (days.length === 0), and it exists only in this browser session, never in topic-index-v2.js.
const comingFixture = { id: 'fixture-coming', title: 'Fixture: scheduled topic without a page', depth: 'Senior', days: [35], coming: false, summary: 'Synthetic row injected by checks/topic-pages-hld-browser.mjs.', subtopics: [] };
assert.equal(comingFixture.coming, comingFixture.days.length === 0);
assert.ok(!topicIndexV2.subjects.some(s => s.topics.some(t => t.id === comingFixture.id)), 'the fixture id is not a real Index row');
const indexSource = readFileSync(new URL('../topic-index-v2.js', import.meta.url), 'utf8');
assert.match(indexSource, /export const topicIndexV2 =/);
const indexWithFixture = indexSource + '\n;topicIndexV2.subjects.find(s => s.id === "llm").topics.push(' + JSON.stringify(comingFixture) + ');\n';
const injectComingFixture = async page => {
  await page.setRequestInterception(true);
  page.on('request', req => {
    if (new URL(req.url()).pathname === '/topic-index-v2.js') req.respond({ status: 200, contentType: 'text/javascript; charset=utf-8', body: indexWithFixture });
    else req.continue();
  });
};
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
  for (const name of ['topic-pages-hld', 'topic-pages-hld-cases', 'topic-pages-hld-format', 'topic-pages-hld-media', 'topic-pages-hld-code', 'topic-pages-hld-cases-code']) {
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
      await injectComingFixture(page);
      await page.goto(base + '#index', { waitUntil: 'load' });
      await page.waitForFunction(() => document.body.dataset.ready === 'true', { timeout: 10000 });
      await page.$eval('.sd-filters', e => [...e.querySelectorAll('button')].find(b => b.textContent === 'HLD (System Design)').click());
      assert.match(await page.$eval('#sd-index-count', e => e.textContent), /^56 rows match\. 0 still coming\./);
      const cutoff = await page.$eval('a[href="#topic/hld-url-shortener"]', a => a.closest('.sd-topic').textContent);
      assert.match(cutoff, /Not studied/);
      assert.match(cutoff, /Not in the 56-day plan/);
      await page.type('#sd-index-search', 'url shortener');
      assert.match(await page.$eval('#sd-index-count', e => e.textContent), /^1 row matches|^1 row match\./);
      await checkWidth(page, width, 'Index');
      let youtubeCount = 0;
      let inheritedNotesCount = 0;
      let caseDiagramCount = 0;
      for (const { parent, entry } of entries) {
        await navigate(page, 'topic/' + entry.id, entry.title);
        assert.equal(await page.$$eval('main .sd-qa', nodes => nodes.length), 10, entry.id);
        assert.ok(await page.$eval('main figure.sd-diagram', node => node.getBoundingClientRect().height > 0), entry.id);
        const content = await page.$eval('main', main => main.textContent);
        assert.doesNotMatch(content, /full page.*not written yet|next pull request/, entry.id);
        assert.match(content, /Why interviewers ask/, entry.id);
        const meta = await page.$eval('main header .sd-meta', el => el.textContent);
        assert.match(meta, /Not studied/, entry.id);
        const expectedDays = entry.days.length ? entry.days : parent.days;
        const linkedDays = await page.$$eval('main header .sd-days a', links => links.map(link => link.hash));
        assert.deepEqual(linkedDays, expectedDays.map(day => '#day-' + day), entry.id);
        if (!expectedDays.length) assert.match(meta, /Not in the 56-day plan/, entry.id);
        if (Object.hasOwn(inheritedNotes, entry.id)) {
          const day = inheritedNotes[entry.id];
          assert.equal(entry.days.length, 0, entry.id);
          assert.equal(expectedDays[0], day, entry.id);
          assert.ok(await page.$('main label[for="sd-notes-ta"]'), entry.id + ' notes label');
          assert.ok(await page.$('main textarea#sd-notes-ta:enabled'), entry.id + ' notes input');
          assert.ok(await page.$('main .sd-mynotes-card a[href="#day-' + day + '/my-notes"]'), entry.id + ' notes use inherited day');
          inheritedNotesCount++;
        }
        const casePage = topicPagesHldCases[entry.id];
        if (casePage) {
          const boxes = await page.$$eval('main .sd-diagram-class .sd-classbox strong', nodes => nodes.map(n => n.textContent));
          const relations = await page.$$eval('main .sd-diagram-class .sd-rel', nodes => nodes.map(n => n.textContent));
          const steps = await page.$$eval('main .sd-diagram-sequence .sd-seq li', nodes => nodes.map(n => n.textContent));
          assert.deepEqual(boxes, casePage.diagram.boxes.map(box => box.name), entry.id);
          assert.deepEqual(relations, casePage.diagram.relations, entry.id);
          assert.deepEqual(steps, casePage.sequence.steps, entry.id);
          caseDiagramCount++;
        }
        const headings = await page.$$eval('main h2', nodes => nodes.map(n => n.textContent));
        // Dec 2026 cases carry no video until one is verified, so the Videos heading is required only when the page has videos.
        const pageVideos = (topicPagesHld[parent.id] || topicPagesHldCases[parent.id] || {}).videos || [];
        if (pageVideos.length) assert.ok(headings.indexOf('Videos') >= 0 && headings.indexOf('Videos') < headings.indexOf('Sources'), entry.id);
        else assert.equal(headings.indexOf('Videos'), -1, entry.id);
        assert.equal(await page.$('main iframe'), null, entry.id);
        if (entry === parent) {
          const youtube = await page.$$eval('main .sd-video a[href^="https://www.youtube.com/watch?v="]', links => links.map(link => ({
            id: new URL(link.href).searchParams.get('v'),
            title: link.textContent,
            source: link.closest('.sd-video').querySelector('.sd-source').textContent,
            external: link.target === '_blank' && link.relList.contains('noopener'),
            beforeSources: link.closest('section')?.querySelector('h2')?.textContent === 'Videos'
          })));
          assert.deepEqual(youtube.map(card => card.id), youtubeByPage[entry.id] || [], entry.id);
          assert.ok(youtube.every(card => card.external && card.beforeSources), entry.id);
          for (const card of youtube) {
            const record = videoFixture.find(row => row.id === card.id);
            assert.equal(card.title, record.title + ' ↗', entry.id);
            assert.equal(card.source, 'YouTube · ' + record.author_name, entry.id);
          }
          youtubeCount += youtube.length;
        }
        if (entry !== parent) {
          assert.ok(await page.$eval('[id="' + entry.id + '"]', node => {
            const box = node.getBoundingClientRect();
            return box.height > 0 && box.bottom > 0 && box.top < innerHeight;
          }), entry.id + ' is scrolled into view');
        }
        await checkWidth(page, width, entry.id);
      }
      assert.equal(youtubeCount, 7);
      assert.equal(inheritedNotesCount, 8);
      assert.equal(caseDiagramCount, 16);
      await navigate(page, 'topic/' + comingFixture.id, comingFixture.title);
      assert.match(await page.$eval('main .sd-meta', el => el.textContent), /Coming/);
      const dayLinks = await page.$$eval('main a[href="#day-35"]', links => links.map(link => link.textContent));
      assert.ok(dayLinks.includes('Day 35') && dayLinks.includes('open the Day 35 session'));
      await checkWidth(page, width, 'scheduled topic without a full page (synthetic fixture)');
      await navigate(page, 'topic/llm-basics', 'LLM basics');
      assert.equal(await page.$$eval('main .sd-qa', nodes => nodes.length), 10, 'llm-basics now has a full page');
      assert.doesNotMatch(await page.$eval('main header .sd-meta', el => el.textContent), /Coming/);
      await navigate(page, 'topic/hld-caching', 'Caching');
      assert.ok(await page.$('main header a[href="#day-22"]'));
      await navigate(page, 'topic/hld-redis', 'Redis');
      assert.ok(await page.$('main header a[href="#day-22"]'));
      assert.match(await page.$eval('#hld-redis', section => section.textContent), /expired_keys and evicted_keys/);
      await navigate(page, 'topic/hld-load-balancing', 'Load balancing');
      assert.ok(await page.$('main header a[href="#day-24"]'));
      await navigate(page, 'topic/hld-rate-limiting', 'Rate limiting');
      assert.ok(await page.$('main a[href="#topic/hld-rate-limiter-case"]'));
      for (const id of ['lld-oop', 'lld-solid', 'lld-uml']) {
        const topic = topicIndexV2.subjects.find(s => s.id === 'lld').topics.find(t => t.id === id);
        await navigate(page, 'topic/' + id, topic.title);
        assert.ok(await page.$('main figure.sd-diagram'), id);
        await checkWidth(page, width, id);
      }
      assert.deepEqual(errors, [], width + 'px browser errors');
      console.log(width + 'px: ' + entries.length + ' HLD routes, 8 inherited day and notes checks, 16 component diagrams and sequences, 7 YouTube cards, Index search and 3 LLD routes passed');
    } finally {
      await context.close();
    }
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
  db.close();
}
