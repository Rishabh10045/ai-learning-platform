# How to use Study Desk (interview-ready version)

This guide is for Deepak. It covers what is new, how to study with it every night, and where your progress is saved.

> Status: the simple 4-tab layout (sections 0, 1 and 1a) is on the branch `study-desk/simple-ui` and goes live only after Deepak approves it. Sections 2–9 went live with PR #37 and sections 10–13 (timed mock interview, the rest of Java + Spring, Kafka, Redis, Resilience & Observability, the LLM pages, DSA Patterns and My Plan) with PR #38, on https://rishabh10045.github.io/ai-learning-platform/.

## 0. Finding your way: 4 tabs and More
The app has only **4 main tabs**. On a laptop they sit in the top bar. On a phone they are a bar at the bottom of the screen.

| Tab | What it is for |
|---|---|
| **Home** | Tonight in one screen: your streak, one motivation line, one big **Start Day N** button, and the 4 steps for tonight. |
| **My Plan** | The 84-day plan. Tick a day when you finish it. |
| **Practice** | **Due today** (spaced revision) and **Mock interview**, as two sub-tabs at the top. The small number on the tab is how many questions are due. |
| **Library** | All 12 subjects as cards. Open a card to see its topic list; **Start / Continue** takes you to the next unfinished page. |

Everything else is in the **More** menu (top right): **Index & search** (every topic on one page), **AI Tutor Prompts**, **Course (56-day sessions)**, **Today's course session**, **Calendar**, **Activity & XP**, **Reminders**, **Account**, and **Find a lesson or session** (opens the old lesson list with search). Nothing was removed, and old links such as `#topic/java-hashmap`, `#plan`, `#revise`, `#mock` and `#prompts` still open the same pages.

## 1. Start every night on Home
Open the app. **Home** shows only what you need tonight:
- **A greeting, your streak and a motivation line** that changes each day. A day counts for the streak if you started or finished a session, or graded at least one recall question. The streak is saved with your progress.
- **One big button: "Start Day N: …"**. It names tonight's My Plan topics and opens My Plan on that day.
- **Due today, Interview readiness and Plan days done**: three small numbers. Tap Due today or readiness to open Practice.
- **Tonight's 4 steps**:
  1. **Revise due**: 10 minutes of the questions in Due today.
  2. **Learn**: today's My Plan topic page. Read it, then draw the diagram and 3 trade-offs in your notebook.
  3. **Code**: type and run the topic's Java 21 example.
  4. **Speak**: open the topic in Recall mode and answer 4 questions out loud.
- **Notebook prompt** (tap to open): what to write by hand tonight. For example: explain the topic in 5–6 lines, draw its diagram from memory, write 3 trade-offs, and write the 30-second answer to Q1.

The older session-based Today page (Session N of 56, day off, minutes, XP tasks) is still there: **More → Today's course session**.

## 1a. A topic page is a lesson
Every topic page now looks like a course lesson:
- A **breadcrumb** at the top (Library › Subject › Topic) to go back.
- A **progress line**: which page of the subject this is, and how many of its 10 questions you have graded.
- A **step bar** that stays at the top while you scroll: **1 Read → 2 Recall → 3 Code → 4 Done**. Tap a step to jump there. **Recall** switches the questions to Recall mode. **Done** gets a tick when all 10 questions are graded; that also marks the page done on its Library card.
- **Previous / Next** buttons at the bottom take you to the neighbouring topic.

## 2. Read mode and Recall mode (on every topic page)
At the top of **Interview questions** there are two buttons:
- **Read mode** (the default). All answers start closed. Open one when you want to study it. The first time you see a topic, use this mode.
- **Recall mode**. This is how you test yourself. For each question:
  1. Read the question.
  2. **Say the answer out loud first**, as you would in an interview.
  3. Type 1–2 lines from memory in the box. These lines are only for you and are not saved.
  4. Press **Reveal answer**. Compare your answer with the 30-second answer, the senior answer, the follow-ups and the "Do not say" line.
  5. Grade yourself honestly:
     - **Got it**: you said the main points clearly, without peeking.
     - **Partly**: you had the idea but missed something important, or it was messy.
     - **Missed**: you could not answer, or you got it wrong.

