# Changelog

Live site: https://rishabh10045.github.io/ai-learning-platform/ (GitHub Pages, `main` root).
Newest release first. Times are IST. Every release keeps the progress key `ai-learning-platform.study-desk.v1` and existing lesson IDs, unless an entry says otherwise.

## Unreleased
- 2026-12-01, PR #40 `study-desk/gaps-fill`: every gap from the 1 Dec topic audit is filled.
  - 37 new Index rows (all `days: []`, so no 56-day session was invented) and 38 new topic pages: 196 pages, 1,960 questions, 12 subjects. `llm-basics` now has a page, so no row shows Coming.
  - New pages: SQL query writing (6), core Java (6), Spring (5, incl. WebFlux and HTTP clients/Spring Cloud), MCP, Fork/Join, LLD machine coding (6), HLD cases (5), Tries, Union-Find, and the new DevOps & Cloud subject (5).
  - Depth: Java models on 10 more concurrency pages, longer explanations on thin concurrency/Java/HLD/LLD pages, lld-oop/solid/uml questions in basic/mid/senior/scenario order, 139 short follow-ups rewritten, duplicate questions reworded.
  - My Plan grows from 70 to 84 days. Days 1–70 keep their numbers and dates (new pages were appended to days of the matching week), so saved ticks keep pointing at the same days; weeks 11–12 were added at the end.
  - Checks: SQL, Java, DevOps, question-dedupe, oEmbed fixtures for 3 legacy course videos, runnable HLD demos; storage key `ai-learning-platform.study-desk.v1` and the server allowlist are unchanged.
- 2026-12-01, branch `study-desk/simple-ui` (draft, not live): simpler layout for the root app.
  - Only 4 main tabs: Home, My Plan, Practice (Due today + Mock interview as sub-tabs) and Library (subject cards). On phones they are a bottom tab bar.
  - Every secondary page moved into a More menu: Index & search, AI Tutor Prompts, Course (56-day sessions), Today's course session (`#course-today`, the older session-based Today), Calendar, Activity & XP, Reminders, Account, and the lesson search drawer. All old hash routes still open.
  - Home: greeting, streak, one motivation line, one "Start Day N" button from My Plan, a 4-step checklist and small Due today / readiness numbers.
  - Library: one card per subject with pages, questions, progress and Start/Continue; `#library/<subject>` lists its topics. A page counts as done when all its questions are graded (from the existing `recall` data; nothing new is stored).
  - Topic pages read like a lesson: breadcrumb, progress, a sticky Read → Recall → Code → Done step bar, and Previous / Next buttons.
  - Light theme by default with one indigo accent. The fixture previews (`ui/index.html`, `ui/preview.html`) keep the older sidebar layout.
  - New `checks/ui-nav-browser.mjs` in CI; plan, mock, recall and day1 browser checks now read the new tabs.
