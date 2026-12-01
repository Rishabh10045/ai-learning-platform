// My Plan: an 84-day study plan (12 weeks) that starts on Tue 1 Dec 2026 (IST). Weekdays are about 2 hours
// (9–11 PM IST), Saturdays and Sundays about 6.5 hours. Every day: 10 minutes of Due today, new topic pages,
// code, and 3–4 questions spoken out loud. One timed mock interview in the app every week.
// The plan only moves forward when Deepak ticks a day as done: the current plan-day is the first day not ticked,
// never the calendar date, so a missed evening simply carries forward.
// Progress: `myPlan` = { done: { "<day number>": "<IST date ticked>" } } inside the existing progress object
// (storage key ai-learning-platform.study-desk.v1). Progress saved before My Plan existed loads as { done: {} }.

export const PLAN_START = '2026-12-01';
export const PLAN_WEEKDAY_MINUTES = 120;
export const PLAN_WEEKEND_MINUTES = 390;

export const PLAN_WEEKS = [
  'Self-intro, STAR stories and core Java',
  'Concurrency and the rest of your story',
  'Spring deep dive: core, web and security',
  'Spring data, testing, and the first DSA patterns',
  'SQL, Kafka, Redis and resilience',
  'LLD patterns and machine coding; start applying',
  'HLD building blocks and case studies',
  'Spring AI and RAG project, part 1',
  'Spring AI and RAG project, part 2; DSA',
  'Final DSA, revision and mock interviews',
  'DevOps and cloud; new LLD machine-coding rounds',
  'New HLD case studies and the final mock week'
];
// Dec 2026 gaps: weeks 11–12 were appended and the new topic pages were added to existing days of the matching week.
// No day was removed or renumbered, so saved ticks keep pointing at the same days.

