// parents-portal/public/app.js
// Permalink-first Carlessian state (URL Query > localStorage > Defaults), F5 reload-safe.

const STORAGE_KEY = 'slinguazzo_parents_state_v3';
const DEFAULTS = {
  range: '7d',
  child: 'all',
  lang: 'all',
  nonkids: '0',
  q: '',
  theme: 'light',
  ui: 'it'
};

const I18N = {
  it: {
    copyPlan: 'Copia',
    refresh: 'Aggiorna',
    today: 'Oggi',
    last7: 'Ultimi 7gg',
    last30: 'Ultimi 30gg',
    all: 'Tutto',
    both: 'Ale & Seby',
    allLangs: 'Tutte',
    includeGuests: 'Includi adulti/guest',
    diagnosisTitle: 'Diagnosi Esercizi',
    mistakesTitle: 'Errori Ricorrenti',
    historyTitle: 'Sinottica Esami',
    tableFootnote: 'Clicca una riga per aprire i tag delle parole (verde = giusto, rosso = sbagliato, hover = risposta giusta, click = filtra parola). Fuso Europe/Zurich.',
    searchPlaceholder: 'Cerca esame o parola… (/)'
  },
  en: {
    copyPlan: 'Copy Plan',
    refresh: 'Refresh',
    today: 'Today',
    last7: 'Last 7d',
    last30: 'Last 30d',
    all: 'All',
    both: 'Ale & Seby',
    allLangs: 'All',
    includeGuests: 'Include adults/guest',
    diagnosisTitle: 'Exercise Diagnosis',
    mistakesTitle: 'Recurring Mistakes',
    historyTitle: 'Exam Synoptic',
    tableFootnote: 'Click a row for compact alphabetical word tags (green = right, red = wrong, hover = expected answer, click = filter word). Europe/Zurich.',
    searchPlaceholder: 'Search exam or word… (/)'
  }
};

const EXAM_TITLES = {
  'deutsch-l1': { lang: 'de', title: 'Articoli (der / die / das)' },
  'deutsch-l2': { lang: 'de', title: 'Categorie Nomen' },
  'deutsch-l3': { lang: 'de', title: 'Plurali (Einzahl & Mehrzahl)' },
  'deutsch-l4': { lang: 'de', title: 'Suoni (Laute)' },
  'deutsch-l5': { lang: 'de', title: 'Scrittura Tedesco' },
  'it-articles': { lang: 'it', title: 'Articoli Italiano' },
  'it-articles-def': { lang: 'it', title: 'Articoli Determinativi' },
  'it-articles-indef': { lang: 'it', title: 'Articoli Indeterminativi' },
  'it-articles-legacy': { lang: 'it', title: 'Italiano (Esame classico)' },
  'it-verbs': { lang: 'it', title: 'Verbi Italiano' },
  'it-verbs-presente': { lang: 'it', title: 'Verbi al Presente' },
  'it-verbs-passato-remoto': { lang: 'it', title: 'Passato Remoto' },
  'it-passato-remoto': { lang: 'it', title: 'Passato Remoto' },
  'facile': { lang: 'fr', title: 'Quiz Francese (Facile)' },
  'moyen': { lang: 'fr', title: 'Quiz Francese (Medio)' },
  'difficile': { lang: 'fr', title: 'Quiz Francese (Difficile)' },
  'fr-quiz-facile': { lang: 'fr', title: 'Quiz Francese (Facile)' },
  'fr-quiz-moyen': { lang: 'fr', title: 'Quiz Francese (Medio)' },
  'fr-quiz-difficile': { lang: 'fr', title: 'Quiz Francese (Difficile)' },
  'i Numeri da 0 a 12': { lang: 'fr', title: 'Numeri 0–12 (Seby)' },
  'i Colori e le Forme': { lang: 'fr', title: 'Colori & Forme (Seby)' },
  'i Saluti': { lang: 'fr', title: 'Saluti (Seby)' },
  'gli Oggetti di Scuola': { lang: 'fr', title: 'Oggetti Scuola (Seby)' },
  'verbs_typing': { lang: 'fr', title: 'Verbi (Scrittura)' },
  'verbs_choice': { lang: 'fr', title: 'Verbi (Scelta multipla)' },
  'cards_facile': { lang: 'fr', title: 'Flashcards (Facile)' },
  'cards_moyen': { lang: 'fr', title: 'Flashcards (Medio)' },
  'cards_difficile': { lang: 'fr', title: 'Flashcards (Difficile)' },
  'numbers': { lang: 'fr', title: 'Numeri 0–12 (Seby)' },
  'colors': { lang: 'fr', title: 'Colori & Forme (Seby)' },
  'objets': { lang: 'fr', title: 'Oggetti Scuola (Seby)' },
  'salutations': { lang: 'fr', title: 'Saluti (Seby)' }
};

