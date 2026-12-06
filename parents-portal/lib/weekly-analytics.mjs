// parents-portal/lib/weekly-analytics.mjs
// Pure, zero-dependency weekly analytics & NOOP/RETRY remediation engine for Riccardo & Kate.

const ZURICH_TZ = 'Europe/Zurich';
const APP_BASE_URL = 'https://palladius.github.io/ale-french';

export const LANG_META = {
  fr: { code: 'fr', flag: '🇫🇷', name: 'Francese' },
  de: { code: 'de', flag: '🇩🇪', name: 'Tedesco' },
  it: { code: 'it', flag: '🇮🇹', name: 'Italiano' },
  unknown: { code: 'unknown', flag: '🌐', name: 'Altro' }
};

export const CHILD_META = {
  ale: { id: 'ale', name: 'Alessandro', short: 'Ale', grade: 'P3 • 8 anni', emoji: '🦁', ring: '#ef4444' },
  seby: { id: 'seby', name: 'Sebastian', short: 'Seby', grade: 'P1 • 6 anni', emoji: '🐻', ring: '#3b82f6' },
  riccardo: { id: 'riccardo', name: 'Papà Riccardo', short: 'Papà', grade: 'Genitori', emoji: '👑', ring: '#facc15' },
  kate: { id: 'kate', name: 'Mamma Kate', short: 'Mamma', grade: 'Genitori', emoji: '💜', ring: '#a855f7' },
  lucilla: { id: 'lucilla', name: 'Nonna Lucilla', short: 'Nonna', grade: 'Famiglia', emoji: '🌸', ring: '#ec4899' },
  guest: { id: 'guest', name: 'Guest / Test', short: 'Guest', grade: 'Ospiti & Test', emoji: '🐧', ring: '#94a3b8' }
};

export function normalizeChildId(scoreObj) {
  const raw = String(scoreObj?.player_id || scoreObj?.userId || scoreObj?.player_name || '').toLowerCase();
  if (raw.includes('ale') || raw.includes('alessandro')) return 'ale';
  if (raw.includes('seby') || raw.includes('sebastian')) return 'seby';
  if (raw.includes('riccardo') || raw.includes('pap')) return 'riccardo';
  if (raw.includes('kate')) return 'kate';
  if (raw.includes('guest')) return 'guest';
  return raw || 'other';
}

export function isKidProfile(childId) {
  return childId === 'ale' || childId === 'seby';
}

export function resolveScoreTimestamp(scoreObj) {
  if (!scoreObj || typeof scoreObj !== 'object') return null;
  return (
    scoreObj.ended_at ||
    scoreObj.endedAt ||
    scoreObj.playedAt ||
    scoreObj.started_at ||
    scoreObj.startedAt ||
    scoreObj.created_at ||
    scoreObj.createdAt ||
    scoreObj.timestamp ||
    null
  );
}

export function resolveModeKey(scoreObj) {
  const ex = scoreObj?.extra || scoreObj?.metadata || {};
  const raw = String(ex.mode || ex.difficulty || scoreObj?.level || '').trim();
  if (raw) return raw;
  // Legacy Italian exams logged before ad5bce7 had score=1000 & empty extra
  if (Number(scoreObj?.score) === 1000 && Number(scoreObj?.duration_sec) >= 150) {
    return 'it-articles-legacy';
  }
  return 'generale';
}

export function inferLanguage(scoreObj) {
  const ex = scoreObj?.extra || scoreObj?.metadata || {};
  const explicit = String(ex.language || ex.lang || '').toLowerCase().trim();
  if (explicit === 'fr' || explicit === 'french') return 'fr';
  if (explicit === 'de' || explicit === 'german' || explicit === 'deutsch') return 'de';
  if (explicit === 'it' || explicit === 'italian' || explicit === 'italiano') return 'it';

  const mode = resolveModeKey(scoreObj).toLowerCase();
  if (mode.startsWith('deutsch') || mode.startsWith('de-') || mode.includes('german')) return 'de';
  if (mode.startsWith('it-') || mode.startsWith('ital') || mode.includes('passato')) return 'it';
  if (
    mode.startsWith('fr-') ||
    mode.startsWith('verbs') ||
    mode.startsWith('cards') ||
    mode.includes('french') ||
    mode.includes('numeri') ||
    mode.includes('saluti') ||
    mode.includes('colori') ||
    mode.includes('oggetti') ||
    ['numbers', 'counting', 'spell', 'salutations', 'colors', 'objets', 'facile', 'moyen', 'difficile'].includes(mode)
  ) {
    return 'fr';
  }
  return 'unknown';
}

