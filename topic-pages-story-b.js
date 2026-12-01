// Interview & Project Story, part B: eight STAR story templates (two pages, four stories each).
// Each story section gives the template, what interviewers check, and a worked example clearly marked as an example.
import { makePage, section, source } from './topic-pages-format-v2.js';

const star = source('MIT CAPD · The STAR method for behavioral interviews', 'https://capd.mit.edu/resources/the-star-method-for-behavioral-interviews/');
const muse = source('The Muse · The STAR interview method', 'https://www.themuse.com/advice/star-interview-method');
const amazon = source('Amazon · Leadership principles (behavioral interview reference)', 'https://www.amazon.jobs/content/en/our-workplace/leadership-principles');
const postmortem = source('Google SRE book · Postmortem culture', 'https://sre.google/sre-book/postmortem-culture/');
const atlassian = source('Atlassian · Incident postmortems', 'https://www.atlassian.com/incident-management/postmortem');
const adr = source('Architecture decision records (adr.github.io)', 'https://adr.github.io/');

export const storyPagesB = {
  'story-star-delivery': makePage('story-star-delivery', {
    title: 'STAR stories: incident, ownership, deadline, performance fix', kind: 'story',
    why: 'Hiring-manager rounds at product companies and GCCs are mostly behavioral: "Tell me about a production incident", "a time you took ownership", "a tight deadline", "a performance problem you fixed". They are checking whether you can be trusted with a production service. Four prepared STAR stories about delivery cover most of these questions, because one good story can answer several prompts.',
    visual: 'Draw four columns labelled S, T, A, R. Make the A column three times wider than the others and fill it with "I" verbs. Put one number in the R column and one lesson under it.',
    sections: [
      section('story-star-method', 'STAR in one minute, and the 60 percent rule',
        'Situation: the context in one or two sentences (system, team, when). Task: what you were responsible for, or the goal. Action: what you personally did, step by step, including decisions and trade-offs. Result: the measurable outcome and what you learned. Spend about 60 percent of the time on Action, because that is what the interviewer scores.',
        'A story should last 90 to 120 seconds when spoken. Prepare each one as five bullet points in your notebook, not a paragraph: one for S, one for T, two or three for A, one for R. Rehearse aloud; written stories always come out longer when spoken.',
        'Reuse stories across questions. A production incident story can also answer "a time you worked under pressure" and "a time you took ownership". Keep a small table: story name in rows, common prompts in columns, tick where it fits. Eight stories usually cover around 30 common prompts.'),
      section('story-star-incident', 'Story 1: production incident',
        'Template: S: "[System] in production, [time], users saw [symptom]." T: "I was on call / owned the service, so I had to restore it and find the cause." A: "I checked [dashboards, logs, traces], found [signal], mitigated with [rollback, feature flag, scaling], then found the root cause [cause]." R: "Service restored in [minutes], [impact avoided], and I wrote a postmortem with [action items, alert, test]."',
        'Interviewers check calm triage order (mitigate first, root-cause later), communication with stakeholders during the incident, and a blameless postmortem. Mention who you informed and how often you updated them.',
        'Worked example (Seat Booking, replace with your own): after a release, booking confirmations started timing out at the evening peak. I rolled back within 10 minutes, then found the new code held a database connection while calling the payment provider, exhausting the pool. I moved the provider call outside the transaction and added a pool-wait alert; peak p95 went back under 200 ms.'),
      section('story-star-ownership', 'Story 2: ownership beyond your ticket',
        'Template: S: "[Problem nobody owned, for example flaky deployments or a missing alert]." T: "It was not assigned to me, but it was hurting [team or users]." A: "I [investigated, proposed a fix, got agreement, implemented, documented]." R: "[Measurable improvement], and the team adopted [practice]."',
        'Interviewers check initiative with judgment: you did not go rogue, you aligned with your lead and finished the work. Show that you followed through until it was done, including documentation or handover.',
        'Worked example: our integration tests failed randomly about one run in five, so people re-ran pipelines instead of fixing them. I tracked the failures for a week, found two tests sharing a database row, isolated test data with unique ids, and the failure rate dropped to near zero, saving roughly an hour of pipeline time per day.'),
      section('story-star-deadline', 'Story 3: tight deadline',
        'Template: S: "[Feature] had to be live by [date] because of [business reason]." T: "I owned [part], and the estimate was [longer than the time available]." A: "I [split scope into must-have and later, agreed it with the product manager, removed risks early, parallelised work, communicated status daily]." R: "We shipped the must-have scope on time, [result], and delivered the rest [later]."',
        'Interviewers check prioritisation and communication, not heroics. Working all night is not the point; negotiating scope and flagging risk early is. Mention a trade-off you consciously accepted, such as a manual step automated in the next sprint.',
        'Worked example: a festival sale needed seat holds with expiry in two weeks. I proposed shipping holds with a scheduled cleanup job first and a delayed-queue version later, wrote the test plan on day one, and we released three days early, with the queue version following in the next sprint.'),
      section('story-star-performance', 'Story 4: performance fix',
        'Template: S: "[Endpoint or job] became slow: [metric before]." T: "I had to bring it within [target]." A: "I measured with [APM, EXPLAIN, profiler, thread dump], found [N+1 query, missing index, lock contention, GC pressure], tried [option], chose [fix] because [trade-off], verified with [load test]." R: "[Metric after], [business effect]."',
        'Interviewers check that you measured before changing anything, that you found a real root cause, and that you verified the result. Always give before and after numbers and the tool you used.',
        'Worked example: the seat-map endpoint took 1.2 s at p95. Tracing showed 60 queries per request from lazy loading. I replaced it with one join fetch query and added a composite index on (show_id, seat_no); p95 dropped to 140 ms in a 200-user load test, at the cost of a slightly larger index.')
    ],
    steps: ['Situation: system, team, when (1–2 lines)', 'Task: what I owned or the goal', 'Action: my steps, decisions and trade-offs (60% of time)', 'Result: number and business effect', 'Lesson: what I do differently now'],
    mistakes: [
      'Spending a minute on Situation and ten seconds on Action.',
      'Saying "we" throughout so your contribution is invisible.',
      'No measurable result, or a result with no baseline.',
      'Picking a story where the fix was someone else’s.',
      'Telling a hero story about working all night instead of a story about good decisions.'
    ],
    failures: [
      'The interviewer asks "what would you do differently?" and you have no answer, so the story sounds unreflective.',
      'An incident story reveals you skipped mitigation and debugged for an hour while users were down.',
      'Numbers change when the same story is retold in a later round.'
    ],
    tradeoffs: [
      ['One story for many prompts', 'Saves preparation and keeps stories deep.', 'When the same panel hears it twice.', 'Prepare eight stories and track which you have told to whom.'],
      ['Highly technical detail', 'Engineering managers and technical leads.', 'HR or non-technical panels.', 'Keep a technical layer ready and offer it: "Would you like the technical detail?"'],
      ['Admitting a mistake inside the story', 'When you show what you learned and changed.', 'When it is a careless repeated mistake.', 'Pick mistakes with a clear lesson and a process fix.']
    ],
    questions: [
      ['What is the STAR method?', 'Situation, Task, Action, Result: a structure for telling a work story with clear ownership and outcome.', 'I set the context in one or two sentences, say what I was responsible for, then spend most of the time on what I personally did and why. I finish with a measurable result and a lesson. It keeps me from rambling and makes my contribution clear.', 'Do not treat STAR as a script to recite; it is a skeleton.',
        ['How long should a STAR answer take?', 'About 90 to 120 seconds, with roughly 60 percent on Action.'],
        ['What if the story has no clear number?', 'Use a concrete observable result, for example zero repeat incidents in three months.']],
      ['Tell me about a production incident you handled.', 'I mitigated first, found the root cause, and closed it with a postmortem and an alert.', 'After a release, [symptom] hit users at peak, and I was on call for the service. I rolled back within [minutes], then traced the cause to [root cause] using [logs, traces, pool metrics]. I fixed it, added [alert or test], and wrote a blameless postmortem that changed our release checklist.', 'Do not describe debugging for an hour before restoring service.',
        ['How did you communicate during the incident?', 'Updates in the incident channel every 15 minutes, with impact, actions and next update time.'],
        ['What changed after the postmortem?', 'Name one process change, for example a canary step or a new alert.']],
      ['Tell me about a time you took ownership of something outside your responsibility.', 'I fixed a team problem nobody owned, after aligning with my lead, and saw it through.', 'Our [flaky tests, missing alert, slow build] was hurting everyone but had no owner. I gathered data for a week, proposed a fix to my lead, implemented it and documented it. As a result [measurable improvement], and the practice became part of our standards.', 'Do not tell a story where you ignored your own work to do it.',
        ['How did you get time for it?', 'Agreed it with the lead as part of sprint work, with a clear expected benefit.'],
        ['What if your lead had said no?', 'Accept it, document the risk, and raise it again with more data if it keeps hurting.']],
      ['Tell me about a tight deadline you met.', 'I split scope into must-have and later, agreed it with the product manager, and shipped the must-have on time.', 'We had [time] to ship [feature] for [business reason], while the estimate was longer. I split the work, agreed the must-have scope with product, removed the riskiest unknown first and gave daily status. We shipped on time and delivered the rest the next sprint.', 'Do not make the story about overtime and heroics.',
        ['What did you cut, and why was it safe?', 'Name the deferred part and how users were protected, for example a manual workaround.'],
        ['What would you have done if you were going to miss the date?', 'Flag it early with options, not on the last day.']],
      ['Tell me about a performance problem you fixed.', 'I measured, found the real root cause, fixed it and verified with before and after numbers.', 'The [endpoint] was at [p95 before], so I used [tracing, EXPLAIN, profiler] and found [root cause]. I compared [two options] and chose [fix] because [trade-off]. After a load test the p95 was [after], and I added a dashboard panel to watch it.', 'Do not say you "optimised the code" without saying what was slow and how you measured it.',
        ['How did you prove the fix worked?', 'A repeatable load test before and after, plus production metrics over several days.'],
        ['Did the fix have any cost?', 'Name it, for example extra index storage, slower writes or more memory.']],
      ['How do you choose which stories to prepare?', 'I pick eight stories that together cover incident, ownership, deadline, performance, conflict, failure, mentoring and a design decision.', 'I list my real work from the last two or three years and choose the stories with clear actions and results. Then I map each story to common prompts, so one story can answer several questions. Each story lives as five bullets in my notebook and I rehearse them aloud weekly.', 'Do not prepare twenty shallow stories you cannot defend.',
        ['What if you only have small stories?', 'Small stories told deeply with clear reasoning are fine; depth matters more than size.'],
        ['How recent should stories be?', 'Mostly from the last two or three years, because they reflect your current level.']],
      ['How do you make a STAR story sound senior?', 'I show decisions, trade-offs, influence on others and a lasting process change.', 'A junior story says what I coded; a senior one says what options I considered, why I chose one, who I convinced and what changed for the team afterwards. I include a measurable result and a lesson that changed how I work. That signals judgment, not just execution.', 'Do not inflate your role to "I led" if you did not.',
        ['What is a lasting process change?', 'An alert, a checklist, a test, a design guideline or a runbook that outlived the story.'],
        ['How do you show influence without authority?', 'Data, a short design note, and a small proof of concept that convinced others.']],
      ['Scenario: the interviewer asks "What would you do differently?" after your incident story. Answer it.', 'I name one thing I would detect earlier and one process I would change.', 'I would add the alert on [leading metric] before the release, so we catch the problem in the canary instead of at peak. I would also have pushed for a load test that covers the new code path. Those are now part of our release checklist.', 'Do not say "nothing, it went perfectly".',
        ['Why did you not have that alert already?', 'Explain honestly, for example the metric was not exported, and what you did to fix that.'],
        ['How do you balance speed and safety in releases?', 'Small releases, canaries, feature flags and fast rollback.']],
      ['Scenario: you have no real production incident because your team had a separate support team. What do you say?', 'I tell an honest story about the closest experience, such as a bug I diagnosed from support tickets.', 'I explain that a separate team handled first-line support, but I was the escalation point for my module. Then I tell the story of [bug] that support escalated, how I diagnosed it with [logs] and fixed it, and how I added a check to prevent it. I also mention how I would handle on-call in this role.', 'Do not invent an incident.',
        ['How would you prepare for on-call duty here?', 'Read the runbooks, shadow a rotation, and learn the dashboards before taking the pager.'],
        ['What is the first thing you check during an incident?', 'What changed recently, and whether the impact is growing; mitigate before root cause.']],
      ['Scenario: a hiring manager says your story sounds like a team effort. How do you respond?', 'I agree it was a team effort and clearly state the part I owned and decided.', 'Yes, the team delivered it together, and my part was [specific design, code, investigation or coordination]. For example, I [concrete action] and I made the call to [decision] after comparing [options]. Without that part the result would have been [what would have happened].', 'Do not get defensive or claim the whole result.',
        ['Who else contributed and how?', 'Name roles briefly; generosity sounds senior.'],
        ['How was your contribution recognised?', 'Mention review feedback or a responsibility you were given afterwards, if true.']]
    ],
    revision: [
      'STAR: Situation, Task, Action, Result; 60 percent on Action.',
      '90 to 120 seconds per story, prepared as five bullets.',
      'Incident: mitigate first, root-cause next, postmortem last.',
      'Ownership: aligned with the lead, followed through, documented.',
      'Deadline: scope split and early communication, not heroics.',
      'Performance: measure, root cause, fix, verify with numbers.'
    ],
    docs: [star, muse, postmortem, atlassian]
  }),

  'story-star-people': makePage('story-star-people', {
    title: 'STAR stories: conflict, failure, mentoring, design decision', kind: 'story',
    why: 'The second group of behavioral questions is about people and judgment: disagreement with a colleague or manager, a failure or mistake, helping a junior grow, and a design decision you drove. At five years these decide whether you are seen as a senior engineer or as a strong individual coder. Interviewers look for maturity, ownership of mistakes and the ability to influence without authority.',
    visual: 'Draw two people with a shared goal box between them. Write the disagreement on a small arrow below the goal, and the decision you reached on a large arrow toward the goal. Under it, write the data you used to decide.',
    sections: [
      section('story-star-conflict', 'Story 5: conflict or disagreement',
        'Template: S: "[Colleague, lead or another team] and I disagreed about [technical or process topic]." T: "We needed to decide before [deadline or release]." A: "I first understood their reasoning, gathered data [benchmark, prototype, incident history], proposed [options with trade-offs], and we agreed [decision process]." R: "We chose [option], [result], and our working relationship [stayed good or improved]."',
        'Interviewers check that you disagree with data rather than emotion, that you listen, and that you can commit to a decision even if it is not yours ("disagree and commit"). Avoid stories where you were simply right and the other person was foolish.',
        'Worked example: a teammate wanted to cache the seat map for 60 seconds, and I worried about showing sold seats as free. I proposed measuring how often seat status changed at peak; the data showed a 5-second cache with a final check at booking time was safe. We shipped that, and both of us presented it at the team demo.'),
      section('story-star-failure', 'Story 6: failure or mistake',
        'Template: S: "[What I was doing]." T: "[What I was responsible for]." A: "I made [specific mistake]. When I noticed, I [told the team immediately, fixed the impact, found why it happened]." R: "[Impact contained], and I changed [process, checklist, test] so it cannot happen again."',
        'Interviewers check honesty and learning. The mistake should be real but not catastrophic or careless, and the story should end with a process change, not just "I will be more careful". Own it fully in the first sentence.',
        'Worked example: I ran a data migration script that updated booking statuses without a WHERE clause on a staging copy that, by mistake, pointed at a shared test database used by QA. I told QA within minutes, restored the data from the morning snapshot, and added a mandatory dry-run mode and environment check to every migration script.'),
      section('story-star-mentoring', 'Story 7: mentoring or helping someone grow',
        'Template: S: "[New joiner or junior] was struggling with [skill or codebase]." T: "I was asked to, or chose to, help them become productive." A: "I [paired on real tickets, wrote a short guide, reviewed code with explanations, gave gradually bigger tasks]." R: "Within [time] they [shipped feature or handled on-call], and [the guide is now used by others]."',
        'Interviewers check patience, structure and that you measured progress. Mentoring is a key signal for senior roles even if your title is not "lead".',
        'Worked example: a new joiner found our transaction handling confusing. I paired with them on two bug fixes, wrote a one-page guide on our @Transactional rules with three examples, and reviewed their next pull requests with explanations; after a month they fixed a locking bug on their own.'),
      section('story-star-design', 'Story 8: a design decision you drove',
        'Template: S: "We needed to [requirement] with [constraints]." T: "I was asked to propose the design." A: "I wrote down options [A, B, C], compared them on [consistency, cost, complexity, team skills], ran [spike or benchmark], wrote a short design doc or decision record, and got feedback in review." R: "We chose [option], [result], and the decision record helped [later work]."',
        'Interviewers check structured thinking: options, criteria, evidence, decision, and how you handled pushback. Mention what you rejected and why, and what signal would make you revisit the decision.',
        'Worked example: we needed to send booking events to notification and analytics. I compared direct REST calls, publishing after commit, and a transactional outbox. I chose the outbox because events must not be lost when the publish fails after the database commit, accepting a small delay and a cleanup job, and documented it in a one-page decision record.')
    ],
    steps: ['Situation and the people involved', 'Task: the decision or goal at stake', 'Action: listen, gather data, propose options', 'Result: decision, outcome, relationship', 'Lesson or process change'],
    mistakes: [
      'Conflict stories where the other person is the villain.',
      'Failure stories that are secretly strengths ("I work too hard").',
      'Mentoring stories with no measurable progress for the mentee.',
      'Design stories with only one option considered.',
      'Ending with "I will be more careful" instead of a process change.'
    ],
    failures: [
      'The interviewer concludes you cannot work with others because every conflict story ends with you being right.',
      'A failure story reveals a careless habit, such as testing in production, without any learning.',
      'A design story falls apart when asked about the rejected options.'
    ],
    tradeoffs: [
      ['Conflict with a manager', 'When it shows respectful disagreement with data and a good outcome.', 'When it sounds like insubordination.', 'Use a peer or cross-team conflict instead.'],
      ['A big failure', 'When the learning and process change are strong.', 'When it caused major loss through carelessness.', 'Pick a medium mistake with a clear fix.'],
      ['Design decision with a decision record', 'Shows senior habits and written communication.', 'When you claim a formal doc you never wrote.', 'Describe the informal comparison you actually did.']
    ],
    questions: [
      ['Tell me about a time you disagreed with a teammate.', 'I listened to their reasoning, brought data, and we agreed on a decision that worked.', 'We disagreed about [topic], and the release depended on the choice. I asked what risk they were optimising for, then measured [data] and proposed options with trade-offs. We picked [option], it worked [result], and we still collaborate well.', 'Do not describe the other person as incompetent.',
        ['What if the data had supported them?', 'Then I would have agreed and said so openly; the goal is the right decision, not winning.'],
        ['How do you handle disagreement in code review?', 'Ask questions first, link to standards or data, and move long debates to a quick call.']],
      ['Tell me about a mistake you made at work.', 'I name a real mistake, how I contained it fast, and the process change that prevents it.', 'I [mistake], which caused [impact]. I told the team immediately, fixed the impact within [time], and found the root cause was [missing check]. I added [dry run, test, checklist] so it cannot happen again, and it is now part of our process.', 'Do not choose a fake weakness or blame tools.',
        ['How did your manager react?', 'Describe it honestly; most managers value fast disclosure and a fix.'],
        ['What did you learn about yourself?', 'For example, that you now always do a dry run before destructive operations.']],
      ['Tell me about a time you mentored someone.', 'I gave structure, paired on real work, and measured their progress.', 'A new joiner was struggling with [area], so I paired with them on real tickets and wrote a short guide. I reviewed their code with explanations and gave gradually larger tasks. Within [time] they [independent result], and the guide is now used for onboarding.', 'Do not say mentoring means answering questions when asked.',
        ['How do you mentor without doing their work?', 'Ask guiding questions and let them type; review afterwards.'],
        ['How do you give critical feedback to a junior?', 'Privately, specifically, with an example and a suggested next step.']],
      ['Tell me about a technical decision you drove.', 'I compared options on clear criteria, gathered evidence, documented the choice and handled feedback.', 'We needed [requirement], so I listed [options] and compared them on [criteria]. I ran a [spike or benchmark] and wrote a short decision record, then took feedback in design review. We chose [option], which [result], and we agreed what signal would make us revisit it.', 'Do not present a decision as obvious with no alternatives.',
        ['What was the strongest argument against your choice?', 'Name it honestly and how you mitigated it.'],
        ['What is an architecture decision record?', 'A short document stating the context, the decision, the options and the consequences.']],
      ['Tell me about a time you had to convince someone senior.', 'I used data and a small proof, framed in their priorities, not opinions.', 'I believed [change] was needed, but my lead was worried about [risk or cost]. I framed it in terms of their concern, ran a small proof of concept and showed [numbers]. They agreed to try it behind a flag, and it became the default after [result].', 'Do not say you escalated over their head first.',
        ['What if they still said no?', 'Respect the decision, document the risk and revisit with new data later.'],
        ['How do you read what a senior person cares about?', 'Ask about their goals and risks before pitching.']],
      ['How do you handle a failure that was partly another team’s fault?', 'I focus on what I controlled, what we fixed together, and avoid blame.', 'I describe the shared failure briefly, then what I could have done better, for example checking the contract or adding a test. I worked with the other team on a joint fix and a shared check. Blameless language matters because interviewers imagine how you would talk about them.', 'Do not blame the other team.',
        ['How do you prevent cross-team integration failures?', 'Contract tests, versioned APIs and a shared staging test before release.'],
        ['What if the other team was unresponsive?', 'Escalate politely with impact data through your lead, while adding defensive measures on your side.']],
      ['What does "disagree and commit" mean, and can you give an example?', 'I argue my view with data, and once the decision is made I fully support it.', 'In [situation] I preferred [option A], but the team chose [option B] for [reason]. I said my concerns once with data, then committed fully and helped make B work, including [action]. Later [outcome], and I learned to separate the debate from the delivery.', 'Do not say you quietly did it your own way.',
        ['What if the chosen option fails?', 'Help fix it without "I told you so", and use the data to improve the next decision.'],
        ['When should you not commit?', 'When it is unethical, unsafe or illegal; then escalate.']],
      ['Scenario: the interviewer asks for a conflict with your manager. How do you answer safely?', 'I pick a respectful disagreement about priorities, resolved with data and a good outcome.', 'My manager wanted to ship [feature] without [tests or load test] to meet a date, and I was worried about [risk]. I proposed a smaller test that fit the timeline and showed what could go wrong. We agreed on that, shipped on time, and the test caught [issue] before release.', 'Do not tell a story where you defied or embarrassed your manager.',
        ['What if your manager overruled you?', 'Say you would document the risk, commit, and monitor closely after release.'],
        ['How is your relationship with that manager now?', 'Positive, and mention trust gained from the outcome.']],
      ['Scenario: you have never formally mentored anyone. What story do you tell?', 'I tell an informal story of helping a colleague learn something specific, with a result.', 'I have not had a formal mentee, but I regularly help teammates, for example [colleague] who was new to [skill]. I paired with them, shared a short example and reviewed their first attempt. They then [result], and I enjoy that part of the job, which is why I want more of it in this role.', 'Do not claim a formal mentoring role you did not have.',
        ['How would you onboard a new joiner here?', 'A first-week plan, a small real ticket, a buddy and a short architecture walkthrough.'],
        ['How do you share knowledge across a team?', 'Short written guides, brown-bag sessions and code review comments that explain why.']],
      ['Scenario: your design decision turned out to be wrong six months later. How do you tell that story?', 'I explain why it made sense then, what signal showed it was wrong, and how I corrected it.', 'We chose [option] because of [constraints at the time]. Six months later [signal, for example traffic growth or a new requirement] showed its limits. I proposed the change, migrated step by step with [safety measure], and now I write down in each decision record which signal should trigger a review.', 'Do not hide that it was your decision.',
        ['Could you have predicted it?', 'Be honest about what was knowable then and what you now check earlier.'],
        ['How did you migrate safely?', 'Behind a flag, with a backfill or dual write, metrics and a rollback plan.']]
    ],
    revision: [
      'Conflict: listen, data, options, decision, relationship intact.',
      'Failure: own it in the first sentence, contain fast, change the process.',
      'Mentoring: structure, pairing on real work, measurable progress.',
      'Design decision: options, criteria, evidence, record, revisit signal.',
      'Disagree and commit: argue once with data, then support fully.',
      'Never make the other person the villain.'
    ],
    docs: [star, amazon, adr, muse]
  })
};