function resolveRowExamMeta(modeSlug, ex) {
  const exact = EXAM_TITLES[modeSlug];
  if (exact) {
    // Enrich legacy Quiz Francese with word_set when available (e.g. "Quiz Francese (Medio · Verbi)")
    const ws = ex?.word_set;
    if (['facile', 'moyen', 'difficile', 'fr-quiz-facile', 'fr-quiz-moyen', 'fr-quiz-difficile'].includes(modeSlug) && ws && ws !== 'all') {
      const wsLabel = ws === 'verbs' ? 'Verbi' : (ws === 'objects' ? 'Oggetti' : ws);
      return { lang: 'fr', title: `${exact.title} · ${wsLabel}` };
    }
    return exact;
  }
  const low = String(modeSlug || '').toLowerCase();
  let lang = String(ex?.language || '').toLowerCase();
  if (!lang) {
    if (low.startsWith('deutsch') || low.startsWith('de-')) lang = 'de';
    else if (low.startsWith('it-') || low.includes('ital')) lang = 'it';
    else lang = 'fr';
  }
  return { lang, title: modeSlug };
}

function flagSvg(code, cls = 'flag-sq') {
  if (code === 'fr') {
    return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="5" fill="#fff"/><rect width="8" height="24" rx="2" fill="#0055A4"/><rect x="16" width="8" height="24" rx="2" fill="#EF4135"/></svg>`;
  }
  if (code === 'de') {
    return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="8" fill="#111827"/><rect y="8" width="24" height="8" fill="#DD0000"/><rect y="16" width="24" height="8" fill="#FFCE00"/></svg>`;
  }
  if (code === 'it') {
    return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="5" fill="#fff"/><rect width="8" height="24" rx="2" fill="#009246"/><rect x="16" width="8" height="24" rx="2" fill="#CE2B37"/></svg>`;
  }
  return '';
}

function createPageState(storageKey, defaults) {
  function read() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(storageKey) || '{}'); } catch {}
    const params = Object.fromEntries(new URLSearchParams(window.location.search));
    return { ...defaults, ...saved, ...params };
  }

  function write(patch, { push = false } = {}) {
    const next = { ...read(), ...patch };
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch {}
    const url = new URL(window.location.href);
    for (const [k, v] of Object.entries(next)) {
      if (v === undefined || v === null || v === '' || String(v) === String(defaults[k])) {
        url.searchParams.delete(k);
      } else {
        url.searchParams.set(k, String(v));
      }
    }
    window.history[push ? 'pushState' : 'replaceState'](next, '', url);
    return next;
  }

  return { read, write };
}

const pageState = createPageState(STORAGE_KEY, DEFAULTS);
let state = pageState.read();
let lastPayload = null;
const expandedExamIds = new Set();

function fmtPct(ratio) {
  return ratio === null || ratio === undefined ? '—' : `${Math.round(ratio * 100)}%`;
}

function fmtMinutes(sec) {
  if (!sec) return '0m';
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s ? `${m}m ${s}s` : `${m}m`;
}

function formatZurichParts(iso) {
  if (!iso) return { dow: '—', isoDate: '—', time: '', isWeekend: false };
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return { dow: '—', isoDate: String(iso), time: '', isWeekend: false };
  const isoDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(dt);
  const time = new Intl.DateTimeFormat('it-CH', {
    timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit', hour12: false
  }).format(dt);
  const dowRaw = new Intl.DateTimeFormat(state.ui === 'en' ? 'en-GB' : 'it-IT', {
    timeZone: 'Europe/Zurich', weekday: 'short'
  }).format(dt);
  const dow = dowRaw.charAt(0).toUpperCase() + dowRaw.slice(1, 3);
  const enDow = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Zurich', weekday: 'short' }).format(dt);
  return { dow, isoDate, time, isWeekend: enDow === 'Sat' || enDow === 'Sun' };
}

function getAvatarUrl(playerId) {
  const id = String(playerId || '').toLowerCase();
  if (['ale', 'seby', 'riccardo', 'kate', 'lucilla', 'guest'].includes(id)) {
    return `/avatars/${id}.png`;
  }
  return '';
}

function deviceSvg(deviceStr) {
  const d = String(deviceStr || '').toLowerCase();
  const isMobile = d.includes('ipad') || d.includes('android') || d.includes('ios');
  if (isMobile) {
    return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" title="${deviceStr}"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/></svg>`;
  }
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" title="${deviceStr || 'Desktop'}"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/></svg>`;
}

