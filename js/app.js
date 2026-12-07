/* Main Application Controller for FDNY G-23 Exam Master */
const G23App = (() => {
  let DATA = { questions: [], flashcards: [], studyGuide: null, sources: null };
  let state = G23Storage.load();
  let currentView = "dashboard";
  let fcState = { list: [], index: 0, flipped: false, difficultOnly: false };
  let oneHourTimer = { id: null, stage: 0, remainingSec: 600 };

  async function init() {
    applyTheme(state.theme);
    await loadAllData();
    bindGlobalEvents();
    updateNavBadges();
    navigate("dashboard");
  }

  async function loadAllData() {
    try {
      const [q, fc, sg, src] = await Promise.all([
        fetch("data/questions.json").then(r => r.json()),
        fetch("data/flashcards.json").then(r => r.json()),
        fetch("data/study-guide.json").then(r => r.json()),
        fetch("data/sources.json").then(r => r.json())
      ]);
      DATA = { questions: q, flashcards: fc, studyGuide: sg, sources: src };
    } catch (err) {
      if (window.G23_DATA) {
        DATA = window.G23_DATA;
      } else {
        document.getElementById("app-root").innerHTML = `<div class="card"><h2>Data Load Error</h2><p>Please launch via a local server (e.g., <code>python3 -m http.server</code>) or keep <code>data/bundle.js</code> present.</p></div>`;
      }
    }
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const btn = document.getElementById("theme-toggle");
    if (btn) btn.textContent = theme === "dark" ? "☀️" : "🌙";
  }

  function bindGlobalEvents() {
    document.querySelectorAll(".nav-link").forEach(btn => {
      btn.addEventListener("click", () => navigate(btn.dataset.view));
    });
    document.getElementById("nav-home-brand").addEventListener("click", () => navigate("dashboard"));
    document.getElementById("theme-toggle").addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      applyTheme(state.theme);
      G23Storage.save(state);
    });
    document.getElementById("reset-progress-btn").addEventListener("click", () => {
      openModal(
        "Reset All Progress?",
        "<p>This will permanently erase all practice history, mistake tracking, mock exam scores, bookmarks, and flashcard status stored in this browser.</p>",
        [
          { label: "Cancel", cls: "btn", action: closeModal },
          { label: "Reset Everything", cls: "btn btn-primary", action: () => {
              state = G23Storage.resetAll();
              closeModal();
              updateNavBadges();
              navigate("dashboard");
            }
          }
        ]
      );
    });

    document.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT") return;
      if (!document.getElementById("modal-overlay").classList.contains("hidden")) {
        if (e.key === "Escape") closeModal();
        return;
      }
      if (G23Exam.isActive() && G23Exam.handleKey(e)) { e.preventDefault(); return; }
      if (G23Practice.isActive() && G23Practice.handleKey(e)) { e.preventDefault(); return; }
      if (currentView === "flashcards") {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flipFlashcard(); }
        if (e.key === "ArrowRight") { e.preventDefault(); stepFlashcard(1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); stepFlashcard(-1); }
      }
    });
  }

  function updateNavBadges() {
    const overall = G23Analytics.getOverallStats(DATA.questions, state);
    const badge = document.getElementById("nav-mistake-count");
    if (badge) badge.textContent = overall.activeMistakes;
  }

  function navigate(view) {
    G23Practice.stop();
    G23Exam.stop();
    stopOneHourTimer();
    currentView = view;

    document.querySelectorAll(".nav-link").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.view === view);
    });

    const root = document.getElementById("app-root");
    updateNavBadges();

    switch (view) {
      case "dashboard": renderDashboard(root); break;
      case "mock": renderMockSetup(root); break;
      case "practice": startInstantPractice(root); break;
      case "mustknow": startMustKnow(root); break;
      case "mistakes": renderMistakesView(root); break;
      case "topics": renderTopicsView(root); break;
      case "onehour": renderOneHourPrep(root, 0); break;
      case "numerical": startNumericalChallenge(root); break;
      case "flashcards": renderFlashcardsView(root, true); break;
      case "cheatsheet": renderCheatSheet(root); break;
      default: renderDashboard(root);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function renderDashboard(root) {
    const s = G23Analytics.getOverallStats(DATA.questions, state);
    const mustKnowCount = DATA.questions.filter(q => q.isMustKnow).length;
    const numCount = DATA.questions.filter(q => q.isNumerical).length;

    root.innerHTML = `
      <div class="hero-header">
        <div>
          <h1>FDNY G-23 Exam Master</h1>
          <p class="subtitle">Practice. Learn. Pass. — Focused strictly on FDNY G-23 (LPG/CNG at Outdoor Events &amp; Mobile Cooking)</p>
        </div>
        <div class="readiness-pill">
          <div class="label">Estimated Preparation Level</div>
          <div class="value"><span class="tag ${s.indicator.cls}">${s.indicator.label}</span> (${s.prepProgress}%)</div>
          <div class="note">Practice estimate only — does not guarantee actual exam results.</div>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card"><div class="stat-label">Questions Available</div><div class="stat-value">${s.total}</div><div class="stat-sub">100% G-23 source-verified</div></div>
        <div class="stat-card"><div class="stat-label">Completed</div><div class="stat-value">${s.completed} / ${s.total}</div><div class="stat-sub">${Math.round((s.completed/s.total)*100)}% bank coverage</div></div>
        <div class="stat-card"><div class="stat-label">Correct / Incorrect</div><div class="stat-value"><span style="color:var(--success)">${s.totalCorrect}</span> / <span style="color:var(--danger)">${s.totalWrong}</span></div><div class="stat-sub">${s.totalAttempts} total attempts</div></div>
        <div class="stat-card"><div class="stat-label">Overall Accuracy</div><div class="stat-value">${s.accuracy}%</div><div class="stat-sub">Official pass mark: 70%</div></div>
        <div class="stat-card"><div class="stat-label">Topics Mastered</div><div class="stat-value">${s.masteredTopics} / ${s.totalTopics}</div><div class="stat-sub">Weakest: ${escapeHtml(s.weakestTopic.slice(0, 26))}</div></div>
        <div class="stat-card"><div class="stat-label">Best Mock Score</div><div class="stat-value">${s.bestMock !== null ? s.bestMock + "%" : "—"}</div><div class="stat-sub">${state.mockHistory.length} mock(s) completed</div></div>
      </div>

      <div class="section-title">
        <span>Study &amp; Examination Modes</span>
        <span style="font-size:0.8rem;color:var(--text-muted);">Official G-23 Format: 25 Q · 38 min · 70% (18/25)</span>
      </div>

      <div class="modes-grid">
        <div class="mode-card featured">
          <div>
            <h3>Mode 1: Realistic Mock Exam</h3>
            <p>Timed 25-question exam (38 min, 70% pass) with question navigator, flags, auto-submit, and full source review.</p>
          </div>
          <button class="btn btn-primary" onclick="G23App.navigate('mock')">Start Mock Exam</button>
        </div>

        <div class="mode-card featured">
          <div>
            <h3>Mode 2: Instant Feedback Practice</h3>
            <p>Adaptive primary study mode prioritizing missed questions, weak topics, and high-yield rules with instant explanations.</p>
          </div>
          <button class="btn btn-primary" onclick="G23App.navigate('practice')">Start Adaptive Practice</button>
        </div>

        <div class="mode-card">
          <div>
            <h3>Mode 3: Must Know Before Your Exam</h3>
            <p>${mustKnowCount} high-priority safety, numerical, emergency, and commonly confused G-23 questions.</p>
          </div>
          <button class="btn" onclick="G23App.navigate('mustknow')">Study Must-Know (${mustKnowCount})</button>
        </div>

        <div class="mode-card">
          <div>
            <h3>Mode 4: Mistakes Only</h3>
            <p>Automatically tracks missed questions. Requires 2 separate correct answers to mark a question mastered.</p>
          </div>
          <button class="btn" onclick="G23App.navigate('mistakes')">Review Mistakes (${s.activeMistakes})</button>
        </div>

        <div class="mode-card">
          <div>
            <h3>Mode 5: Topic-Based Practice</h3>
            <p>Drill any of the 12 G-23 topics with filters for All, Unanswered, Incorrect, Difficult, or Bookmarked.</p>
          </div>
          <button class="btn" onclick="G23App.navigate('topics')">Browse 12 Topics</button>
        </div>

        <div class="mode-card featured">
          <div>
            <h3>Mode 6: Emergency 1-Hour Prep</h3>
            <p>Structured 60-minute crash plan: 10m Rules → 20m High-Priority Practice → 20m Mini-Mock → 10m Mistake Review.</p>
          </div>
          <button class="btn btn-warning" onclick="G23App.navigate('onehour')">Launch 1-Hour Plan</button>
        </div>

        <div class="mode-card">
          <div>
            <h3>Mode 7: Numerical Requirements</h3>
            <p>Master all ${numCount} verified G-23 distances, clearances, tank weights, hose limits, temperatures, and extinguisher ratings.</p>
          </div>
          <button class="btn" onclick="G23App.navigate('numerical')">Drill Numbers (${numCount})</button>
        </div>

        <div class="mode-card">
          <div>
            <h3>Mode 8: Interactive Flashcards</h3>
            <p>${DATA.flashcards.length} flip cards with Shuffle, Know It / Still Learning tracking, and Difficult Cards Only filter.</p>
          </div>
          <button class="btn" onclick="G23App.navigate('flashcards')">Open Flashcards</button>
        </div>

        <div class="mode-card">
          <div>
            <h3>Final Exam Cheat Sheet</h3>
            <p>Compact, printable last-minute reference for definitions, numbers, emergencies, prohibitions, and exam traps.</p>
          </div>
          <button class="btn" onclick="G23App.navigate('cheatsheet')">Open / Print Cheat Sheet</button>
        </div>
      </div>

      <div class="card" style="margin-top:18px;">
        <strong>Official Sources &amp; 2026 Booklet Verification Note</strong>
        <ul style="margin:8px 0 0;padding-left:18px;font-size:0.86rem;color:var(--text-muted);">
          ${DATA.sources.differencesNoted.map(d => `<li style="margin-bottom:4px;">${escapeHtml(d)}</li>`).join("")}
        </ul>
      </div>`;
  }

  function renderMockSetup(root) {
    const historyHtml = state.mockHistory.slice(0, 5).map(m => `
      <tr>
        <td>${new Date(m.date).toLocaleString()}</td>
        <td><strong>${m.scorePct}%</strong> (${m.correct}/${m.total})</td>
        <td><span class="tag ${m.passed ? "tag-green" : "tag-red"}">${m.passed ? "PASS" : "FAIL"}</span></td>
        <td>${Math.floor(m.timeTakenSec/60)}m ${m.timeTakenSec%60}s</td>
      </tr>`).join("");

    root.innerHTML = `
      <div class="card">
        <h2>Mode 1: Realistic FDNY G-23 Mock Examination</h2>
        <p style="color:var(--text-muted);">Modeled on the verified official FDNY G-23 touchscreen examination format. Correct answers are hidden until you submit.</p>
        <div class="stats-grid">
          <div class="stat-card"><div class="stat-label">Questions</div><div class="stat-value">25</div><div class="stat-sub">Verified Official</div></div>
          <div class="stat-card"><div class="stat-label">Time Limit</div><div class="stat-value">38 min</div><div class="stat-sub">Auto-submits at 00:00</div></div>
          <div class="stat-card"><div class="stat-label">Passing Score</div><div class="stat-value">70%</div><div class="stat-sub">Minimum 18 / 25 correct</div></div>
          <div class="stat-card"><div class="stat-label">Grading Rule</div><div class="stat-value">No Penalty</div><div class="stat-sub">Unanswered = incorrect</div></div>
        </div>
        <button class="btn btn-primary" id="start-official-mock">Begin 25-Question Timed Mock Exam</button>
      </div>
      ${state.mockHistory.length > 0 ? `
        <div class="card">
          <h3>Recent Mock Exam History</h3>
          <table class="data-table">
            <thead><tr><th>Date</th><th>Score</th><th>Result</th><th>Time Taken</th></tr></thead>
            <tbody>${historyHtml}</tbody>
          </table>
        </div>` : ""}`;

    document.getElementById("start-official-mock").addEventListener("click", startNewMock);
  }

  function startNewMock() {
    const root = document.getElementById("app-root");
    G23Exam.start(root, DATA.questions, state, {
      title: "FDNY G-23 Realistic Mock Examination",
      count: 25,
      durationMin: 38,
      passingPct: 70
    }, updateNavBadges);
  }

  function startInstantPractice(root) {
    const queue = G23Analytics.buildAdaptiveQueue(DATA.questions, state);
    G23Practice.start(root, queue, state, {
      title: "Mode 2: Adaptive Instant Feedback Practice",
      mode: "adaptive"
    }, updateNavBadges);
  }

  function startMustKnow(root) {
    const mk = DATA.questions.filter(q => q.isMustKnow);
    const ordered = G23Analytics.buildAdaptiveQueue(mk, state);
    root.innerHTML = `<div class="card" style="padding:12px 16px;border-left:4px solid var(--accent);">
      <strong>Must Know Before Your Exam (${mk.length} High-Priority Questions)</strong>
      <div style="font-size:0.82rem;color:var(--text-muted);">Selected from core G-23 safety rules, numerical limits, emergencies, and commonly confused regulations. These are independent practice questions, not leaked or guaranteed actual exam questions.</div>
    </div><div id="mk-runner"></div>`;
    G23Practice.start(document.getElementById("mk-runner"), ordered, state, {
      title: "Must Know Before Your Exam",
      mode: "mustknow"
    }, updateNavBadges);
  }

  function renderMistakesView(root) {
    const active = DATA.questions.filter(q => state.stats[q.id] && state.stats[q.id].mistakeActive);
    const repeated = active.filter(q => state.stats[q.id].repeatedMistakes > 0);

    root.innerHTML = `
      <div class="card">
        <h2>Mode 4: Mistakes Only Review</h2>
        <p style="color:var(--text-muted);">Every missed question is automatically saved here. You must answer a missed question correctly <strong>twice on separate attempts</strong> before it is marked mastered and removed.</p>
        <div class="filter-bar">
          <button class="btn btn-primary" id="btn-practice-mistakes" ${active.length === 0 ? "disabled" : ""}>Retake All Active Mistakes (${active.length})</button>
          <button class="btn" id="btn-practice-repeated" ${repeated.length === 0 ? "disabled" : ""}>Practice Repeated Mistakes (${repeated.length})</button>
        </div>
        ${active.length === 0
          ? `<p style="color:var(--success);font-weight:700;">Great work! You currently have 0 active mistakes to clear.</p>`
          : `<table class="data-table">
              <thead><tr><th>ID</th><th>Topic</th><th>Question</th><th>Mastery Progress</th><th>Repeated Misses</th></tr></thead>
              <tbody>
                ${active.map(q => {
                  const st = state.stats[q.id];
                  return `<tr>
                    <td><strong>${q.id}</strong></td>
                    <td>${escapeHtml(q.topic)}</td>
                    <td>${escapeHtml(q.question.slice(0, 90))}...</td>
                    <td><span class="tag tag-amber">${st.mistakeMasteryCount} / 2 correct</span></td>
                    <td>${st.repeatedMistakes}</td>
                  </tr>`;
                }).join("")}
              </tbody>
            </table>`}
      </div>
      <div id="mistakes-runner"></div>`;

    const btnAll = document.getElementById("btn-practice-mistakes");
    if (btnAll) btnAll.addEventListener("click", () => {
      G23Practice.start(document.getElementById("mistakes-runner"), G23Analytics.shuffleArray(active), state, {
        title: "Mistakes Only — Active Queue",
        mode: "mistakes"
      }, updateNavBadges);
    });
    const btnRep = document.getElementById("btn-practice-repeated");
    if (btnRep) btnRep.addEventListener("click", () => {
      G23Practice.start(document.getElementById("mistakes-runner"), G23Analytics.shuffleArray(repeated), state, {
        title: "Repeated Mistakes Focus",
        mode: "mistakes"
      }, updateNavBadges);
    });
  }

  function renderTopicsView(root) {
    const tStats = G23Analytics.getTopicStats(DATA.questions, state);
    root.innerHTML = `
      <div class="card">
        <h2>Mode 5: Topic-Based Practice (12 G-23 Topics)</h2>
        <div class="filter-bar">
          <label for="topic-filter-mode" style="font-weight:700;font-size:0.86rem;">Filter:</label>
          <select id="topic-filter-mode">
            <option value="all">All Questions</option>
            <option value="unanswered">Unanswered Questions</option>
            <option value="incorrect">Incorrect / Active Mistakes</option>
            <option value="difficult">Difficult (Hard) Questions</option>
            <option value="bookmarked">Bookmarked Questions</option>
          </select>
        </div>

        <div class="topic-row topic-header">
          <div>Topic</div><div>Questions</div><div>Completed</div><div>Accuracy</div><div>Mastery</div><div>Action</div>
        </div>
        ${tStats.map(t => {
          const mCls = t.mastery === "Mastered" ? "tag-green" : (t.mastery === "Proficient" ? "tag-amber" : (t.mastery === "Needs Review" ? "tag-red" : ""));
          return `
            <div class="topic-row">
              <div><strong>${escapeHtml(t.topic)}</strong></div>
              <div>${t.total} Qs</div>
              <div>${t.completionPct}%</div>
              <div>${t.completed > 0 ? t.accuracy + "%" : "—"}</div>
              <div><span class="tag ${mCls}">${t.mastery}</span></div>
              <div><button class="btn btn-sm btn-primary" data-start-topic="${escapeHtml(t.topic)}">Practice</button></div>
            </div>`;
        }).join("")}
      </div>
      <div id="topic-runner"></div>`;

    root.querySelectorAll("[data-start-topic]").forEach(btn => {
      btn.addEventListener("click", () => {
        const topic = btn.dataset.startTopic;
        const mode = document.getElementById("topic-filter-mode").value;
        let pool = DATA.questions.filter(q => q.topic === topic);
        if (mode === "unanswered") pool = pool.filter(q => !state.stats[q.id] || state.stats[q.id].attempts === 0);
        if (mode === "incorrect") pool = pool.filter(q => state.stats[q.id] && state.stats[q.id].mistakeActive);
        if (mode === "difficult") pool = pool.filter(q => q.difficulty === "Hard");
        if (mode === "bookmarked") pool = pool.filter(q => state.bookmarks.includes(q.id));

        G23Practice.start(document.getElementById("topic-runner"), G23Analytics.shuffleArray(pool), state, {
          title: `${topic} (${mode})`,
          emptyMessage: `No ${mode} questions found in "${topic}". Try switching the filter to All Questions.`
        }, updateNavBadges);
        document.getElementById("topic-runner").scrollIntoView({ behavior: "smooth" });
      });
    });
  }

  function startNumericalChallenge(root) {
    const nums = DATA.questions.filter(q => q.isNumerical);
    const ordered = G23Analytics.buildAdaptiveQueue(nums, state);
    root.innerHTML = `<div class="card" style="padding:12px 16px;border-left:4px solid var(--warning);">
      <strong>Mode 7: Numerical Requirements Challenge (${nums.length} Verified Questions)</strong>
      <div style="font-size:0.82rem;color:var(--text-muted);">Covers all verified G-23 distances, clearances, tank capacities, permit thresholds, hose limits, temperatures, fryer rules, and extinguisher ratings.</div>
    </div><div id="num-runner"></div>`;
    G23Practice.start(document.getElementById("num-runner"), ordered, state, {
      title: "Numerical Requirements Challenge",
      mode: "numerical"
    }, updateNavBadges);
  }

  /* Mode 6: Emergency One-Hour Preparation */
  function stopOneHourTimer() {
    if (oneHourTimer.id) clearInterval(oneHourTimer.id);
    oneHourTimer.id = null;
  }

  function renderOneHourPrep(root, stageIdx) {
    stopOneHourTimer();
    const stages = [
      { name: "Stage 1: Essential Rules & Numbers", mins: 10 },
      { name: "Stage 2: High-Priority Practice", mins: 20 },
      { name: "Stage 3: Timed Mini-Mock (15 Q)", mins: 20 },
      { name: "Stage 4: Mistake & Trap Review", mins: 10 }
    ];
    oneHourTimer.stage = stageIdx;
    oneHourTimer.remainingSec = stages[stageIdx].mins * 60;

    const overall = G23Analytics.getOverallStats(DATA.questions, state);
    const rec = overall.activeMistakes > 3
      ? `Recommended focus: Clear your ${overall.activeMistakes} active mistakes and review "${overall.weakestTopic}".`
      : `Recommended focus: Complete Stage ${stageIdx + 1} and aim for 85%+ on the timed mini-mock.`;

    root.innerHTML = `
      <div class="card">
        <div class="runner-header">
          <div>
            <h2 style="margin:0;">Mode 6: Emergency 1-Hour Preparation</h2>
            <div style="font-size:0.84rem;color:var(--text-muted);margin-top:4px;">${escapeHtml(rec)}</div>
          </div>
          <div id="onehour-timer" class="timer-box">${String(stages[stageIdx].mins).padStart(2,"0")}:00</div>
        </div>
        <div class="stage-tabs">
          ${stages.map((st, i) => `
            <button class="stage-tab ${i === stageIdx ? "active" : ""}" data-stage="${i}">
              <strong>${st.name}</strong>
              <small>${st.mins} Minutes</small>
            </button>`).join("")}
        </div>
      </div>
      <div id="onehour-body"></div>`;

    root.querySelectorAll("[data-stage]").forEach(btn => {
      btn.addEventListener("click", () => renderOneHourPrep(root, parseInt(btn.dataset.stage, 10)));
    });

    oneHourTimer.id = setInterval(() => {
      oneHourTimer.remainingSec -= 1;
      const el = document.getElementById("onehour-timer");
      if (el) {
        const s = Math.max(0, oneHourTimer.remainingSec);
        el.textContent = `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
        if (s <= 60) el.classList.add("urgent");
      }
      if (oneHourTimer.remainingSec <= 0) stopOneHourTimer();
    }, 1000);

    const body = document.getElementById("onehour-body");
    if (stageIdx === 0) {
      const nums = DATA.studyGuide.sections.find(s => s.id === "numbers");
      const traps = DATA.studyGuide.sections.find(s => s.id === "traps");
      body.innerHTML = `
        <div class="card">
          <h3>First 10 Minutes: Rapid Rules, Traps &amp; Numbers Scan</h3>
          <table class="data-table">
            <thead><tr><th>Number / Limit</th><th>Meaning</th><th>Page</th></tr></thead>
            <tbody>${nums.table.map(r => `<tr><td><strong>${escapeHtml(r[0])}</strong></td><td>${escapeHtml(r[1])}</td><td>${escapeHtml(r[2])}</td></tr>`).join("")}</tbody>
          </table>
          <h3 style="margin-top:16px;">Top Exam Traps to Watch</h3>
          <ul>${traps.items.map(it => `<li><strong>${escapeHtml(it.term)}:</strong> ${escapeHtml(it.detail)}</li>`).join("")}</ul>
          <button class="btn btn-primary" onclick="G23App.goOneHourStage(1)">Proceed to Stage 2 (20-Min Practice) →</button>
        </div>`;
    } else if (stageIdx === 1) {
      const hi = G23Analytics.buildAdaptiveQueue(DATA.questions.filter(q => q.isMustKnow), state, { limit: 20 });
      G23Practice.start(body, hi, state, {
        title: "Stage 2: High-Priority Instant Practice (20 Q)",
        mode: "onehour_s2",
        onComplete: (res) => {
          body.innerHTML = `<div class="card"><h3>Stage 2 Complete (${res.pct}%)</h3>
            <p>${res.pct < 75 ? "You scored under 75% — pay extra attention to missed questions during Stage 4." : "Strong high-priority score! Ready for your timed mini-mock."}</p>
            <button class="btn btn-primary" onclick="G23App.goOneHourStage(2)">Proceed to Stage 3 (20-Min Mini-Mock) →</button></div>`;
        }
      }, updateNavBadges);
    } else if (stageIdx === 2) {
      G23Exam.start(body, DATA.questions, state, {
        title: "Stage 3: 20-Minute Timed Mini-Mock (15 Questions)",
        count: 15,
        durationMin: 20,
        passingPct: 70,
        onComplete: () => renderOneHourPrep(root, 3)
      }, updateNavBadges);
    } else {
      const mistakes = DATA.questions.filter(q => state.stats[q.id] && state.stats[q.id].mistakeActive);
      const pool = mistakes.length > 0 ? mistakes : DATA.questions.filter(q => q.isMustKnow).slice(0, 10);
      G23Practice.start(body, pool, state, {
        title: mistakes.length > 0 ? `Stage 4: Clear Your ${mistakes.length} Mistakes` : "Stage 4: Final High-Yield Verification",
        mode: "onehour_s4",
        onComplete: () => {
          body.innerHTML = `<div class="card"><h3>1-Hour Emergency Prep Complete!</h3>
            <p>Review the Printable Cheat Sheet once more before heading to 9 MetroTech Center. Good luck tomorrow!</p>
            <button class="btn btn-primary" onclick="G23App.navigate('cheatsheet')">Open Final Cheat Sheet</button></div>`;
        }
      }, updateNavBadges);
    }
  }

  function goOneHourStage(idx) {
    renderOneHourPrep(document.getElementById("app-root"), idx);
  }

  /* Mode 8: Flashcards */
  function renderFlashcardsView(root, resetList = false) {
    if (resetList) {
      fcState.list = DATA.flashcards.slice();
      fcState.index = 0;
      fcState.flipped = false;
      fcState.difficultOnly = false;
    }
    const list = fcState.difficultOnly
      ? fcState.list.filter(c => state.flashcards[c.id] === "learning" || c.difficulty === "Hard" || c.difficulty === "High")
      : fcState.list;

    if (fcState.index >= list.length) fcState.index = 0;
    const card = list[fcState.index];
    const knownCount = DATA.flashcards.filter(c => state.flashcards[c.id] === "known").length;
    const learnCount = DATA.flashcards.filter(c => state.flashcards[c.id] === "learning").length;

    root.innerHTML = `
      <div class="card">
        <div class="runner-header">
          <div>
            <h2 style="margin:0;">Mode 8: Interactive G-23 Flashcards</h2>
            <div class="meta-tags" style="margin-top:6px;">
              <span class="tag tag-green">Know It: ${knownCount}</span>
              <span class="tag tag-amber">Still Learning: ${learnCount}</span>
              <span class="tag">Showing: ${list.length} cards</span>
            </div>
          </div>
          <div class="meta-tags">
            <button class="btn btn-sm" id="fc-shuffle">🔀 Shuffle</button>
            <button class="btn btn-sm ${fcState.difficultOnly ? "btn-primary" : ""}" id="fc-diff-toggle">${fcState.difficultOnly ? "✓ Difficult/Learning Only" : "Difficult Cards Only"}</button>
          </div>
        </div>

        ${!card ? `<p>No cards in this filter.</p>` : `
          <div class="meta-tags" style="margin:10px 0;">
            <span class="tag">${escapeHtml(card.id)}</span>
            <span class="tag">${escapeHtml(card.topic)}</span>
            <span class="tag">${fcState.index + 1} / ${list.length}</span>
            ${state.flashcards[card.id] ? `<span class="tag ${state.flashcards[card.id] === "known" ? "tag-green" : "tag-amber"}">${state.flashcards[card.id] === "known" ? "Known" : "Still Learning"}</span>` : ""}
          </div>

          <div class="flashcard-stage" id="fc-stage" tabindex="0">
            <div class="fc-side-label">${fcState.flipped ? "ANSWER & EXPLANATION (Click to flip back)" : "QUESTION / SCENARIO (Click or press Space to flip)"}</div>
            <div class="fc-content">${escapeHtml(fcState.flipped ? card.back : card.front)}</div>
            ${fcState.flipped ? `<div class="fc-source">Official Source: ${escapeHtml(card.source)}</div>` : ""}
          </div>

          <div class="runner-controls">
            <div class="meta-tags">
              <button class="btn" id="fc-prev">← Previous</button>
              <button class="btn" id="fc-flip">Flip Card</button>
              <button class="btn" id="fc-next">Next →</button>
            </div>
            <div class="meta-tags">
              <button class="btn btn-warning" id="fc-learning">Still Learning</button>
              <button class="btn btn-success" id="fc-know">Know It ✓</button>
            </div>
          </div>`}
      </div>`;

    document.getElementById("fc-shuffle").addEventListener("click", () => {
      fcState.list = G23Analytics.shuffleArray(fcState.list);
      fcState.index = 0; fcState.flipped = false;
      renderFlashcardsView(root, false);
    });
    document.getElementById("fc-diff-toggle").addEventListener("click", () => {
      fcState.difficultOnly = !fcState.difficultOnly;
      fcState.index = 0; fcState.flipped = false;
      renderFlashcardsView(root, false);
    });
    if (card) {
      document.getElementById("fc-stage").addEventListener("click", flipFlashcard);
      document.getElementById("fc-flip").addEventListener("click", flipFlashcard);
      document.getElementById("fc-prev").addEventListener("click", () => stepFlashcard(-1));
      document.getElementById("fc-next").addEventListener("click", () => stepFlashcard(1));
      document.getElementById("fc-know").addEventListener("click", () => {
        G23Storage.setFlashcardStatus(state, card.id, "known");
        stepFlashcard(1);
      });
      document.getElementById("fc-learning").addEventListener("click", () => {
        G23Storage.setFlashcardStatus(state, card.id, "learning");
        stepFlashcard(1);
      });
    }
  }

  function flipFlashcard() {
    fcState.flipped = !fcState.flipped;
    renderFlashcardsView(document.getElementById("app-root"), false);
  }

  function stepFlashcard(delta) {
    const list = fcState.difficultOnly
      ? fcState.list.filter(c => state.flashcards[c.id] === "learning" || c.difficulty === "Hard" || c.difficulty === "High")
      : fcState.list;
    if (list.length === 0) return;
    fcState.index = (fcState.index + delta + list.length) % list.length;
    fcState.flipped = false;
    renderFlashcardsView(document.getElementById("app-root"), false);
  }

  /* Final Exam Printable Cheat Sheet */
  function renderCheatSheet(root) {
    const sg = DATA.studyGuide;
    root.innerHTML = `
      <div class="card">
        <div class="runner-header">
          <div>
            <h2 style="margin:0;">${escapeHtml(sg.title)}</h2>
            <p style="margin:4px 0 0;color:var(--text-muted);font-size:0.86rem;">${escapeHtml(sg.subtitle)}</p>
          </div>
          <button class="btn btn-primary no-print" onclick="window.print()">🖨️ Print Cheat Sheet</button>
        </div>
        <div style="margin-top:10px;padding:10px 12px;background:var(--surface-2);border-radius:8px;font-size:0.86rem;">
          <strong>Exam At a Glance:</strong> ${sg.examFacts.questions} questions · ${sg.examFacts.durationMinutes} minutes · ${sg.examFacts.passingScorePercent}% to pass (${sg.examFacts.minimumCorrect}/25). ${escapeHtml(sg.examFacts.format)} Fees: ${escapeHtml(sg.examFacts.fees)}
        </div>
      </div>

      ${sg.sections.map(sec => `
        <div class="card">
          <h3 style="margin-top:0;">${escapeHtml(sec.title)}</h3>
          ${sec.items ? `<ul style="margin:0;padding-left:18px;font-size:0.9rem;">
            ${sec.items.map(it => `<li style="margin-bottom:6px;"><strong>${escapeHtml(it.term)}:</strong> ${escapeHtml(it.detail)}</li>`).join("")}
          </ul>` : ""}
          ${sec.table ? `<table class="data-table">
            <thead><tr><th>Verified Number / Limit</th><th>G-23 Rule / Application</th><th>FDNY Page</th></tr></thead>
            <tbody>${sec.table.map(r => `<tr><td><strong>${escapeHtml(r[0])}</strong></td><td>${escapeHtml(r[1])}</td><td>${escapeHtml(r[2])}</td></tr>`).join("")}</tbody>
          </table>` : ""}
        </div>`).join("")}`;
  }

  /* Modal Helpers */
  function openModal(title, bodyHtml, buttons) {
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-body").innerHTML = bodyHtml;
    const actions = document.getElementById("modal-actions");
    actions.innerHTML = "";
    buttons.forEach(b => {
      const btn = document.createElement("button");
      btn.className = b.cls;
      btn.textContent = b.label;
      btn.addEventListener("click", b.action);
      actions.appendChild(btn);
    });
    document.getElementById("modal-overlay").classList.remove("hidden");
  }

  function closeModal() {
    document.getElementById("modal-overlay").classList.add("hidden");
  }

  function openReportModal(qid) {
    openModal(
      `Report Question ${qid}`,
      `<p style="font-size:0.88rem;">Flag this question if you want to review its wording or verify it against the official FDNY PDF.</p>
       <textarea id="report-note" rows="3" style="width:100%;" placeholder="Optional note (e.g., check page reference)..."></textarea>`,
      [
        { label: "Cancel", cls: "btn", action: closeModal },
        { label: "Save Report Locally", cls: "btn btn-primary", action: () => {
            const note = document.getElementById("report-note").value.trim() || "Flagged for review";
            G23Storage.reportQuestion(state, qid, note);
            closeModal();
          }
        }
      ]
    );
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, m => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[m]));
  }

  document.addEventListener("DOMContentLoaded", init);

  return {
    navigate,
    startNewMock,
    goOneHourStage,
    openModal,
    closeModal,
    openReportModal
  };
})();
