import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SEBY_DATA = require(path.join(ROOT_DIR, 'seby-data.js'));
const SEBY_HTML = fs.readFileSync(path.join(ROOT_DIR, 'seby.html'), 'utf8');

// Same slug rule as audio-player.js phraseToSlug.
function slug(text) {
  return String(text || '').trim().toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '-')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

// C-11: every phrase the seby flows can speak must have a pre-generated MP3
// (GEMINI.md §1: never rely on the browser speechSynthesis fallback).
test('seby C-11: every speakable SEBY_DATA phrase has an MP3 in audio/', () => {
  const phrases = [
    ...SEBY_DATA.nombres.map((n) => n.fr),
    ...SEBY_DATA.nombres.map((n) => n.fr.toLowerCase()), // spell game speaks the lower-cased word
    ...SEBY_DATA.couleurs.map((c) => c.fr),
    ...SEBY_DATA.formes.map((f) => f.fr),
    ...SEBY_DATA.salutations.map((s) => s.fr),
  ];
  const missing = [...new Set(phrases)].filter((p) => !fs.existsSync(path.join(ROOT_DIR, 'audio', `${slug(p)}.mp3`)));
  assert.deepEqual(missing, [], `phrases without MP3: ${missing.join(', ')}`);
});

test('seby C-11: speakFr is never called with a composed sentence template', () => {
  // Composed phrases ("Bravo ! C'est …", "Très bien ! … croissants !", "Combien de croissants ?")
  // have no MP3 and fall back to an English-accented Web Speech voice.
  const composed = [...SEBY_HTML.matchAll(/speakFr\(\s*`([^`]*)`/g)].map((m) => m[1]);
  assert.deepEqual(composed, []);
});

test('seby LOG-23: uses the shared Fisher-Yates shuffle, no biased sort', () => {
  const biased = SEBY_HTML.match(/sort\(\s*\(\)\s*=>\s*0\.5\s*-\s*Math\.random\(\)\s*\)/g) || [];
  assert.equal(biased.length, 0, `${biased.length} biased sort(() => 0.5 - Math.random()) calls`);
  const utilsIdx = SEBY_HTML.indexOf('src/game-utils.js');
  assert.ok(utilsIdx > 0, 'game-utils.js must be loaded');
  assert.ok(utilsIdx < SEBY_HTML.indexOf('PuffinGameUtils.shuffle'), 'game-utils must load before the page script');
});
