// src/exam-kit.js — Shared exam state-machine helpers for Slinguazzo exam pages (UMD).
// Owner: EXAM-A stream (german-p3, p3-cross, liste-courses, english, mots-caches).
// Delegates generic helpers (shuffle / normalizeAnswer / isBotRun / resolvePlayer) to
// src/game-utils.js when loaded, with safe local fallbacks so every page keeps working.
(function (root, factory) {
  const api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.SlinguazzoExamKit = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  function gu() {
    const g = root && (root.PuffinGameUtils || root.SlinguazzoGameUtils || root.GameUtils);
    if (g) return g;
    try {
      // CommonJS (node tests): load the sibling module directly.
      if (typeof require === 'function') return require('./game-utils.js');
    } catch (_) { /* not available */ }
    return null;
  }

  // ---------- Generic helpers (fallbacks) ----------
  function shuffle(arr, rng) {
    const g = gu();
    if (g && typeof g.shuffle === 'function') return g.shuffle(arr, rng);
    const r = typeof rng === 'function' ? rng : Math.random;
    const out = Array.isArray(arr) ? arr.slice() : [];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  /** Shuffle until the order differs from the original (when possible). */
  function shuffleNotIdentity(arr, rng) {
    const src = Array.isArray(arr) ? arr.slice() : [];
    if (src.length < 2 || new Set(src).size < 2) return src;
    for (let attempt = 0; attempt < 12; attempt++) {
      const out = shuffle(src, rng);
      if (out.some((v, i) => v !== src[i])) return out;
    }
    const out = src.slice();
    out.push(out.shift());
    return out;
  }

  function normalizeAnswer(s) {
    const g = gu();
    if (g && typeof g.normalizeAnswer === 'function') return g.normalizeAnswer(s);
    return String(s == null ? '' : s)
      .normalize('NFC')
      .replace(/[’‘ʼ`´]/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }

  function isBotRun() {
    const g = gu();
    if (g && typeof g.isBotRun === 'function') return Boolean(g.isBotRun());
    try {
      if (root && root.__SLINGUAZZO_BOT === true) return true;
      const search = root && root.location ? root.location.search : '';
      const v = new URLSearchParams(search || '').get('bot');
      return v === '1' || v === 'true';
    } catch (_) {
      return false;
    }
  }

  function resolvePlayer() {
    const g = gu();
    if (g && typeof g.resolvePlayer === 'function') {
      try { return g.resolvePlayer(); } catch (_) { /* fall through */ }
    }
    try {
      const PL = root && root.PuffinLogin;
      const u = PL && typeof PL.getCurrentUser === 'function' ? PL.getCurrentUser() : null;
      if (u && u.id) return { id: u.id, guest_name: u.guest_name || null, source: 'puffin' };
      const ls = root && root.localStorage;
      const saved = ls ? ls.getItem('french_active_user') : null;
      if (saved) return { id: String(saved), guest_name: null, source: 'profile' };
    } catch (_) { /* ignore */ }
    return null;
  }

  /** Fields to merge into a PuffinLogin.submitScore payload (player + is_bot, T15/UX-03). */
  function playerPayloadFields() {
    const p = resolvePlayer();
    const out = { extra: { is_bot: isBotRun() } };
    if (p && p.id) {
      out.player_id = p.id;
      const gName = p.guestName || p.guest_name || null;
      if (gName) out.guest_name = gName;
    }
    return out;
  }

  // ---------- Per-question answer ledger (LOG-01 / LOG-16 / UX-01) ----------
  /**
   * Records at most ONE scored answer per question key. Re-renders (mode toggles,
   * settings changes) can no longer score the same question twice.
   */
  function createAnswerLedger() {
    const answered = new Map();
    return {
      has(key) { return answered.has(String(key)); },
      get(key) { return answered.get(String(key)); },
      /** returns true if the answer was recorded, false if this key was already scored */
      record(key, ok, payload) {
        const k = String(key);
        if (answered.has(k)) return false;
        answered.set(k, { ok: Boolean(ok), payload: payload === undefined ? null : payload });
        return true;
      },
      size() { return answered.size; },
      correctCount() {
        let n = 0;
        answered.forEach((v) => { if (v.ok) n += 1; });
        return n;
      },
      clear() { answered.clear(); }
    };
  }

  // ---------- Results / medals (UX-08 / UX-09 / LOG-09) ----------
  const MEDALS = {
    it: { gold: '🥇 Oro', silver: '🥈 Argento', bronze: '🥉 Bronzo', none: '💪 Riprova!' },
    en: { gold: '🥇 Gold', silver: '🥈 Silver', bronze: '🥉 Bronze', none: '💪 Try again!' }
  };

  function pickUiLang(uiLang) {
    return uiLang === 'en' ? 'en' : 'it';
  }

  /**
   * Exam percentage: wrong attempts count (denominator never below attempts),
   * and correct is clamped so a result can never exceed 100%.
   */
  function computeExamResult({ correct = 0, attempts = 0, deckLen = 0 } = {}) {
    const total = Math.max(Number(deckLen) || 0, Number(attempts) || 0, 1);
    const c = Math.max(0, Math.min(Number(correct) || 0, total));
    const pct = Math.round((c / total) * 100);
    return { correct: c, total, pct };
  }

  /** Medal for an exam percentage; Bronze needs ≥ 50%. */
  function medalKey(pct) {
    if (pct >= 90) return 'gold';
    if (pct >= 70) return 'silver';
    if (pct >= 50) return 'bronze';
    return 'none';
  }

  function medalLabel(pct, uiLang) {
    return MEDALS[pickUiLang(uiLang)][medalKey(pct)];
  }

  function stars(pct) {
    return pct >= 90 ? 3 : (pct >= 70 ? 2 : (pct >= 50 ? 1 : 0));
  }

  function pointsLabel(points, uiLang) {
    return pickUiLang(uiLang) === 'en' ? `${points} pts` : `${points} punti`;
  }

  const MODE_COPY = {
    it: { play: '🎮 Scopri & Gioca', exam: '🏆 Esame Medaglia' },
    en: { play: '🎮 Explore & Play', exam: '🏆 Medal Exam' }
  };
  function modeLabels(uiLang) {
    return MODE_COPY[pickUiLang(uiLang)];
  }

  function readUiLang() {
    try {
      if (root && typeof root.getPuffinSettings === 'function') {
        return root.getPuffinSettings().uiLang === 'en' ? 'en' : 'it';
      }
      const raw = root && root.localStorage ? root.localStorage.getItem('puffin_settings_v1') : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.uiLang === 'en') return 'en';
      }
    } catch (_) { /* ignore */ }
    return 'it';
  }

  /** French typography: narrow no-break space before ? ! (display only, C-17). */
  function frenchPunctSpacing(text, lang) {
    const s = String(text == null ? '' : text);
    if (lang !== 'fr') return s;
    return s.replace(/\s*([?!;:])(?=\s|$)/g, '\u202F$1');
  }

  /** Touch device without a physical keyboard preference (UX-14). */
  function keyboardHidden() {
    try {
      if (root && typeof root.shouldHideKeyboardExercises === 'function') return Boolean(root.shouldHideKeyboardExercises());
    } catch (_) { /* ignore */ }
    return false;
  }

  return {
    shuffle,
    shuffleNotIdentity,
    normalizeAnswer,
    isBotRun,
    resolvePlayer,
    playerPayloadFields,
    createAnswerLedger,
    computeExamResult,
    medalKey,
    medalLabel,
    stars,
    pointsLabel,
    modeLabels,
    readUiLang,
    frenchPunctSpacing,
    keyboardHidden,
    MEDALS
  };
});
