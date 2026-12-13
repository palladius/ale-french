// liste-courses-data.js — Multilingual Keyboard Fill-in-the-Blanks (FR · DE · IT · EN)
// Backwards-compatible with GHI #6 (WORDS, CATEGORIES, AUDIO_BASE) + 4-language cross-pollination.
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
  const AUDIO_DIRS = {
    fr: 'audio/fr-games/',
    de: 'audio/de/games/',
    it: 'audio/it/games/',
    en: 'audio/en/games/'
  };

  function phraseToSlug(text) {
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

  function getAudioPath(slugOrText, lang = 'fr') {
    const dir = AUDIO_DIRS[lang] || AUDIO_BASE;
    const slug = /^[a-z0-9-]+$/.test(String(slugOrText || ''))
      ? String(slugOrText)
      : phraseToSlug(slugOrText);
    return `${dir}${slug}.mp3`;
  }

  function autoMissingIndices(full, article) {
    const start = article ? (article.endsWith("'") ? article.length : article.length + 1) : 0;
    const indices = [];
    for (let i = start + 1; i < full.length; i++) {
      const ch = full[i];
      if (ch === ' ' || ch === "'" || ch === '-') continue;
      if (i === full.length - 1 && full.length - start > 4) continue;
      indices.push(i);
    }
    let picked;
    if (indices.length < 2) {
      const all = [];
      for (let i = 0; i < full.length; i++) {
        if (full[i] !== ' ' && full[i] !== "'") all.push(i);
      }
      picked = all.slice(-2);
    } else {
      picked = indices.slice(0, 5);
    }
    // C-05: an accent / umlaut / ß is the hard part of the word, so it must ALWAYS be one of the blanks
    // (otherwise "lunedì" became "l____ì" and the "Accenti" category never tested the accent).
    const accentIdx = [];
    for (let i = start; i < full.length; i++) {
      if (/[^\x00-\x7f]/.test(full[i])) accentIdx.push(i);
    }
    if (accentIdx.length && !accentIdx.some((i) => picked.includes(i))) {
      const target = accentIdx[0];
      // keep the blanks contiguous: drop the blank farthest from the accent, then add the accent
      if (picked.length >= 5) {
        let far = 0;
        for (let k = 1; k < picked.length; k++) {
          if (Math.abs(picked[k] - target) > Math.abs(picked[far] - target)) far = k;
        }
        picked.splice(far, 1);
      }
      picked.push(target);
      picked.sort((a, b) => a - b);
    }
    return picked;
  }

  const LANG_CONFIGS = {
    fr: {
      lang: 'fr',
      flag: '🇫🇷',
      titleIt: '🛒 La Liste des Courses (Tastiera FR)',
      titleEn: '🛒 La Liste des Courses (French Keyboard)',
      backHref: 'index.html?lang=fr',
      accents: ['é', 'è', 'ê', 'à', 'â', 'ç', 'ô', 'û'],
      examMode: 'french-liste-courses',
      categories: [
        { id: 'courses', label: '🛒 La Liste des Courses', it: 'Cibo e spesa', en: 'Shopping list', color: '#ea580c' },
        { id: 'animaux', label: '🐾 Les Animaux', it: 'Gli animali', en: 'Animals', color: '#16a34a' },
        { id: 'ecole', label: "🎒 À l'École", it: 'A scuola', en: 'At school', color: '#2563eb' },
        { id: 'jours-mois', label: '📅 Jours & Mois', it: 'Giorni e mesi', en: 'Days & months', color: '#7c3aed' }
      ]
    },
    de: {
      lang: 'de',
      flag: '🇩🇪',
      titleIt: '⌨️ Lückenwörter (Tastiera DE)',
      titleEn: '⌨️ Lückenwörter (German Fill-in-the-Blanks)',
      backHref: 'index.html?lang=de',
      accents: ['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'],
      examMode: 'german-luecken',
      categories: [
        { id: 'essen', label: '🍎 Essen & Trinken', it: 'Cibo e bevande', en: 'Food & drinks', color: '#ea580c' },
        { id: 'tiere', label: '🐾 Tiere', it: 'Animali', en: 'Animals', color: '#16a34a' },
        { id: 'schule', label: '🎒 Schule', it: 'Scuola', en: 'School', color: '#2563eb' },
        { id: 'tage', label: '📅 Tage & Natur', it: 'Giorni e natura', en: 'Days & nature', color: '#7c3aed' }
      ]
    },
    it: {
      lang: 'it',
      flag: '🇮🇹',
      titleIt: '⌨️ Parole coi Buchi (Ortografia IT)',
      titleEn: '⌨️ Italian Spelling Gaps (Doppie & Accenti)',
      backHref: 'index.html?lang=it',
      accents: ['à', 'è', 'é', 'ì', 'ò', 'ù', "'"],
      examMode: 'italian-parole-buchi',
      categories: [
        { id: 'doppie', label: '✨ Doppie', it: 'Consonanti doppie', en: 'Double letters', color: '#dc2626' },
        { id: 'accenti', label: '📅 Giorni & Accenti', it: 'Giorni con accento', en: 'Days & accents', color: '#7c3aed' },
        { id: 'suoni', label: '🔤 GN · GL · SC · CH', it: 'Suoni difficili', en: 'Tricky sounds', color: '#059669' },
        { id: 'cibo', label: '🍓 Cibo & Casa', it: 'Cibo e casa', en: 'Food & home', color: '#ea580c' }
      ]
    },
    en: {
      lang: 'en',
      flag: '🇬🇧',
      titleIt: '⌨️ English Spelling Gaps (Tastiera EN)',
      titleEn: '⌨️ English Spelling Gaps (Tricky Words)',
      backHref: 'index.html?lang=en',
      accents: ["'", '-'],
      examMode: 'english-spelling',
      categories: [
        { id: 'animals', label: '🐾 Animals', it: 'Animali', en: 'Animals', color: '#16a34a' },
        { id: 'food', label: '🍓 Food', it: 'Cibo', en: 'Food', color: '#ea580c' },
        { id: 'school', label: '🎒 School', it: 'Scuola', en: 'School', color: '#2563eb' },
        { id: 'days', label: '📅 Days & Nature', it: 'Giorni e natura', en: 'Days & nature', color: '#7c3aed' }
      ]
    }
  };

  const RAW_FR = [
    // === 1. La Liste des Courses (16 items — includes ALL 6 exact homework gaps!) ===
    { full: 'le poulet', article: 'le', word: 'poulet', it: 'il pollo', en: 'the chicken', emoji: '🍗', category: 'courses', missingIndices: [4, 5, 6] },
    { full: 'les frites', article: 'les', word: 'frites', it: 'bastoncini di patate dorati', en: 'crispy golden potato sticks', emoji: '🍟', category: 'courses', missingIndices: [4, 5, 6, 7] },
    { full: 'la fraise', article: 'la', word: 'fraise', it: 'la fragola', en: 'the strawberry', emoji: '🍓', category: 'courses', missingIndices: [1, 5, 6, 8] },
    { full: 'la pomme de terre', article: 'la', word: 'pomme de terre', it: 'la patata', en: 'the potato', emoji: '🥔', category: 'courses', missingIndices: [4, 5, 6, 13, 14, 15, 16] },
    { full: 'le steak', article: 'le', word: 'steak', it: 'la bistecca', en: 'grilled beef cutlet', emoji: '🥩', category: 'courses', missingIndices: [3, 4, 5] },
    { full: 'le gâteau', article: 'le', word: 'gâteau', it: 'la torta', en: 'the birthday cake', emoji: '🎂', category: 'courses', missingIndices: [1, 4, 6, 7, 8] },
    { full: 'la pizza', article: 'la', word: 'pizza', it: 'focaccia tonda con pomodoro', en: 'round tomato & cheese pie', emoji: '🍕', category: 'courses' },
    { full: 'le hamburger', article: 'le', word: 'hamburger', it: 'panino caldo con polpetta', en: 'hot grilled beef bun', emoji: '🍔', category: 'courses' },
    { full: 'le sandwich', article: 'le', word: 'sandwich', it: 'il panino imbottito', en: 'filled bread slices', emoji: '🥪', category: 'courses' },
    { full: 'la pomme', article: 'la', word: 'pomme', it: 'la mela', en: 'the red apple', emoji: '🍎', category: 'courses' },
    { full: "l'orange", article: "l'", word: 'orange', it: "l'arancia", en: 'sweet round citrus fruit', emoji: '🍊', category: 'courses' },
    { full: 'la salade', article: 'la', word: 'salade', it: "l'insalata", en: 'fresh green lettuce bowl', emoji: '🥗', category: 'courses' },
    { full: 'le poisson', article: 'le', word: 'poisson', it: 'il pesce', en: 'the swimming fish', emoji: '🐟', category: 'courses' },
    { full: 'les pâtes', article: 'les', word: 'pâtes', it: 'la pasta', en: 'boiled noodles / macaroni', emoji: '🍝', category: 'courses' },
    { full: 'la glace', article: 'la', word: 'glace', it: 'il gelato', en: 'cold frozen cone', emoji: '🍨', category: 'courses' },
    { full: 'les petits pois', article: 'les', word: 'petits pois', it: 'i piselli', en: 'little green peas', emoji: '🫛', category: 'courses', missingIndices: [5, 6, 7, 12, 13] },

    // === 2. Les Animaux (8 items) ===
    { full: 'le chat', article: 'le', word: 'chat', it: 'il gatto', en: 'the purring cat', emoji: '🐱', category: 'animaux', missingIndices: [4, 5] },
    { full: 'le chien', article: 'le', word: 'chien', it: 'il cane', en: 'the barking dog', emoji: '🐶', category: 'animaux' },
    { full: 'le lapin', article: 'le', word: 'lapin', it: 'il coniglio', en: 'the hopping rabbit', emoji: '🐰', category: 'animaux' },
    { full: 'la tortue', article: 'la', word: 'tortue', it: 'la tartaruga', en: 'slow shelled reptile', emoji: '🐢', category: 'animaux' },
    { full: 'le cheval', article: 'le', word: 'cheval', it: 'il cavallo', en: 'the galloping horse', emoji: '🐴', category: 'animaux' },
    { full: "l'oiseau", article: "l'", word: 'oiseau', it: "l'uccello", en: 'the singing bird', emoji: '🐦', category: 'animaux' },
    { full: 'le renard', article: 'le', word: 'renard', it: 'la volpe', en: 'the clever fox', emoji: '🦊', category: 'animaux' },
    { full: 'le lion', article: 'le', word: 'lion', it: 're della savana', en: 'king of the savannah', emoji: '🦁', category: 'animaux', missingIndices: [4, 5] },

    // === 3. À l'École (8 items) ===
    { full: 'le crayon', article: 'le', word: 'crayon', it: 'la matita', en: 'the wooden pencil', emoji: '✏️', category: 'ecole' },
    { full: 'le cahier', article: 'le', word: 'cahier', it: 'il quaderno', en: 'the exercise notebook', emoji: '📓', category: 'ecole' },
    { full: 'la gomme', article: 'la', word: 'gomme', it: 'cancella i segni della matita', en: 'the pencil eraser', emoji: '🧽', category: 'ecole' },
    { full: 'le cartable', article: 'le', word: 'cartable', it: 'lo zaino', en: 'the school backpack', emoji: '🎒', category: 'ecole' },
    { full: 'la règle', article: 'la', word: 'règle', it: 'il righello', en: 'the measuring ruler', emoji: '📏', category: 'ecole' },
    { full: 'le tableau', article: 'le', word: 'tableau', it: 'la lavagna', en: 'the classroom blackboard', emoji: '🧑‍🏫', category: 'ecole' },
    { full: 'la chaise', article: 'la', word: 'chaise', it: 'la sedia', en: 'seat with four legs', emoji: '🪑', category: 'ecole' },
    { full: 'le livre', article: 'le', word: 'livre', it: 'pagine piene di storie', en: 'the story book', emoji: '📖', category: 'ecole' },

    // === 4. Jours & Mois (8 items) ===
    { full: 'lundi', article: '', word: 'lundi', it: '1° giorno della settimana', en: 'Monday', emoji: '📅', category: 'jours-mois' },
    { full: 'mardi', article: '', word: 'mardi', it: '2° giorno della settimana', en: 'Tuesday', emoji: '📅', category: 'jours-mois' },
    { full: 'mercredi', article: '', word: 'mercredi', it: '3° giorno della settimana', en: 'Wednesday', emoji: '📅', category: 'jours-mois' },
    { full: 'vendredi', article: '', word: 'vendredi', it: '5° giorno della settimana', en: 'Friday', emoji: '📅', category: 'jours-mois' },
    { full: 'dimanche', article: '', word: 'dimanche', it: 'domenica', en: 'Sunday', emoji: '☀️', category: 'jours-mois' },
    { full: 'janvier', article: '', word: 'janvier', it: 'gennaio', en: 'January', emoji: '❄️', category: 'jours-mois' },
    { full: 'juillet', article: '', word: 'juillet', it: 'luglio', en: 'July', emoji: '🏖️', category: 'jours-mois' },
    { full: 'octobre', article: '', word: 'octobre', it: '10° mese (zucche)', en: '10th month (pumpkins)', emoji: '🍂', category: 'jours-mois' }
  ];

  const RAW_DE = [
    // Essen (6)
    { full: 'der Apfel', article: 'der', word: 'Apfel', it: 'la mela', en: 'the red apple', emoji: '🍎', category: 'essen' },
    { full: 'die Erdbeere', article: 'die', word: 'Erdbeere', it: 'la fragola', en: 'the strawberry', emoji: '🍓', category: 'essen' },
    { full: 'der Käse', article: 'der', word: 'Käse', it: 'il formaggio', en: 'the yellow cheese', emoji: '🧀', category: 'essen' },
    { full: 'das Brot', article: 'das', word: 'Brot', it: 'il pane', en: 'the loaf of bread', emoji: '🍞', category: 'essen' },
    { full: 'die Kartoffel', article: 'die', word: 'Kartoffel', it: 'la patata', en: 'the potato', emoji: '🥔', category: 'essen' },
    { full: 'der Kuchen', article: 'der', word: 'Kuchen', it: 'la torta', en: 'the sweet cake', emoji: '🎂', category: 'essen' },
    // Tiere (6)
    { full: 'der Löwe', article: 'der', word: 'Löwe', it: 're della savana', en: 'the wild lion', emoji: '🦁', category: 'tiere' },
    { full: 'die Katze', article: 'die', word: 'Katze', it: 'il gatto', en: 'the purring cat', emoji: '🐱', category: 'tiere' },
    { full: 'der Hund', article: 'der', word: 'Hund', it: 'il cane', en: 'the friendly dog', emoji: '🐶', category: 'tiere' },
    { full: 'die Schildkröte', article: 'die', word: 'Schildkröte', it: 'la tartaruga', en: 'the slow turtle', emoji: '🐢', category: 'tiere' },
    { full: 'der Schmetterling', article: 'der', word: 'Schmetterling', it: 'la farfalla', en: 'the colorful butterfly', emoji: '🦋', category: 'tiere' },
    { full: 'das Pferd', article: 'das', word: 'Pferd', it: 'il cavallo', en: 'the fast horse', emoji: '🐴', category: 'tiere' },
    // Schule (6)
    { full: 'der Bleistift', article: 'der', word: 'Bleistift', it: 'la matita', en: 'the wooden pencil', emoji: '✏️', category: 'schule' },
    { full: 'das Heft', article: 'das', word: 'Heft', it: 'il quaderno', en: 'the exercise notebook', emoji: '📓', category: 'schule' },
    { full: 'die Schule', article: 'die', word: 'Schule', it: 'la scuola', en: 'the primary school', emoji: '🏫', category: 'schule' },
    { full: 'der Stuhl', article: 'der', word: 'Stuhl', it: 'la sedia', en: 'the wooden chair', emoji: '🪑', category: 'schule' },
    { full: 'das Buch', article: 'das', word: 'Buch', it: 'il libro', en: 'the story book', emoji: '📖', category: 'schule' },
    { full: 'die Schere', article: 'die', word: 'Schere', it: 'le forbici', en: 'the paper scissors', emoji: '✂️', category: 'schule' },
    // Tage & Natur (6)
    { full: 'Montag', article: '', word: 'Montag', it: 'lunedì', en: '1st day of the week', emoji: '📅', category: 'tage' },
    { full: 'Dienstag', article: '', word: 'Dienstag', it: 'martedì', en: 'Tuesday', emoji: '📅', category: 'tage' },
    { full: 'Mittwoch', article: '', word: 'Mittwoch', it: 'mercoledì', en: 'Wednesday', emoji: '📅', category: 'tage' },
    { full: 'Freitag', article: '', word: 'Freitag', it: 'venerdì', en: 'Friday', emoji: '📅', category: 'tage' },
    { full: 'Sonntag', article: '', word: 'Sonntag', it: 'domenica', en: 'Sunday', emoji: '☀️', category: 'tage' },
    { full: 'die Straße', article: 'die', word: 'Straße', it: 'la strada', en: 'the city street', emoji: '🛣️', category: 'tage' }
  ];

  const RAW_IT = [
    // Doppie (6)
    { full: 'la farfalla', article: 'la', word: 'farfalla', it: 'insetto colorato con ali', en: 'the colorful butterfly', emoji: '🦋', category: 'doppie' },
    { full: 'il cappello', article: 'il', word: 'cappello', it: 'si mette in testa', en: 'the top hat', emoji: '🎩', category: 'doppie' },
    { full: 'il cavallo', article: 'il', word: 'cavallo', it: 'animale che galoppa', en: 'the galloping horse', emoji: '🐴', category: 'doppie' },
    { full: 'la stella', article: 'la', word: 'stella', it: 'brilla nel cielo di notte', en: 'the shining star', emoji: '⭐', category: 'doppie' },
    { full: 'il gatto', article: 'il', word: 'gatto', it: 'animale che fa miao', en: 'the purring cat', emoji: '🐱', category: 'doppie' },
    { full: 'la pioggia', article: 'la', word: 'pioggia', it: 'acqua che cade dalle nuvole', en: 'the falling rain', emoji: '🌧️', category: 'doppie' },
    // Giorni & Accenti (6)
    { full: 'lunedì', article: '', word: 'lunedì', it: 'primo giorno di scuola', en: 'Monday', emoji: '📅', category: 'accenti' },
    { full: 'martedì', article: '', word: 'martedì', it: 'secondo giorno della settimana', en: 'Tuesday', emoji: '📅', category: 'accenti' },
    { full: 'mercoledì', article: '', word: 'mercoledì', it: 'giorno a metà settimana', en: 'Wednesday', emoji: '📅', category: 'accenti' },
    { full: 'giovedì', article: '', word: 'giovedì', it: 'quarto giorno della settimana', en: 'Thursday', emoji: '📅', category: 'accenti' },
    { full: 'venerdì', article: '', word: 'venerdì', it: 'ultimo giorno di scuola', en: 'Friday', emoji: '📅', category: 'accenti' },
    { full: 'la città', article: 'la', word: 'città', it: 'grande centro abitato', en: 'big town full of houses', emoji: '🏙️', category: 'accenti' },
    // Suoni GN/GL/SC/CH (6)
    { full: 'la foglia', article: 'la', word: 'foglia', it: 'cresce sui rami degli alberi', en: 'the green tree leaf', emoji: '🍃', category: 'suoni' },
    { full: 'il coniglio', article: 'il', word: 'coniglio', it: 'animale con orecchie lunghe', en: 'the fluffy rabbit', emoji: '🐰', category: 'suoni' },
    { full: 'la montagna', article: 'la', word: 'montagna', it: 'cima molto alta con la neve', en: 'very high snowy peak', emoji: '🏔️', category: 'suoni' },
    { full: 'il pesce', article: 'il', word: 'pesce', it: 'nuota nel mare', en: 'the swimming fish', emoji: '🐟', category: 'suoni' },
    { full: 'la chiave', article: 'la', word: 'chiave', it: 'apre la porta di casa', en: 'the golden key', emoji: '🔑', category: 'suoni' },
    { full: 'lo scoiattolo', article: 'lo', word: 'scoiattolo', it: 'mangia noci sugli alberi', en: 'the bushy squirrel', emoji: '🐿️', category: 'suoni' },
    // Cibo & Casa (6)
    { full: 'la fragola', article: 'la', word: 'fragola', it: 'frutto rosso dolce', en: 'the red strawberry', emoji: '🍓', category: 'cibo' },
    { full: 'il formaggio', article: 'il', word: 'formaggio', it: 'si fa con il latte', en: 'the yellow cheese', emoji: '🧀', category: 'cibo' },
    { full: 'il cucchiaio', article: 'il', word: 'cucchiaio', it: 'posata per la minestra', en: 'the soup spoon', emoji: '🥄', category: 'cibo' },
    { full: 'lo zaino', article: 'lo', word: 'zaino', it: 'borsa per i libri di scuola', en: 'the school backpack', emoji: '🎒', category: 'cibo' },
    { full: 'la finestra', article: 'la', word: 'finestra', it: 'si apre per far entrare aria', en: 'the glass window', emoji: '🪟', category: 'cibo' },
    { full: 'il quaderno', article: 'il', word: 'quaderno', it: 'fogli dove si scrivono i compiti', en: 'the school notebook', emoji: '📓', category: 'cibo' }
  ];

  const RAW_EN = [
    // Animals (6)
    { full: 'butterfly', article: '', word: 'butterfly', it: 'la farfalla', en: 'colorful winged insect', emoji: '🦋', category: 'animals' },
    { full: 'squirrel', article: '', word: 'squirrel', it: 'lo scoiattolo', en: 'nut-eating forest rodent', emoji: '🐿️', category: 'animals' },
    { full: 'hedgehog', article: '', word: 'hedgehog', it: 'il riccio', en: 'spiky little mammal', emoji: '🦔', category: 'animals' },
    { full: 'elephant', article: '', word: 'elephant', it: 'grande animale grigio con la proboscide', en: 'giant grey trunk mammal', emoji: '🐘', category: 'animals' },
    { full: 'dolphin', article: '', word: 'dolphin', it: 'il delfino', en: 'clever ocean swimmer', emoji: '🐬', category: 'animals' },
    { full: 'turtle', article: '', word: 'turtle', it: 'la tartaruga', en: 'slow shelled reptile', emoji: '🐢', category: 'animals' },
    // Food (6)
    { full: 'strawberry', article: '', word: 'strawberry', it: 'la fragola', en: 'sweet red summer berry', emoji: '🍓', category: 'food' },
    { full: 'chocolate', article: '', word: 'chocolate', it: 'dolce marrone al cacao', en: 'sweet brown cocoa bar', emoji: '🍫', category: 'food' },
    { full: 'breakfast', article: '', word: 'breakfast', it: 'la colazione', en: 'first morning meal', emoji: '🥐', category: 'food' },
    { full: 'sandwich', article: '', word: 'sandwich', it: 'il panino', en: 'bread with tasty filling', emoji: '🥪', category: 'food' },
    { full: 'cheese', article: '', word: 'cheese', it: 'il formaggio', en: 'yellow dairy slice', emoji: '🧀', category: 'food' },
    { full: 'biscuit', article: '', word: 'biscuit', it: 'dolcetto croccante', en: 'crunchy sweet treat', emoji: '🍪', category: 'food' },
    // School (6)
    { full: 'backpack', article: '', word: 'backpack', it: 'lo zaino', en: 'bag worn on shoulders', emoji: '🎒', category: 'school' },
    { full: 'notebook', article: '', word: 'notebook', it: 'il quaderno', en: 'lined pages for writing', emoji: '📓', category: 'school' },
    { full: 'teacher', article: '', word: 'teacher', it: 'la maestra', en: 'person who leads class', emoji: '👩‍🏫', category: 'school' },
    { full: 'library', article: '', word: 'library', it: 'la biblioteca', en: 'quiet room full of books', emoji: '📚', category: 'school' },
    { full: 'scissors', article: '', word: 'scissors', it: 'le forbici', en: 'tool for cutting paper', emoji: '✂️', category: 'school' },
    { full: 'pencil', article: '', word: 'pencil', it: 'la matita', en: 'wooden writing tool', emoji: '✏️', category: 'school' },
    // Days & Nature (6)
    { full: 'Wednesday', article: '', word: 'Wednesday', it: 'mercoledì', en: 'middle day of the week', emoji: '📅', category: 'days' },
    { full: 'Thursday', article: '', word: 'Thursday', it: 'giovedì', en: 'day before Friday', emoji: '📅', category: 'days' },
    { full: 'February', article: '', word: 'February', it: 'febbraio', en: 'shortest winter month', emoji: '❄️', category: 'days' },
    { full: 'mountain', article: '', word: 'mountain', it: 'cima altissima con la neve', en: 'very high snowy peak', emoji: '🏔️', category: 'days' },
    { full: 'rainbow', article: '', word: 'rainbow', it: "l'arcobaleno", en: 'seven colorful sky stripes', emoji: '🌈', category: 'days' },
    { full: 'sunflower', article: '', word: 'sunflower', it: 'il girasole', en: 'tall bright yellow bloom', emoji: '🌻', category: 'days' }
  ];

  function hydrateWords(rawList, lang) {
    return rawList.map((w) => {
      const missingIndices = Array.isArray(w.missingIndices)
        ? w.missingIndices
        : autoMissingIndices(w.full, w.article);
      const audioSlug = w.audioSlug || phraseToSlug(w.full);
      return { ...w, lang, missingIndices, audioSlug };
    });
  }

  const WORDS_BY_LANG = {
    fr: hydrateWords(RAW_FR, 'fr'),
    de: hydrateWords(RAW_DE, 'de'),
    it: hydrateWords(RAW_IT, 'it'),
    en: hydrateWords(RAW_EN, 'en')
  };

  const WORDS = WORDS_BY_LANG.fr;
  const CATEGORIES = LANG_CONFIGS.fr.categories;

  function getWordsByLang(lang = 'fr') {
    return WORDS_BY_LANG[lang] || WORDS_BY_LANG.fr;
  }

  function getCategoriesByLang(lang = 'fr') {
    const cfg = LANG_CONFIGS[lang] || LANG_CONFIGS.fr;
    return cfg.categories;
  }

  function getAllAudioEntries() {
    const out = [];
    for (const lang of ['fr', 'de', 'it', 'en']) {
      for (const w of WORDS_BY_LANG[lang]) {
        out.push({ lang, text: w.full, slug: w.audioSlug, path: getAudioPath(w.audioSlug, lang) });
      }
    }
    return out;
  }

  function buildMaskedWord(item) {
    const missingSet = new Set(item.missingIndices || []);
    return item.full.split('').map((ch, idx) => (missingSet.has(idx) ? '_' : ch)).join('');
  }

  return {
    AUDIO_BASE,
    AUDIO_DIRS,
    LANG_CONFIGS,
    CATEGORIES,
    WORDS,
    WORDS_BY_LANG,
    phraseToSlug,
    getAudioPath,
    getWordsByLang,
    getCategoriesByLang,
    getAllAudioEntries,
    buildMaskedWord
  };
});
