// parents-dashboard.js — Pure testable calibration & aggregation module for PuffinLingua Parents Dashboard
(function () {
  function classifyExamDifficulty(accuracyRatio) {
    const acc = Number(accuracyRatio);
    if (!Number.isFinite(acc)) {
      return { status: 'unknown', badge: '⚪ N/D', label: 'Dati insufficienti' };
    }
    if (acc > 0.85) {
      return { status: 'too-easy', badge: '🟡 Troppo facile', label: 'Troppo facile (>85% — sempre 10/10!)' };
    }
    if (acc >= 0.50) {
      return { status: 'calibrated', badge: '🟢 Ben calibrato', label: 'Ben calibrato (50–85% — zona ideale!)' };
    }
    return { status: 'hard', badge: '🔴 Da ripassare', label: 'Da ripassare (<50% — difficile)' };
  }

  function normalizeChildId(scoreObj) {
    const raw = String(scoreObj?.player_id || scoreObj?.user_id || scoreObj?.player_name || '').toLowerCase();
    if (raw.includes('ale') || raw.includes('alessandro')) return 'ale';
    if (raw.includes('seby') || raw.includes('sebastian')) return 'seby';
    return raw || 'other';
  }

  function resolveModeKey(scoreObj) {
    const ex = scoreObj?.extra || {};
    return String(ex.mode || scoreObj?.level || ex.difficulty || 'generale').trim();
  }

  function resolveAccuracy(scoreObj) {
    const ex = scoreObj?.extra || {};
    const correct = Number(ex.correct);
    const total = Number(ex.total || ex.moves);
    if (Number.isFinite(correct) && Number.isFinite(total) && total > 0) {
      return Math.max(0, Math.min(1, correct / total));
    }
    const rightLen = Array.isArray(ex.right_answers) ? ex.right_answers.length : 0;
    const wrongLen = Array.isArray(ex.wrong_answers) ? ex.wrong_answers.length : 0;
    if (rightLen + wrongLen > 0) {
      return rightLen / (rightLen + wrongLen);
    }
    const pts = Number(scoreObj?.score);
    if (Number.isFinite(pts) && pts >= 0 && pts <= 1000) {
      return pts / 1000;
    }
    return null;
  }

  function resolveDurationSec(scoreObj) {
    const d = Number(scoreObj?.duration_sec ?? scoreObj?.durationSec ?? scoreObj?.extra?.duration_sec);
    return Number.isFinite(d) && d > 0 ? d : null;
  }

  function resolveScoreTimestamp(scoreObj) {
    if (!scoreObj || typeof scoreObj !== 'object') return null;
    return (
      scoreObj.ended_at ||
      scoreObj.endedAt ||
      scoreObj.started_at ||
      scoreObj.startedAt ||
      scoreObj.created_at ||
      scoreObj.createdAt ||
      scoreObj.timestamp ||
      null
    );
  }

  function getZurichDayKey(dateInput) {
    const dt = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (Number.isNaN(dt.getTime())) return '';
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/Zurich',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(dt);
    } catch {
      return dt.toISOString().slice(0, 10);
    }
  }

  function filterScoresByDateAndChild(scores, { dateRange = 'today', child = 'all', now = new Date() } = {}) {
    const list = Array.isArray(scores) ? scores : [];
    const todayKey = getZurichDayKey(now);
    const sevenDaysAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;

    return list.filter((s) => {
      if (child && child !== 'all') {
        if (normalizeChildId(s) !== child) return false;
      }
      if (dateRange === 'all') return true;
      const ts = resolveScoreTimestamp(s);
      if (!ts) return false;
      const dt = new Date(ts);
      if (Number.isNaN(dt.getTime())) return false;
      if (dateRange === 'today') {
        return getZurichDayKey(dt) === todayKey;
      }
      if (dateRange === '7d') {
        return dt.getTime() >= sevenDaysAgoMs;
      }
      return true;
    });
  }

  function aggregateParentStats(scores) {
    const list = Array.isArray(scores) ? scores : [];
    const byChild = {
      ale: { id: 'ale', name: 'Alessandro', exams: 0, totalScore: 0, accSum: 0, accCount: 0, durSum: 0, durCount: 0 },
      seby: { id: 'seby', name: 'Sebastian', exams: 0, totalScore: 0, accSum: 0, accCount: 0, durSum: 0, durCount: 0 }
    };
    const modeMap = new Map();

    for (const s of list) {
      const cid = normalizeChildId(s);
      const acc = resolveAccuracy(s);
      const dur = resolveDurationSec(s);
      const pts = Number(s?.score) || 0;

      if (byChild[cid]) {
        byChild[cid].exams += 1;
        byChild[cid].totalScore += pts;
        if (acc !== null) { byChild[cid].accSum += acc; byChild[cid].accCount += 1; }
        if (dur !== null) { byChild[cid].durSum += dur; byChild[cid].durCount += 1; }
      }

      const mode = resolveModeKey(s);
      if (!modeMap.has(mode)) {
        modeMap.set(mode, { mode, attempts: 0, accSum: 0, accCount: 0, durSum: 0, durCount: 0 });
      }
      const m = modeMap.get(mode);
      m.attempts += 1;
      if (acc !== null) { m.accSum += acc; m.accCount += 1; }
      if (dur !== null) { m.durSum += dur; m.durCount += 1; }
    }

    for (const k of ['ale', 'seby']) {
      const c = byChild[k];
      c.avgAccuracy = c.accCount ? c.accSum / c.accCount : null;
      c.avgDurationSec = c.durCount ? Math.round(c.durSum / c.durCount) : null;
    }

    const byMode = Array.from(modeMap.values())
      .map((m) => {
        const avgAccuracy = m.accCount ? m.accSum / m.accCount : null;
        const avgDurationSec = m.durCount ? Math.round(m.durSum / m.durCount) : null;
        return {
          mode: m.mode,
          attempts: m.attempts,
          avgAccuracy,
          avgDurationSec,
          calibration: classifyExamDifficulty(avgAccuracy)
        };
      })
      .sort((a, b) => b.attempts - a.attempts);

    return { totalExams: list.length, byChild, byMode };
  }

  function extractTopMistakes(scores, limit = 15) {
    const list = Array.isArray(scores) ? scores : [];
    const map = new Map();

    for (const s of list) {
      const wrongs = s?.extra?.wrong_answers;
      if (!Array.isArray(wrongs)) continue;
      for (const w of wrongs) {
        const expected = typeof w === 'string' ? w : String(w?.expected || w?.word || w?.phrase || '').trim();
        const chosen = typeof w === 'object' && w ? String(w?.chosen || w?.answer || '').trim() : '';
        if (!expected) continue;
        if (!map.has(expected)) {
          map.set(expected, { expected, count: 0, chosenMap: new Map() });
        }
        const entry = map.get(expected);
        entry.count += 1;
        if (chosen) {
          entry.chosenMap.set(chosen, (entry.chosenMap.get(chosen) || 0) + 1);
        }
      }
    }

    return Array.from(map.values())
      .map((e) => ({
        expected: e.expected,
        count: e.count,
        topChosen: Array.from(e.chosenMap.entries())
          .sort((a, b) => b[1] - a[1])
          .map(([val, c]) => `${val} (${c}×)`)
          .slice(0, 3)
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }

  const exported = {
    classifyExamDifficulty,
    aggregateParentStats,
    extractTopMistakes,
    filterScoresByDateAndChild,
    normalizeChildId,
    resolveModeKey,
    resolveAccuracy,
    resolveDurationSec,
    resolveScoreTimestamp,
    getZurichDayKey
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof window !== 'undefined') {
    window.PARENTS_DASHBOARD = exported;
  }
})();
