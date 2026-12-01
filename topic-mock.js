// Timed mock interview: picks questions from the topic pages, then each self-grade goes through the normal recall
// grade (same spaced revision queue and readiness). Finished sessions are kept as short summaries in the existing
// progress object (storage key ai-learning-platform.study-desk.v1) under `mocks`, newest last, at most MOCK_KEEP.
// mocks[i] = { at, subjects, level, count, seconds, got, partly, missed, weak }
//   at: IST date, subjects: subject ids, level: 'all' | 'basic' | 'mid' | 'senior' | 'scenario',
//   count: questions asked, seconds: timer per question, got/partly/missed: grade counts, weak: topic ids to revise.
// Progress saved before mock mode existed has no `mocks` and loads as [].

export const MOCK_LEVELS = ['all', 'basic', 'mid', 'senior', 'scenario'];
export const MOCK_LEVEL_LABELS = { all: 'All levels', basic: 'Basic', mid: 'Mid', senior: 'Senior', scenario: 'Scenario' };
export const MOCK_COUNTS = [5, 8, 10, 15];
export const MOCK_SECONDS = [60, 120, 180, 300];
export const MOCK_KEEP = 30;
const GRADES = ['got', 'partly', 'missed'];
const subjectPattern = /^[a-z][a-z0-9-]*$/;
const topicPattern = /^[a-z0-9][a-z0-9-]*$/;
const isDate = value => typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) &&
  new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value;

// Small deterministic generator, so a seed (for example the date plus a counter) always gives the same set.
function rng(seed) {
  let s = (Number(seed) >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// Picks `count` questions from catalog items (topic-recall.js questionCatalog) for the chosen subjects and level.
// Questions you missed or graded Partly come first, then ones never graded, then the rest, each group shuffled,
// and no more than two questions from the same topic page, so one session covers several topics.
export function pickMockQuestions(catalog, { subjects = [], level = 'all', count = 10 } = {}, recall = {}, seed = 1) {
  if (!MOCK_LEVELS.includes(level)) throw new Error('Choose a level.');
  const wanted = new Set(subjects);
  const pool = catalog.filter(item => (!wanted.size || wanted.has(item.subject)) && (level === 'all' || item.question.level === level));
  const next = rng(seed);
  const shuffle = list => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rank = item => { const r = recall[item.id]; return !r ? 1 : r.grade === 'got' ? 2 : 0; };
  const ordered = [0, 1, 2].flatMap(g => shuffle(pool.filter(item => rank(item) === g)));
  const out = [], perTopic = new Map();
  for (const item of ordered) {
    if (out.length >= count) break;
    const n = perTopic.get(item.topicId) || 0;
    if (n >= 2) continue;
    perTopic.set(item.topicId, n + 1);
    out.push(item);
  }
  for (const item of ordered) { if (out.length >= count) break; if (!out.includes(item)) out.push(item); }
  return out;
}

// Summary of a finished (or stopped) session. grades[questionId] = 'got' | 'partly' | 'missed'; ungraded = skipped.
// Weak topics are pages with a Missed or Partly answer, worst first (Missed counts 2, Partly 1).
export function mockSummary(items, grades) {
  const counts = { got: 0, partly: 0, missed: 0, skipped: 0 }, weight = new Map(), titles = new Map();
  for (const item of items) {
    const g = grades[item.id];
    if (!GRADES.includes(g)) { counts.skipped++; continue; }
    counts[g]++;
    if (g !== 'got') {
      weight.set(item.topicId, (weight.get(item.topicId) || 0) + (g === 'missed' ? 2 : 1));
      titles.set(item.topicId, { topicId: item.topicId, topicTitle: item.topicTitle, subjectTitle: item.subjectTitle });
    }
  }
  const graded = counts.got + counts.partly + counts.missed;
  const weak = [...weight.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([id, w]) => ({ ...titles.get(id), weight: w }));
  return { ...counts, total: items.length, graded, score: graded ? Math.round((counts.got + counts.partly / 2) * 1000 / graded) / 10 : 0, weak };
}

// Keeps only well-formed session summaries, newest last.
export function cleanMocks(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const m of raw) {
    if (!m || typeof m !== 'object' || !isDate(m.at) || !MOCK_LEVELS.includes(m.level)) continue;
    if (!Array.isArray(m.subjects) || !m.subjects.every(s => typeof s === 'string' && subjectPattern.test(s))) continue;
    if (!Array.isArray(m.weak) || !m.weak.every(t => typeof t === 'string' && topicPattern.test(t))) continue;
    const nums = ['count', 'seconds', 'got', 'partly', 'missed'];
    if (!nums.every(k => Number.isInteger(m[k]) && m[k] >= 0 && m[k] <= 3600)) continue;
    if (m.got + m.partly + m.missed > m.count || m.count < 1) continue;
    out.push({ at: m.at, subjects: [...new Set(m.subjects)].slice(0, 20), level: m.level, count: m.count, seconds: m.seconds,
      got: m.got, partly: m.partly, missed: m.missed, weak: [...new Set(m.weak)].slice(0, 20) });
  }
  return out.slice(-MOCK_KEEP);
}

// Saves one finished session on `today` (IST date). The individual grades were already saved as recall grades.
export function saveMock(state, session, today) {
  if (!isDate(today)) throw new Error('Choose a valid date.');
  const [clean] = cleanMocks([{ ...session, at: today }]);
  if (!clean) throw new Error('This mock interview summary is not valid.');
  state.mocks = cleanMocks([...(Array.isArray(state.mocks) ? state.mocks : []), clean]);
  return clean;
}
