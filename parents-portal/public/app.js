// parents-portal/public/app.js
const state = {
  range: 'this-week',
  child: 'all',
  lang: 'all',
  includeNonKids: false,
  lastPayload: null
};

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

function fmtZurich(iso) {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('it-CH', {
      timeZone: 'Europe/Zurich',
      day: '2-digit', month: '2-digit',
      hour: '2-digit', minute: '2-digit'
    }).format(new Date(iso));
  } catch {
    return String(iso);
  }
}

function showToast(msg) {
  const el = document.getElementById('toastEl');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2400);
}

function renderChildren(report) {
  const grid = document.getElementById('childrenGrid');
  const kids = state.child === 'all' ? ['ale', 'seby'] : [state.child];

  grid.innerHTML = kids.map((cid) => {
    const c = report.byChild[cid];
    if (!c) return '';
    const langCells = ['fr', 'de', 'it'].map((l) => {
      const lb = c.byLanguage[l];
      const pctColor = lb.avgAccuracy === null ? '#64748b' : (lb.avgAccuracy >= 0.85 ? '#16a34a' : (lb.avgAccuracy >= 0.60 ? '#d97706' : '#dc2626'));
      return `
        <div class="lang-cell ${lb.exams === 0 ? 'empty' : ''}">
          <div class="lang-cell-head">${lb.flag} ${lb.name}</div>
          <div class="lang-cell-pct" style="color:${pctColor}">${fmtPct(lb.avgAccuracy)}</div>
          <div class="lang-cell-meta">${lb.exams} esam${lb.exams === 1 ? 'e' : 'i'} · ${fmtMinutes(lb.totalDurationSec)}</div>
        </div>
      `;
    }).join('');

    const weekStrip = c.dailyStrip.map((d) => `
      <div class="day-box ${d.exams > 0 ? 'active' : ''}" title="${d.dayKey}">
        <div>${d.label}</div>
        <div class="day-box-count">${d.exams || '·'}</div>
      </div>
    `).join('');

    return `
      <article class="child-card ${cid}">
        <div class="child-head">
          <div>
            <div class="child-title">${c.emoji} ${c.name}</div>
            <div class="child-grade">${c.grade}</div>
          </div>
          <div class="child-kpis">
            <span class="kpi-badge">Esami: <b>${c.exams}</b></span>
            <span class="kpi-badge">Media: <b>${fmtPct(c.avgAccuracy)}</b></span>
            <span class="kpi-badge">Tempo: <b>${fmtMinutes(c.totalDurationSec)}</b></span>
          </div>
        </div>
        <div class="lang-matrix">${langCells}</div>
        <div class="week-strip">${weekStrip}</div>
      </article>
    `;
  }).join('');
}

function renderPlan(plan) {
  document.getElementById('planSummaryHint').textContent =
    `🔴 ${plan.retry.length} da rifare · 🟡 ${plan.watch.length} in corso · ✅ ${plan.noop.length} NOOP`;

  const renderBucket = (items, emptyText, showRetryBtn) => {
    if (!items.length) return `<div class="empty-msg">${emptyText}</div>`;
    return items.map((it) => `
      <div class="plan-card">
        <div class="plan-card-top">
          <span>${it.childName} · ${it.label}</span>
          <span>${it.avgAccuracyPct ?? '—'}%</span>
        </div>
        <div class="plan-card-reason">${it.reason}</div>
        ${it.topWrongs?.length ? `<div class="plan-card-words">Errori: ${it.topWrongs.map((w) => `${w.word} (${w.count}×)`).join(', ')}</div>` : ''}
        ${showRetryBtn ? `<a class="retry-link" href="${it.deepLink}" target="_blank" rel="noopener noreferrer">▶ Riprova ora</a>` : ''}
      </div>
    `).join('');
  };

  document.getElementById('planGrid').innerHTML = `
    <div class="plan-col retry">
      <h3>🔴 Sbagliatissimo → Rifacciamolo!</h3>
      ${renderBucket(plan.retry, 'Nessuna criticità grave in questo periodo! 🎉', true)}
    </div>
    <div class="plan-col watch">
      <h3>🟡 Tieni d'occhio (60–84%)</h3>
      ${renderBucket(plan.watch, 'Nessun argomento in zona intermedia.', true)}
    </div>
    <div class="plan-col noop">
      <h3>✅ OK — NOOP (&ge;85%)</h3>
      ${renderBucket(plan.noop, 'Nessun argomento ancora in NOOP.', false)}
    </div>
  `;
}

function renderMistakes(mistakes) {
  const el = document.getElementById('mistakesGrid');
  if (!mistakes.length) {
    el.innerHTML = '<div class="empty-msg">Nessun errore parola-per-parola registrato in questo periodo! 🎉</div>';
    return;
  }
  el.innerHTML = mistakes.slice(0, 18).map((m) => `
    <div class="mistake-card">
      <div class="mistake-word">❌ ${m.expected} <span style="opacity:0.75;font-size:0.82rem;">(${m.wrongCount}×)</span></div>
      <div class="mistake-meta">${m.childId === 'ale' ? '🦁 Ale' : '🐻 Seby'} · ${m.lang.toUpperCase()} · padronanza ${m.masteryPct}%</div>
      ${m.topChosen.length ? `<div class="mistake-meta">Scelto: <b>${m.topChosen.join(', ')}</b></div>` : ''}
    </div>
  `).join('');
}

