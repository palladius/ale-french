// Behavioural regressions for card-spelling.js (LOG-21, LOG-22) and the cards.html shuffle helper (LOG-23).
// Browser-level checks (LOG-10, LOG-11, T15, UX-03) live in tests/e2e/test_cards.py.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const cs = require(path.join(ROOT, 'card-spelling.js'));
const verbs = JSON.parse(fs.readFileSync(path.join(ROOT, 'verbs.json'), 'utf8'));
const SEBY = require(path.join(ROOT, 'seby-data.js'));

const allWords = [
  ...verbs.map((v) => v.infinitive),
  ...(SEBY.couleurs || []).map((c) => c.fr)
];

test('LOG-21: decomposed (NFD) accents are accepted in difficile/moyen/facile and in the target', () => {
  const slots = cs.extractEditableSlots('une fenêtre');
  // One "char" per slot as an IME / paste delivers it: 'e' + U+0302 instead of 'ê'
  const perSlot = ['f', 'e', 'n', 'e\u0302', 't', 'r', 'e'];
  assert.notEqual(perSlot[3], 'ê'); // sanity: input really is decomposed
  assert.equal(cs.evaluateWord(slots, perSlot, 'difficile').allCorrect, true);
  assert.equal(cs.evaluateWord(slots, perSlot, 'moyen').allCorrect, true);
  assert.equal(cs.evaluateLetterFacile(slots[3], 'e\u0302').isCorrect, true);
  // Data stored decomposed still yields NFC targets.
  const nfdSlots = cs.extractEditableSlots('une fene\u0302tre');
  assert.equal(nfdSlots.length, 7);
  assert.equal(nfdSlots[3].targetChar, 'ê');
});

test('LOG-21: card-spelling.js stays requireable in Node and uses PuffinGameUtils.normalizeAnswer', () => {
  assert.equal(typeof cs.normalizeSpellingText, 'function');
  assert.equal(cs.normalizeSpellingText('  l\u2019e\u0301cole '), "l'école");
  assert.equal(cs.normalizeSpellingChar('E\u0301'), 'é');
});

test('LOG-22: leading le/la/les and curly l’/s’ are prefixes, mid-phrase "les" is still spelled', () => {
  assert.equal(cs.extractEditableSlots('le stylo').length, 5);
  assert.equal(cs.extractEditableSlots('la gomme').map((s) => s.targetChar).join(''), 'gomme');
  assert.equal(cs.extractEditableSlots('les ciseaux').map((s) => s.targetChar).join(''), 'ciseaux');
  assert.equal(cs.extractEditableSlots('l\u2019eau').map((s) => s.targetChar).join(''), 'eau');
  assert.equal(cs.extractEditableSlots('s\u2019habiller').map((s) => s.targetChar).join(''), 'habiller');
  assert.equal(cs.extractEditableSlots('se brosser les dents').map((s) => s.targetChar).join(''), 'brosserlesdents');
  assert.deepEqual(cs.getWordPrefix('l\u2019eau', 0), { skip: false, prefix: "l'", rest: 'eau' });
  assert.equal(cs.getWordPrefix('les', 0).skip, true);
  assert.equal(cs.getWordPrefix('les', 2).skip, false);
});

test('LOG-22: œ/æ/ü/ÿ words are typeable and every data letter passes the key filter', () => {
  const oeuf = cs.extractEditableSlots('un œuf');
  assert.equal(oeuf.map((s) => s.targetChar).join(''), 'œuf');
  assert.equal(cs.evaluateWord(oeuf, ['œ', 'u', 'f'], 'difficile').allCorrect, true);
  for (const ch of ['œ', 'æ', 'ü', 'ÿ', 'Œ']) assert.ok(cs.SPELLING_KEY_RE.test(ch), ch);
  for (const w of [...allWords, 'une sœur', 'un œuf']) {
    for (const s of cs.extractEditableSlots(w)) {
      assert.ok(cs.SPELLING_KEY_RE.test(s.targetChar), `"${w}": slot "${s.targetChar}" cannot be typed`);
    }
  }
});

test('LOG-22: generateSpellingChoices never pads with digit distractors and keeps the article', () => {
  const words = [...allWords, 'le stylo', 'l\u2019eau', 'une sœur', 'un œuf', 'un if', 'une a', 'un xy'];
  for (const w of words) {
    for (let k = 0; k < 20; k++) {
      const choices = cs.generateSpellingChoices(w);
      assert.equal(choices.length, 4, w);
      assert.equal(new Set(choices).size, 4, `duplicate choices for "${w}": ${choices}`);
      assert.ok(choices.includes(cs.normalizeSpellingText(w)), `correct answer missing for "${w}"`);
      for (const c of choices) assert.doesNotMatch(c, /\d/, `digit distractor for "${w}": ${c}`);
    }
  }
});

test('LOG-23: cards.html has no biased sort(() => 0.5 - Math.random()) shuffles and loads game-utils first', () => {
  const html = fs.readFileSync(path.join(ROOT, 'cards.html'), 'utf8');
  const code = html.replace(/\/\/[^\n]*/g, '');
  assert.doesNotMatch(code, /sort\(\s*\(\)\s*=>\s*0?\.5\s*-\s*Math\.random\(\)\s*\)/);
  const gu = html.indexOf('src/game-utils.js');
  const csIdx = html.indexOf('src="card-spelling.js');
  assert.ok(gu > 0 && gu < csIdx, 'src/game-utils.js must load before card-spelling.js');
});