function escapeAttr(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function showToast(msg) {
  const el = document.getElementById('toastEl');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2200);
}

function applyThemeAndLang() {
  document.documentElement.setAttribute('data-theme', 'light');
  document.documentElement.setAttribute('lang', state.ui === 'en' ? 'en' : 'it');
  const dict = I18N[state.ui === 'en' ? 'en' : 'it'];
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });
  const searchEl = document.getElementById('searchInput');
  if (searchEl) {
    searchEl.placeholder = dict.searchPlaceholder;
    if (searchEl.value !== state.q) searchEl.value = state.q;
  }
  syncControls();
}

function syncControls() {
  document.querySelectorAll('#rangeGroup .seg-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.range === state.range)));
  document.querySelectorAll('#childGroup .seg-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.child === state.child)));
  document.querySelectorAll('#langGroup .seg-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === state.lang)));
  document.querySelectorAll('#uiLangGroup .seg-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ui === state.ui)));
  const chk = document.getElementById('chkIncludeNonKids');
  if (chk) chk.checked = state.nonkids === '1';
}

function updateFooterBugLink(version, env) {
  const bugLink = document.getElementById('addBugLink');
  if (!bugLink) return;
  const body = encodeURIComponent(`URL: ${window.location.href}\nVersion: v${version}\nENV: ${env}\n\nDescribe the issue:`);
  bugLink.href = `https://github.com/palladius/ale-french/issues/new?title=${encodeURIComponent('[Parents Portal] ')}&body=${body}`;
}

function renderChildren(report, kidsByChild) {
  const grid = document.getElementById('childrenGrid');
  const members = state.child === 'all' ? ['ale', 'seby'] : [state.child];
  const sourceByChild = state.child === 'all' ? (kidsByChild || report.byChild) : report.byChild;

  grid.innerHTML = members.map((cid) => {
    const c = sourceByChild[cid];
    if (!c) return '';
    const avatarUrl = getAvatarUrl(cid);
    const ringColor = c.ring || (cid === 'seby' ? '#3b82f6' : '#ef4444');
    const langCells = ['fr', 'de', 'it'].map((l) => {
      const lb = c.byLanguage[l];
      const pctColor = lb.avgAccuracy === null ? 'var(--muted)' : (lb.avgAccuracy >= 0.85 ? '#b45309' : (lb.avgAccuracy >= 0.60 ? '#15803d' : '#dc2626'));
      const isSelected = state.child === cid && state.lang === l;
      return `
        <button type="button" class="lang-cell ${lb.exams === 0 ? 'empty' : ''} ${isSelected ? 'selected' : ''}" data-drill-child="${cid}" data-drill-lang="${l}" title="${c.name} · ${lb.name}">
          <div class="lang-cell-head" style="display:inline-flex;align-items:center;gap:6px;justify-content:center;">${flagSvg(l)} <span>${lb.name}</span></div>
          <div class="lang-cell-pct tabular" style="color:${pctColor}">${fmtPct(lb.avgAccuracy)}</div>
          <div class="lang-cell-meta tabular">${lb.exams} · ${fmtMinutes(lb.totalDurationSec)}</div>
        </button>
      `;
    }).join('');

    const weekStrip = c.dailyStrip.map((d, idx) => `
      <div class="day-box ${d.exams > 0 ? 'active' : ''} ${idx >= 5 ? 'weekend' : ''}" title="${d.dayKey}">
        <div>${d.label}</div>
        <div class="day-box-count tabular">${d.exams || '·'}</div>
      </div>
    `).join('');

    return `
      <article class="child-card ${cid}">
        <div class="child-head">
          <div class="child-id-wrap">
            ${avatarUrl ? `<img class="child-avatar" src="${avatarUrl}" alt="${c.name}" style="border-color:${ringColor};">` : ''}
            <div>
              <div class="child-title">${c.name}</div>
              <div class="child-grade">${c.grade}</div>
            </div>
          </div>
          <div class="child-kpis tabular">
            <span class="kpi-badge">Esami <b>${c.exams}</b></span>
            <span class="kpi-badge">Media <b>${fmtPct(c.avgAccuracy)}</b></span>
            <span class="kpi-badge">Tempo <b>${fmtMinutes(c.totalDurationSec)}</b></span>
          </div>
        </div>
        <div class="lang-matrix">${langCells}</div>
        <div class="week-strip">${weekStrip}</div>
      </article>
    `;
  }).join('');

  grid.querySelectorAll('[data-drill-child]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state = pageState.write({ child: btn.dataset.drillChild, lang: btn.dataset.drillLang }, { push: true });
      syncControls();
      loadReport(false, { scrollToHistory: true });
    });
  });
}

function renderOthers(otherPlayers) {
  const strip = document.getElementById('othersStrip');
  if (!strip || !Array.isArray(otherPlayers)) return;
  strip.innerHTML = otherPlayers.map((o) => `
    <button type="button" class="other-chip ${state.child === o.id ? 'selected' : ''}" data-other-id="${o.id}" title="Filtra esami di ${o.name}">
      <img src="${o.avatar}" alt="${o.name}" style="border: 2px solid ${o.ring};">
      <span>${o.name}</span>
      <b class="tabular">${o.exams}</b>
    </button>
  `).join('');

  strip.querySelectorAll('[data-other-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.otherId;
      const nextChild = state.child === target ? 'all' : target;
      state = pageState.write({ child: nextChild, nonkids: nextChild === 'all' ? '0' : '1' }, { push: true });
      syncControls();
      loadReport(false, { scrollToHistory: nextChild !== 'all' });
    });
  });
}

