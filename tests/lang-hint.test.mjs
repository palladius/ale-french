import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const H = require(path.join(ROOT_DIR, 'src', 'lang-hint.js'));

test('T6: article stripping only at the start; short real answers are kept', () => {
  assert.equal(H.hasSelfSpoiler('thé', 'le thé'), true);
  assert.equal(H.hasSelfSpoiler('tea (the)', 'le thé'), true);
  assert.equal(H.hasSelfSpoiler('egg (Ei)', 'das Ei'), true);
  assert.equal(H.hasSelfSpoiler('Ei', 'Ei'), true);
  assert.equal(H.hasSelfSpoiler('egg', 'das Ei'), false);
  // Function words inside phrases must not trigger (would force a needless language fallback)
  assert.equal(H.hasSelfSpoiler('ho un cane', "j'ai un chien"), false);
  assert.equal(H.hasSelfSpoiler('a casa', 'à la maison'), false);
});

test('T7 / C-15: near-cognates are spoilers', () => {
  const pairs = [
    ['April', 'aprile'], ['November', 'novembre'], ['triangle', 'triangolo'], ['novembre', 'november'],
    ['drago', 'dragon'], ['umbrella', 'ombrello'], ['dinosaur', 'dinosauro'], ['banana', 'banane'],
    ['la gomma da cancellare', 'la gomme'], ['October', 'Oktober'], ['December', 'Dezember']
  ];
  for (const [hint, answer] of pairs) {
    assert.equal(H.hasSelfSpoiler(hint, answer), true, `"${hint}" should spoil "${answer}"`);
  }
  // genuine translations stay allowed
  for (const [hint, answer] of [['Monday', 'lunedì'], ['dog', 'le chien'], ['red', 'rouge'], ['sea', 'la mer'], ['hot', 'froid']]) {
    assert.equal(H.hasSelfSpoiler(hint, answer), false, `"${hint}" must NOT spoil "${answer}"`);
  }
});

test('T19: no substring false positives (word-boundary / prefix only)', () => {
  assert.equal(H.hasSelfSpoiler('prosecco', 'rose'), false);
  assert.equal(H.hasSelfSpoiler('pianoforte', 'forte'), false);
  assert.equal(H.hasSelfSpoiler('the bedroom', 'room'), false);
  assert.equal(H.hasSelfSpoiler('bananas', 'banana'), true, 'inflection prefix still counts');
  // Note: 'scarpa' vs 'carpa' IS flagged on purpose: edit distance 1 = visually near-identical (T7 rule).
});

test('T10: getPromptHint checks the real answer when opts.answer is given (Contrari)', () => {
  const pair = { word: 'caldo', opposite: 'freddo', en: 'hot', it: 'caldo' };
  // Target IT -> prompt EN. Without opts it compares against `word` (fine here); with opts.answer it must compare against the opposite.
  assert.deepEqual(H.getPromptHint(pair, 'it', 'it', { answer: pair.opposite }), { lang: 'en', text: 'hot' });
  // EN prompt "cold" would spoil the opposite "froid"? no: but "freddo"-like hint must fall back
  const leak = { word: 'caldo', opposite: 'freddo', en: 'fredd-o (cold)', it: 'bollente' };
  const h = H.getPromptHint(leak, 'it', 'it', { answer: leak.opposite });
  assert.equal(h.lang, 'it');
  assert.equal(h.text, 'bollente');
  // FR contraires (ui=it): the IT hint describing the base word must not be rejected just because it resembles `word`
  const fr = { word: 'rapide', opposite: 'lent', it: 'rapido', en: 'fast' };
  assert.deepEqual(H.getPromptHint(fr, 'fr', 'it', { answer: fr.opposite }), { lang: 'it', text: 'rapido' });
  // array answers are supported
  assert.equal(H.hasSelfSpoiler('slow', ['lent', 'slow']), true);
});

test('T14: getPromptHint fallback branch and both-spoil branch are exercised', () => {
  // primary (it) spoils -> fallback (en)
  const item = { word: 'le chocolat', it: 'cioccolato', en: 'sweet brown treat' };
  assert.deepEqual(H.getPromptHint(item, 'fr', 'it'), { lang: 'en', text: 'sweet brown treat' });
  // primary ok -> primary
  assert.deepEqual(H.getPromptHint({ word: 'le chien', it: 'il cane', en: 'the dog' }, 'fr', 'it'), { lang: 'it', text: 'il cane' });
  // both spoil -> primary returned, flagged
  const both = H.getPromptHint({ word: 'le chocolat', it: 'cioccolato', en: 'chocolate' }, 'fr', 'it');
  assert.equal(both.lang, 'it');
  assert.equal(both.text, 'cioccolato');
  assert.equal(both.spoiler, true);
  // missing hints
  assert.deepEqual(H.getPromptHint({ word: 'x' }, 'fr', 'it'), { lang: 'it', text: '' , spoiler: false });
});
