// parents-dashboard.js — Pure testable calibration, lock gate, achievements & aggregation module for Slinguazzo Parents Dashboard
(function () {
  const AUTHORIZED_PARENTS = new Set(['riccardo', 'kate']);
  const VALID_PASSPHRASES = new Set(['papino', 'kate', 't27', 'slinguazzo']);

  function isAuthorizedParentUser(userId) {
    const clean = String(userId || '').trim().toLowerCase();
    return AUTHORIZED_PARENTS.has(clean);
  }

  function validateParentPassphrase(input) {
    const clean = String(input || '').trim().toLowerCase();
    return VALID_PASSPHRASES.has(clean);
  }

  function isParentDashboardUnlocked({ activeUser = null, sessionUnlocked = null, search = '' } = {}) {
    if (isAuthorizedParentUser(activeUser)) return true;
    if (sessionUnlocked === '1' || sessionUnlocked === true) return true;
    try {
      const qs = new URLSearchParams(String(search || ''));
      if (qs.get('unlock') === '1') return true;
    } catch {}
    return false;
  }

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
    const raw = String(scoreObj?.player_id || scoreObj?.user_id || scoreObj?.userId || scoreObj?.player_name || '').toLowerCase();
    // T3: whole-word match only, so guests like "Valentina" or "Talbot" are not filed under Alessandro/Sebastian
    if (/(^|[^a-z])(ale|alessandro)([^a-z]|$)/.test(raw)) return 'ale';
    if (/(^|[^a-z])(seby|sebastian)([^a-z]|$)/.test(raw)) return 'seby';
    return raw || 'other';
  }

  // T3: integration-bot runs and guest sessions are hidden from the parents view unless explicitly requested.
  function isTestOrGuestScore(scoreObj) {
    const ex = scoreObj?.extra || {};
    if (ex.is_bot === true || scoreObj?.is_bot === true) return true;
    const pid = String(scoreObj?.player_id || '').toLowerCase();
    if (pid === 'guest' || pid === 'bot') return true;
    return false;
  }

  function avatarForChild(childId) {
    if (childId === 'ale') return 'images/avatar-ale.png';
    if (childId === 'seby') return 'images/avatar-seby.png';
    return 'assets/avatars/guest.png';
  }

  function resolveModeKey(scoreObj) {
    const ex = scoreObj?.extra || {};
    return String(ex.mode || scoreObj?.level || ex.difficulty || 'generale').trim();
  }

  function resolveLanguageKey(scoreObj) {
    const ex = scoreObj?.extra || {};
    const explicit = String(ex.language || scoreObj?.language || '').trim().toLowerCase();
    if (explicit) return explicit;
    const mode = resolveModeKey(scoreObj).toLowerCase();
    if (mode.includes('deutsch') || mode.startsWith('de-') || mode === 'de') return 'de';
    if (mode.includes('ital') || mode.startsWith('it-') || mode === 'it') return 'it';
    return 'fr';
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

  function getZurichYesterdayKey(now = new Date()) {
    const todayKey = getZurichDayKey(now);
    if (!todayKey || !/^\d{4}-\d{2}-\d{2}$/.test(todayKey)) return '';
    const [y, m, d] = todayKey.split('-').map(Number);
    const prevUtc = new Date(Date.UTC(y, m - 1, d - 1));
    return prevUtc.toISOString().slice(0, 10);
  }

  function filterScoresByDateAndChild(scores, { dateRange = 'today', child = 'all', now = new Date(), includeTest = false } = {}) {
    const list = (Array.isArray(scores) ? scores : []).filter((s) => includeTest || !isTestOrGuestScore(s));
    const todayKey = getZurichDayKey(now);
    const yesterdayKey = getZurichYesterdayKey(now);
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
      if (dateRange === 'yesterday') {
        return getZurichDayKey(dt) === yesterdayKey;
      }
      if (dateRange === '7d') {
        return dt.getTime() >= sevenDaysAgoMs;
      }
      return true;
    });
  }

  function resolveInitialDateRange(scores, { child = 'all', now = new Date(), includeTest = false } = {}) {
    const list = Array.isArray(scores) ? scores : [];
    const todayItems = filterScoresByDateAndChild(list, { dateRange: 'today', child, now, includeTest });
    if (todayItems.length > 0) {
      return { dateRange: 'today', autoFallback: false, reason: null, count: todayItems.length };
    }

    const yesterdayItems = filterScoresByDateAndChild(list, { dateRange: 'yesterday', child, now, includeTest });
    if (yesterdayItems.length > 0) {
      return {
        dateRange: 'yesterday',
        autoFallback: true,
        reason: 'Nessun esame oggi — mostrati automaticamente gli esami di Ieri!',
        count: yesterdayItems.length
      };
    }

    const weekItems = filterScoresByDateAndChild(list, { dateRange: '7d', child, now, includeTest });
    if (weekItems.length > 0) {
      return {
        dateRange: '7d',
        autoFallback: true,
        reason: 'Nessun esame oggi o ieri — mostrati automaticamente gli ultimi 7 giorni!',
        count: weekItems.length
      };
    }

    const allItems = filterScoresByDateAndChild(list, { dateRange: 'all', child, now });
    if (allItems.length > 0) {
      return {
        dateRange: 'all',
        autoFallback: true,
        reason: 'Nessun esame recente — mostrati automaticamente tutti gli esami!',
        count: allItems.length
      };
    }

    return { dateRange: '7d', autoFallback: false, reason: null, count: 0 };
  }

  function computeChildAchievements(scores, childId, cards = null) {
    const list = Array.isArray(scores) ? scores : [];
    const targetId = String(childId || '').toLowerCase();
    const childScores = list.filter((s) => !isTestOrGuestScore(s) && normalizeChildId(s) === targetId);

    const medals = { gold: 0, silver: 0, bronze: 0 };
    let bestScore = 0;
    let totalXP = 0;

    let fastestPerfectSec = null;
    let perfectCount = 0;
    let hasDePlurals = false;
    let hasArticlesMaster = false;
    const distinctModes = new Set();
    const distinctLanguages = new Set();

    for (const s of childScores) {
      const acc = resolveAccuracy(s);
      const dur = resolveDurationSec(s);
      const pts = Number(s?.score) || 0;
      const ex = s?.extra || {};
      const mode = resolveModeKey(s).toLowerCase();
      const lang = resolveLanguageKey(s);

      totalXP += pts;
      if (pts > bestScore) bestScore = pts;

      // Medal breakdown: Gold (>=90% or >=900pt), Silver (>=70%), Bronze (<70%)
      if ((acc !== null && acc >= 0.90) || pts >= 900) {
        medals.gold += 1;
      } else if ((acc !== null && acc >= 0.70) || (acc === null && pts >= 700)) {
        medals.silver += 1;
      } else {
        medals.bronze += 1;
      }

      // Perfect 10/10 or 100% / 1000-pt exam
      const isPerfect = (acc !== null ? acc >= 1 : pts >= 1000) || (Number(ex.total) > 0 && Number(ex.correct) === Number(ex.total));
      if (isPerfect) {
        perfectCount += 1;
        if (dur !== null && dur < 45) {
          if (fastestPerfectSec === null || dur < fastestPerfectSec) {
            fastestPerfectSec = dur;
          }
        }
      }

      if (mode.includes('deutsch-l3') || mode.includes('plural') || (lang === 'de' && Number(ex.level) === 3)) {
        hasDePlurals = true;
      }
      if (
        mode.includes('deutsch-l1') ||
        mode.includes('it-articles') ||
        mode.includes('articles') ||
        mode.includes('articoli') ||
        (lang === 'de' && Number(ex.level) === 1)
      ) {
        hasArticlesMaster = true;
      }

      if (mode) distinctModes.add(mode);
      if (lang) distinctLanguages.add(lang);
    }

    const totalExams = childScores.length;
    const badges = [
      {
        id: 'speed-lightning',
        icon: '⚡',
        title: 'Fulmine dei Suoni',
        description: '10/10 in meno di 45 secondi',
        earned: fastestPerfectSec !== null,
        detail: fastestPerfectSec !== null ? `Record: 10/10 in ${fastestPerfectSec}s!` : 'Fai 10/10 sotto i 45s'
      },
      {
        id: 'perfect-10',
        icon: '👑',
        title: 'Perfetto 10/10',
        description: 'Esame perfetto (100% / 1000 pt)',
        earned: perfectCount > 0,
        detail: perfectCount > 0 ? `${perfectCount}× esame perfetto!` : 'Raggiungi 10/10'
      },
      {
        id: 'de-plurals',
        icon: '🦁',
        title: 'Sfida Plurali DE',
        description: 'Esame Tedesco L3 Plurali completato',
        earned: hasDePlurals,
        detail: hasDePlurals ? 'Completato Deutsch L3!' : 'Completa Deutsch L3'
      },
      {
        id: 'articles-master',
        icon: '🎯',
        title: 'Maestro Articoli',
        description: 'Articoli DE (der/die/das) o IT',
        earned: hasArticlesMaster,
        detail: hasArticlesMaster ? 'Sfida articoli superata!' : 'Completa L1 o Articoli IT'
      },
      {
        id: 'marathon-3',
        icon: '🔥',
        title: 'Maratoneta (3+ Esami)',
        description: 'Almeno 3 esami completati',
        earned: totalExams >= 3,
        detail: `${totalExams}/3 esami completati`
      },
      {
        id: 'polyglot',
        icon: '🌍',
        title: 'Poliglotta',
        description: 'Esami in 2+ lingue o modalità',
        earned: distinctLanguages.size >= 2 || distinctModes.size >= 2,
        detail: `${distinctModes.size} modalità · ${distinctLanguages.size} lingue`
      }
    ];

    let cardUnique = 0;
    let cardTotal = 0;
    const cardsLoaded = Array.isArray(cards) && cards.length > 0;
    if (Array.isArray(cards)) {
      for (const c of cards) {
        if (normalizeChildId(c) === targetId) {
          cardUnique += 1;
          cardTotal += Number(c?.count) || 1;
        }
      }
    }

    return {
      childId: targetId,
      name: targetId === 'ale' ? 'Alessandro' : (targetId === 'seby' ? 'Sebastian' : targetId),
      totalExams,
      bestScore,
      totalXP,
      medals,
      magicCards: { unique: cardUnique, total: cardTotal, loaded: cardsLoaded },
      badges,
      earnedCount: badges.filter((b) => b.earned).length,
      totalBadges: badges.length
    };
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
    isAuthorizedParentUser,
    validateParentPassphrase,
    isParentDashboardUnlocked,
    classifyExamDifficulty,
    aggregateParentStats,
    extractTopMistakes,
    filterScoresByDateAndChild,
    resolveInitialDateRange,
    computeChildAchievements,
    normalizeChildId,
    isTestOrGuestScore,
    avatarForChild,
    resolveModeKey,
    resolveLanguageKey,
    resolveAccuracy,
    resolveDurationSec,
    resolveScoreTimestamp,
    getZurichDayKey,
    getZurichYesterdayKey
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof window !== 'undefined') {
    window.PARENTS_DASHBOARD = exported;
  }
})();
