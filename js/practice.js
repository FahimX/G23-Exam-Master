/* Instant Feedback Practice Engine (Modes 2, 3, 4, 5, 7 + 1-Hour Stage 2) */
const G23Practice = (() => {
  let session = null;

  function start(container, questions, state, config, onStateChange) {
    const prepared = questions.map(q => G23Analytics.prepareShuffledQuestion(q));
    session = {
      container,
      questions: prepared,
      state,
      config, // { title, subtitle, mode, onComplete }
      index: 0,
      answeredCurrent: false,
      selectedIdx: null,
      sessionCorrect: 0,
      sessionAnswered: 0,
      streak: 0,
      onStateChange
    };
    render();
  }

  function isActive() { return session !== null; }
  function stop() { session = null; }

  function render() {
    if (!session) return;
    const { container, questions, state, config, index, answeredCurrent, selectedIdx } = session;

    if (questions.length === 0) {
      container.innerHTML = `
        <div class="card">
          <h2>${config.title}</h2>
          <p>${config.emptyMessage || "No questions match this filter right now."}</p>
          <button class="btn btn-primary" onclick="G23App.navigate('dashboard')">Return to Dashboard</button>
        </div>`;
      return;
    }

    const q = questions[index];
    const qStat = state.stats[q.id];
    const isBookmarked = state.bookmarks.includes(q.id);
    const acc = session.sessionAnswered > 0 ? Math.round((session.sessionCorrect / session.sessionAnswered) * 100) : 0;
    const pct = Math.round(((index + 1) / questions.length) * 100);

    let masteryBadge = "";
    if (qStat && qStat.mistakeActive) {
      masteryBadge = `<span class="tag tag-amber">Mistake Review: ${qStat.mistakeMasteryCount}/2 correct to master</span>`;
    }

    const choicesHtml = q.shuffledChoices.map((text, i) => {
      let cls = "choice-btn";
      if (answeredCurrent) {
        if (i === q.shuffledCorrectIndex) cls += " correct";
        else if (i === selectedIdx) cls += " incorrect";
      } else if (i === selectedIdx) {
        cls += " selected";
      }
      const letter = ["A", "B", "C", "D"][i];
      return `
        <button class="${cls}" data-choice="${i}" ${answeredCurrent ? "disabled" : ""}>
          <span class="choice-key">${i + 1}</span>
          <span><strong>${letter}.</strong> ${escapeHtml(text)}</span>
        </button>`;
    }).join("");

    let feedbackHtml = "";
    if (answeredCurrent) {
      const isRight = selectedIdx === q.shuffledCorrectIndex;
      const wrongList = q.shuffledChoices.map((txt, i) => {
        const letter = ["A", "B", "C", "D"][i];
        const marker = i === q.shuffledCorrectIndex ? "✓" : "✗";
        return `<li><strong>${marker} ${letter}:</strong> ${escapeHtml(q.shuffledExplanations[i])}</li>`;
      }).join("");

      feedbackHtml = `
        <div class="feedback-panel ${isRight ? "is-correct" : "is-wrong"}">
          <div class="feedback-status ${isRight ? "ok" : "bad"}">
            ${isRight ? "Correct!" : "Incorrect."}
          </div>
          <p><strong>Key Regulation / Explanation:</strong> ${escapeHtml(q.explanation)}</p>
          ${!isRight ? `<p><strong>Why your choice was wrong:</strong> ${escapeHtml(q.shuffledExplanations[selectedIdx])}</p>` : ""}
          <details ${!isRight ? "open" : ""}>
            <summary style="cursor:pointer;font-weight:700;font-size:0.86rem;margin-top:6px;">All Answer Choice Explanations</summary>
            <ul class="wrong-reasons">${wrongList}</ul>
          </details>
          <div class="source-ref">Official Source: ${escapeHtml(q.sourceDocument)} — ${escapeHtml(q.sourceRef)}</div>
        </div>`;
    }

    container.innerHTML = `
      <div class="card">
        <div class="runner-header">
          <div>
            <strong>${escapeHtml(config.title)}</strong>
            <div class="meta-tags" style="margin-top:6px;">
              <span class="tag">${escapeHtml(q.id)}</span>
              <span class="tag">${escapeHtml(q.topic)}</span>
              <span class="tag">${escapeHtml(q.difficulty)}</span>
              <span class="tag">${escapeHtml(q.style)}</span>
              ${q.isMustKnow ? `<span class="tag tag-red">Must Know</span>` : ""}
              ${masteryBadge}
            </div>
          </div>
          <div class="meta-tags">
            <span class="tag">Q ${index + 1} / ${questions.length}</span>
            <span class="tag tag-green">Accuracy: ${acc}%</span>
            <span class="tag tag-amber">Streak: ${session.streak} 🔥</span>
          </div>
        </div>

        <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:${pct}%"></div></div>

        <div class="question-text">${escapeHtml(q.question)}</div>
        <div class="choices-list">${choicesHtml}</div>
        ${feedbackHtml}

        <div class="runner-controls">
          <div class="meta-tags">
            <button class="btn btn-sm" id="pr-prev" ${index === 0 ? "disabled" : ""}>← Previous</button>
            <button class="btn btn-sm" id="pr-bookmark">${isBookmarked ? "★ Bookmarked" : "☆ Bookmark"}</button>
            <button class="btn btn-sm" id="pr-report">⚑ Report Question</button>
          </div>
          <div>
            ${answeredCurrent
              ? (index < questions.length - 1
                  ? `<button class="btn btn-primary" id="pr-next">Next Question →</button>`
                  : `<button class="btn btn-success" id="pr-finish">Finish Session ✓</button>`)
              : `<span style="font-size:0.82rem;color:var(--text-muted);">Select an answer (keys 1–4)</span>`}
          </div>
        </div>
      </div>`;

    container.querySelectorAll("[data-choice]").forEach(btn => {
      btn.addEventListener("click", () => selectChoice(parseInt(btn.dataset.choice, 10)));
    });
    const prevBtn = container.querySelector("#pr-prev");
    if (prevBtn) prevBtn.addEventListener("click", prevQuestion);
    const nextBtn = container.querySelector("#pr-next");
    if (nextBtn) nextBtn.addEventListener("click", nextQuestion);
    const finBtn = container.querySelector("#pr-finish");
    if (finBtn) finBtn.addEventListener("click", finishSession);

    container.querySelector("#pr-bookmark").addEventListener("click", () => {
      G23Storage.toggleBookmark(session.state, q.id);
      if (session.onStateChange) session.onStateChange();
      render();
    });

    container.querySelector("#pr-report").addEventListener("click", () => {
      G23App.openReportModal(q.id);
    });
  }

  function selectChoice(idx) {
    if (!session || session.answeredCurrent) return; // Prevent accidental changes after confirmation
    const q = session.questions[session.index];
    session.selectedIdx = idx;
    session.answeredCurrent = true;
    const isCorrect = idx === q.shuffledCorrectIndex;
    session.sessionAnswered += 1;
    if (isCorrect) {
      session.sessionCorrect += 1;
      session.streak += 1;
    } else {
      session.streak = 0;
    }
    G23Storage.recordAnswer(session.state, q.id, isCorrect, session.config.mode || "practice");
    if (session.onStateChange) session.onStateChange();
    render();
  }

  function nextQuestion() {
    if (!session) return;
    if (session.index < session.questions.length - 1) {
      session.index += 1;
      session.answeredCurrent = false;
      session.selectedIdx = null;
      render();
    } else {
      finishSession();
    }
  }

  function prevQuestion() {
    if (!session || session.index === 0) return;
    session.index -= 1;
    session.answeredCurrent = false;
    session.selectedIdx = null;
    render();
  }

  function finishSession() {
    if (!session) return;
    const { container, sessionCorrect, sessionAnswered, config } = session;
    const pct = sessionAnswered > 0 ? Math.round((sessionCorrect / sessionAnswered) * 100) : 0;
    const onDone = config.onComplete;
    session = null;
    if (onDone) {
      onDone({ pct, correct: sessionCorrect, answered: sessionAnswered });
      return;
    }
    container.innerHTML = `
      <div class="card">
        <h2>Session Complete: ${escapeHtml(config.title)}</h2>
        <p style="font-size:1.1rem;">Score: <strong>${sessionCorrect} / ${sessionAnswered} (${pct}%)</strong></p>
        <div class="filter-bar">
          <button class="btn btn-primary" onclick="G23App.navigate('dashboard')">Back to Dashboard</button>
          <button class="btn" onclick="G23App.navigate('mistakes')">Review Mistakes</button>
        </div>
      </div>`;
  }

  function handleKey(e) {
    if (!session) return false;
    if (["1", "2", "3", "4"].includes(e.key) && !session.answeredCurrent) {
      selectChoice(parseInt(e.key, 10) - 1);
      return true;
    }
    if (e.key === "Enter" && session.answeredCurrent) {
      nextQuestion();
      return true;
    }
    if (e.key === "ArrowRight" && session.answeredCurrent) {
      nextQuestion();
      return true;
    }
    if (e.key === "ArrowLeft") {
      prevQuestion();
      return true;
    }
    return false;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, m => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[m]));
  }

  return { start, stop, isActive, handleKey };
})();