Each question shows a badge with your last grade and when it comes back next.

## 3. How revision is scheduled (spaced repetition)
Every graded question comes back on a set day:
- The first grade brings it back in **+1 day**.
- **Got it** moves it up one step: +1 → +3 → +7 → +21 days. After that it stays at +21.
- **Partly** keeps the same gap.
- **Missed** brings it back **tomorrow** (+1).

So the questions you know well come back less often, and your weak ones keep coming back until they stick.

## 4. Due today (Practice tab → Due today)
- It lists every question whose revision day is today or earlier, from all subjects.
- Answer each one out loud, reveal it, and grade it. It then drops off the list until its next date.
- If nothing is due, the page suggests **3 new questions** from your weakest subject.
- Aim for about 10 minutes, roughly 8–10 questions. Do not skip Due today: it is what turns reading into memory.

## 5. Interview readiness score
You can see it on **Due today** and at the top of the **Index**.
- It is based only on recall grades, not on pages you opened.
- Per question: Got it = 1, Partly = ½, Missed = 0, never recalled = 0. A Got it that you leave overdue for a long time counts as ½, because memory fades.
- It is shown per subject (LLD, HLD, Concurrency, Interview & Project Story, SQL & Databases…) as a percentage, with graded, Got it, Partly, Missed and Due counts.
- Expect small numbers in the first weeks. There are now 1,960 recall questions on 196 topic pages, and the score grows as you grade more. Watch your weakest subject and give it more time.

## 6. New subjects
- **Interview & Project Story** (7 pages, 70 questions): 60-second and 2-minute self-intro, explaining your project, 8 STAR story templates (production incident, ownership, deadline, performance fix, conflict, failure, mentoring, design decision), why switch / why this company, salary and notice period, and questions to ask the interviewer.
  - The **[brackets]** are where your real facts go.
  - The Seat Booking examples are only examples. Write your own versions in your notebook and practise them out loud.
- **SQL & Databases** (5 pages, 50 questions, 5 runnable Java 21 programs): indexes, isolation and MVCC, locking and deadlocks, keyset pagination, and connection pools.
- **Java + Spring pages** (4 pages, 40 questions, 4 runnable Java 21 programs) on rows that were already in the Java subject: HashMap and ConcurrentHashMap internals, equals and hashCode, @Transactional pitfalls, and N+1 queries. Their day links (Day 4, 16 and 47) are unchanged.
- Also new on this branch: all **18 LLD pages** and **22 Concurrency pages**.

## 7. AI Tutor Prompts (More → AI Tutor Prompts)
- These are copy-paste prompts for **free ChatGPT or free Grok**. Nothing is sent from the app.
- Type a topic once and every prompt fills it in. The prompts are:
  - **Master tutor**: 8 fixed steps, one question at a time, Hinglish + English, with anti-drift rules.
  - Explain simply
  - Mock interview with scoring
  - LLD machine coding review
  - STAR story coach
  - Revision quiz
  - Code review of your Java
- Every topic page also has a **Copy tutor prompt** button for that topic.
- If the AI drifts off topic, type **anchor**.
- Use a new chat for each topic.
- All the prompts are also in `AI-PROMPTS.md`.

## 8. Suggested 9–11 PM routine (weekdays)
| Time | What to do |
|---|---|
| 9:00–9:10 | **Practice → Due today**: answer out loud, reveal, grade. |
| 9:10–9:55 | **Home → Start Day N**, then the Learn topic page in **Read mode** (step 1 of the step bar). Run its Java example. |
| 9:55–10:25 | **Code**: the practice and DSA blocks of the session. |
| 10:25–10:40 | **Recall mode** on the same topic: speak 4 questions and grade them honestly. |
| 10:40–10:55 | **Notebook prompt** by hand: explanation, diagram, 3 trade-offs. |
| 10:55–11:00 | Done. Check that the streak shows "today counted". Sleep on time. |