function renderHistory(scores) {
  document.getElementById('historyCountHint').textContent = `${scores.length} esami nel periodo`;
  const list = document.getElementById('historyList');
  if (!scores.length) {
    list.innerHTML = '<div class="empty-msg">Nessun esame trovato con questi filtri — prova "7 giorni" o "Tutto".</div>';
    return;
  }

  const sorted = scores.slice().sort((a, b) =>
    new Date(b.ended_at || b.started_at || b.created_at || 0) - new Date(a.ended_at || a.started_at || a.created_at || 0)
  );

  list.innerHTML = sorted.slice(0, 60).map((s) => {
    const ex = s.extra || s.metadata || {};
    const rights = Array.isArray(ex.right_answers) ? ex.right_answers : [];
    const wrongs = Array.isArray(ex.wrong_answers) ? ex.wrong_answers : [];
    const frac = (ex.correct !== undefined && (ex.total || ex.moves)) ? `${ex.correct}/${ex.total || ex.moves}` : `${s.score ?? 0} pt`;
    const ts = s.ended_at || s.started_at || s.created_at;
    return `
      <article class="history-row">
        <div class="history-row-head">
          <div>
            <b>${s.displayName || s.player_id}</b> ·
            <span style="color:#2563eb;font-weight:700;">${ex.mode || ex.difficulty || 'esame'}</span>
            <span style="color:#64748b;font-size:0.8rem;margin-left:6px;">${fmtZurich(ts)} · ${s.device || ''}</span>
          </div>
          <div class="history-stats">
            <span>🎯 ${frac}</span>
            <span>⭐ ${s.score ?? 0}</span>
            <span>⏱️ ${fmtMinutes(s.duration_sec || 0)}</span>
          </div>
        </div>
        ${(rights.length || wrongs.length) ? `
          <details class="history-details">
            <summary>Risposte (✅ ${rights.length} · ❌ ${wrongs.length})</summary>
            <div class="ans-cols">
              <div class="ans-box">
                <b>✅ Giuste (${rights.length})</b>
                <ul>${rights.map((r) => `<li>${typeof r === 'string' ? r : (r.expected || r.word || JSON.stringify(r))}</li>`).join('')}</ul>
              </div>
              <div class="ans-box">
                <b>❌ Sbagliate (${wrongs.length})</b>
                <ul>${wrongs.map((w) => `<li>${typeof w === 'string' ? w : `${w.chosen || '?'} → <b>${w.expected || w.word || '?'}</b>`}</li>`).join('')}</ul>
              </div>
            </div>
          </details>
        ` : ''}
      </article>
    `;
  }).join('');
}

async function loadReport(forceRefresh = false) {
  const statusEl = document.getElementById('statusLine');
  statusEl.textContent = 'Aggiornamento dati live da Firestore…';
  try {
    const qs = new URLSearchParams({
      range: state.range,
      child: state.child,
      lang: state.lang,
      includeNonKids: state.includeNonKids ? '1' : '0',
      refresh: forceRefresh ? '1' : '0'
    });
    const res = await fetch(`/api/weekly-report?${qs.toString()}`);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Errore API');

    state.lastPayload = data;
    document.getElementById('authPill').textContent =
      data.auth.mode === 'cloud-run-iap' ? `🔐 IAP: ${data.auth.email}` : `🛠️ ${data.auth.email}`;
    statusEl.textContent = `Live Firestore · ${data.report.totalExams} esami nel filtro (${data.totalRawScores} totali · Europe/Zurich)`;

    renderChildren(data.report);
    renderPlan(data.plan);
    renderMistakes(data.report.mistakes);
    renderHistory(data.filteredScores);
  } catch (err) {
    statusEl.textContent = `⚠️ Errore caricamento: ${err.message}`;
  }
}

function bindGroup(groupId, attr, stateKey) {
  document.querySelectorAll(`#${groupId} .pill`).forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll(`#${groupId} .pill`).forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state[stateKey] = btn.dataset[attr];
      loadReport(false);
    });
  });
}

bindGroup('rangeGroup', 'range', 'range');
bindGroup('childGroup', 'child', 'child');
bindGroup('langGroup', 'lang', 'lang');

document.getElementById('chkIncludeNonKids').addEventListener('change', (e) => {
  state.includeNonKids = e.target.checked;
  loadReport(false);
});

document.getElementById('btnRefresh').addEventListener('click', () => loadReport(true));

document.getElementById('btnCopyPlan').addEventListener('click', async () => {
  if (!state.lastPayload?.markdown) return;
  try {
    await navigator.clipboard.writeText(state.lastPayload.markdown);
    showToast('📋 Piano settimanale copiato negli appunti!');
  } catch {
    showToast('⚠️ Impossibile copiare automaticamente.');
  }
});

loadReport(false);
