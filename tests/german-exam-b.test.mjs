// EXAM-B regressions for german-data.js (LOG-21, C-09, C-16). Behavioural: requires the real module.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { GERMAN_NOUNS, evaluateGermanTyping } = require(path.join(ROOT, 'german-data.js'));

const byId = (id) => GERMAN_NOUNS.find((n) => n.id === id);

test('LOG-21: decomposed (NFD) umlauts are accepted for every umlaut noun', () => {
  const umlautNouns = GERMAN_NOUNS.filter((n) => /[äöüÄÖÜ]/.test(n.singular + n.plural));
  assert.ok(umlautNouns.length >= 10);
  for (const n of umlautNouns) {
    for (const mode of ['singular', 'plural']) {
      const word = mode === 'plural' ? n.plural : n.singular;
      const nfd = word.normalize('NFD');
      assert.equal(evaluateGermanTyping(nfd, n, mode).ok, true, `${n.id}/${mode}: NFD "${word}" must be accepted`);
      const withArt = (mode === 'plural' ? `die ${n.plural}` : `${n.article} ${n.singular}`).normalize('NFD');
      assert.equal(evaluateGermanTyping(withArt, n, mode).ok, true, `${n.id}/${mode}: NFD with article`);
    }
  }
});

test('LOG-21: NFD input with wrong capitalisation still gets the capitalisation hint, not "mismatch"', () => {
  const n = byId('das-maedchen') || GERMAN_NOUNS.find((x) => x.singular === 'Mädchen');
  assert.ok(n, 'Mädchen noun must exist');
  const res = evaluateGermanTyping('ma\u0308dchen', n, 'singular');
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'capitalization');
});

test('C-09: puffin is "la pulcinella di mare", never "puffino" (= shearwater)', () => {
  const p = byId('der-papageientaucher');
  assert.ok(p);
  assert.equal(p.it, 'la pulcinella di mare');
  assert.equal(p.itPlural, 'le pulcinelle di mare');
  for (const n of GERMAN_NOUNS) {
    assert.doesNotMatch(`${n.it} ${n.itPlural || ''}`, /puffin[oi]/i, `${n.id} uses puffino`);
  }
});

test('C-16: emojis do not contradict the word', () => {
  const deny = {
    'der-papageientaucher': ['🐧'], // penguin ≠ puffin
    'der-schrank': ['🚪'],          // door ≠ wardrobe (and collides with Tür)
    'die-laus': ['🪳'],             // cockroach ≠ louse
    'der-tisch': ['🪵'],            // log ≠ table
  };
  for (const [id, bad] of Object.entries(deny)) {
    const n = byId(id);
    assert.ok(n, `${id} must exist`);
    assert.ok(!bad.includes(n.emoji), `${id} must not use ${n.emoji}`);
  }
  // Distinct nouns in the same category should not share one emoji when that emoji names one of them.
  const tuer = byId('die-tuer');
  assert.notEqual(byId('der-schrank').emoji, tuer.emoji, 'Schrank and Tür must not share an emoji');
});