export function resolveAccuracy(scoreObj) {
  const ex = scoreObj?.extra || scoreObj?.metadata || {};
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

export function resolveDurationSec(scoreObj) {
  const d = Number(scoreObj?.duration_sec ?? scoreObj?.durationSec ?? scoreObj?.extra?.duration_sec);
  return Number.isFinite(d) && d > 0 ? d : 0;
}

export function getZurichDayKey(dateInput) {
  const dt = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(dt.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: ZURICH_TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(dt);
  } catch {
    return dt.toISOString().slice(0, 10);
  }
}

function addDaysToDayKey(dayKey, deltaDays) {
  const [y, m, d] = dayKey.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
  return utc.toISOString().slice(0, 10);
}

export function getWeekBounds(now = new Date(), weekOffset = 0) {
  const todayKey = getZurichDayKey(now);
  const [y, m, d] = todayKey.split('-').map(Number);
  const probe = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  // Monday = 0 ... Sunday = 6
  const dow = (probe.getUTCDay() + 6) % 7;
  const mondayKey = addDaysToDayKey(todayKey, -dow + weekOffset * 7);
  const sundayKey = addDaysToDayKey(mondayKey, 6);
  const days = Array.from({ length: 7 }, (_, i) => addDaysToDayKey(mondayKey, i));
  return { mondayKey, sundayKey, days, todayKey };
}

export function filterWeeklyScores(
  scores,
  { range = '7d', child = 'all', lang = 'all', includeNonKids = false, now = new Date() } = {}
) {
  const list = Array.isArray(scores) ? scores : [];
  const { mondayKey, sundayKey, todayKey } = getWeekBounds(now, 0);
  const lastWeek = getWeekBounds(now, -1);
  const yesterdayKey = addDaysToDayKey(todayKey, -1);
  const sevenDaysStartKey = addDaysToDayKey(todayKey, -6);
  const thirtyDaysStartKey = addDaysToDayKey(todayKey, -29);

  return list.filter((s) => {
    const cid = normalizeChildId(s);
    if (!includeNonKids && !isKidProfile(cid)) return false;
    if (child && child !== 'all' && cid !== child) return false;

    const l = inferLanguage(s);
    if (lang && lang !== 'all' && l !== lang) return false;

    if (range === 'all') return true;
    const ts = resolveScoreTimestamp(s);
    if (!ts) return false;
    const dayKey = getZurichDayKey(ts);
    if (!dayKey) return false;

    if (range === 'today') return dayKey === todayKey;
    if (range === 'yesterday') return dayKey === yesterdayKey;
    if (range === '7d') return dayKey >= sevenDaysStartKey && dayKey <= todayKey;
    if (range === '30d') return dayKey >= thirtyDaysStartKey && dayKey <= todayKey;
    if (range === 'this-week') return dayKey >= mondayKey && dayKey <= sundayKey;
    if (range === 'last-week') return dayKey >= lastWeek.mondayKey && dayKey <= lastWeek.sundayKey;
    return true;
  });
}

export function humanizeMode(modeKey) {
  const map = {
    'deutsch-l1': '🇩🇪 Articoli (der / die / das)',
    'deutsch-l2': '🇩🇪 Categorie Nomen',
    'deutsch-l3': '🇩🇪 Plurali (Einzahl & Mehrzahl)',
    'deutsch-l4': '🇩🇪 Suoni (Laute)',
    'deutsch-l5': '🇩🇪 Scrittura Tedesco',
    'it-articles': '🇮🇹 Articoli Italiano',
    'it-articles-def': '🇮🇹 Articoli Determinativi',
    'it-articles-indef': '🇮🇹 Articoli Indeterminativi',
    'it-articles-legacy': '🇮🇹 Italiano (Esame classico)',
    'it-verbs': '🇮🇹 Verbi Italiano',
    'it-verbs-presente': '🇮🇹 Verbi al Presente',
    'it-verbs-passato-remoto': '🇮🇹 Passato Remoto',
    'it-passato-remoto': '🇮🇹 Passato Remoto',
    'facile': '🇫🇷 Quiz Francese (Facile)',
    'moyen': '🇫🇷 Quiz Francese (Medio)',
    'difficile': '🇫🇷 Quiz Francese (Difficile)',
    'fr-quiz-facile': '🇫🇷 Quiz Francese (Facile)',
    'fr-quiz-moyen': '🇫🇷 Quiz Francese (Medio)',
    'fr-quiz-difficile': '🇫🇷 Quiz Francese (Difficile)',
    'i Numeri da 0 a 12': '🇫🇷 Numeri 0–12 (Seby)',
    'i Colori e le Forme': '🇫🇷 Colori & Forme (Seby)',
    'i Saluti': '🇫🇷 Saluti (Seby)',
    'gli Oggetti di Scuola': '🇫🇷 Oggetti Scuola (Seby)',
    'verbs_typing': '🇫🇷 Verbi (Scrittura)',
    'verbs_choice': '🇫🇷 Verbi (Scelta multipla)',
    'cards_facile': '🇫🇷 Flashcards (Facile)',
    'cards_moyen': '🇫🇷 Flashcards (Medio)',
    'cards_difficile': '🇫🇷 Flashcards (Difficile)',
    'numbers': '🇫🇷 Numeri 0–12 (Seby)',
    'colors': '🇫🇷 Colori & Forme (Seby)',
    'objets': '🇫🇷 Oggetti Scuola (Seby)',
    'salutations': '🇫🇷 Saluti (Seby)'
  };
  return map[modeKey] || modeKey;
}

export function buildDeepLink(modeKey, lang, childId, baseUrl = APP_BASE_URL) {
  const m = String(modeKey || '').toLowerCase();
  if (m.startsWith('deutsch-l')) {
    const lvl = m.replace('deutsch-l', '');
    return `${baseUrl}/german.html?level=${encodeURIComponent(lvl)}`;
  }
  if (lang === 'de') return `${baseUrl}/german.html`;
  if (m.includes('passato')) return `${baseUrl}/italian.html?mode=passato-remoto`;
  if (m.includes('verbs') && lang === 'it') return `${baseUrl}/italian.html?mode=verbs`;
  if (lang === 'it') return `${baseUrl}/italian.html`;
  if (childId === 'seby' && ['numbers', 'colors', 'objets', 'salutations'].includes(m)) {
    const catMap = { numbers: 'nombres', colors: 'couleurs', objets: 'objets', salutations: 'salutations' };
    return `${baseUrl}/seby.html?cat=${catMap[m] || 'objets'}`;
  }
  if (m.startsWith('cards_')) return `${baseUrl}/cards.html`;
  if (m.startsWith('verbs_')) return `${baseUrl}/verbes.html?mode=quiz`;
  return `${baseUrl}/index.html?lang=${encodeURIComponent(lang === 'unknown' ? 'fr' : lang)}`;
}

export function computeWeeklyReport(scores, { now = new Date() } = {}) {
  const list = Array.isArray(scores) ? scores : [];
  const weekBounds = getWeekBounds(now, 0);
  const dayLabels = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];

  const makeChildBucket = (id) => ({
    ...CHILD_META[id],
    exams: 0,
    totalDurationSec: 0,
    accSum: 0,
    accCount: 0,
    avgAccuracy: null,
    byLanguage: {
      fr: { ...LANG_META.fr, exams: 0, totalDurationSec: 0, accSum: 0, accCount: 0, avgAccuracy: null },
      de: { ...LANG_META.de, exams: 0, totalDurationSec: 0, accSum: 0, accCount: 0, avgAccuracy: null },
      it: { ...LANG_META.it, exams: 0, totalDurationSec: 0, accSum: 0, accCount: 0, avgAccuracy: null }
    },
    dailyStrip: weekBounds.days.map((dayKey, i) => ({ dayKey, label: dayLabels[i], exams: 0, langs: [] }))
  });

  const allMemberIds = ['ale', 'seby', 'riccardo', 'kate', 'lucilla', 'guest'];
  const byChild = Object.fromEntries(allMemberIds.map((id) => [id, makeChildBucket(id)]));
  const topicMap = new Map();
  const itemMap = new Map();

  for (const s of list) {
    const cid = normalizeChildId(s);
    const lang = inferLanguage(s);
    const mode = resolveModeKey(s);
    const acc = resolveAccuracy(s);
    const dur = resolveDurationSec(s);
    const ts = resolveScoreTimestamp(s);
    const dayKey = ts ? getZurichDayKey(ts) : '';

    if (byChild[cid]) {
      const c = byChild[cid];
      c.exams += 1;
      c.totalDurationSec += dur;
      if (acc !== null) { c.accSum += acc; c.accCount += 1; }
      if (c.byLanguage[lang]) {
        const lb = c.byLanguage[lang];
        lb.exams += 1;
        lb.totalDurationSec += dur;
        if (acc !== null) { lb.accSum += acc; lb.accCount += 1; }
      }
      const daySlot = c.dailyStrip.find((d) => d.dayKey === dayKey);
      if (daySlot) {
        daySlot.exams += 1;
        if (lang !== 'unknown' && !daySlot.langs.includes(lang)) daySlot.langs.push(lang);
      }
    }

    const topicKey = `${cid}::${lang}::${mode}`;
    if (!topicMap.has(topicKey)) {
      topicMap.set(topicKey, {
        childId: cid,
        lang,
        mode,
        label: humanizeMode(mode),
        attempts: 0,
        accSum: 0,
        accCount: 0,
        totalDurationSec: 0,
        wrongItems: new Map()
      });
    }
    const tb = topicMap.get(topicKey);
    tb.attempts += 1;
    tb.totalDurationSec += dur;
    if (acc !== null) { tb.accSum += acc; tb.accCount += 1; }

    const ex = s?.extra || s?.metadata || {};
    const rights = Array.isArray(ex.right_answers) ? ex.right_answers : [];
    const wrongs = Array.isArray(ex.wrong_answers) ? ex.wrong_answers : [];

    for (const r of rights) {
      const expected = typeof r === 'string' ? r.trim() : String(r?.expected || r?.word || r?.phrase || '').trim();
      if (!expected) continue;
      const ikey = `${cid}::${lang}::${expected}`;
      if (!itemMap.has(ikey)) {
        itemMap.set(ikey, { childId: cid, lang, mode, expected, rightCount: 0, wrongCount: 0, chosenMap: new Map() });
      }
      itemMap.get(ikey).rightCount += 1;
    }

    for (const w of wrongs) {
      const expected = typeof w === 'string' ? w.trim() : String(w?.expected || w?.word || w?.phrase || '').trim();
      const chosen = typeof w === 'object' && w ? String(w?.chosen || w?.answer || '').trim() : '';
      if (!expected) continue;
      tb.wrongItems.set(expected, (tb.wrongItems.get(expected) || 0) + 1);

      const ikey = `${cid}::${lang}::${expected}`;
      if (!itemMap.has(ikey)) {
        itemMap.set(ikey, { childId: cid, lang, mode, expected, rightCount: 0, wrongCount: 0, chosenMap: new Map() });
      }
      const entry = itemMap.get(ikey);
      entry.wrongCount += 1;
      if (chosen) entry.chosenMap.set(chosen, (entry.chosenMap.get(chosen) || 0) + 1);
    }
  }

  for (const cid of allMemberIds) {
    const c = byChild[cid];
    c.avgAccuracy = c.accCount ? c.accSum / c.accCount : null;
    for (const l of ['fr', 'de', 'it']) {
      const lb = c.byLanguage[l];
      lb.avgAccuracy = lb.accCount ? lb.accSum / lb.accCount : null;
    }
  }

  const topics = Array.from(topicMap.values())
    .map((t) => ({
      childId: t.childId,
      lang: t.lang,
      mode: t.mode,
      label: t.label,
      attempts: t.attempts,
      avgAccuracy: t.accCount ? t.accSum / t.accCount : null,
      avgDurationSec: t.attempts ? Math.round(t.totalDurationSec / t.attempts) : 0,
      topWrongs: Array.from(t.wrongItems.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([word, count]) => ({ word, count }))
    }))
    .sort((a, b) => (a.avgAccuracy ?? 1) - (b.avgAccuracy ?? 1));

  const allWords = Array.from(itemMap.values())
    .map((i) => {
      const total = i.rightCount + i.wrongCount;
      const status = i.wrongCount === 0 ? 'always-right' : (i.rightCount === 0 ? 'always-wrong' : 'mixed');
      return {
        childId: i.childId,
        lang: i.lang,
        mode: i.mode,
        expected: i.expected,
        wrongCount: i.wrongCount,
        rightCount: i.rightCount,
        total,
        status,
        masteryPct: total ? Math.round((i.rightCount / total) * 100) : 0,
        topChosen: Array.from(i.chosenMap.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([val, c]) => `${val} (${c}×)`)
      };
    });

  const mistakes = allWords
    .filter((i) => i.wrongCount > 0)
    .sort((a, b) => b.wrongCount - a.wrongCount || a.masteryPct - b.masteryPct);

  const wordMastery = {
    alwaysWrong: allWords.filter((w) => w.status === 'always-wrong').sort((a, b) => b.wrongCount - a.wrongCount || a.expected.localeCompare(b.expected)),
    mixed: allWords.filter((w) => w.status === 'mixed').sort((a, b) => a.masteryPct - b.masteryPct || a.expected.localeCompare(b.expected)),
    alwaysRight: allWords.filter((w) => w.status === 'always-right').sort((a, b) => b.rightCount - a.rightCount || a.expected.localeCompare(b.expected))
  };

  return {
    totalExams: list.length,
    weekBounds,
    byChild,
    topics,
    mistakes,
    wordMastery
  };
}

