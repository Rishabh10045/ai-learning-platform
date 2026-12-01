/*
 * Study Desk presentation layer v2 (subject-first). No build step, no dependencies.
 * Needs ui/engine/schedule-engine.js (window.StudyDeskSchedule) loaded first.
 *
 *   const desk = StudyDesk.mount(el, { course, progress, today, sync, onChange, onCoachAsk, headerLinks, engagement });
 *   desk.update({ progress, sync, today, course, engagement });
 *
 * Engagement (XP, level, streak, today's tasks, challenges, badges, activity, reminder
 * preferences) needs ui/engine/engagement-engine.js (window.StudyDeskEngagement). It is
 * derived from progress; options.engagement (collab/engagement-contract.md) overrides
 * field by field, and engagement:false turns the engagement UI off. Every change the UI
 * emits carries change.at (ISO timestamp) for the activity log.
 *
 * The UI never stores anything. Every user action calls onChange(change) with the
 * change shapes documented in schedule-engine.js applyChange(); the host persists
 * (Codex's progress.js / account sync) and calls update(). If onChange returns
 * { ok:false, reason } (or a Promise of it) the reason is shown to the learner.
 */
(function (global) {
  "use strict";
  var S = global.StudyDeskSchedule;
  function E() { return global.StudyDeskEngagement || null; }
  var STATUS = {
    "pending": { label: "Not started", icon: "○", cls: "is-pending" },
    "in-progress": { label: "In progress", icon: "◐", cls: "is-progress" },
    "complete": { label: "Complete", icon: "✓", cls: "is-complete" }
  };
  var TEST = {
    none: { label: "No test", icon: "–", cls: "is-pending" },
    locked: { label: "Test locked", icon: "🔒", cls: "is-locked" },
    unlocked: { label: "Test ready", icon: "▶", cls: "is-ready" },
    failed: { label: "Test: retry", icon: "↻", cls: "is-progress" },
    passed: { label: "Test passed", icon: "✓", cls: "is-complete" }
  };
  var KIND = { foundations: "Java foundations", revision: "Quick revision", lesson: "Main lesson", dsa: "DSA practice", stretch: "Stretch practice" };
  var VIEWS = [
    { id: "plan", label: "Session plan", suffix: "" },
    { id: "learn", label: "Videos & notes", suffix: "/learn" },
    { id: "practice", label: "Practice", suffix: "/practice" },
    { id: "revision", label: "Quick revision", suffix: "/revision" },
    { id: "my-notes", label: "My notes", suffix: "/my-notes" },
    { id: "coach", label: "AI coach", suffix: "/coach" },
    { id: "test", label: "Module test", suffix: "/test", optional: true }
  ];

  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === "text") el.textContent = v;
      else if (k === "class") el.className = v;
      else if (k.slice(0, 2) === "on" && typeof v === "function") el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, "");
      else el.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
    el.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
  }
  function fmtMin(m) { m = Math.round(m || 0); var hh = Math.floor(m / 60), mm = m % 60; return hh ? hh + "h" + (mm ? " " + mm + "m" : "") : mm + " min"; }
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function fmtDate(iso, withYear) {
    if (!iso) return "";
    var p = iso.split("-"), wd = S.DAY_NAMES[S.weekday(iso)].slice(0, 3);
    return wd + ", " + (+p[2]) + " " + MONTHS[+p[1] - 1] + (withYear ? " " + p[0] : "");
  }
  function fmtTime(hhmm) { if (!hhmm) return ""; var p = hhmm.split(":"), H = +p[0]; return ((H + 11) % 12 + 1) + ":" + p[1] + " " + (H < 12 ? "AM" : "PM"); }
  function badge(st, extra) { var s = STATUS[st] || STATUS.pending; return h("span", { class: "sd-badge " + s.cls + (extra ? " " + extra : "") }, h("span", { "aria-hidden": "true", text: s.icon }), " " + s.label); }
  function tbadge(st) { var s = TEST[st] || TEST.none; return h("span", { class: "sd-badge " + s.cls }, h("span", { "aria-hidden": "true", text: s.icon }), " " + s.label); }
  function meter(pct, label) {
    return h("span", { class: "sd-meter", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(pct), "aria-label": label || "Progress" },
      h("span", { style: "width:" + pct + "%" }));
  }
  function sourceChip(src) {
    if (!src) return null;
    return src.kind === "added" ? h("span", { class: "sd-chip sd-chip-added", title: src.note || "Supplementary content", text: "source: added" })
      : h("span", { class: "sd-chip sd-chip-gfg", title: (src.course || "GfG") + (src.ref ? " · " + src.ref : ""), text: "GfG · " + (src.ref || "mapped") });
  }

  function mount(root, opts) {
    if (!S) throw new Error("StudyDesk needs StudyDeskSchedule (ui/engine/schedule-engine.js) loaded first");
    opts = opts || {};
    var data = { course: opts.course, progress: S.normalize(opts.progress), today: opts.today || S.studyDayIST(), sync: opts.sync || null, engagement: opts.engagement };
    var state = { route: { view: "today" }, query: "", navOpen: false, toast: "", openModules: {}, focusLesson: null, drafts: {}, pendingNotes: {}, topicMode: "read", revealed: {}, recallDrafts: {} };
    var derived;
    // Simple layout (root app): 4 tabs (Home, My Plan, Practice, Library) + a More menu; the course drawer opens only on demand.
    var SIMPLE = opts.layout === "simple" && !!(opts.roadmap && opts.recall && opts.myPlan);
    root.classList.add("sd-root");
    root.classList.toggle("sd-simple", SIMPLE);
    root.innerHTML = "";

    function derive() {
      var idx = S.indexCourse(data.course), res = S.resolveSessions(data.course, idx);
      var cal = S.buildCalendar(data.course, data.progress, { idx: idx, resolved: res, today: data.today });
      var tp = S.todayPlan(data.course, data.progress, { idx: idx, resolved: res, today: data.today });
      derived = { idx: idx, res: res, cal: cal, today: tp, cont: S.continueTarget(data.course, data.progress), settings: S.settingsOf(data.course, data.progress) };
      derived.eng = null;
      if (E() && data.engagement !== false) {
        try { derived.eng = E().merge(E().derive(data.course, data.progress, data.today), data.engagement); }
        catch (err) { console.error("Study Desk: engagement could not be derived", err); derived.eng = null; }
      }
    }

    /* ---------- routing ---------- */
    function parseHash() {
      var raw = (location.hash || "").replace(/^#/, ""), hs;
      try { hs = decodeURIComponent(raw); } catch (e) { hs = raw; }   // malformed %-escapes must not crash routing (QA M1)
      var m = /^day-(\d+)(?:\/(learn|practice|revision|my-notes|coach|test))?$/.exec(hs);
      if (m) return { view: m[2] || "plan", day: +m[1], canonical: "day-" + (+m[1]) + (m[2] ? "/" + m[2] : "") };
      m = /^lesson\/(.+)$/.exec(hs);
      if (m) return { view: "lesson", lessonId: m[1] };
      if (hs === "index" && opts.roadmap) return { view: "index" };
      m = /^topic\/([a-z0-9-]+)$/.exec(hs);
      if (m && opts.roadmap) return { view: "topic", topicId: m[1] };
      if (hs === "revise" && opts.recall) return { view: "revise" };
      if (hs === "mock" && opts.recall && opts.mock) return { view: "mock" };
      if (hs === "plan" && opts.myPlan && opts.roadmap) return { view: "myplan" };   // My Plan ("plan" is the Session view name)
      if (hs === "prompts" && opts.aiPrompts) return { view: "prompts" };
      if (hs === "practice" && opts.recall && opts.roadmap) return { view: "practice" };
      if (hs === "library" && opts.roadmap) return { view: "library" };
      m = /^library\/([a-z0-9-]+)$/.exec(hs);
      if (m && opts.roadmap) return { view: "library", subjectId: m[1] };
      if (hs === "course-today") return { view: "course-today" };
      if (hs === "course" || hs === "calendar" || hs === "today" || hs === "activity" || hs === "settings" || hs === "account") return { view: hs };
      if (!hs) return { view: "today" };
      return { view: "not-found", raw: hs };
    }
    function sessionOfLesson(id) {
      for (var i = 0; i < derived.res.sessions.length; i++) {
        var r = derived.res.sessions[i];
        if ((r.warmup && r.warmup.id === id) || r.lessons.concat(r.dsa).some(function (l) { return l.id === id; })) return r.n;
      }
      return null;
    }
    function onHash() {
      var r = parseHash();
      if (r.view === "lesson") {
        var n = sessionOfLesson(r.lessonId);
        if (n) { state.focusLesson = r.lessonId; history.replaceState(null, "", "#day-" + n + "/learn"); r = { view: "learn", day: n }; }
        else r = { view: "not-found", raw: "lesson/" + r.lessonId };
      }
      // #day-01 -> #day-1: one URL per page (QA L5).
      if (r.canonical && location.hash !== "#" + r.canonical) history.replaceState(null, "", "#" + r.canonical);
      state.route = r; setNav(false); if (SIMPLE) setMore(false); render(true);
    }

    /* ---------- change plumbing ---------- */
    function emit(change) {
      change.date = change.date || data.today;
      change.at = change.at || new Date().toISOString();   // activity log + last-activity time (engagement contract)
      var out;
      try { out = opts.onChange ? opts.onChange(change) : null; } catch (e) { out = Promise.reject(e); }
      return Promise.resolve(out).then(function (r) {
        if (r && r.ok === false) toast(r.reason || "Could not save that change");
        else if (r && r.result && r.result.total) toast((change.type === "test" ? "Test" : "Lesson check") + ": " + r.result.right + "/" + r.result.total + " (" + r.result.pct + "%). " + (r.result.passed ? "Passed." : "Need " + r.result.passPct + "% to pass.") + (r.result.keptPass ? " Your earlier pass still counts." : ""));
        return r || { ok: true };
      }, function (e) { toast("Host could not save: " + (e && e.message || e)); return { ok: false, reason: String(e && e.message || e) }; });
    }
    // Notes are saved 600 ms after typing stops; anything pending is flushed when the page hides, unloads or the field loses focus (QA M2).
    function flushNotes() {
      Object.keys(state.pendingNotes).forEach(function (k) { var pn = state.pendingNotes[k]; clearTimeout(pn.timer); delete state.pendingNotes[k]; pn.save(); });
    }
    function onVis() { if (document.visibilityState === "hidden") flushNotes(); }
    window.addEventListener("pagehide", flushNotes);
    window.addEventListener("beforeunload", flushNotes);
    document.addEventListener("visibilitychange", onVis);
    function toast(msg) { state.toast = msg; toastEl.textContent = msg; toastEl.hidden = !msg; clearTimeout(toast.t); toast.t = setTimeout(function () { toastEl.hidden = true; }, 6000); }

    /* ---------- chrome ---------- */
    var skip = h("a", { class: "sd-skip", href: "#sd-main", onclick: function (e) { e.preventDefault(); main.focus(); } }, "Skip to content");
    var navToggle = h("button", { type: "button", class: "sd-navtoggle", "aria-controls": "sd-sidebar", "aria-expanded": "false", onclick: function () { setNav(!state.navOpen); } }, "☰ Course");
    var brand = h("a", { class: "sd-brand", href: "#today" }, h("span", { class: "sd-logo", "aria-hidden": "true", text: "▤" }), h("span", { class: "sd-brand-txt" }, h("strong", { class: "sd-title" }), h("small", { class: "sd-subtitle" })));
    var syncEl = h("span", { class: "sd-sync", role: "status" });
    var overall = h("div", { class: "sd-overall" });
    var links = h("nav", { class: "sd-toplinks", "aria-label": "Pages" });
    var tabsNav = h("nav", { class: "sd-maintabs", "aria-label": "Main" });
    var moreBtn = h("button", { type: "button", class: "sd-morebtn", id: "sd-morebtn", "aria-haspopup": "true", "aria-expanded": "false", "aria-controls": "sd-more" },
      h("span", { class: "sd-morebtn-ico", "aria-hidden": "true", text: "☰" }), h("span", { class: "sd-morebtn-t", text: "More" }));
    var moreUl = h("ul", { class: "sd-more-list" });
    var morePanel = h("div", { class: "sd-more", id: "sd-more", hidden: true }, h("p", { class: "sd-more-h", text: "More" }), moreUl, h("div", { class: "sd-more-foot" }, syncEl, overall));
    var topbar = SIMPLE
      ? h("header", { class: "sd-topbar" }, brand, tabsNav, h("div", { class: "sd-morewrap" }, moreBtn, morePanel))
      : h("header", { class: "sd-topbar" }, navToggle, brand, links, syncEl, overall);
    var search = h("input", { type: "search", class: "sd-search", id: "sd-search", placeholder: "Search lessons, sessions, IDs…", autocomplete: "off", "aria-describedby": "sd-search-count" });
    var searchCount = h("p", { class: "sd-search-count", id: "sd-search-count", "aria-live": "polite" });
    var sideNav = h("ul", { class: "sd-sidenav" });
    var tree = h("div", { class: "sd-tree" });
    var sideSessions = h("ol", { class: "sd-daylist", "aria-label": "Sessions" });
    var sessionsBox = h("details", { class: "sd-sessions" }, h("summary", { class: "sd-side-h" }, "All sessions"), sideSessions);
    function navReturn() { return SIMPLE ? moreBtn : navToggle; }
    var navClose = h("button", { type: "button", class: "sd-navclose", onclick: function () { setNav(false); navReturn().focus(); } }, "✕ Close");
    var sidebar = h("nav", { class: "sd-sidebar", id: "sd-sidebar", "aria-label": "Course navigation" }, navClose, sideNav,
      h("label", { class: "sd-search-label", for: "sd-search", text: "Find a lesson or session" }), search, searchCount,
      h("h2", { class: "sd-side-h", text: "Subjects" }), tree, sessionsBox);
    var scrim = h("div", { class: "sd-scrim", hidden: true, onclick: function () { setNav(false); } });
    var main = h("main", { class: "sd-main", id: "sd-main", tabindex: "-1" });
    var toastEl = h("div", { class: "sd-toast", role: "status", "aria-live": "polite", hidden: true });
    root.appendChild(h("div", { class: "sd-shell" }, skip, topbar, h("div", { class: "sd-body" }, sidebar, scrim, main), toastEl));

    search.addEventListener("input", function () { state.query = search.value; renderSidebar(); });
    search.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { var f = sidebar.querySelector(".sd-tree a, .sd-daylist a"); if (f) f.click(); }
      if (e.key === "ArrowDown") { var g = tree.querySelector("summary, a"); if (g) { e.preventDefault(); g.focus(); } }
    });
    sidebar.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      if (document.activeElement === search) return;
      var items = Array.prototype.slice.call(sidebar.querySelectorAll(".sd-sidenav a, summary, .sd-tree a, .sd-daylist a")).filter(function (x) { return x.offsetParent !== null; });
      var i = items.indexOf(document.activeElement); if (i < 0) return;
      e.preventDefault();
      var nx = items[i + (e.key === "ArrowDown" ? 1 : -1)];
      if (nx) nx.focus();
    });
    function onKey(e) {
      if (state.moreOpen && e.key === "Escape") { setMore(false); moreBtn.focus(); return; }
      if (!state.navOpen) return;
      if (e.key === "Escape") { setNav(false); navReturn().focus(); return; }
      if (e.key !== "Tab") return;
      // Keep Tab cycling inside the open drawer instead of escaping to the browser chrome (QA M15).
      var f = Array.prototype.filter.call(sidebar.querySelectorAll("a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex='-1'])"),
        function (el) {
          if (el.disabled || !el.getClientRects().length) return false;
          var d = el.closest("details:not([open])");   // content of a closed <details> is not tabbable, its summary is
          return !d || (el.tagName === "SUMMARY" && el.parentElement === d);
        });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], a = document.activeElement, inside = sidebar.contains(a);
      if (!inside || (e.shiftKey && a === first) || (!e.shiftKey && a === last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    }
    document.addEventListener("keydown", onKey);
    // While the drawer is open, everything outside it is inert so Tab cannot reach content behind the scrim (QA M15).
    function setInert(el, on) { if (!el) return; if (on) { el.setAttribute("inert", ""); el.inert = true; } else { el.removeAttribute("inert"); el.inert = false; } }
    function setNav(open) {
      state.navOpen = open; root.classList.toggle("sd-nav-open", open); navToggle.setAttribute("aria-expanded", open ? "true" : "false"); scrim.hidden = !open;
      [main, topbar, skip, toastEl].forEach(function (el) { setInert(el, open); });
      Array.prototype.forEach.call(document.body.children, function (el) { if (!el.contains(root)) setInert(el, open); });
      if (open) { var f = sidebar.querySelector("a[aria-current], a, input"); if (f) f.focus(); }
    }

    /* ---------- More menu (simple layout) ---------- */
    function setMore(open) {
      state.moreOpen = open; morePanel.hidden = !open; moreBtn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) { var f = morePanel.querySelector("a, button"); if (f) f.focus(); }
    }
    moreBtn.addEventListener("click", function (e) { e.stopPropagation(); setMore(!state.moreOpen); });
    function onDocClick(e) { if (state.moreOpen && !morePanel.contains(e.target) && e.target !== moreBtn) setMore(false); }
    document.addEventListener("click", onDocClick);
    morePanel.addEventListener("click", function (e) { if (e.target.closest("a")) setMore(false); });
    var TAB_ICONS = { today: "⌂", plan: "✓", practice: "↻", library: "▦" };
    function activeTab() {
      var v = state.route.view;
      if (state.route.day) return null;
      if (v === "today") return "today";
      if (v === "myplan") return "plan";
      if (v === "revise" || v === "practice" || v === "mock") return "practice";
      if (v === "library" || v === "topic" || v === "index") return "library";
      return null;
    }
    function renderTabs() {
      tabsNav.innerHTML = "";
      var due = dueList().length, cur = activeTab();
      [["today", "Home", "#today"], ["plan", "My Plan", "#plan"], ["practice", "Practice", "#practice"], ["library", "Library", "#library"]].forEach(function (t) {
        tabsNav.appendChild(h("a", { class: "sd-maintab", href: t[2], "data-tab": t[0], "aria-current": cur === t[0] ? "page" : null,
          "aria-label": t[0] === "practice" ? "Practice, " + due + " due today" : null },
          h("span", { class: "sd-maintab-ico", "aria-hidden": "true", text: TAB_ICONS[t[0]] }), h("span", { class: "sd-maintab-t", text: t[1] }),
          t[0] === "practice" && due ? h("span", { class: "sd-maintab-badge", "aria-hidden": "true", text: String(due) }) : null));
      });
      moreUl.innerHTML = "";
      var items = [["#index", "≡", "Index & search", "Every subject and topic on one page"]];
      if (opts.aiPrompts) items.push(["#prompts", "✎", "AI Tutor Prompts", "Copy-paste prompts for free ChatGPT or Grok"]);
      items.push(["#course", "▤", "Course (56-day sessions)", "The older day-by-day course"], ["#course-today", "☀", "Today's course session", "Session plan, day off and minutes"], ["#calendar", "▦", "Calendar", "Session dates"]);
      if (derived.eng) items.push(["#activity", "★", "Activity & XP", "Streak, XP and history"], ["#settings", "⚙", "Reminders", "Reminder times"]);
      (opts.headerLinks || []).forEach(function (l) { items.push([l.href, "◉", l.label, l.href === "#account" ? "Sign in to sync progress" : ""]); });
      items.forEach(function (x) {
        moreUl.appendChild(h("li", null, h("a", { class: "sd-more-a", href: x[0], "aria-current": location.hash === x[0] ? "page" : null },
          h("span", { class: "sd-more-ico", "aria-hidden": "true", text: x[1] }), h("span", { class: "sd-more-txt" }, h("strong", { text: x[2] }), x[3] ? h("small", { text: x[3] }) : null))));
      });
      moreUl.appendChild(h("li", null, h("button", { type: "button", class: "sd-more-a", id: "sd-more-find", onclick: function () { setMore(false); setNav(true); } },
        h("span", { class: "sd-more-ico", "aria-hidden": "true", text: "⌕" }), h("span", { class: "sd-more-txt" }, h("strong", { text: "Find a lesson or session" }), h("small", { text: "Search the course lessons" })))));
    }

    function render(focus) {
      derive(); renderChrome(); if (SIMPLE) renderTabs(); renderSidebar(); renderMain();
      if (focus) { var hd = main.querySelector("h1"); if (hd) { hd.setAttribute("tabindex", "-1"); hd.focus({ preventScroll: true }); } window.scrollTo(0, 0); }
      if (state.focusSection) { var sec = document.getElementById(state.focusSection); if (sec) sec.scrollIntoView({ block: "start" }); state.focusSection = null; }
      if (state.focusLesson) { var el = document.getElementById("lesson-" + state.focusLesson); if (el) el.scrollIntoView({ block: "start" }); state.focusLesson = null; }
    }

    function renderChrome() {
      var c = data.course;
      brand.querySelector(".sd-title").textContent = c.title || "Study Desk";
      brand.querySelector(".sd-subtitle").textContent = SIMPLE ? "Java backend interview prep" : (c.subtitle || "");
      links.innerHTML = "";
      (opts.headerLinks || []).forEach(function (l) { links.appendChild(h("a", { class: "sd-toplink", href: l.href, text: l.label })); });
      var sy = data.sync; syncEl.innerHTML = "";
      if (sy) { syncEl.className = "sd-sync is-" + (sy.state || "local"); syncEl.appendChild(h("span", { "aria-hidden": "true", text: sy.state === "signed-in" ? "☁" : sy.state === "error" ? "!" : sy.state === "syncing" ? "↻" : "▣" })); syncEl.appendChild(document.createTextNode(" " + (sy.label || sy.state))); }
      syncEl.hidden = !sy;
      var done = derived.cal.statuses.filter(function (s) { return s.status === "complete"; }).length, total = derived.res.count;
      overall.innerHTML = "";
      overall.appendChild(h("span", { class: "sd-overall-txt", text: done + "/" + total + " sessions" }));
      overall.appendChild(meter(total ? Math.round(done * 100 / total) : 0, "Sessions complete"));
      document.title = titleFor() + " · " + (c.title || "Study Desk");
    }
    function titleFor() {
      var r = state.route;
      if (r.day) { var v = VIEWS.find(function (x) { return x.id === r.view; }); return "Session " + r.day + (v && v.id !== "plan" ? " · " + v.label : ""); }
      if (r.view === "library" && r.subjectId) { var ls = (opts.roadmap.subjects || []).find(function (x) { return x.id === r.subjectId; }); return ls ? ls.title + " · Library" : "Library"; }
      return { today: SIMPLE ? "Home" : "Today", "course-today": "Today's course session", practice: "Practice", library: "Library", course: "Course", calendar: "Calendar", index: "Index", topic: "Topic", revise: "Due today", myplan: "My Plan", mock: "Mock interview", prompts: "AI Tutor Prompts", activity: "Activity & XP", settings: "Reminder settings" }[r.view] || "Not found";
    }

    function matchText(q, hay) { return q.toLowerCase().split(/\s+/).filter(Boolean).every(function (t) { return hay.toLowerCase().indexOf(t) >= 0; }); }

    function renderSidebar() {
      var r = state.route, q = state.query.trim();
      sideNav.innerHTML = "";
      sideNav.hidden = SIMPLE;
      var navItems = [["today", "Today", "☀"]];
      if (opts.myPlan && opts.roadmap) navItems.push(["plan", "My Plan", "✓"]);
      if (opts.roadmap) navItems.push(["index", "Index", "≡"]);
      if (opts.recall && opts.roadmap) navItems.push(["revise", "Due today (" + dueList().length + ")", "↻"]);
      if (opts.recall && opts.roadmap && opts.mock) navItems.push(["mock", "Mock interview", "⏱"]);
      if (opts.aiPrompts) navItems.push(["prompts", "AI Tutor Prompts", "✎"]);
      navItems.push(["course", "Course", "▦"], ["calendar", "Calendar", "▤"]);
      navItems.concat(derived.eng ? [["activity", "Activity", "★"], ["settings", "Reminders", "⚙"]] : []).forEach(function (x) {
        sideNav.appendChild(h("li", null, h("a", { href: "#" + x[0], class: "sd-sidelink", "aria-current": r.view === x[0] || (x[0] === "plan" && r.view === "myplan") ? "page" : null }, h("span", { "aria-hidden": "true", text: x[2] + " " }), x[1])));
      });
      tree.innerHTML = "";
      var curLessons = {};
      var focusN = r.day || (derived.cont && derived.cont.n);
      if (focusN) { var rs = derived.res.sessions[focusN - 1]; if (rs) (rs.warmup ? [rs.warmup] : []).concat(rs.lessons, rs.dsa).forEach(function (l) { curLessons[l.id] = r.day ? 1 : 2; }); }
      var hits = 0;
      derived.idx.subjects.forEach(function (s) {
        var sp = S.subjectProgress(s, data.progress), anyHit = false;
        var body = h("div", { class: "sd-tree-body" });
        s.modules.forEach(function (m) {
          var mp = S.moduleProgress(m, data.progress);
          var lis = [];
          m.lessons.forEach(function (l) {
            var hay = [l.id, l.title, s.title, m.title, l.source && l.source.kind === "added" ? "added" : "gfg"].join(" ");
            if (q && !matchText(q, hay)) return;
            hits++; anyHit = true;
            var st = S.lessonState(l, data.progress), n = sessionOfLesson(l.id);
            lis.push(h("li", null, h("a", { class: "sd-treelink " + STATUS[st].cls, href: "#lesson/" + l.id, "aria-current": curLessons[l.id] === 1 ? "true" : null },
              h("span", { class: "sd-ticon", "aria-hidden": "true", text: STATUS[st].icon }),
              h("span", { class: "sd-tl-txt" }, l.title, h("small", { text: l.id + (n ? " · S" + n : "") })),
              h("span", { class: "sd-vh", text: ", " + STATUS[st].label }))));
          });
          if (m.test && (!q || matchText(q, m.title + " test " + m.id))) {
            var ts = S.testState(m, data.progress), tn = derived.res.sessions.find(function (x) { return x.test === m.id; });
            lis.push(h("li", null, h("a", { class: "sd-treelink sd-testlink " + TEST[ts].cls, href: tn ? "#day-" + tn.n + "/test" : "#course" },
              h("span", { class: "sd-ticon", "aria-hidden": "true", text: TEST[ts].icon }), h("span", { class: "sd-tl-txt" }, m.test.title || "Module test", h("small", { text: TEST[ts].label })))));
            anyHit = true;
          }
          if (!lis.length) return;
          var open = q ? true : state.openModules[m.id] != null ? state.openModules[m.id] : lis.length && Object.keys(curLessons).some(function (id) { return m.lessons.some(function (l) { return l.id === id; }); });
          var det = h("details", { class: "sd-mod", open: !!open },
            h("summary", null, h("span", { class: "sd-mod-t", text: m.title }), h("span", { class: "sd-mod-c", text: mp.done + "/" + mp.total }), meter(mp.pct, m.title + " progress")),
            h("ul", null, lis));
          det.addEventListener("toggle", function () { if (!q) state.openModules[m.id] = det.open; });
          body.appendChild(det);
        });
        if (q && !anyHit) return;
        tree.appendChild(h("section", { class: "sd-subj" + (s.dsa ? " sd-subj-dsa" : "") },
          h("div", { class: "sd-subj-h" }, h("span", { class: "sd-dot", style: "background:" + (s.color || "#888"), "aria-hidden": "true" }), h("strong", { text: s.title }),
            s.daily ? h("span", { class: "sd-chip sd-chip-daily", text: "daily" }) : null, h("span", { class: "sd-subj-pct", text: sp.pct + "%" })),
          meter(sp.pct, s.title + " progress"), body));
      });
      sideSessions.innerHTML = "";
      var sHits = 0;
      derived.res.sessions.forEach(function (rs) {
        var subj = derived.idx.subjectById[rs.subjectId] || {}, ent = (derived.cal.byN[rs.n] || [])[0];
        var hay = ["session " + rs.n, "day " + rs.n, "day-" + rs.n, subj.title, rs.lessons.concat(rs.dsa).map(function (l) { return l.id + " " + l.title; }).join(" "), ent ? fmtDate(ent.date, true) : ""].join(" ");
        if (q && !matchText(q, hay)) return;
        sHits++;
        var st = derived.cal.statuses[rs.n - 1].status;
        sideSessions.appendChild(h("li", null, h("a", { class: "sd-daylink " + STATUS[st].cls, href: "#day-" + rs.n, "aria-current": r.day === rs.n ? "page" : null },
          h("span", { class: "sd-daynum", "aria-hidden": "true", text: rs.n }),
          h("span", { class: "sd-tl-txt" }, subj.title || rs.subjectId, h("small", { text: (ent ? fmtDate(ent.date) + " · " : "") + rs.lessons.map(function (l) { return l.id; }).join(", ") })),
          h("span", { class: "sd-vh", text: ", " + STATUS[st].label }))));
      });
      if (q) sessionsBox.open = sHits > 0;
      sessionsBox.querySelector("summary").textContent = "All sessions (" + derived.res.count + ")";
      searchCount.textContent = q ? hits + " lesson" + (hits === 1 ? "" : "s") + ", " + sHits + " session" + (sHits === 1 ? "" : "s") + " match" : "";
    }

    /* ---------- main ---------- */
    function renderMain() {
      main.innerHTML = "";
      var r = state.route;
      main.dataset.view = r.view; main.dataset.day = r.day || "";
      if (data.sync && data.sync.state === "error" && data.sync.detail) main.appendChild(h("div", { class: "sd-alert", role: "alert" }, h("strong", { text: "Not saved: " }), data.sync.detail));
      if (!derived.res.ok) main.appendChild(h("div", { class: "sd-alert", role: "alert" }, h("strong", { text: "Curriculum check failed: " }), derived.res.errors.slice(0, 5).join(" · ") + (derived.res.errors.length > 5 ? " …" : "")));
      if (r.view === "today") return SIMPLE ? viewHome() : viewToday();
      if (r.view === "course-today") return viewToday();
      if (r.view === "library" && opts.roadmap) return viewLibrary(r.subjectId);
      if (r.view === "index" && opts.roadmap) return viewIndex();
      if (r.view !== "mock") stopMockTimer();
      if ((r.view === "revise" || (r.view === "practice" && !r.day)) && opts.recall && opts.roadmap) return viewRevise();
      if (r.view === "mock" && opts.recall && opts.roadmap && opts.mock) return viewMock();
      if (r.view === "myplan" && opts.myPlan && opts.roadmap) return viewMyPlan();
      if (r.view === "prompts" && opts.aiPrompts) return viewPrompts();
      if (r.view === "topic" && opts.roadmap) return viewTopic(r.topicId);
      if (r.view === "course") return viewCourse();
      if (r.view === "calendar") return viewCalendar();
      if (r.view === "activity" && derived.eng) return viewActivity();
      if (r.view === "settings" && derived.eng) return viewSettings();
      if (r.view === "account" && opts.renderAccount) {
        var slot = h("div", { class: "sd-account-slot" });
        add(main, [h("header", { class: "sd-hero" }, h("p", { class: "sd-eyebrow", text: "Account" }), h("h1", { text: "Study account" }),
          h("p", { class: "sd-muted", text: "Without an account, progress is saved in this browser only. Sign in to the study server to use the same progress in every browser." })), slot]);
        opts.renderAccount(slot);
        return;
      }
      if (r.day && derived.res.sessions[r.day - 1]) return viewSession(derived.res.sessions[r.day - 1], r.view);
      main.dataset.view = "not-found";
      add(main, [h("h1", { text: "Not in this plan" }), h("p", { text: "There is no page for “" + (r.raw || "day-" + r.day) + "”. This plan has " + derived.res.count + " sessions." }), h("p", null, h("a", { href: "#today", text: "Go to Today" }))]);
    }

    // Practice items flagged stretch:true (with minutes) form the long-day stretch plan.
    function stretchPlan(rs) {
      var items = [];
      rs.lessons.concat(rs.dsa, rs.warmup ? [rs.warmup] : []).forEach(function (l) { (l.practice || []).forEach(function (p) { if (p.stretch) items.push(p); }); });
      if (!items.length) return null;
      return h("ol", { class: "sd-stretchplan" }, items.map(function (p) {
        return h("li", null, h("a", { href: "#day-" + rs.n + "/practice", text: p.title }), p.minutes ? h("span", { class: "sd-muted", text: " · " + fmtMin(p.minutes) }) : null);
      }));
    }
    function blockList(entry, rs) {
      var ol = h("ol", { class: "sd-timeline" });
      entry.blocks.forEach(function (b) {
        var st = blockState(b, rs);
        var target = b.kind === "revision" ? "#day-" + rs.n + "/revision" : b.kind === "dsa" || b.kind === "stretch" ? "#day-" + rs.n + "/practice" : "#day-" + rs.n + "/learn";
        ol.appendChild(h("li", { class: "sd-tblock sd-k-" + b.kind + " " + STATUS[st].cls },
          h("div", { class: "sd-tb-time" }, b.start ? h("span", { text: fmtTime(b.start) }) : h("span", { text: "Any time" }), h("small", { text: fmtMin(b.minutes) })),
          h("div", { class: "sd-tb-body" }, h("span", { class: "sd-kind", text: KIND[b.kind] }), h("a", { href: target, class: "sd-tb-title", text: b.title }),
            b.kind === "stretch" ? h("small", { class: "sd-muted", text: "Extra practice on today’s lessons and DSA. Not needed to finish the session." }) : null,
            b.kind === "stretch" ? stretchPlan(rs) : null,
            b.lessonIds && b.lessonIds.length && b.kind !== "stretch" ? h("small", { class: "sd-muted" }, b.lessonIds.map(function (id) { return h("code", { text: id }); })) : null),
          b.kind === "stretch" ? null : badge(st)));
      });
      return ol;
    }
    function blockState(b, rs) {
      if (b.kind === "revision") return data.progress.revisions[rs.id] ? "complete" : "pending";
      var ls = (b.lessonIds || []).map(function (id) { return derived.idx.lessonById[id] && S.lessonState(derived.idx.lessonById[id].lesson, data.progress); }).filter(Boolean);
      if (!ls.length) return "pending";
      if (ls.every(function (x) { return x === "complete"; })) return "complete";
      return ls.some(function (x) { return x !== "pending"; }) ? "in-progress" : "pending";
    }

    function continueCard() {
      var c = derived.cont;
      if (!c) return h("section", { class: "sd-card sd-continue is-complete" }, h("h2", { text: "All sessions complete" }), h("p", { text: "Every session in this plan is done. Time for interview mode." }));
      var title, href, sub;
      if (c.kind === "test") { var m = derived.idx.moduleById[c.moduleId].module; title = m.test.title; href = "#day-" + c.n + "/test"; sub = TEST[c.state].label; }
      else { title = c.lesson.title; href = c.kind === "dsa" ? "#day-" + c.n + "/practice" : "#lesson/" + c.lesson.id; sub = STATUS[c.state].label + " · " + c.lesson.id; }
      var subj = derived.idx.subjectById[derived.res.sessions[c.n - 1].subjectId];
      return h("section", { class: "sd-card sd-continue", "aria-labelledby": "sd-cont-h" },
        h("div", null, h("p", { class: "sd-eyebrow", text: "Continue studying · Session " + c.n + " · " + (c.kind === "dsa" ? "DSA in Java" : subj.title) }),
          h("h2", { id: "sd-cont-h", text: title }), h("p", { class: "sd-muted", text: sub })),
        h("a", { class: "sd-btn sd-btn-primary sd-cont-btn", href: href }, c.state === "pending" || c.state === "locked" || c.state === "unlocked" ? "Start ▸" : "Resume ▸"));
    }

    function viewToday() {
      var tp = derived.today, e = tp.entry;
      var head = h("header", { class: "sd-hero" });
      var dateLine = fmtDate(data.today, true);
      if (tp.finished) {
        add(head, [h("p", { class: "sd-eyebrow", text: "Today · " + dateLine }), h("h1", { text: "Plan complete" })]);
        add(main, [head, continueCard()]); return;
      }
      if (!e) { add(main, [h("h1", { text: "Today" }), h("p", { text: "No session is scheduled for " + dateLine + "." })]); return; }
      var rs = e.n ? derived.res.sessions[e.n - 1] : derived.res.sessions[e.carries - 1];
      var subj = derived.idx.subjectById[rs.subjectId];
      var eyebrow = tp.beforeStart ? "Starts " + fmtDate(e.date, true) + " · today is " + fmtDate(data.today) : "Today · " + dateLine;
      add(head, [h("p", { class: "sd-eyebrow", text: eyebrow }),
        h("h1", null, (e.unavailable ? "Day off · " : "Session " + e.n + " of " + derived.res.count + " · ") + subj.title + " + DSA"),
        h("div", { class: "sd-hero-meta" },
          e.unavailable ? h("span", { class: "sd-badge is-off" }, h("span", { "aria-hidden": "true", text: "⊘" }), " Unavailable") : badge(e.status, "sd-badge-lg"),
          h("span", { class: "sd-chip sd-chip-budget", text: (e.budget.kind === "weekend" ? "Weekend long day · " + e.budget.dayName + " · " : e.budget.dayName + " · ") + fmtMin(e.budget.minutes) + (e.budget.stretch ? " (" + fmtMin(coreMin()) + " core + " + fmtMin(e.budget.stretch) + " stretch)" : "") }),
          e.carried ? h("span", { class: "sd-chip sd-chip-carry", text: "Carried forward: unfinished from an earlier date" }) : null,
          e.budget.short ? h("span", { class: "sd-chip sd-chip-carry", text: "Short day: the core is scaled down; unfinished work carries forward" }) : null)]);
      if (derived.eng) head.appendChild(engStrip(derived.eng));
      main.appendChild(head);
      if (opts.recall && opts.roadmap) main.appendChild(startHere(rs));
      main.appendChild(continueCard());
      if (derived.eng) main.appendChild(engToday(derived.eng));
      if (e.unavailable) {
        main.appendChild(h("section", { class: "sd-card sd-offcard" }, h("h2", { text: e.reason === "zero-minutes" ? "0 minutes planned on " + fmtDate(e.date) + ": day off" : "You marked " + fmtDate(e.date) + " as unavailable" }),
          h("p", { text: "Session " + e.carries + " stays pending and moves to your next available date. Nothing is skipped." })));
      } else {
        main.appendChild(h("section", { class: "sd-card", "aria-labelledby": "sd-tl-h" }, h("div", { class: "sd-card-h" }, h("h2", { id: "sd-tl-h", text: "Tonight’s plan" }),
          h("a", { href: "#day-" + rs.n, class: "sd-link", text: "Open session " + rs.n + " ▸" })), blockList(e, rs),
          h("p", { class: "sd-muted", text: e.n === 1 ? "Day 1 uses the " + fmtMin(derived.settings.core.revision) + " revision slot for Java foundations (" + (rs.warmup ? rs.warmup.id : "warm-up") + ")." : "From Day 2: " + fmtMin(derived.settings.core.revision) + " revision, " + fmtMin(derived.settings.core.lesson) + " main lesson, " + fmtMin(derived.settings.core.dsa) + " DSA." })));
      }
      main.appendChild(dayControls(e));
      main.appendChild(upcoming(e.date));
    }

    function coreMin() { var c = derived.settings.core; return c.revision + c.lesson + c.dsa; }
    // Minutes: 0 = day off, otherwise min..max. Invalid input is refused with a message (QA M7).
    function readMinutes(input) {
      var v = String(input.value).trim(), lo = S.DEFAULTS.minMinutes, hi = S.DEFAULTS.maxMinutes, n = Math.round(+v);
      if (v === "" || isNaN(n) || (n !== 0 && (n < lo || n > hi))) { toast("Enter 0 (day off) or " + lo + "–" + hi + " minutes."); input.setAttribute("aria-invalid", "true"); input.focus(); return null; }
      input.removeAttribute("aria-invalid"); return n;
    }
    function dayControls(e) {
      var d = e.date, set = derived.settings, wd = S.weekday(d), lo = S.DEFAULTS.minMinutes, hi = S.DEFAULTS.maxMinutes;
      var off = h("input", { type: "checkbox", id: "sd-off", checked: !!set.unavailable[d] });
      off.addEventListener("change", function () { emit({ type: "unavailable", date: d, value: off.checked }); });
      var mins = h("input", { type: "number", id: "sd-mins", min: "0", max: String(hi), step: "15", value: String(e.budget.minutes), class: "sd-num", disabled: !!set.unavailable[d], "aria-describedby": "sd-mins-help" });
      var wdMins = h("input", { type: "number", id: "sd-wdmins", min: "0", max: String(hi), step: "15", value: String(set.dailyMinutes[wd]), class: "sd-num", "aria-describedby": "sd-mins-help" });
      var c = set.core, we = set.dailyMinutes[6], su = set.dailyMinutes[0], wk = set.dailyMinutes[1];
      return h("section", { class: "sd-card sd-controls", "aria-labelledby": "sd-ctl-h" },
        h("h2", { id: "sd-ctl-h", text: "Adjust " + fmtDate(d) }),
        h("div", { class: "sd-ctl-row" }, off, h("label", { for: "sd-off" }, h("strong", { text: "I can’t study on " + fmtDate(d) }), h("small", { class: "sd-muted", text: " The same unfinished session moves to the next available date." }))),
        h("div", { class: "sd-ctl-row" }, h("label", { for: "sd-mins", text: "Minutes on " + fmtDate(d) }), mins,
          h("button", { type: "button", class: "sd-btn", onclick: function () { var n = readMinutes(mins); if (n != null) emit({ type: "minutes", targetDate: d, date: d, minutes: n }); } }, "Save for this date"),
          e.budget.overridden ? h("button", { type: "button", class: "sd-btn sd-btn-ghost", onclick: function () { emit({ type: "minutes", targetDate: d, date: d, minutes: "" }); } }, "Reset") : null),
        h("div", { class: "sd-ctl-row" }, h("label", { for: "sd-wdmins", text: "Default for every " + S.DAY_NAMES[wd] }), wdMins,
          h("button", { type: "button", class: "sd-btn", onclick: function () { var n = readMinutes(wdMins); if (n != null) emit({ type: "minutes", weekday: wd, minutes: n }); } }, "Save default")),
        h("p", { class: "sd-muted", id: "sd-mins-help", text: "0 minutes = day off (the session moves to the next date); otherwise " + lo + "–" + hi + " minutes." }),
        h("p", { class: "sd-muted", text: "Defaults: Saturday " + fmtMin(we) + ", Sunday " + fmtMin(su) + " (" + fmtMin(c.revision + c.lesson + c.dsa) + " core from " + fmtTime(set.sessionStart) + " IST + stretch practice any time); Monday–Friday " + fmtMin(wk) + "." }));
    }

    function upcoming(fromDate) {
      var list = derived.cal.entries.filter(function (x) { return x.date > fromDate; }).slice(0, 6);
      return h("section", { class: "sd-card", "aria-labelledby": "sd-up-h" }, h("div", { class: "sd-card-h" }, h("h2", { id: "sd-up-h", text: "Next up" }), h("a", { href: "#calendar", class: "sd-link", text: "Full calendar ▸" })),
        h("ul", { class: "sd-upcoming" }, list.map(calRow)),
        h("p", { class: "sd-muted", text: finishText() }));
    }
    function finishText() { return derived.cal.finishDate ? "Projected finish: " + fmtDate(derived.cal.finishDate, true) + "." : "The plan extends beyond the " + derived.cal.entries.length + "-day calendar window: no finish date yet."; }
    function calRow(x) {
      var rs = x.n ? derived.res.sessions[x.n - 1] : null, subj = rs ? derived.idx.subjectById[rs.subjectId] : null;
      return h("li", { class: "sd-calrow" + (x.unavailable ? " is-off" : "") + (x.isToday ? " is-today" : "") },
        h("span", { class: "sd-cal-date", text: fmtDate(x.date) }),
        x.unavailable ? h("span", { class: "sd-cal-main" }, h("strong", { text: x.reason === "zero-minutes" ? "Day off (0 min)" : "Unavailable" }), h("small", { class: "sd-muted", text: " · session " + x.carries + " moves to the next date" }))
          : h("a", { class: "sd-cal-main", href: "#day-" + x.n }, h("strong", { text: "Session " + x.n }), " · " + subj.title + " + DSA" + (x.carried ? " (carried)" : "")),
        h("span", { class: "sd-cal-min", text: x.unavailable ? "—" : fmtMin(x.budget.minutes) }),
        x.unavailable ? h("span", { class: "sd-badge is-off", text: "⊘ Off" }) : badge(x.status));
    }

    function viewCalendar() {
      add(main, [h("header", { class: "sd-hero" }, h("p", { class: "sd-eyebrow", text: "Calendar · starts " + fmtDate(derived.settings.startDate, true) }), h("h1", { text: "Dates and sessions" }),
        h("p", { class: "sd-muted", text: derived.res.count + " study sessions. Study days are not calendar days: an unavailable or missed date keeps the same session pending and pushes the rest forward. " + finishText() }))]);
      var ul = h("ul", { class: "sd-upcoming sd-calendar" });
      derived.cal.entries.forEach(function (x) {
        var row = calRow(x);
        var cb = h("input", { type: "checkbox", checked: !!x.unavailable, "aria-label": "Unavailable on " + fmtDate(x.date, true) });
        cb.addEventListener("change", function () { emit({ type: "unavailable", date: x.date, value: cb.checked }); });
        row.appendChild(h("label", { class: "sd-cal-off" }, cb, h("span", { "aria-hidden": "true", text: "Off" })));
        ul.appendChild(row);
      });
      main.appendChild(h("section", { class: "sd-card" }, ul));
    }

    function viewCourse() {
      add(main, h("header", { class: "sd-hero" }, h("p", { class: "sd-eyebrow", text: "Course · Subject → Module → Lesson" }), h("h1", { text: "Your learning path" }),
        h("p", { class: "sd-muted", text: "Main subjects run in order; DSA in Java runs every session alongside them. Tests unlock when every lesson in a module is complete." })));
      main.appendChild(continueCard());
      derived.idx.subjects.forEach(function (s, i) {
        var sp = S.subjectProgress(s, data.progress);
        var sec = h("section", { class: "sd-card sd-subjcard", "aria-labelledby": "sd-s-" + s.id },
          h("div", { class: "sd-card-h" }, h("h2", { id: "sd-s-" + s.id }, h("span", { class: "sd-dot", style: "background:" + (s.color || "#888"), "aria-hidden": "true" }),
            (s.dsa ? "Daily · " : (i + 1) + ". ") + s.title), badge(sp.status)),
          h("div", { class: "sd-progline" }, meter(sp.pct, s.title + " progress"), h("span", { text: sp.done + "/" + sp.total + " items · " + sp.pct + "%" })));
        s.modules.forEach(function (m) {
          var mp = S.moduleProgress(m, data.progress);
          var rows = m.lessons.map(function (l) {
            var st = S.lessonState(l, data.progress), n = sessionOfLesson(l.id), g = S.quizGate(l, data.progress);
            return h("li", { class: "sd-lrow " + STATUS[st].cls },
              h("span", { class: "sd-ticon", "aria-hidden": "true", text: STATUS[st].icon }),
              h("a", { href: "#lesson/" + l.id, class: "sd-lrow-t" }, l.title), h("code", { text: l.id }), sourceChip(l.source),
              g.required ? h("span", { class: "sd-chip " + (g.passed ? "sd-chip-ok" : ""), text: g.passed ? "check passed" : "check pending" }) : null,
              h("span", { class: "sd-muted sd-lrow-n", text: n ? "Session " + n : "unscheduled" }), h("span", { class: "sd-vh", text: STATUS[st].label }));
          });
          if (m.test) {
            var ts = S.testState(m, data.progress), tn = derived.res.sessions.find(function (x) { return x.test === m.id; });
            rows.push(h("li", { class: "sd-lrow sd-testrow " + TEST[ts].cls }, h("span", { class: "sd-ticon", "aria-hidden": "true", text: TEST[ts].icon }),
              tn ? h("a", { href: "#day-" + tn.n + "/test", class: "sd-lrow-t", text: m.test.title }) : h("span", { class: "sd-lrow-t", text: m.test.title }), tbadge(ts)));
          }
          var hasCont = derived.cont && derived.cont.lesson && m.lessons.some(function (l) { return l.id === derived.cont.lesson.id; });
          var det = h("details", { class: "sd-modcard", open: state.openModules["c-" + m.id] != null ? state.openModules["c-" + m.id] : (mp.status === "in-progress" || hasCont) },
            h("summary", null, h("span", { class: "sd-mod-t", text: m.title }), h("span", { class: "sd-mod-c", text: mp.done + "/" + mp.total }), meter(mp.pct, m.title + " progress"), badge(mp.status)),
            h("ul", { class: "sd-lrows" }, rows));
          det.addEventListener("toggle", function () { state.openModules["c-" + m.id] = det.open; });
          sec.appendChild(det);
        });
        main.appendChild(sec);
      });
    }

    /* ---------- session views ---------- */
    function sessionEntry(rs) {
      var list = derived.cal.byN[rs.n] || [];
      return list.find(function (x) { return x.isToday; }) || list[list.length - 1] || list[0];
    }
    function viewSession(rs, view) {
      var subj = derived.idx.subjectById[rs.subjectId], st = derived.cal.statuses[rs.n - 1], ent = sessionEntry(rs), dates = (derived.cal.byN[rs.n] || []).map(function (x) { return x.date; });
      var hd = h("header", { class: "sd-dayhead" },
        h("p", { class: "sd-eyebrow" }, "Session " + rs.n + " of " + derived.res.count + " · " + (dates.length ? dates.map(function (d) { return fmtDate(d, true); }).join(" → ") : "")),
        h("h1", null, (function () { var t = rs.lessons.map(function (l) { return l.title; }).join(" · "); return t.toLowerCase().indexOf(subj.title.toLowerCase()) === 0 ? t : subj.title + ": " + t; })()),
        h("div", { class: "sd-hero-meta" }, badge(st.status, "sd-badge-lg"), h("span", { class: "sd-chip", text: st.done + "/" + st.total + " required items" }),
          rs.test ? tbadge(S.testState(derived.idx.moduleById[rs.test].module, data.progress)) : null,
          dates.length > 1 ? h("span", { class: "sd-chip sd-chip-carry", text: "Carried over " + (dates.length - 1) + " date" + (dates.length > 2 ? "s" : "") }) : null));
      var tabs = h("nav", { class: "sd-tabs", "aria-label": "Session sections" });
      VIEWS.forEach(function (v) {
        if (v.optional && !rs.test) return;
        tabs.appendChild(h("a", { href: "#day-" + rs.n + v.suffix, class: "sd-tab", "aria-current": v.id === view ? "page" : null, text: v.label }));
      });
      var prev = rs.n > 1 ? h("a", { class: "sd-btn sd-btn-ghost", href: "#day-" + (rs.n - 1) + (view === "plan" ? "" : "/" + view) }, "◂ Session " + (rs.n - 1)) : h("span");
      var next = rs.n < derived.res.count ? h("a", { class: "sd-btn sd-btn-ghost", href: "#day-" + (rs.n + 1) + (view === "plan" || view === "test" ? "" : "/" + view) }, "Session " + (rs.n + 1) + " ▸") : h("span");
      add(main, [hd, tabs]);
      var panel = h("section", { class: "sd-panel", "aria-label": (VIEWS.find(function (v) { return v.id === view; }) || {}).label });
      main.appendChild(panel);
      if (view === "test" && !rs.test) { panel.appendChild(h("p", { class: "sd-emptynote", text: "This session has no module test." })); }
      else ({ plan: vPlan, learn: vLearn, practice: vPractice, revision: vRevision, "my-notes": vNotes, coach: vCoach, test: vTest })[view](panel, rs, ent);
      main.appendChild(h("nav", { class: "sd-pager", "aria-label": "Previous and next session" }, prev, next));
    }
    function sessionLessons(rs) { return (rs.warmup ? [rs.warmup] : []).concat(rs.lessons, rs.dsa); }

    function vPlan(panel, rs, ent) {
      if (ent) {
        panel.appendChild(h("div", { class: "sd-card" }, h("div", { class: "sd-card-h" }, h("h2", { text: (ent.isToday ? "Today · " : ent.projected ? "Planned · " : "") + fmtDate(ent.date, true) }),
          h("span", { class: "sd-chip sd-chip-budget", text: fmtMin(ent.budget.minutes) + (ent.budget.stretch ? " (" + fmtMin(coreMin()) + " core + " + fmtMin(ent.budget.stretch) + " stretch)" : "") })), blockList(ent, rs)));
      }
      var ul = h("ul", { class: "sd-lrows" });
      sessionLessons(rs).forEach(function (l) {
        var e = derived.idx.lessonById[l.id], st = S.lessonState(l, data.progress);
        ul.appendChild(h("li", { class: "sd-lrow " + STATUS[st].cls }, h("span", { class: "sd-ticon", "aria-hidden": "true", text: STATUS[st].icon }),
          h("a", { href: "#lesson/" + l.id, class: "sd-lrow-t", text: l.title }), h("code", { text: l.id }), h("span", { class: "sd-chip", text: e.subject.title }), sourceChip(l.source), badge(st)));
      });
      if (rs.test) { var m = derived.idx.moduleById[rs.test].module, ts = S.testState(m, data.progress); ul.appendChild(h("li", { class: "sd-lrow sd-testrow " + TEST[ts].cls }, h("span", { class: "sd-ticon", "aria-hidden": "true", text: TEST[ts].icon }), h("a", { href: "#day-" + rs.n + "/test", class: "sd-lrow-t", text: m.test.title }), tbadge(ts))); }
      panel.appendChild(h("div", { class: "sd-card" }, h("h2", { text: "What finishes this session" }), ul,
        h("p", { class: "sd-muted", text: "A lesson is complete after its lesson check and practice evidence. The session completes when every item above is done; then the next session moves to your next date." })));
    }

    function lessonActions(l) {
      var st = S.lessonState(l, data.progress), can = S.canCompleteLesson(l, data.progress);
      var wrap = h("div", { class: "sd-lesson-actions" });
      if (st !== "complete") {
        wrap.appendChild(h("button", { type: "button", class: "sd-btn", "aria-pressed": st === "in-progress" ? "true" : "false", disabled: st === "in-progress", onclick: function () { emit({ type: "lesson", id: l.id, status: "in-progress" }); } }, "◐ Mark in progress"));
        wrap.appendChild(h("button", { type: "button", class: "sd-btn sd-btn-primary", "aria-disabled": can.ok ? null : "true", onclick: function () {
          if (!can.ok) { toast(can.reasons.join(" · ")); return; } emit({ type: "lesson", id: l.id, status: "complete" }); } }, "✓ Mark complete"));
        if (!can.ok) wrap.appendChild(h("p", { class: "sd-gate" }, h("span", { "aria-hidden": "true", text: "🔒 " }), can.reasons.join(" · ")));
      } else {
        wrap.appendChild(h("button", { type: "button", class: "sd-btn", onclick: function () { emit({ type: "lesson", id: l.id, status: "in-progress" }); } }, "↺ Reopen"));
        wrap.appendChild(h("button", { type: "button", class: "sd-btn sd-btn-ghost", onclick: function () { emit({ type: "lesson", id: l.id, status: "pending" }); } }, "Uncheck"));
      }
      return wrap;
    }

    function vLearn(panel, rs) {
      sessionLessons(rs).forEach(function (l) {
        var e = derived.idx.lessonById[l.id], st = S.lessonState(l, data.progress);
        var art = h("article", { class: "sd-card sd-lesson " + STATUS[st].cls, id: "lesson-" + l.id, "aria-labelledby": "lh-" + l.id },
          h("div", { class: "sd-card-h" }, h("div", null, h("p", { class: "sd-eyebrow", text: (rs.warmup && rs.warmup.id === l.id ? "Java foundations (Day 1 warm-up) · " : e.subject.dsa ? "DSA in Java · " : e.subject.title + " · ") + e.module.title }),
            h("h2", { id: "lh-" + l.id, text: l.title })), badge(st)),
          h("div", { class: "sd-meta" }, h("code", { text: l.id }), sourceChip(l.source), l.estMinutes ? h("span", { class: "sd-chip", text: "~" + fmtMin(l.estMinutes) }) : null));
        // Videos first.
        (l.videos || []).forEach(function (v) {
          if (v.kind === "article") {   // a reading: link only, nothing to log
            art.appendChild(h("div", { class: "sd-video sd-reading" }, h("div", { class: "sd-video-h" }, h("span", { class: "sd-source", text: "Reading" + (v.source && v.source !== "Reading" ? " · " + v.source : "") })),
              h("a", { href: v.url, target: "_blank", rel: "noopener", class: "sd-video-t", text: v.title + " ↗" })));
            return;
          }
          var w = data.progress.watch[v.id] || { minutes: 0, log: [] };
          var inp = h("input", { type: "number", min: "1", max: "600", class: "sd-num", "aria-label": "Minutes watched of " + v.title, placeholder: "min" });
          art.appendChild(h("div", { class: "sd-video" },
            h("div", { class: "sd-video-h" }, h("span", { class: "sd-source", text: (v.kind === "article" ? "Article · " : "▶ ") + (v.source || "Video") + (v.channel ? " · " + v.channel : "") }),
              h("span", { class: "sd-watch", text: "Suggested watch: " + fmtMin(v.suggestedWatchMin || v.durationMin) + (v.durationMin ? " of " + fmtMin(v.durationMin) : "") + (v.segment ? " · " + v.segment : "") })),
            h("a", { href: v.url, target: "_blank", rel: "noopener", class: "sd-video-t", text: v.title + " ↗" }),
            h("div", { class: "sd-watchlog" }, h("span", { text: "Watched: " + fmtMin(w.minutes) + (w.log.length ? " (" + w.log.map(function (x) { return fmtDate(x.date) + " " + x.minutes + "m"; }).join(", ") + ")" : "") }),
              inp, h("button", { type: "button", class: "sd-btn sd-btn-sm", onclick: function () { emit({ type: "watch", id: v.id, minutes: inp.value }); } }, "Log minutes"))));
        });
        if (l.diagram) art.appendChild(diagram(l.diagram));
        var notes = h("div", { class: "sd-notes" }); renderBlocks(notes, l.notes || []);
        art.appendChild(notes);
        if (l.quiz) art.appendChild(quizForm(l.quiz, "Lesson check", S.quizGate(l, data.progress), function (answers) { emit({ type: "quiz", id: l.id, answers: answers }); }, "q-" + l.id,
          opts.quizLock ? opts.quizLock(l.id) : null, data.progress.quizzes[l.id]));
        art.appendChild(lessonActions(l));
        panel.appendChild(art);
      });
    }
    function diagram(d) {
      var nodes = d.nodes || [];
      return h("figure", { class: "sd-diagram" }, h("ol", { class: "sd-flow", "aria-label": "Diagram: " + nodes.join(" then ") }, nodes.map(function (n, i) {
        return h("li", null, h("span", { class: "sd-node", text: n }), i < nodes.length - 1 ? h("span", { class: "sd-arrow", "aria-hidden": "true", text: "→" }) : null);
      })), d.title ? h("figcaption", { text: "Diagram: " + d.title }) : null);
    }
    function renderBlocks(c, blocks) {
      (typeof blocks === "string" ? [blocks] : blocks).forEach(function (b) {
        if (typeof b === "string") b = { type: "p", text: b };
        switch (b.type) {
          case "h": c.appendChild(h("h3", { text: b.text })); break;
          case "h4": c.appendChild(h("h4", { text: b.text })); break;
          case "details": c.appendChild(h("details", { class: "sd-reveal" }, h("summary", { text: b.summary || "Show" }), notesText(b.text || ""))); break;
          case "links": c.appendChild(h("ul", { class: "sd-links" }, (b.items || []).map(function (it) { return h("li", null, h("a", { href: it.url, target: "_blank", rel: "noopener", text: it.title + " ↗" })); }))); break;
          case "ul": case "ol": c.appendChild(h(b.type, null, (b.items || []).map(function (it) { return h("li", { text: it }); }))); break;
          case "code": c.appendChild(h("pre", { class: "sd-code", tabindex: "0", role: "region", "aria-label": "Code example" }, h("code", { text: b.text }))); break;
          case "callout": c.appendChild(h("p", { class: "sd-callout sd-callout-" + (b.tone || "info"), text: b.text })); break;
          default: c.appendChild(h("p", { text: b.text }));
        }
      });
    }
    function quizForm(quiz, label, gate, onSubmit, key, locked, record) {
      var marks = record && Array.isArray(record.correct) && record.correct.length === quiz.questions.length ? record.correct : null;
      var form = h("form", { class: "sd-quiz" + (gate.passed ? " is-complete" : "") + (locked ? " is-locked" : ""), "data-quiz": key });
      form.appendChild(h("h3", null, label + " ", gate.passed ? h("span", { class: "sd-badge is-complete", text: "✓ Passed" + (gate.best != null ? " (best " + gate.best + "%" + (gate.score != null && gate.score !== gate.best ? ", last " + gate.score + "%" : "") + ")" : gate.score != null ? " (" + gate.score + "%)" : "") }) : gate.score != null ? h("span", { class: "sd-badge is-progress", text: "↻ " + gate.score + "% · retry" }) : h("span", { class: "sd-badge is-pending", text: "Needed to complete" })));
      quiz.questions.forEach(function (q, qi) {
        var fs = h("fieldset", null, h("legend", { text: (qi + 1) + ". " + q.q }));
        q.options.forEach(function (o, oi) {
          var id = key + "-" + qi + "-" + oi;
          fs.appendChild(h("label", { class: "sd-opt", for: id }, h("input", { type: "radio", name: key + "-" + qi, id: id, value: String(oi) }), " " + o));
        });
        if (marks && q.explanation) fs.appendChild(h("p", { class: "sd-callout sd-explain " + (marks[qi] ? "sd-callout-tip" : "sd-callout-warn"), text: (marks[qi] ? "✓ Last attempt correct. " : "✗ Last attempt wrong. ") + q.explanation }));
        form.appendChild(fs);
      });
      if (locked) form.appendChild(h("p", { class: "sd-gate" }, h("span", { "aria-hidden": "true", text: "🔒 " }), locked));
      form.appendChild(h("button", { type: "submit", class: "sd-btn", disabled: !!locked }, gate.passed ? "Retake" : "Check answers"));
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var answers = {};
        quiz.questions.forEach(function (q, qi) { var c = form.querySelector("input[name='" + key + "-" + qi + "']:checked"); if (c) answers[q.id || qi] = +c.value; });
        onSubmit(answers);
      });
      return form;
    }

    function vPractice(panel, rs, ent) {
      var any = false;
      sessionLessons(rs).forEach(function (l) {
        (l.practice || []).forEach(function (p) {
          any = true;
          var ps = S.practiceState(p, data.progress), key = p.id;
          var ev = h("textarea", { class: "sd-evidence", id: "ev-" + p.id, rows: "2", placeholder: "Paste a GitHub / GfG submission link, or a 2-line summary of what you built" });
          ev.value = state.drafts[key] != null ? state.drafts[key] : ps.evidence;
          ev.addEventListener("input", function () { state.drafts[key] = ev.value; });
          function set(s) { var v = ev.value; delete state.drafts[key]; emit({ type: "practice", id: p.id, status: s, evidence: v }); }
          var btns = h("div", { class: "sd-statechoices", role: "group", "aria-label": "Status of " + p.title });
          ["pending", "in-progress", "complete"].forEach(function (s) {
            btns.appendChild(h("button", { type: "button", class: "sd-btn sd-statechoice " + STATUS[s].cls + (ps.status === s ? " is-on" : ""), "aria-pressed": ps.status === s ? "true" : "false", onclick: function () { set(s); } },
              h("span", { "aria-hidden": "true", text: STATUS[s].icon + " " }), STATUS[s].label));
          });
          panel.appendChild(h("article", { class: "sd-card sd-practice " + STATUS[ps.status].cls, id: "practice-" + p.id },
            h("div", { class: "sd-card-h" }, h("div", null, h("p", { class: "sd-eyebrow", text: (derived.idx.lessonById[l.id].subject.dsa ? "DSA in Java · " : "") + l.id }), h("h2", { text: p.title })), badge(ps.status)),
            h("p", { class: "sd-meta" }, [p.platform, p.difficulty, p.minutes ? fmtMin(p.minutes) : null].filter(Boolean).join(" · "), p.url ? h("a", { href: p.url, target: "_blank", rel: "noopener", text: " Open ↗" }) : null),
            p.prompt ? h("p", { text: p.prompt }) : null,
            (p.acceptance || []).length ? h("ul", { class: "sd-checklist" }, p.acceptance.map(function (a) { return h("li", { text: a }); })) : null,
            p.required === false ? h("p", { class: "sd-muted", text: "Optional · does not block completing the lesson." }) : null,
            h("label", { class: "sd-ev-label", for: "ev-" + p.id }, "Assignment evidence" + (p.evidenceRequired ? " (needed to mark complete)" : "")), ev,
            h("div", { class: "sd-ev-actions" }, btns, h("button", { type: "button", class: "sd-btn sd-btn-ghost", onclick: function () { set(ps.status === "pending" ? "in-progress" : ps.status); } }, "Save evidence"))));
        });
      });
      if (ent && ent.budget.stretch) panel.appendChild(h("p", { class: "sd-callout sd-callout-tip", text: "Stretch practice today: " + fmtMin(ent.budget.stretch) + ". Redo today’s practice without notes, then 2–3 extra DSA problems on the same pattern." }));
      if (!any) panel.appendChild(h("p", { class: "sd-emptynote", text: "No practice items in this session." }));
    }

    function vRevision(panel, rs) {
      var key = rs.id, mine = data.progress.notes[key] || "";
      var prevRs = rs.n > 1 ? derived.res.sessions[rs.n - 2] : null, prevNotes = prevRs ? data.progress.notes[prevRs.id] || "" : "";
      var card = h("section", { class: "sd-card sd-mynotes-card", "aria-labelledby": "sd-mn-h" }, h("h2", { id: "sd-mn-h", text: "My notes first" }));
      if (prevRs) card.appendChild(h("h3", { text: "From session " + prevRs.n }));
      card.appendChild(prevRs ? (prevNotes ? notesText(prevNotes) : h("p", { class: "sd-emptynote", text: "No notes written for session " + prevRs.n + "." })) : h("p", { class: "sd-emptynote", text: "Day 1 has no previous session; the revision slot is Java foundations." }));
      if (mine) { card.appendChild(h("h3", { text: "This session" })); card.appendChild(notesText(mine)); }
      card.appendChild(h("p", null, h("a", { href: "#day-" + rs.n + "/my-notes", text: "Write or edit my notes ▸" })));
      panel.appendChild(card);
      var bullets = [];
      (prevRs ? prevRs.lessons.concat(prevRs.dsa) : rs.warmup ? [rs.warmup] : []).forEach(function (l) { (l.revision || []).forEach(function (b) { bullets.push([l.id, b]); }); });
      panel.appendChild(h("section", { class: "sd-card sd-suggested" }, h("h2", { text: "Suggested revision points" }), h("p", { class: "sd-muted", text: "12 minutes: say each point out loud, then test yourself with one question." }),
        bullets.length ? h("ul", null, bullets.map(function (b) { return h("li", null, h("code", { text: b[0] }), " " + b[1]); })) : h("p", { class: "sd-emptynote", text: "No suggested points." })));
      if (prevRs) {
        var done = !!data.progress.revisions[rs.id];
        panel.appendChild(h("button", { type: "button", class: "sd-btn" + (done ? "" : " sd-btn-primary"), onclick: function () { emit({ type: "revision", id: rs.id, done: !done }); } }, done ? "↺ Revision done (undo)" : "✓ Revision done"));
      }
    }
    function notesText(t) { return h("div", { class: "sd-notetext" }, t.split(/\n+/).map(function (line) { return h("p", { text: line }); })); }

    function vNotes(panel, rs) {
      var ta = h("textarea", { class: "sd-notes-ta", id: "sd-notes-ta", rows: "12", placeholder: "Your own words: key ideas, mistakes you made, questions for the coach." });
      ta.value = state.drafts["n-" + rs.id] != null ? state.drafts["n-" + rs.id] : data.progress.notes[rs.id] || "";
      var status = h("p", { class: "sd-muted sd-notes-status", id: "sd-notes-status", "aria-live": "polite" });
      var key = "n-" + rs.id, sid = rs.id;
      if (state.pendingNotes[key]) status.textContent = "Saving…";
      ta.addEventListener("input", function () {
        state.drafts[key] = ta.value; status.textContent = "Saving…";
        var pn = state.pendingNotes[key] || (state.pendingNotes[key] = {});
        clearTimeout(pn.timer);
        pn.save = function () {
          var text = state.drafts[key] != null ? state.drafts[key] : ta.value;
          delete state.drafts[key];
          // "Saved" only after the host confirms (QA M2/M3).
          emit({ type: "note", key: sid, text: text }).then(function (r) {
            var el = document.getElementById("sd-notes-status");
            if (el) el.textContent = r && r.ok === false ? "Not saved: " + (r.reason || "error") : "Saved";
          });
        };
        pn.timer = setTimeout(function () { delete state.pendingNotes[key]; pn.save(); }, 600);
      });
      ta.addEventListener("blur", flushNotes);
      panel.appendChild(h("section", { class: "sd-card" }, h("label", { for: "sd-notes-ta", class: "sd-h2label", text: "My notes · session " + rs.n }), ta, status,
        h("p", { class: "sd-muted", text: "These show first in the next session’s quick revision." })));
      // Per-topic key takeaways (host-provided lesson.topics; saved by the host, e.g. Codex topicTakeaways).
      var topics = [], coachTk = [];
      sessionLessons(rs).forEach(function (l) { (l.topics || []).forEach(function (t) { topics.push(t); }); (l.takeaways || []).forEach(function (t) { coachTk.push(t); }); });
      if (topics.length) {
        var tk = data.progress.takeaways || {};
        var sec = h("section", { class: "sd-card sd-takeaways", "aria-labelledby": "sd-tk-h" }, h("h2", { id: "sd-tk-h", text: "My key takeaways · per topic" }),
          h("p", { class: "sd-muted", text: "Your own rule, one mistake to avoid and an example, in your words. Saved with your progress." }));
        topics.forEach(function (t) {
          var saved = tk[t.id] || "", dk = "tk-" + t.id, tid = "sd-tk-" + t.id;
          var area = h("textarea", { class: "sd-evidence sd-tk-ta", id: tid, rows: "3", "data-topic": t.id, maxlength: "3000" });
          area.value = state.drafts[dk] != null ? state.drafts[dk] : saved;
          area.addEventListener("input", function () { state.drafts[dk] = area.value; });
          var msg = h("span", { class: "sd-muted", "aria-live": "polite" });
          sec.appendChild(h("div", { class: "sd-tk" }, h("label", { for: tid, class: "sd-ev-label" }, t.title + " ", h("code", { text: t.id })), area,
            h("div", { class: "sd-ev-actions" }, h("button", { type: "button", class: "sd-btn sd-btn-sm", "data-save-topic": t.id, onclick: function () {
              var text = area.value; msg.textContent = "Saving…";
              emit({ type: "takeaway", topicId: t.id, text: text, base: saved }).then(function (r) { if (!(r && r.ok === false)) delete state.drafts[dk]; msg.textContent = r && r.ok === false ? "Not saved: " + (r.reason || "error") : "Saved"; });
            } }, "Save takeaway"), msg)));
        });
        panel.appendChild(sec);
      }
      if (coachTk.length) panel.appendChild(h("details", { class: "sd-card sd-reveal sd-coach-tk" }, h("summary", { text: "Coach takeaways (" + coachTk.length + ") · open after writing yours" }),
        h("ul", null, coachTk.map(function (t) { return h("li", null, h("code", { text: t.topicId }), " " + t.text); }))));
    }

    function vCoach(panel, rs) {
      var qs = [];
      sessionLessons(rs).forEach(function (l) { ((E() ? E().questionsOf(l) : l.coach) || []).forEach(function (q) { qs.push({ q: q, lessonId: l.id }); }); });
      if (!qs.length) { panel.appendChild(h("p", { class: "sd-emptynote", text: "No coach prompts for this session." })); return; }
      qs.forEach(function (item) {
        var q = item.q, answered = !!(data.progress.interview && data.progress.interview[q.id]);
        var ans = h("textarea", { rows: "3", class: "sd-evidence", "aria-label": "Your answer to: " + q.prompt, placeholder: "Answer as you would in an interview" });
        var msg = h("p", { class: "sd-muted", "aria-live": "polite" });
        panel.appendChild(h("article", { class: "sd-card sd-iq", "data-iq": q.id }, h("h3", { text: q.prompt }), ans,
          q.answer ? h("details", { class: "sd-reveal sd-model" }, h("summary", { text: "Model answer (open after you answer)" }), notesText(q.answer)) : h("p", { class: "sd-muted sd-noanswer", text: "No model answer yet." }),
          h("div", { class: "sd-ev-actions" },
            h("button", { type: "button", class: "sd-btn", onclick: function () {
              var txt = "Interview question: " + q.prompt + "\nMy answer: " + ans.value + "\nPlease review my answer and ask one follow-up.";
              (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { msg.textContent = "Copied. Paste it to your coach."; }, function () { msg.textContent = "Copy failed. Select the text manually."; });
            } }, "Copy for coach"),
            opts.onCoachAsk ? h("button", { type: "button", class: "sd-btn sd-btn-primary", onclick: function () {
              msg.textContent = "Asking…";
              Promise.resolve(opts.onCoachAsk({ session: rs.n, questionId: q.id, question: q.prompt, answer: ans.value })).then(function (r) { msg.textContent = typeof r === "string" ? r : (r && r.text) || ""; }, function () { msg.textContent = "Coach unavailable."; });
            } }, "Ask coach") : null,
            derived.eng ? h("button", { type: "button", class: "sd-btn" + (answered ? "" : " sd-btn-primary"), "aria-pressed": answered ? "true" : "false", "data-qid": q.id,
              onclick: function () { emit({ type: "interview", id: q.id, lessonId: item.lessonId, answered: !answered }); } },
              answered ? "✓ Answered (undo)" : "Mark answered out loud · +" + E().POINTS.interviewAnswer + " XP") : null), msg));
      });
    }

    function vTest(panel, rs) {
      var me = derived.idx.moduleById[rs.test], m = me.module, ts = S.testState(m, data.progress), rec = data.progress.tests[m.id] || {};
      var card = h("section", { class: "sd-card sd-testcard " + TEST[ts].cls, id: "test-" + m.id }, h("div", { class: "sd-card-h" }, h("h2", { text: m.test.title }), tbadge(ts)),
        h("p", { class: "sd-muted", text: me.subject.title + " · " + m.title + " · pass mark " + (m.test.passPct || derived.settings.testPassPct) + "%" + (rec.attempts ? " · attempts: " + rec.attempts + (rec.score != null ? ", last " + rec.score + "%" : "") : "") }));
      if (ts === "locked") {
        var left = m.lessons.filter(function (l) { return S.lessonState(l, data.progress) !== "complete"; });
        card.appendChild(h("p", { class: "sd-gate" }, h("span", { "aria-hidden": "true", text: "🔒 " }), "Unlocks when every lesson in " + m.title + " is complete. Still open: "));
        card.appendChild(h("ul", null, left.map(function (l) { return h("li", null, h("a", { href: "#lesson/" + l.id, text: l.title }), " ", badge(S.lessonState(l, data.progress))); })));
      } else {
        card.appendChild(quizForm(m.test, "Questions", { passed: ts === "passed", score: rec.score }, function (answers) { emit({ type: "test", id: m.id, answers: answers }); }, "t-" + m.id));
      }
      panel.appendChild(card);
    }

    /* ---------- engagement (XP, streak, tasks, challenges, activity, reminders) ---------- */
    function fmtNum(n) { return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
    function isExample(eng) { return !!(eng.example || eng.source === "example"); }
    function sourceNote(eng) {
      if (isExample(eng)) return h("p", { class: "sd-example", role: "note" }, h("strong", { text: "Example data" }), " · these numbers are sample values to preview the design, not your real progress.");
      return h("p", { class: "sd-muted sd-eng-src", text: eng.source === "host" ? "From your synced progress." : "Calculated in this browser from your progress." });
    }
    function exampleChip(eng) { return isExample(eng) ? h("span", { class: "sd-chip sd-chip-example", text: "Example data" }) : null; }
    function ring(done, total, label) {
      var r = 26, c = 2 * Math.PI * r, pct = total ? done / total : 0;
      var ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg");
      svg.setAttribute("viewBox", "0 0 64 64"); svg.setAttribute("class", "sd-ring-svg"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("focusable", "false");
      [["sd-ring-bg", c], ["sd-ring-fg", c * (1 - pct)]].forEach(function (x, i) {
        var ci = document.createElementNS(ns, "circle");
        ci.setAttribute("cx", "32"); ci.setAttribute("cy", "32"); ci.setAttribute("r", String(r)); ci.setAttribute("class", x[0]);
        if (i) { ci.setAttribute("stroke-dasharray", c.toFixed(2)); ci.setAttribute("stroke-dashoffset", x[1].toFixed(2)); ci.setAttribute("transform", "rotate(-90 32 32)"); }
        svg.appendChild(ci);
      });
      return h("div", { class: "sd-ring", role: "img", "aria-label": label }, svg, h("span", { class: "sd-ring-txt", "aria-hidden": "true" }, h("strong", { text: done }), h("small", { text: "/" + total })));
    }
    function streakOf(eng) {
      var st = (eng && eng.streak) || {};
      if (opts.recall && opts.recall.studyStreak) { var ms = mergedStreak(); if (ms.current > (st.current || 0)) st = Object.assign({}, st, { current: ms.current, best: Math.max(st.best || 0, ms.best), todayDone: ms.today || st.todayDone, atRisk: !ms.today && !st.todayOff }); }
      return st;
    }
    function engStrip(eng) {
      var lv = eng.level, st = streakOf(eng);
      var streakTxt = st.current ? st.current + "-day streak" : "No streak yet";
      var streakSub = st.todayOff ? "Today is a day off: your streak is safe" : st.todayDone ? "Today counted ✓" : st.atRisk ? "Study tonight to keep it" : "Start one tonight";
      return h("div", { class: "sd-eng-strip", "aria-label": "Your score" },
        h("a", { class: "sd-stat sd-stat-xp", href: "#activity" }, h("span", { class: "sd-stat-ico", "aria-hidden": "true", text: "★" }),
          h("span", { class: "sd-stat-body" }, h("strong", { class: "sd-stat-v", text: fmtNum(eng.xp) + " XP" }), h("small", { text: "+" + fmtNum(eng.todayXp) + " today" }))),
        h("a", { class: "sd-stat sd-stat-lv", href: "#activity" }, h("span", { class: "sd-stat-ico", "aria-hidden": "true", text: "▲" }),
          h("span", { class: "sd-stat-body" }, h("strong", { class: "sd-stat-v", text: "Level " + lv.n + " · " + lv.name }),
            meter(lv.pct, "Level progress: " + lv.pct + "% to level " + (lv.n + 1)), h("small", { text: fmtNum(lv.toNext) + " XP to level " + (lv.n + 1) }))),
        h("a", { class: "sd-stat sd-stat-streak" + (st.atRisk ? " is-risk" : ""), href: "#activity" }, h("span", { class: "sd-stat-ico", "aria-hidden": "true", text: "🔥" }),
          h("span", { class: "sd-stat-body" }, h("strong", { class: "sd-stat-v", text: streakTxt }), h("small", { text: streakSub + (st.best ? " · best " + st.best : "") }))),
        exampleChip(eng));
    }
    function taskRow(t) {
      return h("li", { class: "sd-task" + (t.done ? " is-complete" : ""), "data-task": t.id },
        h("span", { class: "sd-task-ico", "aria-hidden": "true", text: t.done ? "✓" : "○" }),
        h("a", { href: t.href, class: "sd-task-t", text: t.title }),
        t.xp ? h("span", { class: "sd-xp", text: (t.done ? "" : "+") + t.xp + " XP" }) : null,
        h("span", { class: "sd-vh", text: t.done ? ", done" : ", to do" }));
    }
    function challengeCard(c, eng) {
      var mine = !isExample(eng);
      var btn = c.claimed ? h("span", { class: "sd-badge is-complete" }, h("span", { "aria-hidden": "true", text: "✓" }), " Claimed +" + c.xp + " XP")
        : h("button", { type: "button", class: "sd-btn" + (c.met ? " sd-btn-primary" : ""), "aria-disabled": c.met && mine ? null : "true", "data-challenge": c.id,
            onclick: function () { if (!c.met || !mine) { toast(mine ? "Not yet: " + c.text : "Example data: nothing to claim."); return; } emit({ type: "challenge", id: c.id }); } },
          c.met ? "Claim +" + c.xp + " XP" : "Claim +" + c.xp + " XP (locked)");
      return h("article", { class: "sd-chal sd-chal-" + c.period + (c.claimed ? " is-complete" : c.met ? " is-ready" : ""), "data-period": c.period },
        h("p", { class: "sd-eyebrow", text: (c.period === "daily" ? "Daily challenge" : "Weekly challenge") + " · +" + c.xp + " XP" }),
        h("h3", { text: c.title }), h("p", { class: "sd-chal-text", text: c.text }),
        h("div", { class: "sd-progline" }, meter(c.pct, c.title + " progress"), h("span", { class: "sd-muted", text: fmtNum(Math.min(c.value, c.target)) + "/" + fmtNum(c.target) })),
        h("div", { class: "sd-chal-actions" }, btn, c.href && !c.claimed ? h("a", { class: "sd-link", href: c.href, text: "Go ▸" }) : null));
    }
    // Spaced revision: each finished session comes back 1, 3 and 7 days later for a 5-minute recall.
    function revisionCard(rv, eng) {
      var mine = !isExample(eng), due = rv.due || [], up = rv.upcoming || [];
      var sec = h("section", { class: "sd-card sd-revisions", "aria-labelledby": "sd-rev-h" },
        h("div", { class: "sd-card-h" }, h("h2", { id: "sd-rev-h", text: "Due revisions" + (due.length ? " (" + due.length + ")" : "") }),
          h("span", { class: "sd-muted", text: "+1, +3 and +7 days after you finish a session · +" + E().POINTS.spacedRevision + " XP each" })));
      if (!due.length) sec.appendChild(h("p", { class: "sd-emptynote", text: rv.done ? "Nothing due today. " + rv.done + " spaced revision" + (rv.done === 1 ? "" : "s") + " done so far." : "Nothing due yet. Finish a session and it comes back here tomorrow, in 3 days and in a week." }));
      else sec.appendChild(h("ul", { class: "sd-revlist" }, due.map(function (x) {
        return h("li", { class: "sd-rev", "data-revision": x.id },
          h("div", { class: "sd-rev-body" },
            h("p", { class: "sd-eyebrow", text: "Day " + x.n + " · +" + x.step + " day" + (x.step === 1 ? "" : "s") + (x.overdueDays ? " · due " + x.overdueDays + " day" + (x.overdueDays === 1 ? "" : "s") + " ago" : " · due today") }),
            h("a", { class: "sd-rev-t", href: x.href, text: x.title }),
            x.prompt ? h("p", { class: "sd-muted sd-rev-q", text: "Recall without notes: " + x.prompt }) : null),
          h("button", { type: "button", class: "sd-btn", "data-revise": x.id,
            onclick: function () { if (!mine) { toast("Example data: nothing to mark."); return; } emit({ type: "spaced", id: x.id, done: true }); } }, "Mark revised"));
      })));
      if (up.length) sec.appendChild(h("p", { class: "sd-muted sd-rev-next", text: "Coming up: " + up.slice(0, 4).map(function (x) { return "Day " + x.n + " (+" + x.step + ") on " + fmtDate(x.dueOn); }).join(" · ") }));
      return sec;
    }
    function engToday(eng) {
      var tk = eng.tasks || { tasks: [] }, wrap = h("div", { class: "sd-eng-grid" });
      var card = h("section", { class: "sd-card sd-tasks", "aria-labelledby": "sd-tasks-h" });
      var head = h("div", { class: "sd-tasks-head" }, ring(tk.done || 0, tk.total || 0, (tk.done || 0) + " of " + (tk.total || 0) + " tasks done today"),
        h("div", null, h("h2", { id: "sd-tasks-h", text: "Today’s tasks" }),
          h("p", { class: "sd-muted", text: tk.off ? "Day off: no tasks today. Your streak is safe." : !tk.total ? "Nothing scheduled." : tk.allDone ? "All done. Session finished for today: well played." : fmtNum(tk.xpAvailable) + " XP still on the table tonight." }),
          exampleChip(eng)));
      card.appendChild(head);
      if (tk.tasks && tk.tasks.length) card.appendChild(h("ul", { class: "sd-tasklist" }, tk.tasks.map(taskRow)));
      if (tk.optional && tk.optional.length) card.appendChild(h("details", { class: "sd-optional" },
        h("summary", { text: "Optional: topic packets and stretch work (" + (tk.optionalDone || 0) + "/" + tk.optional.length + " done) · they never block finishing tonight" }),
        h("ul", { class: "sd-tasklist" }, tk.optional.map(taskRow))));
      wrap.appendChild(card);
      var chs = eng.challenges || [];
      var cc = h("section", { class: "sd-card sd-chals", "aria-labelledby": "sd-chal-h" }, h("div", { class: "sd-card-h" }, h("h2", { id: "sd-chal-h", text: "Challenges" }), h("a", { class: "sd-link", href: "#activity", text: "Activity & badges ▸" })));
      if (chs.length) chs.forEach(function (c) { cc.appendChild(challengeCard(c, eng)); }); else cc.appendChild(h("p", { class: "sd-emptynote", text: "No challenge today." }));
      wrap.appendChild(cc);
      if (eng.revisions) wrap.appendChild(revisionCard(eng.revisions, eng));
      return wrap;
    }
    function fmtAt(iso) {
      var ms = Date.parse(iso); if (isNaN(ms)) return "";
      var d = new Date(ms + 330 * 60000), H = d.getUTCHours(), M = d.getUTCMinutes();
      return fmtDate(d.toISOString().slice(0, 10)) + ", " + ((H + 11) % 12 + 1) + ":" + String(M).padStart(2, "0") + " " + (H < 12 ? "AM" : "PM") + " IST";
    }
    var ACT_LABEL = { lesson: "Lesson", practice: "Practice", quiz: "Lesson check", test: "Module test", watch: "Video", note: "Notes", revision: "Revision", interview: "Interview answer", takeaway: "Key takeaway", challenge: "Challenge", spaced: "Spaced revision", prefs: "Reminder settings", unavailable: "Day off", minutes: "Study minutes" };
    // First 10 rows visible, the rest behind a native <details> (keyboard accessible, no JS state).
    function moreList(cls, items, row, noun) {
      var first = items.slice(0, 10), rest = items.slice(10), wrap = h("div", null, h("ul", { class: cls }, first.map(row)));
      if (rest.length) wrap.appendChild(h("details", { class: "sd-more" }, h("summary", { text: "Show " + rest.length + " older " + noun }), h("ul", { class: cls }, rest.map(row))));
      return wrap;
    }
    function viewActivity() {
      var eng = derived.eng, st = eng.streak || {}, lv = eng.level;
      add(main, [h("header", { class: "sd-hero" }, h("p", { class: "sd-eyebrow", text: "Activity · " + fmtDate(data.today, true) }), h("h1", { text: "Activity & XP" }), engStrip(eng)), sourceNote(eng)]);
      // last 28 study dates (streak history)
      var hist = (st.history || []).slice(-28);
      var LBL = { active: "studied", off: "day off (streak safe)", missed: "missed", pending: "today, not yet" };
      main.appendChild(h("section", { class: "sd-card", "aria-labelledby": "sd-heat-h" }, h("div", { class: "sd-card-h" }, h("h2", { id: "sd-heat-h", text: "Streak" }),
          h("span", { class: "sd-muted", text: "Current " + (st.current || 0) + " · best " + (st.best || 0) + (st.skippedDays ? " · " + st.skippedDays + " day" + (st.skippedDays === 1 ? "" : "s") + " off kept it alive" : "") })),
        hist.length ? h("ol", { class: "sd-heat", "aria-label": "Last " + hist.length + " dates" }, hist.map(function (x) {
          return h("li", { class: "sd-heat-d is-" + x.state, title: fmtDate(x.date) + ": " + LBL[x.state] }, h("span", { class: "sd-vh", text: fmtDate(x.date) + ": " + LBL[x.state] }), h("span", { "aria-hidden": "true", text: +x.date.slice(8) }));
        })) : h("p", { class: "sd-emptynote", text: "No study dates yet. Your first study day starts the streak." }),
        h("ul", { class: "sd-heat-key", "aria-hidden": "true" }, ["active", "off", "missed", "pending"].map(function (k) { return h("li", null, h("span", { class: "sd-heat-sw is-" + k }), LBL[k]); })),
        h("p", { class: "sd-muted", text: "Streaks count study days, not calendar days: a date you mark unavailable (or set to 0 minutes) never breaks it, the same rule that carries your session forward." })));
      // badges
      var bs = eng.badges || [], earned = bs.filter(function (b) { return b.earned; }).length;
      main.appendChild(h("section", { class: "sd-card", "aria-labelledby": "sd-badge-h" }, h("div", { class: "sd-card-h" }, h("h2", { id: "sd-badge-h", text: "Badges" }), h("span", { class: "sd-muted", text: earned + " of " + bs.length + " earned" })),
        h("ul", { class: "sd-badges" }, bs.map(function (b) {
          return h("li", { class: "sd-bdg" + (b.earned ? " is-earned" : "") }, h("span", { class: "sd-bdg-ico", "aria-hidden": "true", text: b.earned ? "🏅" : "🔒" }),
            h("span", null, h("strong", { text: b.title }), h("small", { text: b.text + (b.earned ? " · earned" : " · " + fmtNum(b.value) + "/" + fmtNum(b.target)) })));
        }))));
      // points ledger
      var led = (eng.ledger || []).slice(0, 100);
      main.appendChild(h("section", { class: "sd-card", "aria-labelledby": "sd-led-h" }, h("div", { class: "sd-card-h" }, h("h2", { id: "sd-led-h", text: "Points history" }), h("span", { class: "sd-muted", text: fmtNum(eng.xp) + " XP total" })),
        led.length ? moreList("sd-ledger", led, function (e) { return h("li", null, h("span", { class: "sd-led-d", text: e.date ? fmtDate(e.date) : "Earlier" }), h("span", { class: "sd-led-t", text: e.label }), h("span", { class: "sd-xp", text: "+" + e.xp })); }, "points")
          : h("p", { class: "sd-emptynote", text: "No points yet. Finish a lesson check or a practice item to earn your first XP." })));
      // activity log
      var log = (eng.activity || []).slice(0, 100);
      main.appendChild(h("section", { class: "sd-card", "aria-labelledby": "sd-log-h" }, h("div", { class: "sd-card-h" }, h("h2", { id: "sd-log-h", text: "Activity log" }),
          h("span", { class: "sd-muted", text: eng.lastActiveAt ? "Last study activity: " + fmtAt(eng.lastActiveAt) : "No study activity recorded yet" })),
        log.length ? moreList("sd-ledger sd-actlog", log, function (a) {
          return h("li", null, h("span", { class: "sd-led-d", text: fmtAt(a.at) }), h("span", { class: "sd-led-t" }, h("strong", { text: (ACT_LABEL[a.type] || a.type) + " " }), a.id ? h("code", { text: a.id }) : null, a.status ? " · " + a.status : ""),
            h("span", { class: "sd-xp" + (a.xp < 0 ? " is-neg" : ""), text: a.xp ? (a.xp > 0 ? "+" : "") + a.xp : "" }));
        }, "events") : h("p", { class: "sd-emptynote", text: "Timestamped events appear here as you study (this preview records them from now on)." })));
      // how points work
      var P = E().POINTS;
      var rows = [["Finish a lesson", P.lessonComplete], ["Pass a lesson check", P.quizPass + " (+" + P.quizPerfectBonus + " for 100%)"], ["Practice item done", P.practiceComplete + " (+" + P.practiceEvidenceBonus + " with evidence)"],
        ["Quick revision", P.revisionDone], ["Spaced revision (+1, +3, +7 days)", P.spacedRevision + " each"], ["Interview question answered", P.interviewAnswer + " each"], ["Module test passed", P.moduleTestPass + " (+" + P.moduleTestHighBonus + " for 90%+)"],
        ["Whole session finished", P.sessionComplete], ["Videos", P.watchPer10Min + " per 10 min, max " + P.watchDailyCap + "/day"], ["Daily challenge", P.dailyChallenge], ["Weekly challenge", P.weeklyChallenge]];
      main.appendChild(h("section", { class: "sd-card", "aria-labelledby": "sd-pts-h" }, h("h2", { id: "sd-pts-h", text: "How points work" }),
        h("table", { class: "sd-pts" }, h("thead", null, h("tr", null, h("th", { scope: "col", text: "Action" }), h("th", { scope: "col", text: "XP" }))),
          h("tbody", null, rows.map(function (r) { return h("tr", null, h("th", { scope: "row", text: r[0] }), h("td", { text: String(r[1]) })); }))),
        h("p", { class: "sd-muted", text: "Levels: " + E().LEVELS.map(function (l, i) { return (i + 1) + " " + l.name + " (" + fmtNum(l.xp) + ")"; }).join(" · ") + ", then +1,500 XP per level." })));
    }
    function viewSettings() {
      var eng = derived.eng, n = eng.notifications || E().NOTIFY_DEFAULTS;
      add(main, [h("header", { class: "sd-hero" }, h("p", { class: "sd-eyebrow", text: "Settings" }), h("h1", { text: "Reminder settings" })),
        h("div", { class: "sd-alert sd-alert-info", role: "note" }, h("strong", { text: "Email sending is not wired yet. " }), "These preferences are saved with your progress (in this browser for the preview) so the reminder job can use them once it exists. No email is sent today.")]);
      var form = h("form", { class: "sd-card sd-prefs", "aria-labelledby": "sd-pref-h", novalidate: true });
      var email = h("input", { type: "checkbox", id: "sd-pref-email", checked: !!n.email });
      var addr = h("input", { type: "email", id: "sd-pref-addr", class: "sd-input", value: n.address || "", autocomplete: "email", placeholder: "you@example.com" });
      var iv = h("select", { id: "sd-pref-iv", class: "sd-input" }, [[2, "Every 2 hours"], [2.5, "Every 2½ hours"], [3, "Every 3 hours"]].map(function (o) { return h("option", { value: String(o[0]), selected: +n.intervalHours === o[0] }, o[1]); }));
      var qs = h("input", { type: "time", id: "sd-pref-qs", class: "sd-input", value: n.quietStart, step: "900" });
      var qe = h("input", { type: "time", id: "sd-pref-qe", class: "sd-input", value: n.quietEnd, step: "900" });
      var mx = h("input", { type: "number", id: "sd-pref-max", class: "sd-input sd-num", min: "1", max: "12", value: String(n.maxPerDay) });
      var err = h("p", { class: "sd-pref-err", id: "sd-pref-err", role: "alert" });
      var nx = eng.nextNudge || {};
      add(form, [h("h2", { id: "sd-pref-h", text: "Email nudges when you go quiet" }),
        h("div", { class: "sd-ctl-row" }, email, h("label", { for: "sd-pref-email" }, h("strong", { text: "Email me when I haven’t studied for a while" }))),
        h("div", { class: "sd-field" }, h("label", { for: "sd-pref-addr", text: "Send reminders to" }), addr),
        h("div", { class: "sd-field" }, h("label", { for: "sd-pref-iv", text: "How often, while there is no activity" }), iv),
        h("fieldset", { class: "sd-field sd-quiet" }, h("legend", { text: "Quiet hours (IST): no emails between" }),
          h("label", { for: "sd-pref-qs", class: "sd-vh", text: "Quiet hours start" }), qs, h("span", { "aria-hidden": "true", text: " and " }), h("label", { for: "sd-pref-qe", class: "sd-vh", text: "Quiet hours end" }), qe),
        h("div", { class: "sd-field" }, h("label", { for: "sd-pref-max", text: "At most this many reminders a day" }), mx),
        err,
        h("div", { class: "sd-ev-actions" }, h("button", { type: "submit", class: "sd-btn sd-btn-primary" }, "Save reminder settings"),
          h("button", { type: "button", class: "sd-btn sd-btn-ghost", onclick: function () { var d = E().NOTIFY_DEFAULTS; emit({ type: "prefs", notifications: { email: false, address: n.address || "", intervalHours: d.intervalHours, quietStart: d.quietStart, quietEnd: d.quietEnd, maxPerDay: d.maxPerDay } }); } }, "Reset to defaults")),
        h("p", { class: "sd-muted", id: "sd-pref-next" }, h("strong", { text: "Preview: " }), nx.at ? "the next reminder would go out around " + nx.label + " (" + nx.reason + ")." : nx.reason + "."),
        h("p", { class: "sd-muted", text: "Defaults: off, every 2½ hours, quiet 12:00 AM–6:00 AM IST, at most 6 a day. No reminder once today’s tasks are done." })]);
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var next = { email: email.checked, address: addr.value.trim(), intervalHours: +iv.value, quietStart: qs.value, quietEnd: qe.value, maxPerDay: Math.round(+mx.value) };
        var bad = E().validateNotificationPrefs(next);
        if (bad.length) { err.textContent = bad.join(". ") + "."; (bad[0].indexOf("address") >= 0 || bad[0].indexOf("email address") >= 0 ? addr : bad[0].indexOf("interval") >= 0 ? iv : bad[0].indexOf("Quiet") >= 0 ? qs : bad[0].indexOf("most") >= 0 ? mx : email).focus(); return; }
        err.textContent = "";
        emit({ type: "prefs", notifications: next }).then(function (r) { if (!r || r.ok !== false) toast("Reminder settings saved. Email sending is not wired yet."); });
      });
      main.appendChild(form);
      main.appendChild(sourceNote(eng));
    }

    /* ---------- index (roadmap). Present only when the host passes opts.roadmap. ---------- */
    var INDEX_STATUS = { coming: "Coming", "not-studied": "Not studied", studied: "Studied", revised: "Revised" };
    function sessionByDay() {
      var map = {};
      (derived.res.sessions || []).forEach(function (s) {
        map[s.n] = { id: s.id, lessonId: s.lessons[0] && s.lessons[0].id };
      });
      return map;
    }
    function entryStatus(entry, parent) {
      var hasPage = Boolean(topicPageFor({ entry: entry, topic: parent || entry }));
      if (!opts.topicStatus) return hasPage ? "not-studied" : "coming";
      return opts.topicStatus(entry, data.progress, sessionByDay(), hasPage);
    }
    function findRoadEntry(id) {
      var subjects = opts.roadmap.subjects || [];
      for (var i = 0; i < subjects.length; i++) {
        var topics = subjects[i].topics || [];
        for (var j = 0; j < topics.length; j++) {
          if (topics[j].id === id) return { subject: subjects[i], topic: topics[j], entry: topics[j] };
          var subs = topics[j].subtopics || [];
          for (var k = 0; k < subs.length; k++) if (subs[k].id === id) return { subject: subjects[i], topic: topics[j], entry: subs[k] };
        }
      }
      return null;
    }
    function statusPill(st) { return h("span", { class: "sd-pill is-" + st, text: INDEX_STATUS[st] || st }); }
    function depthPill(depth) { return h("span", { class: "sd-pill", text: depth }); }
    function dayLinks(days) {
      if (!days || !days.length) return h("span", { class: "sd-muted", text: "Not in the 56-day plan" });
      return h("span", { class: "sd-days" }, days.map(function (n, i) {
        return h("span", null, i ? ", " : "", h("a", { href: "#day-" + n, text: "Day " + n }));
      }));
    }
    function viewIndex() {
      state.indexSubject = state.indexSubject || "all";
      state.indexQuery = state.indexQuery || "";
      var road = opts.roadmap;
      var tools = h("div", { class: "sd-index-tools" });
      var search = h("input", { type: "search", class: "sd-index-search", id: "sd-index-search", placeholder: "Search topics", autocomplete: "off", "aria-label": "Search topics" });
      search.value = state.indexQuery;
      var filters = h("div", { class: "sd-filters", role: "group", "aria-label": "Subject" });
      var list = h("div", { class: "sd-index-list" });
      var count = h("p", { class: "sd-search-count", id: "sd-index-count", "aria-live": "polite" });
      function chip(id, label) {
        var on = state.indexSubject === id;
        var b = h("button", { type: "button", "aria-pressed": on ? "true" : "false", text: label });
        b.addEventListener("click", function () { state.indexSubject = id; paint(); });
        return b;
      }
      filters.appendChild(chip("all", "All"));
      road.subjects.forEach(function (s) { filters.appendChild(chip(s.id, s.title)); });
      tools.appendChild(search); tools.appendChild(filters);
      search.addEventListener("input", function () { state.indexQuery = search.value; paint(); });
      function paint() {
        Array.prototype.forEach.call(filters.children, function (b) { b.setAttribute("aria-pressed", b.textContent === (state.indexSubject === "all" ? "All" : (road.subjects.find(function (s) { return s.id === state.indexSubject; }) || {}).title) ? "true" : "false"); });
        list.innerHTML = "";
        var q = state.indexQuery.trim().toLowerCase();
        var shown = 0, coming = 0;
        road.subjects.forEach(function (s) {
          if (state.indexSubject !== "all" && s.id !== state.indexSubject) return;
          var topics = (s.topics || []).filter(function (t) {
            if (!q) return true;
            var hay = [s.title, t.title, t.summary].concat((t.subtopics || []).map(function (x) { return x.title + " " + (x.summary || ""); })).join(" ").toLowerCase();
            return q.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
          });
          if (!topics.length) return;
          var block = h("section", { class: "sd-index-subject" }, h("h2", { text: s.title }), h("p", { class: "sd-muted", text: s.blurb || "" }));
          topics.forEach(function (t) {
            var status = entryStatus(t);
            shown++; if (status === "coming") coming++;
            var card = h("article", { class: "sd-topic" });
            card.appendChild(h("h3", null, h("a", { href: "#topic/" + t.id, text: t.title })));
            if (t.summary) card.appendChild(h("p", { text: t.summary }));
            card.appendChild(h("div", { class: "sd-meta" }, depthPill(t.depth), statusPill(status), dayLinks(t.days)));
            var subs = t.subtopics || [];
            if (q) subs = subs.filter(function (x) { return !q || (x.title + " " + (x.summary || "")).toLowerCase().indexOf(q) >= 0 || (t.title + " " + (t.summary || "")).toLowerCase().indexOf(q) >= 0; });
            if (subs.length) {
              var ul = h("ul", { class: "sd-sub" });
              subs.forEach(function (x) {
                var status = entryStatus(x, t);
                shown++; if (status === "coming") coming++;
                ul.appendChild(h("li", null,
                  h("a", { href: "#topic/" + x.id, text: x.title }),
                  x.summary ? h("p", { class: "sd-muted", text: x.summary }) : null,
                  h("div", { class: "sd-meta" }, depthPill(x.depth), statusPill(status), dayLinks(x.days))));
              });
              card.appendChild(ul);
            }
            block.appendChild(card);
          });
          list.appendChild(block);
        });
        count.textContent = shown + " row" + (shown === 1 ? "" : "s") + (q || state.indexSubject !== "all" ? " match" : "") + ". " + coming + " still coming.";
        if (!shown) list.appendChild(h("p", { class: "sd-emptynote", text: "No topic matches that search." }));
      }
      add(main, [h("header", { class: "sd-hero" }, h("p", { class: "sd-eyebrow", text: "Roadmap" }), h("h1", { text: "Index" }),
        h("p", { class: "sd-muted", text: "Coming means the full page is not written yet. Day links show where a topic appears in the 56-day plan. \"Not in the 56-day plan\" means none of the 56 sessions teaches it. Studied and Revised use your saved progress. Basic, Mid, and Senior describe the interview level." })),
        opts.recall ? readinessCard(true) : null, tools, count, list]);
      paint();
    }
    function renderDiagram(d) {
      var fig = h("figure", { class: "sd-diagram sd-diagram-" + (d.kind || "flow") });
      fig.setAttribute("aria-label", d.title || "Diagram");
      if (d.kind === "class") {
        (d.boxes || []).forEach(function (box) {
          var card = h("div", { class: "sd-classbox" }, h("strong", { text: box.name }));
          if (box.fields && box.fields.length) card.appendChild(h("ul", null, box.fields.map(function (f) { return h("li", { text: f }); })));
          if (box.methods && box.methods.length) card.appendChild(h("ul", null, box.methods.map(function (m) { return h("li", { text: m }); })));
          fig.appendChild(card);
        });
        (d.relations || []).forEach(function (r) { fig.appendChild(h("p", { class: "sd-rel", text: r })); });
      } else {
        fig.appendChild(h("ol", { class: "sd-seq" }, (d.steps || []).map(function (s) { return h("li", { text: s }); })));
      }
      if (d.title) fig.appendChild(h("figcaption", { text: d.title }));
      return fig;
    }
    function topicPageFor(found) {
      var pages = opts.topicPages || {};
      if (pages[found.entry.id]) return { page: pages[found.entry.id], focus: null };
      if (found.topic && pages[found.topic.id]) return { page: pages[found.topic.id], focus: found.entry === found.topic ? null : found.entry.id };
      return null;
    }
    function renderTopicPage(found, packed) {
      var page = packed.page, e = found.entry, st = entryStatus(e, found.topic);
      if (packed.focus) state.focusSection = packed.focus;
      var days = (e.days && e.days.length) ? e.days : (found.topic.days || []);
      var n = days[0];
      var sess = n && derived.res.sessions[n - 1];
      var lt = SIMPLE ? lessonTop(found, opts.topicPages[e.id] === page ? e.id : found.topic.id) : null;
      if (lt) main.appendChild(lt[0]);
      add(main, [h("header", { class: "sd-hero" + (lt ? " sd-lesson-hero" : "") },
        h("p", { class: "sd-eyebrow", text: found.subject.title + (e !== found.topic ? " · " + found.topic.title : "") }),
        h("h1", { text: e.title }),
        h("div", { class: "sd-meta" }, depthPill(page.depth || e.depth), statusPill(st), dayLinks(days)),
        lt ? null : h("p", null, h("a", { href: "#index", text: "Back to the index" })))]);
      if (lt) { main.appendChild(lt[1]); main.appendChild(lt[2]); }
      add(main, [h("section", { class: "sd-card", id: "sd-why" }, h("h2", { text: "Why interviewers ask" }), h("p", { text: page.why }))]);
      (page.sections || []).forEach(function (sec) {
        var block = h("section", { class: "sd-card", id: sec.id }, h("h2", { text: sec.title }));
        (sec.paragraphs || []).forEach(function (p) {
          var parts = p.split(/(#topic\/[a-z0-9-]+)/g).map(function (part, i) {
            var link = i % 2 ? findRoadEntry(part.slice(7)) : null;
            return link ? h("a", { href: part, text: link.entry.title }) : part;
          });
          block.appendChild(h("p", null, parts));
        });
        main.appendChild(block);
      });
      add(main, [h("section", { class: "sd-card sd-visual" }, h("h2", { text: "1-minute visual summary" }), h("p", { text: page.visual }))]);
      if (page.diagram) main.appendChild(h("section", { class: "sd-card" }, h("h2", { text: "Diagram" }), renderDiagram(page.diagram)));
      if (page.sequence) main.appendChild(h("section", { class: "sd-card" }, h("h2", { text: "Request sequence" }), renderDiagram(page.sequence)));
      if (page.code) {
        var code = page.code;
        main.appendChild(h("section", { class: "sd-card", id: "sd-code" }, h("h2", { text: "Runnable Java 21" }),
          h("p", { text: "From the repo root, with JDK 21:" }),
          h("pre", { class: "sd-code", tabindex: "0" }, h("code", { text: code.run })),
          h("p", { class: "sd-muted", text: code.file }),
          h("pre", { class: "sd-code", tabindex: "0", role: "region", "aria-label": "Java source" }, h("code", { text: code.text })),
          h("h3", { text: "Expected output" }),
          h("pre", { class: "sd-code", tabindex: "0", "aria-label": "Expected output" }, h("code", { text: code.expected }))));
      }
      if (page.sqlLab) {
        var lab = page.sqlLab;
        var labCard = h("section", { class: "sd-card", id: "sd-sql" }, h("h2", { text: "Runnable SQL" }),
          h("p", { text: "Run the setup once, then each query, in PostgreSQL (psql) or SQLite (sqlite3). The expected output is checked by CI." }),
          h("h3", { text: "Setup" }),
          h("pre", { class: "sd-code", tabindex: "0", "aria-label": "SQL setup" }, h("code", { text: lab.setup })));
        lab.queries.forEach(function (qr) {
          var widths = qr.columns.map(function (c, i) { return Math.max(String(c).length, Math.max.apply(null, qr.rows.map(function (r) { return String(r[i] === null ? "NULL" : r[i]).length; }).concat([0]))); });
          var line = function (cells) { return cells.map(function (c, i) { c = c === null ? "NULL" : String(c); return c + Array(widths[i] - c.length + 1).join(" "); }).join(" | ").replace(/\s+$/, ""); };
          var table = [line(qr.columns), widths.map(function (w) { return Array(w + 1).join("-"); }).join("-+-")].concat(qr.rows.map(line)).join("\n");
          labCard.appendChild(h("h3", { text: qr.title }));
          labCard.appendChild(h("pre", { class: "sd-code", tabindex: "0", "aria-label": "SQL query" }, h("code", { text: qr.sql })));
          labCard.appendChild(h("pre", { class: "sd-code", tabindex: "0", "aria-label": "Expected output" }, h("code", { text: table + "\n(" + qr.rows.length + " row" + (qr.rows.length === 1 ? "" : "s") + ")" })));
        });
        main.appendChild(labCard);
      }
      if (page.problems && page.problems.length) {
        main.appendChild(h("section", { class: "sd-card sd-problems", "aria-labelledby": "sd-prob-h" },
          h("div", { class: "sd-card-h" }, h("h2", { id: "sd-prob-h", text: "Practice problems" }), h("span", { class: "sd-muted", text: page.problems.length + " · Medium" })),
          h("p", { class: "sd-muted", text: "Free LeetCode problems for this pattern. Try each one with the template above before reading any solution." }),
          h("ol", { class: "sd-problist" }, page.problems.map(function (p) {
            return h("li", null, h("a", { href: p.url, target: "_blank", rel: "noopener", text: p.title + " ↗" }), h("span", { class: "sd-muted", text: " #" + p.id }));
          }))));
      }
      main.appendChild(h("section", { class: "sd-card" }, h("h2", { text: "Common mistakes" }), h("ul", null, (page.mistakes || []).map(function (t) { return h("li", { text: t }); }))));
      main.appendChild(h("section", { class: "sd-card" }, h("h2", { text: "Production failures" }), h("ul", null, (page.failures || []).map(function (t) { return h("li", { text: t }); }))));
      var trades = h("section", { class: "sd-card" }, h("h2", { text: "Trade-offs" }));
      (page.tradeoffs || []).forEach(function (t) {
        trades.appendChild(h("article", { class: "sd-trade" }, h("h3", { text: t.choice }),
          h("p", null, h("strong", { text: "Use when " }), t.use),
          h("p", null, h("strong", { text: "Avoid when " }), t.avoid),
          h("p", null, h("strong", { text: "Alternative " }), t.alternative)));
      });
      main.appendChild(trades);
      main.appendChild(interviewSection(found, page));
      main.appendChild(h("section", { class: "sd-card" }, h("h2", { text: "Quick revision" }), h("ul", null, (page.revision || []).map(function (t) { return h("li", { text: t }); }))));
      var prompt = h("textarea", { class: "sd-notes-ta", id: "sd-deep-prompt", readonly: "readonly", rows: "8" });
      prompt.value = page.prompt || "";
      var copyStatus = h("p", { class: "sd-muted", id: "sd-copy-status", "aria-live": "polite" });
      var copy = h("button", { type: "button", class: "sd-btn", text: "Copy deep-learn prompt" });
      copy.addEventListener("click", function () {
        var done = function (ok) { copyStatus.textContent = ok ? "Copied" : "Select the prompt and copy it."; if (!ok) { prompt.focus(); prompt.select(); } };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(prompt.value).then(function () { done(true); }, function () { done(false); });
        else done(false);
      });
      if (opts.aiPrompts) main.appendChild(tutorPromptCard(e.title));
      main.appendChild(h("section", { class: "sd-card" }, h("h2", { text: "Deep-learn prompt" }), h("p", { class: "sd-muted", text: "Paste this into any model. It does not call an API and it contains no key." }), prompt, copy, copyStatus));
      if (page.videos && page.videos.length) {
        var media = h("section", { class: "sd-card" }, h("h2", { text: "Videos" }));
        page.videos.forEach(function (v) {
          media.appendChild(h("div", { class: "sd-video" },
            h("div", { class: "sd-video-h" },
              h("span", { class: "sd-source", text: v.source + (v.channel ? " · " + v.channel : "") }),
              v.minutes ? h("span", { class: "sd-muted", text: v.minutes + " min" }) : null),
            h("a", { href: v.url, target: "_blank", rel: "noopener", class: "sd-video-t", text: v.title + " ↗" }),
            h("p", { class: "sd-muted", text: v.focus })));
        });
        main.appendChild(media);
      }
      if (page.docs && page.docs.length) main.appendChild(h("section", { class: "sd-card" }, h("h2", { text: "Sources" }), h("ul", { class: "sd-links" }, page.docs.map(function (d) { return h("li", null, h("a", { href: d.url, target: "_blank", rel: "noopener", text: d.title + " ↗" })); }))));
      if (sess) {
        var ta = h("textarea", { class: "sd-notes-ta", id: "sd-notes-ta", rows: "8", placeholder: "Your own words for this topic. Saved with this session's notes." });
        var key = "n-" + sess.id;
        ta.value = state.drafts[key] != null ? state.drafts[key] : (data.progress.notes[sess.id] || "");
        var status = h("p", { class: "sd-muted", id: "sd-notes-status", "aria-live": "polite" });
        ta.addEventListener("input", function () {
          state.drafts[key] = ta.value; status.textContent = "Saving…";
          var pn = state.pendingNotes[key] || (state.pendingNotes[key] = {});
          clearTimeout(pn.timer);
          pn.save = function () {
            var text = state.drafts[key] != null ? state.drafts[key] : ta.value;
            delete state.drafts[key];
            emit({ type: "note", key: sess.id, text: text }).then(function (r) {
              var el = document.getElementById("sd-notes-status");
              if (el) el.textContent = r && r.ok === false ? "Not saved: " + (r.reason || "error") : "Saved";
            });
          };
          pn.timer = setTimeout(function () { delete state.pendingNotes[key]; pn.save(); }, 600);
        });
        ta.addEventListener("blur", flushNotes);
        main.appendChild(h("section", { class: "sd-card sd-mynotes-card" }, h("label", { for: "sd-notes-ta", class: "sd-h2label", text: "My notes" }),
          h("p", { class: "sd-muted", text: "This is the same box as session " + n + " My notes. It is saved in your existing progress, not in a new store." }),
          ta, status, h("p", null, h("a", { href: "#day-" + n + "/my-notes", text: "Open it on the session page" }))));
      }
      if (lt) main.appendChild(lessonEnd(lt[3]));
    }

    /* ---------- recall mode, Due today, readiness (opts.recall from topic-recall.js) ---------- */
    var catalogCache = null;
    function recallCatalog() {
      if (!catalogCache) catalogCache = opts.recall.questionCatalog(opts.roadmap, opts.topicPages || {});
      return catalogCache;
    }
    function recallMap() { return (data.progress && data.progress.recall) || {}; }
    function dueList() { return opts.recall ? opts.recall.dueQuestions(recallCatalog(), recallMap(), data.today) : []; }
    function readiness() { return opts.recall.recallReadiness(recallCatalog(), recallMap(), data.today); }
    function gradeLabel(g) { return (opts.recall.labels || {})[g] || g; }
    function recallBadge(id) {
      var r = recallMap()[id];
      if (!r) return h("span", { class: "sd-pill sd-recall-new", text: "Not recalled yet" });
      var due = r.due <= data.today;
      return h("span", { class: "sd-pill sd-recall-" + r.grade + (due ? " is-due" : ""), text: gradeLabel(r.grade) + " · " + (due ? "due now" : "next " + fmtDate(r.due)) });
    }
    function answerBody(item) {
      return h("div", { class: "sd-answer" },
        h("p", { class: "sd-muted", text: "30-second answer" }), h("p", { text: item.short }),
        h("p", { class: "sd-muted", text: "Senior answer" }), h("p", { text: item.senior }),
        h("p", { class: "sd-muted", text: "Follow-ups" }),
        h("ul", null, (item.followups || []).map(function (f) { return h("li", null, h("strong", { text: f.q + " " }), f.a); })),
        h("p", { class: "sd-callout sd-callout-warn", text: "Do not say: " + item.red }));
    }
    function recallCard(entry, showTopic) {
      var id = entry.id, item = entry.question, open = !!state.revealed[id];
      var card = h("article", { class: "sd-recall", id: "recall-" + id.replace(/[^a-z0-9-]/g, "-"), "data-qid": id });
      card.appendChild(h("div", { class: "sd-recall-h" }, h("span", { class: "sd-pill", text: item.level }), " ", recallBadge(id)));
      if (showTopic) card.appendChild(h("p", { class: "sd-muted" }, entry.subjectTitle + " · ", h("a", { href: "#topic/" + entry.topicId, text: entry.topicTitle })));
      card.appendChild(h("h3", { class: "sd-recall-q", text: (entry.index + 1) + ". " + item.q }));
      var taId = "sd-recall-ta-" + id.replace(/[^a-z0-9-]/g, "-");
      var ta = h("textarea", { class: "sd-notes-ta sd-recall-ta", id: taId, rows: "3", placeholder: "Say it out loud first, then type 1–2 lines from memory. Not saved." });
      ta.value = state.recallDrafts[id] || "";
      ta.addEventListener("input", function () { state.recallDrafts[id] = ta.value; });
      card.appendChild(h("label", { for: taId, class: "sd-vh", text: "Your answer from memory" }));
      card.appendChild(ta);
      if (!open) {
        card.appendChild(h("div", { class: "sd-ev-actions" }, h("button", { type: "button", class: "sd-btn sd-btn-primary sd-reveal-btn", onclick: function () { state.revealed[id] = true; var nb = recallCard(entry, showTopic); card.replaceWith(nb); var g = nb.querySelector(".sd-grade button"); if (g) g.focus(); } }, "Reveal answer")));
        return card;
      }
      card.appendChild(answerBody(item));
      var grades = h("div", { class: "sd-grade", role: "group", "aria-label": "Grade yourself" }, h("span", { class: "sd-muted", text: "How did you do? " }));
      ["got", "partly", "missed"].forEach(function (g) {
        grades.appendChild(h("button", { type: "button", class: "sd-btn sd-grade-" + g, "data-grade": g, onclick: function () {
          delete state.revealed[id];   // the re-render after saving shows the card closed again
          emit({ type: "recall", id: id, grade: g }).then(function (r) {
            if (r && r.ok === false) { state.revealed[id] = true; return; }
            delete state.recallDrafts[id];
            var rec = recallMap()[id];
            toast(gradeLabel(g) + " saved. Next revision " + (rec ? fmtDate(rec.due) : "scheduled") + ".");
          });
        } }, gradeLabel(g)));
      });
      card.appendChild(grades);
      card.appendChild(h("p", { class: "sd-muted sd-grade-help", text: "Got it moves the next revision further out (+1, +3, +7, +21 days). Partly repeats the same gap. Missed brings it back tomorrow." }));
      return card;
    }
    function modeToggle() {
      var wrap = h("div", { class: "sd-filters sd-mode", role: "group", "aria-label": "Question mode" });
      [["read", "Read mode"], ["recall", "Recall mode"]].forEach(function (m) {
        wrap.appendChild(h("button", { type: "button", "aria-pressed": state.topicMode === m[0] ? "true" : "false", "data-mode": m[0], onclick: function () { state.topicMode = m[0]; render(false); var q = document.getElementById("sd-qa"); if (q) q.scrollIntoView({ block: "start" }); } }, m[1]));
      });
      return wrap;
    }
    function interviewSection(found, page) {
      var qa = h("section", { class: "sd-card", id: "sd-qa" }, h("h2", { text: "Interview questions" }));
      var pageId = opts.topicPages && opts.topicPages[found.entry.id] === page ? found.entry.id : found.topic.id;
      if (opts.recall) {
        qa.appendChild(modeToggle());
        qa.appendChild(h("p", { class: "sd-muted", text: state.topicMode === "recall"
          ? "Recall mode: read the question, answer out loud, type 1–2 lines, then reveal and grade yourself honestly. Grades build your Due today list and your readiness score."
          : "Read mode: every answer is closed. Open one to study it. Switch to Recall mode when you want to test yourself." }));
      } else qa.appendChild(h("p", { class: "sd-muted", text: "Each one has a 30-second answer, a senior answer, follow-ups, and a red flag." }));
      (page.questions || []).forEach(function (item, i) {
        var id = opts.recall ? opts.recall.recallId(pageId, i) : null;
        if (opts.recall && state.topicMode === "recall") {
          qa.appendChild(recallCard({ id: id, question: item, index: i, topicId: pageId }, false));
          return;
        }
        qa.appendChild(h("details", { class: "sd-qa" }, h("summary", null, h("span", { class: "sd-pill", text: item.level }), " " + (i + 1) + ". " + item.q, id ? [" ", recallBadge(id)] : null), answerBody(item)));
      });
      return qa;
    }
    function readinessCard(compact) {
      var rd = readiness();
      var card = h("section", { class: "sd-card sd-readiness", "aria-labelledby": "sd-ready-h" },
        h("div", { class: "sd-card-h" }, h("h2", { id: "sd-ready-h", text: "Interview readiness (from recall grades)" }), h("strong", { class: "sd-ready-overall", text: rd.overall + "%" })),
        h("p", { class: "sd-muted", text: "Counts what you can answer from memory, not what you opened. Each question scores its latest grade: Got it 1, Partly ½, Missed 0, never recalled 0. A Got it left overdue for a long time counts half. " + rd.graded + " of " + rd.total + " questions graded so far." }));
      var table = h("table", { class: "sd-pts sd-ready-table" }, h("thead", null, h("tr", null, ["Subject", "Readiness", "Graded", "Got it", "Partly", "Missed", "Due"].map(function (t) { return h("th", { scope: "col", text: t }); }))));
      var body = h("tbody");
      rd.rows.forEach(function (r) {
        body.appendChild(h("tr", { "data-subject": r.subject }, h("th", { scope: "row", text: r.title }),
          h("td", null, h("span", { class: "sd-ready-pct", text: r.score + "% " }), meter(r.score, r.title + " readiness")),
          h("td", { text: r.graded + "/" + r.total }), h("td", { text: String(r.got) }), h("td", { text: String(r.partly) }), h("td", { text: String(r.missed) }), h("td", { text: String(r.due) })));
      });
      table.appendChild(body);
      card.appendChild(h("div", { class: "sd-table-wrap" }, table));
      if (compact) card.appendChild(h("p", null, h("a", { href: "#revise", text: "Open Due today ▸" })));
      return card;
    }
    function suggestTopic() {
      var rd = readiness(), map = recallMap(), cat = recallCatalog();
      var order = rd.rows.slice().sort(function (a, b) { return a.score - b.score || a.graded - b.graded; }).map(function (r) { return r.subject; });
      for (var i = 0; i < order.length; i++) {
        var fresh = cat.filter(function (q) { return q.subject === order[i] && !map[q.id]; });
        if (fresh.length) return { topicId: fresh[0].topicId, topicTitle: fresh[0].topicTitle, subjectTitle: fresh[0].subjectTitle, fresh: fresh.filter(function (q) { return q.topicId === fresh[0].topicId; }) };
      }
      return null;
    }
    function viewRevise() {
      var due = dueList();
      if (SIMPLE) main.appendChild(practiceTabs("due"));
      add(main, [h("header", { class: "sd-hero" }, h("p", { class: "sd-eyebrow", text: (SIMPLE ? "Practice · " : "Revision · ") + fmtDate(data.today, true) }), h("h1", { text: "Due today" }),
        h("p", { class: "sd-muted", text: due.length ? due.length + " question" + (due.length === 1 ? " is" : "s are") + " due. Answer each one out loud before you reveal it. About 10 minutes for 8–10 questions." : "Nothing is due today. Recall a few new questions below to start filling the queue." }))]);
      if (!SIMPLE) main.appendChild(readinessCard(false));
      var list = h("section", { class: "sd-card", id: "sd-due-list", "aria-labelledby": "sd-due-h" }, h("h2", { id: "sd-due-h", text: due.length ? "Due now (" + due.length + ")" : "Due now" }));
      if (due.length) due.forEach(function (q) { list.appendChild(recallCard(q, true)); });
      else list.appendChild(h("p", { class: "sd-emptynote", text: "No questions are due. Graded questions come back here on their revision day." }));
      main.appendChild(list);
      var sug = suggestTopic();
      if (sug) {
        var fresh = h("section", { class: "sd-card", "aria-labelledby": "sd-fresh-h" }, h("h2", { id: "sd-fresh-h", text: "New questions to try" }),
          h("p", { class: "sd-muted" }, "From your weakest subject: " + sug.subjectTitle + " · ", h("a", { href: "#topic/" + sug.topicId, text: sug.topicTitle })));
        sug.fresh.slice(0, 3).forEach(function (q) { fresh.appendChild(recallCard(q, true)); });
        main.appendChild(fresh);
      }
      if (SIMPLE) main.appendChild(readinessCard(false));
    }
    /* ---------- timed mock interview (#mock) ---------- */
    // Setup → one question at a time with a countdown → reveal → self-grade (saved as a normal recall grade) → summary.
    // Only the finished summary is stored (progress `mocks`); typed answers stay in memory and are never saved.
    function mockState() {
      if (!state.mock) state.mock = { phase: "setup", cfg: { subjects: [], level: "all", count: 10, seconds: 120 }, items: [], i: 0, grades: {}, answers: {}, revealed: false, deadline: 0, saved: false, runs: 0 };
      return state.mock;
    }
    function stopMockTimer() { if (state.mockTimer) { clearInterval(state.mockTimer); state.mockTimer = null; } }
    function mockLeft(ms) { return Math.max(0, Math.ceil((ms.deadline - Date.now()) / 1000)); }
    function fmtClock(s) { return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
    function startMockTimer() {
      stopMockTimer();
      state.mockTimer = setInterval(function () {
        var ms = state.mock;
        if (!ms || ms.phase !== "run" || ms.revealed || state.route.view !== "mock") { stopMockTimer(); return; }
        var left = mockLeft(ms), el = document.getElementById("sd-mock-timer");
        if (el) { el.textContent = fmtClock(left); el.classList.toggle("is-low", left <= 15); }
        if (left <= 0) { ms.revealed = true; ms.timedOut = ms.timedOut || {}; ms.timedOut[ms.items[ms.i].id] = true; stopMockTimer(); render(false); }
      }, 250);
    }
    function mockSubjects() {
      var have = {};
      recallCatalog().forEach(function (q) { have[q.subject] = (have[q.subject] || 0) + 1; });
      return (opts.roadmap.subjects || []).filter(function (s) { return have[s.id]; }).map(function (s) { return { id: s.id, title: s.title, n: have[s.id] }; });
    }
    function beginMock() {
      var ms = mockState(), seed = 7;
      for (var i = 0; i < data.today.length; i++) seed = (seed * 31 + data.today.charCodeAt(i)) % 1000003;
      ms.runs++;
      ms.items = opts.mock.pick(recallCatalog(), ms.cfg, recallMap(), seed + ms.runs * 7919 + Date.now() % 997);
      if (!ms.items.length) { toast("No questions match. Choose another subject or level."); return; }
      ms.phase = "run"; ms.i = 0; ms.grades = {}; ms.answers = {}; ms.revealed = false; ms.saved = false; ms.timedOut = {};
      ms.deadline = Date.now() + ms.cfg.seconds * 1000;
      render(true);
    }
    function finishMock() {
      var ms = mockState(), sum = opts.mock.summary(ms.items, ms.grades);
      stopMockTimer();
      ms.phase = "done"; ms.result = sum;
      if (sum.graded && !ms.saved) {
        ms.saved = true;
        emit({ type: "mock", session: { subjects: ms.cfg.subjects.slice(), level: ms.cfg.level, count: ms.items.length, seconds: ms.cfg.seconds, got: sum.got, partly: sum.partly, missed: sum.missed, weak: sum.weak.map(function (w) { return w.topicId; }) } });
      }
      render(true);
    }
    function viewMock() {
      var ms = mockState();
      if (ms.phase === "run") return viewMockRun(ms);
      if (ms.phase === "done") return viewMockDone(ms);
      stopMockTimer();
      var M = opts.mock, subs = mockSubjects();
      if (SIMPLE) main.appendChild(practiceTabs("mock"));
      add(main, [h("header", { class: "sd-hero" }, h("p", { class: "sd-eyebrow", text: "Practice like the real thing" }), h("h1", { text: "Mock interview" }),
        h("p", { class: "sd-muted", text: "Pick subjects and a level. Each question gets a timer and an answer box. When time is up (or you are ready), reveal the model answer and grade yourself. Grades go into Due today and your readiness, the same as Recall mode." }))]);
      var form = h("form", { class: "sd-card sd-mock-setup", id: "sd-mock-setup", "aria-labelledby": "sd-mock-setup-h" }, h("h2", { id: "sd-mock-setup-h", text: "Set up" }));
      var fs = h("fieldset", { class: "sd-mock-subjects" }, h("legend", { text: "Subjects (none ticked = all)" }));
      subs.forEach(function (s) {
        var id = "sd-mock-s-" + s.id, cb = h("input", { type: "checkbox", id: id, value: s.id, checked: ms.cfg.subjects.indexOf(s.id) >= 0 });
        cb.addEventListener("change", function () { var set = ms.cfg.subjects.filter(function (x) { return x !== s.id; }); if (cb.checked) set.push(s.id); ms.cfg.subjects = set; });
        fs.appendChild(h("label", { class: "sd-mock-check", for: id }, cb, " " + s.title + " ", h("small", { class: "sd-muted", text: "(" + s.n + ")" })));
      });
      form.appendChild(fs);
      function picker(id, label, values, cur, fmt, onPick) {
        var sel = h("select", { id: id, class: "sd-input sd-mock-select" });
        values.forEach(function (v) { sel.appendChild(h("option", { value: String(v), selected: v === cur, text: fmt(v) })); });
        sel.addEventListener("change", function () { onPick(sel.value); });
        return h("div", { class: "sd-mock-field" }, h("label", { for: id, text: label }), sel);
      }
      form.appendChild(h("div", { class: "sd-mock-row" },
        picker("sd-mock-level", "Level", M.levels, ms.cfg.level, function (v) { return M.levelLabels[v]; }, function (v) { ms.cfg.level = v; }),
        picker("sd-mock-count", "Questions", M.counts, ms.cfg.count, function (v) { return v + " questions"; }, function (v) { ms.cfg.count = +v; }),
        picker("sd-mock-seconds", "Time per question", M.seconds, ms.cfg.seconds, function (v) { return fmtClock(v) + " min"; }, function (v) { ms.cfg.seconds = +v; })));
      form.appendChild(h("p", { class: "sd-muted", text: "Questions you missed or graded Partly come first, then new ones. At most two per topic page." }));
      form.appendChild(h("div", { class: "sd-ev-actions" }, h("button", { type: "submit", class: "sd-btn sd-btn-primary", id: "sd-mock-start" }, "Start mock interview")));
      form.addEventListener("submit", function (e) { e.preventDefault(); beginMock(); });
      main.appendChild(form);
      var past = (data.progress.mocks || []).slice().reverse();
      var hist = h("section", { class: "sd-card", id: "sd-mock-history", "aria-labelledby": "sd-mock-hist-h" }, h("h2", { id: "sd-mock-hist-h", text: "Past mock interviews" }));
      if (!past.length) hist.appendChild(h("p", { class: "sd-emptynote", text: "No mock interviews yet. Your results will appear here." }));
      else {
        var ul = h("ul", { class: "sd-mock-past" });
        past.slice(0, 8).forEach(function (m) {
          var graded = m.got + m.partly + m.missed, pctv = graded ? Math.round((m.got + m.partly / 2) * 100 / graded) : 0;
          ul.appendChild(h("li", null, h("strong", { text: fmtDate(m.at, true) + " · " + pctv + "%" }),
            " · " + m.count + " questions, " + M.levelLabels[m.level].toLowerCase() + " · Got it " + m.got + ", Partly " + m.partly + ", Missed " + m.missed +
            (m.weak.length ? " · revise: " + m.weak.slice(0, 3).map(topicTitleOf).join(", ") : "")));
        });
        hist.appendChild(ul);
      }
      main.appendChild(hist);
    }
    /* ---------- My Plan: the 84-day plan from topic-plan.js. Present only when the host passes opts.myPlan. ----------
       The current plan-day is the first day not ticked; it never moves with the calendar alone. */
    function planTopicTitle(id) {
      var subs = opts.roadmap.subjects || [];
      for (var i = 0; i < subs.length; i++) for (var j = 0; j < subs[i].topics.length; j++) if (subs[i].topics[j].id === id) return subs[i].topics[j].title;
      return id;
    }
    function planDone() { return (data.progress.myPlan && data.progress.myPlan.done) || {}; }
    function myPlanLink() {
      if (!opts.myPlan) return null;
      var cur = opts.myPlan.current(data.progress.myPlan);
      if (!cur) return h("p", { class: "sd-plan-link" }, h("strong", { text: "My Plan: " }), "all " + opts.myPlan.days.length + " days done. ", h("a", { href: "#plan", id: "sd-start-plan", text: "Open My Plan" }), ".");
      return h("p", { class: "sd-plan-link" }, h("strong", { text: "My Plan: " }), h("a", { href: "#plan", id: "sd-start-plan", text: "Day " + cur.n + " · " + cur.topics.slice(0, 3).map(planTopicTitle).join(", ") + (cur.topics.length > 3 ? " +" + (cur.topics.length - 3) : "") }), ". Tick it in My Plan when you finish.");
    }
    function planItem(it) {
      var P = opts.topicPages || {};
      function topicLink(id, recall, label) {
        return h("a", { href: "#topic/" + id, onclick: recall ? function () { state.topicMode = "recall"; } : null, text: label || planTopicTitle(id) });
      }
      var soon = function (id) { return P[id] ? null : h("small", { class: "sd-muted", text: " (full page coming: the link shows its summary and session)" }); };
      switch (it.kind) {
        case "revise": return h("li", { class: "sd-pi sd-pi-revise" }, h("strong", { text: "Revise: " }), h("a", { href: "#revise", text: "Due today" }), " · " + it.text.replace(/^1[05] min Due today: /, ""));
        case "topic": return h("li", { class: "sd-pi sd-pi-topic" }, h("strong", { text: "Learn: " }), topicLink(it.topic), soon(it.topic));
        case "recall": return h("li", { class: "sd-pi sd-pi-topic" }, h("strong", { text: "Revise page: " }), topicLink(it.topic, true, planTopicTitle(it.topic) + " in Recall mode"));
        case "dsa": return h("li", { class: "sd-pi sd-pi-dsa" }, h("strong", { text: "DSA: " }), topicLink(it.topic), " · " + it.text);
        case "speak": return h("li", { class: "sd-pi" }, h("strong", { text: "Speak: " }), it.text.replace(/ in Recall mode.*$/, " in "), topicLink(it.topic, true, planTopicTitle(it.topic) + " (Recall mode)"), ", answer out loud and grade yourself honestly.");
        case "mock": return h("li", { class: "sd-pi sd-pi-mock" }, h("strong", { text: "Mock: " }), h("a", { href: "#mock", text: "Open Mock interview" }), " · " + it.text.replace(/^Mock interview: /, ""));
        default: return h("li", { class: "sd-pi" }, h("strong", { text: { code: "Code: ", project: "Project: ", apply: "Apply: " }[it.kind] || "" }), it.text.replace(/^Project: /, ""));
      }
    }
    function planTick(day, done) {
      var id = "sd-plan-tick-" + day.n;
      var cb = h("input", { type: "checkbox", id: id, class: "sd-plan-cb", checked: !!done, "data-day": String(day.n) });
      cb.addEventListener("change", function () { emit({ type: "myPlan", day: day.n, done: cb.checked }); });
      return h("label", { class: "sd-plan-tick", for: id }, cb, h("span", { text: done ? "Done" : "Mark Day " + day.n + " done" }));
    }
    function planDayHead(day, done) {
      return [h("span", { class: "sd-plan-dn", text: "Day " + day.n }),
        h("span", { class: "sd-plan-dd", text: fmtDate(day.date) + " · " + (day.weekend ? "about 6.5 h" : "about 2 h") + (day.revise ? " · revision" : "") }),
        done ? h("span", { class: "sd-chip sd-plan-donechip", text: "✓ done " + fmtDate(done) }) : null];
    }
    function viewMyPlan() {
      var M = opts.myPlan, days = M.days, done = planDone(), cur = M.current(data.progress.myPlan);
      var count = days.filter(function (d) { return done[String(d.n)]; }).length;
      add(main, [h("header", { class: "sd-hero" }, h("p", { class: "sd-eyebrow", text: opts.myPlan.weeks.length + " weeks · weekdays 9–11 PM IST · weekends about 6.5 h" }), h("h1", { text: "My Plan" }),
        h("p", { class: "sd-muted", text: "One plan-day at a time. Tick a day when you finish it. The plan moves only when you tick, never by the calendar, so a missed evening simply waits for you." }),
        h("div", { class: "sd-plan-overall" }, h("span", { text: count + " of " + days.length + " days done" }), meter(Math.round(count * 100 / days.length), "My Plan progress")))]);
      if (cur) {
        var behind = M.behind(cur, data.today);
        main.appendChild(h("section", { class: "sd-card sd-plan-current", id: "sd-plan-current", "aria-labelledby": "sd-plan-cur-h" },
          h("div", { class: "sd-card-h" }, h("h2", { id: "sd-plan-cur-h", text: "Up next: Day " + cur.n + " of " + days.length }), h("span", { class: "sd-chip", text: "Week " + cur.week })),
          h("p", { class: "sd-muted", text: "Suggested for " + fmtDate(cur.date, true) + " · " + (cur.weekend ? "about 6.5 hours" : "about 2 hours") + "." + (behind ? " You are " + behind + " day" + (behind === 1 ? "" : "s") + " behind the suggested date. That is fine: continue from here." : "") }),
          h("ol", { class: "sd-plan-items" }, cur.items.map(planItem)),
          planTick(cur, null)));
      } else main.appendChild(h("section", { class: "sd-card sd-plan-current", id: "sd-plan-current" }, h("h2", { text: "All " + days.length + " days done" }), h("p", { text: "Keep Due today going every evening and do one mock interview a week." })));
      M.weeks.forEach(function (title, wi) {
        var wk = days.filter(function (d) { return d.week === wi + 1; });
        var wdone = wk.filter(function (d) { return done[String(d.n)]; }).length;
        var open = cur ? cur.week === wi + 1 : false;
        var list = h("ol", { class: "sd-plan-days" });
        wk.forEach(function (d) {
          var isCur = cur && cur.n === d.n, dn = done[String(d.n)];
          var li = h("li", { class: "sd-plan-day" + (isCur ? " is-current" : "") + (dn ? " is-done" : "") + (d.weekend ? " is-weekend" : ""), id: "sd-plan-day-" + d.n, "aria-current": isCur ? "step" : null },
            h("div", { class: "sd-plan-dh" }, planDayHead(d, dn), isCur ? h("span", { class: "sd-chip sd-plan-nowchip", text: "Up next" }) : null),
            h("ul", { class: "sd-plan-items" }, d.items.filter(function (it) { return it.kind !== "code" && it.kind !== "speak" && it.kind !== "revise"; }).map(planItem)),
            planTick(d, dn));
          list.appendChild(li);
        });
        main.appendChild(h("details", { class: "sd-card sd-plan-week", id: "sd-plan-week-" + (wi + 1), open: open },
          h("summary", null, h("strong", { text: "Week " + (wi + 1) + " · " + title }), h("span", { class: "sd-plan-wc", text: wdone + "/" + wk.length })),
          h("p", { class: "sd-muted", text: "Every day also has: 10 min Due today, run the Java example, and speak 3–4 questions in Recall mode." }), list));
      });
    }
    function topicTitleOf(id) { var f = recallCatalog().find(function (q) { return q.topicId === id; }); return f ? f.topicTitle : id; }
    function viewMockRun(ms) {
      var entry = ms.items[ms.i], item = entry.question, left = mockLeft(ms);
      add(main, [h("header", { class: "sd-hero sd-mock-hero" }, h("p", { class: "sd-eyebrow", text: "Mock interview · question " + (ms.i + 1) + " of " + ms.items.length }),
        h("div", { class: "sd-mock-bar" }, meter(Math.round(ms.i * 100 / ms.items.length), "Mock interview progress"),
          h("span", { class: "sd-mock-timer" + (!ms.revealed && left <= 15 ? " is-low" : ""), id: "sd-mock-timer", role: "timer", "aria-label": "Time left", text: ms.revealed ? (ms.timedOut && ms.timedOut[entry.id] ? "0:00" : "Done") : fmtClock(left) })))]);
      var card = h("article", { class: "sd-card sd-mock-q", "data-qid": entry.id });
      card.appendChild(h("p", { class: "sd-muted" }, h("span", { class: "sd-pill", text: item.level }), " " + entry.subjectTitle + " · " + entry.topicTitle));
      card.appendChild(h("h2", { class: "sd-recall-q", id: "sd-mock-qtext", text: item.q }));
      var ta = h("textarea", { class: "sd-notes-ta sd-mock-ta", id: "sd-mock-answer", rows: "5", placeholder: "Answer as you would out loud: the 30-second version first, then depth. Not saved." });
      ta.value = ms.answers[entry.id] || "";
      ta.addEventListener("input", function () { ms.answers[entry.id] = ta.value; });
      card.appendChild(h("label", { for: "sd-mock-answer", class: "sd-vh", text: "Your answer" }));
      card.appendChild(ta);
      if (!ms.revealed) {
        card.appendChild(h("div", { class: "sd-ev-actions" },
          h("button", { type: "button", class: "sd-btn sd-btn-primary", id: "sd-mock-reveal", onclick: function () { ms.revealed = true; stopMockTimer(); render(false); var g = document.querySelector(".sd-mock-q .sd-grade button"); if (g) g.focus(); } }, "Reveal model answer"),
          h("button", { type: "button", class: "sd-btn sd-btn-ghost", id: "sd-mock-stop", onclick: finishMock }, "End interview")));
        main.appendChild(card);
        startMockTimer();
        setTimeout(function () { var t = document.getElementById("sd-mock-answer"); if (t && document.activeElement === document.body) t.focus({ preventScroll: true }); }, 0);
        return;
      }
      if (ms.timedOut && ms.timedOut[entry.id]) card.appendChild(h("p", { class: "sd-callout sd-callout-warn", text: "Time is up. Compare your answer with the model answer and grade honestly." }));
      card.appendChild(answerBody(item));
      var grades = h("div", { class: "sd-grade", role: "group", "aria-label": "Grade yourself" }, h("span", { class: "sd-muted", text: "How did you do? " }));
      ["got", "partly", "missed"].forEach(function (g) {
        grades.appendChild(h("button", { type: "button", class: "sd-btn sd-grade-" + g, "data-grade": g, onclick: function () {
          ms.grades[entry.id] = g;
          emit({ type: "recall", id: entry.id, grade: g }).then(function (r) { if (r && r.ok === false) delete ms.grades[entry.id]; });
          if (ms.i + 1 >= ms.items.length) { finishMock(); return; }
          ms.i++; ms.revealed = false; ms.deadline = Date.now() + ms.cfg.seconds * 1000;
          render(true);
        } }, gradeLabel(g)));
      });
      card.appendChild(grades);
      card.appendChild(h("div", { class: "sd-ev-actions" }, h("button", { type: "button", class: "sd-btn sd-btn-ghost", id: "sd-mock-stop", onclick: finishMock }, "End interview")));
      main.appendChild(card);
    }
    function viewMockDone(ms) {
      var sum = ms.result || opts.mock.summary(ms.items, ms.grades);
      add(main, [h("header", { class: "sd-hero" }, h("p", { class: "sd-eyebrow", text: "Mock interview · " + fmtDate(data.today, true) }), h("h1", { text: "Session summary" }),
        h("p", { class: "sd-muted", text: sum.graded ? "You graded " + sum.graded + " of " + sum.total + " questions. Each grade is already in Due today and your readiness." : "No questions were graded, so nothing was saved." }))]);
      var card = h("section", { class: "sd-card sd-mock-summary", id: "sd-mock-summary", "aria-labelledby": "sd-mock-sum-h" },
        h("div", { class: "sd-card-h" }, h("h2", { id: "sd-mock-sum-h", text: "Score" }), h("strong", { class: "sd-ready-overall", id: "sd-mock-score", text: sum.score + "%" })),
        h("ul", { class: "sd-mock-counts" },
          h("li", null, h("strong", { text: String(sum.got) }), " Got it"), h("li", null, h("strong", { text: String(sum.partly) }), " Partly"),
          h("li", null, h("strong", { text: String(sum.missed) }), " Missed"), h("li", null, h("strong", { text: String(sum.skipped) }), " Not answered")));
      main.appendChild(card);
      var weak = h("section", { class: "sd-card", id: "sd-mock-weak", "aria-labelledby": "sd-mock-weak-h" }, h("h2", { id: "sd-mock-weak-h", text: "Weak topics to revise" }));
      if (!sum.weak.length) weak.appendChild(h("p", { class: "sd-emptynote", text: sum.graded ? "No weak topics this time. Well done. Try a harder level next." : "Grade some questions to see weak topics." }));
      else {
        var ul = h("ol", { class: "sd-mock-weaklist" });
        sum.weak.forEach(function (w) { ul.appendChild(h("li", null, h("a", { href: "#topic/" + w.topicId, onclick: function () { state.topicMode = "recall"; }, text: w.topicTitle }), " · " + w.subjectTitle)); });
        weak.appendChild(ul);
        weak.appendChild(h("p", { class: "sd-muted", text: "Open each topic in Recall mode and answer its questions again. Missed questions also come back in Due today tomorrow." }));
      }
      main.appendChild(weak);
      var list = h("section", { class: "sd-card", "aria-labelledby": "sd-mock-list-h" }, h("h2", { id: "sd-mock-list-h", text: "Questions" }));
      var ol = h("ol", { class: "sd-mock-qlist" });
      ms.items.forEach(function (q) { var g = ms.grades[q.id]; ol.appendChild(h("li", null, h("span", { class: "sd-pill sd-recall-" + (g || "new"), text: g ? gradeLabel(g) : "Not answered" }), " " + q.question.q + " ", h("a", { href: "#topic/" + q.topicId, text: q.topicTitle }))); });
      list.appendChild(ol);
      main.appendChild(list);
      main.appendChild(h("div", { class: "sd-ev-actions" },
        h("button", { type: "button", class: "sd-btn sd-btn-primary", id: "sd-mock-again", onclick: function () { ms.phase = "setup"; render(true); } }, "New mock interview"),
        h("a", { class: "sd-btn sd-btn-ghost", href: "#revise", text: "Open Due today" })));
    }
    var MOTIVATION = [
      "Five years of real work is your edge. Tonight you only turn it into words you can say out loud.",
      "Confidence is not a feeling you wait for. It is the pile of questions you have already answered from memory.",
      "You do not need to know everything. You need to explain what you know clearly and calmly.",
      "One topic, done properly, beats ten topics skimmed. Go deep tonight.",
      "Every Missed today is one question that cannot surprise you in the interview.",
      "Interviewers hire people who can reason out loud. Practise reasoning, not memorising.",
      "Small and daily wins. Ninety minutes tonight, then sleep on time.",
      "Your scattered knowledge is still knowledge. The recall queue puts it in order, one card at a time.",
      "Rejections are data, not verdicts. Each one shows the next card to practise.",
      "Say it out loud once. Writing it by hand twice. That is how it sticks.",
      "The goal is not to look perfect. The goal is to be clearer than you were yesterday.",
      "Keep the job, keep the income, keep studying. Slow and steady gets the offer.",
      "A good story about your own project is worth more than a perfect definition.",
      "Missed is not failure. Not grading yourself is."
    ];
    // One streak for the learner: the larger of the engagement streak and the study-day streak kept in the main progress key
    // (session started/finished or at least one recall grade that day).
    function mergedStreak() {
      var mine = opts.recall.studyStreak ? opts.recall.studyStreak(data.progress.studyDays || [], data.today) : { current: 0, best: 0, today: false };
      var eng = (derived.eng && derived.eng.streak) || {};
      return { current: Math.max(mine.current, eng.current || 0), best: Math.max(mine.best, eng.best || 0, mine.current, eng.current || 0), today: mine.today || !!eng.todayDone };
    }
    // Tonight's new topic follows My Plan (the first page of the current plan-day) so Today and My Plan never disagree.
    function planTopic() {
      if (!opts.myPlan) return null;
      var cur = opts.myPlan.current(data.progress.myPlan), P = opts.topicPages || {};
      if (!cur) return null;
      for (var i = 0; i < cur.topics.length; i++) {
        var f = P[cur.topics[i]] && findRoadEntry(cur.topics[i]);
        if (f) return { topicId: f.entry.id, topicTitle: f.entry.title, subjectTitle: f.subject.title, fromPlan: true };
      }
      return null;
    }
    function startHere(rs) {
      var due = dueList(), sug = planTopic() || suggestTopic(), seed = 0;
      for (var i = 0; i < data.today.length; i++) seed = (seed * 31 + data.today.charCodeAt(i)) % 9973;
      var line = MOTIVATION[seed % MOTIVATION.length];
      var page = sug && opts.topicPages[sug.topicId];
      var steps = h("ol", { class: "sd-start-steps" },
        h("li", null, h("strong", { text: "10 min · Revision: " }), due.length ? [due.length + " question" + (due.length === 1 ? "" : "s") + " due. ", h("a", { href: "#revise", text: "Open Due today" }), "."] : ["nothing due yet. ", h("a", { href: "#revise", text: "Recall 3 new questions" }), " to start your queue."]),
        h("li", null, h("strong", { text: "New topic: " }), rs ? [h("a", { href: "#day-" + rs.n, text: "Session " + rs.n }), " from the 56-day plan"] : null, sug ? [rs ? ", plus the topic page " : "", h("a", { href: "#topic/" + sug.topicId, text: sug.topicTitle }), " (" + sug.subjectTitle + (sug.fromPlan ? ", today’s My Plan topic)." : ", your weakest subject right now).")] : "."),
        h("li", null, h("strong", { text: "Code: " }), rs ? ["do the practice and DSA blocks in ", h("a", { href: "#day-" + rs.n + "/practice", text: "Session " + rs.n + " practice" })] : "run the Java example on the topic page", page && page.code ? [", then run ", h("code", { text: page.code.run })] : null, "."),
        h("li", null, h("strong", { text: "Speak 4 questions: " }), sug ? ["open ", h("a", { href: "#topic/" + sug.topicId, onclick: function () { state.topicMode = "recall"; }, text: sug.topicTitle + " in Recall mode" }), ", answer 4 questions out loud and grade yourself."] : "pick any topic, switch to Recall mode and answer 4 questions out loud."));
      var note = [];
      if (page) {
        note.push("Explain " + sug.topicTitle + " in your own words in 5–6 lines, as if teaching a junior.");
        var d = page.diagram || page.sequence;
        if (d) note.push("Draw the diagram “" + (d.title || sug.topicTitle) + "” from memory" + (d.steps && d.steps.length ? ": " + d.steps.length + " steps, starting with “" + d.steps[0] + "”" : "") + ". Check it against the page.");
        if (page.tradeoffs && page.tradeoffs.length) note.push("Write 3 trade-offs with use when / avoid when: " + page.tradeoffs.slice(0, 3).map(function (t) { return t.choice; }).join("; ") + ".");
        if (page.questions && page.questions[0]) note.push("Write the 30-second answer to “" + page.questions[0].q + "” and one thing you must not say.");
      } else note.push("Write tonight’s topic in your own words, draw its diagram, and list 3 trade-offs.");
      return h("section", { class: "sd-card sd-start", id: "sd-start", "aria-labelledby": "sd-start-h" },
        h("div", { class: "sd-card-h" }, h("h2", { id: "sd-start-h", text: "Start here" })),
        h("p", { class: "sd-motivation", text: line }),
        myPlanLink(),
        h("h3", { text: "Tonight’s plan (about 2 hours)" }), steps,
        h("h3", { text: "Notebook prompt (write by hand)" }), h("ul", { class: "sd-notebook" }, note.map(function (t) { return h("li", { text: t }); })),
        h("p", { class: "sd-muted", text: "Streak counts days with a session started or finished, or at least one recall grade. It is saved with your progress." }));
    }
    function copyButton(getText, label, statusId) {
      var status = h("p", { class: "sd-muted", id: statusId, "aria-live": "polite" });
      var btn = h("button", { type: "button", class: "sd-btn", text: label });
      btn.addEventListener("click", function () {
        var text = getText();
        var done = function (ok) { status.textContent = ok ? "Copied. Paste it into a new ChatGPT or Grok chat." : "Select the text above and copy it."; };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
        else done(false);
      });
      return [btn, status];
    }
    function tutorPromptCard(topic) {
      var text = opts.aiPrompts.fill(opts.aiPrompts.master, topic);
      var ta = h("textarea", { class: "sd-notes-ta", id: "sd-tutor-prompt", readonly: "readonly", rows: "8", "aria-label": "AI tutor prompt for this topic" });
      ta.value = text;
      return h("section", { class: "sd-card" }, h("h2", { text: "AI tutor prompt (free ChatGPT or Grok)" }),
        h("p", { class: "sd-muted" }, "Teaches this topic step by step in Hinglish + English, one question at a time, and pulls the chat back if it drifts. More modes on ", h("a", { href: "#prompts", text: "AI Tutor Prompts" }), "."),
        ta, copyButton(function () { return ta.value; }, "Copy tutor prompt", "sd-tutor-status"));
    }
    function viewPrompts() {
      state.promptTopic = state.promptTopic || "";
      add(main, [h("header", { class: "sd-hero" }, h("p", { class: "sd-eyebrow", text: "Study with AI" }), h("h1", { text: "AI Tutor Prompts" }),
        h("p", { class: "sd-muted", text: "Copy a prompt into free ChatGPT or free Grok. Nothing is sent from this app and no key is needed. Type a topic below and every prompt fills it in. Start a new chat for each topic so old context does not pull the tutor off track." }))]);
      var input = h("input", { type: "text", class: "sd-input", id: "sd-prompt-topic", placeholder: "Topic, e.g. HashMap internals or Parking lot LLD", autocomplete: "off" });
      input.value = state.promptTopic;
      var cards = h("div", { class: "sd-prompt-list" });
      function paint() {
        cards.innerHTML = "";
        opts.aiPrompts.list.forEach(function (p) {
          var ta = h("textarea", { class: "sd-notes-ta", id: "sd-prompt-" + p.id, readonly: "readonly", rows: p.id === "master" ? "14" : "8", "aria-label": p.title });
          ta.value = opts.aiPrompts.fill(p.text, state.promptTopic.trim());
          cards.appendChild(h("section", { class: "sd-card sd-prompt", "data-prompt": p.id }, h("h2", { text: p.title }), h("p", { class: "sd-muted", text: p.use }), ta,
            copyButton(function () { return ta.value; }, "Copy prompt", "sd-prompt-status-" + p.id)));
        });
      }
      input.addEventListener("input", function () { state.promptTopic = input.value; paint(); });
      main.appendChild(h("section", { class: "sd-card" }, h("label", { for: "sd-prompt-topic", class: "sd-h2label", text: "Topic for the prompts" }), input,
        h("p", { class: "sd-muted", text: "Anti-drift tip: if the chat wanders, type “anchor”. The tutor repeats the topic and the step you were on, then continues." })));
      main.appendChild(cards);
      paint();
    }
    function viewTopic(id) {
      var found = findRoadEntry(id);
      if (!found) {
        main.dataset.view = "not-found";
        add(main, [h("h1", { text: "No topic with that id" }), h("p", null, h("a", { href: "#index", text: "Back to the index" }))]);
        return;
      }
      var packed = topicPageFor(found);
      if (packed) return renderTopicPage(found, packed);
      var e = found.entry, st = entryStatus(e, found.topic);
      var days = (e.days && e.days.length) ? e.days : [];
      var notes = days.length ? h("p", null, days.map(function (n, i) {
        return h("span", null, i ? " " : "", h("a", { href: "#day-" + n, text: "Day " + n + " notes are on the session page" }), ".");
      })) : null;
      add(main, [h("header", { class: "sd-hero" },
        h("p", { class: "sd-eyebrow", text: found.subject.title + (found.entry !== found.topic ? " · " + found.topic.title : "") }),
        h("h1", { text: e.title }),
        h("div", { class: "sd-meta" }, depthPill(e.depth), statusPill(st), dayLinks(e.days))),
        h("section", { class: "sd-card" },
          h("p", { text: e.summary || "No summary yet." }),
          notes,
          h("p", null, dayLinks(e.days)),
          h("p", null, "A full topic page is coming.",
            days.length ? [" In the meantime, ", h("a", { href: "#day-" + days[0], text: "open the Day " + days[0] + " session" }), "."] : null),
          h("p", null, h("a", { href: "#index", text: "Back to the index" })))]);
    }

    /* ---------- simple layout: Home, Library, lesson chrome (opts.layout === "simple") ---------- */
    var SUBJECT_ICONS = { java: "☕", story: "🎤", concurrency: "🧵", sql: "🗄️", kafka: "📨", redis: "⚡", resilience: "🛡️", devops: "🐳", lld: "🧩", hld: "🏗️", llm: "🤖", dsa: "🧮" };
    function subjectIcon(id) { return SUBJECT_ICONS[id] || "📘"; }
    function motivationLine() {
      var seed = 0;
      for (var i = 0; i < data.today.length; i++) seed = (seed * 31 + data.today.charCodeAt(i)) % 9973;
      return MOTIVATION[seed % MOTIVATION.length];
    }
    function greeting() { var hr = new Date().getHours(); return hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening"; }
    // Every page with a full topic page, in Index order: topic, then its subtopics that have their own page.
    var lessonCache = null;
    function lessonOrder() {
      if (lessonCache) return lessonCache;
      var P = opts.topicPages || {}, list = [];
      (opts.roadmap.subjects || []).forEach(function (s) {
        (s.topics || []).forEach(function (t) {
          if (P[t.id]) list.push({ id: t.id, title: t.title, subject: s, topic: t });
          (t.subtopics || []).forEach(function (x) { if (P[x.id] && P[x.id] !== P[t.id]) list.push({ id: x.id, title: x.title, subject: s, topic: t }); });
        });
      });
      return (lessonCache = list);
    }
    // Lesson progress comes only from recall grades already saved in progress.recall (no new storage).
    function pageGrades(pageId) {
      var page = (opts.topicPages || {})[pageId], map = recallMap(), total = page && page.questions ? page.questions.length : 0, graded = 0;
      for (var i = 0; i < total; i++) if (map[opts.recall.recallId(pageId, i)]) graded++;
      return { total: total, graded: graded, done: total > 0 && graded === total, started: graded > 0 };
    }
    function subjectLessons(sid) { return lessonOrder().filter(function (l) { return l.subject.id === sid; }); }
    function nextLesson(sid) {
      var ls = subjectLessons(sid);
      return ls.find(function (l) { var g = pageGrades(l.id); return g.started && !g.done; }) || ls.find(function (l) { return !pageGrades(l.id).done; }) || null;
    }
    function crumbs(parts) {
      var ol = h("ol");
      parts.forEach(function (p, i) {
        ol.appendChild(h("li", null, p[1] && i < parts.length - 1 ? h("a", { href: p[1], text: p[0] }) : h("span", { "aria-current": i === parts.length - 1 ? "page" : null, text: p[0] })));
      });
      return h("nav", { class: "sd-crumbs", "aria-label": "Breadcrumb" }, ol);
    }

    function viewHome() {
      var M = opts.myPlan, cur = M.current(data.progress.myPlan), due = dueList(), rd = readiness(), st = streakOf(derived.eng);
      var sug = planTopic() || suggestTopic(), page = sug && opts.topicPages[sug.topicId];
      var codeItem = cur && (cur.items || []).find(function (it) { return it.kind === "code" && it.text; });
      var streakTxt = st.current ? st.current + "-day streak" : "No streak yet";
      var streakSub = st.todayOff ? "Day off: streak is safe" : st.todayDone ? "Today counted ✓" : st.current ? "Study tonight to keep it" : "Start one tonight";
      add(main, h("header", { class: "sd-home-hero" },
        h("p", { class: "sd-eyebrow", text: fmtDate(data.today, true) }),
        h("h1", { text: greeting() + " 👋" }),
        h("div", { class: "sd-home-motiv" },
          h("a", { class: "sd-stat sd-stat-streak sd-home-streak" + (st.atRisk ? " is-risk" : ""), href: "#activity" }, h("span", { class: "sd-stat-ico", "aria-hidden": "true", text: "🔥" }),
            h("span", { class: "sd-stat-body" }, h("strong", { class: "sd-stat-v", text: streakTxt }), h("small", { text: streakSub + (st.best ? " · best " + st.best : "") }))),
          h("p", { class: "sd-motivation", text: motivationLine() }))));
      // One primary action: today's My Plan day.
      var ctaText = cur ? "Start Day " + cur.n + ": " + cur.topics.slice(0, 3).map(planTopicTitle).join(", ") + (cur.topics.length > 3 ? " +" + (cur.topics.length - 3) : "") : "All " + M.days.length + " days done: open My Plan";
      var behind = cur ? M.behind(cur, data.today) : 0;
      main.appendChild(h("section", { class: "sd-cta-card", "aria-labelledby": "sd-start-plan" },
        h("a", { class: "sd-cta", href: "#plan", id: "sd-start-plan" }, h("span", { class: "sd-cta-t", text: ctaText }), h("span", { class: "sd-cta-arrow", "aria-hidden": "true", text: "→" })),
        h("p", { class: "sd-cta-sub", text: cur ? "Week " + cur.week + " · " + (cur.weekend ? "about 6.5 hours" : "about 2 hours") + (behind ? " · continue from here, no pressure" : "") + " · tick it in My Plan when you finish" : "Keep Due today going every evening." })));
      main.appendChild(h("div", { class: "sd-home-stats" },
        h("a", { class: "sd-mini", href: "#practice", id: "sd-home-due" }, h("span", { class: "sd-mini-v", text: String(due.length) }), h("span", { class: "sd-mini-l", text: "Due today" })),
        h("a", { class: "sd-mini", href: "#practice", id: "sd-home-ready" }, h("span", { class: "sd-mini-v", text: rd.overall + "%" }), h("span", { class: "sd-mini-l", text: "Interview readiness" })),
        h("a", { class: "sd-mini", href: "#plan" }, h("span", { class: "sd-mini-v", text: Object.keys(planDone()).length + "/" + M.days.length }), h("span", { class: "sd-mini-l", text: "Plan days done" }))));
      // The 4-step checklist for tonight: Revise due → Learn → Code → Speak.
      function step(n, title, body, href, onclick) {
        return h("li", { class: "sd-step-row" }, h("span", { class: "sd-step-n", "aria-hidden": "true", text: String(n) }),
          h("div", { class: "sd-step-body" }, h("strong", { class: "sd-step-t" }, href ? h("a", { href: href, onclick: onclick || null, text: title }) : title), h("p", { class: "sd-muted" }, body)));
      }
      var steps = h("ol", { class: "sd-start-steps" },
        step(1, "Revise due", ["10 min Revision: ", due.length ? due.length + " question" + (due.length === 1 ? "" : "s") + " due. Answer each out loud, then grade." : "nothing due yet. Recall 3 new questions to start your queue."], "#practice"),
        step(2, "Learn" + (sug ? ": " + sug.topicTitle : ""), [sug ? sug.subjectTitle + (sug.fromPlan ? " · today’s My Plan topic. " : " · your weakest subject. ") : "", "Read it, then draw the diagram and 3 trade-offs in your notebook."], sug ? "#topic/" + sug.topicId : "#library"),
        step(3, "Code", codeItem ? [codeItem.text.replace(/^Code: /, "")] : page && page.code ? ["Type and run the Java example: ", h("code", { text: page.code.run })] : ["Type and run the Java example on the topic page."], sug ? "#topic/" + sug.topicId : null),
        step(4, "Speak", ["Speak 4 questions out loud in Recall mode and grade yourself honestly."], sug ? "#topic/" + sug.topicId : null, function () { state.topicMode = "recall"; }));
      var note = [];
      if (page) {
        note.push("Explain " + sug.topicTitle + " in your own words in 5–6 lines, as if teaching a junior.");
        var d = page.diagram || page.sequence;
        if (d) note.push("Draw the diagram “" + (d.title || sug.topicTitle) + "” from memory" + (d.steps && d.steps.length ? ": " + d.steps.length + " steps, starting with “" + d.steps[0] + "”" : "") + ". Check it against the page.");
        if (page.tradeoffs && page.tradeoffs.length) note.push("Write 3 trade-offs with use when / avoid when: " + page.tradeoffs.slice(0, 3).map(function (t) { return t.choice; }).join("; ") + ".");
        if (page.questions && page.questions[0]) note.push("Write the 30-second answer to “" + page.questions[0].q + "” and one thing you must not say.");
      } else note.push("Write tonight’s topic in your own words, draw its diagram, and list 3 trade-offs.");
      main.appendChild(h("section", { class: "sd-card sd-start sd-home-steps", id: "sd-start", "aria-labelledby": "sd-start-h" },
        h("div", { class: "sd-card-h" }, h("h2", { id: "sd-start-h", text: "Tonight’s 4 steps" }), h("span", { class: "sd-muted", text: "about 2 hours" })),
        steps,
        h("details", { class: "sd-notebox" }, h("summary", { text: "Notebook prompt (write by hand)" }), h("ul", { class: "sd-notebook" }, note.map(function (t) { return h("li", { text: t }); })))));
    }

    function viewLibrary(sid) {
      var subs = opts.roadmap.subjects || [], cat = recallCatalog();
      if (sid) {
        var s = subs.find(function (x) { return x.id === sid; });
        if (!s) { main.dataset.view = "not-found"; add(main, [h("h1", { text: "No subject with that id" }), h("p", null, h("a", { href: "#library", text: "Back to the Library" }))]); return; }
        return viewSubject(s);
      }
      var pages = lessonOrder().length;
      add(main, h("header", { class: "sd-hero sd-hero-plain" }, h("h1", { text: "Library" }),
        h("p", { class: "sd-muted" }, subs.length + " subjects · " + pages + " topic pages · " + fmtNum(cat.length) + " interview questions. ", h("a", { href: "#index", text: "Search every topic" }))));
      var grid = h("div", { class: "sd-libgrid" });
      subs.forEach(function (s) {
        var ls = subjectLessons(s.id), done = ls.filter(function (l) { return pageGrades(l.id).done; }).length, nx = nextLesson(s.id);
        var qn = cat.filter(function (q) { return q.subject === s.id; }).length, started = ls.some(function (l) { return pageGrades(l.id).started; });
        var pct = ls.length ? Math.round(done * 100 / ls.length) : 0;
        grid.appendChild(h("article", { class: "sd-libcard", "data-subject": s.id },
          h("a", { class: "sd-libcard-main", href: "#library/" + s.id },
            h("span", { class: "sd-libicon", "aria-hidden": "true", text: subjectIcon(s.id) }),
            h("h2", { class: "sd-libtitle", text: s.title }),
            h("p", { class: "sd-libmeta", text: ls.length + " pages · " + qn + " questions" })),
          h("div", { class: "sd-libprog" }, meter(pct, s.title + " progress"), h("span", { class: "sd-muted", text: done + "/" + ls.length + " done" })),
          nx ? h("a", { class: "sd-btn sd-btn-primary sd-libcont", href: "#topic/" + nx.id, "aria-label": (started ? "Continue " : "Start ") + s.title + ": " + nx.title }, started ? "Continue" : "Start")
            : h("a", { class: "sd-btn sd-libcont", href: "#library/" + s.id, text: ls.length ? "All done ✓" : "See topics" })));
      });
      main.appendChild(grid);
      main.appendChild(h("p", { class: "sd-muted sd-libnote", text: "A page counts as done when you have graded all of its questions in Recall mode." }));
    }
    function viewSubject(s) {
      var ls = subjectLessons(s.id), done = ls.filter(function (l) { return pageGrades(l.id).done; }).length, nx = nextLesson(s.id);
      add(main, [crumbs([["Library", "#library"], [s.title]]),
        h("header", { class: "sd-hero sd-hero-plain sd-subj-hero" },
          h("span", { class: "sd-libicon", "aria-hidden": "true", text: subjectIcon(s.id) }),
          h("div", null, h("h1", { text: s.title }), s.blurb ? h("p", { class: "sd-muted", text: s.blurb }) : null,
            h("div", { class: "sd-libprog" }, meter(ls.length ? Math.round(done * 100 / ls.length) : 0, s.title + " progress"), h("span", { class: "sd-muted", text: done + " of " + ls.length + " pages done" })),
            nx ? h("a", { class: "sd-btn sd-btn-primary", href: "#topic/" + nx.id, id: "sd-subj-continue" }, (pageGrades(nx.id).started || done ? "Continue: " : "Start: ") + nx.title + " →") : null))]);
      var ol = h("ol", { class: "sd-toplist", id: "sd-toplist" }), i = 0;
      (s.topics || []).forEach(function (t) {
        var P = opts.topicPages || {}, has = !!P[t.id], g = has ? pageGrades(t.id) : null;
        i++;
        var icon = !has ? "…" : g.done ? "✓" : g.started ? "◐" : String(i);
        var subs = (t.subtopics || []);
        ol.appendChild(h("li", { class: "sd-toprow" + (!has ? " is-coming" : g.done ? " is-done" : g.started ? " is-started" : ""), "data-topic": t.id },
          h("span", { class: "sd-toprow-n", "aria-hidden": "true", text: icon }),
          h("div", { class: "sd-toprow-b" },
            h("a", { class: "sd-toprow-t", href: "#topic/" + t.id, text: t.title }),
            h("p", { class: "sd-muted sd-toprow-m" }, [t.depth, has ? g.graded + "/" + g.total + " graded" : "Coming soon"].filter(Boolean).join(" · ")),
            subs.length ? h("p", { class: "sd-toprow-subs" }, h("span", { class: "sd-muted", text: "Also: " }), subs.map(function (x, k) { return h("span", null, k ? ", " : "", h("a", { href: "#topic/" + x.id, text: x.title })); })) : null),
          h("span", { class: "sd-vh", text: !has ? ", coming" : g.done ? ", done" : g.started ? ", started" : ", not started" })));
      });
      main.appendChild(h("section", { class: "sd-card sd-toplist-card", "aria-label": s.title + " topics" }, ol));
    }
    // Lesson chrome around a topic page: breadcrumb, progress, step bar, and Prev/Next at the bottom.
    function lessonTop(found, pageId) {
      var ls = lessonOrder(), idx = ls.findIndex(function (l) { return l.id === pageId; });
      var sl = subjectLessons(found.subject.id), si = sl.findIndex(function (l) { return l.id === pageId; });
      var g = pageGrades(pageId), page = opts.topicPages[pageId];
      var parts = [["Library", "#library"], [found.subject.title, "#library/" + found.subject.id]];
      if (found.entry !== found.topic) parts.push([found.topic.title, "#topic/" + found.topic.id]);
      parts.push([found.entry.title]);
      function jump(id, mode) {
        return function (e) {
          e.preventDefault();
          if (mode && state.topicMode !== mode) { state.topicMode = mode; render(false); }
          var el = document.getElementById(id); if (el) el.scrollIntoView({ block: "start" });
        };
      }
      var firstSec = (page.sections && page.sections[0] && page.sections[0].id) || "sd-why";
      var stepsDef = [
        ["read", "Read", "#" + firstSec, jump(firstSec, "read"), state.topicMode === "read" && !g.started ? "is-now" : ""],
        ["recall", "Recall", "#sd-qa", jump("sd-qa", "recall"), (state.topicMode === "recall" ? "is-now" : "") + (g.started ? " is-part" : "")],
        ["code", "Code", page.code ? "#sd-code" : page.sqlLab ? "#sd-sql" : null, page.code ? jump("sd-code") : page.sqlLab ? jump("sd-sql") : null, ""],
        ["done", "Done", "#sd-lesson-end", jump("sd-lesson-end"), g.done ? "is-done" : ""]];
      var bar = h("ol", { class: "sd-steps", id: "sd-steps", "aria-label": "Lesson steps" });
      stepsDef.forEach(function (d, k) {
        var sub = d[0] === "recall" ? g.graded + "/" + g.total : d[0] === "done" && g.done ? "✓" : d[0] === "code" && !page.code && !page.sqlLab ? "—" : "";
        var inner = [h("span", { class: "sd-steps-n", "aria-hidden": "true", text: d[0] === "done" && g.done ? "✓" : String(k + 1) }), h("span", { class: "sd-steps-t", text: d[1] }), sub && d[0] !== "done" ? h("small", { text: sub }) : null];
        bar.appendChild(h("li", { class: "sd-steps-i " + d[4], "data-step": d[0] }, d[2] ? h("a", { href: d[2], onclick: d[3] }, inner) : h("span", { class: "sd-steps-off" }, inner)));
      });
      return [crumbs(parts),
        h("div", { class: "sd-lessonprog" }, h("span", { class: "sd-muted", text: "Page " + (si + 1) + " of " + sl.length + " in " + found.subject.title + " · " + g.graded + "/" + g.total + " questions graded" }),
          meter(g.total ? Math.round(g.graded * 100 / g.total) : 0, "Questions graded on this page")),
        bar, { idx: idx, list: ls, g: g }];
    }
    function lessonEnd(info) {
      var prev = info.idx > 0 ? info.list[info.idx - 1] : null, next = info.idx >= 0 && info.idx < info.list.length - 1 ? info.list[info.idx + 1] : null, g = info.g;
      return h("section", { class: "sd-card sd-lesson-end", id: "sd-lesson-end", "aria-labelledby": "sd-lesson-end-h" },
        h("h2", { id: "sd-lesson-end-h", text: g.done ? "Lesson done ✓" : "Finish this lesson" }),
        h("p", { class: "sd-muted", text: g.done ? "All " + g.total + " questions are graded. They come back in Due today on their revision day." : "Switch to Recall mode and grade all " + g.total + " questions (" + g.graded + " graded so far). That marks this page done in the Library." }),
        h("nav", { class: "sd-prevnext", "aria-label": "Previous and next topic" },
          prev ? h("a", { class: "sd-btn sd-pn-prev", id: "sd-prev", href: "#topic/" + prev.id }, h("small", { text: "← Previous" }), h("span", { text: prev.title })) : h("span"),
          next ? h("a", { class: "sd-btn sd-btn-primary sd-pn-next", id: "sd-next", href: "#topic/" + next.id }, h("small", { text: "Next →" }), h("span", { text: next.title })) : h("a", { class: "sd-btn", href: "#library", text: "Back to the Library" })));
    }
    function practiceTabs(cur) {
      if (!SIMPLE) return null;
      var due = dueList().length;
      return h("nav", { class: "sd-subtabs", "aria-label": "Practice" },
        h("a", { href: "#practice", class: "sd-subtab", "aria-current": cur === "due" ? "page" : null, text: "Due today (" + due + ")" }),
        opts.mock ? h("a", { href: "#mock", class: "sd-subtab", "aria-current": cur === "mock" ? "page" : null, text: "Mock interview" }) : null);
    }

    /* ---------- lifecycle ---------- */
    var routing = opts.routing !== false;
    if (routing) window.addEventListener("hashchange", onHash);
    state.route = parseHash();
    derive();
    if (routing && (state.route.view === "lesson" || (state.route.canonical && location.hash !== "#" + state.route.canonical))) onHash(); else render(false);

    return {
      update: function (next) {
        next = next || {};
        if (next.course) data.course = next.course;
        if (next.progress) data.progress = S.normalize(next.progress);
        if (next.today) data.today = next.today;
        if ("sync" in next) data.sync = next.sync;
        if ("engagement" in next) data.engagement = next.engagement;
        var a = document.activeElement, aid = a && a.id, sel = null, y = window.scrollY, sig = null;
        try { sel = a && a.selectionStart; } catch (e) {}
        if (a && !aid && root.contains(a)) { var anc = a.parentElement && a.parentElement.closest("[id]"); sig = { anc: anc && anc.id, tag: a.tagName, text: a.textContent.trim(), cls: (a.className || "").split(" ")[1] || "" }; }
        render(false);
        window.scrollTo(0, y);
        var el = aid ? document.getElementById(aid) : null;
        if (!el && sig) {
          var scope = (sig.anc && document.getElementById(sig.anc)) || main;
          var cands = Array.prototype.slice.call(scope.querySelectorAll(sig.tag));
          el = cands.find(function (c) { return c.textContent.trim() === sig.text; }) || (sig.cls ? cands.find(function (c) { return c.classList.contains(sig.cls); }) : null);
        }
        if (el) { el.focus({ preventScroll: true }); try { if (sel != null) el.setSelectionRange(sel, sel); } catch (e) {} }
      },
      navigate: function (hash) { location.hash = hash; },
      getRoute: function () { return Object.assign({}, state.route); },
      getDerived: function () { return derived; },
      flush: flushNotes,
      destroy: function () { flushNotes(); stopMockTimer(); window.removeEventListener("hashchange", onHash); window.removeEventListener("pagehide", flushNotes); window.removeEventListener("beforeunload", flushNotes); document.removeEventListener("visibilitychange", onVis); document.removeEventListener("keydown", onKey); document.removeEventListener("click", onDocClick); setNav(false); root.innerHTML = ""; root.classList.remove("sd-root"); }
    };
  }

  global.StudyDesk = { mount: mount, version: "2.0.0" };
})(typeof window !== "undefined" ? window : this);
