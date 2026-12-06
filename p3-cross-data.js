// p3-cross-data.js — Cross-Pollinated P3 Data Engine (Sillabe IT/FR, Contrari IT/FR/EN, Punteggiatura IT/FR/EN)
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.P3_CROSS_DATA = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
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

  function getAudioPath(slugOrText, lang = 'it') {
    const dir = AUDIO_DIRS[lang] || AUDIO_DIRS.it;
    const slug = /^[a-z0-9-]+$/.test(String(slugOrText || ''))
      ? String(slugOrText)
      : phraseToSlug(slugOrText);
    return `${dir}${slug}.mp3`;
  }

  function makeSyllableWord(syllables, it, en, emoji, lang) {
    const word = syllables.join('');
    const splitIndices = [];
    let acc = 0;
    for (let i = 0; i < syllables.length - 1; i++) {
      acc += syllables[i].length;
      splitIndices.push(acc);
    }
    return {
      id: `${lang}-syl-${phraseToSlug(word)}`,
      word,
      syllables,
      splitIndices,
      count: syllables.length,
      it,
      en,
      emoji,
      lang,
      audioSlug: phraseToSlug(word)
    };
  }

  const SILLABE = {
    it: [
      makeSyllableWord(['far', 'fal', 'la'], 'insetto colorato', 'butterfly', '🦋', 'it'),
      makeSyllableWord(['gi', 'ra', 'so', 'le'], 'fiore giallo alto', 'sunflower', '🌻', 'it'),
      makeSyllableWord(['tar', 'ta', 'ru', 'ga'], 'rettile lento', 'turtle', '🐢', 'it'),
      makeSyllableWord(['e', 'le', 'fan', 'te'], 'grande mammifero grigio', 'elephant', '🐘', 'it'),
      makeSyllableWord(['po', 'mo', 'do', 'ro'], 'ortaggio rosso', 'tomato', '🍅', 'it'),
      makeSyllableWord(['cioc', 'co', 'la', 'ta'], 'dolce al cacao', 'chocolate', '🍫', 'it'),
      makeSyllableWord(['bi', 'ci', 'clet', 'ta'], 'mezzo a due ruote', 'bicycle', '🚲', 'it'),
      makeSyllableWord(['ar', 'co', 'ba', 'le', 'no'], 'sette colori nel cielo', 'rainbow', '🌈', 'it'),
      makeSyllableWord(['co', 'ni', 'glio'], 'animale con orecchie lunghe', 'rabbit', '🐰', 'it'),
      makeSyllableWord(['fra', 'go', 'la'], 'frutto rosso estivo', 'strawberry', '🍓', 'it'),
      makeSyllableWord(['cap', 'pel', 'lo'], 'copricapo', 'hat', '🎩', 'it'),
      makeSyllableWord(['ca', 'val', 'lo'], 'animale che galoppa', 'horse', '🐴', 'it'),
      makeSyllableWord(['del', 'fi', 'no'], 'nuotatore marino', 'dolphin', '🐬', 'it'),
      makeSyllableWord(['mon', 'ta', 'gna'], 'cima innevata', 'mountain', '🏔️', 'it'),
      makeSyllableWord(['qua', 'der', 'no'], 'fogli per scrivere', 'notebook', '📓', 'it'),
      makeSyllableWord(['ma', 'ti', 'ta'], 'strumento per disegnare', 'pencil', '✏️', 'it'),
      makeSyllableWord(['fi', 'ne', 'stra'], 'vetro sulla parete', 'window', '🪟', 'it'),
      makeSyllableWord(['om', 'brel', 'lo'], 'ripara dalla pioggia', 'umbrella', '☂️', 'it'),
      makeSyllableWord(['ge', 'la', 'to'], 'dolce freddo estivo', 'ice cream', '🍨', 'it'),
      makeSyllableWord(['di', 'no', 'sau', 'ro'], 'rettile preistorico', 'dinosaur', '🦕', 'it')
    ],
    fr: [
      makeSyllableWord(['pa', 'pil', 'lon'], 'la farfalla', 'butterfly', '🦋', 'fr'),
      makeSyllableWord(['tor', 'tue'], 'la tartaruga', 'turtle', '🐢', 'fr'),
      makeSyllableWord(['cho', 'co', 'lat'], 'la cioccolata', 'sweet cocoa treat', '🍫', 'fr'),
      makeSyllableWord(['é', 'lé', 'phant'], "l'elefante", 'giant grey trunk mammal', '🐘', 'fr'),
      makeSyllableWord(['to', 'ma', 'te'], 'il pomodoro', 'red garden fruit', '🍅', 'fr'),
      makeSyllableWord(['ca', 'rot', 'te'], 'la carota', 'orange crunchy root', '🥕', 'fr'),
      makeSyllableWord(['ba', 'na', 'ne'], 'la banana', 'yellow curved fruit', '🍌', 'fr'),
      makeSyllableWord(['fro', 'ma', 'ge'], 'il formaggio', 'yellow dairy cheese', '🧀', 'fr'),
      makeSyllableWord(['car', 'ta', 'ble'], 'lo zaino', 'school backpack', '🎒', 'fr'),
      makeSyllableWord(['ca', 'hier'], 'il quaderno', 'exercise notebook', '📓', 'fr'),
      makeSyllableWord(['ta', 'bleau'], 'la lavagna', 'classroom blackboard', '🏫', 'fr'),
      makeSyllableWord(['gâ', 'teau'], 'la torta', 'birthday cake', '🎂', 'fr'),
      makeSyllableWord(['pou', 'let'], 'il pollo', 'roasted chicken', '🍗', 'fr'),
      makeSyllableWord(['pois', 'son'], 'il pesce', 'swimming fish', '🐟', 'fr'),
      makeSyllableWord(['la', 'pin'], 'il coniglio', 'fluffy rabbit', '🐰', 'fr'),
      makeSyllableWord(['che', 'val'], 'il cavallo', 'galloping horse', '🐴', 'fr'),
      makeSyllableWord(['re', 'nard'], 'la volpe', 'clever red fox', '🦊', 'fr'),
      makeSyllableWord(['mer', 'cre', 'di'], 'mercoledì', 'Wednesday', '📅', 'fr'),
      makeSyllableWord(['ven', 'dre', 'di'], 'venerdì', 'Friday', '📅', 'fr'),
      makeSyllableWord(['di', 'man', 'che'], 'domenica', 'Sunday', '☀️', 'fr')
    ]
  };

  function makeOpposite(word, opposite, it, en, emoji, lang) {
    return {
      id: `${lang}-opp-${phraseToSlug(word)}-${phraseToSlug(opposite)}`,
      word,
      opposite,
      it,
      en,
      emoji,
      lang,
      audioSlug: phraseToSlug(opposite)
    };
  }

  const CONTRARI = {
    it: [
      makeOpposite('caldo', 'freddo', 'opposto di alta temperatura', 'hot', '🔥', 'it'),
      makeOpposite('grande', 'piccolo', 'opposto di enorme', 'big', '🐘', 'it'),
      makeOpposite('veloce', 'lento', 'opposto di rapido', 'fast', '⚡', 'it'),
      makeOpposite('alto', 'basso', 'opposto di elevato', 'tall', '🦒', 'it'),
      makeOpposite('felice', 'triste', 'opposto di allegro', 'happy', '😊', 'it'),
      makeOpposite('pulito', 'sporco', 'opposto di lavato', 'clean', '✨', 'it'),
      makeOpposite('pesante', 'leggero', 'opposto di molto peso', 'heavy', '🏋️', 'it'),
      makeOpposite('ricco', 'povero', 'opposto di benestante', 'rich', '👑', 'it'),
      makeOpposite('giovane', 'vecchio', 'opposto di ragazzo', 'young', '🧒', 'it'),
      makeOpposite('chiaro', 'scuro', 'opposto di luminoso', 'bright', '☀️', 'it'),
      makeOpposite('pieno', 'vuoto', 'opposto di colmo', 'full', '🥛', 'it'),
      makeOpposite('aperto', 'chiuso', 'opposto di spalancato', 'open', '🚪', 'it'),
      makeOpposite('duro', 'morbido', 'opposto di rigido', 'hard', '🪨', 'it'),
      makeOpposite('dolce', 'amaro', 'opposto di zuccherato', 'sweet', '🍯', 'it'),
      makeOpposite('nuovo', 'usato', 'opposto di appena comprato', 'new', '🆕', 'it'),
      makeOpposite('lungo', 'corto', 'opposto di esteso', 'long', '📏', 'it'),
      makeOpposite('bagnato', 'asciutto', 'opposto di zuppo', 'wet', '💧', 'it'),
      makeOpposite('forte', 'debole', 'opposto di muscoloso', 'strong', '💪', 'it'),
      makeOpposite('vicino', 'lontano', 'opposto di accanto', 'near', '📍', 'it'),
      makeOpposite('rumoroso', 'silenzioso', 'opposto di chiassoso', 'noisy', '🔊', 'it')
    ],
    fr: [
      makeOpposite('chaud', 'froid', 'caldo', 'hot', '🔥', 'fr'),
      makeOpposite('grand', 'petit', 'grande', 'big', '🐘', 'fr'),
      makeOpposite('rapide', 'lent', 'veloce', 'fast', '⚡', 'fr'),
      makeOpposite('haut', 'bas', 'alto', 'high', '🦒', 'fr'),
      makeOpposite('heureux', 'triste', 'felice', 'happy', '😊', 'fr'),
      makeOpposite('propre', 'sale', 'pulito', 'clean', '✨', 'fr'),
      makeOpposite('lourd', 'léger', 'pesante', 'heavy', '🏋️', 'fr'),
      makeOpposite('riche', 'pauvre', 'ricco', 'wealthy', '👑', 'fr'),
      makeOpposite('jeune', 'vieux', 'giovane', 'young', '🧒', 'fr'),
      makeOpposite('clair', 'sombre', 'chiaro', 'bright', '☀️', 'fr'),
      makeOpposite('plein', 'vide', 'pieno', 'full', '🥛', 'fr'),
      makeOpposite('ouvert', 'fermé', 'aperto', 'open', '🚪', 'fr'),
      makeOpposite('dur', 'doux', 'duro', 'hard', '🪨', 'fr'),
      makeOpposite('sucré', 'salé', 'dolce', 'sweet', '🍯', 'fr'),
      makeOpposite('nouveau', 'ancien', 'nuovo', 'brand new', '🆕', 'fr'),
      makeOpposite('long', 'court', 'lungo', 'tall / lengthy', '📏', 'fr'),
      makeOpposite('mouillé', 'sec', 'bagnato', 'wet', '💧', 'fr'),
      makeOpposite('fort', 'faible', 'forte', 'strong', '💪', 'fr'),
      makeOpposite('proche', 'loin', 'vicino', 'near', '📍', 'fr'),
      makeOpposite('bruyant', 'calme', 'rumoroso', 'noisy', '🔊', 'fr')
    ],
    en: [
      makeOpposite('hot', 'cold', 'caldo', 'high temperature', '🔥', 'en'),
      makeOpposite('big', 'small', 'grande', 'huge size', '🐘', 'en'),
      makeOpposite('fast', 'slow', 'veloce', 'quick speed', '⚡', 'en'),
      makeOpposite('tall', 'short', 'alto', 'great height', '🦒', 'en'),
      makeOpposite('happy', 'sad', 'felice', 'joyful mood', '😊', 'en'),
      makeOpposite('clean', 'dirty', 'pulito', 'spotless', '✨', 'en'),
      makeOpposite('heavy', 'light', 'pesante', 'hard to lift', '🏋️', 'en'),
      makeOpposite('rich', 'poor', 'ricco', 'lots of gold', '👑', 'en'),
      makeOpposite('young', 'old', 'giovane', 'early age', '🧒', 'en'),
      makeOpposite('bright', 'dark', 'luminoso', 'full of light', '☀️', 'en'),
      makeOpposite('full', 'empty', 'pieno', 'filled to top', '🥛', 'en'),
      makeOpposite('open', 'closed', 'aperto', 'wide unlocked', '🚪', 'en'),
      makeOpposite('hard', 'soft', 'duro', 'solid rock', '🪨', 'en'),
      makeOpposite('sweet', 'sour', 'dolce', 'sugary taste', '🍯', 'en'),
      makeOpposite('brave', 'shy', 'coraggioso', 'fearless hero', '🦁', 'en'),
      makeOpposite('wet', 'dry', 'bagnato', 'soaked in water', '💧', 'en'),
      makeOpposite('strong', 'weak', 'forte', 'mighty muscles', '💪', 'en'),
      makeOpposite('near', 'far', 'vicino', 'right next to', '📍', 'en'),
      makeOpposite('loud', 'quiet', 'rumoroso', 'very noisy', '🔊', 'en'),
      makeOpposite('early', 'late', 'presto', 'before time', '⏰', 'en')
    ]
  };

  function makeSentence(stem, punctuation, emoji, lang) {
    const fullText = `${stem}${punctuation}`;
    return {
      id: `${lang}-pun-${phraseToSlug(stem)}`,
      stem,
      punctuation,
      fullText,
      emoji,
      lang,
      audioSlug: phraseToSlug(stem)
    };
  }

  const PUNTEGGIATURA = {
    it: [
      // 7 .
      makeSentence('Le giraffe vivono nella savana', '.', '🦒', 'it'),
      makeSentence('Alessandro studia il tedesco ogni mattina', '.', '📚', 'it'),
      makeSentence('Il gatto dorme sul divano morbido', '.', '🐱', 'it'),
      makeSentence('Oggi mangiamo la pasta al pomodoro', '.', '🍝', 'it'),
      makeSentence('Il lago di Zurigo è calmo e azzurro', '.', '🌊', 'it'),
      makeSentence('La tartaruga cammina lentamente nel prato', '.', '🐢', 'it'),
      makeSentence('Sebastian disegna un drago verde', '.', '🐉', 'it'),
      // 7 ?
      makeSentence('Mi aiuti a preparare lo zaino', '?', '🎒', 'it'),
      makeSentence('Quando andiamo al parco in bicicletta', '?', '🚲', 'it'),
      makeSentence('Dove hai nascosto la chiave d\'oro', '?', '🔑', 'it'),
      makeSentence('Vuoi una fetta di torta alle mele', '?', '🎂', 'it'),
      makeSentence('Quante sillabe ha la parola farfalla', '?', '🦋', 'it'),
      makeSentence('Hai visto il riccio dietro la zucca', '?', '🦔', 'it'),
      makeSentence('Qual è il tuo animale preferito', '?', '🐾', 'it'),
      // 7 !
      makeSentence('Metti subito in ordine la tua cameretta', '!', '🧹', 'it'),
      makeSentence('Attento al drago dietro la porta', '!', '🔥', 'it'),
      makeSentence('Che bellissimo arcobaleno nel cielo', '!', '🌈', 'it'),
      makeSentence('Corri veloce prima che piova', '!', '🌧️', 'it'),
      makeSentence('Evviva, abbiamo vinto la medaglia d\'oro', '!', '🥇', 'it'),
      makeSentence('Fermati subito al semaforo rosso', '!', '🚦', 'it'),
      makeSentence('Che buona questa cioccolata calda', '!', '🍫', 'it')
    ],
    fr: [
      // 7 .
      makeSentence('Les girafes vivent en Afrique', '.', '🦒', 'fr'),
      makeSentence('Le chat dort sur la chaise', '.', '🐱', 'fr'),
      makeSentence('Nous mangeons du poulet avec des frites', '.', '🍗', 'fr'),
      makeSentence('Alessandro lit un beau livre français', '.', '📖', 'fr'),
      makeSentence('Le soleil brille dans le ciel bleu', '.', '☀️', 'fr'),
      makeSentence('La tortue marche doucement dans le jardin', '.', '🐢', 'fr'),
      makeSentence('Sebastian dessine un papillon coloré', '.', '🦋', 'fr'),
      // 7 ?
      makeSentence('Est-ce que tu aimes les fraises', '?', '🍓', 'fr'),
      makeSentence('Où est ton cartable bleu', '?', '🎒', 'fr'),
      makeSentence('Quand allons-nous au parc ensemble', '?', '🚲', 'fr'),
      makeSentence('Combien de croissants veux-tu manger', '?', '🥐', 'fr'),
      makeSentence('Quel jour sommes-nous aujourd\'hui', '?', '📅', 'fr'),
      makeSentence('Peux-tu m\'aider avec mes devoirs', '?', '✏️', 'fr'),
      makeSentence('As-tu vu le petit renard roux', '?', '🦊', 'fr'),
      // 7 !
      makeSentence('Range tout de suite ta chambre', '!', '🧹', 'fr'),
      makeSentence('Bravo, tu as gagné la médaille d\'or', '!', '🥇', 'fr'),
      makeSentence('Attention, le dragon arrive vite', '!', '🐉', 'fr'),
      makeSentence('Comme ce gâteau au chocolat est délicieux', '!', '🎂', 'fr'),
      makeSentence('Regarde ce magnifique arc-en-ciel', '!', '🌈', 'fr'),
      makeSentence('Dépêche-toi, le bus va partir', '!', '🚌', 'fr'),
      makeSentence('Arrête tout de suite au feu rouge', '!', '🚦', 'fr')
    ],
    en: [
      // 7 .
      makeSentence('Three little puffins swim in the cold sea', '.', '🐧', 'en'),
      makeSentence('The friendly dragon guards the pizza oven', '.', '🐉', 'en'),
      makeSentence('Alessandro rides the tandem bike past the lake', '.', '🚲', 'en'),
      makeSentence('A sleepy owl sits high in the oak tree', '.', '🦉', 'en'),
      makeSentence('The brave knights packed warm wool scarves', '.', '🛡️', 'en'),
      makeSentence('My little brother draws colorful rainbows', '.', '🌈', 'en'),
      makeSentence('The hedgehog hides behind the yellow sunflower', '.', '🦔', 'en'),
      // 7 ?
      makeSentence('Where did Mrs Cole hide the golden key', '?', '🔑', 'en'),
      makeSentence('Would you like a slice of apple pie', '?', '🥧', 'en'),
      makeSentence('When are we visiting the mystery house', '?', '🏚️', 'en'),
      makeSentence('Can you help me carry this heavy backpack', '?', '🎒', 'en'),
      makeSentence('How many stars can you count tonight', '?', '⭐', 'en'),
      makeSentence('Did you hear the clever fox in the forest', '?', '🦊', 'en'),
      makeSentence('Which English book is your favourite', '?', '📚', 'en'),
      // 7 !
      makeSentence('Tidy your bedroom right now', '!', '🧹', 'en'),
      makeSentence('Watch out for the secret trapdoor', '!', '🚪', 'en'),
      makeSentence('Hooray, we won the gold medal today', '!', '🥇', 'en'),
      makeSentence('What a huge rainbow across the sky', '!', '🌈', 'en'),
      makeSentence('Run quickly before the rain starts', '!', '🌧️', 'en'),
      makeSentence('Stop immediately at the red traffic light', '!', '🚦', 'en'),
      makeSentence('Look at that giant green dinosaur', '!', '🦕', 'en')
    ]
  };

  function getAllAudioEntries() {
    const seen = new Set();
    const out = [];
    const add = (lang, text, slug) => {
      const k = `${lang}:${slug}`;
      if (seen.has(k)) return;
      seen.add(k);
      out.push({ lang, text, slug, path: getAudioPath(slug, lang) });
    };
    for (const lang of Object.keys(SILLABE)) {
      for (const w of SILLABE[lang]) add(lang, w.word, w.audioSlug);
    }
    for (const lang of Object.keys(CONTRARI)) {
      for (const p of CONTRARI[lang]) {
        add(lang, p.word, phraseToSlug(p.word));
        add(lang, p.opposite, p.audioSlug);
      }
    }
    for (const lang of Object.keys(PUNTEGGIATURA)) {
      for (const s of PUNTEGGIATURA[lang]) add(lang, s.fullText, s.audioSlug);
    }
    return out;
  }

  return {
    AUDIO_DIRS,
    SILLABE,
    CONTRARI,
    PUNTEGGIATURA,
    phraseToSlug,
    getAudioPath,
    getAllAudioEntries
  };
});