export function generateRemediationPlan(report, { baseUrl = APP_BASE_URL } = {}) {
  const retry = [];
  const watch = [];
  const noop = [];

  for (const t of report.topics || []) {
    const acc = t.avgAccuracy;
    const childName = CHILD_META[t.childId]?.name || t.childId;
    const langMeta = LANG_META[t.lang] || LANG_META.unknown;
    const deepLink = buildDeepLink(t.mode, t.lang, t.childId, baseUrl);
    const pct = acc === null ? null : Math.round(acc * 100);

    const item = {
      childId: t.childId,
      childName,
      lang: t.lang,
      langFlag: langMeta.flag,
      mode: t.mode,
      label: t.label,
      attempts: t.attempts,
      avgAccuracyPct: pct,
      topWrongs: t.topWrongs,
      deepLink
    };

    if (acc !== null && acc < 0.60) {
      retry.push({
        ...item,
        action: 'RETRY',
        verdict: '🎯 SFIDA PERFETTA — Da Richiedere',
        reason: `Precisione ${pct}% su ${t.attempts} tentativ${t.attempts === 1 ? 'o' : 'i'} — errori utili, ottimo da riproporre!`
      });
    } else if (acc !== null && acc >= 0.85) {
      noop.push({
        ...item,
        action: 'WEAK_TEST',
        weakTest: true,
        verdict: '⚠️ TEST DEBOLE — Troppo Banale',
        reason: acc >= 0.95
          ? `Sempre quasi perfetto (${pct}%) — esercizio troppo facile: aggiungi trappole, eccezioni o alza il livello!`
          : `Troppo facile (${pct}%) — test debole, conviene renderlo più sfidante.`
      });
    } else {
      watch.push({
        ...item,
        action: 'WATCH',
        verdict: '🟢 CALIBRAZIONE IDEALE (60–84%)',
        reason: pct !== null ? `Zona ideale (${pct}%) — ben tarato per l'apprendimento` : 'Dati parziali'
      });
    }
  }

  return { retry, watch, noop };
}