// One row per day: [topic ids, extras]. Extras: code (text), dsa (pattern page id), mock (text), apply (text),
// project (text), revise (true: a revision day that re-reads the listed pages in Recall mode).
const D = (topics, extras = {}) => ({ topics, ...extras });
const DAYS = [
  // Week 1 · Tue 1 Dec – Mon 7 Dec
  D(['story-intro', 'java-oop'], { code: 'Write your 60-second intro in the notebook and record it once on your phone.' }),
  D(['story-project', 'java-equals'], { code: 'Run the equals/hashCode example; break hashCode on purpose and watch the HashMap lookup fail.' }),
  D(['java-collections', 'java-immutability', 'java-list-impl']),
  D(['story-star-delivery', 'java-generics', 'java-comparators'], { code: 'Fill the 4 delivery STAR templates with your real facts.' }),
  D(['story-star-people', 'java-streams', 'java-records', 'java-sealed', 'java-exceptions', 'java-functional', 'java-optional'], { dsa: 'dsa-two-pointers' }),
  D(['java-jvm-memory', 'java-gc', 'java-classloading', 'java-string-pool', 'java-iterators'], { mock: 'Mock interview: Interview & Project Story + Java, All levels, 8 questions, 2 min each.' }),
  D(['java-heapdump', 'java-threaddump']),
  // Week 2 · Tue 8 Dec – Mon 14 Dec
  D(['con-threads', 'con-jmm']),
  D(['con-volatile', 'con-synchronized']),
  D(['con-locks', 'con-cas']),
  D(['con-executors', 'con-cf', 'con-forkjoin']),
  D(['con-virtual', 'con-chm', 'con-bq', 'con-pc', 'con-deadlock', 'con-livelock', 'con-starvation'], { dsa: 'dsa-sliding-window' }),
  D(['con-latch', 'con-barrier', 'con-semaphore', 'con-threadlocal', 'story-why-switch', 'story-salary', 'story-questions'], { mock: 'Mock interview: Concurrency + Java, Mid and Senior, 10 questions, 2 min each.' }),
  D(['con-buffer', 'con-philosophers', 'con-oddeven']),
  // Week 3 · Tue 15 Dec – Mon 21 Dec
  D(['java-di', 'java-lifecycle']),
  D(['java-scopes', 'java-autoconfig', 'java-boot-startup']),
  D(['java-aop', 'java-profiles', 'java-filters']),
  D(['java-transactional', 'java-scheduling']),
  D(['java-rest', 'java-validation', 'java-rfc9457', 'java-actuator', 'java-http-clients'], { dsa: 'dsa-prefix-hash' }),
  D(['java-security', 'java-jwt', 'java-oauth'], { mock: 'Mock interview: Java + Spring Boot, Senior and Scenario, 10 questions, 3 min each.' }),
  D(['java-nplus1', 'java-lazy', 'java-webflux']),
  // Week 4 · Tue 22 Dec – Mon 28 Dec
  D(['java-dirty', 'java-unit']),
  D(['java-slice', 'java-testcontainers']),
  D(['dsa-binary-search'], { code: 'Solve 2 Practice problems from Binary search with the template.' }),
  D(['dsa-monotonic-stack'], { code: 'Solve 2 Practice problems from Stacks and monotonic stacks.' }),
  D(['dsa-heap', 'dsa-intervals', 'java-transactional', 'java-security'], { revise: true, code: 'Solve 3 Practice problems from Heaps and Intervals.' }),
  D(['dsa-linked-list', 'story-project'], { mock: 'Mock interview: Java + Spring Boot and Concurrency, All levels, 15 questions, 2 min each.', code: 'Update your project story with the Spring topics you can now explain.' }),
  D(['java-di', 'java-nplus1'], { revise: true }),
  // Week 5 · Tue 29 Dec – Mon 4 Jan
  D(['sql-joins', 'sql-indexes', 'sql-isolation']),
  D(['sql-aggregation', 'sql-locking', 'sql-pagination']),
  D(['sql-subqueries', 'sql-pool', 'kafka-core']),
  D(['sql-window', 'kafka-delivery', 'kafka-ordering']),
  D(['kafka-outbox', 'kafka-spring', 'redis-structures', 'redis-cache-patterns', 'redis-spring', 'sql-query-practice'], { dsa: 'dsa-trees' }),
  D(['redis-locks', 'redis-ha', 'res-timeouts', 'res-circuit', 'sql-nosql'], { mock: 'Mock interview: SQL & Databases, Kafka & Messaging, Redis & Caching, All levels, 10 questions, 2 min each.' }),
  D(['res-metrics', 'res-tracing']),
  // Week 6 · Tue 5 Jan – Mon 11 Jan
  D(['res-slo', 'lld-oop']),
  D(['lld-solid', 'lld-uml']),
  D(['lld-creational', 'lld-structural']),
  D(['lld-behavioral', 'lld-lru']),
  D(['lld-parking', 'lld-elevator', 'lld-vending', 'lld-rate-limiter', 'lld-bookmyshow'], { apply: 'Update your resume and LinkedIn headline; list 15 target companies.' }),
  D(['lld-splitwise', 'lld-chess', 'lld-snake', 'lld-library', 'lld-logger', 'lld-notification'], { mock: 'Mock interview: LLD + Resilience & Observability, Mid and Senior, 10 questions, 3 min each.', apply: 'Apply to 5 roles.' }),
  D(['hld-requirements', 'hld-scaling']),
  // Week 7 · Tue 12 Jan – Mon 18 Jan
  D(['hld-load-balancing', 'hld-caching']),
  D(['hld-databases', 'hld-cap']),
  D(['hld-pacelc', 'hld-consistency']),
  D(['hld-queues', 'hld-rate-limiting']),
  D(['hld-idempotency', 'hld-saga', 'hld-microservices', 'hld-gateway', 'hld-discovery', 'hld-observability'], { dsa: 'dsa-graphs', apply: 'Apply to 5 roles; ask 2 friends for referrals.' }),
  D(['hld-url-shortener', 'hld-bookmyshow', 'hld-payment', 'hld-distributed-cache'], { mock: 'Mock interview: HLD (System Design), Senior and Scenario, 8 questions, 5 min each.' }),
  D(['hld-news-feed', 'hld-notification']),
  // Week 8 · Tue 19 Jan – Mon 25 Jan
  D(['llm-basics', 'llm-tokens']),
  D(['llm-temperature', 'llm-prompts']),
  D(['llm-spring-ai'], { project: 'Project: create a Spring Boot 4 app with Spring AI, one ChatClient bean and a /ask endpoint.' }),
  D(['llm-embeddings', 'llm-vectordb'], { project: 'Project: run pgvector in Docker and store 10 policy chunks.' }),
  D(['llm-rag', 'llm-structured', 'hld-whatsapp'], { dsa: 'dsa-backtracking', project: 'Project: ingestion job (read → split → embed → store) and a RAG advisor with a similarity threshold.', apply: 'Apply to 5 roles.' }),
  D(['llm-tools', 'llm-mcp', 'hld-autocomplete'], { mock: 'Mock interview: LLM in Java (GenAI) + HLD, All levels, 10 questions, 3 min each.', project: 'Project: add one read-only tool and one tool that needs confirmation.' }),
  D(['llm-eval'], { project: 'Project: write a 20-question golden set and score hit rate and groundedness.' }),
  // Week 9 · Tue 26 Jan – Mon 1 Feb
  D(['llm-guardrails'], { project: 'Project: mask card numbers and phones before the model call; add a grounding check.' }),
  D(['llm-cost', 'llm-agents']),
  D(['llm-langchain4j', 'dsa-dp-1d'], { code: 'Solve 2 Practice problems from DP 1D.' }),
  D(['llm-rag-chatbot'], { project: 'Project: chat endpoint with citations; record a 2-minute demo.' }),
  D(['llm-support', 'hld-file-storage', 'hld-rate-limiter-case'], { dsa: 'dsa-dp-2d', project: 'Project: README with architecture, evaluation numbers and trade-offs; push to GitHub.', apply: 'Apply to 5 roles; follow up on pending ones.' }),
  D(['hld-ride-sharing', 'story-project'], { mock: 'Mock interview: all subjects, Senior and Scenario, 15 questions, 3 min each.', code: 'Add the RAG project to your project story and STAR stories.' }),
  D(['dsa-greedy'], { code: 'Solve 2 Practice problems from Greedy.' }),
  // Week 10 · Tue 2 Feb – Mon 8 Feb
  D(['java-transactional', 'con-cf'], { revise: true, code: 'Solve 2 unsolved problems from your weakest DSA pattern.' }),
  D(['sql-isolation', 'kafka-outbox'], { revise: true, code: 'Solve 2 unsolved problems from your weakest DSA pattern.' }),
  D(['hld-bookmyshow', 'lld-bookmyshow'], { revise: true, code: 'Draw the BookMyShow HLD and class diagram from memory.' }),
  D(['llm-rag', 'redis-cache-patterns'], { revise: true, code: 'Solve 2 unsolved problems from your weakest DSA pattern.' }),
  D(['story-star-delivery', 'story-star-people', 'dsa-two-pointers', 'dsa-sliding-window'], { revise: true, mock: 'Mock interview: your weakest two subjects, All levels, 15 questions, 2 min each.', apply: 'Apply to 5 roles.' }),
  D(['story-intro', 'story-why-switch', 'story-questions'], { revise: true, mock: 'Mock interview: all subjects, Senior and Scenario, 15 questions, 3 min each.' }),
  D(['story-salary', 'res-slo'], { revise: true, code: 'Read your notebook from Day 1; write the 10 answers you still find hard.' }),
  // Week 11 · Tue 9 Feb – Mon 15 Feb
  D(['devops-git', 'devops-docker'], { code: 'Write a multi-stage Dockerfile for one of your Spring Boot apps and run it locally.' }),
  D(['devops-kubernetes'], { code: 'Write a Deployment with readiness and liveness probes for the same app; explain each field out loud.' }),
  D(['devops-cicd', 'devops-aws']),
  D(['lld-tictactoe', 'lld-kv-ttl']),
  D(['lld-atm', 'lld-pubsub', 'lld-cab'], { dsa: 'dsa-trie', apply: 'Apply to 5 roles; follow up on pending ones.' }),
  D(['lld-food-delivery', 'dsa-union-find'], { mock: 'Mock interview: DevOps & Cloud + LLD, Mid and Senior, 10 questions, 3 min each.', code: 'Machine-code one of this week’s LLD problems in 45 minutes, then compare with the page.' }),
  D(['hld-id-generator', 'hld-web-crawler']),
  // Week 12 · Tue 16 Feb – Mon 22 Feb
  D(['hld-video-streaming']),
  D(['hld-google-docs']),
  D(['hld-flash-sale']),
  D(['sql-window', 'sql-query-practice', 'java-optional'], { revise: true, code: 'Write the classic queries (second highest salary, top N per group, running total) from memory.' }),
  D(['hld-flash-sale', 'lld-cab', 'java-scheduling', 'java-filters'], { revise: true, mock: 'Mock interview: HLD + LLD, Senior and Scenario, 10 questions, 5 min each.', apply: 'Apply to 5 roles.' }),
  D(['devops-kubernetes', 'llm-mcp', 'java-webflux'], { revise: true, mock: 'Mock interview: all subjects, Senior and Scenario, 15 questions, 3 min each.' }),
  D(['story-intro', 'story-project'], { revise: true, code: 'Record your intro and project story once more and compare with the Day 1 recording.' })
];

