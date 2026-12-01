// Shared rules for topic pages added in Dec 2026 (same bar as the HLD and Con pages).
import assert from 'node:assert/strict';

export const levels = ['basic', 'basic', 'mid', 'mid', 'senior', 'senior', 'senior', 'scenario', 'scenario', 'scenario'];
const normalize = text => text.trim().replace(/\s+/g, ' ').toLowerCase();

export function assertPage(page, id) {
  assert.equal(page.id, id);
  assert.ok(page.why && page.visual && page.prompt, id);
  assert.ok(page.sections.length >= 3, id);
  assert.ok(page.sections.flatMap(s => s.paragraphs).join('\n').length >= 2400, id);
  for (const section of page.sections) {
    assert.ok(section.title && section.paragraphs.length >= 2, section.id);
    assert.ok(section.paragraphs.every(p => p.length > 40), section.id);
  }
  assert.equal(new Set(page.sections.map(s => s.id)).size, page.sections.length, id);
  assert.equal(page.diagram.kind, 'sequence', id);
  assert.ok(page.diagram.steps.length >= 3, id);
  assert.ok(!JSON.stringify(page).toLowerCase().includes('mermaid'), id + ' uses the renderer only');
  assert.ok(page.mistakes.length >= 3 && page.failures.length >= 2 && page.tradeoffs.length >= 3, id);
  assert.ok(page.tradeoffs.every(row => row.choice && row.use && row.avoid && row.alternative), id);
  assert.ok(page.revision.length >= 5 && page.revision.length <= 8, id);
  assert.ok(page.docs.length && page.docs.every(d => d.title && new URL(d.url).protocol === 'https:'), id);
  assert.ok(!Object.hasOwn(page, 'followupPairs'), id);
  assert.deepEqual(page.questions.map(q => q.level), levels, id);
  const top = new Set(page.questions.map(q => normalize(q.q)));
  assert.equal(top.size, 10, id);
  for (const question of page.questions) {
    const label = id + ' · ' + question.q;
    assert.ok(!Object.hasOwn(question, 'followupPairs'), label);
    const sentences = question.senior.match(/[.!?](?=\s|$)/g) || [];
    assert.ok(question.short && question.red && sentences.length >= 2 && sentences.length <= 4, label + ' (' + sentences.length + ' sentences)');
    assert.ok(!normalize(question.senior).startsWith(normalize(question.short)), label);
    assert.ok(question.followups.length >= 2, label);
    const followups = question.followups.map(row => normalize(row.q));
    assert.equal(new Set(followups).size, followups.length, label);
    assert.ok(followups.every(q => q && !top.has(q)), label);
    assert.ok(question.followups.every(row => row.a.trim().length > 10), label);
  }
}