**Weekends:**
- Practise one STAR story out loud (record it on your phone).
- Do one mock interview with the Mock interview prompt.
- Recall a whole page of your weakest subject.

## 9. Your progress is safe
- Everything is saved in the same place as before, the browser key `ai-learning-platform.study-desk.v1`, or your study account if you sign in.
- Your old progress (sessions, notes, quiz scores) loads exactly as before. This was tested.
- Recall grades and the streak are simply added next to it.

## 10. Timed mock interview (Practice tab → Mock interview)
Use it once or twice a week, after you have studied a few pages, to practise answering under time pressure.
1. **Set up**: tick the subjects you want (none ticked means all), then choose:
   - **Level**: All levels, Basic, Mid, Senior or Scenario.
   - **Questions**: 5, 8, 10 or 15.
   - **Time per question**: 1, 2, 3 or 5 minutes.
2. Press **Start mock interview**. The app picks questions you missed or graded Partly first, then ones you never graded, and at most two from the same page.
3. For each question, **answer out loud** before the timer runs out. You can type a few lines; they are not saved.
4. Press **Reveal answer**, compare, and grade yourself **Got it / Partly / Missed**. These are the same recall grades as everywhere else, so they update Due today and your readiness score.
5. At the end you see a **summary**: Got it, Partly and Missed counts, and the **topics to revise**, each linking to its page.
- **Past mock interviews** lists your last 30 sessions. Only the summary is saved, inside the same progress (`ai-learning-platform.study-desk.v1`).
- Tip: on weekends, do 10 Senior + Scenario questions at 3 minutes each, which feels close to a real round.

## 11. More topic pages (P1)
Every page has the same layout as before: why interviewers ask it, 3 sections, a 1-minute visual summary, a diagram, a runnable Java 21 program with its expected output, mistakes, production failures, trade-offs, **10 interview questions** (2 basic, 2 mid, 3 senior, 3 scenario, each with at least 2 follow-ups), quick revision, a deep-learn prompt and sources.
- **Java + Spring**: all 34 Java rows now have pages (340 questions), 30 more than before. Their day links are unchanged.
- **Kafka & Messaging** (5 pages, 50 questions): core model, delivery guarantees, ordering and partitions, the outbox pattern, Spring for Apache Kafka.
- **Redis & Caching** (5 pages, 50 questions): data structures, cache patterns and stampedes, Spring Cache with Redis, locks and counters, persistence, eviction and Cluster.
- **Resilience & Observability** (5 pages, 50 questions): timeouts and retries, circuit breakers and bulkheads, metrics and logs, distributed tracing, SLOs and incident response.
- **LLM in Java (GenAI)** (16 pages, 160 questions) on the existing **LLM** rows, so their days stay the same. Spring AI & RAG: Spring AI (ChatClient and advisors), RAG with chunking, embeddings, vector databases, tool calling, structured output, evaluation, and guardrails; API names follow Spring AI 2.1 (released 20 Nov 2026). Also: tokens and the context window, temperature and sampling, prompt engineering, agents, cost and latency, LangChain4j (1.24.1, 27 Nov 2026), RAG chatbot design and support assistant design. The Java programs are small simulations that run without an API key.
- New subjects and pages show **Not in the 56-day plan** because the old 56-session course does not teach them. That is expected: every one of them is in **My Plan**. Open them from Library, the Index or My Plan.

## 12. DSA Patterns (about 150 LeetCode problems)
- 14 pattern pages: two pointers, sliding window, prefix sums and hashing, binary search, stacks, heaps, intervals, linked lists, trees, graphs, backtracking, DP 1D, DP 2D and greedy.
- Each page has a **Java 21 template** that solves 3–5 real LeetCode problems on their sample inputs, and a **Practice problems** card with 11–12 free **Medium** problems (158 in total). Every problem was checked on LeetCode.
- How to use it: read the page, type the template from memory once, then solve 2 practice problems a night from the same pattern. If you are stuck for 25 minutes, read the template again, not a solution.