function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// The full plan with dates, minutes and ordered items. Topic items carry only ids; the UI resolves titles from the Index.
export const planDays = DAYS.map((row, i) => {
  const date = addDays(PLAN_START, i);
  const dow = new Date(date + 'T00:00:00Z').getUTCDay();
  const weekend = dow === 0 || dow === 6;
  const items = [{ kind: 'revise', text: weekend ? '15 min Due today: answer out loud, reveal, grade.' : '10 min Due today: answer out loud, reveal, grade.' }];
  for (const id of row.topics) items.push({ kind: row.revise ? 'recall' : 'topic', topic: id });
  if (row.dsa) items.push({ kind: 'dsa', topic: row.dsa, text: 'Read the pattern, type its template from memory, then solve 3 of its Practice problems.' });
  items.push({ kind: 'code', text: row.code || (row.revise ? 'Re-run the Java examples of these pages and change one input each.' : 'Run each page’s Java 21 example and change one input, predicting the output first. No example on a page: draw its diagram from memory.') });
  if (row.project) items.push({ kind: 'project', text: row.project });
  items.push({ kind: 'speak', topic: row.topics[0], text: 'Speak ' + (weekend ? 4 : 3) + '–4 questions in Recall mode and grade yourself honestly.' });
  if (row.mock) items.push({ kind: 'mock', text: row.mock });
  if (row.apply) items.push({ kind: 'apply', text: row.apply });
  return { n: i + 1, date, dow: WEEKDAY[dow], week: Math.floor(i / 7) + 1, weekend, minutes: weekend ? PLAN_WEEKEND_MINUTES : PLAN_WEEKDAY_MINUTES, revise: !!row.revise, topics: row.topics.slice(), items };
});

