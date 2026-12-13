// src/lang-hint.js — Shared Anti-Self-Spoiler & Base-Language Hint Resolver (UMD)
// Guarantees that Italian exercises ALWAYS prompt in English, English exercises ALWAYS
// prompt in Italian, and French/German exercises follow uiLang ('it' | 'en').
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.PuffinLangHint = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  function normalizeForSpoilerCheck(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/ß/g, 'ss')
      .replace(/œ/g, 'oe')
      .replace(/æ/g, 'ae')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function slugifyAudio(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/ß/g, 'ss')
      .replace(/œ/g, 'oe')
      .replace(/æ/g, 'ae')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function resolvePromptLanguage(targetLang, uiLang) {
    const t = String(targetLang || 'fr').toLowerCase();
    if (t === 'it') return 'en';
    if (t === 'en') return 'it';
    return String(uiLang || 'it').toLowerCase() === 'en' ? 'en' : 'it';
  }

  // Leading articles stripped from the TARGET only (T6: never from the middle, never swallowing the answer itself)
  const LEADING_ARTICLES = new Set([
    'le', 'la', 'les', 'l', 'un', 'une', 'des', 'du',
    'der', 'die', 'das', 'den', 'dem', 'ein', 'eine', 'einen', 'einem', 'einer',
    'il', 'lo', 'i', 'gli', 'uno', 'un',
    'the', 'a', 'an'
  ]);
  // Function words ignored INSIDE multi-word targets so "je mange la pomme" vs "mangio la mela" is not a spoiler.
  // If ignoring them leaves nothing (e.g. target "le thé" -> "the"), the full token list is used instead.
  const FUNCTION_WORDS = new Set([
    ...LEADING_ARTICLES,
    'de', 'd', 'et', 'au', 'aux', 'en', 'a', 'y',
    'und', 'zu', 'im', 'am', 'von', 'mit',
    'di', 'da', 'del', 'della', 'dei', 'degli', 'delle', 'e', 'ed', 'in', 'con', 'per',
    'of', 'to', 'and', 'on', 'at'
  ]);

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }

  // T7 / C-15: near-cognate detection between two normalized tokens.
  function tokensLookAlike(t, p) {
    if (!t || !p) return false;
    if (t === p) return true;
    const shorter = Math.min(t.length, p.length);
    const longer = Math.max(t.length, p.length);
    if (shorter < 4) return false; // short tokens: exact match only (avoids il/is, la/le noise)
    // Shared 5-char prefix (ottobre / October, dinosauro / dinosaur)
    if (shorter >= 5 && t.slice(0, 5) === p.slice(0, 5)) return true;
    // T19: prefix-only containment for inflections (banana / bananas), never arbitrary substrings (prosecco ⊅ rose)
    if ((p.startsWith(t) || t.startsWith(p)) && longer - shorter <= 3) return true;
    const dist = levenshtein(t, p);
    if (dist <= Math.max(1, Math.floor(longer / 4))) return true;
    return 1 - dist / longer >= 0.6;
  }

  function contentTokens(normalized) {
    let toks = normalized.split(/\s+/).filter(Boolean);
    // Strip leading articles only, and only while something remains (T6)
    while (toks.length > 1 && LEADING_ARTICLES.has(toks[0])) toks = toks.slice(1);
    const content = toks.filter((tok) => !FUNCTION_WORDS.has(tok) && tok.length >= 2);
    if (content.length) return content;
    const nonTrivial = toks.filter((tok) => tok.length >= 2);
    return nonTrivial.length ? nonTrivial : toks;
  }

  function hasSelfSpoiler(promptText, targetAnswer) {
    if (Array.isArray(targetAnswer)) return targetAnswer.some((a) => hasSelfSpoiler(promptText, a));
    const p = normalizeForSpoilerCheck(promptText);
    const a = normalizeForSpoilerCheck(targetAnswer);
    if (!p || !a) return false;
    if (p === a) return true;
    const targetTokens = contentTokens(a);
    const promptTokens = p.split(/\s+/).filter(Boolean);
    for (const tt of targetTokens) {
      for (const pt of promptTokens) {
        if (tokensLookAlike(tt, pt)) return true;
      }
    }
    return false;
  }

  // T10: `opts.answer` (string | string[]) is what the kid must produce (e.g. `opposite` in Contrari).
  // When omitted, falls back to item.word / full / display / answer as before.
  function getPromptHint(item, targetLang, uiLang, opts) {
    const lang = resolvePromptLanguage(targetLang, uiLang);
    const primary = item && typeof item[lang] === 'string' ? item[lang].trim() : '';
    const altLang = lang === 'en' ? 'it' : 'en';
    const fallback = item && typeof item[altLang] === 'string' ? item[altLang].trim() : '';
    const explicit = opts && opts.answer !== undefined && opts.answer !== null && opts.answer !== '' ? opts.answer : null;
    const targetText = explicit !== null ? explicit : ((item && (item.word || item.full || item.display || item.answer)) || '');

    if (primary && !hasSelfSpoiler(primary, targetText)) {
      return { lang, text: primary };
    }
    if (fallback && !hasSelfSpoiler(fallback, targetText)) {
      return { lang: altLang, text: fallback };
    }
    return { lang, text: primary || fallback || '', spoiler: Boolean(primary || fallback) };
  }

  return {
    resolvePromptLanguage,
    getPromptHint,
    hasSelfSpoiler,
    tokensLookAlike,
    levenshtein,
    normalizeForSpoilerCheck,
    slugifyAudio
  };
});
