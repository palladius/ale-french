// src/game-utils.js — Shared, testable game helpers for Slinguazzo (UMD: browser global `PuffinGameUtils` + CommonJS)
// - shuffle(arr, rng)          → NEW shuffled array (Fisher–Yates, never mutates input)
// - safeParseJSON(str, fb)     → parsed value or fallback (never throws)
// - createTimerBag()           → { set(fn, ms), clearAll(), size() } to cancel every pending timeout at once
// - normalizeAnswer(s)         → NFC, trim, collapse whitespace, curly quotes/apostrophes → straight
// - isBotRun(env?)             → true ONLY with ?bot=1 or window.__SLINGUAZZO_BOT === true (never by name)
// - resolvePlayer(env?)        → { id, name, source } from PuffinLogin user, else `french_active_user` profile, else null
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.PuffinGameUtils = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  function shuffle(arr, rng) {
    const rand = typeof rng === 'function' ? rng : Math.random;
    const out = Array.isArray(arr) ? arr.slice() : Array.from(arr || []);
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function safeParseJSON(str, fallback) {
    if (str === null || str === undefined || str === '') return fallback;
    try {
      const v = JSON.parse(str);
      return v === undefined ? fallback : v;
    } catch {
      return fallback;
    }
  }

  function createTimerBag() {
    const ids = new Set();
    return {
      set(fn, ms) {
        const id = setTimeout(() => {
          ids.delete(id);
          fn();
        }, ms);
        ids.add(id);
        return id;
      },
      clear(id) {
        clearTimeout(id);
        ids.delete(id);
      },
      clearAll() {
        for (const id of ids) clearTimeout(id);
        ids.clear();
      },
      size() {
        return ids.size;
      }
    };
  }

  function normalizeAnswer(s) {
    return String(s === null || s === undefined ? '' : s)
      .normalize('NFC')
      .replace(/[\u2018\u2019\u201B\u2032\u00B4`]/g, "'")
      .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
      .replace(/[\u00A0\u202F\u2009]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function getEnv(env) {
    if (env) return env;
    const w = typeof window !== 'undefined' ? window : {};
    let storage = null;
    try {
      storage = typeof localStorage !== 'undefined' ? localStorage : null;
    } catch {}
    return {
      search: w.location ? w.location.search : '',
      botFlag: w.__SLINGUAZZO_BOT,
      puffinLogin: w.PuffinLogin,
      storage
    };
  }

  function isBotRun(env) {
    const e = getEnv(env);
    if (e.botFlag === true) return true;
    try {
      const qs = new URLSearchParams(String(e.search || ''));
      const v = qs.get('bot');
      return v === '1' || v === 'true';
    } catch {
      return false;
    }
  }

  const PROFILE_NAMES = { ale: 'Alessandro', seby: 'Sebastian' };

  function resolvePlayer(env) {
    const e = getEnv(env);
    try {
      const pl = e.puffinLogin;
      const u = pl && typeof pl.getCurrentUser === 'function' ? pl.getCurrentUser() : null;
      if (u && typeof u === 'object' && (u.id || u.player_id)) {
        const id = String(u.id || u.player_id);
        const name = u.guest_name || u.display_name || u.name || u.username || PROFILE_NAMES[id] || id;
        return { id, name: String(name), guestName: id === 'guest' ? (u.guest_name || null) : null, source: 'puffin-login' };
      }
      if (typeof u === 'string' && u) {
        return { id: u, name: PROFILE_NAMES[u] || u, guestName: null, source: 'puffin-login' };
      }
    } catch {}
    try {
      const prof = e.storage && typeof e.storage.getItem === 'function' ? e.storage.getItem('french_active_user') : null;
      if (prof) {
        return { id: String(prof), name: PROFILE_NAMES[prof] || String(prof), guestName: null, source: 'profile' };
      }
    } catch {}
    return null;
  }

  return { shuffle, safeParseJSON, createTimerBag, normalizeAnswer, isBotRun, resolvePlayer };
});
