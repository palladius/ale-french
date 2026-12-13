// tests/content-correctness.test.mjs — CONTENT & PEDAGOGY regression tests (review content.md C-01..C-21, tests.md T8/T11)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const rel = (p) => path.join(ROOT, p);

const LC = require('../liste-courses-data.js');
const PC = require('../p3-cross-data.js');
const MC = require('../mots-caches-data.js');
const IT = require('../italian-data.js');
const EN = require('../english-data.js');
const P3 = require('../german-p3-data.js');
const GD = require('../german-data.js');
const SEBY = require('../seby-data.js');
const VERBS = JSON.parse(fs.readFileSync(rel('verbs.json'), 'utf8'));
const { slugifyAudio } = require('../src/lang-hint.js');
const { readId3Tags, normalizeTitle } = require('../scripts/lib/id3.cjs');

function seededRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Audio: one text per slug per dir, manifest == data, ID3 title == data (C-04, C-22, T8)
// ---------------------------------------------------------------------------
function frenchRootSlug(text) {
  return String(text || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, '-').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
function germanSlug(text) {
  return String(text || '').trim().toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function collectAllAudioEntries() {
  const out = [];
  const push = (relPath, text, src) => out.push({ relPath, text: String(text).trim(), src });
  for (const e of LC.getAllAudioEntries()) push(e.path, e.text, 'liste-courses');
  for (const e of PC.getAllAudioEntries()) push(e.path, e.text, 'p3-cross');
  for (const e of MC.getAllAudioEntries()) push(e.path, e.text, 'mots-caches');
  // Every p3-cross item the UI actually plays (word + opposite + sentence), including overridden slugs
  for (const lang of Object.keys(PC.CONTRARI)) {
    for (const p of PC.CONTRARI[lang]) {
      push(PC.getAudioPath(p.audioSlug, lang), p.opposite, 'p3-cross:opp');
      push(PC.getAudioPath(p.wordAudioSlug || PC.phraseToSlug(p.word), lang), p.word, 'p3-cross:word');
    }
  }
  for (const a of IT.IT_ARTICLES) {
    const def = a.defArt === "l'" ? `l'${a.word}` : `${a.defArt} ${a.word}`;
    const indef = a.indefArt === "un'" ? `un'${a.word}` : `${a.indefArt} ${a.word}`;
    for (const phrase of [a.word, a.plural, def, indef, `${a.pluralArt} ${a.plural}`]) {
      push(`audio/it/games/${slugifyAudio(phrase)}.mp3`, phrase, 'italian-articles');
    }
  }
  for (const v of IT.IT_VERBS) push(`audio/it/games/${slugifyAudio(v.inf)}.mp3`, v.inf, 'italian-verbs');
  for (const s of EN.SENTENCES) push(EN.getAudioPath(s.audioSlug), s.fullSentence, 'english');
  for (const e of P3.collectAllAudioPhrases()) push(P3.getP3AudioPath(e.slug), e.text, 'german-p3');
  for (const n of GD.GERMAN_NOUNS) {
    for (const t of [`${n.article} ${n.singular}`, `die ${n.plural}`]) push(`audio/de/${germanSlug(t)}.mp3`, t, 'german');
  }
  for (const v of VERBS) {
    push(`audio/${frenchRootSlug(v.infinitive)}.mp3`, v.infinitive, 'verbs.json');
    for (const c of v.conjugation || []) push(`audio/${frenchRootSlug(c.full)}.mp3`, c.full, 'verbs.json');
  }
  return out;
}

const ALL_AUDIO = collectAllAudioEntries();

test('C-04/C-22: every audio file path maps to exactly ONE text across all generators (no salé→sale.mp3, sucré→sucre.mp3)', () => {
  const byPath = new Map();
  for (const e of ALL_AUDIO) {
    if (!byPath.has(e.relPath)) byPath.set(e.relPath, new Map());
    byPath.get(e.relPath).set(e.text, e.src);
  }
  const collisions = [];
  for (const [p, texts] of byPath) if (texts.size > 1) collisions.push(`${p} <- ${JSON.stringify([...texts.keys()])}`);
  assert.deepEqual(collisions, [], `Audio slug collisions:\n${collisions.join('\n')}`);
});

test('T8: every audio entry has an MP3 whose manifest text AND ID3 title equal the displayed text', () => {
  const manifests = new Map();
  const manifestFor = (relPath) => {
    const dir = path.dirname(relPath);
    if (!manifests.has(dir)) {
      const mp = rel(path.join(dir, 'manifest.json'));
      const clips = fs.existsSync(mp) ? JSON.parse(fs.readFileSync(mp, 'utf8')).clips || {} : {};
      const bySlug = new Map();
      for (const c of Object.values(clips)) bySlug.set(c.slug, c);
      manifests.set(dir, bySlug);
    }
    return manifests.get(dir);
  };
  const problems = [];
  const seen = new Set();
  for (const e of ALL_AUDIO) {
    if (seen.has(e.relPath)) continue;
    seen.add(e.relPath);
    const abs = rel(e.relPath);
    if (!fs.existsSync(abs)) { problems.push(`MISSING ${e.relPath} (${e.text})`); continue; }
    const slug = path.basename(e.relPath, '.mp3');
    const clip = manifestFor(e.relPath).get(slug);
    if (!clip) problems.push(`NO MANIFEST ${e.relPath}`);
    else if (normalizeTitle(clip.text) !== normalizeTitle(e.text)) problems.push(`MANIFEST TEXT ${e.relPath}: ${JSON.stringify(clip.text)} != ${JSON.stringify(e.text)}`);
    const tags = readId3Tags(abs);
    if (!tags || normalizeTitle(tags.title) !== normalizeTitle(e.text)) {
      problems.push(`ID3 TITLE ${e.relPath}: ${JSON.stringify(tags && tags.title)} != ${JSON.stringify(e.text)}`);
    }
  }
  assert.deepEqual(problems, [], problems.join('\n'));
});

test('T11: TTS generators skip only when the ID3 title matches the text, and send the API key in a header', () => {
  const gens = fs.readdirSync(rel('scripts')).filter((f) => /^generate-.*\.mjs$/.test(f));
  for (const f of gens) {
    const src = fs.readFileSync(rel(`scripts/${f}`), 'utf8');
    assert.doesNotMatch(src, /[?&]key=\$\{/, `${f} must not put the API key in the URL query`);
    if (/-tts\.mjs$/.test(f)) {
      assert.match(src, /isUpToDateGeminiClip\(/, `${f} must use isUpToDateGeminiClip(mp3, text) for skip logic`);
      assert.match(src, /x-goog-api-key/, `${f} must send x-goog-api-key header`);
    }
  }
});

// ---------------------------------------------------------------------------
// C-01: opposites — alternative valid answers are accepted and never offered as distractors
// ---------------------------------------------------------------------------
test('C-01: canonical alternative opposites are declared in alsoValid', () => {
  const find = (lang, word) => PC.CONTRARI[lang].find((p) => p.word === word);
  assert.ok(find('it', 'nuovo').alsoValid.includes('vecchio'));
  assert.ok(find('fr', 'nouveau').alsoValid.includes('vieux'));
  assert.ok(find('en', 'loud').alsoValid.includes('soft'));
});

test('C-01: buildOppositeChoices never offers an alsoValid answer as a distractor; isAcceptedOpposite accepts it', () => {
  assert.equal(typeof PC.buildOppositeChoices, 'function');
  assert.equal(typeof PC.isAcceptedOpposite, 'function');
  for (const lang of Object.keys(PC.CONTRARI)) {
    for (const item of PC.CONTRARI[lang]) {
      for (let seed = 1; seed <= 60; seed++) {
        const choices = PC.buildOppositeChoices(item, lang, { rng: seededRng(seed) });
        assert.equal(choices.length, 4, `${lang}:${item.word} needs 4 choices`);
        assert.equal(new Set(choices).size, 4);
        assert.ok(choices.includes(item.opposite));
        const correctOnes = choices.filter((c) => PC.isAcceptedOpposite(item, c));
        assert.deepEqual(correctOnes, [item.opposite], `${lang}:${item.word} offers >1 valid answer: ${choices}`);
      }
      for (const alt of item.alsoValid || []) assert.ok(PC.isAcceptedOpposite(item, alt));
    }
  }
});

test('C-06: opposites are true canonical opposites (golden pairs)', () => {
  const pairs = (lang) => Object.fromEntries(PC.CONTRARI[lang].map((p) => [p.word, p.opposite]));
  const fr = pairs('fr');
  assert.equal(fr.dur, 'mou');
  assert.equal(fr.proche, 'lointain');
  assert.equal(fr.bruyant, 'silencieux');
  const en = pairs('en');
  assert.equal(en.brave, 'scared');
});

// Riccardo: "Dolce non è l'opposto di salato, e duro di dolce!" — accepted answers (opposite + alsoValid)
// must be true dictionary antonyms of `word` in the SAME sense, never another category (taste, difficulty, size).
const OPPOSITE_DENYLIST = {
  it: { dolce: ['salato', 'salata'], duro: ['dolce', 'facile'], alto: ['piccolo'], grande: ['basso'] },
  fr: { sucré: ['salé', 'salée', 'sale'], dur: ['doux', 'facile'], haut: ['petit'], grand: ['bas'] },
  en: { sweet: ['salty', 'savoury', 'savory'], hard: ['easy', 'sweet'], tall: ['small', 'little'], big: ['short'] }
};
test('C-06b: no "different category" word is ever accepted as an opposite (salato/salé/salty ≠ sweet, doux ≠ dur, easy ≠ hard rock)', () => {
  const find = (lang, word) => PC.CONTRARI[lang].find((p) => p.word === word);
  assert.equal(find('it', 'dolce').opposite, 'amaro');
  assert.equal(find('fr', 'sucré').opposite, 'amer');
  assert.equal(find('en', 'sweet').opposite, 'sour');
  assert.equal(find('fr', 'dur').opposite, 'mou');
  for (const [lang, rules] of Object.entries(OPPOSITE_DENYLIST)) {
    for (const [word, banned] of Object.entries(rules)) {
      const item = find(lang, word);
      if (!item) continue;
      for (const b of banned) {
        assert.equal(PC.isAcceptedOpposite(item, b), false, `${lang}: "${b}" must never be accepted as the opposite of "${word}"`);
      }
    }
  }
});

// ---------------------------------------------------------------------------
// C-02 / C-14: Italian verb trap lists contain no real or accepted forms
// ---------------------------------------------------------------------------
const IT_ACCEPTED_VARIANTS = {
  potere: ['potetti', 'potette', 'potettero'],
  bere: ['bevetti', 'bevette', 'bevettero', 'bevei'],
  dovere: ['dovetti', 'dovette', 'dovettero'],
  sedere: ['sedetti', 'sedette', 'sedettero']
};
test('C-02/C-14: kidTraps/prKidTraps ∩ (real forms of any person/tense ∪ accepted variants) = ∅', () => {
  const conj = (f) => f.split(' ').slice(1).join(' ');
  for (const v of IT.IT_VERBS) {
    const real = new Set([...v.forms.map(conj), ...v.passatoRemoto.map(conj), ...(IT_ACCEPTED_VARIANTS[v.inf] || [])]);
    const bad = [...(v.kidTraps || []), ...(v.prKidTraps || [])].filter((t) => real.has(t));
    assert.deepEqual(bad, [], `${v.inf}: trap list contains valid forms ${bad}`);
  }
});

test('C-02: the passato remoto quiz never marks a valid variant (potetti) as wrong', () => {
  for (let k = 0; k < 400; k++) {
    for (const q of IT.buildVerbQuizQuestions(10, 'passatoRemoto')) {
      const variants = IT_ACCEPTED_VARIANTS[q.inf] || [];
      const offered = q.opts.filter((o) => o !== q.correct && variants.includes(o));
      assert.deepEqual(offered, [], `${q.full}: offers valid variant(s) ${offered} as wrong`);
    }
  }
});

// ---------------------------------------------------------------------------
// C-03: German adjective noun-phrases — non-accepted choices must be absurd
// ---------------------------------------------------------------------------
test('C-03: no semantically valid adjective is offered as a wrong choice (die nassen Kinder, der nasse Löwe)', () => {
  const PLAUSIBLE = {
    'np-kinder': ['nassen', 'kalten', 'warmen', 'langsamen', 'bunten'],
    'np-loewe': ['nasse', 'langsame', 'warme', 'kalte', 'witzige', 'fröhliche'],
    'np-rose': ['nasse', 'kalte', 'reife', 'wilde'],
    'np-getraenk': ['bunte', 'warme'],
    'np-mond': ['kalte', 'bunte', 'helle'],
    'np-haus': ['warme', 'kalte', 'witzige', 'nasse', 'runde']
  };
  for (const np of P3.adjektive.nounPhrases) {
    const wrongOnes = np.choices.filter((c) => !np.accepted.includes(c));
    const plausible = wrongOnes.filter((c) => (PLAUSIBLE[np.id] || []).includes(c));
    assert.deepEqual(plausible, [], `${np.id}: plausible adjective(s) ${plausible} would be marked wrong`);
    assert.ok(np.accepted.includes(np.best));
  }
});

// ---------------------------------------------------------------------------
// C-05: accents actually blanked
// ---------------------------------------------------------------------------
test('C-05: IT "accenti" items always blank the accented letter; every word with an accent/umlaut blanks at least one', () => {
  const nonAscii = /[àâäçéèêëîïôöùûüÿßœæìòÀ-ÿ]/;
  for (const lang of ['fr', 'de', 'it', 'en']) {
    for (const w of LC.getWordsByLang(lang)) {
      const accentIdx = [...w.full].map((ch, i) => (nonAscii.test(ch) ? i : -1)).filter((i) => i >= 0);
      if (accentIdx.length === 0) continue;
      const masked = accentIdx.filter((i) => w.missingIndices.includes(i));
      assert.ok(masked.length > 0, `${lang}:${w.full} never blanks its accent (${LC.buildMaskedWord(w)})`);
    }
  }
  const accenti = LC.getWordsByLang('it').filter((w) => w.category === 'accenti');
  assert.ok(accenti.length >= 6);
});

// ---------------------------------------------------------------------------
// C-07 / C-08 / C-17: punctuation sentences are unambiguous & grammatical
// ---------------------------------------------------------------------------
test('C-07: IT "?" items start with an interrogative word, "!" items with an exclamatory marker', () => {
  const Q = /^(Chi|Che cosa|Cosa|Dove|Quando|Quant[aeio]|Qual|Quale|Come|Perché)\b/;
  const X = /^(Che (bell|buon|grand|meravigl)|Evviva|Urrà|Attent[oa]|Aiuto|Bravissim|Forza|Accidenti|Mamma mia)/;
  for (const s of PC.PUNTEGGIATURA.it) {
    if (s.punctuation === '?') assert.match(s.stem, Q, `ambiguous IT question: ${s.stem}`);
    if (s.punctuation === '!') assert.match(s.stem, X, `ambiguous IT exclamation: ${s.stem}`);
    if (s.punctuation === '.') {
      assert.doesNotMatch(s.stem, Q, `IT statement looks like a question: ${s.stem}`);
      assert.doesNotMatch(s.stem, X, `IT statement looks like an exclamation: ${s.stem}`);
    }
  }
});

test('C-08: FR sentence uses the reflexive "Arrête-toi"', () => {
  const stems = PC.PUNTEGGIATURA.fr.map((s) => s.stem);
  assert.ok(!stems.some((s) => /^Arrête tout/.test(s)), 'ungrammatical "Arrête tout de suite au feu rouge"');
  assert.ok(stems.includes('Arrête-toi tout de suite au feu rouge'));
});

// ---------------------------------------------------------------------------
// C-10 / C-12 / C-13 / C-19 / C-21: wording slips
// ---------------------------------------------------------------------------
test('C-10/C-19: quiz tips are factually right (fenêtre circumflex on the SECOND e; dormir is 3rd group only)', () => {
  const src = fs.readFileSync(rel('quiz-data.js'), 'utf8');
  const ctx = {};
  new Function('ctx', `${src}; ctx.Q = QUIZ_DISTRACTORS;`)(ctx);
  assert.match(ctx.Q['une-fenetre'].tip, /seconda e/);
  assert.doesNotMatch(ctx.Q['une-fenetre'].tip, /prima e/);
  assert.doesNotMatch(ctx.Q.dormir.tip, /secondo/);
});

test('C-12: seby phonetics follow the file convention (j = French /ʒ/) and show the liaison', () => {
  const byId = Object.fromEntries(SEBY.salutations.map((s) => [s.id, s]));
  assert.match(byId['jai-6-ans'].phonetic, /siz/);
  assert.doesNotMatch(byId['quel-age-as-tu'].phonetic, /gi|ag-ia/);
  assert.doesNotMatch(byId.bonjour.phonetic, /gi/);
});

test('C-13: St/Sp notes use post-1996 hyphenation (Fens-ter, Mons-ter) and explain the inner s-t sound', () => {
  for (const w of P3.rechtschreiben.stSpWords) {
    assert.doesNotMatch(w.note, /Fen-ster|Mon-ster/, `${w.word}: wrong hyphenation in note`);
  }
});

test('C-21: hint/wording slips fixed', () => {
  const it = Object.fromEntries(PC.CONTRARI.it.map((p) => [p.word, p]));
  assert.doesNotMatch(it.giovane.it, /ragazzo/);
  const fr = Object.fromEntries(PC.CONTRARI.fr.map((p) => [p.word, p]));
  assert.doesNotMatch(fr.long.en, /tall/);
  const enChoc = LC.getWordsByLang('en').find((w) => w.full === 'chocolate');
  assert.notEqual(enChoc.it, 'la cioccolata', 'la cioccolata is the drink');
  assert.ok(!EN.SENTENCES.some((s) => /Zurich lake/.test(s.fullSentence)), 'use "Lake Zurich"');
  assert.ok(!P3.adjektive.opposites.some((o) => o.right === 'dreckig'), 'use schmutzig in school German');
  const hoch = P3.adjektive.words.find((w) => w.word === 'hoch');
  assert.doesNotMatch(hoch.hint, /collo/);
});

// ---------------------------------------------------------------------------
// C-16: emoji that contradict the word (data files outside german-data.js)
// ---------------------------------------------------------------------------
test('C-16: no penguin for puffins, no swan for Storch, no scissors for Spitzer, no square for rectangle', () => {
  const penguinPuffins = [
    ...EN.SENTENCES.filter((s) => /puffin/i.test(s.fullSentence) && s.emoji === '🐧').map((s) => s.id),
    ...PC.PUNTEGGIATURA.en.filter((s) => /puffin/i.test(s.stem) && s.emoji === '🐧').map((s) => s.id),
    ...MC.PACKS.flatMap((p) => p.words).filter((w) => /puffin/i.test(w.display) && w.emoji === '🐧').map((w) => w.display)
  ];
  assert.deepEqual(penguinPuffins, []);
  const st = Object.fromEntries(P3.rechtschreiben.stSpWords.map((w) => [w.word, w]));
  assert.notEqual(st.Storch.emoji, '🦢');
  assert.notEqual(st.Spitzer.emoji, '✂️');
  const rect = SEBY.formes.find((f) => f.id === 'le-rectangle');
  assert.notEqual(rect.icon, '🟩');
  const frTable = MC.PACKS.find((p) => p.id === 'fr-ecole-verbes').words.find((w) => w.display === 'table');
  assert.notEqual(frTable.emoji, '🪑');
});

// ---------------------------------------------------------------------------
// C-18: word-search grids never contain a word inside another word
// ---------------------------------------------------------------------------
test('C-18: pickWordsForGrid never picks a word that is a substring of another picked word (ROT/BROT, REIS/KREIS, MAGGIO/FORMAGGIO)', () => {
  const packIds = [...MC.PACKS.map((p) => p.id), 'fr-mix', 'de-mix', 'it-mix', 'en-mix'];
  for (const id of packIds) {
    for (let seed = 1; seed <= 150; seed++) {
      const picked = MC.pickWordsForGrid(id, { rng: seededRng(seed), count: 12 }).map((w) => w.word);
      for (const a of picked) {
        for (const b of picked) {
          if (a === b) continue;
          const rev = [...a].reverse().join('');
          assert.ok(!b.includes(a) && !b.includes(rev), `${id} seed ${seed}: ${a} hidden inside ${b}`);
        }
      }
    }
  }
});
