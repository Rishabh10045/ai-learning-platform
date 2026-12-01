// Shared page builder for the subjects added in Dec 2026 (Interview & Project Story, SQL & Databases).
// Same page contract as the HLD/Con pages: sections, visual, sequence diagram (renderer only), optional Java 21 code,
// mistakes, failures, trade-offs, 10 questions (2 basic, 2 mid, 3 senior, 3 scenario) with >= 2 authored follow-ups each.
const levels = ['basic', 'basic', 'mid', 'mid', 'senior', 'senior', 'senior', 'scenario', 'scenario', 'scenario'];

export const section = (id, title, ...paragraphs) => ({ id, title, paragraphs });
export const source = (title, url) => ({ title, url });

export function makePage(id, { title, kind, why, visual, sections, steps, questions, mistakes, failures, tradeoffs, revision, docs, code, problems, classDiagram, sqlLab }) {
  const prompt = kind === 'story'
    ? [
      'Coach me on "' + title + '" for a 5-year Java backend interview in India. Speak simple Hinglish, but write every model answer in clear spoken English.',
      'First interview me with one question at a time to collect real facts from my work. Never invent facts about my job.',
      'Then build my answer in this order: ' + steps.join(' → ') + '.',
      'Then act as the interviewer: ask the follow-ups a hiring manager would ask, one at a time, and score clarity, ownership and impact out of 10.'
    ].join('\n')
    : [
      'Teach me ' + title + ' for a senior Java backend interview. Start with the production problem, then the internals.',
      'Use this sequence as the backbone: ' + steps.join(' → ') + '.',
      'Ask me one question at a time and let me answer before giving feedback. Show one small Java 21 or SQL example and ask me to predict the result.',
      'Finish with three trade-offs, two production failures and a 6-line revision summary.'
    ].join('\n');
  return {
    id, why, sections, visual,
    // classDiagram (LLD/HLD pages added Dec 2026): the renderer's class boxes become the main diagram and the steps the request sequence.
    ...(classDiagram ? { diagram: { kind: 'class', ...classDiagram }, sequence: { kind: 'sequence', title, steps } } : { diagram: { kind: 'sequence', title, steps } }),
    ...(code && { code }),
    ...(sqlLab && { sqlLab }),
    ...(problems && { problems }),
    mistakes, failures,
    tradeoffs: tradeoffs.map(([choice, use, avoid, alternative]) => ({ choice, use, avoid, alternative })),
    questions: questions.map(([q, short, senior, red, ...followups], i) => ({
      level: levels[i], q, short, senior, red,
      followups: followups.map(([fq, a]) => ({ q: fq, a }))
    })),
    revision, docs, prompt
  };
}
