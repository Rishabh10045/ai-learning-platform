# Senior curriculum audit — 2026-11-29

Auditor: Grok. Base: `main` @ `b7fac781615bb9119f0066d85ae00ca4cc0d037e` (merge of PR #30). Unmerged drafts were not part of this audit: PR #31 `grok/pr-b-main-labs`, PR #32 `gpt/source-audit-dsa-hld-java`, PR #16 `grok/sync-email`.

This file is the Phase 1 report only. It does not add lessons, an Index page, or prompts.

## How this was checked

Not by word-count alone, and not by claiming every sentence of `late-depth.js` (1,058,603 bytes) was retyped by hand.

1. Loaded all 56 days through `ui/checks/codex-load.mjs` and `createCodexAdapter`, the same path the app uses to render a day.
2. Ran `node checks/content-audit.mjs 1 56` on this tree. Result: **56/56 days meet the repo's existing content standard** (about 700 words of main-lesson prose, a runnable Java program somewhere on the day, at least 6 interview answers of at least 80 words, 4 MCQs, a DSA lane, a video, 78 main minutes). Exit code 0.
3. Searched learner-facing files only (`curriculum.js`, `topic-lessons.js`, `late-depth.js`, `day-depth.js`, `interview-guides.js`, `session-qa.js`, `lesson-*.js`, `notes/**`, `worked-examples.js`, `assessment-scenarios.js`, `topic-index.js`, `course-outline.js`) for the senior checklist terms. Hits inside `collab/` or the UI engine were not counted as teaching.
4. `main-labs.js` is not on `main`. There is no top-level `booking/` directory. The booking example is the thread running through the days.

Preserved, because this PR does not touch them: localStorage key `ai-learning-platform.study-desk.v1` in `progress.js`, lesson IDs, question IDs, day order.

## Rubric

Depth is about the lesson that exists today.

- **Senior:** the main lesson has its own `main`, at least 9 interview answers, and every one of those answers is at least 80 words.
- **Mid:** the day meets the current content standard, but not the Senior line. Often only 6 answers are long, or the runnable program sits in the DSA lane.
- **Basic:** would fail the current standard. None of the 56 days.

Verdict is about a 5+ year Java backend interview, for the topics that day claims to teach.

- **OK:** Senior depth, at least 11 interview answers, and at least 1,400 words of main-lesson prose. Still not the Phase 2 packet (no 30-second answer, no follow-ups, no red flags, no trade-off table).
- **Thin:** a real lesson, and a senior interviewer will walk past it. This includes every Mid day, and Day 46, whose title is JVM diagnostics but which does not teach G1, ZGC, class loading or heap dumps.
- **Missing:** not used on a day. Empty topics are in the checklist section, not as fake day rows.

Counts: Senior 22, Mid 34, Basic 0. Verdict OK 4 (42, 45, 47, 54), Thin 52, Missing 0.

Interview counts below are the **main lesson** prompts rendered for that day (session questions plus that day's topic packets). They are one model answer each. The DSA lane adds more prompts; those are not in this column. None of the answers have the four layers the new topic page requires.

## Day table

| Day | Subject | Topics taught | Depth | Runnable code? | Interview Q&A | Missing senior topics | Verdict |
|---|---|---|---|---|---|---|---|
| 1 | Java, Low-level design, System design, AI engineering, DSA in Java | Objects, encapsulation and ownership; Domain invariants; Browser-to-server request flow; Training, inference and application boundaries; Find duplicate IDs with a set · DSA lane: Detect duplicate user IDs | Mid | yes (3 total, 2 in the main lesson) | 20 (6 answers ≥80 words) | Five subjects in one day. Records, sealed classes and a real equals/hashCode lab are not here. | Thin |
| 2 | Java | Thread interleavings and races · DSA lane: Two Sum with a HashMap | Mid | yes (2 total, 1 in the main lesson) | 6 (6 answers ≥80 words) | Check-then-act race only. No CompletableFuture, no full JMM walkthrough. | Thin |
| 3 | Java | Synchronization, visibility and atomicity · DSA lane: Duplicate within k positions | Mid | yes (2 total, 1 in the main lesson) | 7 (6 answers ≥80 words) | volatile versus one monitor. Lock-free structures and a deadlock lab are elsewhere or absent. | Thin |
| 4 | Java, DSA in Java | Equality and hash codes; HashMap internals and collection choice; Hash collisions and lookup costs · DSA lane: Hash collisions and one-pass lookups | Mid | lane only (1 total, 0 in the main lesson) | 11 (6 answers ≥80 words) | HashMap is discussed, but the main lesson has no main(). ConcurrentHashMap is not this lab. | Thin |
| 5 | Java, Low-level design | Java method and type contracts; Exceptions and failure outcomes; Domain and service responsibilities; String values, identity and the string pool · DSA lane: Strings with two pointers | Mid | yes (2 total, 1 in the main lesson) | 17 (6 answers ≥80 words) | Exception versus a false return. No production exception-translation story. | Thin |
| 6 | Java | Generics and wildcards; Lazy stream pipelines · DSA lane: Grouping with a canonical key: anagrams | Mid | lane only (1 total, 0 in the main lesson) | 9 (6 answers ≥80 words) | Generics and streams. No records, sealed classes, or parallel-stream failure lab. | Thin |
| 7 | Java | Executors, futures and bounded work; Thread stacks and shared objects · DSA lane: Maximum subarray (Kadane) | Mid | yes (2 total, 1 in the main lesson) | 9 (6 answers ≥80 words) | A bounded executor. CompletableFuture composition is not the lesson. | Thin |
| 8 | Low-level design, Spring Boot & backend | Class and sequence diagrams; SOLID and dependency boundaries; Unit tests around real domain behavior · DSA lane: Stack design: O(1) minimum | Mid | lane only (1 total, 0 in the main lesson) | 12 (6 answers ≥80 words) | SOLID and one unit-test pass. No pattern catalogue and no parking-lot or elevator design. | Thin |
| 9 | Java, Spring Boot & backend | Maven builds and the application context; Spring constructor injection · DSA lane: Binary search: lower and upper bounds | Mid | lane only (1 total, 0 in the main lesson) | 9 (6 answers ≥80 words) | Constructor injection only. Bean lifecycle, auto-configuration, AOP and profiles are not taught here. | Thin |
| 10 | Spring Boot & backend | HTTP methods and status codes; REST endpoints · DSA lane: Two pointers: merging sorted arrays | Mid | lane only (1 total, 0 in the main lesson) | 9 (6 answers ≥80 words) | GET versus POST and status codes. No pagination, versioning, or RFC 9457 error body. | Thin |
| 11 | Spring Boot & backend | Request validation and API errors · DSA lane: Grid traversal: spiral order | Mid | lane only (1 total, 0 in the main lesson) | 6 (6 answers ≥80 words) | Bean validation. Problem Details (RFC 9457) is not the lesson. | Thin |
| 12 | SQL and data | Relational schema and constraints; Schema migrations · DSA lane: Hash sets: longest consecutive run | Mid | lane only (1 total, 0 in the main lesson) | 9 (6 answers ≥80 words) | Primary key and a constraint. Migration tooling is only a name, not a lab. | Thin |
| 13 | SQL and data | JDBC and parameter binding; Transaction boundaries and isolation · DSA lane: Boyer–Moore majority vote | Mid | lane only (1 total, 0 in the main lesson) | 9 (6 answers ≥80 words) | Commit and rollback. Isolation anomalies are not a full matrix. | Thin |
| 14 | SQL and data | Atomic conditional writes · DSA lane: Three-way partition (Dutch national flag) | Mid | lane only (1 total, 0 in the main lesson) | 6 (6 answers ≥80 words) | Conditional UPDATE. Lost-update drill is thin. | Thin |
| 15 | SQL and data | Pessimistic and optimistic locking · DSA lane: Peak overlap: minimum rooms | Mid | lane only (1 total, 0 in the main lesson) | 6 (6 answers ≥80 words) | Row lock versus version check. No deadlock between two rows. | Thin |
| 16 | Spring Boot & backend | JPA entities, flush and N+1; PostgreSQL integration tests · DSA lane: Prefix and suffix passes | Mid | lane only (1 total, 0 in the main lesson) | 9 (6 answers ≥80 words) | JPA mapping and N+1 are named. Dirty checking is absent from learner text. Main lesson has no main(). | Thin |
| 17 | System design | Multiple application instances · DSA lane: Rotation and modular arithmetic | Mid | lane only (1 total, 0 in the main lesson) | 7 (6 answers ≥80 words) | Two JVMs, one database. No stickiness or stateless-session trade-off lab. | Thin |
| 18 | System design | Functional and non-functional requirements; Capacity estimates and hot keys · DSA lane: Sliding window: peak request rate | Mid | lane only (1 total, 0 in the main lesson) | 9 (6 answers ≥80 words) | One booking estimate. No second product and no capacity worksheet with units. | Thin |
| 19 | Low-level design, SQL and data | Hold states and expiry; Atomic hold confirmation · DSA lane: Ordered maps: an expiry index | Mid | lane only (1 total, 0 in the main lesson) | 9 (6 answers ≥80 words) | Hold, expiry, clock. Sweep versus lazy expiry is thin. | Thin |
| 20 | Spring Boot & backend, System design | Idempotency keys; Recovery after a lost response · DSA lane: Sliding-window duplicates | Mid | lane only (1 total, 0 in the main lesson) | 9 (6 answers ≥80 words) | Idempotency key happy path. Key scope, TTL and payload mismatch need more cases. | Thin |
| 21 | System design, SQL and data | Replication, partitioning and sharding; SQL indexes and query plans · DSA lane: Consistent hashing ring | Mid | lane only (1 total, 0 in the main lesson) | 9 (6 answers ≥80 words) | Index, replica, partition named. PACELC is rare in learner text. No second design. | Thin |
| 22 | Spring Boot & backend, System design, DSA in Java | Redis cache-aside and eviction; Cache staleness and invalidation; Cache capacity and eviction trade-offs · DSA lane: LRU versus LFU on real traces | Mid | lane only (1 total, 0 in the main lesson) | 9 (6 answers ≥80 words) | Cache-aside and TTL. Stampede, CDN and Cache-Control are not this lesson. | Thin |
| 23 | Spring Boot & backend, System design | Kafka partitions, consumer groups and offsets; Message redelivery and deduplication · DSA lane: Hash partitioning and deduplication | Mid | lane only (1 total, 0 in the main lesson) | 9 (6 answers ≥80 words) | Partitions, offsets, redelivery. DLQ and the exactly-once boundary are thin. | Thin |
| 24 | System design | Load balancing and traffic experiments; Latency percentiles and queue wait · DSA lane: Min-heap routing and percentiles | Mid | lane only (1 total, 0 in the main lesson) | 9 (6 answers ≥80 words) | Traffic and percentiles. L4 versus L7 and a real balancer config are not here. | Thin |
| 25 | System design | Consistency choices during a partition; Timeouts and degraded operation · DSA lane: Quorum overlap | Mid | lane only (1 total, 0 in the main lesson) | 9 (6 answers ≥80 words) | Cache outage and retry. No circuit-breaker or bulkhead implementation. | Thin |
| 26 | DSA in Java | Time, space and input size; Array scans and prefix sums; Recursion, factorial and Fibonacci · DSA lane: Array scans, updates and prefix sums | Mid | yes (3 total, 2 in the main lesson) | 11 (6 answers ≥80 words) | Arrays and complexity. Senior follow-ups (overflow, stability) are short. | Thin |
| 27 | DSA in Java | Two pointers and sliding windows; Binary search and lower bound · DSA lane: Linear search, binary search and lower bound | Mid | yes (2 total, 1 in the main lesson) | 8 (6 answers ≥80 words) | Windows and lower bound. Proof of the discarded half is short. | Thin |
| 28 | DSA in Java | Sorting and stability; Linked-list reversal; Stacks and delimiter validation · DSA lane: Linked lists: reverse in place and merge sorted lists | Senior | yes (3 total, 2 in the main lesson) | 9 (9 answers ≥80 words) | Sort, list, stack labs. Interview answers stop at one layer. | Thin |
| 29 | DSA in Java, Low-level design | Implement an LRU cache; Queues and recency operations; Machine coding with a cache invariant · DSA lane: Queues: two-stack queue and a sliding time window | Senior | yes (3 total, 2 in the main lesson) | 9 (9 answers ≥80 words) | LRU is implemented. Splitwise, elevator and vending machine are not. | Thin |
| 30 | DSA in Java | Recursion in tree traversal; Binary trees and BST traversal; Priority queues and top-k · DSA lane: Binary search trees: validation and range queries | Senior | yes (3 total, 2 in the main lesson) | 9 (9 answers ≥80 words) | Trees, BST, heap top-k. No senior recursion-depth or comparator trap sheet. | Thin |
| 31 | DSA in Java | Graph traversal, BFS and DFS · DSA lane: Weighted shortest paths with Dijkstra | Mid | yes (2 total, 1 in the main lesson) | 6 (6 answers ≥80 words) | BFS and DFS. Dijkstra is the lane, not a design discussion. | Thin |
| 32 | DSA in Java | Greedy interval selection; Dynamic programming for weighted intervals · DSA lane: Dynamic programming: weighted intervals | Mid | yes (2 total, 1 in the main lesson) | 6 (6 answers ≥80 words) | Greedy versus DP on intervals. One counter-example, then it stops. | Thin |
| 33 | Spring Boot & backend | Authentication and resource authorization; Security regression tests · DSA lane: Union-find: grouping venues that share a team | Senior | yes (3 total, 2 in the main lesson) | 9 (9 answers ≥80 words) | Authz regression tests. OAuth, JWT and sessions versus tokens are day 48, and still short there. | Thin |
| 34 | Spring Boot & backend, System design | Packaging a Java service; Readiness, liveness and request signals · DSA lane: Monotonic stack: next greater element | Senior | yes (3 total, 2 in the main lesson) | 9 (9 answers ≥80 words) | Package and health check. Actuator detail, traces and heap dumps are not the lab. | Thin |
| 35 | AI engineering | Neural networks, attention and token prediction; Model comparison and inference budgets · DSA lane: Heaps: top-k and merging k sorted lists | Senior | yes (3 total, 2 in the main lesson) | 9 (9 answers ≥80 words) | Tokens and model choice. No cost table a senior can defend. | Thin |
| 36 | AI engineering | Prompt instructions, examples and constraints; Structured output and semantic validation · DSA lane: Breadth-first search: shortest path in a grid | Senior | yes (3 total, 2 in the main lesson) | 9 (9 answers ≥80 words) | Prompts and schema checks. A schema-valid lie is named, not drilled 10 ways. | Thin |
| 37 | AI engineering, Spring Boot & backend | Java model-provider adapter; Spring AI ChatClient boundary · DSA lane: Linked lists: reverse, middle and cycle detection | Senior | yes (3 total, 2 in the main lesson) | 9 (9 answers ≥80 words) | ChatClient port and a fake. No production timeout budget walkthrough. | Thin |
| 38 | AI engineering | Embeddings and vector similarity; Hybrid retrieval and metadata filters · DSA lane: Tries: exact lookup and prefix search | Senior | yes (3 total, 2 in the main lesson) | 9 (9 answers ≥80 words) | Embeddings and a small ranker. No real vector database operations or filter trade-offs. | Thin |
| 39 | AI engineering | Retrieval and grounded generation · DSA lane: Binary search in a rotated sorted array | Mid | yes (2 total, 1 in the main lesson) | 7 (7 answers ≥80 words) | RAG cite-or-refuse. Thinnest AI day: 717 prose words, 7 questions. | Thin |
| 40 | AI engineering | Evaluate retrieval and answer support; Measure AI behavior in production · DSA lane: Sliding window maximum with a monotonic deque | Senior | yes (3 total, 2 in the main lesson) | 9 (9 answers ≥80 words) | A small eval sheet. No offline/online eval split a senior panel expects. | Thin |
| 41 | AI engineering | Tool calling and authorization; MCP clients, servers and trust boundaries · DSA lane: Valid brackets with a stack | Senior | yes (3 total, 2 in the main lesson) | 11 (11 answers ≥80 words) | One read-only tool call. No agent loop, no LangChain4j. | Thin |
| 42 | AI engineering | Model input and output safeguards; Model timeouts, costs and fallback · DSA lane: Sliding-window rate limiter with a queue | Senior | yes (3 total, 2 in the main lesson) | 11 (11 answers ≥80 words) | Timeout, size limit, injection fixture. Cost math is light. | OK |
| 43 | AI engineering | Prompting, RAG and model customization · DSA lane: Top-k frequent with a min-heap | Mid | yes (2 total, 1 in the main lesson) | 8 (8 answers ≥80 words) | RAG versus fine-tune note. Shortest customization day. | Thin |
| 44 | System design, Low-level design | Seat Booking capstone architecture; Cross-instance invariant tests · DSA lane: Merge overlapping hold intervals | Senior | yes (2 total, 2 in the main lesson) | 9 (9 answers ≥80 words) | Booking capstone only. URL shortener, payments, chat, feed, autocomplete are not designed. | Thin |
| 45 | Low-level design, System design, AI engineering | Machine-coding interview practice; Project architecture walkthrough; Explain and demonstrate AI design decisions · DSA lane: LRU cache with a HashMap and a doubly linked list | Senior | yes (3 total, 2 in the main lesson) | 12 (12 answers ≥80 words) | Review and a mock. No STAR story and no "production incident" drill. | OK |
| 46 | Java | JVM diagnostics and memory; Virtual threads and resource limits · DSA lane: Deadlock detection: cycle in a wait-for graph | Senior | yes (3 total, 2 in the main lesson) | 9 (9 answers ≥80 words) | Thread dump and virtual threads. G1, ZGC, class loading, JIT and heap dumps are absent from learner text. | Thin |
| 47 | Spring Boot & backend, SQL and data | Spring proxies and cross-cutting concerns; JdbcTemplate and row mapping; Spring rollback and transaction propagation · DSA lane: Topological sort: bean creation order (Kahn’s algorithm) | Senior | yes (4 total, 3 in the main lesson) | 12 (12 answers ≥80 words) | Proxy, rollback, propagation. Bean lifecycle and auto-configuration are still not a lesson. | OK |
| 48 | Spring Boot & backend, System design | OAuth 2.0 and OIDC in Spring; Token audience, scope and ownership · DSA lane: Floor binary search: which signing key was active at time t | Senior | yes (3 total, 2 in the main lesson) | 9 (9 answers ≥80 words) | OAuth and OIDC claims. Sessions versus tokens and secret storage are thin. OWASP is named, not walked. | Thin |
| 49 | System design | Gateway, REST, GraphQL and gRPC; SSE, WebSockets and replay · DSA lane: Ring buffer for event replay | Senior | yes (3 total, 2 in the main lesson) | 9 (9 answers ≥80 words) | Gateway and SSE versus WebSocket. Service discovery is absent. | Thin |
| 50 | System design | Transactional outbox and idempotent consumer; Saga compensation and failure isolation · DSA lane: Union-find: group events into sagas | Senior | yes (3 total, 2 in the main lesson) | 9 (9 answers ≥80 words) | Outbox and saga compensation. DLQ and a second saga (payments) are not built. | Thin |
| 51 | System design | Release pipeline and deployment; Service level indicators and error budgets · DSA lane: Prefix sums for range counts and worst windows | Senior | yes (3 total, 2 in the main lesson) | 9 (9 answers ≥80 words) | SLI and a rollback path. Kubernetes, blue-green and AWS are not a lesson. | Thin |
| 52 | DSA in Java | Backtracking and valid pruning; Topological order and weighted paths · DSA lane: Weighted shortest paths: Dijkstra vs DAG relaxation | Mid | yes (2 total, 1 in the main lesson) | 6 (6 answers ≥80 words) | Backtracking and Dijkstra assumptions. Interview set is the old minimum of 6. | Thin |
| 53 | DSA in Java | Euclid’s GCD algorithm; Matrix rotation and rectangular dimensions; Subset sum and interval DP · DSA lane: Matrix rotation for square and rectangular grids | Senior | yes (3 total, 2 in the main lesson) | 9 (9 answers ≥80 words) | GCD, matrix rotation, subset sum. Interview set is 9, not 10 per topic. | Thin |
| 54 | AI engineering, Spring Boot & backend | Local and hosted Java model deployment; Grounding and independent booking checks; Demonstrate an end-to-end Java build · DSA lane: Running median with two heaps | Senior | yes (4 total, 3 in the main lesson) | 12 (12 answers ≥80 words) | Provider swap and booking safety. Strongest AI close, still one answer layer. | OK |
| 55 | DSA in Java | Union-Find and dynamic connectivity; Kruskal and minimum spanning forests · DSA lane: Kruskal and minimum spanning forests | Mid | yes (2 total, 1 in the main lesson) | 7 (6 answers ≥80 words) | Union-find and Kruskal. 6 of 7 answers are long. Not a senior graph-system design. | Thin |
| 56 | DSA in Java | Bit masks, signed parity and XOR; Binary, octal and hexadecimal conversions; Primality and the square-root bound; Sieve of Eratosthenes; Euclidean GCD and LCM folds · DSA lane: Number bases: parse, format and round-trip | Mid | yes (1 total, 1 in the main lesson) | 15 (6 answers ≥80 words) | Bits, bases, primes, sieve, LCM. 15 questions but only 6 answers are ≥80 words. | Thin |

Main-lesson interview prompts: **518**. Topic titles scheduled on days: **122** unique, **122** slots. Prompt-library entries: **0** (page not built).

Days whose main lesson has **no** `public static void main` (a program may still exist on the DSA lane): 4, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25.

## Checklist gaps

A "named" item appears in learner-facing text. A "taught" item has a day whose lab is that item. "Absent" means the term is not in learner-facing text.

### Java core

Taught, Mid: OOP and encapsulation (day 1), equals/hashCode and HashMap (day 4), generics and streams (day 6), exceptions (day 5), immutability as a key rule (day 4). ConcurrentHashMap appears in learner text (27 hits, mostly later notes), not as its own day. **Absent as a lesson:** `record`, sealed classes. The word "record" is common English in the notes, which is why a raw count is not evidence.

### JVM

Taught, Thin: thread stacks (day 7), thread dump, `jcmd`, virtual threads and a bounded fan-out (day 46), a few `OutOfMemoryError` mentions. **Absent from learner text:** G1, ZGC, heap dump, `jmap`. Class loading and JIT are mentioned twice, not taught.

### Concurrency

Taught: races (day 2), volatile and a shared monitor, happens-before on that monitor (day 3), executors (day 7), virtual threads (day 46), a wait-for-graph deadlock lane (day 46). CompletableFuture appears (8 hits), not as a day. No structured-concurrency lab.

### Spring Boot

Taught: constructor injection (day 9), `@Transactional` proxy, rollback and propagation (day 47), some Actuator and Testcontainers mentions. **Not a lesson:** bean lifecycle, auto-configuration (one hit), AOP (a handful of hits), profiles (`@Profile` is not a lesson). Slice tests (`@WebMvcTest`, `@DataJpaTest`) are not a day.

### REST and API design

Taught: method semantics, 201 versus 409, validation, idempotency keys (days 10, 11, 20). **Thin or absent:** pagination (6 hits, not a day), API versioning (2 hits), RFC 9457 / `application/problem+json` (1 hit in `late-depth.js`). No error-format lab.

### Security

Taught: authorization regression (day 33), OAuth 2.0 / OIDC resource server and audience (day 48). JWT, OWASP and secrets are named in notes. **Thin:** sessions versus tokens, a full OWASP Top 10 pass, where secrets live in production.

### Databases

Taught: constraints, JDBC, commit/rollback, conditional UPDATE, pessimistic versus optimistic locking, indexes and EXPLAIN, JPA and N+1, replication and partitioning (days 12–16, 21). **Absent:** dirty checking. Flyway/Liquibase and NoSQL are named, not labs. No MongoDB.

### Messaging

Taught: Kafka partitions, consumer groups, offsets, duplicate consumption, transactional outbox, saga compensation (days 23, 50). Exactly-once is discussed as a limit. **Thin:** DLQ (5 hits, not a day).

### Caching

Taught: cache-aside, TTL, eviction, stale reads, LRU (days 22, 29). **Thin:** stampede (3 hits), `Cache-Control` (4 hits), CDN (3 hits). No HTTP caching or CDN lesson.

### System design

Taught on the booking lab: two instances, estimates, replication, sharding, load, percentiles, consistency during a partition, timeouts, rate limiting, circuit breaker named, CAP, a little PACELC (days 17–25, 51). **Not designed as their own systems:** URL shortener (2 hits), BookMyShow (0), WhatsApp or chat (0), news feed (0), notification system as a design (the word is mostly the study reminder), payment system as a full design (payments appear inside the saga notes), search autocomplete (not a design), file storage (not a design).

### LLD

Taught: invariants, SOLID, a little UML, LRU, expense-split code exists under `notes/java-examples/ExpenseSplit.java`. **Absent as lessons:** parking lot (1 hit), elevator (0), vending machine (0). Design patterns are examples (Strategy, Adapter), not a catalogue.

### Microservices

Taught: gateway boundary (day 49), outbox and saga (day 50). **Absent:** service discovery. Resilience is timeouts and a named circuit breaker, not Resilience4j.

### DevOps

Taught: a container image and a rollback path (days 34, 51), canary as a small Java gate. Docker is in videos and notes. **Thin:** Kubernetes (9 hits, not a lesson), CI/CD as a design, AWS. **Absent:** blue-green.

### AI / LLM for a Java backend

Taught across days 35–43 and 54: tokens, prompts, structured output, a ChatClient port, embeddings, RAG with cite-or-refuse, a small eval, tool calling, MCP, timeout and a poisoned document, RAG versus fine-tune, local versus hosted. Spring AI is the stack. **Absent:** LangChain4j. **Thin:** agents as a loop, vector database operations, a cost and latency model a senior can calculate, hallucination control beyond the cite-or-refuse lab.

### Behavioural

**Absent.** No STAR lesson, no "tell me about a production incident", no project deep-dive worksheet. Day 45 is a technical mock on the booking lab.

## What is still open

- Phase 2 Index page (search, subject filter, not-studied / studied / revised). `topic-index.js` is a title map, not that page.
- Phase 2 topic-page shape, per topic: why it matters, simple then senior, diagram, Java 21 program with expected output, production failures, trade-off table, at least 10 questions with a 30-second answer, a senior answer, follow-ups and red flags, 5–8 revision bullets. My notes already exist; do not replace that box.
- Phase 2 prompt library (`prompts.js`, copy button, four mock-interview prompts, no API keys).
- Phase 3 bonus modules after day 56 for every gap above. Do not renumber days 1–56 or change IDs.
- This audit did not merge, and did not change learner progress.

## Checks

- Executed here: `node checks/content-audit.mjs 1 56` → 56/56 meet the **old** standard, exit 0.
- Not a claim that the new senior packet exists. It does not.
- Browser: not run. This PR adds one markdown file and does not change the app.
- CI on the PR is the check that still has to go green after the branch is pushed.
