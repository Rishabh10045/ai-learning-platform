import assert from 'node:assert/strict';
import test from 'node:test';
import { topicIndexV2, topicProgressStatus } from '../topic-index-v2.js';

const required = {
  lld: ['OOP', 'SOLID', 'UML', 'Class diagrams', 'Sequence diagrams', 'Singleton', 'Factory', 'Builder', 'Prototype', 'Adapter', 'Decorator', 'Proxy', 'Facade', 'Composite', 'Strategy', 'Observer', 'Command', 'State', 'Chain of Responsibility', 'Template Method', 'Iterator', 'Parking Lot', 'Elevator', 'Vending Machine', 'LRU Cache', 'Splitwise', 'BookMyShow', 'Rate Limiter', 'Chess', 'Snake and Ladder', 'Library Management', 'Logger', 'Notification system'],
  hld: ['Requirements and estimation', 'Scaling', 'Load balancing', 'L4 versus L7', 'Redis', 'CDN', 'HTTP caching headers', 'Cache stampede', 'SQL versus NoSQL', 'Indexes and EXPLAIN', 'Replication', 'Sharding', 'Consistent hashing', 'CAP', 'PACELC', 'Consistency models', 'Queues and Kafka', 'Rate limiting', 'Idempotency', 'Saga and outbox', 'Microservices', 'API gateway', 'Service discovery', 'Observability', 'URL shortener', 'BookMyShow', 'WhatsApp and chat', 'News feed', 'Payment system', 'Notification system', 'Distributed cache', 'Autocomplete', 'File storage', 'Rate limiter design case', 'Ride sharing'],
  concurrency: ['Threads and lifecycle', 'Java Memory Model and happens-before', 'volatile', 'synchronized', 'ReentrantLock', 'ReadWriteLock', 'StampedLock', 'Atomics and CAS', 'Deadlock', 'Livelock', 'Starvation', 'Executors and thread pools', 'CompletableFuture', 'Virtual threads', 'ConcurrentHashMap', 'BlockingQueue', 'Producer-consumer', 'CountDownLatch', 'CyclicBarrier', 'Semaphore', 'ThreadLocal', 'Bounded buffer', 'Dining philosophers', 'Print odd-even'],
  llm: ['LLM basics', 'Tokens and context window', 'Temperature', 'Embeddings', 'Vector databases', 'RAG', 'Chunking', 'Prompt engineering', 'Tool calling', 'Agents', 'Structured output', 'Evaluation', 'Hallucination and guardrails', 'Cost and latency', 'Spring AI', 'LangChain4j', 'RAG chatbot', 'Support assistant'],
  story: ['Self-introduction', 'Explain your project', 'STAR: delivery stories', 'Production incident', 'Ownership', 'Tight deadline', 'Performance fix', 'STAR: people and judgment stories', 'Conflict or disagreement', 'Failure or mistake', 'Mentoring', 'Design decision', 'Why switch, why this company', 'Salary and notice period', 'Questions to ask the interviewer'],
  sql: ['B-tree, composite and covering indexes', 'Isolation levels and MVCC', 'Row locks, optimistic locking and deadlocks', 'OFFSET versus keyset pagination', 'Connection pools and transaction scope'],
  java: ['OOP internals', 'equals and hashCode', 'Collections internals', 'Generics', 'Streams', 'Records', 'Sealed classes', 'Exceptions', 'Immutability', 'JVM memory', 'G1', 'ZGC', 'Class loading', 'Heap dumps', 'Thread dumps', 'Inversion of Control and dependency injection', 'Bean lifecycle', 'Bean scopes', 'Auto-configuration', 'AOP', 'Transactional pitfalls', 'Profiles', 'Actuator', 'REST design', 'Validation', 'RFC 9457', 'Spring Security', 'JWT', 'OAuth 2 and OIDC', 'N+1 queries', 'Dirty checking', 'Lazy loading', 'Unit tests', 'Slice tests', 'Testcontainers'],
  kafka: ['Topics, partitions and consumer groups', 'Delivery guarantees and idempotent producers', 'Ordering, retries and dead-letter topics', 'Transactional outbox and idempotent consumers', 'Spring for Apache Kafka in production'],
  redis: ['Data structures and the single-threaded model', 'Cache-aside, TTLs and stampedes', 'Spring Cache and Spring Data Redis', 'Distributed locks and counters', 'Persistence, eviction, replication and Cluster'],
  resilience: ['Timeouts and retries with backoff', 'Circuit breakers, bulkheads and fallbacks', 'Metrics and logs with Micrometer', 'Distributed tracing', 'SLOs, alerting and incident response'],
  dsa: ['Two pointers', 'Sliding window', 'Prefix sums and hashing', 'Binary search', 'Stacks and monotonic stacks', 'Heaps and top K', 'Intervals', 'Linked lists', 'Trees and BST', 'Graphs', 'Backtracking', 'Dynamic programming: 1D', 'Dynamic programming: 2D and strings', 'Greedy'],
  devops: ['Docker for Java services', 'Kubernetes for backend developers', 'AWS core services for backend developers', 'CI/CD pipelines', 'Git workflow and interview questions']
};

