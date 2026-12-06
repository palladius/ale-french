// liste-courses-data.js — GHI #6 "La Liste des Courses" (Keyboard Fill-in-the-Blanks)
// Exports window.LISTE_COURSES_DATA (browser) and module.exports (Node / TDD).
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.LISTE_COURSES_DATA = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  const AUDIO_BASE = 'audio/fr-games/';

  function phraseToSlug(text) {
    return String(text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function getAudioPath(slugOrText) {
    const slug = /^[a-z0-9-]+$/.test(String(slugOrText || ''))
      ? String(slugOrText)
      : phraseToSlug(slugOrText);
    return `${AUDIO_BASE}${slug}.mp3`;
  }

  // Deterministic partial-blank generator for words without an explicit homework mask:
  // keeps article + first letter of the main word visible, blanks ~45-55% of interior letters.
  function autoMissingIndices(full, article) {
    const start = article ? (article.endsWith("'") ? article.length : article.length + 1) : 0;
    const indices = [];
    for (let i = start + 1; i < full.length; i++) {
      const ch = full[i];
      if (ch === ' ' || ch === "'" || ch === '-') continue;
      if (i === full.length - 1 && full.length - start > 4) continue;
      indices.push(i);
    }
    if (indices.length < 2) {
      // Fallback for very short words: blank last 2 non-space letters
      const all = [];
      for (let i = 0; i < full.length; i++) {
        if (full[i] !== ' ' && full[i] !== "'") all.push(i);
      }
      return all.slice(-2);
    }
    // Cap to at most 5 blanks so it stays fun for an 8-year-old
    return indices.slice(0, 5);
  }

  const CATEGORIES = [
    { id: 'courses', label: '🛒 La Liste des Courses', it: 'Cibo e spesa', color: '#ea580c' },
    { id: 'animaux', label: '🐾 Les Animaux', it: 'Gli animali', color: '#16a34a' },
    { id: 'ecole', label: '🎒 À l\'École', it: 'A scuola', color: '#2563eb' },
    { id: 'jours-mois', label: '📅 Jours & Mois', it: 'Giorni e mesi', color: '#7c3aed' }
  ];

  const RAW_WORDS = [
    // === 1. La Liste des Courses (16 items — includes ALL 6 exact homework gaps!) ===
    // Homework #1: "le p _ _ _ et" -> le poulet
    { full: 'le poulet', article: 'le', word: 'poulet', it: 'il pollo', emoji: '🍗', category: 'courses', missingIndices: [4, 5, 6] },
    // Homework #2: "les _ _ _ _ es" -> les frites
    { full: 'les frites', article: 'les', word: 'frites', it: 'le patatine fritte', emoji: '🍟', category: 'courses', missingIndices: [4, 5, 6, 7] },
    // Homework #3: "l _ fr _ _ s _" -> la fraise
    { full: 'la fraise', article: 'la', word: 'fraise', it: 'la fragola', emoji: '🍓', category: 'courses', missingIndices: [1, 5, 6, 8] },
    // Homework #4: "la p _ _ _ e de t _ _ _ _" -> la pomme de terre
    { full: 'la pomme de terre', article: 'la', word: 'pomme de terre', it: 'la patata', emoji: '🥔', category: 'courses', missingIndices: [4, 5, 6, 13, 14, 15, 16] },
    // Homework #5: "le _ _ _ ak" -> le steak
    { full: 'le steak', article: 'le', word: 'steak', it: 'la bistecca', emoji: '🥩', category: 'courses', missingIndices: [3, 4, 5] },
    // Homework #6: "l _ g _ t _ _ _" -> le gâteau
    { full: 'le gâteau', article: 'le', word: 'gâteau', it: 'la torta', emoji: '🎂', category: 'courses', missingIndices: [1, 4, 6, 7, 8] },
    // Rest of left-page homework vocabulary ("La nourriture")
    { full: 'la pizza', article: 'la', word: 'pizza', it: 'la pizza', emoji: '🍕', category: 'courses' },
    { full: 'le hamburger', article: 'le', word: 'hamburger', it: 'l\'hamburger', emoji: '🍔', category: 'courses' },
    { full: 'le sandwich', article: 'le', word: 'sandwich', it: 'il panino', emoji: '🥪', category: 'courses' },
    { full: 'la pomme', article: 'la', word: 'pomme', it: 'la mela', emoji: '🍎', category: 'courses' },
    { full: "l'orange", article: "l'", word: 'orange', it: 'l\'arancia', emoji: '🍊', category: 'courses' },
    { full: 'la salade', article: 'la', word: 'salade', it: 'l\'insalata', emoji: '🥗', category: 'courses' },
    { full: 'le poisson', article: 'le', word: 'poisson', it: 'il pesce', emoji: '🐟', category: 'courses' },
    { full: 'les pâtes', article: 'les', word: 'pâtes', it: 'la pasta', emoji: '🍝', category: 'courses' },
    { full: 'la glace', article: 'la', word: 'glace', it: 'il gelato', emoji: '🍨', category: 'courses' },
    { full: 'les petits pois', article: 'les', word: 'petits pois', it: 'i piselli', emoji: '🫛', category: 'courses', missingIndices: [5, 6, 7, 12, 13] },

    // === 2. Les Animaux (8 items) ===
    { full: 'le chat', article: 'le', word: 'chat', it: 'il gatto', emoji: '🐱', category: 'animaux', missingIndices: [4, 5] },
    { full: 'le chien', article: 'le', word: 'chien', it: 'il cane', emoji: '🐶', category: 'animaux' },
    { full: 'le lapin', article: 'le', word: 'lapin', it: 'il coniglio', emoji: '🐰', category: 'animaux' },
    { full: 'la tortue', article: 'la', word: 'tortue', it: 'la tartaruga', emoji: '🐢', category: 'animaux' },
    { full: 'le cheval', article: 'le', word: 'cheval', it: 'il cavallo', emoji: '🐴', category: 'animaux' },
    { full: "l'oiseau", article: "l'", word: 'oiseau', it: 'l\'uccello', emoji: '🐦', category: 'animaux' },
    { full: 'le renard', article: 'le', word: 'renard', it: 'la volpe', emoji: '🦊', category: 'animaux' },
    { full: 'le lion', article: 'le', word: 'lion', it: 'il leone', emoji: '🦁', category: 'animaux', missingIndices: [4, 5] },

    // === 3. À l'École (8 items) ===
    { full: 'le crayon', article: 'le', word: 'crayon', it: 'la matita', emoji: '✏️', category: 'ecole' },
    { full: 'le cahier', article: 'le', word: 'cahier', it: 'il quaderno', emoji: '📓', category: 'ecole' },
    { full: 'la gomme', article: 'la', word: 'gomme', it: 'la gomma', emoji: '🧽', category: 'ecole' },
    { full: 'le cartable', article: 'le', word: 'cartable', it: 'lo zaino', emoji: '🎒', category: 'ecole' },
    { full: 'la règle', article: 'la', word: 'règle', it: 'il righello', emoji: '📏', category: 'ecole' },
    { full: 'le tableau', article: 'le', word: 'tableau', it: 'la lavagna', emoji: '🏫', category: 'ecole' },
    { full: 'la chaise', article: 'la', word: 'chaise', it: 'la sedia', emoji: '🪑', category: 'ecole' },
    { full: 'le livre', article: 'le', word: 'livre', it: 'il libro', emoji: '📖', category: 'ecole' },

    // === 4. Jours & Mois (8 items) ===
    { full: 'lundi', article: '', word: 'lundi', it: 'lunedì', emoji: '📅', category: 'jours-mois' },
    { full: 'mardi', article: '', word: 'mardi', it: 'martedì', emoji: '📅', category: 'jours-mois' },
    { full: 'mercredi', article: '', word: 'mercredi', it: 'mercoledì', emoji: '📅', category: 'jours-mois' },
    { full: 'vendredi', article: '', word: 'vendredi', it: 'venerdì', emoji: '📅', category: 'jours-mois' },
    { full: 'dimanche', article: '', word: 'dimanche', it: 'domenica', emoji: '☀️', category: 'jours-mois' },
    { full: 'janvier', article: '', word: 'janvier', it: 'gennaio', emoji: '❄️', category: 'jours-mois' },
    { full: 'juillet', article: '', word: 'juillet', it: 'luglio', emoji: '🏖️', category: 'jours-mois' },
    { full: 'octobre', article: '', word: 'octobre', it: 'ottobre', emoji: '🍂', category: 'jours-mois' }
  ];

  const WORDS = RAW_WORDS.map((w) => {
    const missingIndices = Array.isArray(w.missingIndices)
      ? w.missingIndices
      : autoMissingIndices(w.full, w.article);
    const audioSlug = w.audioSlug || phraseToSlug(w.full);
    return {
      ...w,
      missingIndices,
      audioSlug
    };
  });

  function buildMaskedWord(item) {
    const missingSet = new Set(item.missingIndices || []);
    return item.full.split('').map((ch, idx) => (missingSet.has(idx) ? '_' : ch)).join('');
  }

  return {
    AUDIO_BASE,
    CATEGORIES,
    WORDS,
    phraseToSlug,
    getAudioPath,
    buildMaskedWord
  };
});