- 2026-11-23 15:00, merge `80e06db` (PR #29):
  - Every quiz question and concept check on all 56 days now has four options. 56 scenario questions and 30 concept checks each got a fourth option. Correct answers, question IDs, pass marks and saved scores are unchanged. Option order on screen may differ, and `assessmentVersion` is now 6.
  - The Days 2–4 practice notes are now in English.
  - `content-audit` now fails on any question with fewer than four options.
- Days 4–25 meet the content standard, so all 56 days now do. Each day gets a 30-minute DSA practice lane with runnable Java (hash lookups, two pointers, binary search, merging, Kadane, stacks, partitioning, heaps, prefix sums, sliding windows, ordered maps, consistent hashing, LRU vs LFU, Kafka-style dedup, least-loaded routing, quorums). Each day also gets fuller interview answers, 4-option quiz questions with explanations, two extra quiz questions, and stretch plans for the weekends. Longer notes are added to topics that were short.
- Days 28–33 meet the content standard: sorting, linked lists and stacks; LRU cache, machine-coding a thread-safe cache, and queues; recursion, top-k heaps and binary search trees; BFS and DFS with Dijkstra; greedy intervals and weighted-interval DP; and object-level authorization with security regression tests. There are 17 new Java programs, all run in CI. New DSA lanes include queues, BST validation, Dijkstra, weighted-interval DP and union-find. Sat 19 Dec and Sun 20 Dec get 4h 30m stretch plans.
- Fix: on Days 2 and 3, the first AI-coach interview question showed the DSA recall prompt above the main lesson’s model answer. The question now matches its answer.
- Days 34–40 meet the content standard: packaging and health probes, bounded metric labels, how LLMs are trained and run, model choice, prompts and structured-output validation, a Java model adapter, embeddings and hybrid retrieval, grounded RAG, and evaluation and production metrics. There are 20 new Java programs, all run in CI. New DSA lanes: monotonic stack, heaps, grid BFS, linked lists, tries, rotated binary search and sliding-window maximum. Sat 26 Dec and Sun 27 Dec get 4h 30m stretch plans. Day 39 keeps Codex's RAG packet, with runnable Java and fuller answers added.
- Days 41–43 meet the content standard: tool calling and MCP, AI security, latency and cost, and when to customize a model. Each day has topic packets with runnable Java (ToolGate, McpDispatch, OutputGuard, BudgetedCall, StaleKnowledge), a 30-minute DSA lane (valid brackets, sliding-window limiter, top-k with a heap), 4-option self-checks with 2 extra questions, fuller interview answers, and 4h 30m stretch plans for Sat 2 Jan and Sun 3 Jan.
- Days 44–50 meet the content standard: Seat Booking capstone; review and interview; JVM diagnostics and virtual threads; Spring proxies, JdbcTemplate and propagation; OAuth 2.0/OIDC and object-level authorization; API gateways and SSE replay; and outbox, sagas and idempotent consumers. There are 21 new Java programs, all run in CI. New DSA lanes: merge intervals, LRU cache, deadlock-cycle DFS, topological sort, floor binary search, ring buffer and union-find. Sat 9 Jan and Sun 10 Jan get 4h 30m stretch plans. `assessmentVersion` is now 5.
- Days 51–56 meet the content standard, so all of Days 41–56 now do: SLOs and canary gates; backtracking and weighted shortest paths; Euclid, matrix rotation and deeper DP; local vs hosted model choice, a grounding gate and an end-to-end smoke run; Kruskal and minimum spanning forests; and bits, bases and primes with fuller interview answers. There are 13 new Java programs, all run in CI. New DSA lanes: prefix sums, Dijkstra vs DAG relaxation, matrix rotation, two-heap running median, Kruskal and number bases. Days 55–56 get MIT OpenCourseWare videos (minimum spanning trees; number theory). Sat 16 Jan gets a 4h 30m stretch plan.
- Corrections from Codex's ledger. Day 53: `EuclidGcd.java` uses `Math.absExact`, so `gcd(Long.MIN_VALUE, 0)` and `lcm(Long.MIN_VALUE, 1)` throw instead of returning a negative number, and the notes explain why. Day 49: the API lesson no longer calls REST "cacheable" in general. It explains the RFC 9111 conditions (method, status, Cache-Control, validators, Authorization) and contrasts a public catalog with ETag/304 against a private `no-store` booking response.
- Release QA (Phase 7): every view passes at 1366, 390 and 320 px; profiles saved by all 9 earlier releases load with nothing lost; two tabs stay in step; axe WCAG 2.1 AA finds no contrast issues in light or dark mode. Report: `collab/qa/release-qa-2026-11-23.md`.
- Fix: a session finished on a date that an older build wrongly marked as a day off now counts for that date in the calendar.
- Accessibility: wide Java code blocks can be focused and scrolled with the keyboard.
- Fix: on phones (≤ 480 px) the calendar showed "Sessio n 1" broken mid-word. Each row now shows the date and status on one line and the session title at full width below.
- Today now shows **Due revisions**. Each finished session comes back 1, 3 and 7 days later, with a different recall question each time and +10 XP for each one done. The +1 review also counts when the next session’s quick-revision block is ticked.
- Today’s tasks: optional topic packets and stretch work are listed separately, under "Optional". Finishing tonight’s core session now completes the ring and stops reminders.
- Badges match the real course. The one-lesson warm-up no longer counts as "Subject cleared". The module-test badge is hidden because the course has no module tests. New badges: First week done (7 sessions), Halfway there, Course complete and Memory keeper (10 spaced revisions).
- Fix: marking a future date unavailable on its day page marked **today** instead. The chosen date is now saved.
- CI: GitHub Actions runs every test suite on each pull request and on each push to `main` (`.github/workflows/ci.yml`, `ci/run-all.sh`).
- New checks: `ui/checks/upgrade.test.mjs` loads a learner profile written by the `0203934` release and checks that it survives. `checks/java-examples.mjs` compiles and runs every Java program shown in a lesson on JDK 21 and compares its expected output.
- Fix: on narrow phones (320 px) with wide fonts, long code words in practice text pushed the page sideways. They now wrap.
- Fix: the Day 1 warm-up concept check appeared twice. It now appears once.
- `main` is protected. Changes land through pull requests, and the CI check must pass first. See `RELEASING.md`.

## 2026-11-22 23:14 · `9f992de` · 56-day curriculum (PR #5, PR #7)
- The plan now has 56 sessions. Day 56 is new: bits, number bases, primes, sieve, and GCD/LCM in Java.
- Days 1–25 and 56 have dedicated topic packets (59 of 122 indexed topics).
- Days 7–25 have more depth. Java string identity and the HLD scaling audit were added.
- Fix: a lesson with several topic packets showed only the first one. Every packet now has its own heading and notes (PR #7).
- Upgrade check: a profile saved by `0203934` loads unchanged, and the Day 1–55 lesson IDs are identical.

## 2026-11-22 12:15 · `0203934` · Study Desk v2 on the root URL (PR #3, #4, #6)
- The root page runs Study Desk v2 with the real curriculum and keeps Codex's storage key and account API.
- Day 1 (Sunday, 6h 30m: 2h core plus 4h 30m stretch), Day 2 and Day 3 have full depth: notes, runnable Java, videos, 4-option quizzes and DSA lanes.
- Engagement: XP, levels, streak, daily and weekly challenges, badges and activity log. Email reminders are not wired yet.

## 2026-11-21 · `4c50a17` · first Study Desk UI (PR #1, #2)
- Presentation layer on fixtures, dated session plan and coverage check page.
