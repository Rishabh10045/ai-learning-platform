// Interview & Project Story, part A: self-introduction, explaining your project, why switch / why this company.
// Every model answer uses clearly marked [brackets] for facts only Deepak can fill in, plus a worked example
// based on the Seat Booking project built in this app. Never present the example as his real job history.
import { makePage, section, source } from './topic-pages-format-v2.js';

const star = source('MIT CAPD · The STAR method for behavioral interviews', 'https://capd.mit.edu/resources/the-star-method-for-behavioral-interviews/');
const intro = source('Indeed · How to introduce yourself in an interview', 'https://www.indeed.com/career-advice/interviewing/how-to-introduce-yourself-in-an-interview');
const c4 = source('The C4 model for visualising software architecture', 'https://c4model.com/');

export const storyPagesA = {
  'story-intro': makePage('story-intro', {
    title: 'Self-introduction: 60 seconds and 2 minutes', kind: 'story',
    why: 'Almost every round starts with "Tell me about yourself". The first 60 seconds set the frame for the whole interview: the interviewer decides which topics to dig into based on what you say. A 5-year candidate who opens with a clear present-past-future story, real numbers and one strong project steers the round toward strengths instead of being dragged into random gaps.',
    visual: 'Picture three boxes left to right: Present (role, stack, scale), Past (one or two proof points with numbers), Future (why this role). Draw an arrow from the Past box to the job description: every proof point should point at something the company needs.',
    sections: [
      section('story-intro-structure', 'The structure: present, past, future',
        'Use a fixed skeleton so you never ramble: Present (who you are today), Past (how you got here, with one or two proof points), Future (why this role is the next logical step). The skeleton matters more than the exact words, because when you are nervous a skeleton keeps you on track while exact sentences fall apart.',
        'Present is one or two sentences: "I am a backend engineer with about five years of experience, mostly Java 21 and Spring Boot, currently at [company] where I work on [domain, for example payments or order management]." Say the domain in business words, not only the tech stack, because hiring managers buy outcomes, not frameworks.',
        'Past is the evidence. Pick at most two achievements and give each a number: requests per second, latency before and after, money saved, incidents reduced, team size, or deadline met. "I moved our booking API from a single PostgreSQL instance to read replicas and a cache, which cut p95 latency from 900 ms to 180 ms" is far stronger than "I worked on performance".',
        'Future is one sentence that connects you to them: "I am now looking for a role where I can own a service end to end at larger scale, which is why this team building [their product] interests me." Never end with "so that is all about me"; end with a hook that invites a question about your best project.'),
      section('story-intro-60', 'The 60-second version (template)',
        'Template: "Hi, I am Deepak. I am a backend engineer with [5] years of experience, mainly Java and Spring Boot with PostgreSQL and [Kafka/Redis/AWS]. At [current company] I work on [system] that handles [scale number]. Recently I [achievement with a number]. Before that I [one earlier proof point]. I am looking for a role where I can [future goal], and [their product] is exactly that kind of problem."',
        'Worked example from the Seat Booking project in this app (an example only, replace it with your real work): "I built a seat booking service in Spring Boot where the hard part was preventing double booking under concurrent requests. I used a database unique constraint plus optimistic locking, and load-tested it with 500 parallel claims on the same seat with zero duplicates."',
        'Time yourself. Sixty seconds is roughly 140 to 160 spoken words. Record it on your phone, listen once, cut every sentence that does not carry a fact, then record again. Three recordings usually turn a messy answer into a confident one.'),
      section('story-intro-2min', 'The 2-minute version and how to adapt it',
        'The 2-minute version keeps the same skeleton but adds one short story: the problem, what you did, and the result. Use it when the interviewer says "take your time" or in hiring-manager rounds. For technical rounds keep the 60-second version and let the interviewer pull details.',
        'Adapt the Past section to the job description. If the role mentions Kafka and microservices, lead with your messaging or service-splitting work. If it mentions high traffic, lead with performance. You keep one master story and reorder the proof points, you do not invent new ones.',
        'Prepare for the three questions that usually follow: "Tell me more about that project", "What was your exact role?" and "What was the hardest part?". Your introduction should make the interviewer want to ask exactly those, because you have rehearsed them in the project story page (#topic/story-project).'),
      section('story-intro-delivery', 'Delivery: sounding confident when you do not feel it',
        'Confidence in an interview is mostly pace and structure. Speak 10 percent slower than feels natural, pause after each section, and look at the camera, not at your own video. Short sentences sound more senior than long ones full of "basically" and "actually".',
        'If English feels slow under pressure, prepare the opening two sentences word for word and keep the rest as bullet points in your head. The first sentences calm the nerves, and the rest flows from the skeleton. Never read from a script on screen: interviewers notice eye movement immediately.')
    ],
    steps: ['Present: role, years, stack, domain', 'Past proof 1: achievement with a number', 'Past proof 2: ownership or scale', 'Future: why this role and team', 'Hook: invite a question about your best project'],
    mistakes: [
      'Reciting the resume in date order ("In 2019 I joined…, in 2021 I moved…") instead of telling a story with proof points.',
      'Listing technologies without saying what problem they solved or how big the system was.',
      'Going past 2 minutes; the interviewer stops listening after about 90 seconds of monologue.',
      'Talking about personal life, hobbies or family in a technical round unless asked.',
      'Ending with "that is all" instead of a hook toward your strongest project.'
    ],
    failures: [
      'The interviewer asks "what exactly did you do?" and the answer reveals the achievement was the team’s, not yours, which damages trust for the rest of the round.',
      'A number in the introduction cannot be explained when probed ("how did you measure that p95?"), so it looks invented.',
      'The introduction mentions a technology you barely used, and the next 20 minutes are spent on it.'
    ],
    tradeoffs: [
      ['Fully scripted introduction', 'The first two sentences, where nerves are worst.', 'The whole answer; it sounds memorised and breaks when interrupted.', 'Script the opening, keep the rest as a bullet skeleton.'],
      ['Lead with the strongest project', 'Hiring-manager and senior rounds where impact matters most.', 'When the project is far from the job description.', 'Lead with the most relevant project and mention the strongest one briefly.'],
      ['Mention numbers', 'Whenever you can explain how they were measured.', 'When you are guessing; one wrong number destroys credibility.', 'Use relative terms ("about four times faster") and explain the measurement.']
    ],
    questions: [
      ['Tell me about yourself.', 'I give a 60-second present, past, future answer with two proof points and a hook toward my best project.', 'I am a backend engineer with [5] years in Java and Spring Boot, currently building [system] at [company] for [scale]. My strongest recent work was [achievement with a number], and before that I [second proof point]. I am now looking to own services at larger scale, which is why this role interests me.', 'Do not walk through every job in date order or list every framework you have touched.',
        ['Which of those two achievements was hardest?', 'Pick the one with the clearest technical decision and be ready to explain the trade-off you made.'],
        ['What exactly was your role in it?', 'Say "I" for your own actions, name what you designed, coded or decided, and give the team size.']],
      ['How long should a self-introduction be?', 'About 60 seconds in technical rounds, up to 2 minutes in hiring-manager rounds.', 'I aim for 140 to 160 spoken words, which is about a minute, because attention drops after 90 seconds. If the interviewer says take your time, I add one short problem-action-result story. The goal is to make them ask about my best project, not to tell everything.', 'Do not say "I will keep it short" and then speak for four minutes.',
        ['How do you practise the timing?', 'Record on the phone, listen, cut every sentence without a fact, and record again until it fits.'],
        ['What do you cut first if you run long?', 'Older roles and technology lists go first; the recent proof point with a number stays.']],
      ['How do you tailor your introduction to a job description?', 'I keep one master story and reorder proof points so the most relevant one comes first.', 'I read the job description and mark the three skills they repeat most. Then I lead with the proof point that matches the top skill, and mention the other one briefly. The facts never change, only the order and emphasis.', 'Do not invent experience to match the job description; it collapses at the first follow-up.',
        ['What if you have no direct experience with their main technology?', 'Say what you have done that is closest, and how you would ramp up, for example a side project or a course with a working demo.'],
        ['Should the introduction change between rounds of the same company?', 'Slightly: shorter and more technical for engineers, more impact and ownership for the hiring manager.']],
      ['How do you make an introduction sound senior rather than junior?', 'I talk about ownership, decisions and impact, not just tasks.', 'A junior introduction lists tasks such as "I developed APIs". A senior one names a decision and its result, for example choosing optimistic locking to stop double bookings and proving it with a load test. I also mention working with product, mentoring or on-call ownership when true.', 'Do not oversell with titles like "architect" if you cannot defend architecture questions.',
        ['What counts as ownership evidence?', 'Owning a service in production, leading a migration, being on call, writing the design doc, or mentoring juniors.'],
        ['How do you show impact without exact numbers?', 'Use relative measures and explain how they were observed, for example dashboards, incident counts or customer tickets.']],
      ['What do you do if you blank in the middle of your introduction?', 'I pause, fall back to the skeleton and continue from the next section.', 'I keep the present, past, future skeleton in my head, so if I lose a sentence I simply move to the next box. A two-second pause sounds thoughtful, while restarting or apologising sounds nervous. If needed I say "let me give you the most relevant example" and go to my best project.', 'Do not say "sorry, I am very nervous, can I start again?" unless the call actually dropped.',
        ['How do you calm nerves before the call?', 'Say the first two sentences aloud three times, and keep water and a one-line skeleton note away from the screen.'],
        ['Is it acceptable to look at notes during a video interview?', 'A glance at a single keyword note is fine; reading paragraphs is noticed and hurts trust.']],
      ['Your introduction mentions a performance improvement. How would you prepare for deep follow-ups on it?', 'I prepare the baseline, the measurement, the change and the trade-off before the interview.', 'For any number I mention I can explain how it was measured, what the baseline was, what I changed and what it cost. For example: p95 from 900 ms to 180 ms measured in Grafana over a week, caused by an N+1 query and missing index, fixed with a join fetch and composite index, at the cost of a heavier write path. If I cannot explain a number, I do not put it in the introduction.', 'Do not quote a number you read on a dashboard once without knowing what it measured.',
        ['What if the interviewer says the improvement sounds small?', 'Explain the business effect, for example fewer timeouts at peak or a saved infrastructure cost, and why it mattered then.'],
        ['How do you explain a team result fairly?', 'Say what the team achieved, then exactly which part you owned.']],
      ['How do you handle a career gap, a job change after a short time, or a service-company background?', 'I state it in one honest sentence and move to what I learned and built.', 'I address it once, briefly and without apology, for example "I spent five years at a service company on client projects, which taught me to deliver under fixed deadlines". Then I move to concrete proof such as production systems I owned. Interviewers mainly check whether the story is consistent and whether I can do the job now.', 'Do not criticise the previous employer or sound defensive.',
        ['How do you position service-company experience for a product company?', 'Highlight long-running ownership of one system, production incidents handled and decisions you influenced, not only tickets closed.'],
        ['What if they ask why you stayed so long in one place?', 'Talk about growth inside the role and why now is the right time to move to bigger scale.']],
      ['Scenario: the interviewer interrupts after 20 seconds and says "Skip the intro, tell me about your current project". What do you do?', 'I switch immediately to the 30-second project summary and offer to go deeper.', 'I treat the interruption as a signal they value time, so I give the project summary: business problem, architecture in one sentence, my module and one hard problem. Then I ask "Would you like me to go into the architecture or into the hardest bug?" This keeps me in control without fighting the interviewer.', 'Do not insist on finishing the prepared introduction.',
        ['How do you keep the summary to 30 seconds?', 'Use the four-part project skeleton: problem, architecture, my part, hardest problem.'],
        ['What if they then ask for a diagram?', 'Draw boxes for client, API, services, database and queues first, then add arrows for the main request path.']],
      ['Scenario: the hiring manager asks "Why should we hire you over others with the same experience?". Answer it.', 'I connect my strongest proof point to their biggest need and add one differentiator.', 'Based on what you shared, the team needs someone who can [their need, for example own high-traffic Java services]. I have done that at [company], where I [proof with a number], and I am strong at debugging production issues end to end. I also learn quickly, for example [recent learning with a demo].', 'Do not say "I am hardworking and a quick learner" without any evidence.',
        ['How do you learn their biggest need before the round?', 'Read the job description, the engineering blog if any, and ask the recruiter what the team is struggling with.'],
        ['What is a good differentiator for a backend engineer?', 'Production debugging, owning on-call, writing clear design docs, mentoring, or a relevant domain such as payments.']],
      ['Scenario: you are asked to introduce yourself in a panel with three interviewers from different teams. How do you adapt?', 'I keep it to 60 seconds and include one hook for each kind of interviewer.', 'I keep the standard skeleton but make sure there is one technical hook, for example concurrency or data modelling, and one ownership hook such as production on-call. I look at the whole panel, not only the senior person. Then I let them choose where to go deeper.', 'Do not direct the whole answer to only one panel member.',
        ['How do you handle being interrupted by two panelists at once?', 'Answer the first briefly, say you will come back to the second, and then actually return to it.'],
        ['Should you ask the panel what they want to hear?', 'You can ask at the end, for example "Would you like more detail on the architecture or my role?".']]
    ],
    revision: [
      'Skeleton: present, past (two proof points with numbers), future, hook.',
      '60 seconds is about 150 spoken words; 2 minutes adds one short story.',
      'Every number must have a baseline and a measurement you can explain.',
      'Reorder proof points to match the job description; never invent new ones.',
      'Script only the first two sentences; keep the rest as a skeleton.',
      'End with a hook toward your best project.'
    ],
    docs: [intro, star]
  }),

  'story-project': makePage('story-project', {
    title: 'Explain your project end to end', kind: 'story',
    why: 'For a 5-year engineer, "Explain your current project" decides most of the hiring-manager round and often the technical rounds too. Interviewers use it to judge depth, ownership and communication in one go. A weak answer lists technologies; a strong answer explains the business problem, the architecture, your module, the scale, one hard problem and what you would change.',
    visual: 'Draw the system as five boxes: client, API gateway or load balancer, your service, its database, and one queue or external dependency. Circle your own module in a different colour and write two numbers on the arrows: requests per second and p95 latency.',
    sections: [
      section('story-project-template', 'The six-part template',
        'Part 1, the business problem: who the users are and what pain the system removes, in one or two sentences. Part 2, the architecture: the main components and how one request flows through them. Part 3, your module: what you personally designed, built and owned. Part 4, scale: users, requests per second, data size, latency targets. Part 5, one hard problem: a bug, incident or design decision, told as problem, options, decision and result. Part 6, what you would change now, which shows maturity.',
        'Practise each part as a 20 to 30 second block. In the interview you can then give a 2-minute overview and expand any block when asked. This modular approach also stops you getting lost, because each block has a clear end.',
        'Keep a one-page project sheet in your notebook: the diagram, five key numbers, three technologies with the reason each was chosen, the hardest bug, and two things you would redesign. Revise it before every interview the same way you revise a topic page.'),
      section('story-project-architecture', 'Explaining architecture without drowning',
        'Start from the user action, not from the list of services. "When a user books a seat, the request hits the gateway, goes to the booking service, which takes a hold in PostgreSQL using a unique constraint, publishes a BookingConfirmed event to Kafka, and the notification service sends the ticket." One request path explains more than ten component names.',
        'Draw the diagram with C4-style levels in mind: first the system context (users and external systems), then containers (services, databases, queues). Only go to code-level detail when the interviewer asks. If you are on a video call, say the boxes aloud as you draw them in a shared document.',
        'Name why each important technology was chosen and what the alternative was. "We used Kafka rather than calling notification synchronously because a slow email provider must never block booking" shows design thinking. "We used Kafka" shows nothing.'),
      section('story-project-ownership', 'Making your ownership clear',
        'Interviewers listen for "I" versus "we". Use "we" for the team’s system and decisions you were part of, and "I" for what you personally did: designed the schema, wrote the retry logic, led the migration, debugged the incident. Be precise; vague ownership is the most common reason a good project story fails.',
        'If your company work is mostly maintenance or small tickets, pick the most meaningful piece you owned end to end, even if small, and tell it deeply. A well-explained small feature with real trade-offs beats a large system you only touched. You can also add the Seat Booking project from this app as a side project, clearly labelled as such.',
        'Prepare honest answers about what you did not own. Saying "the infrastructure team owned the Kubernetes setup; I owned the service configuration and probes" is a strength, because it shows you know the boundaries.'),
      section('story-project-worked', 'Worked example: Seat Booking (replace with your real project)',
        'Problem: theatre customers lose seats they thought were theirs because two people book the same seat at the same moment. Architecture: Spring Boot booking service, PostgreSQL with a unique constraint on show and seat, a short-lived hold with expiry, an outbox table that publishes events to a queue, and a notification consumer.',
        'My part (example): I designed the hold and confirm flow, wrote the optimistic locking with a version column, and built the load test that sends 500 concurrent claims for the same seat. Scale: about 200 bookings per second at peak in the test, p95 under 150 ms. Hard problem: holds were never released when a payment timed out, so I added an expiry job and an idempotency key on confirm. What I would change: move hold expiry to a delayed queue and add tracing across services.')
    ],
    steps: ['Business problem and users', 'Architecture: one request path through the boxes', 'My module and decisions (I vs we)', 'Scale numbers: RPS, data size, latency', 'One hard problem: options, decision, result', 'What I would change now'],
    mistakes: [
      'Starting with the technology list instead of the business problem.',
      'Using "we" for everything so the interviewer cannot tell what you did.',
      'Describing every microservice instead of following one request path.',
      'Having no numbers at all, or numbers you cannot explain.',
      'Claiming the design was perfect; it suggests you never reflected on it.'
    ],
    failures: [
      'The interviewer asks how the database schema looks and you cannot draw the two main tables of your own service.',
      'You claim to have built an event-driven system but cannot explain what happens when the consumer fails halfway.',
      'Your project story contradicts the resume dates or role, which immediately lowers trust.'
    ],
    tradeoffs: [
      ['Use the real company project', 'Always as the main story, because it is your strongest evidence.', 'When an NDA forbids details; then describe it at domain level without names.', 'Describe the patterns and scale, replace product names with generic ones.'],
      ['Add a side project such as Seat Booking', 'When company work is maintenance-heavy or far from the target role.', 'As a replacement for real work in hiring-manager rounds.', 'Mention it as extra proof of skills, clearly labelled as a side project.'],
      ['Go deep on one hard problem', 'Senior and hiring-manager rounds.', 'When the interviewer clearly wants breadth first.', 'Give the overview, then ask which part they want in depth.']
    ],
    questions: [
      ['Explain your current project.', 'I cover the business problem, one request path through the architecture, my module, scale, one hard problem and what I would change.', 'Our system helps [users] do [job], and the core flow is [one request path through gateway, service, database and queue]. I own [module], where I designed [decision] and built [feature]. At peak we handle about [RPS] with p95 near [latency], and the hardest problem I solved was [problem], which I fixed by [decision with trade-off].', 'Do not open with "We use Java, Spring Boot, Kafka, Redis, Docker, Kubernetes".',
        ['Draw the architecture for me.', 'Start with client, gateway, your service, database and queue, then add the request arrows and the numbers.'],
        ['Which part would break first if traffic grew ten times?', 'Name the real bottleneck, often the database or a synchronous external call, and how you would relieve it.']],
      ['What was your exact role in the project?', 'I separate what the team built from what I personally designed, built and owned.', 'The team owned the overall platform, and I owned [module] end to end: the design doc, the schema, the main implementation and its production support. I also [reviewed code, mentored, led the migration, was on call]. When something in my module broke, I was the first person paged.', 'Do not claim ownership of decisions you only attended meetings about.',
        ['Who made the final design decisions?', 'Explain the process honestly, for example you proposed it in a design review and the tech lead approved it.'],
        ['How big was the team?', 'Give the size and roles, for example five backend engineers, two QA, one product manager.']],
      ['What scale does your system handle, and how do you know?', 'I give requests per second, data size and latency, and say which dashboard or log they come from.', 'At peak we see roughly [RPS] requests per second, the main table holds about [rows] rows and grows [rate] per month, and p95 latency is around [latency]. These numbers come from [Grafana, CloudWatch, New Relic] and our monthly reports. Knowing the source matters because a number without a source sounds invented.', 'Do not guess numbers on the spot or give round marketing numbers.',
        ['What is the difference between average and p95 latency?', 'p95 is the latency under which 95 percent of requests finish, so it shows the slow tail that users feel.'],
        ['How would you estimate scale if you do not know exact numbers?', 'Work it out from users, actions per user and peak factor, and say it is an estimate.']],
      ['Why did your team choose this technology stack?', 'I explain the reason and the alternative for the two or three most important choices.', 'We chose PostgreSQL because bookings need transactions and constraints, and a document store would have pushed consistency into application code. We used a queue for notifications so a slow provider never blocks the user request. If I were choosing today I would still keep both, but I would add [improvement].', 'Do not say "the company already used it" as the only reason.',
        ['What would make you choose a NoSQL database instead?', 'Very high write volume with simple key access, flexible schema needs, and no multi-row transactions.'],
        ['What did the queue cost you?', 'Eventual consistency, duplicate deliveries that need idempotent consumers, and more operational work.']],
      ['Tell me about the hardest technical problem in your project.', 'I tell it as problem, impact, investigation, options, decision and result.', 'We saw [symptom] in production, which affected [users or money]. I narrowed it down with [logs, traces, thread dumps, EXPLAIN plans] to [root cause], considered [two options], and chose [option] because [trade-off]. After the fix [metric improved], and I added [test or alert] so it cannot come back silently.', 'Do not pick a problem that was solved by someone else while you watched.',
        ['What other options did you consider?', 'Name at least one rejected option and the concrete reason it lost.'],
        ['How did you make sure it did not happen again?', 'A regression test, an alert on the leading metric, and a short postmortem with action items.']],
      ['What would you change in your project if you rebuilt it today?', 'I name one or two concrete design changes and why, without trashing the original team.', 'I would [change, for example add an outbox so events are not lost between the database commit and the publish], because we had [real incident or risk]. I would also add tracing from the start, since debugging across services took too long. The original design made sense for the scale we had at the time.', 'Do not say "nothing, it is perfect" or blame the previous developers.',
        ['Why was the original design chosen?', 'Explain the constraints at the time: deadline, team skills, smaller scale.'],
        ['How would you migrate to the new design safely?', 'Step by step behind a feature flag, with dual writes or a backfill and a rollback plan.']],
      ['How does your system handle failures, for example a downstream service or the database going down?', 'I explain timeouts, retries, fallbacks and what the user sees for the main dependency.', 'Every outbound call has a timeout and limited retries with backoff, and the booking path does not depend on non-critical services such as notifications. If the database is down, readiness fails so the instance leaves the load balancer, and the user gets a clear error instead of a hang. Events are written to an outbox so they are published after recovery.', 'Do not say "it never goes down" or "Kubernetes restarts it" as the whole answer.',
        ['What happens to a request that was half done when the failure hit?', 'The transaction rolls back; idempotency keys let the client retry safely.'],
        ['How do you know a failure is happening?', 'Alerts on error rate and latency, plus health checks and traces.']],
      ['Scenario: you work under an NDA and cannot share details. How do you still explain your project well?', 'I describe the domain, patterns, scale ranges and my decisions without names or confidential numbers.', 'I say upfront that I will keep client names out, then describe it as, for example, "an order management system for a large retailer". I can still explain the architecture, my module, approximate scale ranges and the hardest problem. Interviewers respect this as long as the technical depth is real.', 'Do not refuse to explain anything, and do not leak confidential details to look impressive.',
        ['Can you show code from the project?', 'No; offer to write a similar example from scratch or show a side project instead.'],
        ['What if they ask for exact revenue or user numbers?', 'Give a range or order of magnitude and say the exact numbers are confidential.']],
      ['Scenario: your current work is mostly bug fixing and small enhancements. How do you build a strong project story?', 'I pick the most meaningful piece I owned end to end and tell it deeply, and add a side project as extra proof.', 'I choose one bug or enhancement where I investigated deeply, for example a production issue I traced to a missing index or a race condition. I explain the system around it, my investigation and the fix with numbers. I then mention a side project such as Seat Booking with a load test to show design skills I am not yet using at work.', 'Do not inflate small tasks into "I designed the architecture".',
        ['How do you show design skills you have not used at work?', 'A side project with a design doc, tests and a load test, plus the LLD and HLD practice in this app.'],
        ['Is a side project taken seriously at 5 years?', 'Yes, if it is real, deployed or tested, and you can discuss trade-offs; no, if it is a tutorial copy.']],
      ['Scenario: the interviewer finds a flaw in your design during the discussion. What do you do?', 'I acknowledge it, explain the context, and discuss how I would fix it.', 'I say "That is a fair point, we did see that risk", explain why the design was acceptable at that time, for example lower scale or a deadline. Then I describe the fix I would apply now and its cost. Interviewers often test exactly this to see whether you can take feedback without getting defensive.', 'Do not argue that the flaw does not matter or blame others.',
        ['What if you think the interviewer is wrong?', 'Politely explain your reasoning with the specific constraint, and ask what they would do.'],
        ['What if you never noticed that flaw?', 'Say so honestly, think it through aloud, and propose a mitigation.']]
    ],
    revision: [
      'Six parts: problem, architecture, my module, scale, hard problem, what I would change.',
      'Explain architecture through one request path, not a list of services.',
      'Use "I" for your work and "we" for the team’s.',
      'Every important technology needs a reason and an alternative.',
      'Know where each number comes from.',
      'Keep a one-page project sheet and revise it before each interview.'
    ],
    docs: [c4, star]
  }),

  'story-why-switch': makePage('story-why-switch', {
    title: 'Why are you switching, and why this company?', kind: 'story',
    why: 'Every hiring manager and HR round asks why you are leaving and why them. They are checking three things: that you are not running away from a performance problem, that you will not leave again in six months, and that you understand what they do. A calm, positive, specific answer removes a common silent rejection reason.',
    visual: 'Draw two arrows: one pointing away from your current job labelled "growth I have reached", and one pointing toward the new company labelled "growth I want" with two specific facts about them. Nothing negative sits on either arrow.',
    sections: [
      section('story-why-switch-leaving', 'Why are you leaving: push versus pull',
        'Frame the move as pull, not push. Push answers talk about what is bad now: salary, manager, politics, boring work. Pull answers talk about what you want next: bigger scale, product ownership, a specific domain, modern practices. Both may be true, but only pull answers are safe in an interview.',
        'A strong structure: one sentence of appreciation for the current role, one sentence about what you have achieved there, and one sentence about the growth you now want that the current role cannot offer. "In five years at [company] I have owned [system] and learned a lot about production support. I now want to work on larger-scale product engineering, which is limited in my current client-driven role."',
        'Salary is a valid reason, but do not lead with it. If asked directly, you can say "Compensation is part of it, but the main reason is the kind of work", which is honest and safe.'),
      section('story-why-switch-company', 'Why this company: do the homework',
        'Generic answers ("great culture, good brand") signal low interest. Spend 20 minutes before the interview on the company’s product, engineering blog, recent news and the job description. Pick two specific facts that connect to your experience or goals.',
        'Structure: their product or problem, why it interests you, and how your experience fits. "You process payments for small merchants at large scale; I have worked on transaction consistency and idempotency, and I want to go deeper into high-volume financial systems." That answer shows research, fit and motivation in three sentences.',
        'For GCCs (global capability centres) mention ownership of global products, engineering standards and long-term roadmap, which are real reasons people move from service companies to GCCs.'),
      section('story-why-switch-traps', 'Traps and how to answer them',
        'Short tenure: if you left a job quickly, give one honest sentence about the reason (project closed, relocation, role changed) and move on to what you learned. Multiple offers: it is fine to say you are interviewing elsewhere, but stress why this one is your preference.',
        'Never criticise your current manager or company, even if the interviewer invites it ("So your manager was the problem?"). Say something neutral like "We had different priorities, and I learned to align expectations earlier". Negative talk makes the interviewer imagine you saying the same about them.'),
      section('story-why-switch-worked', 'Worked answers you can adapt',
        'Service company to product company or GCC (example, adapt the facts): "I have spent five years at [company] building Java services for client projects, and I have owned [system] in production, including on-call. What I want next is long-term ownership of one product, where design decisions compound over years and I can see the impact on users. Your team owns [product] end to end from India, which is exactly that."',
        'Same type of company, bigger scale (example): "At [company] our booking service handles about [RPS] at peak, and I have learned a lot about consistency and performance at that level. I want to work on problems an order of magnitude larger, and your engineering blog post on [topic] showed the kind of scale and engineering culture I am looking for."',
        'Domain move toward AI-enabled backend (example, only if true): "I have been integrating LLM features into Java services on my own, for example a Spring AI retrieval demo over my notes with evaluation tests. I want a backend role where that is part of the product, and your team is adding [AI feature] to [product]." Mention AI only with a real demo; a buzzword without evidence hurts more than it helps.')
    ],
    steps: ['Appreciate the current role in one line', 'State what you achieved there', 'Name the growth you want next (pull, not push)', 'Two specific facts about this company', 'Connect your experience to their need'],
    mistakes: [
      'Leading with salary or a bad manager.',
      'Generic praise such as "good work culture" without any specific fact.',
      'Sounding like you will take any job, which suggests you will leave again soon.',
      'Contradicting the reason given to the recruiter earlier.'
    ],
    failures: [
      'HR marks you as a flight risk because the answer suggests you leave whenever something is hard.',
      'The hiring manager asks a follow-up about their product and you know nothing about it.',
      'You criticise your employer and the interviewer knows someone there.'
    ],
    tradeoffs: [
      ['Mention salary as a reason', 'Only when asked directly, as a secondary reason.', 'As the opening reason in any round.', 'Lead with growth and scope; acknowledge compensation briefly if asked.'],
      ['Say you have other offers', 'In HR or final rounds to signal value and timeline.', 'Early rounds or as a threat.', 'Mention it neutrally with a clear statement of preference.'],
      ['Talk about learning AI or new tech', 'When the company really uses it and you have a demo.', 'As a vague buzzword.', 'Show a small project, for example a Spring AI RAG demo.']
    ],
    questions: [
      ['Why are you looking for a change?', 'I want bigger scope and product ownership, which my current role cannot offer any more.', 'I have spent [years] at [company] and owned [system], which taught me a lot about production support and delivery. I now want to work on [larger scale, product ownership, a domain], and that growth is limited in my current role. This position matches that directly.', 'Do not say "my manager is bad" or "the salary is too low" as the main reason.',
        ['Did you discuss this growth with your current manager?', 'Yes, say what you tried internally and why it was not possible, which shows maturity.'],
        ['What will you miss about your current company?', 'Name something real such as the team or the learning culture.']],
      ['Why do you want to join our company?', 'I give two specific facts about them and connect each to my experience or goal.', 'You are solving [their problem] at [scale], and I have worked on [related experience], so I can contribute from day one. I also read about [blog post, product launch, tech choice], which is the kind of engineering I want to grow in. The role’s focus on [job description skill] matches what I enjoy most.', 'Do not say "it is a big brand" or "I heard the culture is good" without detail.',
        ['What do you know about our product?', 'Describe what it does, who the users are, and one technical challenge you imagine behind it.'],
        ['Which other companies are you interviewing with?', 'You can name the type rather than names, and say why this one is your first choice.']],
      ['You have been at your company for five years. Why did you not move earlier?', 'I was still growing there, and now I have reached the ceiling for the scope I want.', 'For most of that time I kept getting new responsibilities, for example [module ownership, on-call, mentoring]. Over the last year growth has slowed because [client-driven work, limited scale], so this is the right time. Staying long also shows I commit to a place.', 'Do not sound like you stayed because you were afraid to move.',
        ['What did you learn in the last year?', 'Name one concrete skill with evidence, for example a migration you led.'],
        ['Will you stay here as long?', 'Say you look for long-term growth and that this role offers a clear path.']],
      ['What are you looking for in your next role?', 'Ownership of a service at scale, strong engineering practices and a team I can learn from.', 'I want to own services end to end at larger scale, with good engineering practices such as code review, testing and observability. I would also like to grow toward system design and mentoring responsibilities. Compensation matters, but the work comes first.', 'Do not list only perks such as work from home and salary.',
        ['Where do you see yourself in three years?', 'As a senior engineer owning a critical service and influencing design decisions.'],
        ['Are you interested in management?', 'Be honest; a common answer at five years is a technical track with some mentoring.']],
      ['You moved jobs after only one year earlier in your career. Why?', 'I give one honest reason in a sentence and focus on what I learned.', 'The project I was hired for was closed after a year, and the remaining work did not match my skills. I moved to a role where I could work on [backend systems], and I have been there for [years] since. That experience taught me to ask better questions about the role before joining.', 'Do not get defensive or blame the employer.',
        ['How do we know you will not leave quickly again?', 'Point to your long tenure since then and to the specific fit of this role.'],
        ['What questions do you ask now before joining?', 'Team, product roadmap, on-call expectations and how success is measured.']],
      ['How do you answer "Why should we pick you" without sounding arrogant?', 'I connect a proven result to their need and let the evidence speak.', 'From the job description, the team needs [need], and I have done that at [company], where I [result]. I am also comfortable with production ownership and debugging, which helps new teams move faster. I would be glad to show that in the technical rounds.', 'Do not say "I am the best candidate you will find".',
        ['What is your biggest weakness for this role?', 'Name a real gap, what you are doing about it, and evidence of progress.'],
        ['What would your current team say about you?', 'Quote real feedback from reviews or colleagues.']],
      ['How do you explain a move from a service company to a product company or GCC?', 'I frame it as moving from delivering projects to owning products long term.', 'At a service company I learned delivery under deadlines and working with clients. Now I want long-term ownership of a product, where design decisions and quality compound over years. A product company or GCC gives that ownership and the scale I want to grow in.', 'Do not describe service companies as low quality; your interviewer may have come from one.',
        ['What will be hardest for you in a product company?', 'Product thinking and higher ownership; mention how you are building it.'],
        ['Do you understand on-call expectations?', 'Yes, describe your production support experience and how you handled incidents.']],
      ['Scenario: the interviewer asks "Is this only about money?" Answer it.', 'Compensation matters, but the main reason is the work and growth.', 'Compensation is part of any move, and I want it to be fair for my experience. But I would not move just for money; the main reason is [scope, scale, domain], which is why I applied to this role specifically. If the work is right, I am confident the compensation discussion will be straightforward.', 'Do not deny that money matters at all; it sounds false.',
        ['What if the offer is lower than another one?', 'Say you will consider the full picture: work, growth and compensation.'],
        ['What is your expected salary?', 'Use the salary page approach: give a researched range or ask for their band first.']],
      ['Scenario: you are asked why you are leaving during your notice period after resigning. How do you answer?', 'I explain the decision positively and show the notice period is being served professionally.', 'I resigned because I had decided to move toward [growth reason], and I wanted to give my team a proper handover. I am serving my notice until [date], documenting my modules and training a colleague. That way I can join with a clean conscience.', 'Do not suggest you resigned because of a conflict or that you are leaving the handover half done.',
        ['Why did you resign before getting an offer?', 'Explain briefly and truthfully, for example to be available sooner, and show your plan.'],
        ['Can you join earlier?', 'Say what is possible, for example buying out or negotiating part of the notice period.']],
      ['Scenario: the recruiter told you the role is backend, but the hiring manager says it has 30 percent DevOps. How do you respond about your motivation?', 'I stay positive, ask what the DevOps work involves, and connect it to my experience.', 'I would ask what the DevOps part involves, for example CI/CD pipelines, Kubernetes deployments or on-call. I have done [related experience] and I see value in owning deployment of my own services. If it is a large shift, I would honestly say that my main strength is backend and ask how the role is likely to evolve.', 'Do not reject it immediately or pretend you love it if you do not.',
        ['How do you learn DevOps basics quickly?', 'Dockerise your own service, write a GitHub Actions pipeline, and deploy it to a free cloud tier.'],
        ['Should you accept a role that differs from what was advertised?', 'Decide on facts: growth, compensation and whether the main work still fits your goal.']]
    ],
    revision: [
      'Pull, not push: talk about the growth you want, not what is bad now.',
      'Appreciate the current role in one line.',
      'Two specific facts about the company, connected to your experience.',
      'Salary is a secondary reason, mentioned only if asked.',
      'Never criticise a manager or employer.',
      'Short tenure: one honest sentence, then what you learned.'
    ],
    docs: [intro, source('Amazon · Leadership principles (behavioral interview reference)', 'https://www.amazon.jobs/content/en/our-workplace/leadership-principles')]
  })
};