export function formatPlanMarkdown(report, plan, { periodLabel = 'Questa Settimana' } = {}) {
  const lines = [
    `# 👨‍👩‍👦 Piano Ripasso Slinguazzo — ${periodLabel}`,
    `Esami analizzati: **${report.totalExams}**`,
    ''
  ];

  for (const cid of ['ale', 'seby']) {
    const c = report.byChild[cid];
    if (!c) continue;
    const pct = c.avgAccuracy === null ? '—' : `${Math.round(c.avgAccuracy * 100)}%`;
    const mins = Math.max(0, Math.round(c.totalDurationSec / 60));
    const langs = ['fr', 'de', 'it']
      .map((l) => {
        const lb = c.byLanguage[l];
        return `${lb.flag} ${lb.exams} (${lb.avgAccuracy === null ? '—' : Math.round(lb.avgAccuracy * 100) + '%'})`;
      })
      .join(' · ');
    lines.push(`- ${c.emoji} **${c.name}**: ${c.exams} esami · precisione ${pct} · ${mins} min | ${langs}`);
  }

  lines.push('', '## 🔴 Sbagliatissimo → Rifacciamolo!');
  if (!plan.retry.length) {
    lines.push('- Nessuna criticità grave in questo periodo! 🎉');
  } else {
    for (const r of plan.retry) {
      const words = r.topWrongs.length ? ` — errori: ${r.topWrongs.map((w) => w.word).join(', ')}` : '';
      lines.push(`- **${r.childName}** · ${r.label} (**${r.avgAccuracyPct}%**)${words} → ${r.deepLink}`);
    }
  }

  lines.push('', '## 🟡 Tieni d\'occhio');
  if (!plan.watch.length) {
    lines.push('- Nessuno');
  } else {
    for (const w of plan.watch) {
      lines.push(`- **${w.childName}** · ${w.label} (${w.avgAccuracyPct ?? '—'}%)`);
    }
  }

  lines.push('', '## ✅ OK — NOOP (Già padroneggiato)');
  if (!plan.noop.length) {
    lines.push('- Nessuno ancora');
  } else {
    for (const n of plan.noop) {
      lines.push(`- **${n.childName}** · ${n.label} (${n.avgAccuracyPct}%) — ${n.reason}`);
    }
  }

  return lines.join('\n');
}
