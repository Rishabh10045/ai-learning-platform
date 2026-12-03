// Study Desk root host (GitHub Pages root and backend/server.mjs).
// Real Codex data + Codex persistence, rendered by the Study Desk v2 UI through ui/adapters/codex-adapter.js.
// Storage key, progress shape and account API are unchanged (progress.js / study-sync.js), so existing
// browser progress and study accounts keep working. ?today=YYYY-MM-DD pins the IST study date (tests only).
// Root switch done by Grok on 2026-11-22 while Codex was offline; the previous v1 host is in git history (app.js @ 76d7e56).
import { days, courses, START_DATE } from './curriculum.js';
import { courseOutline } from './course-outline.js';
import { studyLessons } from './study-data.js';
import { sessionQA, passCount, assessmentVersion } from './session-qa.js';
import { topicLessons } from './topic-lessons.js';
import { getTopic } from './topic-index.js';
import { lessonDiagrams } from './lesson-diagrams.js';
import { videosForDay } from './lesson-videos.js';
import { emptyProgress, passedAssessment, readProgress, storageKey, todayInIndia } from './progress.js';
import { applyStudyAction } from './study-actions.js';
import { defaultPreferences } from './study-planner.js';
import { StudySync, defaultSyncOrigin } from './study-sync.js';
import { accountCard, profileCard } from './study-panels.js';
import { profileStorage, profileStorageKey, StudyProfiles } from './study-profiles.js';
import { warmupLessons, depthPackets, stretchPlans } from './day-depth.js';
import { topicIndexV2, topicProgressStatus } from './topic-index-v2.js';
import { topicPagesLld } from './topic-pages-lld.js';
import { topicPagesLldPatterns } from './topic-pages-lld-patterns.js';
import { topicPagesLldMachines } from './topic-pages-lld-machines.js';
import { topicPagesLldCases } from './topic-pages-lld-cases.js';
import { topicPagesHld } from './topic-pages-hld.js';
import { topicPagesHldCases } from './topic-pages-hld-cases.js';
import { hldCode } from './topic-pages-hld-code.js';
import { hldPage } from './topic-pages-hld-format.js';
import { hldVideos } from './topic-pages-hld-media.js';
import { topicPagesCon } from './topic-pages-con.js';
import { topicPagesStory } from './topic-pages-story.js';
import { topicPagesSql } from './topic-pages-sql.js';
import { topicPagesJava } from './topic-pages-java.js';
import { topicPagesKafka } from './topic-pages-kafka.js';
import { topicPagesRedis } from './topic-pages-redis.js';
import { topicPagesResilience } from './topic-pages-resilience.js';
import { topicPagesSai } from './topic-pages-sai.js';
import { topicPagesLlm } from './topic-pages-llm.js';
import { topicPagesDsa } from './topic-pages-dsa.js';
import { topicPagesDevops } from './topic-pages-devops.js';
import { questionCatalog, dueQuestions, recallReadiness, recallId, studyStreak, RECALL_LABELS } from './topic-recall.js';
import { planDays, PLAN_WEEKS, currentPlanDay, planDaysBehind } from './topic-plan.js';
import { pickMockQuestions, mockSummary, MOCK_LEVELS, MOCK_LEVEL_LABELS, MOCK_COUNTS, MOCK_SECONDS } from './topic-mock.js';
import { aiPrompts, masterTutorPrompt, fillPrompt } from './topic-ai-prompts.js';
import { createCodexAdapter, createCodexHost, SIDECAR_KEY } from './ui/adapters/codex-adapter.js';

const S = window.StudyDeskSchedule, E = window.StudyDeskEngagement, qs = new URLSearchParams(location.search);
const codex = { days, courses, START_DATE, courseOutline, studyLessons, sessionQA, passCount, assessmentVersion, topicLessons, getTopic,
  lessonDiagrams, videosForDay, passedAssessment, readProgress, emptyProgress, storageKey, applyStudyAction, defaultPreferences, todayInIndia,
  warmupLessons, depthPackets, stretchPlans };
const pinned = S.isISO(qs.get('today')) ? qs.get('today') : null;
const today = () => pinned || todayInIndia();
const noticeEl = document.getElementById('notice');
const notice = text => { noticeEl.textContent = text || ''; noticeEl.hidden = !text; };

const adapter = createCodexAdapter({ S, E, codex });
const sync = new StudySync();
const profiles = new StudyProfiles(localStorage, sessionStorage);
let host;
let desk;

const localScope = () => profiles.current ? JSON.stringify(['profile', profiles.current]) : '';

function loadLearner() {
  const account = sync.account;
  const scope = account ? JSON.stringify(['server', account.origin, account.email]) : localScope();
  const storage = profileStorage(localStorage, scope);
  const accountSync = account ? {
    account,
    get current() { return sync.account === account ? sync.current : null; },
    save(action) {
      if (sync.account !== account) throw new Error('The active account changed. Retry the edit in the current account.');
      return sync.save(action);
    }
  } : null;
  host = createCodexHost({ S, E, adapter, codex, storage, sync: accountSync, today, onError: notice });
  window.STUDY_DESK.host = host;
}