## 13. My Plan (My Plan tab)
An 84-day, 12-week plan made for your evenings, starting **Tue 1 Dec 2026**: weekdays 9–11 PM IST (about 2 hours), Saturday and Sunday about 6.5 hours. The big **Start Day N** button on Home opens your current plan-day.
- **Up next** shows one plan-day: 10 minutes of Due today, the new topic pages (each a link), a code task, and 3–4 questions to speak in Recall mode. Weekends add DSA practice, a **timed mock interview** (one every week), and from week 6 **applying** to jobs.
- **Weeks**: 1–2 self-intro, STAR stories and core Java (plus concurrency); 3–4 Spring in depth; 5 SQL, Kafka, Redis and resilience; 6–7 LLD and HLD, and start applying; 8–10 a Spring AI RAG project, the remaining DSA patterns, revision and mocks; 11 DevOps & Cloud and the new LLD machine-coding problems; 12 the new HLD case studies and a final mock week. The new SQL, core Java and Spring pages sit inside weeks 1–5 next to their subjects. Every topic in the Index appears at least once.
- **Tick** "Mark Day N done" when you finish. The plan moves forward **only when you tick**, never by the calendar. If you miss an evening, the same day waits for you, with a small note saying how many days behind the suggested date you are. That is fine.
- You can untick a day, or tick a later day early. Ticks are saved inside the same progress (`ai-learning-platform.study-desk.v1`); older progress loads with no days ticked.
- Progress saved with the old 70-day plan keeps every tick: days 1–70 keep their numbers and dates, and weeks 11–12 were added at the end. Some earlier days gained one or two new pages; if you had already ticked such a day, open the new page from Library when you have time.

## 14. Gap-fill pages (Dec 2026)
Every page has the full layout: 10 questions (2 basic, 2 mid, 3 senior, 3 scenario) with at least 2 follow-ups each.
- **SQL query writing** (6 pages): JOINs (inner, outer, semi, anti), GROUP BY and HAVING, subqueries and CTEs, window functions, classic interview queries (Nth highest salary, top N per group, duplicates, running totals) and SQL vs NoSQL (MongoDB, Cassandra, DynamoDB). Five pages have a **Runnable SQL lab** you can read and type into any database.
- **Core Java** (6 pages): String pool and `intern()`, `Optional`, fail-fast iterators and `ConcurrentModificationException`, ArrayList vs LinkedList, Comparable vs Comparator, functional interfaces and lambdas.
- **Spring** (5 pages): what `SpringApplication.run` does at startup, `@Scheduled` + ShedLock, Filter vs HandlerInterceptor vs AOP, WebFlux and reactive basics, RestClient/WebClient/Feign and Spring Cloud basics (LoadBalancer, discovery, Gateway, Config).
- **LLM**: the **LLM basics** page is now written, and a new **MCP** page follows the 2026-07-28 specification.
- **Concurrency**: a new Fork/Join page, runnable Java programs on 10 more pages, and deeper explanations on the 12 thinnest pages.
- **LLD** (6 new machine-coding problems): tic-tac-toe, ATM, food delivery, cab booking, pub-sub queue, key-value store with TTL.
- **HLD** (5 new case studies): YouTube/Netflix video streaming, unique ID generator (Snowflake), web crawler, Google Docs collaborative editing, flash sale.
- **DSA**: Tries and Union-Find pattern pages with 20 more free Medium LeetCode problems.
- **DevOps & Cloud** (new subject, 5 pages): Docker, Kubernetes, AWS core services, CI/CD and Git.
- 139 very short follow-up answers were rewritten as full answers, and repeated questions across pages were reworded.

