// Recall mode for topic-page interview questions: grades and a per-question spaced revision queue.
// Records live inside the existing progress object (storage key ai-learning-platform.study-desk.v1) under `recall`.
// recall[questionId] = { grade, step, at, due, n } where questionId is "<page id>:q<1-10>".
//   grade: 'got' | 'partly' | 'missed' (the latest self-grade)
//   step:  index into RECALL_INTERVALS (+1, +3, +7, +21 days)
//   at:    IST date of the latest grade, due: IST date of the next revision, n: how many times it was graded.
// Got it advances one step (the first Got it starts at +1), Partly repeats the current step, Missed resets to +1.

export const RECALL_INTERVALS = [1, 3, 7, 21];
export const RECALL_GRADES = ['got', 'partly', 'missed'];
export const RECALL_LABELS = { got: 'Got it', partly: 'Partly', missed: 'Missed' };
export const RECALL_POINTS = { got: 1, partly: 0.5, missed: 0 };
export const recallIdPattern = /^[a-z0-9][a-z0-9-]*:q(?:10|[1-9])$/;

const isDate = value => typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) &&
  new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value;

export function recallId(pageId, index) {
  return pageId + ':q' + (index + 1);
}

export function addDays(date, days) {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// The next record after grading `grade` on `date`. `previous` may be undefined (first time).
export function nextRecall(previous, grade, date) {
  if (!RECALL_GRADES.includes(grade)) throw new Error('Choose Got it, Partly or Missed.');
  if (!isDate(date)) throw new Error('Choose a valid date.');
  const last = RECALL_INTERVALS.length - 1;
  const had = previous && Number.isInteger(previous.step);
  let step;
  if (grade === 'missed') step = 0;
  else if (grade === 'partly') step = had ? previous.step : 0;
  else step = had ? Math.min(previous.step + 1, last) : 0;
  return { grade, step, at: date, due: addDays(date, RECALL_INTERVALS[step]), n: (had && Number.isInteger(previous.n) ? previous.n : 0) + 1 };
}

// Keeps only well-formed records. Unknown or broken entries are dropped; old progress without `recall` gives {}.
export function cleanRecall(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [id, r] of Object.entries(raw)) {
    if (!recallIdPattern.test(id) || !r || typeof r !== 'object') continue;
    if (!RECALL_GRADES.includes(r.grade) || !Number.isInteger(r.step) || r.step < 0 || r.step >= RECALL_INTERVALS.length) continue;
    if (!isDate(r.at) || !isDate(r.due) || r.due < r.at) continue;
    out[id] = { grade: r.grade, step: r.step, at: r.at, due: r.due, n: Number.isInteger(r.n) && r.n > 0 ? r.n : 1 };
  }
  return out;
}

// recallDays[date] = number of grades given that IST day. Feeds the daily streak.
export function cleanRecallDays(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [d, n] of Object.entries(raw)) if (isDate(d) && Number.isInteger(n) && n > 0) out[d] = n;
  return out;
}

// Consecutive study days ending today (or yesterday, if today has nothing yet). `dates` is any iterable of IST dates.
export function studyStreak(dates, today) {
  const set = new Set([...dates].filter(isDate));
  let day = set.has(today) ? today : addDays(today, -1), current = 0;
  while (set.has(day)) { current++; day = addDays(day, -1); }
  const sorted = [...set].sort();
  let best = 0, run = 0, prev = null;
  for (const d of sorted) { run = prev && addDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  return { current, best, today: set.has(today) };
}

// Applies one grade to a progress-like object that has (or gets) a `recall` map.
export function saveRecall(state, { id, grade }, today) {
  if (typeof id !== 'string' || !recallIdPattern.test(id)) throw new Error('Unknown interview question.');
  state.recall = cleanRecall(state.recall);
  state.recall[id] = nextRecall(state.recall[id], grade, today);
  state.recallDays = cleanRecallDays(state.recallDays);
  state.recallDays[today] = (state.recallDays[today] || 0) + 1;
  const keep = Object.keys(state.recallDays).sort().slice(-400);
  state.recallDays = Object.fromEntries(keep.map(d => [d, state.recallDays[d]]));
  return state.recall[id];
}

// Every interview question in the page set, with its subject from the roadmap.
export function questionCatalog(roadmap, pages) {
  const out = [], seen = new Set();
  for (const subject of roadmap.subjects || []) {
    for (const topic of subject.topics || []) {
      for (const entry of [topic, ...(topic.subtopics || [])]) {
        const page = pages[entry.id];
        if (!page || seen.has(page)) continue;
        seen.add(page);
        (page.questions || []).forEach((q, i) => out.push({ id: recallId(entry.id, i), subject: subject.id, subjectTitle: subject.title, topicId: entry.id, topicTitle: entry.title, index: i, question: q }));
      }
    }
  }
  return out;
}

// Questions whose next revision date is today or earlier, oldest first.
export function dueQuestions(catalog, recall, today) {
  const map = recall || {};
  return catalog.filter(item => map[item.id] && map[item.id].due <= today)
    .sort((a, b) => (map[a.id].due < map[b.id].due ? -1 : map[a.id].due > map[b.id].due ? 1 : 0) || 0);
}

// Percent with one decimal, so early progress (for example 0.6%) is visible instead of rounding to 0.
const pct = (points, total) => (total ? Math.round(points * 1000 / total) / 10 : 0);

// Readiness per subject from recall grades, not from pages opened.
// Each question scores its latest grade (Got it 1, Partly 0.5, Missed 0, never recalled 0).
// A Got it that is overdue by more than its own interval counts half, because memory fades.
export function recallReadiness(catalog, recall, today) {
  const map = recall || {}, bySubject = new Map();
  for (const item of catalog) {
    let row = bySubject.get(item.subject);
    if (!row) bySubject.set(item.subject, row = { subject: item.subject, title: item.subjectTitle, total: 0, graded: 0, got: 0, partly: 0, missed: 0, due: 0, points: 0 });
    row.total++;
    const r = map[item.id];
    if (!r) continue;
    row.graded++; row[r.grade]++;
    if (r.due <= today) row.due++;
    let pts = RECALL_POINTS[r.grade];
    if (r.grade === 'got' && addDays(r.due, RECALL_INTERVALS[r.step]) < today) pts /= 2;
    row.points += pts;
  }
  const rows = [...bySubject.values()].map(row => ({ ...row, score: pct(row.points, row.total) }));
  const total = rows.reduce((a, r) => a + r.total, 0), points = rows.reduce((a, r) => a + r.points, 0);
  return { rows, overall: pct(points, total), total, graded: rows.reduce((a, r) => a + r.graded, 0) };
}
