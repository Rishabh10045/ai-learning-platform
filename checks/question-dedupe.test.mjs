// Gaps audit (Dec 2026): the same interview question title must not appear on two pages. The seven groups found by
// the topic audit were reworded to the page's own angle; this check keeps new pages from reintroducing duplicates.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

test('no interview question title repeats across topic pages', async () => {
  const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const imports = [...src.matchAll(/import \{ (topicPages\w+) \} from '\.\/(topic-pages-[\w-]+\.js)'/gu)];
  assert.ok(imports.length >= 17, 'app.js topic page imports found');
  const pages = {};
  for (const [, name, file] of imports) Object.assign(pages, (await import(new URL('../' + file, import.meta.url)))[name]);
  const norm = t => t.trim().replace(/\s+/gu, ' ').toLowerCase();
  const seen = new Map();
  for (const [id, page] of Object.entries(pages)) (page.questions || []).forEach((q, i) => {
    const key = norm(q.q);
    assert.ok(!seen.has(key), '"' + q.q + '" is on ' + seen.get(key) + ' and ' + id + ' Q' + (i + 1));
    seen.set(key, id + ' Q' + (i + 1));
  });
  assert.ok(seen.size >= 1900, 'about 196 pages of 10 questions, got ' + seen.size);
});
