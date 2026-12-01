# How to use Study Desk (interview-ready version)

This guide is for Deepak. It covers what is new, how to study with it every night, and where your progress is saved.

> Status: sections 1–9 went live with PR #37 and sections 10–13 (timed mock interview, the rest of Java + Spring, Kafka, Redis, Resilience & Observability, the LLM pages, DSA Patterns and My Plan) with PR #38, on https://rishabh10045.github.io/ai-learning-platform/.

## 1. Start every night on Today
Open the app. The **Today** page now starts with a **Start here** card:
- **A motivation line** that changes each day.
- **Your streak**: how many days in a row you studied. A day counts if you started or finished a session, or graded at least one recall question. The streak is saved with your progress.
- **Tonight's plan** in 4 steps:
  1. **10 min revision**: the questions in Due today.
  2. **New topic**: tonight's session from the 56-day plan, plus one topic page from the subject where your readiness is lowest.
  3. **Code**: the practice and DSA blocks, and the topic's Java 21 example when it has one.
  4. **Speak 4 questions**: open the topic in Recall mode and answer 4 questions out loud.
- **Notebook prompt**: what to write by hand tonight. For example: explain the topic in 5–6 lines, draw its diagram from memory, write 3 trade-offs, and write the 30-second answer to Q1.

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

## 4. Due today (sidebar link "Due today (N)")
- It lists every question whose revision day is today or earlier, from all subjects.
- Answer each one out loud, reveal it, and grade it. It then drops off the list until its next date.
- If nothing is due, the page suggests **3 new questions** from your weakest subject.
- Aim for about 10 minutes, roughly 8–10 questions. Do not skip Due today: it is what turns reading into memory.

## 5. Interview readiness score
You can see it on **Due today** and at the top of the **Index**.
- It is based only on recall grades, not on pages you opened.
- Per question: Got it = 1, Partly = ½, Missed = 0, never recalled = 0. A Got it that you leave overdue for a long time counts as ½, because memory fades.
- It is shown per subject (LLD, HLD, Concurrency, Interview & Project Story, SQL & Databases…) as a percentage, with graded, Got it, Partly, Missed and Due counts.
- Expect small numbers in the first weeks. With the P1 branch there are 1,500 recall questions on 150 topic pages, and the score grows as you grade more. Watch your weakest subject and give it more time.

## 6. New subjects
- **Interview & Project Story** (7 pages, 70 questions): 60-second and 2-minute self-intro, explaining your project, 8 STAR story templates (production incident, ownership, deadline, performance fix, conflict, failure, mentoring, design decision), why switch / why this company, salary and notice period, and questions to ask the interviewer.
  - The **[brackets]** are where your real facts go.
  - The Seat Booking examples are only examples. Write your own versions in your notebook and practise them out loud.
- **SQL & Databases** (5 pages, 50 questions, 5 runnable Java 21 programs): indexes, isolation and MVCC, locking and deadlocks, keyset pagination, and connection pools.
- **Java + Spring pages** (4 pages, 40 questions, 4 runnable Java 21 programs) on rows that were already in the Java subject: HashMap and ConcurrentHashMap internals, equals and hashCode, @Transactional pitfalls, and N+1 queries. Their day links (Day 4, 16 and 47) are unchanged.
- Also new on this branch: all **18 LLD pages** and **22 Concurrency pages**.

## 7. AI Tutor Prompts (sidebar link)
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
| 9:00–9:10 | **Due today**: answer out loud, reveal, grade. |
| 9:10–9:55 | **New topic**: tonight's session or the suggested topic page in **Read mode**. Run its Java example. |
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

## 10. Timed mock interview (sidebar link "Mock interview ⏱")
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
- **LLM in Java (GenAI)** (16 pages, 160 questions) on the existing **LLM** rows, so their days stay the same. Spring AI & RAG: Spring AI (ChatClient and advisors), RAG with chunking, embeddings, vector databases, tool calling, structured output, evaluation, and guardrails; API names follow Spring AI 2.1 (released 20 Nov 2026). Also: tokens and the context window, temperature and sampling, prompt engineering, agents, cost and latency, LangChain4j (1.24.1, 27 Nov 2026), RAG chatbot design and support assistant design. The Java programs are small simulations that run without an API key. LLM basics has no full page yet; its link opens the summary and the Day 35 session.
- New subjects in the Index show **Coming** because they are not in the 56-day plan. Open them from the Index or from **My Plan** any time.

## 12. DSA Patterns (about 150 LeetCode problems)
- 14 pattern pages: two pointers, sliding window, prefix sums and hashing, binary search, stacks, heaps, intervals, linked lists, trees, graphs, backtracking, DP 1D, DP 2D and greedy.
- Each page has a **Java 21 template** that solves 3–5 real LeetCode problems on their sample inputs, and a **Practice problems** card with 11–12 free **Medium** problems (158 in total). Every problem was checked on LeetCode.
- How to use it: read the page, type the template from memory once, then solve 2 practice problems a night from the same pattern. If you are stuck for 25 minutes, read the template again, not a solution.

## 13. My Plan (sidebar link "My Plan ✓")
A 70-day, 10-week plan made for your evenings, starting **Tue 1 Dec 2026**: weekdays 9–11 PM IST (about 2 hours), Saturday and Sunday about 6.5 hours. The **Start here** card on Today also shows a link to your current plan-day.
- **Up next** shows one plan-day: 10 minutes of Due today, the new topic pages (each a link), a code task, and 3–4 questions to speak in Recall mode. Weekends add DSA practice, a **timed mock interview** (one every week), and from week 6 **applying** to jobs.
- **Weeks**: 1–2 self-intro, STAR stories and core Java (plus concurrency); 3–4 Spring in depth; 5 SQL, Kafka, Redis and resilience; 6–7 LLD and HLD, and start applying; 8–10 a Spring AI RAG project, the remaining DSA patterns, revision and mocks. Every topic in the Index appears at least once.
- **Tick** "Mark Day N done" when you finish. The plan moves forward **only when you tick**, never by the calendar. If you miss an evening, the same day waits for you, with a small note saying how many days behind the suggested date you are. That is fine.
- You can untick a day, or tick a later day early. Ticks are saved inside the same progress (`ai-learning-platform.study-desk.v1`); older progress loads with no days ticked.
- One row, LLM basics, still has no full page. Its link opens a short page with the topic summary and the Day 35 session that covers it. Use that session and the official docs that night.
