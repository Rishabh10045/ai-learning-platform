// Gaps audit (Dec 2026): the three legacy 56-day course YouTube ids had no oEmbed fixture. The records below were
// fetched from https://www.youtube.com/oembed on 1 Dec 2026 (IST). The course shows its own short titles, so the check
// pins the id, the channel (teacher) and that the lesson cites the right lecture; it does not change the course text.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { videosForDay } from '../lesson-videos.js';

const fixture = JSON.parse(readFileSync(new URL('./lesson-video-oembed.json', import.meta.url), 'utf8'));
const byId = new Map(fixture.map(r => [r.id, r]));

test('legacy course YouTube ids are backed by saved oEmbed records', () => {
  assert.deepEqual([...byId.keys()].sort(), ['NuY7szYSXSw', 'UgX5lgv4uVM', 'tKwnms5iRBU'].sort());
  const cards = Array.from({ length: 56 }, (_, i) => videosForDay(i + 1)).flat().filter(v => byId.has(v.id));
  assert.deepEqual([...new Set(cards.map(v => v.id))].sort(), [...byId.keys()].sort());
  for (const card of cards) {
    const record = byId.get(card.id);
    assert.equal(card.teacher, record.author_name, card.id);
    assert.ok(card.url.startsWith('https://www.youtube.com/watch?v=' + card.id), card.id);
  }
  assert.match(byId.get('tKwnms5iRBU').title, /Minimum Spanning Tree/u);
  assert.match(byId.get('NuY7szYSXSw').title, /6\.042J/u);
  assert.match(byId.get('UgX5lgv4uVM').title, /Spring Boot 3/u);
  const late = readFileSync(new URL('../late-depth.js', import.meta.url), 'utf8');
  for (const id of ['NuY7szYSXSw', 'tKwnms5iRBU']) assert.ok(late.includes('watch?v=' + id), id + ' reference in late-depth.js');
});