function renderPlan(plan) {
  document.getElementById('planSummaryHint').textContent =
    `${plan.retry.length} da richiedere · ${plan.watch.length} calibrati · ${plan.noop.length} test deboli`;

  const renderBucket = (items, emptyText, chipClass) => {
    if (!items.length) return `<div class="empty-msg">${emptyText}</div>`;
    return items.map((it) => {
      const av = getAvatarUrl(it.childId);
      const cleanLabel = String(it.label || '').replace(/^[\u{1F1E6}-\u{1F1FF}]{2}\s*/u, '');
      return `
        <div class="plan-card">
          <div class="plan-card-top">
            <span style="display:inline-flex;align-items:center;gap:6px;">
              ${av ? `<img class="mini-avatar ${it.childId}" src="${av}" alt="${it.childName}">` : ''}
              ${flagSvg(it.lang)}
              <span>${cleanLabel}</span>
            </span>
            <span class="num-chip ${chipClass}">${it.avgAccuracyPct ?? '—'}%</span>
          </div>
          <div class="plan-card-reason">${it.reason}</div>
          ${it.topWrongs?.length ? `<div class="plan-card-words">${it.topWrongs.map((w) => `${w.word} (${w.count}×)`).join(', ')}</div>` : ''}
        </div>
      `;
    }).join('');
  };

  document.getElementById('planGrid').innerHTML = `
    <div class="plan-col retry">
      <h3>Sfida Perfetta — Da Richiedere (&lt;60%)</h3>
      ${renderBucket(plan.retry, 'Nessuna criticità nel periodo.', 'num-chip--bad')}
    </div>
    <div class="plan-col watch">
      <h3>Calibrazione Ideale (60–84%)</h3>
      ${renderBucket(plan.watch, 'Nessun esercizio in fascia ideale.', 'num-chip--ok')}
    </div>
    <div class="plan-col noop">
      <h3>Test Debole / Troppo Banale (&ge;85%)</h3>
      ${renderBucket(plan.noop, 'Nessun test troppo banale rilevato.', 'num-chip--warn')}
    </div>
  `;
}

