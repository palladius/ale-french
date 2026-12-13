(function (root) {
  const GERMAN_CATEGORIES = {
    Menschen: { id: 'Menschen', label: 'Menschen', it: 'Persone', color: '#dc2626', bg: '#fef2f2', border: '#fca5a5', emoji: '🧑' },
    Tiere: { id: 'Tiere', label: 'Tiere', it: 'Animali', color: '#2563eb', bg: '#eff6ff', border: '#93c5fd', emoji: '🐾' },
    Pflanzen: { id: 'Pflanzen', label: 'Pflanzen', it: 'Piante', color: '#16a34a', bg: '#f0fdf4', border: '#86efac', emoji: '🌿' },
    Dinge: { id: 'Dinge', label: 'Dinge', it: 'Cose', color: '#92400e', bg: '#fefce8', border: '#fcd34d', emoji: '📦' }
  };

  const GERMAN_ARTICLES = {
    der: { article: 'der', indef: 'ein', akk: 'einen', dat: 'einem', label: 'Maskulin (der)', color: '#2563eb', bg: '#dbeafe', border: '#60a5fa' },
    die: { article: 'die', indef: 'eine', akk: 'eine', dat: 'einer', label: 'Feminin (die)', color: '#db2777', bg: '#fce7f3', border: '#f472b6' },
    das: { article: 'das', indef: 'ein', akk: 'ein', dat: 'einem', label: 'Neutrum (das)', color: '#475569', bg: '#e2e8f0', border: '#94a3b8' }
  };

  // Curated nouns extracted from Alessandro's 3 Tandem IMS Deutschwissen worksheets
  // + Riccardo's favorites (der Uhu, das Auto, Tiere).
  const GERMAN_NOUNS = [
    // === SCHEDA 1: Nomen (Einzahl und Mehrzahl) ===
    {
      id: 'der-apfel',
      article: 'der',
      singular: 'Apfel',
      plural: 'Äpfel',
      pluralRule: 'Umlaut',
      category: 'Pflanzen',
      it: 'la mela',
      itPlural: 'le mele',
      emoji: '🍎',
      image: 'images/de/der-apfel.jpg',
      worksheet: 1,
      phonics: ['vokale', 'umlaute'],
      distractors: ['Apfeln', 'Apfels', 'Äpfele']
    },
    {
      id: 'das-haus',
      article: 'das',
      singular: 'Haus',
      plural: 'Häuser',
      pluralRule: 'Umlaut + -er',
      category: 'Dinge',
      it: 'la casa',
      itPlural: 'le case',
      emoji: '🏠',
      image: 'images/de/das-haus.jpg',
      worksheet: 1,
      phonics: ['zwielaute', 'umlaute'],
      distractors: ['Hause', 'Hauser', 'Häusen']
    },
    {
      id: 'die-maus',
      article: 'die',
      singular: 'Maus',
      plural: 'Mäuse',
      pluralRule: 'Umlaut + -e',
      category: 'Tiere',
      it: 'il topo',
      itPlural: 'i topi',
      emoji: '🐭',
      image: 'images/de/die-maus.jpg',
      worksheet: 1,
      phonics: ['zwielaute', 'umlaute'],
      distractors: ['Mausen', 'Mäuser', 'Mausse']
    },
    {
      id: 'der-igel',
      article: 'der',
      singular: 'Igel',
      plural: 'Igel',
      pluralRule: 'Invariabile (-)',
      category: 'Tiere',
      it: 'il riccio',
      itPlural: 'i ricci',
      emoji: '🦔',
      image: 'images/de/der-igel.jpg',
      worksheet: 1,
      phonics: ['vokale'],
      distractors: ['Igeln', 'Igels', 'Igele']
    },
    {
      id: 'das-blatt',
      article: 'das',
      singular: 'Blatt',
      plural: 'Blätter',
      pluralRule: 'Umlaut + -er',
      category: 'Pflanzen',
      it: 'la foglia',
      itPlural: 'le foglie',
      emoji: '🍃',
      image: 'images/de/das-blatt.jpg',
      worksheet: 1,
      phonics: ['vokale', 'umlaute'],
      spellingTrap: 'Attento alla doppia T (Blatt → Blätter) e alla B maiuscola!',
      distractors: ['Blatte', 'Blatter', 'Blätten']
    },
    {
      id: 'die-wolke',
      article: 'die',
      singular: 'Wolke',
      plural: 'Wolken',
      pluralRule: '-n',
      category: 'Dinge',
      it: 'la nuvola',
      itPlural: 'le nuvole',
      emoji: '☁️',
      image: 'images/de/die-wolke.jpg',
      worksheet: 1,
      phonics: ['vokale'],
      spellingTrap: 'Si scrive con la K (Wolke), non con la C, e con la W maiuscola!',
      distractors: ['Wölke', 'Wolkes', 'Wolker']
    },
    {
      id: 'der-kuerbis',
      article: 'der',
      singular: 'Kürbis',
      plural: 'Kürbisse',
      pluralRule: '-se',
      category: 'Pflanzen',
      it: 'la zucca',
      itPlural: 'le zucche',
      emoji: '🎃',
      image: 'images/de/der-kuerbis.jpg',
      worksheet: 1,
      phonics: ['umlaute'],
      spellingTrap: 'Ricorda la ü e la doppia s al plurale: Kürbisse!',
      distractors: ['Kürbise', 'Kürbissen', 'Kurbisse']
    },
    {
      id: 'das-kind',
      article: 'das',
      singular: 'Kind',
      plural: 'Kinder',
      pluralRule: '-er',
      category: 'Menschen',
      it: 'il bambino',
      itPlural: 'i bambini',
      emoji: '🧒',
      image: 'images/de/das-kind.jpg',
      worksheet: 1,
      phonics: ['vokale'],
      distractors: ['Kinde', 'Kinden', 'Kinds']
    },
    {
      id: 'das-pferd',
      article: 'das',
      singular: 'Pferd',
      plural: 'Pferde',
      pluralRule: '-e',
      category: 'Tiere',
      it: 'il cavallo',
      itPlural: 'i cavalli',
      emoji: '🐴',
      image: 'images/de/das-pferd.jpg',
      worksheet: 1,
      phonics: ['vokale'],
      spellingTrap: 'Inizia con Pf- (Pferd)!',
      distractors: ['Pferden', 'Pferder', 'Pferds']
    },
    {
      id: 'der-loewe',
      article: 'der',
      singular: 'Löwe',
      plural: 'Löwen',
      pluralRule: '-n',
      category: 'Tiere',
      it: 'il leone',
      itPlural: 'i leoni',
      emoji: '🦁',
      image: 'images/de/der-loewe.jpg',
      worksheet: 1,
      phonics: ['umlaute'],
      spellingTrap: 'Con la ö (Löwe → Löwen)!',
      distractors: ['Löwe', 'Löwes', 'Löwer']
    },
    {
      id: 'der-schrank',
      article: 'der',
      singular: 'Schrank',
      plural: 'Schränke',
      pluralRule: 'Umlaut + -e',
      category: 'Dinge',
      it: 'l\'armadio',
      itPlural: 'gli armadi',
      emoji: '🗄️',
      image: 'images/de/der-schrank.jpg',
      worksheet: 1,
      phonics: ['vokale', 'umlaute'],
      distractors: ['Schranke', 'Schränken', 'Schranker']
    },
    {
      id: 'die-jahreszeit',
      article: 'die',
      singular: 'Jahreszeit',
      plural: 'Jahreszeiten',
      pluralRule: '-en',
      category: 'Dinge',
      it: 'la stagione',
      itPlural: 'le stagioni',
      emoji: '🗓️',
      image: 'images/de/die-jahreszeit.jpg',
      worksheet: 1,
      phonics: ['zwielaute'],
      distractors: ['Jahreszeite', 'Jahreszeits', 'Jahreszeiter']
    },
    {
      id: 'der-fuss',
      article: 'der',
      singular: 'Fuß',
      plural: 'Füße',
      pluralRule: 'Umlaut + -e',
      category: 'Menschen',
      it: 'il piede',
      itPlural: 'i piedi',
      emoji: '🦶',
      image: 'images/de/der-fuss.jpg',
      worksheet: 1,
      phonics: ['vokale', 'umlaute'],
      spellingTrap: 'Usa la ß (Eszett): Fuß → Füße!',
      distractors: ['Fuße', 'Füßen', 'Füßer']
    },
    {
      id: 'die-ampel',
      article: 'die',
      singular: 'Ampel',
      plural: 'Ampeln',
      pluralRule: '-n',
      category: 'Dinge',
      it: 'il semaforo',
      itPlural: 'i semafori',
      emoji: '🚦',
      image: 'images/de/die-ampel.jpg',
      worksheet: 1,
      phonics: ['vokale'],
      distractors: ['Ampel', 'Ampels', 'Ampele']
    },

    // === EXTRA RICCARDO FAVORITES & SCHEDA 2 (Nomen sortieren) ===
    {
      id: 'der-drache',
      article: 'der',
      singular: 'Drache',
      plural: 'Drachen',
      pluralRule: '-n',
      category: 'Tiere',
      it: 'il drago',
      itPlural: 'i draghi',
      emoji: '🐉',
      image: 'images/de/der-drache.jpg',
      worksheet: 'extra',
      phonics: ['vokale'],
      spellingTrap: 'Ricorda ch in Drache → die Drachen!',
      distractors: ['Drache', 'Draches', 'Drächer']
    },
    {
      id: 'der-papageientaucher',
      article: 'der',
      singular: 'Papageientaucher',
      plural: 'Papageientaucher',
      pluralRule: 'Invariabile (-)',
      category: 'Tiere',
      it: 'la pulcinella di mare',
      itPlural: 'le pulcinelle di mare',
      emoji: '🐦',
      image: 'images/de/der-papageientaucher.jpg',
      worksheet: 'extra',
      phonics: ['zwielaute'],
      spellingTrap: 'Parola composta: Papageien + taucher (ha due Zwielaute: ei + au)!',
      distractors: ['Papageientauchern', 'Papageientauchers', 'Papageientäucher']
    },
    {
      id: 'der-uhu',
      article: 'der',
      singular: 'Uhu',
      plural: 'Uhus',
      pluralRule: '-s',
      category: 'Tiere',
      it: 'il gufo reale',
      itPlural: 'i gufi reali',
      emoji: '🦉',
      image: 'images/de/der-uhu.jpg',
      worksheet: 'extra',
      phonics: ['vokale'],
      distractors: ['Uhue', 'Uhun', 'Uhuer']
    },
    {
      id: 'das-auto',
      article: 'das',
      singular: 'Auto',
      plural: 'Autos',
      pluralRule: '-s',
      category: 'Dinge',
      it: 'l\'automobile',
      itPlural: 'le automobili',
      emoji: '🚗',
      image: 'images/de/das-auto.jpg',
      worksheet: 2,
      phonics: ['zwielaute'],
      distractors: ['Auton', 'Autoe', 'Äutos']
    },
    {
      id: 'der-vogel',
      article: 'der',
      singular: 'Vogel',
      plural: 'Vögel',
      pluralRule: 'Umlaut',
      category: 'Tiere',
      it: 'l\'uccello',
      itPlural: 'gli uccelli',
      emoji: '🐦',
      image: 'images/de/der-vogel.jpg',
      worksheet: 2,
      phonics: ['vokale', 'umlaute'],
      spellingTrap: 'Si scrive con la V (Vogel), anche se si legge F!',
      distractors: ['Vogeln', 'Vogels', 'Vögele']
    },
    {
      id: 'der-tiger',
      article: 'der',
      singular: 'Tiger',
      plural: 'Tiger',
      pluralRule: 'Invariabile (-)',
      category: 'Tiere',
      it: 'la tigre',
      itPlural: 'le tigri',
      emoji: '🐯',
      image: 'images/de/der-tiger.jpg',
      worksheet: 2,
      phonics: ['vokale'],
      distractors: ['Tigers', 'Tigern', 'Tigere']
    },
    {
      id: 'der-wal',
      article: 'der',
      singular: 'Wal',
      plural: 'Wale',
      pluralRule: '-e',
      category: 'Tiere',
      it: 'la balena',
      itPlural: 'le balene',
      emoji: '🐋',
      image: 'images/de/der-wal.jpg',
      worksheet: 2,
      phonics: ['vokale', 'konsonanten'],
      distractors: ['Walen', 'Wals', 'Wäle']
    },
    {
      id: 'die-schnecke',
      article: 'die',
      singular: 'Schnecke',
      plural: 'Schnecken',
      pluralRule: '-n',
      category: 'Tiere',
      it: 'la lumaca',
      itPlural: 'le lumache',
      emoji: '🐌',
      image: 'images/de/die-schnecke.jpg',
      worksheet: 2,
      phonics: ['vokale'],
      spellingTrap: 'Ricorda Sch- e -ck- in Schnecke!',
      distractors: ['Schnecke', 'Schneckes', 'Schnecker']
    },
    {
      id: 'der-baecker',
      article: 'der',
      singular: 'Bäcker',
      plural: 'Bäcker',
      pluralRule: 'Invariabile (-)',
      category: 'Menschen',
      it: 'il fornaio',
      itPlural: 'i fornai',
      emoji: '👨‍🍳',
      image: 'images/de/der-baecker.jpg',
      worksheet: 2,
      phonics: ['umlaute'],
      distractors: ['Bäckers', 'Bäckern', 'Bäckere']
    },
    {
      id: 'das-baby',
      article: 'das',
      singular: 'Baby',
      plural: 'Babys',
      pluralRule: '-s',
      category: 'Menschen',
      it: 'il bebè',
      itPlural: 'i bebè',
      emoji: '👶',
      image: 'images/de/das-baby.jpg',
      worksheet: 2,
      phonics: ['vokale'],
      distractors: ['Babyen', 'Babye', 'Babies']
    },
    {
      id: 'die-pilotin',
      article: 'die',
      singular: 'Pilotin',
      plural: 'Pilotinnen',
      pluralRule: '-nen',
      category: 'Menschen',
      it: 'la pilota',
      itPlural: 'le pilote',
      emoji: '👩‍✈️',
      image: 'images/de/die-pilotin.jpg',
      worksheet: 2,
      phonics: ['vokale'],
      distractors: ['Piloten', 'Pilotins', 'Pilotine']
    },
    {
      id: 'die-tante',
      article: 'die',
      singular: 'Tante',
      plural: 'Tanten',
      pluralRule: '-n',
      category: 'Menschen',
      it: 'la zia',
      itPlural: 'le zie',
      emoji: '👩',
      image: 'images/de/die-tante.jpg',
      worksheet: 2,
      phonics: ['vokale'],
      distractors: ['Tantes', 'Tante', 'Tänten']
    },
    {
      id: 'die-rose',
      article: 'die',
      singular: 'Rose',
      plural: 'Rosen',
      pluralRule: '-n',
      category: 'Pflanzen',
      it: 'la rosa',
      itPlural: 'le rose',
      emoji: '🌹',
      image: 'images/de/die-rose.jpg',
      worksheet: 2,
      phonics: ['vokale'],
      distractors: ['Roses', 'Röse', 'Roser']
    },
    {
      id: 'die-tulpe',
      article: 'die',
      singular: 'Tulpe',
      plural: 'Tulpen',
      pluralRule: '-n',
      category: 'Pflanzen',
      it: 'il tulipano',
      itPlural: 'i tulipani',
      emoji: '🌷',
      image: 'images/de/die-tulpe.jpg',
      worksheet: 2,
      phonics: ['vokale'],
      distractors: ['Tulpes', 'Tülpen', 'Tulper']
    },
    {
      id: 'die-tanne',
      article: 'die',
      singular: 'Tanne',
      plural: 'Tannen',
      pluralRule: '-n',
      category: 'Pflanzen',
      it: 'l\'abete',
      itPlural: 'gli abeti',
      emoji: '🌲',
      image: 'images/de/die-tanne.jpg',
      worksheet: 2,
      phonics: ['vokale'],
      distractors: ['Tannes', 'Tänner', 'Tanne']
    },
    {
      id: 'die-petersilie',
      article: 'die',
      singular: 'Petersilie',
      plural: 'Petersilien',
      pluralRule: '-n',
      category: 'Pflanzen',
      it: 'il prezzemolo',
      itPlural: 'i prezzemoli',
      emoji: '🌿',
      image: 'images/de/die-petersilie.jpg',
      worksheet: 2,
      phonics: ['vokale'],
      distractors: ['Petersilies', 'Petersilie', 'Petersilier']
    },
    {
      id: 'der-kalender',
      article: 'der',
      singular: 'Kalender',
      plural: 'Kalender',
      pluralRule: 'Invariabile (-)',
      category: 'Dinge',
      it: 'il calendario',
      itPlural: 'i calendari',
      emoji: '📅',
      image: 'images/de/der-kalender.jpg',
      worksheet: 2,
      phonics: ['vokale'],
      distractors: ['Kalendern', 'Kalenders', 'Kalendere']
    },
    {
      id: 'die-huette',
      article: 'die',
      singular: 'Hütte',
      plural: 'Hütten',
      pluralRule: '-n',
      category: 'Dinge',
      it: 'la capanna',
      itPlural: 'le capanne',
      emoji: '🛖',
      image: 'images/de/die-huette.jpg',
      worksheet: 2,
      phonics: ['umlaute'],
      distractors: ['Hüttes', 'Hütter', 'Hutten']
    },
    {
      id: 'das-buch',
      article: 'das',
      singular: 'Buch',
      plural: 'Bücher',
      pluralRule: 'Umlaut + -er',
      category: 'Dinge',
      it: 'il libro',
      itPlural: 'i libri',
      emoji: '📘',
      image: 'images/de/das-buch.jpg',
      worksheet: 2,
      phonics: ['vokale', 'umlaute'],
      distractors: ['Buche', 'Buchen', 'Buchs']
    },
    {
      id: 'der-ball',
      article: 'der',
      singular: 'Ball',
      plural: 'Bälle',
      pluralRule: 'Umlaut + -e',
      category: 'Dinge',
      it: 'la palla',
      itPlural: 'le palle',
      emoji: '⚽',
      image: 'images/de/der-ball.jpg',
      worksheet: 2,
      phonics: ['vokale', 'umlaute'],
      distractors: ['Balle', 'Bällen', 'Balls']
    },
    {
      id: 'das-flugzeug',
      article: 'das',
      singular: 'Flugzeug',
      plural: 'Flugzeuge',
      pluralRule: '-e',
      category: 'Dinge',
      it: 'l\'aereo',
      itPlural: 'gli aerei',
      emoji: '✈️',
      image: 'images/de/das-flugzeug.jpg',
      worksheet: 2,
      phonics: ['zwielaute'],
      distractors: ['Flugzeugen', 'Flugzeugs', 'Flugzeiger']
    },
    {
      id: 'der-schmetterling',
      article: 'der',
      singular: 'Schmetterling',
      plural: 'Schmetterlinge',
      pluralRule: '-e',
      category: 'Tiere',
      it: 'la farfalla',
      itPlural: 'le farfalle',
      emoji: '🦋',
      image: 'images/de/der-schmetterling.jpg',
      worksheet: 2,
      phonics: ['vokale'],
      distractors: ['Schmetterlingen', 'Schmetterlings', 'Schmetterlinger']
    },
    {
      id: 'die-giraffe',
      article: 'die',
      singular: 'Giraffe',
      plural: 'Giraffen',
      pluralRule: '-n',
      category: 'Tiere',
      it: 'la giraffa',
      itPlural: 'le giraffe',
      emoji: '🦒',
      image: 'images/de/die-giraffe.jpg',
      worksheet: 2,
      phonics: ['vokale'],
      distractors: ['Giraffes', 'Giraffe', 'Giräffen']
    },

    // === SCHEDA 3: Vokale, Umlaute, Zwielaute, Konsonanten (Tiere) ===
    {
      id: 'die-gans',
      article: 'die',
      singular: 'Gans',
      plural: 'Gänse',
      pluralRule: 'Umlaut + -e',
      category: 'Tiere',
      it: 'l\'oca',
      itPlural: 'le oche',
      emoji: '🪿',
      image: 'images/de/die-gans.jpg',
      worksheet: 3,
      phonics: ['vokale', 'umlaute'],
      distractors: ['Ganse', 'Gansen', 'Gänser']
    },
    {
      id: 'das-huhn',
      article: 'das',
      singular: 'Huhn',
      plural: 'Hühner',
      pluralRule: 'Umlaut + -er',
      category: 'Tiere',
      it: 'la gallina',
      itPlural: 'le galline',
      emoji: '🐔',
      image: 'images/de/das-huhn.jpg',
      worksheet: 3,
      phonics: ['vokale', 'umlaute'],
      distractors: ['Huhne', 'Huhner', 'Hühne']
    },
    {
      id: 'der-frosch',
      article: 'der',
      singular: 'Frosch',
      plural: 'Frösche',
      pluralRule: 'Umlaut + -e',
      category: 'Tiere',
      it: 'la rana',
      itPlural: 'le rane',
      emoji: '🐸',
      image: 'images/de/der-frosch.jpg',
      worksheet: 3,
      phonics: ['vokale', 'umlaute'],
      distractors: ['Frosche', 'Fröschen', 'Froschs']
    },
    {
      id: 'der-fisch',
      article: 'der',
      singular: 'Fisch',
      plural: 'Fische',
      pluralRule: '-e',
      category: 'Tiere',
      it: 'il pesce',
      itPlural: 'i pesci',
      emoji: '🐟',
      image: 'images/de/der-fisch.jpg',
      worksheet: 3,
      phonics: ['vokale'],
      distractors: ['Fischen', 'Fischs', 'Fischer']
    },
    {
      id: 'der-kaefer',
      article: 'der',
      singular: 'Käfer',
      plural: 'Käfer',
      pluralRule: 'Invariabile (-)',
      category: 'Tiere',
      it: 'il coleottero',
      itPlural: 'i coleotteri',
      emoji: '🪲',
      image: 'images/de/der-kaefer.jpg',
      worksheet: 3,
      phonics: ['umlaute'],
      distractors: ['Käfern', 'Käfers', 'Käfere']
    },
    {
      id: 'die-schildkroete',
      article: 'die',
      singular: 'Schildkröte',
      plural: 'Schildkröten',
      pluralRule: '-n',
      category: 'Tiere',
      it: 'la tartaruga',
      itPlural: 'le tartarughe',
      emoji: '🐢',
      image: 'images/de/die-schildkroete.jpg',
      worksheet: 3,
      phonics: ['umlaute'],
      spellingTrap: 'Ha la ö in kröte: Schildkröte!',
      distractors: ['Schildkröte', 'Schildkrötes', 'Schildkrote']
    },
    {
      id: 'das-kueken',
      article: 'das',
      singular: 'Küken',
      plural: 'Küken',
      pluralRule: 'Invariabile (-)',
      category: 'Tiere',
      it: 'il pulcino',
      itPlural: 'i pulcini',
      emoji: '🐥',
      image: 'images/de/das-kueken.jpg',
      worksheet: 3,
      phonics: ['umlaute'],
      distractors: ['Kükens', 'Kükene', 'Kuken']
    },
    {
      id: 'die-eule',
      article: 'die',
      singular: 'Eule',
      plural: 'Eulen',
      pluralRule: '-n',
      category: 'Tiere',
      it: 'la civetta',
      itPlural: 'le civette',
      emoji: '🦉',
      image: 'images/de/die-eule.jpg',
      worksheet: 3,
      phonics: ['zwielaute'],
      distractors: ['Eules', 'Eule', 'Euler']
    },
    {
      id: 'der-hai',
      article: 'der',
      singular: 'Hai',
      plural: 'Haie',
      pluralRule: '-e',
      category: 'Tiere',
      it: 'lo squalo',
      itPlural: 'gli squali',
      emoji: '🦈',
      image: 'images/de/der-hai.jpg',
      worksheet: 3,
      phonics: ['zwielaute'],
      distractors: ['Haien', 'Hais', 'Häie']
    },
    {
      id: 'das-schwein',
      article: 'das',
      singular: 'Schwein',
      plural: 'Schweine',
      pluralRule: '-e',
      category: 'Tiere',
      it: 'il maiale',
      itPlural: 'i maiali',
      emoji: '🐷',
      image: 'images/de/das-schwein.jpg',
      worksheet: 3,
      phonics: ['zwielaute'],
      distractors: ['Schweinen', 'Schweins', 'Schweiner']
    },
    {
      id: 'das-zebra',
      article: 'das',
      singular: 'Zebra',
      plural: 'Zebras',
      pluralRule: '-s',
      category: 'Tiere',
      it: 'la zebra',
      itPlural: 'le zebre',
      emoji: '🦓',
      image: 'images/de/das-zebra.jpg',
      worksheet: 3,
      phonics: ['konsonanten'],
      distractors: ['Zebren', 'Zebrae', 'Zebrar']
    },
    {
      id: 'der-hamster',
      article: 'der',
      singular: 'Hamster',
      plural: 'Hamster',
      pluralRule: 'Invariabile (-)',
      category: 'Tiere',
      it: 'il criceto',
      itPlural: 'i criceti',
      emoji: '🐹',
      image: 'images/de/der-hamster.jpg',
      worksheet: 3,
      phonics: ['konsonanten'],
      distractors: ['Hamstern', 'Hamsters', 'Hämster']
    },
    {
      id: 'der-delfin',
      article: 'der',
      singular: 'Delfin',
      plural: 'Delfine',
      pluralRule: '-e',
      category: 'Tiere',
      it: 'il delfino',
      itPlural: 'i delfini',
      emoji: '🐬',
      image: 'images/de/der-delfin.jpg',
      worksheet: 3,
      phonics: ['konsonanten'],
      distractors: ['Delfinen', 'Delfins', 'Delfiner']
    },
    {
      id: 'der-clownfisch',
      article: 'der',
      singular: 'Clownfisch',
      plural: 'Clownfische',
      pluralRule: '-e',
      category: 'Tiere',
      it: 'il pesce pagliaccio',
      itPlural: 'i pesci pagliaccio',
      emoji: '🐠',
      image: 'images/de/der-clownfisch.jpg',
      worksheet: 3,
      phonics: ['konsonanten'],
      distractors: ['Clownfischen', 'Clownfischs', 'Clownfischer']
    },

    // === A2 EXPANSION TO 100 NOUNS (Scheda 2 series + Scheda 3 animals + A2 Everyday) ===
    { id: 'die-mutter', article: 'die', singular: 'Mutter', plural: 'Mütter', pluralRule: 'Umlaut', category: 'Menschen', it: 'la mamma', itPlural: 'le mamme', emoji: '👩', image: 'images/de/die-mutter.jpg', worksheet: 2, phonics: ['vokale', 'umlaute'], distractors: ['Muttern', 'Mutters', 'Müttern'] },
    { id: 'der-vater', article: 'der', singular: 'Vater', plural: 'Väter', pluralRule: 'Umlaut', category: 'Menschen', it: 'il papà', itPlural: 'i papà', emoji: '👨', image: 'images/de/der-vater.jpg', worksheet: 2, phonics: ['vokale', 'umlaute'], distractors: ['Vatern', 'Vaters', 'Vätern'] },
    { id: 'der-grossvater', article: 'der', singular: 'Großvater', plural: 'Großväter', pluralRule: 'Umlaut', category: 'Menschen', it: 'il nonno', itPlural: 'i nonni', emoji: '👴', image: 'images/de/der-grossvater.jpg', worksheet: 2, phonics: ['vokale', 'umlaute'], distractors: ['Großvatern', 'Großvaters', 'Großvätern'] },
    { id: 'die-grossmutter', article: 'die', singular: 'Großmutter', plural: 'Großmütter', pluralRule: 'Umlaut', category: 'Menschen', it: 'la nonna', itPlural: 'le nonne', emoji: '👵', image: 'images/de/die-grossmutter.jpg', worksheet: 2, phonics: ['vokale', 'umlaute'], distractors: ['Großmuttern', 'Großmutters', 'Großmüttern'] },
    { id: 'der-lehrer', article: 'der', singular: 'Lehrer', plural: 'Lehrer', pluralRule: 'Invariabile (-)', category: 'Menschen', it: 'il maestro', itPlural: 'i maestri', emoji: '👨‍🏫', image: 'images/de/der-lehrer.jpg', worksheet: 2, phonics: ['vokale'], distractors: ['Lehrern', 'Lehrers', 'Lehrere'] },
    { id: 'der-arzt', article: 'der', singular: 'Arzt', plural: 'Ärzte', pluralRule: 'Umlaut + -e', category: 'Menschen', it: 'il dottore', itPlural: 'i dottori', emoji: '👨‍⚕️', image: 'images/de/der-arzt.jpg', worksheet: 2, phonics: ['vokale', 'umlaute'], distractors: ['Arzte', 'Arzten', 'Ärzten'] },
    { id: 'die-gaertnerin', article: 'die', singular: 'Gärtnerin', plural: 'Gärtnerinnen', pluralRule: '-nen', category: 'Menschen', it: 'la giardiniera', itPlural: 'le giardiniere', emoji: '👩‍🌾', image: 'images/de/die-gaertnerin.jpg', worksheet: 2, phonics: ['umlaute'], distractors: ['Gärtnerin', 'Gärtnerins', 'Gärtnerinen'] },
    { id: 'der-freund', article: 'der', singular: 'Freund', plural: 'Freunde', pluralRule: '-e', category: 'Menschen', it: 'l\'amico', itPlural: 'gli amici', emoji: '🤝', image: 'images/de/der-freund.jpg', worksheet: 'a2', phonics: ['zwielaute'], distractors: ['Freunden', 'Freunds', 'Freunder'] },
    { id: 'das-maedchen', article: 'das', singular: 'Mädchen', plural: 'Mädchen', pluralRule: 'Invariabile (-)', category: 'Menschen', it: 'la ragazza', itPlural: 'le ragazze', emoji: '👧', image: 'images/de/das-maedchen.jpg', worksheet: 'a2', phonics: ['umlaute'], spellingTrap: 'Attento: das Mädchen è neutro (das) perché finisce in -chen!', distractors: ['Mädchens', 'Mädchene', 'Mädchenn'] },
    { id: 'der-junge', article: 'der', singular: 'Junge', plural: 'Jungen', pluralRule: '-n', category: 'Menschen', it: 'il ragazzo', itPlural: 'i ragazzi', emoji: '👦', image: 'images/de/der-junge.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Junge', 'Junges', 'Jüngen'] },

    { id: 'der-hund', article: 'der', singular: 'Hund', plural: 'Hunde', pluralRule: '-e', category: 'Tiere', it: 'il cane', itPlural: 'i cani', emoji: '🐶', image: 'images/de/der-hund.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Hunden', 'Hunds', 'Hünde'] },
    { id: 'die-katze', article: 'die', singular: 'Katze', plural: 'Katzen', pluralRule: '-n', category: 'Tiere', it: 'il gatto', itPlural: 'i gatti', emoji: '🐱', image: 'images/de/die-katze.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Katze', 'Katzes', 'Kätzen'] },
    { id: 'der-baer', article: 'der', singular: 'Bär', plural: 'Bären', pluralRule: '-en', category: 'Tiere', it: 'l\'orso', itPlural: 'gli orsi', emoji: '🐻', image: 'images/de/der-baer.jpg', worksheet: 'a2', phonics: ['umlaute'], distractors: ['Bäre', 'Bärs', 'Bärer'] },
    { id: 'der-elefant', article: 'der', singular: 'Elefant', plural: 'Elefanten', pluralRule: '-en', category: 'Tiere', it: 'l\'elefante', itPlural: 'gli elefanti', emoji: '🐘', image: 'images/de/der-elefant.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Elefante', 'Elefants', 'Elefanter'] },
    { id: 'der-affe', article: 'der', singular: 'Affe', plural: 'Affen', pluralRule: '-n', category: 'Tiere', it: 'la scimmia', itPlural: 'le scimmie', emoji: '🐵', image: 'images/de/der-affe.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Affe', 'Affes', 'Äffen'] },
    { id: 'der-pinguin', article: 'der', singular: 'Pinguin', plural: 'Pinguine', pluralRule: '-e', category: 'Tiere', it: 'il pinguino', itPlural: 'i pinguini', emoji: '🐧', image: 'images/de/der-pinguin.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Pinguinen', 'Pinguins', 'Pinguiner'] },
    { id: 'die-biene', article: 'die', singular: 'Biene', plural: 'Bienen', pluralRule: '-n', category: 'Tiere', it: 'l\'ape', itPlural: 'le api', emoji: '🐝', image: 'images/de/die-biene.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Biene', 'Bienes', 'Biener'] },
    { id: 'die-spinne', article: 'die', singular: 'Spinne', plural: 'Spinnen', pluralRule: '-n', category: 'Tiere', it: 'il ragno', itPlural: 'i ragni', emoji: '🕷️', image: 'images/de/die-spinne.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Spinne', 'Spinnes', 'Spinner'] },
    { id: 'der-wolf', article: 'der', singular: 'Wolf', plural: 'Wölfe', pluralRule: 'Umlaut + -e', category: 'Tiere', it: 'il lupo', itPlural: 'i lupi', emoji: '🐺', image: 'images/de/der-wolf.jpg', worksheet: 'a2', phonics: ['vokale', 'umlaute'], distractors: ['Wolfe', 'Wölfen', 'Wolfs'] },
    { id: 'der-fuchs', article: 'der', singular: 'Fuchs', plural: 'Füchse', pluralRule: 'Umlaut + -e', category: 'Tiere', it: 'la volpe', itPlural: 'le volpi', emoji: '🦊', image: 'images/de/der-fuchs.jpg', worksheet: 'a2', phonics: ['vokale', 'umlaute'], distractors: ['Fuchse', 'Füchsen', 'Fuchsse'] },
    { id: 'der-hase', article: 'der', singular: 'Hase', plural: 'Hasen', pluralRule: '-n', category: 'Tiere', it: 'la lepre', itPlural: 'le lepri', emoji: '🐰', image: 'images/de/der-hase.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Hase', 'Hases', 'Häsen'] },
    { id: 'die-kuh', article: 'die', singular: 'Kuh', plural: 'Kühe', pluralRule: 'Umlaut + -e', category: 'Tiere', it: 'la mucca', itPlural: 'le mucche', emoji: '🐄', image: 'images/de/die-kuh.jpg', worksheet: 'a2', phonics: ['vokale', 'umlaute'], distractors: ['Kuhe', 'Kühen', 'Kuhs'] },
    { id: 'das-schaf', article: 'das', singular: 'Schaf', plural: 'Schafe', pluralRule: '-e', category: 'Tiere', it: 'la pecora', itPlural: 'le pecore', emoji: '🐑', image: 'images/de/das-schaf.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Schafen', 'Schafs', 'Schäfe'] },
    { id: 'die-ente', article: 'die', singular: 'Ente', plural: 'Enten', pluralRule: '-n', category: 'Tiere', it: 'l\'anatra', itPlural: 'le anatre', emoji: '🦆', image: 'images/de/die-ente.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Ente', 'Entes', 'Enter'] },
    { id: 'der-jaguar', article: 'der', singular: 'Jaguar', plural: 'Jaguare', pluralRule: '-e', category: 'Tiere', it: 'il giaguaro', itPlural: 'i giaguari', emoji: '🐆', image: 'images/de/der-jaguar.jpg', worksheet: 2, phonics: ['konsonanten'], distractors: ['Jaguaren', 'Jaguars', 'Jaguärer'] },
    { id: 'der-luchs', article: 'der', singular: 'Luchs', plural: 'Luchse', pluralRule: '-e', category: 'Tiere', it: 'la lince', itPlural: 'le linci', emoji: '🐈', image: 'images/de/der-luchs.jpg', worksheet: 2, phonics: ['vokale'], distractors: ['Luchsen', 'Luchss', 'Lüchse'] },
    { id: 'der-krebs', article: 'der', singular: 'Krebs', plural: 'Krebse', pluralRule: '-e', category: 'Tiere', it: 'il granchio', itPlural: 'i granchi', emoji: '🦀', image: 'images/de/der-krebs.jpg', worksheet: 3, phonics: ['konsonanten'], distractors: ['Krebsen', 'Krebss', 'Krebser'] },
    { id: 'die-qualle', article: 'die', singular: 'Qualle', plural: 'Quallen', pluralRule: '-n', category: 'Tiere', it: 'la medusa', itPlural: 'le meduse', emoji: '🪼', image: 'images/de/die-qualle.jpg', worksheet: 3, phonics: ['konsonanten'], distractors: ['Qualle', 'Qualles', 'Quäller'] },
    { id: 'der-yak', article: 'der', singular: 'Yak', plural: 'Yaks', pluralRule: '-s', category: 'Tiere', it: 'lo yak', itPlural: 'gli yak', emoji: '🐃', image: 'images/de/der-yak.jpg', worksheet: 3, phonics: ['konsonanten'], distractors: ['Yake', 'Yaken', 'Yäke'] },
    { id: 'die-laus', article: 'die', singular: 'Laus', plural: 'Läuse', pluralRule: 'Umlaut + -e', category: 'Tiere', it: 'il pidocchio', itPlural: 'i pidocchi', emoji: '🐛', image: 'images/de/die-laus.jpg', worksheet: 3, phonics: ['zwielaute', 'umlaute'], distractors: ['Lause', 'Läusen', 'Lauss'] },

    { id: 'der-apfelbaum', article: 'der', singular: 'Apfelbaum', plural: 'Apfelbäume', pluralRule: 'Umlaut + -e', category: 'Pflanzen', it: 'il melo', itPlural: 'i meli', emoji: '🌳', image: 'images/de/der-apfelbaum.jpg', worksheet: 2, phonics: ['zwielaute', 'umlaute'], distractors: ['Apfelbaume', 'Apfelbäumen', 'Apfelbaums'] },
    { id: 'die-fichte', article: 'die', singular: 'Fichte', plural: 'Fichten', pluralRule: '-n', category: 'Pflanzen', it: 'l\'abete rosso', itPlural: 'gli abeti rossi', emoji: '🌲', image: 'images/de/die-fichte.jpg', worksheet: 2, phonics: ['vokale'], distractors: ['Fichte', 'Fichtes', 'Fichter'] },
    { id: 'der-kirschbaum', article: 'der', singular: 'Kirschbaum', plural: 'Kirschbäume', pluralRule: 'Umlaut + -e', category: 'Pflanzen', it: 'il ciliegio', itPlural: 'i ciliegi', emoji: '🌸', image: 'images/de/der-kirschbaum.jpg', worksheet: 2, phonics: ['zwielaute', 'umlaute'], distractors: ['Kirschbaume', 'Kirschbäumen', 'Kirschbaums'] },
    { id: 'der-baum', article: 'der', singular: 'Baum', plural: 'Bäume', pluralRule: 'Umlaut + -e', category: 'Pflanzen', it: 'l\'albero', itPlural: 'gli alberi', emoji: '🌳', image: 'images/de/der-baum.jpg', worksheet: 'a2', phonics: ['zwielaute', 'umlaute'], distractors: ['Baume', 'Bäumen', 'Baums'] },
    { id: 'die-blume', article: 'die', singular: 'Blume', plural: 'Blumen', pluralRule: '-n', category: 'Pflanzen', it: 'il fiore', itPlural: 'i fiori', emoji: '🌼', image: 'images/de/die-blume.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Blume', 'Blumes', 'Blümen'] },
    { id: 'der-pilz', article: 'der', singular: 'Pilz', plural: 'Pilze', pluralRule: '-e', category: 'Pflanzen', it: 'il fungo', itPlural: 'i funghi', emoji: '🍄', image: 'images/de/der-pilz.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Pilzen', 'Pilzs', 'Pilzer'] },
    { id: 'die-banane', article: 'die', singular: 'Banane', plural: 'Bananen', pluralRule: '-n', category: 'Pflanzen', it: 'la banana', itPlural: 'le banane', emoji: '🍌', image: 'images/de/die-banane.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Banane', 'Bananes', 'Bananer'] },
    { id: 'die-erdbeere', article: 'die', singular: 'Erdbeere', plural: 'Erdbeeren', pluralRule: '-n', category: 'Pflanzen', it: 'la fragola', itPlural: 'le fragole', emoji: '🍓', image: 'images/de/die-erdbeere.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Erdbeere', 'Erdbeeres', 'Erdbeerer'] },

    { id: 'das-heft', article: 'das', singular: 'Heft', plural: 'Hefte', pluralRule: '-e', category: 'Dinge', it: 'il quaderno', itPlural: 'i quaderni', emoji: '📓', image: 'images/de/das-heft.jpg', worksheet: 2, phonics: ['vokale'], distractors: ['Heften', 'Hefts', 'Hefter'] },
    { id: 'der-bleistift', article: 'der', singular: 'Bleistift', plural: 'Bleistifte', pluralRule: '-e', category: 'Dinge', it: 'la matita', itPlural: 'le matite', emoji: '✏️', image: 'images/un-crayon.jpg', worksheet: 2, phonics: ['zwielaute'], distractors: ['Bleistiften', 'Bleistifts', 'Bleistifter'] },
    { id: 'der-fueller', article: 'der', singular: 'Füller', plural: 'Füller', pluralRule: 'Invariabile (-)', category: 'Dinge', it: 'la penna stilografica', itPlural: 'le penne stilografiche', emoji: '🖋️', image: 'images/un-stylo.jpg', worksheet: 2, phonics: ['umlaute'], distractors: ['Füllern', 'Füllers', 'Füllere'] },
    { id: 'das-motorrad', article: 'das', singular: 'Motorrad', plural: 'Motorräder', pluralRule: 'Umlaut + -er', category: 'Dinge', it: 'la moto', itPlural: 'le moto', emoji: '🏍️', image: 'images/de/das-motorrad.jpg', worksheet: 2, phonics: ['vokale', 'umlaute'], distractors: ['Motorrade', 'Motorrads', 'Motorräden'] },
    { id: 'der-schulbus', article: 'der', singular: 'Schulbus', plural: 'Schulbusse', pluralRule: '-se', category: 'Dinge', it: 'lo scuolabus', itPlural: 'gli scuolabus', emoji: '🚌', image: 'images/de/der-schulbus.jpg', worksheet: 2, phonics: ['vokale'], distractors: ['Schulbuse', 'Schulbussen', 'Schulbuss'] },
    { id: 'der-roller', article: 'der', singular: 'Roller', plural: 'Roller', pluralRule: 'Invariabile (-)', category: 'Dinge', it: 'il monopattino', itPlural: 'i monopattini', emoji: '🛴', image: 'images/de/der-roller.jpg', worksheet: 2, phonics: ['vokale'], distractors: ['Rollern', 'Rollers', 'Rollere'] },
    { id: 'das-fahrrad', article: 'das', singular: 'Fahrrad', plural: 'Fahrräder', pluralRule: 'Umlaut + -er', category: 'Dinge', it: 'la bicicletta', itPlural: 'le biciclette', emoji: '🚲', image: 'images/de/das-fahrrad.jpg', worksheet: 'a2', phonics: ['vokale', 'umlaute'], distractors: ['Fahrrade', 'Fahrrads', 'Fahrräden'] },
    { id: 'der-zug', article: 'der', singular: 'Zug', plural: 'Züge', pluralRule: 'Umlaut + -e', category: 'Dinge', it: 'il treno', itPlural: 'i treni', emoji: '🚆', image: 'images/de/der-zug.jpg', worksheet: 'a2', phonics: ['vokale', 'umlaute'], distractors: ['Zuge', 'Zügen', 'Zugs'] },
    { id: 'die-sonne', article: 'die', singular: 'Sonne', plural: 'Sonnen', pluralRule: '-n', category: 'Dinge', it: 'il sole', itPlural: 'i soli', emoji: '☀️', image: 'images/de/die-sonne.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Sonne', 'Sonnes', 'Sönnen'] },
    { id: 'der-mond', article: 'der', singular: 'Mond', plural: 'Monde', pluralRule: '-e', category: 'Dinge', it: 'la luna', itPlural: 'le lune', emoji: '🌙', image: 'images/de/der-mond.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Monden', 'Monds', 'Mönde'] },
    { id: 'der-stern', article: 'der', singular: 'Stern', plural: 'Sterne', pluralRule: '-e', category: 'Dinge', it: 'la stella', itPlural: 'le stelle', emoji: '⭐', image: 'images/de/der-stern.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Sternen', 'Sterns', 'Sterner'] },

    // === RECYCLED SCHOOL & CLASSROOM ILLUSTRATIONS FROM ALE FRENCH (16 new nouns) ===
    { id: 'das-lineal', article: 'das', singular: 'Lineal', plural: 'Lineale', pluralRule: '-e', category: 'Dinge', it: 'il righello', itPlural: 'i righelli', emoji: '📏', image: 'images/une-regle.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Linealen', 'Lineals', 'Lineäler'] },
    { id: 'die-tafel', article: 'die', singular: 'Tafel', plural: 'Tafeln', pluralRule: '-n', category: 'Dinge', it: 'la lavagna', itPlural: 'le lavagne', emoji: '🏫', image: 'images/un-tableau.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Tafel', 'Tafels', 'Täfel'] },
    { id: 'der-schulranzen', article: 'der', singular: 'Schulranzen', plural: 'Schulranzen', pluralRule: 'Invariabile (-)', category: 'Dinge', it: 'lo zaino', itPlural: 'gli zaini', emoji: '🎒', image: 'images/un-cartable.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Schulranzens', 'Schulranzene', 'Schulränzen'] },
    { id: 'die-schere', article: 'die', singular: 'Schere', plural: 'Scheren', pluralRule: '-n', category: 'Dinge', it: 'le forbici', itPlural: 'le forbici', emoji: '✂️', image: 'images/des-ciseaux.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Schere', 'Scheres', 'Scherer'] },
    { id: 'der-radiergummi', article: 'der', singular: 'Radiergummi', plural: 'Radiergummis', pluralRule: '-s', category: 'Dinge', it: 'la gomma', itPlural: 'le gomme', emoji: '🧽', image: 'images/une-gomme.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Radiergummie', 'Radiergummien', 'Radiergummer'] },
    { id: 'der-kleber', article: 'der', singular: 'Kleber', plural: 'Kleber', pluralRule: 'Invariabile (-)', category: 'Dinge', it: 'la colla', itPlural: 'le colle', emoji: '🧴', image: 'images/une-colle.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Klebern', 'Klebers', 'Klebere'] },
    { id: 'das-maeppchen', article: 'das', singular: 'Mäppchen', plural: 'Mäppchen', pluralRule: 'Invariabile (-)', category: 'Dinge', it: 'l\'astuccio', itPlural: 'gli astucci', emoji: '👝', image: 'images/une-trousse.jpg', worksheet: 'a2', phonics: ['umlaute'], distractors: ['Mäppchens', 'Mäppchene', 'Mappchen'] },
    { id: 'der-stuhl', article: 'der', singular: 'Stuhl', plural: 'Stühle', pluralRule: 'Umlaut + -e', category: 'Dinge', it: 'la sedia', itPlural: 'le sedie', emoji: '🪑', image: 'images/une-chaise.jpg', worksheet: 'a2', phonics: ['vokale', 'umlaute'], distractors: ['Stuhle', 'Stühlen', 'Stuhls'] },
    { id: 'der-tisch', article: 'der', singular: 'Tisch', plural: 'Tische', pluralRule: '-e', category: 'Dinge', it: 'il tavolo', itPlural: 'i tavoli', emoji: '🍽️', image: 'images/une-table.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Tischen', 'Tischs', 'Tischer'] },
    { id: 'die-tuer', article: 'die', singular: 'Tür', plural: 'Türen', pluralRule: '-en', category: 'Dinge', it: 'la porta', itPlural: 'le porte', emoji: '🚪', image: 'images/une-porte.jpg', worksheet: 'a2', phonics: ['umlaute'], distractors: ['Türe', 'Türs', 'Turer'] },
    { id: 'das-fenster', article: 'das', singular: 'Fenster', plural: 'Fenster', pluralRule: 'Invariabile (-)', category: 'Dinge', it: 'la finestra', itPlural: 'le finestre', emoji: '🪟', image: 'images/une-fenetre.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Fenstern', 'Fensters', 'Fenstere'] },
    { id: 'der-muelleimer', article: 'der', singular: 'Mülleimer', plural: 'Mülleimer', pluralRule: 'Invariabile (-)', category: 'Dinge', it: 'il cestino', itPlural: 'i cestini', emoji: '🗑️', image: 'images/une-poubelle.jpg', worksheet: 'a2', phonics: ['umlaute', 'zwielaute'], distractors: ['Mülleimern', 'Mülleimers', 'Mulleimer'] },
    { id: 'der-computer', article: 'der', singular: 'Computer', plural: 'Computer', pluralRule: 'Invariabile (-)', category: 'Dinge', it: 'il computer', itPlural: 'i computer', emoji: '💻', image: 'images/un-ordinateur.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Computern', 'Computers', 'Computere'] },
    { id: 'die-bibliothek', article: 'die', singular: 'Bibliothek', plural: 'Bibliotheken', pluralRule: '-en', category: 'Dinge', it: 'la biblioteca', itPlural: 'le biblioteche', emoji: '📚', image: 'images/une-bibliotheque.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Bibliotheke', 'Bibliotheks', 'Bibliotheker'] },
    { id: 'das-wasser', article: 'das', singular: 'Wasser', plural: 'Wasser', pluralRule: 'Invariabile (-)', category: 'Dinge', it: 'l\'acqua', itPlural: 'le acque', emoji: '💧', image: 'images/l-eau.jpg', worksheet: 'a2', phonics: ['vokale'], distractors: ['Wassern', 'Wassers', 'Wässern'] },
    { id: 'das-krankenhaus', article: 'das', singular: 'Krankenhaus', plural: 'Krankenhäuser', pluralRule: 'Umlaut + -er', category: 'Dinge', it: 'l\'ospedale', itPlural: 'gli ospedali', emoji: '🏥', image: 'images/un-hopital.jpg', worksheet: 'a2', phonics: ['zwielaute', 'umlaute'], distractors: ['Krankenhause', 'Krankenhauser', 'Krankenhäusen'] }
  ];

  // Extract German phonics spans (Vokale, Umlaute, Zwielaute) for Level 4 (Scheda 3)
  const ZWIELAUTE = ['äu', 'eu', 'ei', 'ai', 'au'];
  const UMLAUTE = ['ä', 'ö', 'ü'];
  const VOKALE = ['a', 'e', 'i', 'o', 'u'];

  function tokenizeGermanPhonics(word) {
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

  function evaluateGermanTyping(input, targetNoun, mode) {
    // LOG-21: NFC so decomposed umlauts (a + U+0308 from paste/IMEs) compare equal.
    const cleanInput = String(input || '').normalize('NFC').trim().replace(/\s+/g, ' ');
    const expectedWord = String(mode === 'plural' ? targetNoun.plural : targetNoun.singular).normalize('NFC');
    const expectedWithArticle = (
      mode === 'plural'
        ? `die ${targetNoun.plural}`
        : `${targetNoun.article} ${targetNoun.singular}`).normalize('NFC');
    const expectedViele = mode === 'plural' ? `viele ${targetNoun.plural}` : null;

    if (!cleanInput) {
      return { ok: false, reason: 'empty', hint: 'Scrivi la parola con la tastiera!' };
    }

    // Swiss Standard German (de-CH, Zurich schools): ß is always written "ss" (e.g. Grossmutter, Fuss, Füsse).
    const toSwiss = (s) => s.replace(/ß/g, 'ss');
    const swissInput = toSwiss(cleanInput);
    const swissWord = toSwiss(expectedWord);
    const swissWithArt = toSwiss(expectedWithArticle);
    const swissViele = expectedViele ? toSwiss(expectedViele) : null;

    // Exact match (with or without article, or "viele ..." for plural; accepts both ß and Swiss ss)
    if (
      swissInput === swissWord ||
      swissInput === swissWithArt ||
      (swissViele && swissInput === swissViele)
    ) {
      return { ok: true, reason: 'exact', expected: expectedWithArticle };
    }

    // Check capitalization mistake (Nomen must start with uppercase!)
    const lowerInput = swissInput.toLowerCase();
    const lowerWord = swissWord.toLowerCase();
    const lowerWithArt = swissWithArt.toLowerCase();
    const lowerViele = swissViele ? swissViele.toLowerCase() : null;

    if (
      lowerInput === lowerWord ||
      lowerInput === lowerWithArt ||
      (lowerViele && lowerInput === lowerViele)
    ) {
      return {
        ok: false,
        reason: 'capitalization',
        expected: expectedWithArticle,
        hint: `Quasi! I Nomen tedeschi iniziano SEMPRE con la lettera MAIUSCOLA: "${expectedWord}"!`
      };
    }

    // Check umlaut omission (e.g. Haus -> Hauser instead of Häuser)
    const stripUmlaut = (s) =>
      s
        .replace(/ä/g, 'a')
        .replace(/ö/g, 'o')
        .replace(/ü/g, 'u')
        .replace(/Ä/g, 'A')
        .replace(/Ö/g, 'O')
        .replace(/Ü/g, 'U')
        .replace(/ß/g, 'ss');

    if (
      stripUmlaut(lowerInput) === stripUmlaut(lowerWord) ||
      stripUmlaut(lowerInput) === stripUmlaut(lowerWithArt)
    ) {
      return {
        ok: false,
        reason: 'umlaut',
        expected: expectedWithArticle,
        hint: `Occhio agli Umlaut (ä, ö, ü) o alla ß! La grafia esatta è "${expectedWord}".`
      };
    }

    return {
      ok: false,
      reason: 'mismatch',
      expected: expectedWithArticle,
      hint: targetNoun.spellingTrap || `Riprova! La parola giusta è "${expectedWithArticle}".`
    };
  }

  const exported = {
    GERMAN_CATEGORIES,
    GERMAN_ARTICLES,
    GERMAN_NOUNS,
    tokenizeGermanPhonics,
    evaluateGermanTyping
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (root) {
    root.GERMAN_DATA = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
