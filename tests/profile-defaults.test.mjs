import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

test('1. profile-switcher.js getFrenchProfileDefaults(user) returns per-child defaults (behavioural, T13)', () => {
  const require = createRequire(import.meta.url);
  const mod = require(path.join(ROOT_DIR, 'profile-switcher.js'));
  assert.equal(typeof mod.getFrenchProfileDefaults, 'function', 'profile-switcher.js must export getFrenchProfileDefaults for Node tests');

  const seby = mod.getFrenchProfileDefaults('seby');
  assert.equal(seby.user, 'seby');
  assert.equal(seby.difficulty, 'facile', 'Seby must default to facile');
  assert.equal(seby.accentsStrict, false, 'Seby must not be penalized for missing accents');
  assert.equal(seby.verbQuizMode, 'choice', 'Seby must default to multiple choice');

  const ale = mod.getFrenchProfileDefaults('ale');
  assert.equal(ale.user, 'ale');
  assert.equal(ale.difficulty, 'moyen', 'Ale must default to moyen');
  assert.equal(ale.accentsStrict, true, 'Ale must require proper accents');
  assert.equal(ale.verbQuizMode, 'typing', 'Ale must default to typing');

  // The two children must actually differ (a swap mutant must fail this test)
  assert.notEqual(seby.accentsStrict, ale.accentsStrict);
  assert.notEqual(seby.verbQuizMode, ale.verbQuizMode);
});

test('2. verbes.html has dual exercise mode selectors and loads telemetry.js', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'verbes.html'), 'utf8');
  assert.match(indexHtml, /id="btn-verb-choice"/, 'Must have easy choice button');
  assert.match(indexHtml, /id="btn-verb-typing"/, 'Must have typing button');
  assert.match(indexHtml, /id="quiz-choice-options"/, 'Must have choice options container');
  assert.match(indexHtml, /<script src="telemetry\.js(?:\?v=[0-9a-z]+)?"><\/script>/, 'Must load telemetry.js');
  assert.match(indexHtml, /<script src="profile-switcher\.js(?:\?v=[0-9a-z]+)?"><\/script>/, 'Must load profile-switcher.js');
  assert.match(indexHtml, /setVerbExerciseMode\('choice'\)/, 'Must have handler for choice mode');
});

test('3. cards.html, quiz.html, and seby.html all include telemetry.js and profile-switcher.js', () => {
  const pages = ['cards.html', 'quiz.html', 'seby.html'];
  for (const page of pages) {
    const content = fs.readFileSync(path.join(ROOT_DIR, page), 'utf8');
    assert.match(content, /<script src="telemetry\.js(?:\?v=[0-9a-z]+)?"><\/script>/, `${page} must load telemetry.js`);
    assert.match(content, /<script src="profile-switcher\.js(?:\?v=[0-9a-z]+)?"><\/script>/, `${page} must load profile-switcher.js`);
  }
});

test('4. Seby Mode hides Ale verbs/conjugations, updates badge to Pour Sebastian, and exposes Colors + Objects', () => {
  const profileJs = fs.readFileSync(path.join(ROOT_DIR, 'profile-switcher.js'), 'utf8');
  assert.match(profileJs, /function applyProfileChrome\(/, 'profile-switcher.js must define applyProfileChrome');
  assert.match(profileJs, /Pour Sebastian 🎈/, 'profile-switcher.js must update badge for Seby');
  assert.match(profileJs, /isAleVerbTab/, 'profile-switcher.js must hide Ale verb tabs for Seby');
  assert.match(profileJs, /window\.isSebyProfile/, 'profile-switcher.js must expose window.isSebyProfile');

  const sebyHtml = fs.readFileSync(path.join(ROOT_DIR, 'seby.html'), 'utf8');
  assert.match(sebyHtml, /id="cat-objets"/, 'seby.html must have Oggetti tab');
  assert.match(sebyHtml, /function renderObjets\(/, 'seby.html must render school objects');
  assert.match(sebyHtml, /function initObjetsRound\(/, 'seby.html must support objects audio game');

  for (const page of ['grid.html', 'cards.html']) {
    const content = fs.readFileSync(path.join(ROOT_DIR, page), 'utf8');
    assert.match(content, /<script src="seby-data\.js(?:\?v=[0-9a-z]+)?"><\/script>/, `${page} must load seby-data.js`);
    assert.match(content, /id="btn-filter-colors"/, `${page} must have Solo Colori / Colori filter button`);
    assert.match(content, /function isSebyActive\(/, `${page} must detect active Seby profile`);
  }

  const cardsHtml = fs.readFileSync(path.join(ROOT_DIR, 'cards.html'), 'utf8');
  assert.match(cardsHtml, /window\.PuffinLogin\.submitScore\(/, 'cards.html must submit completed card exercises to PuffinLogin');
});
