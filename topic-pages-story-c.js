// Interview & Project Story, part C: salary and notice-period talk, and questions to ask the interviewer.
import { makePage, section, source } from './topic-pages-format-v2.js';

const negotiate = source('Indeed · How to negotiate salary', 'https://www.indeed.com/career-advice/pay-salary/how-to-negotiate-salary');
const ask = source('Indeed · Questions to ask in an interview', 'https://www.indeed.com/career-advice/interviewing/questions-to-ask-in-an-interview');
const intro = source('Indeed · How to introduce yourself in an interview', 'https://www.indeed.com/career-advice/interviewing/how-to-introduce-yourself-in-an-interview');

export const storyPagesC = {
  'story-salary': makePage('story-salary', {
    title: 'Salary, notice period and offer conversations', kind: 'story',
    why: 'In India the HR round almost always covers current CTC, expected CTC, notice period and other offers. Badly handled, it can cost lakhs per year or make a strong candidate look unreliable. Calm, researched and honest answers protect both your income and your credibility, which matters when you have family responsibilities and cannot afford to be jobless.',
    visual: 'Draw a horizontal salary line with three marks: your current CTC, your researched market range, and your walk-away number. Under it draw a calendar strip showing notice period start, last working day and joining date.',
    sections: [
      section('story-salary-research', 'Research before you talk numbers',
        'Before any HR call, write down three numbers: your current fixed and variable pay, a researched market range for your role, experience and city, and your walk-away number below which you will not move. Sources include colleagues who switched recently, recruiters, and salary-sharing sites; treat every single source as rough and look for agreement across several.',
        'Know your CTC breakdown exactly: fixed, variable or bonus, employer PF, gratuity, insurance, joining bonus and stock if any. Companies compare differently, so compare offers on fixed pay and guaranteed cash first, then on the rest. A higher CTC with a large variable component can be worth less than a lower CTC with mostly fixed pay.',
        'Never invent or inflate your current salary. Many companies verify it through payslips, bank statements or background checks, and a mismatch can cancel an offer even after you resign.'),
      section('story-salary-expected', 'Answering "expected CTC"',
        'Option 1, give a researched range: "Based on my research for this role and my experience, I am looking at [range], depending on the overall structure." Keep the lower end of the range at or above your real target, because offers tend to land near the lower end.',
        'Option 2, ask for their band first: "I would like to understand the band for this role first; I am sure we can find a number that is fair for both sides." This works early in the process, but if HR insists, give your range rather than refusing.',
        'Explain the number with value, not need. "I am bringing five years of production Java experience including [ownership]" is a strong reason. "I have a home loan" is true for many people but is not a reason a company pays more.'),
      section('story-salary-notice', 'Notice period, buyout and counter-offers',
        'Be precise: "My notice period is [90] days; I can request an early release, and I am open to a buyout if the company supports it." Many Indian companies have 60 to 90 day notice periods, so recruiters ask early. If you have already resigned, give the last working day.',
        'Counter-offers from your current employer are common. Decide before resigning whether any counter-offer would make you stay; if the reason to move is growth, money alone rarely fixes it. Never use a fake offer to negotiate; recruiters talk to each other more than people think.',
        'Do not resign before you have a written offer letter, and ideally until the background check has started. With income responsibilities, the safe order is offer letter, then resignation, then notice period.'),
      section('story-salary-negotiate', 'Negotiating the offer politely',
        'When an offer arrives, thank them, ask for it in writing, and ask for a day or two to review. Then negotiate one or two items with reasons: "I am excited about the role. Based on my experience with [skill] and the market range I have seen, could we look at [number] for the fixed component?"',
        'If fixed pay cannot move, ask about a joining bonus, an earlier review cycle, or relocation support. Keep the tone collaborative; you will work with these people. Once you accept, stop negotiating and stop interviewing elsewhere unless there is a serious reason.')
    ],
    steps: ['Know current CTC breakdown exactly', 'Research a market range and a walk-away number', 'Answer expected CTC with a reasoned range', 'State notice period, buyout and earliest join date', 'Negotiate politely with reasons, in writing'],
    mistakes: [
      'Inflating current CTC; it is often verified.',
      'Giving a single low number in the first call, which anchors the whole process.',
      'Resigning before getting a written offer.',
      'Using a fake competing offer to negotiate.',
      'Comparing offers on total CTC only, ignoring the variable part.'
    ],
    failures: [
      'An offer is withdrawn after background verification finds the stated salary was inflated.',
      'You accept a high CTC that is mostly variable and receive much less cash than expected.',
      'You resign, the new offer is delayed or cancelled, and you are left without income.'
    ],
    tradeoffs: [
      ['Give a range first', 'When HR insists or the process is moving fast.', 'When you have not researched the market.', 'Ask for their band first, then give a range.'],
      ['Accept a counter-offer', 'When the real reason for leaving is fixed by it.', 'When the reason was growth or culture, not money.', 'Thank your manager and leave on good terms.'],
      ['Negotiate hard', 'With a strong competing written offer and rare skills.', 'When the offer is already at the top of the band.', 'Negotiate on joining bonus, review timing or role scope.']
    ],
    questions: [
      ['What is your current CTC?', 'I state it accurately with the fixed and variable split.', 'My current CTC is [amount], of which [amount] is fixed and [amount] is variable. I can share payslips when needed. I want the new offer to reflect the role and the market, not only my current number.', 'Do not inflate or round up the number.',
        ['Why is your current salary low for five years?', 'Explain context briefly, for example a service company band, and focus on your current skills.'],
        ['Do you get any stock or bonus?', 'State it accurately, including vesting or payout conditions.']],
      ['What is your expected CTC?', 'I give a researched range based on the role and my experience, or ask for their band first.', 'Based on my research for this role, my experience and the city, I am looking at [range], depending on the structure. I am flexible on the split between fixed and variable within reason. Could you share the band for this role?', 'Do not say "whatever you think is fair" or name a number with no research.',
        ['That is above our budget. What now?', 'Ask what the band is, and whether a joining bonus or early review can close the gap.'],
        ['Why do you expect such a big hike?', 'Explain the value you bring and the market range you researched.']],
      ['What is your notice period, and can you join earlier?', 'I give the exact notice period and the realistic ways to shorten it.', 'My notice period is [days]. I can request an early release after handover, and a buyout is possible if your company supports it. Realistically I could join by [date].', 'Do not promise an early date you cannot deliver.',
        ['Will your company release you early?', 'Say what you know about past cases and that you will ask after the offer.'],
        ['What if we need you in 30 days?', 'Explain the options honestly; do not break your contract.']],
      ['Do you have any other offers?', 'I answer honestly, with the stage and the timeline, and say which role I prefer and why.', 'Yes, I have an offer from [type of company] and I am in final rounds elsewhere, with a decision due by [date]. This role is my preference because of [reason]. I would like to close the process here first if possible.', 'Do not invent offers or name a number you cannot prove.',
        ['Can you share the offer letter?', 'You may share the number if comfortable; never share a fake one.'],
        ['What would make you choose us?', 'Name the real factors: work, team, growth and a fair offer.']],
      ['How do you compare two offers?', 'I compare fixed pay, guaranteed cash, growth, role scope, stability and commute, not only total CTC.', 'I first compare fixed pay and guaranteed cash, then variable pay with its history of actual payouts, then benefits. After that I weigh the work, team, learning and stability. A slightly lower offer with better growth and stability can be the better choice.', 'Do not choose by total CTC alone.',
        ['How do you value stock options?', 'Treat them as uncertain; value them only after understanding vesting and company stage.'],
        ['How important is job stability right now?', 'With income responsibilities, very important; prefer stable teams and funded companies.']],
      ['How do you negotiate once the offer arrives?', 'I thank them, ask for it in writing, and request one or two specific changes with reasons.', 'I say I am excited and ask for the written offer and a day to review. Then I ask for a specific number on the fixed component, based on my experience and market data. If fixed pay cannot move, I ask about a joining bonus or an earlier review.', 'Do not accept and then keep negotiating, or threaten to walk away casually.',
        ['How much should you ask for above the offer?', 'A reasonable, justified step, not an arbitrary large jump.'],
        ['What if they say the offer is final?', 'Decide on the whole package; you can still ask for an early review in writing.']],
      ['Your current company makes a counter-offer. What do you do?', 'I go back to my reason for leaving and decide on that, not on money alone.', 'I thank my manager and think about whether the counter-offer fixes the real reason I wanted to move, which was [growth or scope]. If it does not, I decline politely and keep the handover professional. Backing out of an accepted offer damages trust with the new company too.', 'Do not use the counter-offer to bargain back and forth.',
        ['When is accepting a counter-offer reasonable?', 'When it includes the role change or growth you wanted, in writing.'],
        ['How do you decline a counter-offer politely?', 'Thank them, say you have committed to the new role, and focus on the handover.']],
      ['Scenario: HR asks for your expected CTC in the first five minutes, before any technical round. What do you say?', 'I give a researched range and say it depends on the role scope and structure.', 'I say that I am looking at [range] based on market research, and that it depends on the role scope and the CTC structure once I learn more. I also ask for the band so we can check alignment early. That avoids wasting time on both sides without anchoring low.', 'Do not refuse to answer; it can end the process.',
        ['Can you change the range later?', 'Slightly, if the role turns out bigger; large jumps later damage trust.'],
        ['What if the range is below their band?', 'They may still offer within their band; that is why research matters.']],
      ['Scenario: you are tempted to resign now because the current job is stressful, without any offer. What is the right plan?', 'I stay employed, build an emergency fund, and resign only after a written offer.', 'With family responsibilities, I keep the income and treat the search as a project: study daily, apply from week six, and interview steadily. I try to save at least six months of expenses and talk to my manager about reducing stress temporarily. I resign only after a written offer and a started background check.', 'Do not resign in frustration without savings or an offer.',
        ['What if the stress is affecting health?', 'Health comes first; talk to your manager or HR about leave or workload before quitting.'],
        ['How do you find time to study while working?', 'A fixed daily slot such as 9 to 11 PM and longer weekend sessions.']],
      ['Scenario: the new company delays your joining date after you resigned. How do you handle it?', 'I stay calm, confirm the new date in writing, and keep my notice period professional.', 'I ask HR for the reason and a written confirmation of the new date. If needed, I ask my current employer whether I can extend my last working day. Meanwhile I keep interviewing lightly as a safety net until I join.', 'Do not panic or accept vague verbal promises.',
        ['When should you worry about a delay?', 'When there is no written date, no reason and no response for many days.'],
        ['Is it ethical to keep interviewing after accepting?', 'Lightly as a safety net during real uncertainty, yes; but honour the offer if it stands.']]
    ],
    revision: [
      'Know current CTC exactly; never inflate it.',
      'Expected CTC: researched range, or ask their band first.',
      'Compare offers on fixed pay and guaranteed cash first.',
      'Notice period: exact days, early release, buyout options.',
      'Negotiate politely, with reasons, in writing.',
      'Resign only after a written offer.'
    ],
    docs: [negotiate, intro]
  }),

  'story-questions': makePage('story-questions', {
    title: 'Questions to ask the interviewer, and closing the round', kind: 'story',
    why: '"Do you have any questions for us?" comes at the end of almost every round, and "No, nothing" is a missed chance. Good questions show genuine interest, help you judge whether the job is safe and good for you, and leave a strong last impression. For someone who must avoid a bad move, these questions are also your due diligence.',
    visual: 'Draw three buckets: Role and success (what good looks like), Team and engineering (how work happens), Company and stability (where it is going). Put two questions in each bucket and a closing line underneath.',
    sections: [
      section('story-questions-role', 'Questions about the role and success',
        'Ask what success looks like: "What would you expect me to have achieved in the first 90 days?" and "What does a strong engineer on this team do differently from an average one?" These show you think about outcomes and give you a picture of expectations.',
        'Ask about the work itself: "What is the biggest technical challenge the team is facing right now?" and "What would my first project likely be?" The answers tell you whether the job matches what was advertised, which protects you from a bad switch.'),
      section('story-questions-team', 'Questions about the team and engineering practices',
        'Ask how work happens: "How does code review and testing work here?", "How are releases done, and how often?", "What does on-call look like?" These reveal engineering maturity and workload, both important for your long-term growth and well-being.',
        'Ask about people: "How is the team structured, and who would I work with most closely?" and, to the hiring manager, "How do you support engineers who want to grow toward senior or lead roles?"'),
      section('story-questions-company', 'Questions about direction and stability',
        'Ask about the future: "Where do you see this product or team in the next year?" and "How has the team changed over the last year?" In a GCC you can ask how much ownership the India team has over the roadmap. In a startup you can ask, politely, about runway and funding.',
        'These are especially important when job security matters. Ask them in the hiring-manager or HR round rather than in a purely technical round, and listen for specific, confident answers rather than vague ones.'),
      section('story-questions-closing', 'Closing the round well',
        'End with a short closing: thank them, restate your interest in one sentence and connect it to something discussed. "Thank you, I enjoyed the discussion about [topic]. The role fits what I am looking for, and I would be glad to move forward."',
        'Ask about next steps and timeline: "What are the next steps, and when can I expect to hear back?" This is professional and helps you plan, especially if you have other processes running. Never ask about leave, perks or salary in a technical round unless the interviewer brings it up.'),
      section('story-questions-bank', 'Question bank by round',
        'Technical round (pick one or two): "What is the most interesting technical problem the team is solving right now?", "How do you test and release changes, and how often do you deploy?", "What does the service I would work on look like in terms of traffic and data?", "How do you handle production incidents and postmortems?"',
        'Hiring-manager round (pick two): "What would you expect me to achieve in the first 90 days?", "What separates a good engineer from a great one on your team?", "How do engineers grow toward senior or lead roles here?", "What is the biggest challenge the team faces this year?"',
        'HR round (pick one or two): "What does the onboarding process look like?", "How are performance reviews and salary revisions done, and how often?", "Is this a new role or a backfill?", "What is the work-from-office or hybrid policy for this team?" Write your chosen questions in your notebook before each round so you do not blank at the end.')
    ],
    steps: ['Thank them and pick 2–3 prepared questions', 'Role: what success looks like in 90 days', 'Team: reviews, releases, on-call', 'Company: direction and stability', 'Close: restate interest and ask next steps'],
    mistakes: [
      'Saying "No, I have no questions".',
      'Asking things that are on the careers page.',
      'Asking about leave, perks or salary in a technical round.',
      'Asking ten questions when time is almost over.',
      'Asking a question and not listening to the answer.'
    ],
    failures: [
      'You join a team where on-call is every other week because you never asked.',
      'The interviewer’s final impression is that you were not really interested.',
      'You accept an offer for a team that is being restructured, which a direction question would have revealed.'
    ],
    tradeoffs: [
      ['Ask about challenges', 'Shows interest and gives real insight.', 'When it sounds like criticism of their product.', 'Phrase it as curiosity: "What is the most interesting problem right now?"'],
      ['Ask about stability', 'HR and hiring-manager rounds.', 'Junior engineers in a technical round, who may not know.', 'Ask about team changes and roadmap instead.'],
      ['Ask for feedback at the end', 'When the round felt friendly and open.', 'When it would make the interviewer uncomfortable.', 'Ask "Is there anything you would like me to clarify?"']
    ],
    questions: [
      ['Why should you always ask the interviewer questions?', 'It shows interest, helps me judge the job, and leaves a strong last impression.', 'Questions show that I am evaluating the role seriously, not just accepting anything. They also give me information I need, such as on-call load and team direction. A thoughtful question at the end is often what the interviewer remembers.', 'Do not say "you have already answered everything".',
        ['How many questions should you ask?', 'Two or three, depending on time left.'],
        ['What if they did answer everything?', 'Ask a follow-up on something they said, which shows you listened.']],
      ['What is a good question to ask a technical interviewer?', 'I ask about the team’s biggest technical challenge or how code review and releases work.', 'I like asking "What is the most interesting technical problem the team is working on right now?" because engineers enjoy answering it and it tells me about the real work. I might also ask how releases happen and how often. Both questions show I care about engineering quality.', 'Do not ask about leave or salary in a technical round.',
        ['What does a weekly release with feature flags tell you?', 'Mature continuous delivery and safer releases.'],
        ['What should worry you in their answer?', 'Vague answers, manual releases with frequent firefighting, or no testing culture.']],
      ['What should you ask a hiring manager?', 'I ask about success in 90 days, growth support and where the team is going.', 'I ask what they would expect me to achieve in the first 90 days, which shows I think about results. I ask how they support engineers growing toward senior roles. And I ask where they see the team in a year, which tells me about direction and stability.', 'Do not ask only about perks.',
        ['Why ask about the first 90 days?', 'It clarifies expectations and shows you plan for impact.'],
        ['How do you ask about stability politely?', '"How has the team changed over the last year, and what are the plans for the next?"']],
      ['How do you close an interview round?', 'I thank them, restate my interest with something specific, and ask about next steps.', 'I say thank you and mention something I enjoyed discussing. I restate in one sentence that the role fits what I am looking for. Then I ask about next steps and timeline.', 'Do not end abruptly or ask "Did I pass?".',
        ['Should you send a thank-you email?', 'A short one to the recruiter is fine and polite, especially after the final round.'],
        ['What if the round went badly?', 'Still close politely; interviewers often score better than candidates expect.']],
      ['Which questions help you judge job security?', 'Questions about team changes, roadmap ownership and, for startups, funding and runway.', 'I ask how the team has changed over the last year, how much of the roadmap the local team owns, and how the product is doing. In startups I ask politely about funding and runway. I listen for specific, confident answers.', 'Do not ask "Will there be layoffs?" bluntly in a technical round.',
        ['What is runway?', 'How many months a startup can operate with its current money before it needs more funding or profit.'],
        ['What does India team ownership mean in a GCC?', 'Whether India engineers own products and decisions or only execute tasks from abroad.']],
      ['How do you ask about on-call and workload without sounding lazy?', 'I frame it as wanting to understand production ownership and support.', 'I ask "What does on-call and production support look like for this team?" and "How do you handle incidents and follow-ups?" This shows I take ownership seriously while helping me understand workload. Their answer also shows how mature their operations are.', 'Do not ask "Will I have to work weekends?" as the first question.',
        ['What is a healthy on-call setup?', 'A clear rotation, runbooks, alerts with low noise, and time to fix root causes.'],
        ['What should you do if the answer sounds unhealthy?', 'Ask follow-ups in the HR or manager round and weigh it in your decision.']],
      ['What questions should you avoid?', 'Questions answered on their website, perk questions in technical rounds, and anything that sounds negative.', 'I avoid asking things I could read on their careers page, because it shows no preparation. I avoid leave, perks and salary until the HR round. I also avoid negative framing like "Why do people leave this team?" and ask about team changes instead.', 'Do not ask "What does your company do?".',
        ['Can you ask about work from home?', 'Yes, in the HR round, phrased neutrally.'],
        ['Can you ask why the position is open?', 'Yes: "Is this a new role or a backfill?" is neutral and useful.']],
      ['Scenario: there are only two minutes left when they ask "Any questions?". What do you do?', 'I ask one high-value question and close.', 'I ask the single most useful question, usually about the biggest challenge or next steps. Then I thank them and say I am interested in moving forward. Respecting their time leaves a better impression than squeezing in three questions.', 'Do not start a long list of questions.',
        ['Which question is the highest value?', 'Usually "What would success look like for me in the first 90 days?" or next steps.'],
        ['What if you have important questions left?', 'Ask the recruiter to set up a short call or answer by email.']],
      ['Scenario: the interviewer asks "Do you have any concerns about this role?". How do you answer?', 'I raise one real, small concern as a question, and stay positive.', 'I might say "One thing I want to understand better is the on-call load; could you tell me more?" This shows honesty and gives them a chance to address it. I end by saying the role still fits what I am looking for.', 'Do not say "No concerns at all" automatically or list many worries.',
        ['What if your concern is the salary?', 'Leave it for the HR discussion and keep this answer about the work.'],
        ['What if they ask whether you have doubts about your own fit?', 'Name a gap honestly and how you will close it quickly.']],
      ['Scenario: you want feedback at the end of a round. How do you ask?', 'I ask politely whether there is anything I should clarify, rather than "How did I do?".', 'I ask "Is there anything from today you would like me to clarify or expand on?" That gives me a chance to fix a weak answer without putting the interviewer on the spot. Many interviewers cannot share results, so I do not push.', 'Do not ask "Did I clear the round?".',
        ['What if they point out a weak answer?', 'Give a short, improved answer calmly; it can change the outcome.'],
        ['How do you get feedback after a rejection?', 'Ask the recruiter politely for one or two areas to improve.']]
    ],
    revision: [
      'Always ask two or three prepared questions.',
      'Role: what success looks like in 90 days.',
      'Team: code review, releases, on-call.',
      'Company: direction, team changes, roadmap ownership, runway.',
      'Close: thank, restate interest, ask next steps.',
      'Avoid perk or salary questions in technical rounds.'
    ],
    docs: [ask, intro]
  })
};
