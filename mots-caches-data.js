// mots-caches-data.js — Multilingual word-search packs (FR primary incl. Ale's homework + DE & IT bonus)
(function (root) {
  function phraseToSlug(text) {
    return String(text || '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[’']/g, '-')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function makeWord(display, it, emoji, extra = {}) {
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
      emoji,
      audioSlug: phraseToSlug(display),
      ...extra
    };
  }

  const PACKS = [
    {
      id: 'fr-jours-mois',
      lang: 'fr',
      title: 'Jours & Mois',
      subtitle: 'I 7 giorni e i 12 mesi (Compiti di Ale!)',
      badge: 'Compiti Ale',
      emoji: '📅',
      accentColor: '#2563eb',
      defaultCount: 8,
      words: [
        // 7 Jours de la semaine (all 7!)
        makeWord('lundi', 'lunedì', '🌙', { homework: true }),
        makeWord('mardi', 'martedì', '🔥', { homework: true }),
        makeWord('mercredi', 'mercoledì', '🌿'),
        makeWord('jeudi', 'giovedì', '⚡', { homework: true }),
        makeWord('vendredi', 'venerdì', '🎉', { homework: true }),
        makeWord('samedi', 'sabato', '🎈'),
        makeWord('dimanche', 'domenica', '☀️', { homework: true }),
        // 12 Mois de l'année (all 12!)
        makeWord('janvier', 'gennaio', '⛄', { homework: true }),
        makeWord('février', 'febbraio', '❄️'),
        makeWord('mars', 'marzo', '🌱', { homework: true }),
        makeWord('avril', 'aprile', '🌷'),
        makeWord('mai', 'maggio', '🌼'),
        makeWord('juin', 'giugno', '🍓', { homework: true }),
        makeWord('juillet', 'luglio', '🏖️', { homework: true }),
        makeWord('août', 'agosto', '🌻'),
        makeWord('septembre', 'settembre', '🎒'),
        makeWord('octobre', 'ottobre', '🎃', { homework: true }),
        makeWord('novembre', 'novembre', '🍂'),
        makeWord('décembre', 'dicembre', '🎄')
      ]
    },
    {
      id: 'fr-courses',
      lang: 'fr',
      title: 'La Liste des Courses',
      subtitle: 'Cibo e spesa in francese',
      badge: 'Cibo FR',
      emoji: '🛒',
      accentColor: '#059669',
      defaultCount: 8,
      words: [
        makeWord('poulet', 'pollo', '🍗'),
        makeWord('steak', 'bistecca', '🥩'),
        makeWord('pomme', 'mela', '🍎'),
        makeWord('fromage', 'formaggio', '🧀'),
        makeWord('pain', 'pane', '🥖'),
        makeWord('lait', 'latte', '🥛'),
        makeWord('beurre', 'burro', '🧈'),
        makeWord('tomate', 'pomodoro', '🍅'),
        makeWord('carotte', 'carota', '🥕'),
        makeWord('banane', 'banana', '🍌'),
        makeWord('orange', 'arancia', '🍊'),
        makeWord('sucre', 'zucchero', '🍬'),
        makeWord('riz', 'riso', '🍚'),
        makeWord('pâtes', 'pasta', '🍝')
      ]
    },
    {
      id: 'fr-ecole-verbes',
      lang: 'fr',
      title: 'École & Verbes',
      subtitle: 'Oggetti scolastici e verbi di base',
      badge: 'Scuola FR',
      emoji: '🎒',
      accentColor: '#7c3aed',
      defaultCount: 8,
      words: [
        makeWord('crayon', 'matita', '✏️'),
        makeWord('cahier', 'quaderno', '📓'),
        makeWord('table', 'tavolo', '🪑'),
        makeWord('chaise', 'sedia', '💺'),
        makeWord('gomme', 'gomma', '🧽'),
        makeWord('livre', 'libro', '📚'),
        makeWord('stylo', 'penna', '🖊️'),
        makeWord('colle', 'colla', '🧴'),
        makeWord('chanter', 'cantare', '🎤'),
        makeWord('manger', 'mangiare', '🍽️'),
        makeWord('lire', 'leggere', '📖'),
        makeWord('courir', 'correre', '🏃')
      ]
    },
    {
      id: 'de-tiere-schule',
      lang: 'de',
      title: 'Tiere & Schule',
      subtitle: 'Animali e scuola in tedesco (Bonus DE!)',
      badge: 'Bonus DE',
      emoji: '🦉',
      accentColor: '#ea580c',
      defaultCount: 7,
      words: [
        makeWord('Drache', 'drago', '🐉'),
        makeWord('Eule', 'gufo', '🦉'),
        makeWord('Pferd', 'cavallo', '🐴'),
        makeWord('Maus', 'topo', '🐭'),
        makeWord('Apfel', 'mela', '🍎'),
        makeWord('Baum', 'albero', '🌳'),
        makeWord('Stern', 'stella', '⭐'),
        makeWord('Schule', 'scuola', '🏫'),
        makeWord('Tiger', 'tigre', '🐯'),
        makeWord('Igel', 'riccio', '🦔')
      ]
    },
    {
      id: 'it-natura-scuola',
      lang: 'it',
      title: 'Natura & Scuola',
      subtitle: 'Crucipuzzle in italiano (Bonus IT!)',
      badge: 'Bonus IT',
      emoji: '🌟',
      accentColor: '#db2777',
      defaultCount: 7,
      words: [
        makeWord('zaino', 'zaino', '🎒'),
        makeWord('squali', 'squali', '🦈'),
        makeWord('drago', 'drago', '🐉'),
        makeWord('gufo', 'gufo', '🦉'),
        makeWord('stella', 'stella', '⭐'),
        makeWord('albero', 'albero', '🌳'),
        makeWord('sole', 'sole', '☀️'),
        makeWord('mare', 'mare', '🌊'),
        makeWord('matita', 'matita', '✏️'),
        makeWord('libro', 'libro', '📚')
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

  function getFrenchAudioEntries() {
    const seen = new Set();
    const entries = [];
    for (const pack of PACKS) {
      if (pack.lang !== 'fr') continue;
      for (const w of pack.words) {
        if (seen.has(w.audioSlug)) continue;
        seen.add(w.audioSlug);
        entries.push({
          slug: w.audioSlug,
          audioSlug: w.audioSlug,
          text: w.display,
          display: w.display,
          word: w.word,
          packId: pack.id,
          path: `audio/fr-games/${w.audioSlug}.mp3`
        });
      }
    }
    return entries;
  }

  const api = {
    PACKS,
    phraseToSlug,
    getPackById,
    getPacksByLang,
    pickWordsForGrid,
    getFrenchAudioEntries
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.MOTS_CACHES_DATA = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