window.STUDY_DESK = { adapter };
loadLearner();

const pill = () => sync.account ? { state: sync.current ? 'signed-in' : 'syncing', label: 'Account · ' + sync.account.email }
  : { state: 'local', label: profiles.current ? 'Profile · ' + profiles.current : 'Saved in this browser' };
function refresh() {
  desk?.update({ progress: host.progress(), sync: pill(), today: today() });
  renderAccount();
}
function localHasProgress() {
  try { const s = readProgress(localStorage); return Boolean(Object.keys(s.sessions).length || Object.keys(s.personalNotes).length || Object.keys(s.topicTakeaways).length || Object.keys(s.recall || {}).length); } catch { return false; }
}
let accountSlot = null;
function renderAccount(slot) {
  if (slot) accountSlot = slot;
  const body = accountSlot;
  if (!body || !body.isConnected) return;
  const server = () => accountCard({ sync, defaultOrigin: defaultSyncOrigin(), localHasProgress: localHasProgress(), storageWarning: '',
    login: async (origin, email, password) => { await sync.signIn(origin, email, password); loadLearner(); refresh(); },
    logout: async () => { await sync.signOut(); loadLearner(); refresh(); },
    pull: async () => { try { await sync.pull(); host.adopt(sync.current.state); refresh(); } catch (e) { notice(e.message); } },
    importLocal: async () => { try { await sync.importLocal(readProgress(localStorage)); host.adopt(sync.current.state); refresh(); } catch (e) { notice(e.message); } }
  });
  if (sync.account) {
    body.replaceChildren(server());
    return;
  }
  body.replaceChildren(profileCard({ id: profiles.current,
    signIn: async (id, password) => { await profiles.signIn(id, password); loadLearner(); refresh(); },
    signUp: async (id, password) => { await profiles.signUp(id, password); loadLearner(); refresh(); },
    signOut: () => { profiles.signOut(); loadLearner(); refresh(); }
  }));
  if (!profiles.current) {
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'Existing server account';
    details.append(summary, server());
    body.append(details);
  }
}

async function start() {
  if (sync.account) {
    try { await sync.pull(); host.adopt(sync.current.state); } catch (e) { notice(e.message); }
  }
  const res = S.resolveSessions(adapter.course);
  if (!res.ok) console.error('Study Desk: curriculum errors', res.errors);
  desk = window.StudyDesk.mount(document.getElementById('app'), {
    course: adapter.course, progress: host.progress(), today: today(), sync: pill(), quizLock: id => host.quizLock(id),
    layout: 'simple', headerLinks: [{ label: 'Account', href: '#account' }], renderAccount,
    roadmap: topicIndexV2, topicStatus: topicProgressStatus,
    topicPages: { ...topicPagesLld, ...topicPagesLldPatterns, ...topicPagesLldMachines, ...topicPagesLldCases, ...topicPagesHld, ...topicPagesHldCases, ...topicPagesCon, ...topicPagesStory, ...topicPagesSql, ...topicPagesJava, ...topicPagesKafka, ...topicPagesRedis, ...topicPagesResilience, ...topicPagesSai, ...topicPagesLlm, ...topicPagesDsa, ...topicPagesDevops },
    recall: { questionCatalog, dueQuestions, recallReadiness, recallId, studyStreak, labels: RECALL_LABELS },
    myPlan: { days: planDays, weeks: PLAN_WEEKS, current: currentPlanDay, behind: planDaysBehind },
    mock: { pick: pickMockQuestions, summary: mockSummary, levels: MOCK_LEVELS, levelLabels: MOCK_LEVEL_LABELS, counts: MOCK_COUNTS, seconds: MOCK_SECONDS },
    aiPrompts: { list: aiPrompts, master: masterTutorPrompt, fill: fillPrompt },
    onChange: async change => { const r = await host.change(change); refresh(); return r; }
  });
  window.STUDY_DESK.desk = desk;
  window.STUDY_DESK_PREVIEW = window.STUDY_DESK; // name kept for ui/checks
  document.body.dataset.previewReady = 'true';
  document.body.dataset.ready = 'true';
}
window.addEventListener('storage', event => {
  if (sync.account) return;
  const scope = localScope();
  if (event.key !== null && event.key !== profileStorageKey(storageKey, scope) &&
      event.key !== profileStorageKey(SIDECAR_KEY, scope)) return;
  host.reload(); refresh();
});
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || !sync.account || document.querySelector('textarea:focus')) return;
  try { await sync.pull(); host.adopt(sync.current.state); refresh(); } catch {}
});
start().catch(error => { console.error(error); notice('Study Desk could not start: ' + error.message); });