function renderMistakes(mistakes, wordMastery) {
  const q = (state.q || '').trim().toLowerCase();
  const matchQ = (m) => !q || m.expected.toLowerCase().includes(q) || (m.topChosen || []).join(' ').toLowerCase().includes(q);
  const alwaysWrong = (wordMastery?.alwaysWrong || []).filter(matchQ);
  const mixed = (wordMastery?.mixed || []).filter(matchQ);
  const alwaysRight = (wordMastery?.alwaysRight || []).filter(matchQ);

  document.getElementById('mistakesCountHint').textContent =
    `${alwaysWrong.length} sempre sbagliate · ${mixed.length} miste · ${alwaysRight.length} sempre giuste`;

  const el = document.getElementById('mistakesGrid');
  if (!alwaysWrong.length && !mixed.length && !alwaysRight.length) {
    el.innerHTML = '<div class="empty-msg">Nessuna parola parola-per-parola registrata nel filtro corrente.</div>';
    return;
  }

  const renderWordGroup = (title, items, tagCls, emptyMsg) => {
    if (!items.length) return '';
    const sorted = items.slice().sort((a, b) => a.expected.localeCompare(b.expected, 'it', { sensitivity: 'base' }));
    return `
      <div style="grid-column: 1 / -1;">
        <div style="font-size:0.74rem;font-weight:700;color:var(--muted);margin-bottom:6px;text-transform:uppercase;letter-spacing:0.03em;">${title} (${sorted.length})</div>
        <div class="word-tags-wrap">
          ${sorted.slice(0, 40).map((w) => {
            const ratio = `${w.rightCount}/${w.total}`;
            const tip = w.topChosen?.length
              ? `Scelto: ${w.topChosen.join(', ')} (${ratio})`
              : `Giuste: ${ratio}`;
            return `<button type="button" class="word-tag ${tagCls}" data-word-filter="${escapeAttr(w.expected)}" data-tooltip="${escapeAttr(tip)}" title="${escapeAttr(tip)}">${escapeAttr(w.expected)} <span style="opacity:0.75;margin-left:4px;font-size:0.7rem;">${ratio}</span></button>`;
          }).join('')}
        </div>
      </div>
    `;
  };

  el.innerHTML =
    renderWordGroup('Sempre sbagliate — da richiedere', alwaysWrong, 'word-tag--bad') +
    renderWordGroup('Miste — in consolidamento', mixed, 'num-chip--warn') +
    renderWordGroup('Sempre giuste — troppo facili / padroneggiate', alwaysRight, 'word-tag--ok');

  el.querySelectorAll('[data-word-filter]').forEach((tagBtn) => {
    tagBtn.addEventListener('click', () => {
      state = pageState.write({ q: tagBtn.dataset.wordFilter });
      applyThemeAndLang();
      if (lastPayload) {
        renderMistakes(lastPayload.report.mistakes, lastPayload.report.wordMastery);
        renderHistory(lastPayload.filteredScores);
      }
    });
  });
}

