/* Adaptive Learning & Performance Analytics (Zero External API) */
const G23Analytics = (() => {
  function getTopics(questions) {
    return [...new Set(questions.map(q => q.topic))];
  }

  function getOverallStats(questions, state) {
    const total = questions.length;
    let completed = 0;
    let totalAttempts = 0;
    let totalCorrect = 0;
    let totalWrong = 0;
    let activeMistakes = 0;

    questions.forEach(q => {
      const s = state.stats[q.id];
      if (s && s.attempts > 0) {
        completed += 1;
        totalAttempts += s.attempts;
        totalCorrect += s.correct;
        totalWrong += s.wrong;
        if (s.mistakeActive) activeMistakes += 1;
      }
    });

    const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
    const topicStats = getTopicStats(questions, state);
    const masteredTopics = topicStats.filter(t => t.mastery === "Mastered").length;
    const attemptedTopics = topicStats.filter(t => t.completed > 0);
    const weakestTopic = attemptedTopics.length > 0
      ? attemptedTopics.slice().sort((a, b) => a.accuracy - b.accuracy)[0].topic
      : "Not yet assessed";

    const bestMock = state.mockHistory.length > 0
      ? Math.max(...state.mockHistory.map(m => m.scorePct))
      : null;

    // Estimated preparation progress combines coverage (40%), accuracy (40%), and mock score (20%)
    const coveragePct = total > 0 ? (completed / total) * 100 : 0;
    const mockFactor = bestMock !== null ? bestMock : accuracy;
    const prepProgress = totalAttempts === 0
      ? 0
      : Math.round(coveragePct * 0.35 + accuracy * 0.45 + mockFactor * 0.20);

    const indicator = getPreparationIndicator(totalAttempts === 0 ? 0 : (bestMock !== null ? Math.round((accuracy + bestMock) / 2) : accuracy));

    return {
      total,
      completed,
      totalAttempts,
      totalCorrect,
      totalWrong,
      accuracy,
      activeMistakes,
      masteredTopics,
      totalTopics: topicStats.length,
      weakestTopic,
      bestMock,
      prepProgress,
      indicator,
      topicStats
    };
  }

  function getPreparationIndicator(score) {
    if (score >= 90) return { label: "Strong Practice Performance", cls: "tag-green", score };
    if (score >= 80) return { label: "Well Prepared", cls: "tag-green", score };
    if (score >= 70) return { label: "Improving", cls: "tag-amber", score };
    if (score >= 60) return { label: "Keep Practicing", cls: "tag-amber", score };
    return { label: "Needs Improvement", cls: "tag-red", score };
  }

  function getTopicStats(questions, state) {
    const topics = getTopics(questions);
    return topics.map(topic => {
      const qs = questions.filter(q => q.topic === topic);
      let completed = 0, attempts = 0, correct = 0, wrong = 0, activeMistakes = 0;
      qs.forEach(q => {
        const s = state.stats[q.id];
        if (s && s.attempts > 0) {
          completed += 1;
          attempts += s.attempts;
          correct += s.correct;
          wrong += s.wrong;
          if (s.mistakeActive) activeMistakes += 1;
        }
      });
      const completionPct = Math.round((completed / qs.length) * 100);
      const accuracy = attempts > 0 ? Math.round((correct / attempts) * 100) : 0;
      let mastery = "Not Started";
      if (completed > 0) {
        if (completionPct >= 75 && accuracy >= 85 && activeMistakes === 0) mastery = "Mastered";
        else if (accuracy >= 70) mastery = "Proficient";
        else mastery = "Needs Review";
      }
      return { topic, total: qs.length, completed, completionPct, accuracy, activeMistakes, mastery };
    });
  }

  // Adaptive Queue Builder: prioritizes active mistakes, weak topics, unanswered high-priority, and scales difficulty with accuracy
  function buildAdaptiveQueue(questions, state, options = {}) {
    const overall = getOverallStats(questions, state);
    const topicAccMap = {};
    overall.topicStats.forEach(t => { topicAccMap[t.topic] = t.completed > 0 ? t.accuracy : 65; });

    const now = Date.now();
    const scored = questions.map(q => {
      const s = state.stats[q.id];
      let weight = 0;

      // 1. Prioritize previously missed questions
      if (s && s.mistakeActive) {
        weight += 65 + (s.repeatedMistakes * 12);
        // Spaced interval bonus: slightly prefer mistakes not seen in last 2 mins
        const minsAgo = (now - (s.lastSeen || 0)) / 60000;
        if (minsAgo > 2) weight += 10;
      }

      // 2. Unanswered questions get high priority
      if (!s || s.attempts === 0) {
        weight += 45;
        if (q.priority === "High") weight += 15;
        if (q.isMustKnow) weight += 10;
      } else if (!s.mistakeActive && s.streakCorrect >= 2) {
        // Avoid excessive repetition of mastered questions
        weight -= 35;
      }

      // 3. Weak topic boost
      const tAcc = topicAccMap[q.topic] ?? 65;
      if (tAcc < 70) weight += 22;
      else if (tAcc < 80) weight += 10;

      // 4. Difficulty scaling as accuracy improves
      if (overall.accuracy >= 80 && q.difficulty === "Hard") weight += 16;
      else if (overall.accuracy >= 70 && q.difficulty === "Medium") weight += 10;
      else if (overall.accuracy < 65 && q.difficulty === "Easy") weight += 12;

      // Small deterministic jitter for variety
      weight += Math.random() * 8;
      return { q, weight };
    });

    scored.sort((a, b) => b.weight - a.weight);
    const limit = options.limit || scored.length;
    return scored.slice(0, limit).map(item => item.q);
  }

  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Randomize choices safely without breaking grading
  function prepareShuffledQuestion(q) {
    const indexed = q.choices.map((text, idx) => ({
      text,
      origIdx: idx,
      explanation: q.choiceExplanations[idx]
    }));
    const shuffled = shuffleArray(indexed);
    const newCorrectIndex = shuffled.findIndex(item => item.origIdx === q.correctIndex);
    return {
      ...q,
      shuffledChoices: shuffled.map(i => i.text),
      shuffledExplanations: shuffled.map(i => i.explanation),
      shuffledCorrectIndex: newCorrectIndex
    };
  }

  return {
    getTopics,
    getOverallStats,
    getPreparationIndicator,
    getTopicStats,
    buildAdaptiveQueue,
    shuffleArray,
    prepareShuffledQuestion
  };
})();
