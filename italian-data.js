// italian-data.js — P3 Italian Grammar Traps (S impura, S pura, un vs un', plurali, Presente & Passato Remoto)
(function () {
  const IT_ARTICLES = [
    // 1. S impura masculine (lo / uno / gli)
    {
      word: 'squalo', plural: 'squali', gender: 'm',
      defArt: 'lo', indefArt: 'uno', pluralArt: 'gli',
      trapType: 's-impura-m',
      ruleHint: 'S impura (sq-) maschile → LO / UNO / GLI!',
      img: 'images/de/der-hai.jpg'
    },
    {
      word: 'scuolabus', plural: 'scuolabus', gender: 'm',
      defArt: 'lo', indefArt: 'uno', pluralArt: 'gli',
      trapType: 's-impura-m',
      ruleHint: 'S impura (sc-) maschile → LO / UNO / GLI!',
      img: 'images/de/der-schulbus.jpg'
    },
    {
      word: 'spazzolino', plural: 'spazzolini', gender: 'm',
      defArt: 'lo', indefArt: 'uno', pluralArt: 'gli',
      trapType: 's-impura-m',
      ruleHint: 'S impura (sp-) maschile → LO / UNO / GLI!',
      img: 'images/se-brosser-les-dents.jpg'
    },
    {
      word: 'scarabeo', plural: 'scarabei', gender: 'm',
      defArt: 'lo', indefArt: 'uno', pluralArt: 'gli',
      trapType: 's-impura-m',
      ruleHint: 'S impura (sc-) maschile → LO / UNO / GLI!',
      img: 'images/de/der-kaefer.jpg'
    },
    {
      word: 'scaffale', plural: 'scaffali', gender: 'm',
      defArt: 'lo', indefArt: 'uno', pluralArt: 'gli',
      trapType: 's-impura-m',
      ruleHint: 'S impura (sc-) maschile → LO / UNO / GLI!',
      img: 'images/une-bibliotheque.jpg'
    },

    // 2. S pura masculine (il / un / i) — direct contrast against S impura!
    {
      word: 'sole', plural: 'soli', gender: 'm',
      defArt: 'il', indefArt: 'un', pluralArt: 'i',
      trapType: 's-pura-m',
      ruleHint: 'S pura (s + vocale "so-") maschile → IL / UN / I (mai LO)!',
      img: 'images/de/die-sonne.jpg'
    },
    {
      word: 'semaforo', plural: 'semafori', gender: 'm',
      defArt: 'il', indefArt: 'un', pluralArt: 'i',
      trapType: 's-pura-m',
      ruleHint: 'S pura (s + vocale "se-") maschile → IL / UN / I!',
      img: 'images/de/die-ampel.jpg'
    },
    {
      word: 'salmone', plural: 'salmoni', gender: 'm',
      defArt: 'il', indefArt: 'un', pluralArt: 'i',
      trapType: 's-pura-m',
      ruleHint: 'S pura (s + vocale "sa-") maschile → IL / UN / I!',
      img: 'images/de/der-fisch.jpg'
    },
    {
      word: 'sabato', plural: 'sabati', gender: 'm',
      defArt: 'il', indefArt: 'un', pluralArt: 'i',
      trapType: 's-pura-m',
      ruleHint: 'S pura (s + vocale "sa-") maschile → IL / UN / I!',
      img: 'images/de/der-kalender.jpg'
    },

    // 3. Feminine S impura (la / una / le) — CLASSIC TRAP!
    {
      word: 'stella', plural: 'stelle', gender: 'f',
      defArt: 'la', indefArt: 'una', pluralArt: 'le',
      trapType: 's-impura-f',
      ruleHint: "Attenzione: 'stella' è femminile → LA / UNA / LE (mai LO anche con S impura)!",
      img: 'images/de/der-stern.jpg'
    },
    {
      word: 'scimmia', plural: 'scimmie', gender: 'f',
      defArt: 'la', indefArt: 'una', pluralArt: 'le',
      trapType: 's-impura-f',
      ruleHint: "Attenzione: 'scimmia' è femminile → LA / UNA / LE (mai LO)!",
      img: 'images/de/der-affe.jpg'
    },
    {
      word: 'stagione', plural: 'stagioni', gender: 'f',
      defArt: 'la', indefArt: 'una', pluralArt: 'le',
      trapType: 's-impura-f',
      ruleHint: "Attenzione: 'stagione' è femminile → LA / UNA / LE (mai LO)!",
      img: 'images/de/die-jahreszeit.jpg'
    },

    // 4. z / gn / ps / y masculine (lo / uno / gli)
    {
      word: 'zaino', plural: 'zaini', gender: 'm',
      defArt: 'lo', indefArt: 'uno', pluralArt: 'gli',
      trapType: 'z-gn-m',
      ruleHint: 'Maschile con Z → LO / UNO / GLI!',
      img: 'images/un-cartable.jpg'
    },
    {
      word: 'zio', plural: 'zii', gender: 'm',
      defArt: 'lo', indefArt: 'uno', pluralArt: 'gli',
      trapType: 'z-gn-m',
      ruleHint: 'Maschile con Z → LO / UNO / GLI!',
      img: 'images/de/der-vater.jpg'
    },
    {
      word: 'yak', plural: 'yak', gender: 'm',
      defArt: 'lo', indefArt: 'uno', pluralArt: 'gli',
      trapType: 'z-gn-m',
      ruleHint: 'Maschile con Y → LO / UNO / GLI!',
      img: 'images/de/der-yak.jpg'
    },

    // 5. Masculine vowel (l' / un NO apostrophe! / gli)
    {
      word: 'albero', plural: 'alberi', gender: 'm',
      defArt: "l'", indefArt: 'un', pluralArt: 'gli',
      trapType: 'vowel-m',
      ruleHint: "Maschile con vocale → L' / UN (SENZA apostrofo!) / GLI!",
      img: 'images/de/der-baum.jpg'
    },
    {
      word: 'armadio', plural: 'armadi', gender: 'm',
      defArt: "l'", indefArt: 'un', pluralArt: 'gli',
      trapType: 'vowel-m',
      ruleHint: "Maschile con vocale → L' / UN (SENZA apostrofo!) / GLI!",
      img: 'images/une-armoire.jpg'
    },
    {
      word: 'orso', plural: 'orsi', gender: 'm',
      defArt: "l'", indefArt: 'un', pluralArt: 'gli',
      trapType: 'vowel-m',
      ruleHint: "Maschile con vocale → L' / UN (SENZA apostrofo!) / GLI!",
      img: 'images/de/der-baer.jpg'
    },
    {
      word: 'elefante', plural: 'elefanti', gender: 'm',
      defArt: "l'", indefArt: 'un', pluralArt: 'gli',
      trapType: 'vowel-m',
      ruleHint: "Maschile con vocale → L' / UN (SENZA apostrofo!) / GLI!",
      img: 'images/de/der-elefant.jpg'
    },
    {
      word: 'uccello', plural: 'uccelli', gender: 'm',
      defArt: "l'", indefArt: 'un', pluralArt: 'gli',
      trapType: 'vowel-m',
      ruleHint: "Maschile con vocale → L' / UN (SENZA apostrofo!) / GLI!",
      img: 'images/de/der-vogel.jpg'
    },
    {
      word: 'aereo', plural: 'aerei', gender: 'm',
      defArt: "l'", indefArt: 'un', pluralArt: 'gli',
      trapType: 'vowel-m',
      ruleHint: "Maschile con vocale → L' / UN (SENZA apostrofo!) / GLI!",
      img: 'images/de/das-flugzeug.jpg'
    },
    {
      word: 'ospedale', plural: 'ospedali', gender: 'm',
      defArt: "l'", indefArt: 'un', pluralArt: 'gli',
      trapType: 'vowel-m',
      ruleHint: "Maschile con vocale → L' / UN (SENZA apostrofo!) / GLI!",
      img: 'images/un-hopital.jpg'
    },

    // 6. Feminine vowel (l' / un' WITH apostrophe! / le) — CLASSIC P3 TRAP!
    {
      word: 'ape', plural: 'api', gender: 'f',
      defArt: "l'", indefArt: "un'", pluralArt: 'le',
      trapType: 'vowel-f',
      ruleHint: "Femminile con vocale → L' / UN' (CON l'apostrofo!) / LE!",
      img: 'images/de/die-biene.jpg'
    },
    {
      word: 'anatra', plural: 'anatre', gender: 'f',
      defArt: "l'", indefArt: "un'", pluralArt: 'le',
      trapType: 'vowel-f',
      ruleHint: "Femminile con vocale → L' / UN' (CON l'apostrofo!) / LE!",
      img: 'images/de/die-ente.jpg'
    },
    {
      word: 'oca', plural: 'oche', gender: 'f',
      defArt: "l'", indefArt: "un'", pluralArt: 'le',
      trapType: 'vowel-f',
      ruleHint: "Femminile con vocale → L' / UN' (CON l'apostrofo!) / LE!",
      img: 'images/de/die-gans.jpg'
    },
    {
      word: 'auto', plural: 'auto', gender: 'f',
      defArt: "l'", indefArt: "un'", pluralArt: 'le',
      trapType: 'vowel-f',
      ruleHint: "Femminile con vocale → L' / UN' (CON l'apostrofo!) / LE!",
      img: 'images/de/das-auto.jpg'
    },
    {
      word: 'acqua', plural: 'acque', gender: 'f',
      defArt: "l'", indefArt: "un'", pluralArt: 'le',
      trapType: 'vowel-f',
      ruleHint: "Femminile con vocale → L' / UN' (CON l'apostrofo!) / LE!",
      img: 'images/l-eau.jpg'
    },

    // 7. Feminine Z traps & regular contrasts
    {
      word: 'zebra', plural: 'zebre', gender: 'f',
      defArt: 'la', indefArt: 'una', pluralArt: 'le',
      trapType: 'z-f',
      ruleHint: "Attenzione: 'zebra' inizia con Z ma è femminile → LA / UNA / LE!",
      img: 'images/de/das-zebra.jpg'
    },
    {
      word: 'zucca', plural: 'zucche', gender: 'f',
      defArt: 'la', indefArt: 'una', pluralArt: 'le',
      trapType: 'z-f',
      ruleHint: "Attenzione: 'zucca' inizia con Z ma è femminile → LA / UNA / LE!",
      img: 'images/de/der-kuerbis.jpg'
    },
    {
      word: 'zia', plural: 'zie', gender: 'f',
      defArt: 'la', indefArt: 'una', pluralArt: 'le',
      trapType: 'z-f',
      ruleHint: "Attenzione: 'zia' è femminile → LA / UNA / LE (mentre LO zio è maschile)!",
      img: 'images/de/die-tante.jpg'
    },
    {
      word: 'drago', plural: 'draghi', gender: 'm',
      defArt: 'il', indefArt: 'un', pluralArt: 'i',
      trapType: 'regular',
      ruleHint: 'Maschile regolare con consonante → IL / UN / I!',
      img: 'images/de/der-drache.jpg'
    },
    {
      word: 'gufo', plural: 'gufi', gender: 'm',
      defArt: 'il', indefArt: 'un', pluralArt: 'i',
      trapType: 'regular',
      ruleHint: 'Maschile regolare con consonante → IL / UN / I!',
      img: 'images/de/der-uhu.jpg'
    },
    {
      word: 'cavallo', plural: 'cavalli', gender: 'm',
      defArt: 'il', indefArt: 'un', pluralArt: 'i',
      trapType: 'regular',
      ruleHint: 'Maschile regolare con consonante → IL / UN / I!',
      img: 'images/de/das-pferd.jpg'
    },
    {
      word: 'matita', plural: 'matite', gender: 'f',
      defArt: 'la', indefArt: 'una', pluralArt: 'le',
      trapType: 'regular',
      ruleHint: 'Femminile regolare con consonante → LA / UNA / LE!',
      img: 'images/un-crayon.jpg'
    },
    {
      word: 'tartaruga', plural: 'tartarughe', gender: 'f',
      defArt: 'la', indefArt: 'una', pluralArt: 'le',
      trapType: 'regular',
      ruleHint: 'Femminile regolare con consonante → LA / UNA / LE!',
      img: 'images/de/die-schildkroete.jpg'
    }
  ];

  const IT_VERBS = [
    {
      inf: 'essere', group: 'Irregolare', img: 'images/etre.jpg',
      forms: ['io sono', 'tu sei', 'lui/lei è', 'noi siamo', 'voi siete', 'loro sono'],
      passatoRemoto: ['io fui', 'tu fosti', 'lui/lei fu', 'noi fummo', 'voi foste', 'loro furono'],
      kidTraps: ['esso', 'esi', 'essiamo', 'essono'],
      prKidTraps: ['essei', 'fusti', 'fò', 'furonno']
    },
    {
      inf: 'avere', group: 'Irregolare', img: 'images/avoir.jpg',
      forms: ['io ho', 'tu hai', 'lui/lei ha', 'noi abbiamo', 'voi avete', 'loro hanno'],
      passatoRemoto: ['io ebbi', 'tu avesti', 'lui/lei ebbe', 'noi avemmo', 'voi aveste', 'loro ebbero'],
      kidTraps: ['avo', 'avi', 'aviamo', 'avono'],
      prKidTraps: ['avetti', 'ebbiò', 'ebbetti', 'ebbono']
    },
    {
      inf: 'fare', group: 'Irregolare', img: 'images/faire.jpg',
      forms: ['io faccio', 'tu fai', 'lui/lei fa', 'noi facciamo', 'voi fate', 'loro fanno'],
      passatoRemoto: ['io feci', 'tu facesti', 'lui/lei fece', 'noi facemmo', 'voi faceste', 'loro fecero'],
      kidTraps: ['faco', 'faci', 'fiamo', 'fano'],
      prKidTraps: ['fetti', 'facii', 'fecè', 'feciono']
    },
    {
      inf: 'dire', group: 'Irregolare', img: 'images/repondre.jpg',
      forms: ['io dico', 'tu dici', 'lui/lei dice', 'noi diciamo', 'voi dite', 'loro dicono'],
      passatoRemoto: ['io dissi', 'tu dicesti', 'lui/lei disse', 'noi dicemmo', 'voi diceste', 'loro dissero'],
      kidTraps: ['diro', 'diri', 'diriamo', 'dicete'],
      prKidTraps: ['diciò', 'dirii', 'disseva', 'dissono']
    },
    {
      inf: 'andare', group: 'Irregolare', img: 'images/aller.jpg',
      forms: ['io vado', 'tu vai', 'lui/lei va', 'noi andiamo', 'voi andate', 'loro vanno'],
      passatoRemoto: ['io andai', 'tu andasti', 'lui/lei andò', 'noi andammo', 'voi andaste', 'loro andarono'],
      kidTraps: ['ando', 'andi', 'anda', 'andono'],
      prKidTraps: ['vaddi', 'andetti', 'andè', 'andaronno']
    },
    {
      inf: 'uscire', group: 'Irregolare', img: 'images/une-porte.jpg',
      forms: ['io esco', 'tu esci', 'lui/lei esce', 'noi usciamo', 'voi uscite', 'loro escono'],
      passatoRemoto: ['io uscii', 'tu uscisti', 'lui/lei uscì', 'noi uscimmo', 'voi usciste', 'loro uscirono'],
      kidTraps: ['usco', 'usci', 'usce', 'esciamo'],
      prKidTraps: ['escii', 'uscetti', 'escì', 'escirono']
    },
    {
      inf: 'venire', group: 'Irregolare', img: 'images/marcher.jpg',
      forms: ['io vengo', 'tu vieni', 'lui/lei viene', 'noi veniamo', 'voi venite', 'loro vengono'],
      passatoRemoto: ['io venni', 'tu venisti', 'lui/lei venne', 'noi venimmo', 'voi veniste', 'loro vennero'],
      kidTraps: ['venio', 'veni', 'vengiamo', 'venono'],
      prKidTraps: ['venii', 'vienni', 'vennè', 'vennono']
    },
    {
      inf: 'potere', group: 'Irregolare', img: 'images/de/der-drache.jpg',
      forms: ['io posso', 'tu puoi', 'lui/lei può', 'noi possiamo', 'voi potete', 'loro possono'],
      passatoRemoto: ['io potei', 'tu potesti', 'lui/lei poté', 'noi potemmo', 'voi poteste', 'loro poterono'],
      kidTraps: ['poto', 'possio', 'potiamo', 'potono'],
      prKidTraps: ['possi', 'possetti', 'potò', 'potrono']
    },
    {
      inf: 'volere', group: 'Irregolare', img: 'images/de/der-loewe.jpg',
      forms: ['io voglio', 'tu vuoi', 'lui/lei vuole', 'noi vogliamo', 'voi volete', 'loro vogliono'],
      passatoRemoto: ['io volli', 'tu volesti', 'lui/lei volle', 'noi volemmo', 'voi voleste', 'loro vollero'],
      kidTraps: ['volo', 'voli', 'voliamo', 'volono'],
      prKidTraps: ['volii', 'volei', 'vollè', 'vollono']
    },
    {
      inf: 'bere', group: '2ª (-ere) Irreg.', img: 'images/boire.jpg',
      forms: ['io bevo', 'tu bevi', 'lui/lei beve', 'noi beviamo', 'voi bevete', 'loro bevono'],
      passatoRemoto: ['io bevvi', 'tu bevesti', 'lui/lei bevve', 'noi bevemmo', 'voi beveste', 'loro bevvero'],
      kidTraps: ['bero', 'beri', 'beriamo', 'berono'],
      prKidTraps: ['bevii', 'bevò', 'bevvè', 'bevvono']
    },
    {
      inf: 'leggere', group: '2ª (-ere)', img: 'images/lire.jpg',
      forms: ['io leggo', 'tu leggi', 'lui/lei legge', 'noi leggiamo', 'voi leggete', 'loro leggono'],
      passatoRemoto: ['io lessi', 'tu leggesti', 'lui/lei lesse', 'noi leggemmo', 'voi leggeste', 'loro lessero'],
      kidTraps: ['leggio', 'leggei', 'leggiono', 'leggate'],
      prKidTraps: ['leggii', 'leggei', 'lessè', 'lessono']
    },
    {
      inf: 'scrivere', group: '2ª (-ere)', img: 'images/ecrire.jpg',
      forms: ['io scrivo', 'tu scrivi', 'lui/lei scrive', 'noi scriviamo', 'voi scrivete', 'loro scrivono'],
      passatoRemoto: ['io scrissi', 'tu scrivesti', 'lui/lei scrisse', 'noi scrivemmo', 'voi scriveste', 'loro scrissero'],
      kidTraps: ['scrivio', 'scrivei', 'scrivate', 'scriviano'],
      prKidTraps: ['scrivii', 'scrivei', 'scrissè', 'scrissono']
    },
    {
      inf: 'guardare', group: '1ª (-are)', img: 'images/regarder.jpg',
      forms: ['io guardo', 'tu guardi', 'lui/lei guarda', 'noi guardiamo', 'voi guardate', 'loro guardano'],
      passatoRemoto: ['io guardai', 'tu guardasti', 'lui/lei guardò', 'noi guardammo', 'voi guardaste', 'loro guardarono'],
      kidTraps: ['guardio', 'guarde', 'guardemo', 'guardono'],
      prKidTraps: ['guardii', 'guardetti', 'guardè', 'guardaronno']
    },
    {
      inf: 'ascoltare', group: '1ª (-are)', img: 'images/ecouter.jpg',
      forms: ['io ascolto', 'tu ascolti', 'lui/lei ascolta', 'noi ascoltiamo', 'voi ascoltate', 'loro ascoltano'],
      passatoRemoto: ['io ascoltai', 'tu ascoltasti', 'lui/lei ascoltò', 'noi ascoltammo', 'voi ascoltaste', 'loro ascoltarono'],
      kidTraps: ['ascoltio', 'ascolte', 'ascoltemo', 'ascoltono'],
      prKidTraps: ['ascoltii', 'ascoltetti', 'ascoltè', 'ascoltaronno']
    },
    {
      inf: 'cantare', group: '1ª (-are)', img: 'images/chanter.jpg',
      forms: ['io canto', 'tu canti', 'lui/lei canta', 'noi cantiamo', 'voi cantate', 'loro cantano'],
      passatoRemoto: ['io cantai', 'tu cantasti', 'lui/lei cantò', 'noi cantammo', 'voi cantaste', 'loro cantarono'],
      kidTraps: ['cantio', 'cante', 'cantemo', 'cantono'],
      prKidTraps: ['cantii', 'cantetti', 'cantè', 'cantaronno']
    },
    {
      inf: 'mangiare', group: '1ª (-are)', img: 'images/manger.jpg',
      forms: ['io mangio', 'tu mangi', 'lui/lei mangia', 'noi mangiamo', 'voi mangiate', 'loro mangiano'],
      passatoRemoto: ['io mangiai', 'tu mangiasti', 'lui/lei mangiò', 'noi mangiammo', 'voi mangiaste', 'loro mangiarono'],
      kidTraps: ['mango', 'mangii', 'mange', 'mangiono'],
      prKidTraps: ['mangii', 'mangetti', 'mangiè', 'mangiaronno']
    },
    {
      inf: 'camminare', group: '1ª (-are)', img: 'images/marcher.jpg',
      forms: ['io cammino', 'tu cammini', 'lui/lei cammina', 'noi camminiamo', 'voi camminate', 'loro camminano'],
      passatoRemoto: ['io camminai', 'tu camminasti', 'lui/lei camminò', 'noi camminammo', 'voi camminaste', 'loro camminarono'],
      kidTraps: ['camminio', 'cammine', 'camminemo', 'camminono'],
      prKidTraps: ['camminii', 'camminetti', 'camminè', 'camminaronno']
    },
    {
      inf: 'dormire', group: '3ª (-ire)', img: 'images/dormir.jpg',
      forms: ['io dormo', 'tu dormi', 'lui/lei dorme', 'noi dormiamo', 'voi dormite', 'loro dormono'],
      passatoRemoto: ['io dormii', 'tu dormisti', 'lui/lei dormì', 'noi dormimmo', 'voi dormiste', 'loro dormirono'],
      kidTraps: ['dormio', 'dorma', 'dormete', 'dormano'],
      prKidTraps: ['dormai', 'dormetti', 'dormò', 'dormaronno']
    }
  ];

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function buildArticleQuizDeck(count = 10) {
    const traps = shuffle(IT_ARTICLES.filter((x) => x.trapType !== 'regular'));
    const regulars = shuffle(IT_ARTICLES.filter((x) => x.trapType === 'regular'));
    const trapTarget = Math.min(traps.length, Math.max(Math.ceil(count * 0.7), 6));
    const regTarget = Math.max(0, count - trapTarget);
    const chosen = [...traps.slice(0, trapTarget), ...regulars.slice(0, regTarget)];
    while (chosen.length < count && traps.length > chosen.length) {
      chosen.push(traps[chosen.length]);
    }
    return shuffle(chosen).slice(0, count);
  }

  function buildVerbQuizQuestions(count = 10, tenseMode = 'presente') {
    const verbs = shuffle(IT_VERBS);
    const pool = [];
    for (let i = 0; i < count; i++) {
      const v = verbs[i % verbs.length];
      const tense = tenseMode === 'mix'
        ? (i % 2 === 0 ? 'presente' : 'passatoRemoto')
        : (tenseMode === 'passatoRemoto' ? 'passatoRemoto' : 'presente');
      const formList = tense === 'passatoRemoto' ? v.passatoRemoto : v.forms;
      const trapList = tense === 'passatoRemoto' ? (v.prKidTraps || []) : (v.kidTraps || []);

      const personIdx = Math.floor(Math.random() * formList.length);
      const form = formList[personIdx];
      const [pronoun, ...rest] = form.split(' ');
      const correct = rest.join(' ');

      const distractorSet = new Set();
      for (const t of shuffle(trapList)) {
        if (t && t !== correct) distractorSet.add(t);
        if (distractorSet.size >= 2) break;
      }
      for (const f of shuffle(formList)) {
        const conj = f.split(' ').slice(1).join(' ');
        if (conj && conj !== correct) distractorSet.add(conj);
        if (distractorSet.size >= 3) break;
      }

      const opts = shuffle([correct, ...Array.from(distractorSet).slice(0, 3)]);
      pool.push({
        inf: v.inf,
        group: v.group,
        img: v.img,
        tense,
        tenseLabel: tense === 'passatoRemoto' ? 'Passato Remoto' : 'Presente',
        pronoun,
        correct,
        full: form,
        opts
      });
    }
    return pool;
  }

  const exported = { IT_ARTICLES, IT_VERBS, buildArticleQuizDeck, buildVerbQuizQuestions };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof window !== 'undefined') {
    window.ITALIAN_DATA = exported;
  }
})();