function buildCompactWordTagsHtml(rights, wrongs) {
  const items = [];
  for (const r of rights) {
    const word = typeof r === 'string' ? r.trim() : String(r?.expected || r?.word || '').trim();
    if (word) items.push({ ok: true, display: word, expected: word });
  }
  for (const w of wrongs) {
    const expected = typeof w === 'string' ? w.trim() : String(w?.expected || w?.word || '').trim();
    const chosen = typeof w === 'object' && w ? String(w?.chosen || w?.answer || '').trim() : '';
    if (!expected && !chosen) continue;
    // Show ONLY the wrong answer on the red tag; hover reveals "Sarebbe stato: <expected>"
    const display = chosen || expected;
    items.push({ ok: false, display, expected: expected || chosen });
  }

  items.sort((a, b) => a.display.localeCompare(b.display, 'it', { sensitivity: 'base' }));

  if (!items.length) {
    return '<span class="empty-msg">Esame registrato con schema legacy (v1): nessun elenco parola-per-parola salvato.</span>';
  }

  return `
    <div class="word-tags-wrap">
      ${items.map((it) => {
        const filterVal = escapeAttr(it.expected);
        if (it.ok) {
          return `<button type="button" class="word-tag word-tag--ok" data-word-filter="${filterVal}" title="Giusto · clicca per cercare questa parola">${escapeAttr(it.display)}</button>`;
        }
        const tip = escapeAttr(`Sarebbe stato: ${it.expected}`);
        return `<button type="button" class="word-tag word-tag--bad" data-word-filter="${filterVal}" data-tooltip="${tip}">${escapeAttr(it.display)}</button>`;
      }).join('')}
    </div>
  `;
}

