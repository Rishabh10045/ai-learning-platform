// Shared formatting for the authored HLD packets. Follow-ups point to other
// questions in the same page so their answers cover the same design.
const levels = ['basic', 'basic', 'mid', 'mid', 'senior', 'senior', 'senior', 'scenario', 'scenario', 'scenario'];
const followupPairs = [[2, 7], [3, 8], [4, 7], [5, 8], [1, 9], [3, 9], [0, 8], [4, 6], [2, 5], [1, 6]];

export const section = (id, title, ...paragraphs) => ({ id, title, paragraphs });
export const source = (title, url) => ({ title, url });

export function hldPage(id, { title, why, sections, steps, questions, mistakes, failures, tradeoffs, revision, docs, code, videos }) {
  return {
    id, why, sections,
    visual: steps.slice(0, 3).join(' → ') + '. Follow the last steps to see the outcome during the failure.',
    diagram: { kind: 'sequence', title, steps },
    ...(code && { code }),
    mistakes, failures,
    tradeoffs: tradeoffs.map(([choice, use, avoid, alternative]) => ({ choice, use, avoid, alternative })),
    questions: questions.map(([q, short, detail, red], i) => ({
      level: levels[i], q, short, senior: short + ' ' + detail, red,
      followups: followupPairs[i].map(n => ({ q: questions[n][0], a: questions[n][1] }))
    })),
    revision, docs,
    prompt: [
      'Teach me ' + title + ' for a senior Java backend interview. Start with the requirement and walk through the request and data path.',
      'Use the following example and diagram steps to lead a 45-minute interview or a guided concept exercise: ' + steps.join(' → ') + '.',
      'Ask me to state assumptions, name the authoritative state and trace one failure. Let me answer before giving feedback.',
      'Explain a viable alternative and the signal that would make us change designs. Use Java 21 for any small runnable model.'
    ].join('\n'),
    ...(videos?.length && { videos })
  };
}
