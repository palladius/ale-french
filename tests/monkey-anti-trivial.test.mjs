import test from 'node:test';
import assert from 'node:assert/strict';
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