function renderHistory(scores) {
  const q = (state.q || '').trim().toLowerCase();
  const filtered = q
    ? scores.filter((s) => JSON.stringify(s).toLowerCase().includes(q))
    : scores;

  const hintEl = document.getElementById('historyCountHint');
  const isDrilled = state.child !== 'all' || state.lang !== 'all' || Boolean(q);
  if (isDrilled) {
    const parts = [];
    if (state.child !== 'all') parts.push(state.child);
    if (state.lang !== 'all') parts.push(state.lang.toUpperCase());
    if (q) parts.push(`"${q}"`);
    hintEl.innerHTML = `
      <span class="drill-banner">
        ${parts.join(' · ')} (${filtered.length})
        <button type="button" class="drill-reset-btn" id="btnResetDrill">✕ Reset</button>
      </span>
    `;
    document.getElementById('btnResetDrill')?.addEventListener('click', () => {
      state = pageState.write({ child: 'all', lang: 'all', nonkids: '0', q: '' }, { push: true });
      applyThemeAndLang();
      loadReport(false);
    });
  } else {
    hintEl.textContent = `${filtered.length} esami`;
  }

  const wrap = document.getElementById('historyTableWrap');
  if (!filtered.length) {
    wrap.innerHTML = '<div class="empty-msg">Nessun esame trovato con i filtri correnti.</div>';
    return;
  }

  const sorted = filtered.slice().sort((a, b) =>
    new Date(b.ended_at || b.started_at || b.created_at || 0) - new Date(a.ended_at || a.started_at || a.created_at || 0)
  );

  const rowsHtml = sorted.slice(0, 60).map((s, idx) => {
    const ex = s.extra || s.metadata || {};
    const rights = Array.isArray(ex.right_answers) ? ex.right_answers : [];
    const wrongs = Array.isArray(ex.wrong_answers) ? ex.wrong_answers : [];
    const cid = String(s.player_id || '').toLowerCase();
    const av = getAvatarUrl(cid);
    const total = Number(ex.total || ex.moves);
    const correct = Number(ex.correct);
    const ratio = (Number.isFinite(correct) && Number.isFinite(total) && total > 0)
      ? correct / total
      : (Number(s.score) <= 1000 ? Number(s.score) / 1000 : null);
    const pctVal = ratio !== null ? Math.round(ratio * 100) : null;
    const chipClass = ratio === null ? 'num-chip--muted' : (ratio >= 0.85 ? 'num-chip--warn' : (ratio >= 0.60 ? 'num-chip--ok' : 'num-chip--bad'));
    const statusText = ratio === null ? 'N/D' : (ratio >= 0.85 ? 'Troppo banale' : (ratio >= 0.60 ? 'Calibrato' : 'Da richiedere'));
    const verLabel = (ex.exam_version || ex.app_version) ? `v${ex.exam_version || ex.app_version}` : 'v1';
    const modeSlug = ex.mode || ex.difficulty || (Number(s.score) === 1000 ? 'it-articles-legacy' : 'esame');
    const meta = resolveRowExamMeta(modeSlug, ex);
    const rowFlag = flagSvg(meta.lang || ex.language || 'fr');
    const dp = formatZurichParts(s.ended_at || s.started_at || s.created_at);
    const rowId = s.id || `row_${idx}`;
    const isOpen = expandedExamIds.has(rowId);

    const detailRow = isOpen ? `
      <tr class="detail-row">
        <td colspan="7">${buildCompactWordTagsHtml(rights, wrongs)}</td>
      </tr>
    ` : '';

    return `
      <tr class="exam-row ${idx % 2 === 1 ? 'even' : ''}" data-row-id="${rowId}">
        <td>
          <span class="date-subgrid">
            <span class="date-dow ${dp.isWeekend ? 'wknd' : ''}">${dp.dow}</span>
            <span class="date-iso">${dp.isoDate}</span>
            <span class="date-time">${dp.time}</span>
          </span>
        </td>
        <td title="${s.displayName || cid}">
          ${av ? `<img class="mini-avatar ${cid}" src="${av}" alt="${cid}">` : cid}
        </td>
        <td title="${escapeAttr(modeSlug)}">
          <span style="display:inline-flex;align-items:center;gap:6px;">
            ${rowFlag}
            <strong>${escapeAttr(meta.title)}</strong>
            <span class="ver-pill">${verLabel}</span>
          </span>
        </td>
        <td title="${s.device || 'Desktop'}">${deviceSvg(s.device)}</td>
        <td><span class="num-chip ${chipClass}">${pctVal !== null ? pctVal + '%' : '—'}</span></td>
        <td class="tabular">${fmtMinutes(s.duration_sec || 0)}</td>
        <td style="color:var(--muted);">${statusText}</td>
      </tr>
      ${detailRow}
    `;
  }).join('');

  wrap.innerHTML = `
    <table class="synoptic-table">
      <thead>
        <tr>
          <th>Data (Zurich)</th>
          <th>Chi</th>
          <th>Esame &amp; Ver.</th>
          <th>Dev</th>
          <th>Esito</th>
          <th>Durata</th>
          <th>Calibrazione</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;

  wrap.querySelectorAll('tr.exam-row').forEach((tr) => {
    tr.addEventListener('click', () => {
      const id = tr.dataset.rowId;
      if (expandedExamIds.has(id)) expandedExamIds.delete(id);
      else expandedExamIds.add(id);
      renderHistory(scores);
    });
  });

  wrap.querySelectorAll('[data-word-filter]').forEach((tagBtn) => {
    tagBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const word = tagBtn.dataset.wordFilter;
      state = pageState.write({ q: word });
      applyThemeAndLang();
      if (lastPayload) {
        renderMistakes(lastPayload.report.mistakes, lastPayload.report.wordMastery);
        renderHistory(lastPayload.filteredScores);
      }
    });
  });
}

async function loadReport(forceRefresh = false, { scrollToHistory = false } = {}) {
  const statusEl = document.getElementById('statusLine');
  statusEl.textContent = 'Sync…';
  try {
    const qs = new URLSearchParams({
      range: state.range,
      child: state.child,
      lang: state.lang,
      includeNonKids: state.nonkids === '1' ? '1' : '0',
      refresh: forceRefresh ? '1' : '0'
    });
    const res = await fetch(`/api/weekly-report?${qs.toString()}`);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Errore API');

    lastPayload = data;
    document.getElementById('authPill').textContent =
      data.auth.mode === 'cloud-run-iap' ? `IAP: ${data.auth.email}` : 'local-dev';
    document.getElementById('footerVersion').textContent = `v${data.version || '2.0.7'}`;
    document.getElementById('footerEnv').textContent = `ENV: ${data.env || 'development'}`;
    updateFooterBugLink(data.version || '2.0.7', data.env || 'development');

    statusEl.textContent = `${data.report.totalExams} / ${data.totalRawScores} esami`;

    renderChildren(data.report, data.kidsByChild);
    renderOthers(data.otherPlayers);
    renderPlan(data.plan);
    renderMistakes(data.report.mistakes, data.report.wordMastery);
    renderHistory(data.filteredScores);

    if (scrollToHistory) {
      document.getElementById('historyTableWrap')?.closest('.panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  } catch (err) {
    statusEl.textContent = `Errore: ${err.message}`;
  }
}

// Home self-link resets filters cleanly
document.getElementById('homeLink').addEventListener('click', (e) => {
  e.preventDefault();
  state = pageState.write({ range: '7d', child: 'all', lang: 'all', nonkids: '0', q: '' }, { push: true });
  applyThemeAndLang();
  loadReport(false);
});

function bindRadio(groupId, attr, stateKey) {
  document.querySelectorAll(`#${groupId} .seg-btn`).forEach((btn) => {
    btn.addEventListener('click', () => {
      const patch = { [stateKey]: btn.dataset[attr] };
      if (stateKey === 'child' && ['all', 'ale', 'seby'].includes(btn.dataset[attr])) {
        patch.nonkids = '0';
      }
      state = pageState.write(patch);
      applyThemeAndLang();
      if (stateKey !== 'ui') loadReport(false);
    });
  });
}

