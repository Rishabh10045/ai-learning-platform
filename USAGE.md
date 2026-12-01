# How to use Study Desk (interview-ready version)

This guide is for Deepak. It covers what is new, how to study with it every night, and where your progress is saved.

> Status: these features are on the branch `study-desk/p0-interview-ready` (draft PR #37). They go live on https://rishabh10045.github.io/ai-learning-platform/ only after you say "live" and the PR is merged.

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
- Expect small numbers in the first weeks. There are 830 recall questions on 83 topic pages so far, and the score grows as you grade more. Watch your weakest subject and give it more time.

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
