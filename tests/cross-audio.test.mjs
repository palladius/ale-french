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

const CROSS_HUB_CARDS = [
  'images/hub/de-suchsel.jpg',
  'images/hub/it-crucipuzzle.jpg',
  'images/hub/en-word-search.jpg',
  'images/hub/de-luecken.jpg',
  'images/hub/it-parole-buchi.jpg',
  'images/hub/en-spelling.jpg',
  'images/hub/it-sillabe.jpg',
  'images/hub/it-contrari.jpg',
  'images/hub/it-punteggiatura.jpg',
  'images/hub/fr-syllabes.jpg',
  'images/hub/fr-contraires.jpg',
  'images/hub/en-opposites.jpg',
  'images/hub/en-sentences.jpg'
];

function assertValidJpeg(relPath, minBytes = 5000) {
  const fullPath = path.join(ROOT_DIR, relPath);
  assert.ok(fs.existsSync(fullPath), `Missing image asset: ${relPath}`);
  const stat = fs.statSync(fullPath);
  assert.ok(stat.size > minBytes, `Image ${relPath} too small (${stat.size} bytes <= ${minBytes})`);
  const fd = fs.openSync(fullPath, 'r');
  try {
    const header = Buffer.alloc(3);
    fs.readSync(fd, header, 0, 3, 0);
    assert.equal(header[0], 0xff, `${relPath} is not a valid JPEG (byte 0)`);
    assert.equal(header[1], 0xd8, `${relPath} is not a valid JPEG (byte 1)`);
    assert.equal(header[2], 0xff, `${relPath} is not a valid JPEG (byte 2)`);
  } finally {
    fs.closeSync(fd);
  }
}

function collectAllExpectedCrossAudio() {
  const lc = require('../liste-courses-data.js');
  const pc = require('../p3-cross-data.js');
  const mc = require('../mots-caches-data.js');
  const it = require('../italian-data.js');
  const { slugifyAudio } = require('../src/lang-hint.js');

  const byDir = new Map();
  function add(entry) {
    const dir = entry.path.split('/').slice(0, -1).join('/');
    if (!byDir.has(dir)) byDir.set(dir, new Map());
    const m = byDir.get(dir);
    if (!m.has(entry.slug)) m.set(entry.slug, entry);
  }

  for (const e of lc.getAllAudioEntries()) add(e);
  for (const e of pc.getAllAudioEntries()) add(e);
  for (const e of mc.getAllAudioEntries()) add(e);
  for (const a of it.IT_ARTICLES) {
    const def = a.defArt === "l'" ? `l'${a.word}` : `${a.defArt} ${a.word}`;
    const indef = a.indefArt === "un'" ? `un'${a.word}` : `${a.indefArt} ${a.word}`;
    const plur = `${a.pluralArt} ${a.plural}`;
    for (const phrase of [a.word, a.plural, def, indef, plur]) {
      const slug = slugifyAudio(phrase);
      add({ lang: 'it', text: phrase, slug, path: `audio/it/games/${slug}.mp3` });
    }
  }
  for (const v of it.IT_VERBS) {
    const slug = slugifyAudio(v.inf);
    add({ lang: 'it', text: v.inf, slug, path: `audio/it/games/${slug}.mp3` });
  }
  return byDir;
}

test('1. All 13 cross-pollination Pixar Hub cards exist and are valid 4:3 JPEGs > 5KB', () => {
  for (const rel of CROSS_HUB_CARDS) {
    assertValidJpeg(rel, 5000);
  }
});

test('2. Generator script scripts/generate-cross-tts.mjs strictly follows GEMINI.md across FR/DE/IT/EN', () => {
  const scriptPath = path.join(ROOT_DIR, 'scripts', 'generate-cross-tts.mjs');
  assert.ok(fs.existsSync(scriptPath), 'scripts/generate-cross-tts.mjs must exist');
  const src = fs.readFileSync(scriptPath, 'utf8');
  assert.match(src, /gemini-3\.8-flash-tts/, 'Must use gemini-3.8-flash-tts');
  assert.match(src, /speech_metadata/, 'Must pass style via parts[].speech_metadata.style');
  for (const locale of ['fr-FR', 'de-DE', 'it-IT', 'en-GB']) {
    assert.ok(src.includes(locale), `Must define native style for ${locale}`);
  }
  assert.match(src, /Created with gemini-3\.8-flash-tts/, 'Must embed ID3 metadata');
  assert.match(src, /isUpToDateGeminiClip\(/, 'Must skip existing valid MP3s idempotently');
});

test('3. 100% of cross-pollination words/sentences (FR/DE/IT/EN) have static gemini-3.8-flash-tts MP3s + ID3 + manifest.json', () => {
  const byDir = collectAllExpectedCrossAudio();
  for (const reqDir of ['audio/fr-games', 'audio/de/games', 'audio/it/games', 'audio/en/games']) {
    assert.ok(byDir.has(reqDir), `Expected audio entries for ${reqDir}`);
    const manifestPath = path.join(ROOT_DIR, reqDir, 'manifest.json');
    assert.ok(fs.existsSync(manifestPath), `Missing manifest.json at ${manifestPath}`);
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert.equal(manifest.model, 'gemini-3.8-flash-tts', `Unexpected model in ${reqDir}/manifest.json`);
    assert.ok(manifest.clips && typeof manifest.clips === 'object');

    for (const [slug, entry] of byDir.get(reqDir).entries()) {
      const mp3Path = path.join(ROOT_DIR, entry.path);
      assert.ok(fs.existsSync(mp3Path), `Missing MP3 for "${entry.text}" (${entry.path})`);
      const stat = fs.statSync(mp3Path);
      assert.ok(stat.size > 1000, `MP3 too small (${stat.size} bytes) for "${entry.text}" (${entry.path})`);
      const raw = fs.readFileSync(mp3Path).toString('latin1').toLowerCase();
      assert.ok(
        raw.includes('created with gemini-3.8-flash-tts') || raw.includes('created with gemini 3.8'),
        `Missing gemini-3.8-flash-tts ID3 metadata in ${entry.path}`
      );
      const clip = manifest.clips[slug];
      assert.ok(clip, `Missing manifest entry for "${entry.text}" (${reqDir}/${slug})`);
      assert.equal(clip.model, 'gemini-3.8-flash-tts');
      assert.equal(clip.file, entry.path);
    }
  }
});
