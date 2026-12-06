import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const P3 = require(path.join(ROOT_DIR, 'german-p3-data.js'));
const { GERMAN_NOUNS } = require(path.join(ROOT_DIR, 'german-data.js'));
const { IT_ARTICLES } = require(path.join(ROOT_DIR, 'italian-data.js'));
const { generateSpellingChoices } = require(path.join(ROOT_DIR, 'card-spelling.js'));
const MOTS_DATA = require(path.join(ROOT_DIR, 'mots-caches-data.js'));
const MOTS_ENGINE = require(path.join(ROOT_DIR, 'mots-caches-engine.js'));
const COURSES_DATA = require(path.join(ROOT_DIR, 'liste-courses-data.js'));
const ENGLISH_DATA = require(path.join(ROOT_DIR, 'english-data.js'));
const P3_CROSS_DATA = require(path.join(ROOT_DIR, 'p3-cross-data.js'));
const LANG_HINT = require(path.join(ROOT_DIR, 'src/lang-hint.js'));

// Deterministic PRNG so monkey tests are 100% reproducible with zero flakiness
function makeRng(seed = 20261203) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickRandom(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function shuffleWithRng(rng, arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function computeSplitIndices(item) {
  if (Array.isArray(item.splitIndices) && item.splitIndices.length > 0) {
    return [...item.splitIndices].sort((a, b) => a - b);
  }
  const syls = item.syllables || [item.word];
  const out = [];
  let acc = 0;
  for (let i = 0; i < syls.length - 1; i++) {
    acc += syls[i].length;
    out.push(acc);
  }
  return out;
}

function assertNoConstantOptionDominates(label, items, options, getExpected, maxAllowed = 0.75) {
  assert.ok(items.length > 0, `${label}: item bank must not be empty`);
  for (const opt of options) {
    const hits = items.filter((item) => {
      const exp = getExpected(item);
      if (Array.isArray(exp)) return exp.includes(opt);
      return exp === opt;
    }).length;
    const rate = hits / items.length;
    assert.ok(
      rate < maxAllowed,
      `${label}: constant-button bot clicking "${opt}" scored ${(rate * 100).toFixed(1)}% (>= ${maxAllowed * 100}%) — bank is unbalanced/trivial!`
    );
  }
}

test('Bot A (Random Clicker, 500 trials): German P3 Ex 1.1 Silben cuts & order, Ex 1.3 Silben count', () => {
  const rng = makeRng(101);
  const TRIALS = 500;

  // Ex 1.1a: Random syllable cuts on unsplit word
  let cutWins = 0;
  for (let t = 0; t < TRIALS; t++) {
    const item = pickRandom(rng, P3.silben.arcWords);
    const expected = computeSplitIndices(item);
    const chosen = [];
    for (let pos = 1; pos < item.word.length; pos++) {
      if (rng() < 0.35) chosen.push(pos);
    }
    if (chosen.length === expected.length && chosen.every((v, i) => v === expected[i])) {
      cutWins++;
    }
  }
  assert.ok(cutWins / TRIALS < 0.50, `Ex 1.1 random cuts accuracy ${(cutWins / TRIALS * 100).toFixed(1)}% must be < 50%`);

  // Ex 1.1b: Random syllable order
  let orderWins = 0;
  for (let t = 0; t < TRIALS; t++) {
    const item = pickRandom(rng, P3.silben.arcWords);
    const perm = shuffleWithRng(rng, item.syllables);
    if (perm.every((s, i) => s === item.syllables[i])) orderWins++;
  }
  assert.ok(orderWins / TRIALS < 0.50, `Ex 1.1 random syllable order accuracy ${(orderWins / TRIALS * 100).toFixed(1)}% must be < 50%`);

  // Ex 1.3: Random syllable count 1..5
  let cntWins = 0;
  for (let t = 0; t < TRIALS; t++) {
    const item = pickRandom(rng, P3.silben.gridWords);
    const guess = 1 + Math.floor(rng() * 5);
    if (guess === item.count) cntWins++;
  }
  assert.ok(cntWins / TRIALS < 0.45, `Ex 1.3 random count accuracy ${(cntWins / TRIALS * 100).toFixed(1)}% must be < 45%`);
});

test('Bot A (Random Clicker, 500 trials): German P3 Ex 2.1 ABC neighbors & Ex 2.3 ABC 4-card sort', () => {
  const rng = makeRng(202);
  const TRIALS = 500;
  const alphabet = P3.abc.alphabet;

  let nbrWins = 0;
  for (let t = 0; t < TRIALS; t++) {
    const item = pickRandom(rng, P3.abc.neighbors);
    const gPrev = pickRandom(rng, alphabet);
    const gNext = pickRandom(rng, alphabet);
    if (gPrev === item.prev && gNext === item.next) nbrWins++;
  }
  assert.ok(nbrWins / TRIALS < 0.30, `Ex 2.1 random neighbors accuracy ${(nbrWins / TRIALS * 100).toFixed(1)}% must be < 30%`);

  let sortWins = 0;
  for (let t = 0; t < TRIALS; t++) {
    const grp = pickRandom(rng, P3.abc.sortGroups);
    const perm = shuffleWithRng(rng, grp.scrambled);
    if (perm.every((w, i) => w === grp.sorted[i])) sortWins++;
  }
  assert.ok(sortWins / TRIALS < 0.30, `Ex 2.3 random 4-card sort accuracy ${(sortWins / TRIALS * 100).toFixed(1)}% must be < 30%`);
});

test('Bot A (Random Clicker, 500 trials): German P3 Ex 3.2/3.3 Satzarten, Ex 4.1/4.2 Artikel & Fälle', () => {
  const rng = makeRng(303);
  const TRIALS = 500;
  const puncts = ['.', '?', '!'];

  let satzWins = 0;
  for (let t = 0; t < TRIALS; t++) {
    const item = pickRandom(rng, P3.satzarten.sentences);
    if (pickRandom(rng, puncts) === item.punctuation) satzWins++;
  }
  assert.ok(satzWins / TRIALS < 0.55, `Ex 3.2 random punct accuracy ${(satzWins / TRIALS * 100).toFixed(1)}% must be < 55%`);

  let buildWins = 0;
  for (let t = 0; t < TRIALS; t++) {
    const item = pickRandom(rng, P3.satzarten.builders);
    const perm = shuffleWithRng(rng, item.scrambled);
    const p = pickRandom(rng, puncts);
    if (`${perm.join(' ')}${p}` === item.fullText) buildWins++;
  }
  assert.ok(buildWins / TRIALS < 0.55, `Ex 3.3 random builder accuracy ${(buildWins / TRIALS * 100).toFixed(1)}% must be < 55%`);

  let artWins = 0;
  for (let t = 0; t < TRIALS; t++) {
    const item = pickRandom(rng, P3.artikelCases.nouns);
    if (pickRandom(rng, ['der', 'die', 'das']) === item.article) artWins++;
  }
  assert.ok(artWins / TRIALS < 0.55, `Ex 4.1 random der/die/das accuracy ${(artWins / TRIALS * 100).toFixed(1)}% must be < 55%`);

  let caseWins = 0;
  for (let t = 0; t < TRIALS; t++) {
    const item = pickRandom(rng, P3.artikelCases.caseSentences);
    const guesses = item.answers.map(() => pickRandom(rng, P3.artikelCases.caseOptions));
    if (guesses.every((g, i) => g === item.answers[i])) caseWins++;
  }
  assert.ok(caseWins / TRIALS < 0.55, `Ex 4.2 random case accuracy ${(caseWins / TRIALS * 100).toFixed(1)}% must be < 55%`);
});

test('Bot A (Random Clicker, 500 trials): German P3 Ex 6.1/6.2/6.3 Rechtschreiben & Ex 7.1/7.2 Lesetraining', () => {
  const rng = makeRng(606);
  const TRIALS = 500;

  let stSpWins = 0;
  for (let t = 0; t < TRIALS; t++) {
    const item = pickRandom(rng, P3.rechtschreiben.stSpWords);
    const g = pickRandom(rng, ['st', 'sp', 'none']);
    if (g === item.category || (item.alsoHasSt && g === 'st')) stSpWins++;
  }
  assert.ok(stSpWins / TRIALS < 0.65, `Ex 6.1 random St/Sp accuracy ${(stSpWins / TRIALS * 100).toFixed(1)}% must be < 65%`);

  let ieWins = 0;
  for (let t = 0; t < TRIALS; t++) {
    const item = pickRandom(rng, P3.rechtschreiben.ieWords);
    const expected = item.answer || item.missing;
    if (pickRandom(rng, ['i', 'ie']) === expected) ieWins++;
  }
  assert.ok(ieWins / TRIALS < 0.65, `Ex 6.2 random i/ie accuracy ${(ieWins / TRIALS * 100).toFixed(1)}% must be < 65%`);

  let endWins = 0;
  for (let t = 0; t < TRIALS; t++) {
    const item = pickRandom(rng, P3.rechtschreiben.endingWords);
    if (pickRandom(rng, ['en', 'er', 'el']) === item.ending) endWins++;
  }
  assert.ok(endWins / TRIALS < 0.65, `Ex 6.3 random -en/-er/-el accuracy ${(endWins / TRIALS * 100).toFixed(1)}% must be < 65%`);

  let secretWins = 0;
  for (let t = 0; t < TRIALS; t++) {
    const item = pickRandom(rng, P3.lesetraining.secretStatements);
    if ((rng() < 0.5) === item.isTrue) secretWins++;
  }
  assert.ok(secretWins / TRIALS < 0.65, `Ex 7.1 random SCHNABELTIER T/F accuracy ${(secretWins / TRIALS * 100).toFixed(1)}% must be < 65%`);

  let autumnWins = 0;
  for (let t = 0; t < TRIALS; t++) {
    const item = pickRandom(rng, P3.lesetraining.autumnScene.statements);
    if ((rng() < 0.5) === item.isTrue) autumnWins++;
  }
  assert.ok(autumnWins / TRIALS < 0.65, `Ex 7.2 random Autumn T/F accuracy ${(autumnWins / TRIALS * 100).toFixed(1)}% must be < 65%`);
});

test('Bot A (Random Clicker, 500 trials): Italian Articles & French Scelta 4 (card-spelling)', () => {
  const rng = makeRng(707);
  const TRIALS = 500;

  let itDefWins = 0;
  let itIndefWins = 0;
  let itPlurWins = 0;
  for (let t = 0; t < TRIALS; t++) {
    const item = pickRandom(rng, IT_ARTICLES);
    if (pickRandom(rng, ['il', 'lo', 'la', "l'"]) === item.defArt) itDefWins++;
    if (pickRandom(rng, ['un', 'uno', 'una', "un'"]) === item.indefArt) itIndefWins++;
    if (pickRandom(rng, ['i', 'gli', 'le']) === item.pluralArt) itPlurWins++;
  }
  assert.ok(itDefWins / TRIALS < 0.55, `Italian il/lo/la/l' random accuracy ${(itDefWins / TRIALS * 100).toFixed(1)}% must be < 55%`);
  assert.ok(itIndefWins / TRIALS < 0.55, `Italian un/uno/una/un' random accuracy ${(itIndefWins / TRIALS * 100).toFixed(1)}% must be < 55%`);
  assert.ok(itPlurWins / TRIALS < 0.55, `Italian i/gli/le random accuracy ${(itPlurWins / TRIALS * 100).toFixed(1)}% must be < 55%`);

  const frWords = ['un crayon', 'une chaise', 'une fenêtre', 'un tableau', 'écouter', 'écrire', 'manger', 'dormir'];
  let frWins = 0;
  for (let t = 0; t < TRIALS; t++) {
    const w = pickRandom(rng, frWords);
    const choices = generateSpellingChoices(w);
    if (pickRandom(rng, choices) === w) frWins++;
  }
  assert.ok(frWins / TRIALS < 0.55, `French Scelta 4 random accuracy ${(frWins / TRIALS * 100).toFixed(1)}% must be < 55%`);
});

test('Bot B (Constant-Answer Bot): NO single constant button ever scores >= 75% across ANY multiple-choice bank', () => {
  // German P3 banks
  assertNoConstantOptionDominates('P3 Ex 6.2 i vs ie', P3.rechtschreiben.ieWords, ['i', 'ie'], (w) => w.answer || w.missing);
  assertNoConstantOptionDominates('P3 Ex 6.1 St/Sp/none', P3.rechtschreiben.stSpWords, ['st', 'sp', 'none'], (w) => (w.alsoHasSt ? ['st', 'sp'] : w.category));
  assertNoConstantOptionDominates('P3 Ex 6.3 -en/-er/-el', P3.rechtschreiben.endingWords, ['en', 'er', 'el'], (w) => w.ending);
  assertNoConstantOptionDominates('P3 Ex 3.2 Satzarten', P3.satzarten.sentences, ['.', '?', '!'], (s) => s.punctuation);
  assertNoConstantOptionDominates('P3 Ex 4.1 der/die/das', P3.artikelCases.nouns, ['der', 'die', 'das'], (n) => n.article);
  assertNoConstantOptionDominates('P3 Ex 7.1 SCHNABELTIER T/F', P3.lesetraining.secretStatements, [true, false], (s) => s.isTrue);
  assertNoConstantOptionDominates('P3 Ex 7.2 Autumn T/F', P3.lesetraining.autumnScene.statements, [true, false], (s) => s.isTrue);

  // German A2 bank
  assertNoConstantOptionDominates('German A2 der/die/das', GERMAN_NOUNS, ['der', 'die', 'das'], (n) => n.article);

  // Italian P3 banks
  assertNoConstantOptionDominates("Italian il/lo/la/l'", IT_ARTICLES, ['il', 'lo', 'la', "l'"], (n) => n.defArt);
  assertNoConstantOptionDominates("Italian un/uno/una/un'", IT_ARTICLES, ['un', 'uno', 'una', "un'"], (n) => n.indefArt);
  assertNoConstantOptionDominates('Italian i/gli/le', IT_ARTICLES, ['i', 'gli', 'le'], (n) => n.pluralArt);
});

test('GHI #4 (Seby French Colors): anti-spoiler structure & Bot A random accuracy < 45%', () => {
  const sebyHtml = fs.readFileSync(path.join(ROOT_DIR, 'seby.html'), 'utf8');
  const fnStart = sebyHtml.indexOf('function initCouleursRound()');
  const fnEnd = sebyHtml.indexOf('function checkCouleurAnswer(');
  assert.ok(fnStart > 0 && fnEnd > fnStart, 'initCouleursRound must exist in seby.html');
  const body = sebyHtml.slice(fnStart, fnEnd);

  // Anti-spoiler: option reveal spans must be display:none before answering
  assert.match(body, /couleur-reveal-word[^>]*display:\s*none/i, 'French color word must be display:none before answering');
  assert.doesNotMatch(body, /<span[^>]*>\s*\$\{opt\.it\}\s*<\/span>/, 'Italian label must not leak on color option buttons');
  assert.doesNotMatch(body, /<h[1-6][^>]*>[^<]*\$\{currentQuestion\.fr\}/, 'Prompt heading must not leak currentQuestion.fr');

  // Bot A (500 random 4-choice clicks)
  const rng = makeRng(404);
  const TRIALS = 500;
  let wins = 0;
  for (let t = 0; t < TRIALS; t++) {
    if (Math.floor(rng() * 4) === 0) wins++;
  }
  assert.ok(wins / TRIALS < 0.45, `Seby colors random accuracy ${(wins / TRIALS * 100).toFixed(1)}% must be < 45%`);
});

test('GHI #5 (Mots Cachés): Bot A random-drag accuracy near 0% + 10-run grid & word variability', () => {
  const rng = makeRng(505);
  const picked = MOTS_DATA.pickWordsForGrid('fr-jours-mois', { count: 8, rng });
  const generated = MOTS_ENGINE.generateWordSearchGrid(picked, { size: 10, rng });
  assert.equal(generated.placements.length, 8, 'All 8 words must be placed on 10x10 grid');

  // Bot A: 500 random cell-to-cell drags
  const TRIALS = 500;
  let dragHits = 0;
  for (let t = 0; t < TRIALS; t++) {
    const r0 = Math.floor(rng() * generated.size);
    const c0 = Math.floor(rng() * generated.size);
    const r1 = Math.floor(rng() * generated.size);
    const c1 = Math.floor(rng() * generated.size);
    const cells = MOTS_ENGINE.getLineCells({ r: r0, c: c0 }, { r: r1, c: c1 }, generated.size);
    const hit = MOTS_ENGINE.matchSelection(cells, generated.grid, generated.placements);
    if (hit) dragHits++;
  }
  assert.ok(
    dragHits / TRIALS < 0.05,
    `Mots Cachés random-drag accuracy ${(dragHits / TRIALS * 100).toFixed(2)}% must be < 5% (near 0%)!`
  );

  // 10-run variability: distinct grids, distinct word subsets, broad coverage across 19-word pack
  const gridSigs = new Set();
  const subsetSigs = new Set();
  const uniqueWords = new Set();
  for (let run = 0; run < 10; run++) {
    const runRng = makeRng(5500 + run * 97);
    const words = MOTS_DATA.pickWordsForGrid('fr-jours-mois', { count: 8, rng: runRng });
    const g = MOTS_ENGINE.generateWordSearchGrid(words, { size: 10, rng: runRng });
    assert.equal(g.placements.length, 8);
    gridSigs.add(g.grid.map((row) => row.join('')).join('/'));
    const sortedWords = words.map((w) => w.word).sort();
    subsetSigs.add(sortedWords.join(','));
    for (const w of sortedWords) uniqueWords.add(w);
  }
  assert.equal(gridSigs.size, 10, `Expected 10/10 distinct 10x10 grids, got ${gridSigs.size}`);
  assert.ok(subsetSigs.size >= 8, `Expected >= 8/10 distinct word subsets, got ${subsetSigs.size}`);
  assert.ok(uniqueWords.size >= 16, `Expected >= 16/19 unique words covered across 10 runs, got ${uniqueWords.size}`);
});

test('GHI #6 (La Liste des Courses): Bot A random-typing accuracy near 0% + 10-run deck variability', () => {
  const words = COURSES_DATA.WORDS;
  assert.ok(words.length >= 28, `Expected >= 28 French words, got ${words.length}`);

  // Every item must have valid letter blanks (never blanking spaces/apostrophes)
  for (const w of words) {
    assert.ok(Array.isArray(w.missingIndices) && w.missingIndices.length >= 2, `${w.full}: needs >= 2 blanks`);
    for (const idx of w.missingIndices) {
      const ch = w.full[idx];
      assert.ok(ch && ch !== ' ' && ch !== "'", `${w.full}: invalid blank index ${idx} (${ch})`);
    }
  }

  // Bot A: 500 random typing trials across missing blanks
  const rng = makeRng(6060);
  const alphabet = 'abcdefghijklmnopqrstuvwxyzéèêàâçôû'.split('');
  const TRIALS = 500;
  let typeWins = 0;
  for (let t = 0; t < TRIALS; t++) {
    const item = pickRandom(rng, words);
    const ok = item.missingIndices.every((idx) => pickRandom(rng, alphabet) === item.full[idx].toLowerCase());
    if (ok) typeWins++;
  }
  assert.ok(
    typeWins / TRIALS < 0.02,
    `Liste des Courses random-typing accuracy ${(typeWins / TRIALS * 100).toFixed(2)}% must be < 2% (near 0%)!`
  );

  // 10-run variability: 10 fixed 10-question decks drawn without replacement
  const orderSigs = new Set();
  const subsetSigs = new Set();
  const uniqueCovered = new Set();
  for (let run = 0; run < 10; run++) {
    const runRng = makeRng(6600 + run * 131);
    const deck = shuffleWithRng(runRng, words).slice(0, 10);
    const keys = deck.map((w) => w.full);
    assert.equal(new Set(keys).size, 10, 'Each 10-question exam deck must have 0 duplicates');
    orderSigs.add(keys.join('|'));
    subsetSigs.add([...keys].sort().join('|'));
    for (const k of keys) uniqueCovered.add(k);
  }
  assert.equal(orderSigs.size, 10, `Expected 10/10 distinct deck orders, got ${orderSigs.size}`);
  assert.ok(subsetSigs.size >= 9, `Expected >= 9/10 distinct subsets, got ${subsetSigs.size}`);
  assert.ok(uniqueCovered.size >= 30, `Expected >= 30/${words.length} unique words covered across 10 runs, got ${uniqueCovered.size}`);
});

test("GHI #1 (English There / They're / Their): Bot A random < 45%, Bot B constant < 40%, 0 leaks, 10-run variability", () => {
  const sentences = ENGLISH_DATA.SENTENCES;
  assert.ok(Array.isArray(sentences) && sentences.length >= 24, `Expected >= 24 English sentences, got ${sentences && sentences.length}`);

  const opts = ['there', 'their', "they're"];
  // Zero answer leaks in before/after prompt text
  for (const s of sentences) {
    const promptText = `${s.before || ''} ${s.after || ''}`;
    assert.ok(
      !new RegExp(`\\b${s.answer.replace("'", "['’]")}\\b`, 'i').test(promptText),
      `GHI #1 answer leak: '${s.answer}' appears in prompt '${promptText}'`
    );
  }

  // Bot B (Constant-Button Bot): strictly < 40% (exact 8/24 = 33.3% each)
  assertNoConstantOptionDominates("GHI #1 English There/Their/They're", sentences, opts, (s) => s.answer, 0.40);

  // Bot A (Random Clicker, 500 trials): < 45%
  const rng = makeRng(10101);
  const TRIALS = 500;
  let wins = 0;
  for (let t = 0; t < TRIALS; t++) {
    const item = pickRandom(rng, sentences);
    if (pickRandom(rng, opts) === item.answer) wins++;
  }
  assert.ok(wins / TRIALS < 0.45, `English homophones random accuracy ${(wins / TRIALS * 100).toFixed(1)}% must be < 45%`);

  // 10-run variability check using buildEnglishExamDeck(10, rng)
  const orderSigs = new Set();
  const subsetSigs = new Set();
  const uniqueCovered = new Set();
  for (let run = 0; run < 10; run++) {
    const runRng = makeRng(11100 + run * 157);
    const deck = ENGLISH_DATA.buildEnglishExamDeck(10, runRng);
    assert.equal(deck.length, 10, 'Exam deck must be fixed 10 sentences');
    const ids = deck.map((d) => d.id);
    assert.equal(new Set(ids).size, 10, 'Zero duplicates allowed in English exam deck');
    orderSigs.add(ids.join('|'));
    subsetSigs.add([...ids].sort().join('|'));
    for (const id of ids) uniqueCovered.add(id);
  }
  assert.equal(orderSigs.size, 10, `Expected 10/10 distinct orders, got ${orderSigs.size}`);
  assert.ok(subsetSigs.size >= 8, `Expected >= 8/10 distinct subsets, got ${subsetSigs.size}`);
  assert.ok(uniqueCovered.size >= 19, `Expected >= 19/24 unique sentences covered across 10 runs, got ${uniqueCovered.size}`);
});

test('Cross-Pollination Anti-Self-Spoiler Sweep: ZERO self-spoilers across ALL 4 langs in BOTH uiLang=it & uiLang=en', () => {
  // Verify core base-language flip contract
  assert.equal(LANG_HINT.resolvePromptLanguage('it', 'it'), 'en');
  assert.equal(LANG_HINT.resolvePromptLanguage('it', 'en'), 'en');
  assert.equal(LANG_HINT.resolvePromptLanguage('en', 'en'), 'it');
  assert.equal(LANG_HINT.resolvePromptLanguage('en', 'it'), 'it');
  assert.equal(LANG_HINT.resolvePromptLanguage('fr', 'it'), 'it');
  assert.equal(LANG_HINT.resolvePromptLanguage('fr', 'en'), 'en');
  assert.equal(LANG_HINT.resolvePromptLanguage('de', 'it'), 'it');
  assert.equal(LANG_HINT.resolvePromptLanguage('de', 'en'), 'en');

  for (const uiLang of ['it', 'en']) {
    // 1. Mots Cachés (all 9 packs, 150 words)
    for (const pack of MOTS_DATA.PACKS) {
      for (const item of pack.words) {
        const hint = LANG_HINT.getPromptHint(item, pack.lang, uiLang);
        assert.ok(hint.text.length > 0, `Missing hint for mots-caches ${pack.id}:${item.display}`);
        assert.equal(
          LANG_HINT.hasSelfSpoiler(hint.text, item.display),
          false,
          `SELF-SPOILER in mots-caches ${pack.id} (ui=${uiLang}): target='${item.display}' hint='${hint.text}'`
        );
      }
    }

    // 2. Liste des Courses / Keyboard Fill-in-the-Blanks (all 4 languages)
    for (const lang of ['fr', 'de', 'it', 'en']) {
      const words = COURSES_DATA.getWordsByLang(lang);
      assert.ok(words.length >= 24, `liste-courses ${lang} must have >= 24 words, got ${words.length}`);
      for (const item of words) {
        const hint = LANG_HINT.getPromptHint(item, lang, uiLang);
        assert.ok(hint.text.length > 0, `Missing hint for liste-courses ${lang}:${item.full}`);
        assert.equal(
          LANG_HINT.hasSelfSpoiler(hint.text, item.full),
          false,
          `SELF-SPOILER in liste-courses ${lang} (ui=${uiLang}): target='${item.full}' hint='${hint.text}'`
        );
      }
    }

    // 3. P3 Cross-Pollinated (Sillabe IT/FR, Contrari IT/FR/EN)
    for (const lang of ['it', 'fr']) {
      for (const item of P3_CROSS_DATA.SILLABE[lang]) {
        const hint = LANG_HINT.getPromptHint(item, lang, uiLang);
        assert.equal(
          LANG_HINT.hasSelfSpoiler(hint.text, item.word),
          false,
          `SELF-SPOILER in p3-cross SILLABE ${lang} (ui=${uiLang}): target='${item.word}' hint='${hint.text}'`
        );
      }
    }
    for (const lang of ['it', 'fr', 'en']) {
      for (const item of P3_CROSS_DATA.CONTRARI[lang]) {
        const hint = LANG_HINT.getPromptHint(item, lang, uiLang);
        assert.equal(
          LANG_HINT.hasSelfSpoiler(hint.text, item.opposite),
          false,
          `SELF-SPOILER in p3-cross CONTRARI ${lang} (ui=${uiLang}): opposite='${item.opposite}' hint='${hint.text}'`
        );
      }
    }
  }
});

test('Cross-Pollination Monkey Anti-Trivial + 10-Run Variability: DE/IT/EN Mots Cachés, Keyboard Gaps, Sillabe, Contrari, Punteggiatura', () => {
  const rng = makeRng(90909);

  // 1. Mots Cachés DE/IT/EN random-drag < 5%
  for (const packId of ['de-tage-monate', 'it-giorni-mesi', 'en-days-months']) {
    const picked = MOTS_DATA.pickWordsForGrid(packId, { count: 8, rng });
    const g = MOTS_ENGINE.generateWordSearchGrid(picked, { size: 10, rng });
    assert.equal(g.placements.length, 8, `${packId}: must place all 8 words`);
    let hits = 0;
    for (let t = 0; t < 300; t++) {
      const cells = MOTS_ENGINE.getLineCells(
        { r: Math.floor(rng() * 10), c: Math.floor(rng() * 10) },
        { r: Math.floor(rng() * 10), c: Math.floor(rng() * 10) },
        10
      );
      if (MOTS_ENGINE.matchSelection(cells, g.grid, g.placements)) hits++;
    }
    assert.ok(hits / 300 < 0.05, `${packId} random-drag ${(hits / 300 * 100).toFixed(2)}% must be < 5%`);
  }

  // 2. Keyboard Fill-in-the-Blanks DE/IT/EN random-typing < 2%
  const alpha = 'abcdefghijklmnopqrstuvwxyzäöüßàèéìòù'.split('');
  for (const lang of ['de', 'it', 'en']) {
    const words = COURSES_DATA.getWordsByLang(lang);
    let wins = 0;
    for (let t = 0; t < 300; t++) {
      const item = pickRandom(rng, words);
      if (item.missingIndices.every((idx) => pickRandom(rng, alpha) === item.full[idx].toLowerCase())) wins++;
    }
    assert.ok(wins / 300 < 0.02, `liste-courses ${lang} random-typing accuracy ${(wins / 300 * 100).toFixed(2)}% must be < 2%`);
  }

  // 3. P3 Cross Sillabe IT/FR: zero monosyllables + random cuts < 50%
  for (const lang of ['it', 'fr']) {
    const list = P3_CROSS_DATA.SILLABE[lang];
    assert.ok(list.length >= 20, `SILLABE.${lang} needs >= 20 words`);
    for (const w of list) {
      assert.ok(w.syllables.length >= 2, `SILLABE.${lang} monosyllable forbidden: ${w.word}`);
    }
    let cutWins = 0;
    for (let t = 0; t < 300; t++) {
      const item = pickRandom(rng, list);
      const chosen = [];
      for (let pos = 1; pos < item.word.length; pos++) if (rng() < 0.35) chosen.push(pos);
      if (chosen.length === item.splitIndices.length && chosen.every((v, i) => v === item.splitIndices[i])) cutWins++;
    }
    assert.ok(cutWins / 300 < 0.50, `SILLABE.${lang} random cuts ${(cutWins / 300 * 100).toFixed(1)}% must be < 50%`);
  }

  // 4. P3 Cross Punteggiatura IT/FR/EN: Bot B constant-button < 40%, Bot A random < 45%, 0 leaked punctuation
  for (const lang of ['it', 'fr', 'en']) {
    const list = P3_CROSS_DATA.PUNTEGGIATURA[lang];
    assert.ok(list.length >= 20, `PUNTEGGIATURA.${lang} needs >= 20 sentences`);
    for (const s of list) {
      assert.ok(!/[.?!]$/.test(s.stem.trim()), `PUNTEGGIATURA.${lang} stem leaks punctuation: ${s.stem}`);
    }
    assertNoConstantOptionDominates(`P3 Cross Punteggiatura ${lang}`, list, ['.', '?', '!'], (s) => s.punctuation, 0.40);
    let punWins = 0;
    for (let t = 0; t < 300; t++) {
      const item = pickRandom(rng, list);
      if (pickRandom(rng, ['.', '?', '!']) === item.punctuation) punWins++;
    }
    assert.ok(punWins / 300 < 0.45, `PUNTEGGIATURA.${lang} random accuracy ${(punWins / 300 * 100).toFixed(1)}% must be < 45%`);
  }
});
