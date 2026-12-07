/* Realistic Timed Mock Examination Engine (Mode 1 + 1-Hour Mini Mock) */
const G23Exam = (() => {
  let exam = null;

  function pickExamQuestions(allQuestions, state, count) {
    // Avoid repeating recent mock questions when possible
    const recent = new Set(state.recentMockQids || []);
    const fresh = allQuestions.filter(q => !recent.has(q.id));
    const pool = fresh.length >= count ? fresh : allQuestions;
    // Stratified-ish shuffle so topics are well distributed
    const shuffled = G23Analytics.shuffleArray(pool);
    return shuffled.slice(0, count).map(q => G23Analytics.prepareShuffledQuestion(q));
  }

  function start(container, allQuestions, state, opts = {}, onStateChange) {
    stop();
    const count = opts.count || 25;
    const durationSec = (opts.durationMin || 38) * 60;
    const passingPct = opts.passingPct || 70;
    const title = opts.title || "Official-Format G-23 Mock Examination";

    const selectedQuestions = pickExamQuestions(allQuestions, state, count);
    exam = {
      container,
      state,
      title,
      passingPct,
      questions: selectedQuestions,
      answers: new Array(selectedQuestions.length).fill(null),
      flagged: new Array(selectedQuestions.length).fill(false),
      index: 0,
      durationSec,
      remainingSec: durationSec,
      startedAt: Date.now(),
      timerId: null,
      submitted: false,
      onStateChange,
      onComplete: opts.onComplete || null
    };

    exam.timerId = setInterval(() => {
      if (!exam || exam.submitted) return;
      exam.remainingSec -= 1;
      updateTimerDisplay();
      if (exam.remainingSec <= 0) {
        submitExam(true);
      }
    }, 1000);

    render();
  }

  function stop() {
    if (exam && exam.timerId) clearInterval(exam.timerId);
    exam = null;
  }

  function isActive() { return exam !== null && !exam.submitted; }

  function formatTime(sec) {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function updateTimerDisplay() {
    if (!exam) return;
    const el = exam.container.querySelector("#exam-timer");
    if (!el) return;
    el.textContent = formatTime(exam.remainingSec);
    if (exam.remainingSec <= 300) el.classList.add("urgent");
  }

  function render() {
    if (!exam || exam.submitted) return;
    const { container, questions, answers, flagged, index } = exam;
    const q = questions[index];
    const answeredCount = answers.filter(a => a !== null).length;
    const unansweredCount = questions.length - answeredCount;
    const pct = Math.round((answeredCount / questions.length) * 100);

    const choicesHtml = q.shuffledChoices.map((text, i) => {
      const cls = answers[index] === i ? "choice-btn selected" : "choice-btn";
      const letter = ["A", "B", "C", "D"][i];
      return `
        <button class="${cls}" data-exam-choice="${i}">
          <span class="choice-key">${i + 1}</span>
          <span><strong>${letter}.</strong> ${escapeHtml(text)}</span>
        </button>`;
    }).join("");

    const navHtml = questions.map((_, i) => {
      let cls = "q-num-btn";
      if (i === index) cls += " current";
      if (answers[i] !== null) cls += " answered";
      if (flagged[i]) cls += " flagged";
      return `<button class="${cls}" data-jump="${i}" title="Question ${i + 1}">${i + 1}</button>`;
    }).join("");

    container.innerHTML = `
      <div class="exam-layout">
        <div class="card">
          <div class="runner-header">
            <div>
              <strong>${escapeHtml(exam.title)}</strong>
              <div class="meta-tags" style="margin-top:6px;">
                <span class="tag">Question ${index + 1} of ${questions.length}</span>
                <span class="tag">Answered: ${answeredCount}</span>
                <span class="tag ${unansweredCount > 0 ? "tag-amber" : "tag-green"}">Unanswered: ${unansweredCount}</span>
                ${flagged[index] ? `<span class="tag tag-amber">⚑ Flagged for Review</span>` : ""}
              </div>
            </div>
            <div id="exam-timer" class="timer-box ${exam.remainingSec <= 300 ? "urgent" : ""}">${formatTime(exam.remainingSec)}</div>
          </div>

          <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
          <div class="question-text">${escapeHtml(q.question)}</div>
          <div class="choices-list">${choicesHtml}</div>

          <div class="runner-controls">
            <div class="meta-tags">
              <button class="btn" id="ex-prev" ${index === 0 ? "disabled" : ""}>← Previous</button>
              <button class="btn" id="ex-flag">${flagged[index] ? "⚑ Unflag" : "⚑ Flag for Review"}</button>
            </div>
            <div class="meta-tags">
              ${index < questions.length - 1
                ? `<button class="btn btn-primary" id="ex-next">Next →</button>`
                : `<button class="btn btn-primary" id="ex-submit-inline">Submit Examination</button>`}
            </div>
          </div>
        </div>

        <aside class="card">
          <strong>Question Navigator</strong>
          <div class="nav-grid">${navHtml}</div>
          <div style="font-size:0.76rem;color:var(--text-muted);margin-bottom:12px;">
            Green = Answered · ⚑ = Flagged · Unshaded = Unanswered
          </div>
          <button class="btn btn-primary" style="width:100%;" id="ex-submit-btn">Submit Examination</button>
        </aside>
      </div>`;

    container.querySelectorAll("[data-exam-choice]").forEach(btn => {
      btn.addEventListener("click", () => {
        exam.answers[exam.index] = parseInt(btn.dataset.examChoice, 10);
        render();
      });
    });

    container.querySelectorAll("[data-jump]").forEach(btn => {
      btn.addEventListener("click", () => {
        exam.index = parseInt(btn.dataset.jump, 10);
        render();
      });
    });

    const prev = container.querySelector("#ex-prev");
    if (prev) prev.addEventListener("click", () => { exam.index -= 1; render(); });
    const next = container.querySelector("#ex-next");
    if (next) next.addEventListener("click", () => { exam.index += 1; render(); });
    container.querySelector("#ex-flag").addEventListener("click", () => {
      exam.flagged[exam.index] = !exam.flagged[exam.index];
      render();
    });
    container.querySelector("#ex-submit-btn").addEventListener("click", confirmSubmit);
    const inlineSub = container.querySelector("#ex-submit-inline");
    if (inlineSub) inlineSub.addEventListener("click", confirmSubmit);
  }

  function confirmSubmit() {
    if (!exam) return;
    const unanswered = exam.answers.filter(a => a === null).length;
    const flaggedCount = exam.flagged.filter(Boolean).length;
    G23App.openModal(
      "Submit Examination?",
      `<p>You have <strong>${unanswered}</strong> unanswered question(s) and <strong>${flaggedCount}</strong> flagged question(s). Unanswered questions are scored as incorrect (matching FDNY rules).</p>
       <p>Are you ready to submit and grade your examination?</p>`,
      [
        { label: "Continue Exam", cls: "btn", action: () => G23App.closeModal() },
        { label: "Submit & Grade", cls: "btn btn-primary", action: () => { G23App.closeModal(); submitExam(false); } }
      ]
    );
  }

  function submitExam(autoExpired = false) {
    if (!exam || exam.submitted) return;
    exam.submitted = true;
    clearInterval(exam.timerId);

    const timeTakenSec = Math.max(1, exam.durationSec - Math.max(0, exam.remainingSec));
    let correct = 0, incorrect = 0, unanswered = 0;
    const topicMap = {};

    exam.questions.forEach((q, i) => {
      const ans = exam.answers[i];
      if (!topicMap[q.topic]) topicMap[q.topic] = { total: 0, correct: 0 };
      topicMap[q.topic].total += 1;

      if (ans === null) {
        unanswered += 1;
        G23Storage.recordAnswer(exam.state, q.id, false, "mock");
      } else if (ans === q.shuffledCorrectIndex) {
        correct += 1;
        topicMap[q.topic].correct += 1;
        G23Storage.recordAnswer(exam.state, q.id, true, "mock");
      } else {
        incorrect += 1;
        G23Storage.recordAnswer(exam.state, q.id, false, "mock");
      }
    });

    const total = exam.questions.length;
    const scorePct = Math.round((correct / total) * 100);
    const passed = scorePct >= exam.passingPct;

    const resultRecord = {
      date: new Date().toISOString(),
      title: exam.title,
      scorePct,
      correct,
      incorrect,
      unanswered,
      total,
      passed,
      timeTakenSec,
      topicBreakdown: topicMap
    };
    G23Storage.saveMockResult(exam.state, resultRecord, exam.questions.map(q => q.id));
    if (exam.onStateChange) exam.onStateChange();

    renderResults(resultRecord, autoExpired);
  }

  function renderResults(res, autoExpired) {
    const { container, questions, answers, onComplete } = exam;
    const topicRows = Object.entries(res.topicBreakdown).map(([topic, d]) => {
      const pct = Math.round((d.correct / d.total) * 100);
      return `<tr><td>${escapeHtml(topic)}</td><td>${d.correct} / ${d.total}</td><td><strong>${pct}%</strong></td></tr>`;
    }).join("");

    const weakTopics = Object.entries(res.topicBreakdown)
      .filter(([, d]) => (d.correct / d.total) < 0.75)
      .map(([t]) => t);

    const reviewHtml = questions.map((q, i) => {
      const ans = answers[i];
      const isRight = ans === q.shuffledCorrectIndex;
      const letters = ["A", "B", "C", "D"];
      const userStr = ans === null ? "Unanswered" : `${letters[ans]}. ${q.shuffledChoices[ans]}`;
      const corrStr = `${letters[q.shuffledCorrectIndex]}. ${q.shuffledChoices[q.shuffledCorrectIndex]}`;
      return `
        <div class="feedback-panel ${isRight ? "is-correct" : "is-wrong"}" style="margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <strong>Q${i + 1} (${escapeHtml(q.id)} — ${escapeHtml(q.topic)})</strong>
            <span class="tag ${isRight ? "tag-green" : "tag-red"}">${isRight ? "Correct" : (ans === null ? "Unanswered" : "Incorrect")}</span>
          </div>
          <p style="margin:6px 0;"><strong>${escapeHtml(q.question)}</strong></p>
          <p style="margin:4px 0;font-size:0.88rem;">Your answer: <strong>${escapeHtml(userStr)}</strong></p>
          ${!isRight ? `<p style="margin:4px 0;font-size:0.88rem;color:var(--success);">Correct answer: <strong>${escapeHtml(corrStr)}</strong></p>` : ""}
          <p style="margin:6px 0;font-size:0.88rem;">${escapeHtml(q.explanation)}</p>
          <div class="source-ref">Source: ${escapeHtml(q.sourceDocument)} — ${escapeHtml(q.sourceRef)}</div>
        </div>`;
    }).join("");

    container.innerHTML = `
      <div class="card">
        ${autoExpired ? `<div class="tag tag-amber" style="margin-bottom:10px;">Time expired — examination was automatically submitted.</div>` : ""}
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
          <div>
            <h2 style="margin:0;">${escapeHtml(res.title)} — Results</h2>
            <p style="margin:4px 0 0;color:var(--text-muted);">Time taken: ${formatTime(res.timeTakenSec)} · Passing benchmark: ${exam.passingPct}%</p>
          </div>
          <div style="font-size:1.45rem;font-weight:900;padding:10px 18px;border-radius:10px;background:${res.passed ? "var(--success-soft)" : "var(--danger-soft)"};color:${res.passed ? "var(--success)" : "var(--danger)"};border:2px solid ${res.passed ? "var(--success)" : "var(--danger)"};">
            ${res.passed ? "PASS" : "FAIL"} (${res.scorePct}%)
          </div>
        </div>

        <div class="stats-grid" style="margin-top:14px;">
          <div class="stat-card"><div class="stat-label">Final Score</div><div class="stat-value">${res.scorePct}%</div></div>
          <div class="stat-card"><div class="stat-label">Correct</div><div class="stat-value" style="color:var(--success);">${res.correct}</div></div>
          <div class="stat-card"><div class="stat-label">Incorrect</div><div class="stat-value" style="color:var(--danger);">${res.incorrect}</div></div>
          <div class="stat-card"><div class="stat-label">Unanswered</div><div class="stat-value">${res.unanswered}</div></div>
        </div>

        <h3>Topic Performance</h3>
        <table class="data-table">
          <thead><tr><th>Topic</th><th>Score</th><th>Accuracy</th></tr></thead>
          <tbody>${topicRows}</tbody>
        </table>

        <div style="margin-top:14px;">
          <strong>Recommended Topics to Review:</strong>
          ${weakTopics.length > 0 ? weakTopics.map(t => `<span class="tag tag-red" style="margin:3px;">${escapeHtml(t)}</span>`).join("") : `<span class="tag tag-green">Strong performance across all tested topics!</span>`}
        </div>

        <div class="filter-bar" style="margin-top:16px;">
          <button class="btn btn-primary" id="ex-retake-btn">Start New Mock Exam</button>
          <button class="btn" onclick="G23App.navigate('mistakes')">Practice Missed Questions</button>
          ${onComplete ? `<button class="btn btn-success" id="ex-next-stage">Continue to Final 10-Min Stage →</button>` : `<button class="btn" onclick="G23App.navigate('dashboard')">Back to Dashboard</button>`}
        </div>
      </div>

      <div class="card">
        <h3>Detailed Answer Review & Official Sources</h3>
        ${reviewHtml}
      </div>`;

    container.querySelector("#ex-retake-btn").addEventListener("click", () => G23App.startNewMock());
    const nextStageBtn = container.querySelector("#ex-next-stage");
    if (nextStageBtn && onComplete) nextStageBtn.addEventListener("click", () => onComplete(res));
  }

  function handleKey(e) {
    if (!exam || exam.submitted) return false;
    if (["1", "2", "3", "4"].includes(e.key)) {
      exam.answers[exam.index] = parseInt(e.key, 10) - 1;
      render();
      return true;
    }
    if (e.key === "ArrowRight" || e.key === "Enter") {
      if (exam.index < exam.questions.length - 1) {
        exam.index += 1;
        render();
      }
      return true;
    }
    if (e.key === "ArrowLeft") {
      if (exam.index > 0) {
        exam.index -= 1;
        render();
      }
      return true;
    }
    if (e.key.toLowerCase() === "f") {
      exam.flagged[exam.index] = !exam.flagged[exam.index];
      render();
      return true;
    }
    return false;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, m => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[m]));
  }

  return { start, stop, isActive, handleKey };
})();
