(function (root) {
  const VOWEL_MAP = {
    a: { 1: 'a', 2: 'á', 3: 'à', 4: 'â' },
    e: { 1: 'e', 2: 'é', 3: 'è', 4: 'ê' },
    i: { 1: 'i', 2: 'í', 3: 'ì', 4: 'î' },
    o: { 1: 'o', 2: 'ó', 3: 'ò', 4: 'ô' },
    u: { 1: 'u', 2: 'ú', 3: 'ù', 4: 'û' }
  };

  const GOOGLE_COLORS = {
    1: { color: '#4285F4', name: 'Normale', symbol: '—' },
    2: { color: '#EA4335', name: 'Acuto ´', symbol: '´' },
    3: { color: '#FBBC05', name: 'Grave `', symbol: '`' },
    4: { color: '#34A853', name: 'Cappellino ^', symbol: '^' }
  };

  function stripAccent(ch) {
    return String(ch || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  // LOG-21: NFC + curly apostrophes → straight, via the shared PuffinGameUtils helper
  // (browser global, or require() in Node). Inline fallback keeps this file standalone.
  let gameUtils = root && root.PuffinGameUtils;
  if (!gameUtils && typeof require === 'function') {
    try { gameUtils = require('./src/game-utils.js'); } catch (e) { gameUtils = null; }
  }
  function normalizeText(s) {
    if (gameUtils && typeof gameUtils.normalizeAnswer === 'function') {
      return gameUtils.normalizeAnswer(s);
    }
    return String(s === null || s === undefined ? '' : s)
      .normalize('NFC')
      .replace(/[\u2018\u2019\u201B\u2032\u00B4`]/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }
  // Single typed character: NFC-compose, lower-case, keep straight apostrophes.
  function normalizeChar(ch) {
    return String(ch === null || ch === undefined ? '' : ch)
      .normalize('NFC')
      .replace(/[\u2018\u2019\u201B\u2032]/g, "'")
      .toLowerCase();
  }

  // LOG-22: one shared prefix list. Articles / reflexive pronouns that are shown, not spelled.
  // `se/un/une/des` are skipped anywhere (historic behaviour: "se brosser les dents");
  // `le/la/les` only as the leading article, so "les dents" mid-phrase is still spelled.
  const ANYWHERE_PREFIX_WORDS = ['se', 'un', 'une', 'des'];
  const LEADING_ARTICLE_WORDS = ['le', 'la', 'les'];
  const ELIDED_PREFIXES = ["l'", "s'"];
  // Every letter a French word in the data can contain (incl. œ æ ü ÿ). Used by cards.html key handling.
  const SPELLING_KEY_RE = /^[a-zàâäéèêëîïôöùûüÿçœæ]$/i;

  function getWordPrefix(word, wordIdx) {
    const w = normalizeText(word);
    const lw = w.toLowerCase();
    if (ANYWHERE_PREFIX_WORDS.includes(lw) || (wordIdx === 0 && LEADING_ARTICLE_WORDS.includes(lw))) {
      return { skip: true, prefix: w, rest: '' };
    }
    const elided = ELIDED_PREFIXES.find((p) => lw.startsWith(p) && lw.length > p.length);
    if (elided) {
      return { skip: false, prefix: w.slice(0, elided.length), rest: w.slice(elided.length) };
    }
    return { skip: false, prefix: '', rest: w };
  }

  function isBaseVowel(ch) {
    const base = stripAccent(ch);
    return Boolean(VOWEL_MAP[base]);
  }

  function extractEditableSlots(infinitive) {
    const inf = normalizeText(infinitive);
    const words = inf.split(' ');
    const slots = [];
    let slotIndex = 0;

    words.forEach((word, wordIdx) => {
      const { skip, rest } = getWordPrefix(word, wordIdx);
      if (skip) return;
      const sliceToProcess = rest;
      for (let i = 0; i < sliceToProcess.length; i++) {
        const ch = sliceToProcess[i];
        if (ch === "'" || ch === '-') continue;
        const targetChar = ch.toLowerCase();
        const baseChar = stripAccent(targetChar);
        slots.push({
          index: slotIndex++,
          wordIndex: wordIdx,
          targetChar,
          baseChar,
          isVowel: Boolean(VOWEL_MAP[baseChar]),
          hasAccent: targetChar !== baseChar
        });
      }
    });

    return slots;
  }

  function applyGoogleAccent(vowelChar, code) {
    const base = stripAccent(vowelChar);
    const entry = VOWEL_MAP[base];
    if (!entry) return String(vowelChar || '').toLowerCase();
    return entry[code] || entry[1];
  }

  function getGoogleAccentOptions(vowelChar) {
    const base = stripAccent(vowelChar) || 'e';
    const entry = VOWEL_MAP[base] || VOWEL_MAP.e;
    return [1, 2, 3, 4].map((code) => ({
      code,
      char: entry[code],
      color: GOOGLE_COLORS[code].color,
      name: GOOGLE_COLORS[code].name,
      symbol: GOOGLE_COLORS[code].symbol
    }));
  }

  function evaluateLetterFacile(slot, typedChar) {
    typedChar = normalizeChar(typedChar);
    const cleanTyped = stripAccent(typedChar);
    if (!slot || !cleanTyped) {
      return { isCorrect: false, displayChar: String(typedChar || '').toLowerCase() };
    }
    const isCorrect = cleanTyped === slot.baseChar;
    return {
      isCorrect,
      displayChar: isCorrect ? slot.targetChar : String(typedChar).toLowerCase()
    };
  }

  function evaluateWord(slots, typedChars, mode) {
    const diffMode = mode || 'moyen';
    const results = [];
    const resolvedChars = [];
    let allCorrect = slots.length > 0;

    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const rawTyped = normalizeChar(typedChars?.[i] || '');

      if (diffMode === 'difficile') {
        const exactMatch = rawTyped === slot.targetChar;
        results.push(exactMatch ? 'correct' : 'wrong');
        resolvedChars.push(rawTyped);
        if (!exactMatch) allCorrect = false;
      } else {
        // 'moyen' or 'facile': base character comparison, auto-upgrade to targetChar when correct
        const baseMatch = stripAccent(rawTyped) === slot.baseChar;
        results.push(baseMatch ? 'correct' : 'wrong');
        resolvedChars.push(baseMatch ? slot.targetChar : rawTyped);
        if (!baseMatch) allCorrect = false;
      }
    }

    return {
      allCorrect,
      results,
      resolvedChars
    };
  }

  function generateSpellingChoices(fullWord) {
    const raw = normalizeText(fullWord);
    if (!raw) return ['', '', '', ''];

    const prefixMatch = raw.match(/^((?:une|un|des|les|le|la|se)\s+|(?:l'|s'))/i);
    const prefix = prefixMatch ? prefixMatch[1] : '';
    const stem = raw.slice(prefix.length);

    const candidates = new Set();
    const add = (mutatedStem) => {
      const m = String(mutatedStem || '').trim();
      if (m && m !== stem) candidates.add(prefix + m);
    };

    // Realistic French phonetic & orthographic distractors
    const rules = [
      [/eur\b/i, 'er'],
      [/eur\b/i, 'ur'],
      [/eur\b/i, 'eure'],
      [/eau/i, 'o'],
      [/eau/i, 'au'],
      [/th/i, 't'],
      [/qu/i, 'k'],
      [/qu/i, 'c'],
      [/ph/i, 'f'],
      [/ou/i, 'u'],
      [/ai/i, 'é'],
      [/è/, 'é'],
      [/é/, 'è'],
      [/ê/, 'e'],
      [/ç/, 's'],
      [/([bcdfglmnprst])\1/i, '$1'],
      [/i/i, 'y'],
      [/an/i, 'en'],
      [/en/i, 'an'],
      [/er\b/i, 'é'],
      [/ir\b/i, 'ire'],
      [/e\b/i, 'es']
    ];

    for (const [re, rep] of rules) {
      if (re.test(stem)) {
        add(stem.replace(re, rep));
      }
      if (candidates.size >= 6) break;
    }

    // Fallback vowel/consonant swaps if short word produced <3 distractors
    const fallbacks = [
      stem.replace(/[aeiuyoéèê]/i, (m) => (m === 'a' ? 'e' : 'a')),
      stem + (stem.endsWith('e') ? 's' : 'e'),
      stem.length > 3 ? stem.slice(0, -1) : stem + 'r',
      stem.replace(/o/i, 'u'),
      stem.replace(/e/i, 'i'),
      stem + 't'
    ];
    for (const fb of fallbacks) {
      if (candidates.size >= 3) break;
      add(fb);
    }

    // LOG-22: real letter-level fallbacks (never digits like "stylo1"): swap adjacent letters,
    // drop a letter, double a consonant, insert a vowel, append a silent letter.
    if (candidates.size < 3) {
      const letters = Array.from(stem);
      const isLetter = (c) => /[a-zàâäéèêëîïôöùûüÿçœæ]/i.test(c);
      for (let i = 0; i < letters.length - 1 && candidates.size < 3; i++) {
        if (letters[i] !== letters[i + 1] && isLetter(letters[i]) && isLetter(letters[i + 1])) {
          const sw = letters.slice();
          [sw[i], sw[i + 1]] = [sw[i + 1], sw[i]];
          add(sw.join(''));
        }
      }
      for (let i = 0; i < letters.length && candidates.size < 3; i++) {
        if (/[bcdfglmnprst]/i.test(letters[i])) {
          add(letters.slice(0, i + 1).join('') + letters.slice(i).join(''));
        }
      }
      for (let i = letters.length - 1; i >= 0 && candidates.size < 3; i--) {
        if (letters.length > 1 && isLetter(letters[i])) {
          add(letters.slice(0, i).join('') + letters.slice(i + 1).join(''));
        }
      }
      for (const tail of ['s', 'x', 'h', 'd', 'e']) {
        if (candidates.size >= 3) break;
        add(stem + tail);
      }
    }

    const distractors = Array.from(candidates).slice(0, 3);

    const all = [raw, ...distractors];
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [all[i], all[j]] = [all[j], all[i]];
    }
    return all;
  }

  const api = {
    stripAccent,
    isBaseVowel,
    extractEditableSlots,
    applyGoogleAccent,
    getGoogleAccentOptions,
    evaluateLetterFacile,
    evaluateWord,
    generateSpellingChoices,
    getWordPrefix,
    normalizeSpellingText: normalizeText,
    normalizeSpellingChar: normalizeChar,
    SPELLING_KEY_RE
  };

  if (typeof module === 'object' && module.exports) {
    exports.getWordPrefix = getWordPrefix;
    exports.normalizeSpellingText = normalizeText;
    exports.normalizeSpellingChar = normalizeChar;
    exports.SPELLING_KEY_RE = SPELLING_KEY_RE;
    exports.stripAccent = stripAccent;
    exports.isBaseVowel = isBaseVowel;
    exports.extractEditableSlots = extractEditableSlots;
    exports.applyGoogleAccent = applyGoogleAccent;
    exports.getGoogleAccentOptions = getGoogleAccentOptions;
    exports.evaluateLetterFacile = evaluateLetterFacile;
    exports.evaluateWord = evaluateWord;
    exports.generateSpellingChoices = generateSpellingChoices;
  }
  if (root) {
    Object.assign(root, api);
  }
})(
  typeof globalThis !== 'undefined'
    ? globalThis
    : typeof window !== 'undefined'
      ? window
      : this
);
