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

  function hasSelfSpoiler(promptText, targetAnswer) {
    const p = normalizeForSpoilerCheck(promptText);
    const a = normalizeForSpoilerCheck(targetAnswer);
    if (!p || !a) return false;
    if (p === a) return true;
    // Strip common short articles from target before token check
    const stopArticles = new Set(['le', 'la', 'les', 'un', 'une', 'des', 'der', 'die', 'das', 'ein', 'eine', 'il', 'lo', 'gli', 'the', 'and', 'del', 'della', 'dei']);
    const targetTokens = a.split(/\s+/).filter((tok) => tok.length >= 3 && !stopArticles.has(tok));
    const promptTokens = new Set(p.split(/\s+/));
    for (const tok of targetTokens) {
      if (promptTokens.has(tok)) return true;
      if (tok.length >= 4 && p.includes(tok)) return true;
    }
    return false;
  }

  function getPromptHint(item, targetLang, uiLang) {
    const lang = resolvePromptLanguage(targetLang, uiLang);
    const primary = item && typeof item[lang] === 'string' ? item[lang].trim() : '';
    const altLang = lang === 'en' ? 'it' : 'en';
    const fallback = item && typeof item[altLang] === 'string' ? item[altLang].trim() : '';
    const targetText = (item && (item.word || item.full || item.display || item.answer)) || '';

    if (primary && !hasSelfSpoiler(primary, targetText)) {
      return { lang, text: primary };
    }
    if (fallback && !hasSelfSpoiler(fallback, targetText)) {
      return { lang: altLang, text: fallback };
    }
    return { lang, text: primary || fallback || '' };
  }

  return {
    resolvePromptLanguage,
    getPromptHint,
    hasSelfSpoiler,
    normalizeForSpoilerCheck,
    slugifyAudio
  };
});