function rowsOf(subject) {
  return subject.topics.flatMap(t => [t, ...(t.subtopics || [])]);
}

test('subjects stay in the interview order', () => {
  assert.deepEqual(topicIndexV2.subjects.map(s => s.id), ['lld', 'hld', 'concurrency', 'llm', 'java', 'story', 'sql', 'kafka', 'redis', 'resilience', 'dsa', 'devops']);
});

test('every required roadmap title is present once in its subject', () => {
  for (const subject of topicIndexV2.subjects) {
    const titles = rowsOf(subject).map(r => r.title);
    for (const title of required[subject.id]) {
      assert.equal(titles.filter(t => t === title).length, 1, subject.id + ' / ' + title);
    }
  }
});

test('ids are unique, days are real, and coming means no day', () => {
  const ids = new Set();
  for (const subject of topicIndexV2.subjects) for (const row of rowsOf(subject)) {
    assert.equal(ids.has(row.id), false, row.id);
    ids.add(row.id);
    assert.ok(['Basic', 'Mid', 'Senior'].includes(row.depth), row.id);
    assert.equal(row.coming, row.days.length === 0, row.id);
    for (const day of row.days) assert.ok(day >= 1 && day <= 56, row.id);
  }
  assert.equal(ids.size, 267);   // 181 before Dec 2026, plus 15 story rows and 5 SQL rows, then (P1) 5 Kafka, 5 Redis, 5 resilience and 14 DSA rows (new ids approved by Deepak);
  // gaps fill (Dec 2026): +6 LLD, +5 HLD, +1 concurrency (Fork/Join), +1 LLM (MCP), +11 Java/Spring, +6 SQL, +2 DSA, +5 DevOps = 37 new rows, 267 in total
});

test('studied and revised come only from saved lesson and revision progress', () => {
  const sessions = { 4: { id: 'S04', lessonId: 'L4' }, 5: { id: 'S05', lessonId: 'L5' } };
  const entry = { coming: false, days: [4] };
  assert.equal(topicProgressStatus({ coming: true, days: [] }, {}, {}), 'coming');
  assert.equal(topicProgressStatus(entry, { lessons: {} }, sessions), 'not-studied');
  assert.equal(topicProgressStatus(entry, { lessons: { L4: { status: 'complete' } } }, sessions), 'studied');
  assert.equal(topicProgressStatus(entry, { lessons: { L4: { status: 'complete' } }, revisions: { S05: { doneOn: '2026-11-29' } } }, sessions), 'revised');
  assert.equal(topicProgressStatus(entry, { lessons: { L4: { status: 'complete' } }, spaced: { 'S04+1': { doneOn: '2026-11-29' } } }, sessions), 'revised');
  assert.equal(topicProgressStatus({ coming: true, days: [] }, {}, {}, true), 'not-studied');
  assert.equal(topicProgressStatus({ coming: true, days: [] }, {}, {}, false), 'coming');
  assert.equal(topicProgressStatus(entry, { lessons: { L4: { status: 'complete' } } }, sessions, true), 'studied');
});

test('page presence is independent of a scheduled day', () => {
  const stored = { lessons: { L22: { status: 'complete' } }, spaced: { 'S22+1': { doneOn: '2026-11-30' } } };
  const sessions = { 22: { id: 'S22', lessonId: 'L22' } };
  const unscheduled = { coming: true, days: [] };
  const scheduled = { coming: false, days: [22] };
  assert.equal(topicProgressStatus(unscheduled, stored, sessions, true), 'not-studied');
  assert.equal(topicProgressStatus(unscheduled, stored, sessions, false), 'coming');
  assert.equal(topicProgressStatus(scheduled, stored, sessions, false), 'coming');
  assert.equal(topicProgressStatus(scheduled, {}, sessions, true), 'not-studied');
  assert.equal(topicProgressStatus(scheduled, { lessons: stored.lessons }, sessions, true), 'studied');
  assert.equal(topicProgressStatus(scheduled, stored, sessions, true), 'revised');
});

test('every Index entry resolves to a mounted topic page or a named section', async () => {
  const { readFileSync } = await import('node:fs');
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const pages = {};
  for (const [, name, file] of app.matchAll(/import \{ (topicPages\w+) \} from '([^']+)'/g)) {
    Object.assign(pages, (await import(new URL(file, new URL('../app.js', import.meta.url))))[name]);
  }
  for (const subject of topicIndexV2.subjects) {
    for (const topic of subject.topics) {
      assert.ok(pages[topic.id], topic.id);
      for (const child of topic.subtopics || []) {
        assert.ok(pages[child.id] || pages[topic.id].sections?.some(section => section.id === child.id), child.id);
      }
    }
  }
});
