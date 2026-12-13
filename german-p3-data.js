(function (root) {
  const AUDIO_BASE = 'audio/de/p3/';

  function p3PhraseToSlug(text) {
    return String(text || '')
      .trim()
      .toLowerCase()
      .replace(/ä/g, 'ae')
      .replace(/ö/g, 'oe')
      .replace(/ü/g, 'ue')
      .replace(/ß/g, 'ss')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function getP3AudioPath(slugOrText) {
    const slug = p3PhraseToSlug(slugOrText);
    return `${AUDIO_BASE}${slug}.mp3`;
  }

  const ZWIELAUTE = ['äu', 'eu', 'ei', 'ai', 'au'];
  const UMLAUTE = ['ä', 'ö', 'ü'];
  const VOKALE = ['a', 'e', 'i', 'o', 'u'];

  function tokenizePhonics(word) {
    const tokens = [];
    const str = String(word || '');
    let i = 0;
    while (i < str.length) {
      const two = str.slice(i, i + 2).toLowerCase();
      if (ZWIELAUTE.includes(two)) {
        tokens.push({ text: str.slice(i, i + 2), type: 'zwielaut' });
        i += 2;
        continue;
      }
      const one = str[i].toLowerCase();
      if (UMLAUTE.includes(one)) {
        tokens.push({ text: str[i], type: 'umlaut' });
      } else if (VOKALE.includes(one)) {
        tokens.push({ text: str[i], type: 'vokal' });
      } else {
        tokens.push({ text: str[i], type: 'konsonant' });
      }
      i += 1;
    }
    return tokens;
  }

  const STAGES = [
    {
      id: 'silben',
      tab: 'silben',
      route: '/german/silben/',
      title: 'Silben',
      subtitle: 'Sillabe & Archi',
      it: 'Sillabe, archi e conteggio 1–6',
      img: 'images/hub/de-p3-silben.jpg',
      color: '#16a34a'
    },
    {
      id: 'abc',
      tab: 'abc',
      route: '/german/abc/',
      title: 'Das ABC',
      subtitle: 'Ordine Alfabetico',
      it: 'Vicini, sequenze e carte A–Z',
      img: 'images/hub/de-p3-abc.jpg',
      color: '#2563eb'
    },
    {
      id: 'satzarten',
      tab: 'satzarten',
      route: '/german/satzarten/',
      title: 'Satzarten',
      subtitle: 'Tipi di Frase (. ? !)',
      it: 'Punteggiatura e costruisci-frasi',
      img: 'images/hub/de-p3-satzarten.jpg',
      color: '#dc2626'
    },
    {
      id: 'artikelCases',
      tab: 'artikel-cases',
      route: '/german/ein-eine/',
      title: 'Artikel & Fälle',
      subtitle: 'der/die/das & ein/einen/einem',
      it: 'Articoli determinativi, indeterminativi e casi',
      img: 'images/hub/de-p3-cases.jpg',
      color: '#7c3aed'
    },
    {
      id: 'adjektive',
      tab: 'adjektive',
      route: '/german/adjektive/',
      title: 'Adjektive',
      subtitle: 'Aggettivi & Contrari',
      it: '12 aggettivi illustrati, frasi e Gegensätze',
      img: 'images/hub/de-p3-adjektive.jpg',
      color: '#d97706'
    },
    {
      id: 'rechtschreiben',
      tab: 'rechtschreiben',
      route: '/german/rechtschreiben/',
      title: 'Rechtschreiben',
      subtitle: 'St/Sp · ie · -en/-er/-el',
      it: 'Trappole ortografiche del P3',
      img: 'images/hub/de-p3-rechtschreiben.jpg',
      color: '#0891b2'
    },
    {
      id: 'lesetraining',
      tab: 'lesetraining',
      route: '/german/lesetraining/',
      title: 'Lesetraining',
      subtitle: 'SCHNABELTIER & Autunno',
      it: 'Codice segreto e scena autunnale Vero/Falso',
      img: 'images/hub/de-p3-lesetraining.jpg',
      color: '#ea580c'
    }
  ];

  function computeSplitIndices(syllables) {
    const splits = [];
    let pos = 0;
    for (let i = 0; i < syllables.length - 1; i++) {
      pos += syllables[i].length;
      splits.push(pos);
    }
    return splits;
  }

  // =========================================================================
  // MODULE 1: SILBEN (Page 2 right — Trainingsheft für Deutschprofis)
  // Every arcWord MUST have >= 2 syllables (ZERO monosyllables!) + splitIndices.
  // =========================================================================
  const silbenArcRaw = [
    { word: 'Zitrone', syllables: ['Zi', 'tro', 'ne'], it: 'il limone', emoji: '🍋', img: 'images/de/p3/zitrone.jpg' },
    { word: 'Känguru', syllables: ['Kän', 'gu', 'ru'], it: 'il canguro', emoji: '🦘', img: 'images/de/p3/kaenguru.jpg' },
    { word: 'Löwe', syllables: ['Lö', 'we'], it: 'il leone', emoji: '🦁', img: 'images/de/der-loewe.jpg' },
    { word: 'Möhre', syllables: ['Möh', 're'], it: 'la carota', emoji: '🥕', img: 'images/de/p3/moehre.jpg' },
    { word: 'Eule', syllables: ['Eu', 'le'], it: 'la civetta', emoji: '🦉', img: 'images/de/die-eule.jpg' },
    { word: 'Pirat', syllables: ['Pi', 'rat'], it: 'il pirata', emoji: '🏴‍☠️', img: 'images/de/p3/pirat.jpg' },
    { word: 'Eimer', syllables: ['Ei', 'mer'], it: 'il secchio', emoji: '🪣', img: 'images/de/p3/eimer.jpg' },
    { word: 'Rakete', syllables: ['Ra', 'ke', 'te'], it: 'il razzo', emoji: '🚀', img: 'images/de/p3/rakete.jpg' },
    { word: 'Banane', syllables: ['Ba', 'na', 'ne'], it: 'la banana', emoji: '🍌', img: 'images/de/die-banane.jpg' },
    { word: 'Schule', syllables: ['Schu', 'le'], it: 'la scuola', emoji: '🏫', img: 'images/de/p3/schule.jpg' }
  ];

  const silbenGridRaw = [
    { word: 'Vollkornbrot', syllables: ['Voll', 'korn', 'brot'], it: 'pane integrale' },
    { word: 'Dezember', syllables: ['De', 'zem', 'ber'], it: 'dicembre' },
    { word: 'Ente', syllables: ['En', 'te'], it: 'anatra' },
    { word: 'Gras', syllables: ['Gras'], it: 'erba' },
    { word: 'Trompete', syllables: ['Trom', 'pe', 'te'], it: 'tromba' },
    { word: 'Telefonbuch', syllables: ['Te', 'le', 'fon', 'buch'], it: 'elenco telefonico' },
    { word: 'Wassermelone', syllables: ['Was', 'ser', 'me', 'lo', 'ne'], it: 'anguria' },
    { word: 'Apfelkuchen', syllables: ['Ap', 'fel', 'ku', 'chen'], it: 'torta di mele' },
    { word: 'Bananenschale', syllables: ['Ba', 'na', 'nen', 'scha', 'le'], it: 'buccia di banana' },
    { word: 'Luftschlange', syllables: ['Luft', 'schlan', 'ge'], it: 'stella filante' },
    { word: 'Nest', syllables: ['Nest'], it: 'nido' },
    { word: 'Nudelauflauf', syllables: ['Nu', 'del', 'auf', 'lauf'], it: 'pasta al forno' },
    { word: 'Glückslos', syllables: ['Glücks', 'los'], it: 'biglietto fortunato' },
    { word: 'Uhu', syllables: ['U', 'hu'], it: 'gufo reale' },
    { word: 'Tomatensalat', syllables: ['To', 'ma', 'ten', 'sa', 'lat'], it: 'insalata di pomodori' },
    { word: 'Elefantenfuß', syllables: ['E', 'le', 'fan', 'ten', 'fuß'], it: 'zampa d\'elefante' },
    { word: 'Weintrauben', syllables: ['Wein', 'trau', 'ben'], it: 'uva' },
    { word: 'Regenmantel', syllables: ['Re', 'gen', 'man', 'tel'], it: 'impermeabile' },
    { word: 'Beule', syllables: ['Beu', 'le'], it: 'bernoccolo' },
    { word: 'Weihnachten', syllables: ['Weih', 'nach', 'ten'], it: 'Natale' },
    { word: 'Schwan', syllables: ['Schwan'], it: 'cigno' },
    { word: 'Paprikaschote', syllables: ['Pa', 'pri', 'ka', 'scho', 'te'], it: 'peperone' },
    { word: 'Schultasche', syllables: ['Schul', 'ta', 'sche'], it: 'zaino scolastico' },
    { word: 'Hundeleine', syllables: ['Hun', 'de', 'lei', 'ne'], it: 'guinzaglio' }
  ];

  const silbenGiantRaw = [
    { word: 'Schokoladenkuchen', syllables: ['Scho', 'ko', 'la', 'den', 'ku', 'chen'], it: 'torta al cioccolato', emoji: '🍫' },
    { word: 'Erdbeermarmelade', syllables: ['Erd', 'beer', 'mar', 'me', 'la', 'de'], it: 'marmellata di fragole', emoji: '🍓' },
    { word: 'Geburtstagseinladung', syllables: ['Ge', 'burts', 'tags', 'ein', 'la', 'dung'], it: 'invito di compleanno', emoji: '🎂' }
  ];

  const goldenRuleText = 'In jeder Silbe befindet sich stets ein Vokal, Umlaut oder Zwielaut.';

  const silben = {
    arcWords: silbenArcRaw.map((item) => ({
      id: p3PhraseToSlug(item.word),
      word: item.word,
      syllables: item.syllables,
      splitIndices: computeSplitIndices(item.syllables),
      count: item.syllables.length,
      it: item.it,
      emoji: item.emoji,
      img: item.img,
      audioSlug: p3PhraseToSlug(item.word),
      phonics: tokenizePhonics(item.word)
    })),
    goldenRule: {
      template: 'In jeder Silbe befindet sich stets ein ___, ___ oder ___.',
      fullText: goldenRuleText,
      answers: ['Vokal', 'Umlaut', 'Zwielaut'],
      distractors: ['Konsonant', 'Artikel', 'Punkt'],
      it: 'In ogni sillaba si trova sempre una vocale, una Umlaut o un dittongo.',
      audioSlug: p3PhraseToSlug(goldenRuleText)
    },
    syllableColors: {
      1: { name: 'grün', it: 'verde', hex: '#16a34a', bg: '#dcfce7' },
      2: { name: 'blau', it: 'blu', hex: '#2563eb', bg: '#dbeafe' },
      3: { name: 'rot', it: 'rosso', hex: '#dc2626', bg: '#fee2e2' },
      4: { name: 'gelb', it: 'giallo', hex: '#ca8a04', bg: '#fef9c3' },
      5: { name: 'braun', it: 'marrone', hex: '#92400e', bg: '#fef3c7' }
    },
    gridWords: silbenGridRaw.map((item) => ({
      id: p3PhraseToSlug(item.word),
      word: item.word,
      syllables: item.syllables,
      count: item.syllables.length,
      it: item.it,
      audioSlug: p3PhraseToSlug(item.word)
    })),
    giantWords: silbenGiantRaw.map((item) => ({
      id: p3PhraseToSlug(item.word),
      word: item.word,
      syllables: item.syllables,
      count: item.syllables.length,
      it: item.it,
      emoji: item.emoji,
      audioSlug: p3PhraseToSlug(item.word)
    }))
  };

  // =========================================================================
  // MODULE 2: DAS ABC (Page 3 left — Trainingsheft für Deutschprofis)
  // =========================================================================
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  const abcNeighbors = [
    { id: 'nbr-k', prev: 'J', target: 'K', next: 'L' },
    { id: 'nbr-r', prev: 'Q', target: 'R', next: 'S' },
    { id: 'nbr-y', prev: 'X', target: 'Y', next: 'Z' },
    { id: 'nbr-c', prev: 'B', target: 'C', next: 'D' },
    { id: 'nbr-g', prev: 'F', target: 'G', next: 'H' },
    { id: 'nbr-m', prev: 'L', target: 'M', next: 'N' },
    { id: 'nbr-v', prev: 'U', target: 'V', next: 'W' },
    { id: 'nbr-e', prev: 'D', target: 'E', next: 'F' },
    { id: 'nbr-j', prev: 'I', target: 'J', next: 'K' }
  ];

  const abcSequences = [
    {
      id: 'seq-1',
      label: 'A B C _ _ _',
      slots: ['A', 'B', 'C', null, null, null],
      answers: ['D', 'E', 'F'],
      full: ['A', 'B', 'C', 'D', 'E', 'F']
    },
    {
      id: 'seq-2',
      label: 'H _ J _ L _',
      slots: ['H', null, 'J', null, 'L', null],
      answers: ['I', 'K', 'M'],
      full: ['H', 'I', 'J', 'K', 'L', 'M']
    },
    {
      id: 'seq-3',
      label: '_ N _ _ Qu _ _',
      slots: [null, 'N', null, null, 'Qu', null, null],
      answers: ['M', 'O', 'P', 'R', 'S'],
      full: ['M', 'N', 'O', 'P', 'Qu', 'R', 'S']
    },
    {
      id: 'seq-4',
      label: '_ W _ Y _',
      slots: [null, 'W', null, 'Y', null],
      answers: ['V', 'X', 'Z'],
      full: ['V', 'W', 'X', 'Y', 'Z']
    },
    {
      id: 'seq-5',
      label: 'S _ U _ _ X',
      slots: ['S', null, 'U', null, null, 'X'],
      answers: ['T', 'V', 'W'],
      full: ['S', 'T', 'U', 'V', 'W', 'X']
    },
    {
      id: 'seq-6',
      label: 'G _ _ _ K _ _',
      slots: ['G', null, null, null, 'K', null, null],
      answers: ['H', 'I', 'J', 'L', 'M'],
      full: ['G', 'H', 'I', 'J', 'K', 'L', 'M']
    }
  ];

  const abcSortGroupsRaw = [
    {
      id: 'tiere',
      title: 'Tiere',
      it: 'Animali',
      emoji: '🐾',
      color: '#16a34a',
      scrambled: ['Lama', 'Affe', 'Giraffe', 'Zebra'],
      sorted: ['Affe', 'Giraffe', 'Lama', 'Zebra'],
      items: [
        { word: 'Affe', it: 'scimmia', emoji: '🐵', color: '#92400e', bg: '#fef3c7' },
        { word: 'Giraffe', it: 'giraffa', emoji: '🦒', color: '#b45309', bg: '#ffedd5' },
        { word: 'Lama', it: 'lama', emoji: '🦙', color: '#0f766e', bg: '#ccfbf1' },
        { word: 'Zebra', it: 'zebra', emoji: '🦓', color: '#334155', bg: '#e2e8f0' }
      ]
    },
    {
      id: 'kleidung',
      title: 'Kleidung',
      it: 'Vestiti',
      emoji: '🧥',
      color: '#7c3aed',
      scrambled: ['Mütze', 'Jacke', 'Hose', 'Pullover'],
      sorted: ['Hose', 'Jacke', 'Mütze', 'Pullover'],
      items: [
        { word: 'Hose', it: 'pantaloni', emoji: '👖', color: '#1d4ed8', bg: '#dbeafe' },
        { word: 'Jacke', it: 'giacca', emoji: '🧥', color: '#b91c1c', bg: '#fee2e2' },
        { word: 'Mütze', it: 'berretto', emoji: '🧶', color: '#7e22ce', bg: '#f3e8ff' },
        { word: 'Pullover', it: 'maglione', emoji: '👕', color: '#047857', bg: '#d1fae5' }
      ]
    },
    {
      id: 'gemuese',
      title: 'Gemüse',
      it: 'Verdure',
      emoji: '🥗',
      color: '#15803d',
      scrambled: ['Tomate', 'Gurke', 'Lauch', 'Paprika'],
      sorted: ['Gurke', 'Lauch', 'Paprika', 'Tomate'],
      items: [
        { word: 'Gurke', it: 'cetriolo', emoji: '🥒', color: '#15803d', bg: '#dcfce7' },
        { word: 'Lauch', it: 'porro', emoji: '🥬', color: '#4d7c0f', bg: '#ecfccb' },
        { word: 'Paprika', it: 'peperone', emoji: '🫑', color: '#c2410c', bg: '#ffedd5' },
        { word: 'Tomate', it: 'pomodoro', emoji: '🍅', color: '#dc2626', bg: '#fee2e2' }
      ]
    },
    {
      id: 'getraenke',
      title: 'Getränke',
      it: 'Bevande',
      emoji: '🥤',
      color: '#0284c7',
      scrambled: ['Tee', 'Limonade', 'Saft', 'Kaffee'],
      sorted: ['Kaffee', 'Limonade', 'Saft', 'Tee'],
      items: [
        { word: 'Kaffee', it: 'caffè', emoji: '☕', color: '#78350f', bg: '#fef3c7' },
        { word: 'Limonade', it: 'limonata', emoji: '🍋', color: '#a16207', bg: '#fef9c3' },
        { word: 'Saft', it: 'succo', emoji: '🧃', color: '#ea580c', bg: '#ffedd5' },
        { word: 'Tee', it: 'tè', emoji: '🫖', color: '#0f766e', bg: '#ccfbf1' }
      ]
    },
    {
      id: 'fahrzeuge',
      title: 'Fahrzeuge',
      it: 'Veicoli',
      emoji: '🚗',
      color: '#dc2626',
      scrambled: ['Fahrrad', 'Bus', 'Auto', 'Traktor'],
      sorted: ['Auto', 'Bus', 'Fahrrad', 'Traktor'],
      items: [
        { word: 'Auto', it: 'automobile', emoji: '🚗', color: '#dc2626', bg: '#fee2e2' },
        { word: 'Bus', it: 'autobus', emoji: '🚌', color: '#d97706', bg: '#fef3c7' },
        { word: 'Fahrrad', it: 'bicicletta', emoji: '🚲', color: '#2563eb', bg: '#dbeafe' },
        { word: 'Traktor', it: 'trattore', emoji: '🚜', color: '#16a34a', bg: '#dcfce7' }
      ]
    },
    {
      id: 'staedte',
      title: 'Städte',
      it: 'Città',
      emoji: '🏙️',
      color: '#4f46e5',
      scrambled: ['London', 'München', 'Berlin', 'Paris'],
      sorted: ['Berlin', 'London', 'München', 'Paris'],
      items: [
        { word: 'Berlin', it: 'Berlino', emoji: '🐻', color: '#1e40af', bg: '#dbeafe' },
        { word: 'London', it: 'Londra', emoji: '🎡', color: '#b91c1c', bg: '#fee2e2' },
        { word: 'München', it: 'Monaco di Baviera', emoji: '🥨', color: '#0369a1', bg: '#e0f2fe' },
        { word: 'Paris', it: 'Parigi', emoji: '🗼', color: '#6d28d9', bg: '#ede9fe' }
      ]
    }
  ];

  const abc = {
    alphabet,
    neighbors: abcNeighbors,
    sequences: abcSequences,
    sortGroups: abcSortGroupsRaw.map((g) => ({
      ...g,
      items: g.items.map((it) => ({
        ...it,
        audioSlug: p3PhraseToSlug(it.word)
      }))
    }))
  };

  // =========================================================================
  // MODULE 3: SATZARTEN (Page 3 right — Trainingsheft für Deutschprofis)
  // =========================================================================
  const satzartenRules = [
    {
      id: 'aussagesatz',
      type: 'Aussagesatz',
      punct: '.',
      punctName: 'Punkt',
      it: 'Frase affermativa (racconta qualcosa)',
      example: 'Giraffen leben in Afrika.',
      color: '#2563eb',
      bg: '#dbeafe'
    },
    {
      id: 'fragesatz',
      type: 'Fragesatz',
      punct: '?',
      punctName: 'Fragezeichen',
      it: 'Frase interrogativa (fa una domanda)',
      example: 'Wann treffen wir uns?',
      color: '#d97706',
      bg: '#fef3c7'
    },
    {
      id: 'aufforderungssatz',
      type: 'Aufforderungssatz',
      punct: '!',
      punctName: 'Ausrufezeichen',
      it: 'Frase esclamativa / comando (dà un ordine)',
      example: 'Räum endlich dein Zimmer auf!',
      color: '#dc2626',
      bg: '#fee2e2'
    }
  ];

  const satzartenSentencesRaw = [
    {
      id: 'satz-1',
      textWithoutPunct: 'Giraffen leben in Afrika',
      punctuation: '.',
      type: 'Aussagesatz',
      it: 'Le giraffe vivono in Africa.'
    },
    {
      id: 'satz-2',
      textWithoutPunct: 'Hilfst du mir beim Abspülen',
      punctuation: '?',
      type: 'Fragesatz',
      it: 'Mi aiuti a lavare i piatti?'
    },
    {
      id: 'satz-3',
      textWithoutPunct: 'Räum endlich dein Zimmer auf',
      punctuation: '!',
      type: 'Aufforderungssatz',
      it: 'Metti finalmente in ordine la tua stanza!'
    },
    {
      id: 'satz-4',
      textWithoutPunct: 'Ich esse gerne Nudeln mit Tomatensoße',
      punctuation: '.',
      type: 'Aussagesatz',
      it: 'Mangio volentieri la pasta con il sugo di pomodoro.'
    },
    {
      id: 'satz-5',
      textWithoutPunct: 'Hör endlich auf damit',
      punctuation: '!',
      type: 'Aufforderungssatz',
      it: 'Smettila finalmente!'
    },
    {
      id: 'satz-6',
      textWithoutPunct: 'Lumpi, komm her',
      punctuation: '!',
      type: 'Aufforderungssatz',
      it: 'Lumpi, vieni qui!'
    },
    {
      id: 'satz-7',
      textWithoutPunct: 'Wann treffen wir uns',
      punctuation: '?',
      type: 'Fragesatz',
      it: 'Quando ci incontriamo?'
    },
    {
      id: 'satz-8',
      textWithoutPunct: 'Liest Daniel gerade in seinem neuen Buch',
      punctuation: '?',
      type: 'Fragesatz',
      it: 'Daniel sta leggendo proprio ora il suo nuovo libro?'
    },
    {
      id: 'satz-9',
      textWithoutPunct: 'Die kleine Hexe verwandelt ihren Raben in einen Regenschirm',
      punctuation: '.',
      type: 'Aussagesatz',
      it: 'La piccola strega trasforma il suo corvo in un ombrello.'
    }
  ];

  const satzartenBuildersRaw = [
    {
      id: 'build-1',
      type: 'Aussagesatz',
      punctuation: '.',
      tokens: ['Ale', 'lernt', 'heute', 'Deutsch'],
      scrambled: ['heute', 'Ale', 'Deutsch', 'lernt'],
      it: 'Ale oggi studia tedesco.'
    },
    {
      id: 'build-2',
      type: 'Aussagesatz',
      punctuation: '.',
      tokens: ['Der', 'Löwe', 'schläft', 'im', 'Gras'],
      scrambled: ['schläft', 'Der', 'Gras', 'im', 'Löwe'],
      it: 'Il leone dorme nell\'erba.'
    },
    {
      id: 'build-3',
      type: 'Fragesatz',
      punctuation: '?',
      tokens: ['Kommst', 'du', 'morgen', 'mit'],
      scrambled: ['morgen', 'mit', 'Kommst', 'du'],
      it: 'Vieni con noi domani?'
    },
    {
      id: 'build-4',
      type: 'Fragesatz',
      punctuation: '?',
      tokens: ['Wo', 'ist', 'mein', 'grüner', 'Hut'],
      scrambled: ['mein', 'Hut', 'Wo', 'grüner', 'ist'],
      it: 'Dov\'è il mio cappello verde?'
    },
    {
      id: 'build-5',
      type: 'Aufforderungssatz',
      punctuation: '!',
      tokens: ['Mach', 'bitte', 'das', 'Fenster', 'auf'],
      scrambled: ['das', 'Mach', 'auf', 'Fenster', 'bitte'],
      it: 'Apri per favore la finestra!'
    },
    {
      id: 'build-6',
      type: 'Aufforderungssatz',
      punctuation: '!',
      tokens: ['Gib', 'mir', 'bitte', 'den', 'Ball'],
      scrambled: ['den', 'bitte', 'Gib', 'Ball', 'mir'],
      it: 'Dammi per favore la palla!'
    }
  ];

  const satzarten = {
    rules: satzartenRules,
    sentences: satzartenSentencesRaw.map((s) => {
      const fullText = `${s.textWithoutPunct}${s.punctuation}`;
      return {
        ...s,
        fullText,
        audioSlug: p3PhraseToSlug(fullText)
      };
    }),
    builders: satzartenBuildersRaw.map((b) => {
      const fullText = `${b.tokens.join(' ')}${b.punctuation}`;
      return {
        ...b,
        fullText,
        audioSlug: p3PhraseToSlug(fullText)
      };
    })
  };

  // =========================================================================
  // MODULE 4: ARTIKEL & FÄLLE (Page 5 left — Trainingsheft für Deutschprofis)
  // =========================================================================
  const artikelNounsRaw = [
    { article: 'der', word: 'Planet', it: 'il pianeta', emoji: '🪐', img: 'images/de/p3/planet.jpg' },
    { article: 'die', word: 'Kanne', it: 'la brocca / teiera', emoji: '🫖', img: 'images/de/p3/kanne.jpg' },
    { article: 'die', word: 'Nudel', it: 'la pasta', emoji: '🍝', img: 'images/de/p3/nudel.jpg' },
    { article: 'der', word: 'Tee', it: 'il tè', emoji: '🍵', img: 'images/de/p3/tee.jpg' },
    { article: 'die', word: 'Butter', it: 'il burro', emoji: '🧈', img: 'images/de/p3/butter.jpg' },
    { article: 'das', word: 'Salz', it: 'il sale', emoji: '🧂', img: 'images/de/p3/salz.jpg' },
    { article: 'das', word: 'Märchen', it: 'la fiaba', emoji: '📖', img: 'images/de/p3/maerchen.jpg' },
    { article: 'die', word: 'Lupe', it: 'la lente d\'ingrandimento', emoji: '🔍', img: 'images/de/p3/lupe.jpg' },
    { article: 'die', word: 'Pause', it: 'la ricreazione / pausa', emoji: '⏸️', img: 'images/de/p3/pause.jpg' },
    { article: 'der', word: 'Wald', it: 'il bosco', emoji: '🌲', img: 'images/de/p3/wald.jpg' },
    { article: 'das', word: 'Schiff', it: 'la nave', emoji: '⛵', img: 'images/de/p3/schiff.jpg' },
    { article: 'der', word: 'Anker', it: 'l\'ancora', emoji: '⚓', img: 'images/de/p3/anker.jpg' },
    { article: 'die', word: 'Schule', it: 'la scuola', emoji: '🏫', img: 'images/de/p3/schule.jpg' },
    { article: 'das', word: 'Monster', it: 'il mostro', emoji: '👾', img: 'images/de/p3/monster.jpg' },
    { article: 'der', word: 'Hut', it: 'il cappello', emoji: '🎩', img: 'images/de/p3/hut.jpg' },
    { article: 'das', word: 'Ohr', it: 'l\'orecchio', emoji: '👂', img: 'images/de/p3/ohr.jpg' },
    { article: 'die', word: 'Rakete', it: 'il razzo', emoji: '🚀', img: 'images/de/p3/rakete.jpg' }
  ];

  const defIndefPairsRaw = [
    { word: 'Katze', article: 'die', indef: 'eine', it: 'il gatto / un gatto', emoji: '🐱', img: 'images/de/die-katze.jpg' },
    { word: 'Hut', article: 'der', indef: 'ein', it: 'il cappello / un cappello', emoji: '🎩', img: 'images/de/p3/hut.jpg' },
    { word: 'Ohr', article: 'das', indef: 'ein', it: 'l\'orecchio / un orecchio', emoji: '👂', img: 'images/de/p3/ohr.jpg' },
    { word: 'Rakete', article: 'die', indef: 'eine', it: 'il razzo / un razzo', emoji: '🚀', img: 'images/de/p3/rakete.jpg' }
  ];

  const caseSentencesRaw = [
    {
      id: 'case-1',
      character: 'Das kleine Gespenst',
      emoji: '👻',
      parts: ['Das kleine Gespenst schwebt über ', ' große Tanne.'],
      answers: ['eine'],
      fullText: 'Das kleine Gespenst schwebt über eine große Tanne.',
      it: 'Il piccolo fantasma fluttua sopra un grande abete.',
      hint: 'die Tanne (femminile) → eine'
    },
    {
      id: 'case-2',
      character: 'Die kleine Hexe',
      emoji: '🧙‍♀️',
      parts: ['Die kleine Hexe bereitete sich auf ', ' Zauberprüfung vor.'],
      answers: ['eine'],
      fullText: 'Die kleine Hexe bereitete sich auf eine Zauberprüfung vor.',
      it: 'La piccola strega si preparava per un esame di magia.',
      hint: 'die Zauberprüfung (femminile) → eine'
    },
    {
      id: 'case-3',
      character: 'Der Räuber Hotzenplotz',
      emoji: '🕵️',
      parts: ['Der Räuber Hotzenplotz wohnt in ', ' Versteck im Wald.'],
      answers: ['einem'],
      fullText: 'Der Räuber Hotzenplotz wohnt in einem Versteck im Wald.',
      it: 'Il brigante Hotzenplotz abita in un nascondiglio nel bosco.',
      hint: 'in + dativo neutro (das Versteck: dove abita?) → einem'
    },
    {
      id: 'case-4',
      character: 'Pippi Langstrumpf',
      emoji: '👧',
      parts: ['Pippi Langstrumpf hat ', ' kleinen Affen und ', ' Pferd.'],
      answers: ['einen', 'ein'],
      fullText: 'Pippi Langstrumpf hat einen kleinen Affen und ein Pferd.',
      it: 'Pippi Calzelunghe ha una piccola scimmia e un cavallo.',
      hint: 'der Affe (accusativo maschile: hat wen?) → einen; das Pferd (neutro) → ein'
    }
  ];

  const artikelCases = {
    articleColors: {
      der: { color: '#2563eb', bg: '#dbeafe', border: '#60a5fa', indef: 'ein' },
      die: { color: '#db2777', bg: '#fce7f3', border: '#f472b6', indef: 'eine' },
      das: { color: '#475569', bg: '#e2e8f0', border: '#94a3b8', indef: 'ein' }
    },
    nouns: artikelNounsRaw.map((n) => {
      const full = `${n.article} ${n.word}`;
      return {
        id: p3PhraseToSlug(full),
        article: n.article,
        indef: n.article === 'die' ? 'eine' : 'ein',
        word: n.word,
        it: n.it,
        emoji: n.emoji,
        img: n.img,
        audioSlug: p3PhraseToSlug(full),
        wordAudioSlug: p3PhraseToSlug(n.word)
      };
    }),
    defIndefPairs: defIndefPairsRaw.map((p) => {
      const defPhrase = `${p.article} ${p.word}`;
      const indefPhrase = `${p.indef} ${p.word}`;
      return {
        id: p3PhraseToSlug(p.word),
        ...p,
        defPhrase,
        indefPhrase,
        audioSlug: p3PhraseToSlug(defPhrase),
        indefAudioSlug: p3PhraseToSlug(indefPhrase)
      };
    }),
    caseOptions: ['ein', 'eine', 'einen', 'einem'],
    caseSentences: caseSentencesRaw.map((c) => ({
      ...c,
      audioSlug: p3PhraseToSlug(c.fullText)
    }))
  };

  // =========================================================================
  // MODULE 5: ADJEKTIVE & GEGENSÄTZE (Page 5 right — Trainingsheft P3)
  // =========================================================================
  const adjektiveWordsRaw = [
    // 12 exact PDF adjectives
    { word: 'wild', it: 'selvatico', hint: 'Come un leopardo nella savana!', emoji: '🐆', img: 'images/de/p3/wild.jpg' },
    { word: 'witzig', it: 'divertente / buffo', hint: 'Come un pagliaccio che fa ridere!', emoji: '🤡', img: 'images/de/p3/witzig.jpg' },
    { word: 'kalt', it: 'freddo', hint: 'Come un gelato ghiacciato!', emoji: '🍨', img: 'images/de/p3/kalt.jpg' },
    { word: 'sauer', it: 'aspro', hint: 'Il sapore del limone!', emoji: '🍋', img: 'images/de/p3/sauer.jpg' },
    { word: 'langsam', it: 'lento', hint: 'Come una lumaca che striscia piano!', emoji: '🐌', img: 'images/de/p3/langsam.jpg' },
    { word: 'schnell', it: 'veloce', hint: 'Come un\'auto da corsa!', emoji: '🏎️', img: 'images/de/p3/schnell.jpg' },
    { word: 'reif', it: 'maturo', hint: 'Una mela succosa pronta da raccogliere!', emoji: '🍎', img: 'images/de/p3/reif.jpg' },
    { word: 'nass', it: 'bagnato', hint: 'Come gocce d\'acqua sotto la pioggia!', emoji: '💧', img: 'images/de/p3/nass.jpg' },
    { word: 'warm', it: 'caldo', hint: 'Come un berretto di lana d\'inverno!', emoji: '🧶', img: 'images/de/p3/warm.jpg' },
    { word: 'fröhlich', it: 'allegro / felice', hint: 'Una bimba con un grande sorriso!', emoji: '😄', img: 'images/de/p3/froehlich.jpg' },
    { word: 'rund', it: 'rotondo', hint: 'Come un pallone da calcio!', emoji: '⚽', img: 'images/de/p3/rund.jpg' },
    { word: 'bunt', it: 'colorato', hint: 'Come un arcobaleno pieno di colori!', emoji: '🌈', img: 'images/de/p3/bunt.jpg' },
    // 8 expanded P3 adjectives for rich 10-run exam variability (all existing Pixar images)
    { word: 'groß', it: 'grande', hint: 'Come un enorme elefante nella savana!', emoji: '🐘', img: 'images/de/der-elefant.jpg' },
    { word: 'klein', it: 'piccolo', hint: 'Come un topolino piccolissimo!', emoji: '🐭', img: 'images/de/die-maus.jpg' },
    { word: 'stark', it: 'forte', hint: 'Come un orso potentissimo nel bosco!', emoji: '🐻', img: 'images/de/der-baer.jpg' },
    { word: 'süß', it: 'dolce / carino', hint: 'Come un gattino tenero e coccoloso!', emoji: '🐱', img: 'images/de/die-katze.jpg' },
    { word: 'rot', it: 'rosso', hint: 'Il colore brillante di una mela matura!', emoji: '🍎', img: 'images/de/der-apfel.jpg' },
    { word: 'grün', it: 'verde', hint: 'Il colore di una rana nello stagno!', emoji: '🐸', img: 'images/de/der-frosch.jpg' },
    { word: 'schlau', it: 'furbo / astuto', hint: 'Come una volpe intelligente nel bosco!', emoji: '🦊', img: 'images/de/der-fuchs.jpg' },
    { word: 'hoch', it: 'alto', hint: 'Come una giraffa che arriva in cima all\'albero!', emoji: '🦒', img: 'images/de/die-giraffe.jpg' }
  ];

  const nounPhrasesRaw = [
    {
      id: 'np-kinder',
      article: 'die',
      noun: 'Kinder',
      template: 'die ___ Kinder',
      best: 'fröhlichen',
      choices: ['fröhlichen', 'runden', 'sauren', 'reifen'],
      accepted: ['fröhlichen', 'witzigen', 'wilden', 'schnellen', 'kleinen', 'lauten', 'lieben', 'netten', 'guten'],
      it: 'i bambini allegri',
      emoji: '🧒',
      img: 'images/de/das-kind.jpg'
    },
    {
      id: 'np-loewe',
      article: 'der',
      noun: 'Löwe',
      template: 'der ___ Löwe',
      best: 'wilde',
      choices: ['wilde', 'saure', 'bunte', 'reife'],
      accepted: ['wilde', 'schnelle', 'große', 'laute', 'starke', 'mutige', 'gelbe', 'müde'],
      it: 'il leone selvatico',
      emoji: '🦁',
      img: 'images/de/der-loewe.jpg'
    },
    {
      id: 'np-rose',
      article: 'die',
      noun: 'Rose',
      template: 'die ___ Rose',
      best: 'bunte',
      choices: ['bunte', 'schnelle', 'witzige', 'laute'],
      accepted: ['bunte', 'rote', 'schöne', 'frische', 'kleine', 'duftende', 'rosa', 'gelbe'],
      it: 'la rosa colorata',
      emoji: '🌹',
      img: 'images/de/die-rose.jpg'
    },
    {
      id: 'np-getraenk',
      article: 'das',
      noun: 'Getränk',
      template: 'das ___ Getränk',
      best: 'kalte',
      choices: ['kalte', 'langsame', 'wilde', 'witzige'],
      accepted: ['kalte', 'warme', 'saure', 'süße', 'frische', 'leckere', 'heiße'],
      it: 'la bevanda fredda',
      emoji: '🥤',
      img: 'images/de/p3/kalt.jpg'
    },
    {
      id: 'np-mond',
      article: 'der',
      noun: 'Mond',
      template: 'der ___ Mond',
      best: 'runde',
      choices: ['runde', 'nasse', 'saure', 'langsame'],
      accepted: ['runde', 'helle', 'gelbe', 'große', 'volle', 'weiße'],
      it: 'la luna rotonda',
      emoji: '🌕',
      img: 'images/de/der-mond.jpg'
    },
    {
      id: 'np-haus',
      article: 'das',
      noun: 'Haus',
      template: 'das ___ Haus',
      best: 'bunte',
      choices: ['bunte', 'saure', 'reife', 'schnelle'],
      accepted: ['bunte', 'große', 'kleine', 'warme', 'alte', 'neue', 'saubere', 'hohe', 'schöne'],
      it: 'la casa colorata',
      emoji: '🏠',
      img: 'images/de/das-haus.jpg'
    }
  ];

  const oppositesRaw = [
    { left: 'reich', right: 'arm', itLeft: 'ricco', itRight: 'povero', emojiLeft: '👑', emojiRight: '🪙' },
    { left: 'jung', right: 'alt', itLeft: 'giovane', itRight: 'vecchio', emojiLeft: '👶', emojiRight: '👴' },
    { left: 'schwer', right: 'leicht', itLeft: 'pesante', itRight: 'leggero', emojiLeft: '🏋️', emojiRight: '🪶' },
    { left: 'leise', right: 'laut', itLeft: 'silenzioso', itRight: 'rumoroso', emojiLeft: '🤫', emojiRight: '📢' },
    { left: 'klein', right: 'groß', itLeft: 'piccolo', itRight: 'grande', emojiLeft: '🐜', emojiRight: '🐘' },
    { left: 'dunkel', right: 'hell', itLeft: 'scuro', itRight: 'chiaro', emojiLeft: '🌑', emojiRight: '☀️' },
    { left: 'sauber', right: 'schmutzig', itLeft: 'pulito', itRight: 'sporco', emojiLeft: '✨', emojiRight: '🥾' },
    { left: 'hoch', right: 'tief', itLeft: 'alto', itRight: 'profondo / basso', emojiLeft: '🏔️', emojiRight: '🕳️' }
  ];

  const adjektive = {
    words: adjektiveWordsRaw.map((a) => ({
      id: p3PhraseToSlug(a.word),
      ...a,
      audioSlug: p3PhraseToSlug(a.word)
    })),
    nounPhrases: nounPhrasesRaw.map((p) => {
      const fullText = p.template.replace('___', p.best);
      return {
        ...p,
        fullText,
        audioSlug: p3PhraseToSlug(fullText)
      };
    }),
    opposites: oppositesRaw.map((o) => ({
      id: `${p3PhraseToSlug(o.left)}-${p3PhraseToSlug(o.right)}`,
      ...o,
      audioSlugLeft: p3PhraseToSlug(o.left),
      audioSlugRight: p3PhraseToSlug(o.right)
    }))
  };

  // =========================================================================
  // MODULE 6: RECHTSCHREIBEN (Page 6 left — Trainingsheft P3)
  // =========================================================================
  const stSpRaw = [
    {
      word: 'Spinne',
      category: 'sp',
      trap: 'Sp',
      highlightIndices: [0, 1],
      note: 'Si pronuncia "Schp-" ma si scrive Sp!',
      it: 'il ragno',
      emoji: '🕷️',
      img: 'images/de/die-spinne.jpg'
    },
    {
      word: 'Pantoffeln',
      category: 'none',
      trap: null,
      highlightIndices: [],
      note: 'Trappola! Nessun St o Sp in Pantoffeln!',
      it: 'le pantofole',
      emoji: '🩴',
      img: 'images/de/p3/pantoffeln.jpg'
    },
    {
      word: 'Gespenst',
      category: 'sp',
      trap: 'sp',
      highlightIndices: [2, 3],
      alsoHasSt: true,
      secondaryHighlightIndices: [6, 7],
      note: 'Ha "sp" (Ge-spenst → Schp) e anche "st" in fondo!',
      it: 'il fantasma',
      emoji: '👻',
      img: 'images/de/p3/gespenst.jpg'
    },
    {
      word: 'Storch',
      category: 'st',
      trap: 'St',
      highlightIndices: [0, 1],
      note: 'Si pronuncia "Scht-" ma si scrive St!',
      it: 'la cicogna',
      emoji: '🪺',
      img: 'images/de/p3/storch.jpg'
    },
    {
      word: 'Bleistift',
      category: 'st',
      trap: 'st',
      highlightIndices: [4, 5],
      note: 'Blei-stift: la seconda sillaba inizia con st (Scht)!',
      it: 'la matita',
      emoji: '✏️',
      img: 'images/un-crayon.jpg'
    },
    {
      word: 'Spitzer',
      category: 'sp',
      trap: 'Sp',
      highlightIndices: [0, 1],
      note: 'Inizia con Sp (si legge Schp)!',
      it: 'il temperamatite',
      emoji: '✏️',
      img: 'images/de/p3/spitzer.jpg'
    },
    {
      word: 'Spritze',
      category: 'sp',
      trap: 'Sp',
      highlightIndices: [0, 1],
      note: 'Inizia con Sp (si legge Schp)!',
      it: 'la siringa',
      emoji: '💉',
      img: 'images/de/p3/spritze.jpg'
    },
    {
      word: 'Stern',
      category: 'st',
      trap: 'St',
      highlightIndices: [0, 1],
      note: 'Inizia con St (si legge Scht)!',
      it: 'la stella',
      emoji: '⭐',
      img: 'images/de/der-stern.jpg'
    },
    {
      word: 'Spaten',
      category: 'sp',
      trap: 'Sp',
      highlightIndices: [0, 1],
      note: 'Inizia con Sp (si legge Schp)!',
      it: 'la vanga',
      emoji: '⛏️',
      img: 'images/de/p3/spaten.jpg'
    },
    {
      word: 'Spiegel',
      category: 'sp',
      trap: 'Sp',
      highlightIndices: [0, 1],
      note: 'Inizia con Sp (e ha anche ie lungo)!',
      it: 'lo specchio',
      emoji: '🪞',
      img: 'images/de/p3/spiegel.jpg'
    },
    {
      word: 'Specht',
      category: 'sp',
      trap: 'Sp',
      highlightIndices: [0, 1],
      note: 'Inizia con Sp (si legge Schp)!',
      it: 'il picchio',
      emoji: '🐦',
      img: 'images/de/p3/specht.jpg'
    },
    {
      word: 'Stuhl',
      category: 'st',
      trap: 'St',
      highlightIndices: [0, 1],
      note: 'Inizia con St (si legge Scht)!',
      it: 'la sedia',
      emoji: '🪑',
      img: 'images/une-chaise.jpg'
    },
    // Expanded pool for rich 10-run variability & balanced St (7) / Sp (7) / none (6)
    {
      word: 'Stiefel',
      category: 'st',
      trap: 'St',
      highlightIndices: [0, 1],
      note: 'Inizia con St (si legge Scht)!',
      it: 'lo stivale',
      emoji: '🥾',
      img: 'images/de/p3/stiefel.jpg'
    },
    {
      word: 'Monster',
      category: 'st',
      trap: 'st',
      highlightIndices: [3, 4],
      note: 'Contiene "st" dentro Mons-ter (in mezzo alla parola si legge s-t, non Scht)!',
      it: 'il mostro',
      emoji: '👾',
      img: 'images/de/p3/monster.jpg'
    },
    {
      word: 'Fenster',
      category: 'st',
      trap: 'st',
      highlightIndices: [3, 4],
      note: 'Contiene "st" dentro Fens-ter (in mezzo alla parola si legge s-t, non Scht)!',
      it: 'la finestra',
      emoji: '🪟',
      img: 'images/une-fenetre.jpg'
    },
    {
      word: 'Schule',
      category: 'none',
      trap: null,
      highlightIndices: [],
      note: 'Trappola Sch-! Inizia con Sch, nessun St o Sp!',
      it: 'la scuola',
      emoji: '🏫',
      img: 'images/de/p3/schule.jpg'
    },
    {
      word: 'Schaf',
      category: 'none',
      trap: null,
      highlightIndices: [],
      note: 'Trappola Sch-! Schaf si scrive con Sch, non St/Sp!',
      it: 'la pecora',
      emoji: '🐑',
      img: 'images/de/das-schaf.jpg'
    },
    {
      word: 'Sonne',
      category: 'none',
      trap: null,
      highlightIndices: [],
      note: 'Trappola S-! Sonne inizia con S dolce, nessun St o Sp!',
      it: 'il sole',
      emoji: '☀️',
      img: 'images/de/die-sonne.jpg'
    },
    {
      word: 'Schiff',
      category: 'none',
      trap: null,
      highlightIndices: [],
      note: 'Trappola Sch-! Schiff inizia con Sch, nessun St o Sp!',
      it: 'la nave',
      emoji: '⛵',
      img: 'images/de/p3/schiff.jpg'
    },
    {
      word: 'Schnecke',
      category: 'none',
      trap: null,
      highlightIndices: [],
      note: 'Trappola Sch-! Schnecke inizia con Sch, non St/Sp!',
      it: 'la lumaca',
      emoji: '🐌',
      img: 'images/de/die-schnecke.jpg'
    }
  ];

  const ieWordsRaw = [
    // Balanced 50/50 mix: 8 'ie' words (long i) + 8 'i' words (short i & famous i-without-e exceptions)
    {
      word: 'Ziege',
      displayBefore: 'Z',
      displayAfter: 'ge',
      answer: 'ie',
      it: 'la capra',
      emoji: '🐐',
      img: 'images/de/p3/ziege.jpg',
      ruleHint: 'Ascolta la i lunga in Ziiiege → si scrive ie!'
    },
    {
      word: 'Tiger',
      displayBefore: 'T',
      displayAfter: 'ger',
      answer: 'i',
      it: 'la tigre',
      emoji: '🐯',
      img: 'images/de/der-tiger.jpg',
      ruleHint: 'Eccezione famosa! In Tiger la i è lunga ma si scrive senza e (solo i)!'
    },
    {
      word: 'Sieb',
      displayBefore: 'S',
      displayAfter: 'b',
      answer: 'ie',
      it: 'il colino',
      emoji: '🥣',
      img: 'images/de/p3/sieb.jpg',
      ruleHint: 'La i in Siiieb è lunga → si scrive ie!'
    },
    {
      word: 'Igel',
      displayBefore: '',
      displayAfter: 'gel',
      answer: 'i',
      it: 'il riccio',
      emoji: '🦔',
      img: 'images/de/der-igel.jpg',
      ruleHint: 'Eccezione famosa! Igel inizia con una I lunga ma si scrive solo I (senza e)!'
    },
    {
      word: 'Knie',
      displayBefore: 'Kn',
      displayAfter: '',
      answer: 'ie',
      it: 'il ginocchio',
      emoji: '🦵',
      img: 'images/de/p3/knie.jpg',
      ruleHint: 'La i finale in Kniiie è lunghissima → si scrive ie!'
    },
    {
      word: 'Pirat',
      displayBefore: 'P',
      displayAfter: 'rat',
      answer: 'i',
      it: 'il pirata',
      emoji: '🏴‍☠️',
      img: 'images/de/p3/pirat.jpg',
      ruleHint: 'Parola internazionale: Pirat si scrive sempre con una sola i!'
    },
    {
      word: 'Brief',
      displayBefore: 'Br',
      displayAfter: 'f',
      answer: 'ie',
      it: 'la lettera',
      emoji: '✉️',
      img: 'images/de/p3/brief.jpg',
      ruleHint: 'La i in Briiief è lunga → si scrive ie!'
    },
    {
      word: 'Fisch',
      displayBefore: 'F',
      displayAfter: 'sch',
      answer: 'i',
      it: 'il pesce',
      emoji: '🐟',
      img: 'images/de/der-fisch.jpg',
      ruleHint: 'La i in Fisch è corta e veloce (davanti a sch) → sempre solo i!'
    },
    {
      word: 'sieben',
      displayBefore: 's',
      displayAfter: 'ben',
      answer: 'ie',
      it: 'sette (7)',
      emoji: '7️⃣',
      img: 'images/de/p3/sieben.jpg',
      ruleHint: 'Il numero 7 (siiieben) ha la i lunga → si scrive ie!'
    },
    {
      word: 'Spinne',
      displayBefore: 'Sp',
      displayAfter: 'nne',
      answer: 'i',
      it: 'il ragno',
      emoji: '🕷️',
      img: 'images/de/die-spinne.jpg',
      ruleHint: 'Davanti alla doppia consonante (nn) la i è sempre corta → solo i!'
    },
    {
      word: 'Stiefel',
      displayBefore: 'St',
      displayAfter: 'fel',
      answer: 'ie',
      it: 'lo stivale',
      emoji: '🥾',
      img: 'images/de/p3/stiefel.jpg',
      ruleHint: 'La i in Stiiiefel è lunga → si scrive ie!'
    },
    {
      word: 'Giraffe',
      displayBefore: 'G',
      displayAfter: 'raffe',
      answer: 'i',
      it: 'la giraffa',
      emoji: '🦒',
      img: 'images/de/die-giraffe.jpg',
      ruleHint: 'Parola straniera/animale: Giraffe si scrive con una sola i!'
    },
    {
      word: 'Fliege',
      displayBefore: 'Fl',
      displayAfter: 'ge',
      answer: 'ie',
      it: 'la mosca',
      emoji: '🪰',
      img: 'images/de/p3/fliege.jpg',
      ruleHint: 'La i in Fliiiege è lunga → si scrive ie!'
    },
    {
      word: 'Zitrone',
      displayBefore: 'Z',
      displayAfter: 'trone',
      answer: 'i',
      it: 'il limone',
      emoji: '🍋',
      img: 'images/de/p3/zitrone.jpg',
      ruleHint: 'In Zitrone l\'accento è sulla o, la i non è allungata → solo i!'
    },
    {
      word: 'Biene',
      displayBefore: 'B',
      displayAfter: 'ne',
      answer: 'ie',
      it: 'l\'ape',
      emoji: '🐝',
      img: 'images/de/die-biene.jpg',
      ruleHint: 'La i in Biiieene è lunga → si scrive ie!'
    },
    {
      word: 'Kind',
      displayBefore: 'K',
      displayAfter: 'nd',
      answer: 'i',
      it: 'il bambino',
      emoji: '🧒',
      img: 'images/de/das-kind.jpg',
      ruleHint: 'La i in Kind è corta (davanti a nd) → sempre solo i!'
    },
    {
      word: 'Spiegel',
      displayBefore: 'Sp',
      displayAfter: 'gel',
      answer: 'ie',
      it: 'lo specchio',
      emoji: '🪞',
      img: 'images/de/p3/spiegel.jpg',
      ruleHint: 'La i in Spiiiegel è lunga → si scrive ie!'
    },
    {
      word: 'Pinguin',
      displayBefore: 'P',
      displayAfter: 'nguin',
      answer: 'i',
      it: 'il pinguino',
      emoji: '🐧',
      img: 'images/de/der-pinguin.jpg',
      ruleHint: 'La i in Pinguin è corta (davanti a ng) → sempre solo i!'
    },
    {
      word: 'Schnabeltier',
      displayBefore: 'Schnabelt',
      displayAfter: 'r',
      answer: 'ie',
      it: 'l\'ornitorinco',
      emoji: '🐾',
      img: 'images/de/p3/schnabeltier-win.jpg',
      ruleHint: 'In Schnabeltiiier (Tier = animale) la i è lunga → si scrive ie!'
    },
    {
      word: 'Pilz',
      displayBefore: 'P',
      displayAfter: 'lz',
      answer: 'i',
      it: 'il fungo',
      emoji: '🍄',
      img: 'images/de/der-pilz.jpg',
      ruleHint: 'La i in Pilz è corta (davanti a lz) → sempre solo i!'
    }
  ];

  const endingWordsRaw = [
    // 6 exact PDF words
    { word: 'Ampel', stem: 'Amp', ending: 'el', bonus: false, it: 'il semaforo', emoji: '🚦', img: 'images/de/die-ampel.jpg' },
    { word: 'Käfer', stem: 'Käf', ending: 'er', bonus: false, it: 'il coleottero', emoji: '🪲', img: 'images/de/der-kaefer.jpg' },
    { word: 'laufen', stem: 'lauf', ending: 'en', bonus: false, it: 'correre', emoji: '🏃', img: 'images/de/p3/laufen.jpg' },
    { word: 'Gabel', stem: 'Gab', ending: 'el', bonus: false, it: 'la forchetta', emoji: '🍴', img: 'images/de/p3/gabel.jpg' },
    { word: 'Fenster', stem: 'Fenst', ending: 'er', bonus: false, it: 'la finestra', emoji: '🪟', img: 'images/une-fenetre.jpg' },
    { word: 'malen', stem: 'mal', ending: 'en', bonus: false, it: 'dipingere / disegnare', emoji: '🎨', img: 'images/de/p3/malen.jpg' },
    // 6 bonus words (Ex 4: Finde zu jeder Endung noch je zwei Beispiele!)
    { word: 'Apfel', stem: 'Apf', ending: 'el', bonus: true, it: 'la mela', emoji: '🍎', img: 'images/de/der-apfel.jpg' },
    { word: 'Lehrer', stem: 'Lehr', ending: 'er', bonus: true, it: 'il maestro', emoji: '👨‍🏫', img: 'images/de/der-lehrer.jpg' },
    { word: 'singen', stem: 'sing', ending: 'en', bonus: true, it: 'cantare', emoji: '🎵', img: null },
    { word: 'Mantel', stem: 'Mant', ending: 'el', bonus: true, it: 'il cappotto', emoji: '🧥', img: null },
    { word: 'Teller', stem: 'Tell', ending: 'er', bonus: true, it: 'il piatto', emoji: '🍽️', img: null },
    { word: 'spielen', stem: 'spiel', ending: 'en', bonus: true, it: 'giocare', emoji: '🎲', img: null },
    { word: 'Vogel', stem: 'Vog', ending: 'el', bonus: true, it: 'l\'uccello', emoji: '🐦', img: 'images/de/der-vogel.jpg' },
    { word: 'Tiger', stem: 'Tig', ending: 'er', bonus: true, it: 'la tigre', emoji: '🐯', img: 'images/de/der-tiger.jpg' },
    { word: 'schwimmen', stem: 'schwimm', ending: 'en', bonus: true, it: 'nuotare', emoji: '🏊', img: null }
  ];

  const rechtschreiben = {
    stSpWords: stSpRaw.map((w) => ({
      id: p3PhraseToSlug(w.word),
      ...w,
      audioSlug: p3PhraseToSlug(w.word)
    })),
    ieWords: ieWordsRaw.map((w) => ({
      id: p3PhraseToSlug(w.word),
      ...w,
      stemBefore: w.displayBefore,
      stemAfter: w.displayAfter,
      missing: w.answer,
      options: ['i', 'ie'],
      audioSlug: p3PhraseToSlug(w.word)
    })),
    endingWords: endingWordsRaw.map((w) => ({
      id: p3PhraseToSlug(w.word),
      ...w,
      audioSlug: p3PhraseToSlug(w.word)
    }))
  };

  // =========================================================================
  // MODULE 7: LESETRAINING (Page 6 right — Trainingsheft P3)
  // 12 exact PDF statements: reading correct letters bottom-to-top spells
  // S-C-H-N-A-B-E-L-T-I-E-R (SCHNABELTIER = Platypus / Ornitorinco!)
  // =========================================================================
  const secretStatementsRaw = [
    {
      id: 'lese-1',
      text: 'Hunde, Katzen und Mäuse sind keine Vögel.',
      isTrue: true,
      letterRichtig: 'R',
      letterFalsch: 'P',
      it: 'Cani, gatti e topi non sono uccelli.',
      explanation: 'Richtig! Sono mammiferi, non uccelli → lettera R.'
    },
    {
      id: 'lese-2',
      text: 'Die Schule beginnt am frühen Abend.',
      isTrue: false,
      letterRichtig: 'A',
      letterFalsch: 'E',
      it: 'La scuola inizia di prima sera.',
      explanation: 'Falsch! La scuola inizia la mattina (am Morgen) → lettera E.'
    },
    {
      id: 'lese-3',
      text: 'Alle Kinder an unserer Schule haben braune Haare.',
      isTrue: false,
      letterRichtig: 'P',
      letterFalsch: 'I',
      it: 'Tutti i bambini della nostra scuola hanno i capelli castani.',
      explanation: 'Falsch! Ci sono anche bambini biondi, neri o rossi → lettera I.'
    },
    {
      id: 'lese-4',
      text: 'Berlin ist eine Stadt in Deutschland.',
      isTrue: true,
      letterRichtig: 'T',
      letterFalsch: 'A',
      it: 'Berlino è una città in Germania.',
      explanation: 'Richtig! Berlino è la capitale della Germania → lettera T.'
    },
    {
      id: 'lese-5',
      text: 'Ich gehe seit einem Monat in den Kindergarten.',
      isTrue: false,
      letterRichtig: 'G',
      letterFalsch: 'L',
      it: 'Vado all\'asilo da un mese.',
      explanation: 'Falsch! Sei un Deutschprofi di 3ª elementare, non all\'asilo! → lettera L.'
    },
    {
      id: 'lese-6',
      text: 'Weihnachten wird im Winter gefeiert.',
      isTrue: true,
      letterRichtig: 'E',
      letterFalsch: 'I',
      it: 'Il Natale si festeggia in inverno.',
      explanation: 'Richtig! Il 25 dicembre è in inverno → lettera E.'
    },
    {
      id: 'lese-7',
      text: 'Die Tanne ist ein Nadelbaum.',
      isTrue: true,
      letterRichtig: 'B',
      letterFalsch: 'E',
      it: 'L\'abete è una conifera (albero con gli aghi).',
      explanation: 'Richtig! L\'abete ha gli aghi (Nadeln) → lettera B.'
    },
    {
      id: 'lese-8',
      text: 'Mit dem Computer kann man Texte schreiben.',
      isTrue: true,
      letterRichtig: 'A',
      letterFalsch: 'N',
      it: 'Con il computer si possono scrivere testi.',
      explanation: 'Richtig! Con la tastiera del computer si scrivono testi → lettera A.'
    },
    {
      id: 'lese-9',
      text: 'Klavier, Gitarre und Blockflöte zählen zu den Werkzeugen.',
      isTrue: false,
      letterRichtig: 'T',
      letterFalsch: 'N',
      it: 'Pianoforte, chitarra e flauto dolce sono attrezzi da lavoro.',
      explanation: 'Falsch! Sono strumenti musicali (Musikinstrumente), non attrezzi! → lettera N.'
    },
    {
      id: 'lese-10',
      text: 'Gänseblümchen sind Pflanzen.',
      isTrue: true,
      letterRichtig: 'H',
      letterFalsch: 'O',
      it: 'Le margheritine sono piante.',
      explanation: 'Richtig! Le margheritine sono fiori e piante → lettera H.'
    },
    {
      id: 'lese-11',
      text: 'Die Dinosaurier sind schon lange ausgestorben.',
      isTrue: true,
      letterRichtig: 'C',
      letterFalsch: 'R',
      it: 'I dinosauri sono estinti da molto tempo.',
      explanation: 'Richtig! Si sono estinti milioni di anni fa → lettera C.'
    },
    {
      id: 'lese-12',
      text: 'Alle Erwachsenen essen morgens Kartoffeln und Spinat.',
      isTrue: false,
      letterRichtig: 'E',
      letterFalsch: 'S',
      it: 'Tutti gli adulti mangiano patate e spinaci al mattino.',
      explanation: 'Falsch! A colazione non mangiano tutti patate e spinaci! → lettera S.'
    }
  ];

  const autumnStatementsRaw = [
    {
      id: 'herbst-1',
      text: 'Der Junge lacht.',
      isTrue: false,
      it: 'Il ragazzo ride.',
      explanation: 'Falsch! Nell\'immagine c\'è una bambina (ein Mädchen), non un ragazzo!'
    },
    {
      id: 'herbst-2',
      text: 'Hinter der Sonnenblume steht ein Mädchen.',
      isTrue: true,
      it: 'Dietro al girasole c\'è una bambina.',
      explanation: 'Richtig! La bambina sorridente è proprio dietro al grande girasole.'
    },
    {
      id: 'herbst-3',
      text: 'Neben dem Kürbis befindet sich ein Hund.',
      isTrue: false,
      it: 'Accanto alla zucca c\'è un cane.',
      explanation: 'Falsch! Accanto alla zucca c\'è un riccio (ein Igel), non un cane!'
    },
    {
      id: 'herbst-4',
      text: 'Eine Eichel liegt am Boden.',
      isTrue: true,
      it: 'Una ghianda è posata per terra.',
      explanation: 'Richtig! C\'è una piccola ghianda autunnale a terra vicino al riccio.'
    },
    {
      id: 'herbst-5',
      text: 'Es ist nicht Winter.',
      isTrue: true,
      it: 'Non è inverno.',
      explanation: 'Richtig! È autunno (Herbst), con girasole, zucca e foglie arancioni!'
    },
    {
      id: 'herbst-6',
      text: 'Der Vogel steht auf einem Kuchen.',
      isTrue: false,
      it: 'L\'uccellino è in piedi su una torta.',
      explanation: 'Falsch! Attenzione alla trappola "Kuchen" (torta) vs "Kürbis" (zucca)!'
    },
    {
      id: 'herbst-7',
      text: 'Die Sonnenblume ist nicht klein.',
      isTrue: true,
      it: 'Il girasole non è piccolo.',
      explanation: 'Richtig! "nicht klein" significa grande — e il girasole è altissimo!'
    }
  ];

  const lesetraining = {
    secretWord: 'SCHNABELTIER',
    secretWordIt: 'l\'ornitorinco',
    readOrder: 'bottom-to-top',
    winImage: 'images/de/p3/schnabeltier-win.jpg',
    winAudioSlug: p3PhraseToSlug('Schnabeltier'),
    secretStatements: secretStatementsRaw.map((s) => ({
      ...s,
      audioSlug: p3PhraseToSlug(s.text)
    })),
    autumnScene: {
      img: 'images/de/p3/autumn-scene.jpg',
      title: 'Herbstbild — Welche Sätze passen zum Bild?',
      it: 'Scena autunnale — Quali frasi corrispondono all\'immagine?',
      statements: autumnStatementsRaw.map((s) => ({
        ...s,
        audioSlug: p3PhraseToSlug(s.text)
      }))
    }
  };

  // Single source of truth for all static gemini-3.8-flash-tts clips in audio/de/p3/
  function collectAllAudioPhrases() {
    const map = new Map();
    function add(text, styleType) {
      const clean = String(text || '').trim();
      if (!clean) return;
      const slug = p3PhraseToSlug(clean);
      if (!map.has(slug)) {
        map.set(slug, { slug, text: clean, styleType: styleType || 'word' });
      }
    }

    // 1. Silben
    for (const w of silben.arcWords) add(w.word, 'word');
    add(silben.goldenRule.fullText, 'sentence');
    for (const w of silben.gridWords) add(w.word, 'word');
    for (const w of silben.giantWords) add(w.word, 'word');

    // 2. ABC
    for (const g of abc.sortGroups) {
      for (const it of g.items) add(it.word, 'word');
    }

    // 3. Satzarten
    for (const s of satzarten.sentences) add(s.fullText, 'sentence');
    for (const b of satzarten.builders) add(b.fullText, 'sentence');

    // 4. Artikel & Fälle
    for (const n of artikelCases.nouns) {
      add(`${n.article} ${n.word}`, 'word');
      add(n.word, 'word');
    }
    for (const p of artikelCases.defIndefPairs) {
      add(p.defPhrase, 'word');
      add(p.indefPhrase, 'word');
    }
    for (const c of artikelCases.caseSentences) add(c.fullText, 'sentence');

    // 5. Adjektive
    for (const a of adjektive.words) add(a.word, 'word');
    for (const p of adjektive.nounPhrases) add(p.fullText, 'sentence');
    for (const o of adjektive.opposites) {
      add(o.left, 'word');
      add(o.right, 'word');
    }

    // 6. Rechtschreiben
    for (const w of rechtschreiben.stSpWords) add(w.word, 'word');
    for (const w of rechtschreiben.ieWords) add(w.word, 'word');
    for (const w of rechtschreiben.endingWords) add(w.word, 'word');

    // 7. Lesetraining
    add('Schnabeltier', 'word');
    for (const s of lesetraining.secretStatements) add(s.text, 'sentence');
    for (const s of lesetraining.autumnScene.statements) add(s.text, 'sentence');

    return [...map.values()];
  }

  const exported = {
    AUDIO_BASE,
    STAGES,
    p3PhraseToSlug,
    getP3AudioPath,
    tokenizePhonics,
    collectAllAudioPhrases,
    silben,
    abc,
    satzarten,
    artikelCases,
    adjektive,
    rechtschreiben,
    lesetraining
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (root) {
    root.GERMAN_P3_DATA = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