bindRadio('rangeGroup', 'range', 'range');
bindRadio('childGroup', 'child', 'child');
bindRadio('langGroup', 'lang', 'lang');
bindRadio('uiLangGroup', 'ui', 'ui');

document.getElementById('chkIncludeNonKids').addEventListener('change', (e) => {
  state = pageState.write({ nonkids: e.target.checked ? '1' : '0' });
  loadReport(false);
});

const searchInput = document.getElementById('searchInput');
searchInput.addEventListener('input', (e) => {
  state = pageState.write({ q: e.target.value });
  if (lastPayload) {
    renderMistakes(lastPayload.report.mistakes);
    renderHistory(lastPayload.filteredScores);
  }
});

// `/` keyboard shortcut focuses search
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement !== searchInput && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
    e.preventDefault();
    searchInput.focus();
  }
});

document.getElementById('btnRefresh').addEventListener('click', () => loadReport(true));

document.getElementById('btnCopyPlan').addEventListener('click', async () => {
  if (!lastPayload?.markdown) return;
  try {
    await navigator.clipboard.writeText(lastPayload.markdown);
    showToast('Piano copiato negli appunti');
  } catch {
    showToast('Impossibile copiare automaticamente');
  }
});

window.addEventListener('popstate', () => {
  state = pageState.read();
  applyThemeAndLang();
  loadReport(false);
});

applyThemeAndLang();
loadReport(false);
