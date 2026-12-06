// mots-caches-data.js — 4-Language Word-Search Packs (FR, DE, IT, EN) + Dynamic Mix Tutto + Anti-Self-Spoiler IT/EN hints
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
    // ===================== FRENCH (FR) — 5 packs, 77 words =====================
    {
      id: 'fr-couleurs-formes',
      lang: 'fr',
      title: 'Couleurs & Formes',
      titleEn: 'Colors & Shapes',
      subtitle: 'Colori e forme geometriche in francese',
      subtitleEn: 'French colors & geometric shapes',
      badge: 'Colori FR',
      badgeEn: 'FR Colors',
      emoji: '🎨',
      accentColor: '#ec4899',
      defaultCount: 8,
      words: [
        makeWord('rouge', 'rosso', 'red', '🔴'),
        makeWord('bleu', 'blu', 'blue', '🔵'),
        makeWord('vert', 'verde', 'green', '🟢'),
        makeWord('jaune', 'giallo', 'yellow', '🟡'),
        makeWord('violet', 'viola', 'purple', '🟣'),
        makeWord('rose', 'rosa', 'pink', '🩷'),
        makeWord('noir', 'nero', 'black', '⚫'),
        makeWord('blanc', 'bianco', 'white', '⚪'),
        makeWord('gris', 'grigio', 'grey', '🩶'),
        makeWord('marron', 'colore cioccolato', 'brown', '🟤'),
        makeWord('cercle', 'cerchio', 'circle', '⭕'),
        makeWord('carré', 'quadrato', 'square', '🟦'),
        makeWord('triangle', 'triangolo', '3-sided shape', '🔺'),
        makeWord('étoile', 'stella', 'star', '⭐'),
        makeWord('cœur', 'cuore', 'heart', '❤️'),
        makeWord('losange', 'rombo', 'diamond shape', '🔷')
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
      id: 'fr-animaux',
      lang: 'fr',
      title: 'Les Animaux',
      titleEn: 'Animals',
      subtitle: 'Animali simpatici in francese',
      subtitleEn: 'Friendly animals in French',
      badge: 'Animali FR',
      badgeEn: 'FR Animals',
      emoji: '🐾',
      accentColor: '#0891b2',
      defaultCount: 8,
      words: [
        makeWord('chat', 'gatto', 'cat', '🐱'),
        makeWord('chien', 'cane', 'dog', '🐶'),
        makeWord('lapin', 'coniglio', 'rabbit', '🐰'),
        makeWord('tortue', 'tartaruga', 'turtle', '🐢'),
        makeWord('cheval', 'cavallo', 'horse', '🐴'),
        makeWord('oiseau', 'uccello', 'bird', '🐦'),
        makeWord('renard', 'volpe', 'fox', '🦊'),
        makeWord('hibou', 'gufo', 'owl', '🦉'),
        makeWord('requin', 'squalo', 'shark', '🦈'),
        makeWord('dauphin', 'delfino', 'dolphin', '🐬'),
        makeWord('papillon', 'farfalla', 'butterfly', '🦋'),
        makeWord('souris', 'topo', 'mouse', '🐭'),
        makeWord('ours', 'orso', 'bear', '🐻'),
        makeWord('loup', 'lupo', 'wolf', '🐺'),
        makeWord('abeille', 'ape', 'bee', '🐝'),
        makeWord('canard', 'anatra', 'duck', '🦆')
      ]
    },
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

    // ===================== GERMAN (DE) — 4 packs, 67 words =====================
    {
      id: 'de-farben-formen',
      lang: 'de',
      title: 'Farben & Formen',
      titleEn: 'Colors & Shapes',
      subtitle: 'Colori e forme geometriche in tedesco',
      subtitleEn: 'German colors & geometric shapes',
      badge: 'Farben DE',
      badgeEn: 'DE Colors',
      emoji: '🎨',
      accentColor: '#ec4899',
      defaultCount: 8,
      words: [
        makeWord('rot', 'rosso', 'red', '🔴'),
        makeWord('blau', 'blu', 'blue', '🔵'),
        makeWord('grün', 'verde', 'green', '🟢'),
        makeWord('gelb', 'giallo', 'yellow', '🟡'),
        makeWord('lila', 'viola', 'purple', '🟣'),
        makeWord('rosa', 'colore fenicottero', 'pink', '🩷'),
        makeWord('schwarz', 'nero', 'black', '⚫'),
        makeWord('weiß', 'bianco', 'white', '⚪'),
        makeWord('braun', 'marrone', 'brown', '🟤'),
        makeWord('grau', 'grigio', 'grey', '🩶'),
        makeWord('Kreis', 'cerchio', 'circle', '⭕'),
        makeWord('Quadrat', 'figura con 4 lati uguali', 'square', '🟦'),
        makeWord('Dreieck', 'triangolo', 'triangle', '🔺'),
        makeWord('Herz', 'cuore', 'heart', '❤️'),
        makeWord('Raute', 'rombo', 'diamond shape', '🔷'),
        makeWord('Kugel', 'sfera', 'sphere', '🔮')
      ]
    },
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
      id: 'de-essen-trinken',
      lang: 'de',
      title: 'Essen & Trinken',
      titleEn: 'Food & Drink',
      subtitle: 'Cibo e bevande in tedesco',
      subtitleEn: 'German food & drink vocabulary',
      badge: 'Essen DE',
      badgeEn: 'DE Food',
      emoji: '🍽️',
      accentColor: '#059669',
      defaultCount: 8,
      words: [
        makeWord('Brot', 'pane', 'bread', '🥖'),
        makeWord('Käse', 'formaggio', 'cheese', '🧀'),
        makeWord('Milch', 'latte', 'milk', '🥛'),
        makeWord('Butter', 'burro', 'creamy dairy spread', '🧈'),
        makeWord('Kuchen', 'torta', 'cake', '🍰'),
        makeWord('Suppe', 'zuppa', 'soup', '🍲'),
        makeWord('Nudeln', 'pasta', 'noodles', '🍝'),
        makeWord('Reis', 'riso', 'rice', '🍚'),
        makeWord('Salat', 'lattuga fresca', 'green lettuce', '🥗'),
        makeWord('Birne', 'pera', 'pear', '🍐'),
        makeWord('Kirsche', 'ciliegia', 'cherry', '🍒'),
        makeWord('Banane', 'frutto giallo curvo', 'yellow curved fruit', '🍌'),
        makeWord('Zucker', 'zucchero', 'sugar', '🍬'),
        makeWord('Wasser', 'acqua', 'water', '💧'),
        makeWord('Saft', 'succo di frutta', 'juice', '🧃'),
        makeWord('Honig', 'miele', 'honey', '🍯')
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

    // ===================== ITALIAN (IT) — 4 packs, 67 words (EN hints!) =====================
    {
      id: 'it-colori-forme',
      lang: 'it',
      title: 'Colori & Forme',
      titleEn: 'Colors & Shapes',
      subtitle: 'Colori e forme geometriche in italiano',
      subtitleEn: 'Italian colors & geometric shapes',
      badge: 'Colori IT',
      badgeEn: 'IT Colors',
      emoji: '🎨',
      accentColor: '#ec4899',
      defaultCount: 8,
      words: [
        makeWord('rosso', 'colore delle fragole', 'red', '🔴'),
        makeWord('giallo', 'colore del limone', 'yellow', '🟡'),
        makeWord('verde', 'colore dell’erba', 'green', '🟢'),
        makeWord('azzurro', 'colore del cielo limpido', 'light blue', '🔵'),
        makeWord('viola', 'colore delle melanzane', 'purple', '🟣'),
        makeWord('bianco', 'colore della neve', 'white', '⚪'),
        makeWord('nero', 'colore della notte', 'black', '⚫'),
        makeWord('grigio', 'colore delle nuvole di pioggia', 'grey', '🩶'),
        makeWord('marrone', 'colore del cioccolato', 'brown', '🟤'),
        makeWord('arancio', 'colore delle carote', 'orange hue', '🟠'),
        makeWord('cerchio', 'forma tonda senza angoli', 'circle', '⭕'),
        makeWord('quadrato', 'figura con 4 lati uguali', 'square', '🟦'),
        makeWord('triangolo', 'figura con 3 lati', 'triangle', '🔺'),
        makeWord('cuore', 'simbolo dell’amore', 'heart', '❤️'),
        makeWord('rombo', 'figura a punta come un aquilone', 'diamond shape', '🔷'),
        makeWord('ovale', 'forma allungata come un uovo', 'egg shape', '🥚')
      ]
    },
    {
      id: 'it-natura-scuola',
      lang: 'it',
      title: 'Natura & Scuola',
      titleEn: 'Nature & School',
      subtitle: 'Crucipuzzle italiano con indizi in inglese',
      subtitleEn: 'Italian nature & school word search',
      badge: 'Scuola IT',
      badgeEn: 'IT School',
      emoji: '🎒',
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
      id: 'it-cibo-animali',
      lang: 'it',
      title: 'Cibo & Animali',
      titleEn: 'Food & Animals',
      subtitle: 'Cibi golosi e animali simpatici in italiano',
      subtitleEn: 'Italian food & friendly animals',
      badge: 'Cibo & Animali',
      badgeEn: 'IT Food & Pets',
      emoji: '🐾',
      accentColor: '#0891b2',
      defaultCount: 8,
      words: [
        makeWord('pollo', 'carne bianca arrosto', 'chicken', '🍗'),
        makeWord('mela', 'frutto croccante del frutteto', 'apple', '🍎'),
        makeWord('pane', 'fetta croccante del fornaio', 'bread', '🥖'),
        makeWord('latte', 'bevanda bianca della colazione', 'milk', '🥛'),
        makeWord('burro', 'crema gialla da spalmare', 'butter', '🧈'),
        makeWord('formaggio', 'fetta saporita gialla', 'cheese', '🧀'),
        makeWord('torta', 'dolce di compleanno con candeline', 'cake', '🍰'),
        makeWord('gelato', 'cono freddo d’estate', 'ice cream', '🍦'),
        makeWord('gatto', 'felino domestico che fa le fusa', 'cat', '🐱'),
        makeWord('cane', 'amico fedele che scodinzola', 'dog', '🐶'),
        makeWord('coniglio', 'animaletto con orecchie lunghe', 'rabbit', '🐰'),
        makeWord('cavallo', 'animale veloce da cavalcare', 'horse', '🐴'),
        makeWord('volpe', 'animale furbo dalla coda rossa', 'fox', '🦊'),
        makeWord('orso', 'grande mammifero goloso di miele', 'bear', '🐻'),
        makeWord('delfino', 'mammifero giocherellone del mare', 'dolphin', '🐬'),
        makeWord('tartaruga', 'rettile lento col guscio duro', 'turtle', '🐢')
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

  const MIX_META = {
    fr: {
      subtitle: 'Mix dinamico: colori, forme, scuola, cibo, animali, giorni e mesi!',
      subtitleEn: 'Fresh mix of French colors, shapes, school, food, animals & calendar!',
      accentColor: '#2563eb'
    },
    de: {
      subtitle: 'Mix dinamico: colori, forme, animali, scuola, cibo, giorni e mesi!',
      subtitleEn: 'Fresh mix of German colors, shapes, animals, school, food & calendar!',
      accentColor: '#ea580c'
    },
    it: {
      subtitle: 'Mix dinamico: colori, forme, natura, scuola, cibo, animali e calendario!',
      subtitleEn: 'Fresh mix of Italian colors, shapes, nature, school, food & calendar!',
      accentColor: '#16a34a'
    },
    en: {
      subtitle: 'Mix dinamico: avventura, giorni e mesi in inglese!',
      subtitleEn: 'Fresh mix of English adventure, days & months!',
      accentColor: '#1d4ed8'
    }
  };

  function shuffleWithRng(arr, rng) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function getPacksByLang(lang, options = {}) {
    const base = (!lang || lang === 'all')
      ? PACKS.slice()
      : PACKS.filter((p) => p.lang === lang);
    if (options && options.includeMix && lang && lang !== 'all') {
      return [getMixPack(lang), ...base];
    }
    return base;
  }

  function getMixPack(lang = 'fr') {
    const targetLang = ['fr', 'de', 'it', 'en'].includes(String(lang).toLowerCase())
      ? String(lang).toLowerCase()
      : 'fr';
    const realPacks = PACKS.filter((p) => p.lang === targetLang);
    const seen = new Set();
    const combined = [];
    for (const p of realPacks) {
      for (const w of p.words) {
        if (seen.has(w.word)) continue;
        seen.add(w.word);
        combined.push({ ...w, sourcePackId: p.id });
      }
    }
    const meta = MIX_META[targetLang] || MIX_META.fr;
    return {
      id: `${targetLang}-mix`,
      lang: targetLang,
      isMix: true,
      title: 'Mix Tutto',
      titleEn: 'Mix Everything',
      subtitle: meta.subtitle,
      subtitleEn: meta.subtitleEn,
      badge: 'Mix Tutto',
      badgeEn: 'All Themes',
      emoji: '🎲',
      accentColor: meta.accentColor,
      defaultCount: 8,
      words: combined
    };
  }

  function getPackById(id) {
    const mixMatch = /^([a-z]{2})-mix$/i.exec(String(id || ''));
    if (mixMatch) {
      return getMixPack(mixMatch[1].toLowerCase());
    }
    return PACKS.find((p) => p.id === id) || PACKS.find((p) => p.id === 'fr-jours-mois') || PACKS[0];
  }

  function pickWordsForGrid(packId, options = {}) {
    const pack = getPackById(packId);
    const maxLength = Number(options.maxLength) || 10;
    const rng = typeof options.rng === 'function' ? options.rng : Math.random;

    if (pack.isMix) {
      // Balanced multi-theme round-robin across all real packs of this language
      const realPacks = shuffleWithRng(PACKS.filter((p) => p.lang === pack.lang), rng);
      const buckets = realPacks
        .map((p) => shuffleWithRng(
          p.words
            .filter((w) => w.word.length <= maxLength)
            .map((w) => ({ ...w, sourcePackId: p.id })),
          rng
        ))
        .filter((b) => b.length > 0);

      const targetCount = Number(options.count) || pack.defaultCount || 8;
      const picked = [];
      const seen = new Set();
      let round = 0;

      while (picked.length < targetCount) {
        let progressed = false;
        const order = shuffleWithRng(buckets, rng);
        for (const bucket of order) {
          if (picked.length >= targetCount) break;
          while (bucket.length > 0) {
            const candidate = bucket.pop();
            if (!seen.has(candidate.word)) {
              seen.add(candidate.word);
              picked.push(candidate);
              progressed = true;
              break;
            }
          }
        }
        round++;
        if (!progressed || round > 32) break;
      }
      return shuffleWithRng(picked, rng);
    }

    const eligible = pack.words.filter((w) => w.word.length <= maxLength);
    const targetCount = Math.min(Number(options.count) || pack.defaultCount || 8, eligible.length);
    return shuffleWithRng(eligible, rng).slice(0, targetCount);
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
    getMixPack,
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
