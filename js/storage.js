/* LocalStorage Persistence for FDNY G-23 Exam Master */
const G23Storage = (() => {
  const KEY = "g23_exam_master_v1";

  const defaultState = () => ({
    theme: "dark",
    stats: {}, // qid -> { attempts, correct, wrong, lastResult, lastSeen, streakCorrect, mistakeActive, mistakeMasteryCount, repeatedMistakes }
    bookmarks: [],
    reported: [], // [{ qid, note, date }]
    mockHistory: [], // [{ date, scorePct, correct, incorrect, unanswered, passed, timeTakenSec, topicBreakdown }]
    recentMockQids: [], // anti-repeat buffer
    flashcards: {}, // fcId -> "known" | "learning"
    oneHour: { stage: 0, completedStages: [] }
  });

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed);
    } catch (e) {
      return defaultState();
    }
  }

  function save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("LocalStorage save failed:", e);
    }
  }

  function recordAnswer(state, qid, isCorrect, sourceMode = "practice") {
    if (!state.stats[qid]) {
      state.stats[qid] = {
        attempts: 0,
        correct: 0,
        wrong: 0,
        lastResult: null,
        lastSeen: 0,
        streakCorrect: 0,
        mistakeActive: false,
        mistakeMasteryCount: 0,
        repeatedMistakes: 0
      };
    }
    const s = state.stats[qid];
    s.attempts += 1;
    s.lastSeen = Date.now();
    s.lastResult = isCorrect ? "correct" : "wrong";

    if (isCorrect) {
      s.correct += 1;
      s.streakCorrect += 1;
      if (s.mistakeActive) {
        // Requires 2 correct answers on separate attempts before marking mastered
        s.mistakeMasteryCount += 1;
        if (s.mistakeMasteryCount >= 2) {
          s.mistakeActive = false;
        }
      }
    } else {
      s.wrong += 1;
      s.streakCorrect = 0;
      if (s.mistakeActive) {
        s.repeatedMistakes += 1;
      }
      s.mistakeActive = true;
      s.mistakeMasteryCount = 0;
    }
    save(state);
    return s;
  }

  function toggleBookmark(state, qid) {
    const idx = state.bookmarks.indexOf(qid);
    if (idx === -1) state.bookmarks.push(qid);
    else state.bookmarks.splice(idx, 1);
    save(state);
    return idx === -1;
  }

  function reportQuestion(state, qid, note) {
    state.reported.push({ qid, note, date: new Date().toISOString() });
    save(state);
  }

  function removeMasteredMistake(state, qid) {
    if (state.stats[qid]) {
      state.stats[qid].mistakeActive = false;
      save(state);
    }
  }

  function saveMockResult(state, result, qidsUsed) {
    state.mockHistory.unshift(result);
    if (state.mockHistory.length > 30) state.mockHistory.pop();
    state.recentMockQids = [...new Set([...qidsUsed, ...state.recentMockQids])].slice(0, 100);
    save(state);
  }

  function setFlashcardStatus(state, fcId, status) {
    state.flashcards[fcId] = status;
    save(state);
  }

  function resetAll() {
    const fresh = defaultState();
    save(fresh);
    return fresh;
  }

  return {
    load,
    save,
    recordAnswer,
    toggleBookmark,
    reportQuestion,
    removeMasteredMistake,
    saveMockResult,
    setFlashcardStatus,
    resetAll
  };
})();
