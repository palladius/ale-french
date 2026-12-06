// mots-caches-data.js — 4-Language Word-Search Packs (FR, DE, IT, EN) with Anti-Self-Spoiler IT/EN hints
(function (root) {
  const AUDIO_DIRS = {
    fr: 'audio/fr-games',
    de: 'audio/de/games',
    it: 'audio/it/games',
    en: 'audio/en/games'
  };

  function phraseToSlug(text) {
    return String(text || '')
      .trim()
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
    const dir = AUDIO_DIRS[lang] || AUDIO_DIRS.fr;
    const slug = phraseToSlug(slugOrText);
    return `${dir}/${slug}.mp3`;
  }

  function makeWord(display, it, en, emoji, extra = {}) {
    const normalized = String(display || '')
      .trim()
      .replace(/œ/gi, 'OE')
      .replace(/æ/gi, 'AE')
      .replace(/ß/g, 'SS')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z]/g, '')
      .toUpperCase();
    return {
      word: normalized,
      display,
      it,
      en,
      emoji,
      audioSlug: phraseToSlug(display),
      ...extra
    };
  }

  const PACKS = [
    // ===================== FRENCH (FR) — 3 packs, 45 words =====================
    {
      id: 'fr-jours-mois',
      lang: 'fr',
      title: 'Jours & Mois',
      titleEn: 'Days & Months',
      subtitle: 'I 7 giorni e i 12 mesi (Compiti di Ale!)',
      subtitleEn: 'All 7 days & 12 months in French (Ale’s homework!)',
      badge: 'Compiti Ale',
      badgeEn: 'Ale’s Homework',
      emoji: '📅',
      accentColor: '#2563eb',
      defaultCount: 8,
      words: [
        makeWord('lundi', 'lunedì', 'Monday', '🌙', { homework: true }),
        makeWord('mardi', 'martedì', 'Tuesday', '🔥', { homework: true }),
        makeWord('mercredi', 'mercoledì', 'Wednesday', '🌿'),
        makeWord('jeudi', 'giovedì', 'Thursday', '⚡', { homework: true }),
        makeWord('vendredi', 'venerdì', 'Friday', '🎉', { homework: true }),
        makeWord('samedi', 'sabato', 'Saturday', '🎈'),
        makeWord('dimanche', 'domenica', 'Sunday', '☀️', { homework: true }),
        makeWord('janvier', 'gennaio', 'January', '⛄', { homework: true }),
        makeWord('février', 'febbraio', 'February', '❄️'),
        makeWord('mars', 'marzo', 'March', '🌱', { homework: true }),
        makeWord('avril', 'aprile', 'April', '🌷'),
        makeWord('mai', 'maggio', 'May', '🌼'),
        makeWord('juin', 'giugno', 'June', '🍓', { homework: true }),
        makeWord('juillet', 'luglio', 'July', '🏖️', { homework: true }),
        makeWord('août', 'agosto', 'August', '🌻'),
        makeWord('septembre', 'settembre', 'September', '🎒'),
        makeWord('octobre', 'ottobre', 'October', '🎃', { homework: true }),
        makeWord('novembre', '11° mese (autunno)', 'November', '🍂'),
        makeWord('décembre', 'dicembre', 'December', '🎄')
      ]
    },
    {
      id: 'fr-courses',
      lang: 'fr',
      title: 'La Liste des Courses',
      titleEn: 'Grocery List',
      subtitle: 'Cibo e spesa in francese',
      subtitleEn: 'French food & grocery vocabulary',
      badge: 'Cibo FR',
      badgeEn: 'FR Food',
      emoji: '🛒',
      accentColor: '#059669',
      defaultCount: 8,
      words: [
        makeWord('poulet', 'pollo', 'chicken', '🍗'),
        makeWord('steak', 'bistecca', 'grilled beef', '🥩'),
        makeWord('pomme', 'mela', 'apple', '🍎'),
        makeWord('fromage', 'formaggio', 'cheese', '🧀'),
        makeWord('pain', 'pane', 'bread', '🥖'),
        makeWord('lait', 'latte', 'milk', '🥛'),
        makeWord('beurre', 'burro', 'butter', '🧈'),
        makeWord('tomate', 'pomodoro', 'tomato', '🍅'),
        makeWord('carotte', 'carota', 'carrot', '🥕'),
        makeWord('banane', 'banana', 'yellow fruit', '🍌'),
        makeWord('orange', 'arancia', 'sweet citrus', '🍊'),
        makeWord('sucre', 'zucchero', 'sugar', '🍬'),
        makeWord('riz', 'riso', 'rice', '🍚'),
        makeWord('pâtes', 'pasta', 'noodles', '🍝')
      ]
    },
    {
      id: 'fr-ecole-verbes',
      lang: 'fr',
      title: 'École & Verbes',
      titleEn: 'School & Verbs',
      subtitle: 'Oggetti scolastici e verbi di base',
      subtitleEn: 'Classroom items & everyday French verbs',
      badge: 'Scuola FR',
      badgeEn: 'FR School',
      emoji: '🎒',
      accentColor: '#7c3aed',
      defaultCount: 8,
      words: [
        makeWord('crayon', 'matita', 'pencil', '✏️'),
        makeWord('cahier', 'quaderno', 'notebook', '📓'),
        makeWord('table', 'tavolo', 'classroom desk', '🪑'),
        makeWord('chaise', 'sedia', 'chair', '💺'),
        makeWord('gomme', 'gomma', 'eraser', '🧽'),
        makeWord('livre', 'libro', 'book', '📚'),
        makeWord('stylo', 'penna', 'pen', '🖊️'),
        makeWord('colle', 'colla', 'glue', '🧴'),
        makeWord('chanter', 'cantare', 'to sing', '🎤'),
        makeWord('manger', 'mangiare', 'to eat', '🍽️'),
        makeWord('lire', 'leggere', 'to read', '📖'),
        makeWord('courir', 'correre', 'to run', '🏃')
      ]
    },

    // ===================== GERMAN (DE) — 2 packs, 35 words =====================
    {
      id: 'de-tiere-schule',
      lang: 'de',
      title: 'Tiere & Schule',
      titleEn: 'Animals & School',
      subtitle: 'Animali, natura e scuola in tedesco',
      subtitleEn: 'German animals, nature & school words',
      badge: 'Suchsel DE',
      badgeEn: 'DE Search',
      emoji: '🦉',
      accentColor: '#ea580c',
      defaultCount: 8,
      words: [
        makeWord('Drache', 'drago', 'dragon', '🐉'),
        makeWord('Eule', 'gufo', 'owl', '🦉'),
        makeWord('Pferd', 'cavallo', 'horse', '🐴'),
        makeWord('Maus', 'topo', 'mouse', '🐭'),
        makeWord('Apfel', 'mela', 'apple', '🍎'),
        makeWord('Baum', 'albero', 'tree', '🌳'),
        makeWord('Stern', 'stella', 'star', '⭐'),
        makeWord('Schule', 'scuola', 'school', '🏫'),
        makeWord('Tiger', 'tigre', 'striped big cat', '🐯'),
        makeWord('Igel', 'riccio', 'hedgehog', '🦔'),
        makeWord('Hund', 'cane', 'dog', '🐶'),
        makeWord('Katze', 'gatto', 'cat', '🐱'),
        makeWord('Vogel', 'uccello', 'bird', '🐦'),
        makeWord('Fisch', 'pesce', 'fish', '🐟'),
        makeWord('Buch', 'libro', 'book', '📚'),
        makeWord('Stift', 'matita', 'pencil', '✏️')
      ]
    },
    {
      id: 'de-tage-monate',
      lang: 'de',
      title: 'Tage & Monate',
      titleEn: 'Days & Months',
      subtitle: 'I 7 giorni e i 12 mesi in tedesco',
      subtitleEn: 'All 7 days & 12 months in German',
      badge: 'Kalender DE',
      badgeEn: 'DE Calendar',
      emoji: '📆',
      accentColor: '#d97706',
      defaultCount: 8,
      words: [
        makeWord('Montag', 'lunedì', 'Monday', '🌙'),
        makeWord('Dienstag', 'martedì', 'Tuesday', '🔥'),
        makeWord('Mittwoch', 'mercoledì', 'Wednesday', '🌿'),
        makeWord('Donnerstag', 'giovedì', 'Thursday', '⚡'),
        makeWord('Freitag', 'venerdì', 'Friday', '🎉'),
        makeWord('Samstag', 'sabato', 'Saturday', '🎈'),
        makeWord('Sonntag', 'domenica', 'Sunday', '☀️'),
        makeWord('Januar', 'gennaio', '1st month (winter)', '⛄'),
        makeWord('Februar', 'febbraio', '2nd month (shortest)', '❄️'),
        makeWord('März', '3° mese (primavera)', 'March', '🌱'),
        makeWord('April', '4° mese (primavera)', '4th month (spring)', '🌷'),
        makeWord('Mai', 'maggio', 'May', '🌼'),
        makeWord('Juni', 'giugno', 'June', '🍓'),
        makeWord('Juli', 'luglio', 'July', '🏖️'),
        makeWord('August', 'agosto', '8th month (summer)', '🌻'),
        makeWord('September', 'settembre', '9th month (back to school)', '🎒'),
        makeWord('Oktober', 'ottobre', 'October', '🎃'),
        makeWord('November', 'novembre', '11th month (late autumn)', '🍂'),
        makeWord('Dezember', 'dicembre', 'December', '🎄')
      ]
    },

    // ===================== ITALIAN (IT) — 2 packs, 35 words (EN hints!) =====================
    {
      id: 'it-natura-scuola',
      lang: 'it',
      title: 'Natura & Scuola',
      titleEn: 'Nature & School',
      subtitle: 'Crucipuzzle italiano con indizi in inglese',
      subtitleEn: 'Italian nature & school word search',
      badge: 'Crucipuzzle IT',
      badgeEn: 'IT Puzzle',
      emoji: '🌟',
      accentColor: '#16a34a',
      defaultCount: 8,
      words: [
        makeWord('zaino', 'borsa di scuola sulle spalle', 'backpack', '🎒'),
        makeWord('squali', 'grandi pesci dell’oceano', 'sharks', '🦈'),
        makeWord('drago', 'creatura magica che sputa fuoco', 'fire-breathing winged beast', '🐉'),
        makeWord('gufo', 'uccello notturno molto saggio', 'owl', '🦉'),
        makeWord('stella', 'luce brillante nel cielo notturno', 'star', '⭐'),
        makeWord('albero', 'grande pianta con tronco e foglie', 'tree', '🌳'),
        makeWord('sole', 'astro luminoso del giorno', 'sun', '☀️'),
        makeWord('mare', 'acqua salata della spiaggia', 'sea', '🌊'),
        makeWord('matita', 'strumento di legno per disegnare', 'pencil', '✏️'),
        makeWord('libro', 'pagine piene di storie da leggere', 'book', '📚'),
        makeWord('fragola', 'frutto rosso dolce di primavera', 'strawberry', '🍓'),
        makeWord('farfalla', 'insetto con ali colorate', 'butterfly', '🦋'),
        makeWord('nuvola', 'batuffolo bianco nel cielo', 'cloud', '☁️'),
        makeWord('quaderno', 'fogli a righe per i compiti', 'notebook', '📓'),
        makeWord('montagna', 'cima altissima con la neve', 'mountain', '⛰️'),
        makeWord('castello', 'fortezza antica con le torri', 'castle', '🏰')
      ]
    },
    {
      id: 'it-giorni-mesi',
      lang: 'it',
      title: 'Giorni & Mesi',
      titleEn: 'Days & Months',
      subtitle: 'I 7 giorni e i 12 mesi in italiano',
      subtitleEn: 'All 7 days & 12 months in Italian',
      badge: 'Calendario IT',
      badgeEn: 'IT Calendar',
      emoji: '🗓️',
      accentColor: '#059669',
      defaultCount: 8,
      words: [
        makeWord('lunedì', '1° giorno della settimana', 'Monday', '🌙'),
        makeWord('martedì', '2° giorno della settimana', 'Tuesday', '🔥'),
        makeWord('mercoledì', '3° giorno della settimana', 'Wednesday', '🌿'),
        makeWord('giovedì', '4° giorno della settimana', 'Thursday', '⚡'),
        makeWord('venerdì', '5° giorno della settimana', 'Friday', '🎉'),
        makeWord('sabato', '6° giorno della settimana', 'Saturday', '🎈'),
        makeWord('domenica', '7° giorno della settimana', 'Sunday', '☀️'),
        makeWord('gennaio', '1° mese dell’anno', 'January', '⛄'),
        makeWord('febbraio', '2° mese (il più corto)', 'February', '❄️'),
        makeWord('marzo', '3° mese (primavera)', 'March', '🌱'),
        makeWord('aprile', '4° mese (fiori)', 'April', '🌷'),
        makeWord('maggio', '5° mese (rose)', 'May', '🌼'),
        makeWord('giugno', '6° mese (fine scuola)', 'June', '🍓'),
        makeWord('luglio', '7° mese (estate)', 'July', '🏖️'),
        makeWord('agosto', '8° mese (vacanze)', 'August', '🌻'),
        makeWord('settembre', '9° mese (ritorno a scuola)', 'September', '🎒'),
        makeWord('ottobre', '10° mese (zucche)', 'October', '🎃'),
        makeWord('novembre', '11° mese (foglie)', 'November', '🍂'),
        makeWord('dicembre', '12° mese (Natale)', 'December', '🎄')
      ]
    },

    // ===================== ENGLISH (EN) — 2 packs, 35 words (IT hints!) =====================
    {
      id: 'en-adventure',
      lang: 'en',
      title: 'Adventure Quest',
      titleEn: 'Adventure Quest',
      subtitle: 'Parole inglesi d’avventura con indizi in italiano',
      subtitleEn: 'English adventure words with Italian hints',
      badge: 'Word Search EN',
      badgeEn: 'EN Adventure',
      emoji: '🗡️',
      accentColor: '#dc2626',
      defaultCount: 8,
      words: [
        makeWord('dragon', 'drago', 'fire-breathing winged creature', '🐉'),
        makeWord('puffin', 'pulcinella di mare', 'cute seabird with colourful beak', '🐧'),
        makeWord('castle', 'castello', 'old stone fortress with towers', '🏰'),
        makeWord('sword', 'spada', 'knight’s shiny blade', '⚔️'),
        makeWord('knight', 'cavaliere', 'armoured hero on horseback', '🛡️'),
        makeWord('forest', 'bosco fitto', 'dense woodland full of tall trees', '🌲'),
        makeWord('bridge', 'ponte', 'path built over a river', '🌉'),
        makeWord('treasure', 'tesoro', 'hidden chest of gold coins', '💎'),
        makeWord('wizard', 'mago', 'clever spellcaster with a wand', '🧙'),
        makeWord('island', 'isola', 'piece of land surrounded by water', '🏝️'),
        makeWord('compass', 'bussola', 'tool that always points north', '🧭'),
        makeWord('lantern', 'lampada da viaggio', 'bright lamp carried in the dark', '🏮'),
        makeWord('backpack', 'zaino', 'bag worn on both shoulders', '🎒'),
        makeWord('mountain', 'montagna', 'very high snowy peak', '⛰️'),
        makeWord('bicycle', 'bicicletta', 'two-wheeled vehicle with pedals', '🚲'),
        makeWord('mystery', 'mistero', 'secret puzzle waiting to be solved', '🔎')
      ]
    },
    {
      id: 'en-days-months',
      lang: 'en',
      title: 'Days & Months',
      titleEn: 'Days & Months',
      subtitle: 'I 7 giorni e i 12 mesi in inglese',
      subtitleEn: 'All 7 days & 12 months in English',
      badge: 'Calendar EN',
      badgeEn: 'EN Calendar',
      emoji: '🗓️',
      accentColor: '#2563eb',
      defaultCount: 8,
      words: [
        makeWord('Monday', 'lunedì', '1st day of the week', '🌙'),
        makeWord('Tuesday', 'martedì', '2nd day of the week', '🔥'),
        makeWord('Wednesday', 'mercoledì', '3rd day of the week', '🌿'),
        makeWord('Thursday', 'giovedì', '4th day of the week', '⚡'),
        makeWord('Friday', 'venerdì', '5th day of the week', '🎉'),
        makeWord('Saturday', 'sabato', '6th day of the week', '🎈'),
        makeWord('Sunday', 'domenica', '7th day of the week', '☀️'),
        makeWord('January', 'gennaio', '1st month of the year', '⛄'),
        makeWord('February', 'febbraio', '2nd month (shortest)', '❄️'),
        makeWord('March', 'marzo', '3rd month (spring begins)', '🌱'),
        makeWord('April', '4° mese (primavera)', '4th month (spring showers)', '🌷'),
        makeWord('May', 'maggio', '5th month (flowers)', '🌼'),
        makeWord('June', 'giugno', '6th month (summer starts)', '🍓'),
        makeWord('July', 'luglio', '7th month (warm summer)', '🏖️'),
        makeWord('August', 'agosto', '8th month (summer holidays)', '🌻'),
        makeWord('September', 'settembre', '9th month (back to school)', '🎒'),
        makeWord('October', 'ottobre', '10th month (pumpkins)', '🎃'),
        makeWord('November', 'novembre', '11th month (autumn leaves)', '🍂'),
        makeWord('December', 'dicembre', '12th month (winter holidays)', '🎄')
      ]
    }
  ];

  function getPackById(id) {
    return PACKS.find((p) => p.id === id) || PACKS[0];
  }

  function getPacksByLang(lang) {
    if (!lang || lang === 'all') return PACKS.slice();
    return PACKS.filter((p) => p.lang === lang);
  }

  function pickWordsForGrid(packId, options = {}) {
    const pack = getPackById(packId);
    const maxLength = Number(options.maxLength) || 10;
    const rng = typeof options.rng === 'function' ? options.rng : Math.random;
    const eligible = pack.words.filter((w) => w.word.length <= maxLength);
    const targetCount = Math.min(Number(options.count) || pack.defaultCount || 8, eligible.length);

    // Fisher-Yates shuffle for full run-to-run variety
    const pool = eligible.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, targetCount);
  }

  function getAudioEntriesByLang(lang) {
    const targetLang = String(lang || 'fr').toLowerCase();
    const seen = new Set();
    const entries = [];
    for (const pack of PACKS) {
      if (pack.lang !== targetLang) continue;
      for (const w of pack.words) {
        if (seen.has(w.audioSlug)) continue;
        seen.add(w.audioSlug);
        entries.push({
          lang: targetLang,
          slug: w.audioSlug,
          audioSlug: w.audioSlug,
          text: w.display,
          display: w.display,
          word: w.word,
          packId: pack.id,
          path: getAudioPath(w.audioSlug, targetLang)
        });
      }
    }
    return entries;
  }

  function getFrenchAudioEntries() {
    return getAudioEntriesByLang('fr');
  }

  function getAllAudioEntries() {
    return [
      ...getAudioEntriesByLang('fr'),
      ...getAudioEntriesByLang('de'),
      ...getAudioEntriesByLang('it'),
      ...getAudioEntriesByLang('en')
    ];
  }

  const api = {
    PACKS,
    AUDIO_DIRS,
    phraseToSlug,
    getAudioPath,
    getPackById,
    getPacksByLang,
    pickWordsForGrid,
    getFrenchAudioEntries,
    getAudioEntriesByLang,
    getAllAudioEntries
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.MOTS_CACHES_DATA = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