export const PLAN_LENGTH = planDays.length;

// Keeps only ticks for real plan days with valid dates.
export function cleanMyPlan(raw) {
  const done = {};
  const src = raw && typeof raw === 'object' && raw.done && typeof raw.done === 'object' ? raw.done : {};
  for (const [key, date] of Object.entries(src)) {
    const n = Number(key);
    if (!/^[1-9]\d*$/.test(key) || n > PLAN_LENGTH) continue;
    if (typeof date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(date) || new Date(date + 'T00:00:00Z').toISOString().slice(0, 10) !== date) continue;
    done[key] = date;
  }
  return { done };
}

// Tick or untick one plan-day on `today` (IST date).
export function setMyPlanDay(state, { day, done }, today) {
  if (!Number.isInteger(day) || day < 1 || day > PLAN_LENGTH) throw new Error('Choose a plan day.');
  if (typeof today !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(today)) throw new Error('Choose a valid date.');
  const plan = cleanMyPlan(state.myPlan);
  if (done === false) delete plan.done[String(day)];
  else plan.done[String(day)] = today;
  state.myPlan = plan;
  return plan;
}

// The current plan-day: the first day not ticked. It moves only when days are ticked, never with the calendar.
// Returns null when every day is done.
export function currentPlanDay(myPlan) {
  const done = (myPlan && myPlan.done) || {};
  for (const day of planDays) if (!done[String(day.n)]) return day;
  return null;
}

// How far the current plan-day is behind its suggested date (0 when on time or ahead). For a gentle note only.
export function planDaysBehind(day, today) {
  if (!day || typeof today !== 'string') return 0;
  const diff = Math.round((new Date(today + 'T00:00:00Z') - new Date(day.date + 'T00:00:00Z')) / 86400000);
  return diff > 0 ? diff : 0;
}
