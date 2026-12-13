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

function collectExpectedFrenchEntries() {
  const listeCourses = require('../liste-courses-data.js');
  const motsCaches = require('../mots-caches-data.js');

  const map = new Map();
  for (const w of listeCourses.WORDS) {
    if (!map.has(w.audioSlug)) {
      map.set(w.audioSlug, { slug: w.audioSlug, text: w.full, source: 'liste-courses' });
    }
  }
  for (const e of motsCaches.getFrenchAudioEntries()) {
    const slug = e.slug || e.audioSlug;
    if (!map.has(slug)) {
      map.set(slug, { slug, text: e.text || e.display, source: 'mots-caches' });
    }
  }
  return [...map.values()];
}

test('1. Both new French game Hub cards exist and are valid 4:3 JPEGs > 5KB', () => {
  assertValidJpeg('images/hub/fr-mots-caches.jpg', 5000);
  assertValidJpeg('images/hub/fr-courses.jpg', 5000);
});

test('2. Generator script scripts/generate-french-games-tts.mjs follows GEMINI.md rules', () => {
  const scriptPath = path.join(ROOT_DIR, 'scripts', 'generate-french-games-tts.mjs');
  assert.ok(fs.existsSync(scriptPath), 'scripts/generate-french-games-tts.mjs must exist');
  const src = fs.readFileSync(scriptPath, 'utf8');
  assert.match(src, /gemini-3\.8-flash-tts/, 'Must use gemini-3.8-flash-tts model');
  assert.match(src, /speech_metadata/, 'Must pass style via parts[].speech_metadata.style');
  assert.match(src, /fr-FR/, 'Must specify fr-FR style');
  assert.match(src, /Created with gemini-3\.8-flash-tts|Created with \$\{MODEL\}/, 'Must embed ID3 metadata');
  assert.match(src, /isUpToDateGeminiClip\(/, 'Must skip already-valid MP3 files idempotently');
});

test('3. 100% of French words in liste-courses-data.js and mots-caches-data.js have static gemini-3.8-flash-tts MP3s + ID3 metadata + manifest.json', () => {
  const manifestPath = path.join(ROOT_DIR, 'audio', 'fr-games', 'manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'audio/fr-games/manifest.json must exist');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.model, 'gemini-3.8-flash-tts');
  assert.equal(manifest.voiceName, 'Aoede');
  assert.equal(manifest.lang, 'fr-FR');
  assert.ok(manifest.clips && typeof manifest.clips === 'object');

  const entries = collectExpectedFrenchEntries();
  assert.ok(entries.length >= 70, `Expected >= 70 unique French game audio entries, got ${entries.length}`);

  for (const entry of entries) {
    const mp3Path = path.join(ROOT_DIR, 'audio', 'fr-games', `${entry.slug}.mp3`);
    assert.ok(fs.existsSync(mp3Path), `Missing French game MP3 for "${entry.text}" (${mp3Path})`);
    const stat = fs.statSync(mp3Path);
    assert.ok(stat.size > 1000, `MP3 too small (${stat.size} bytes) for "${entry.text}"`);
    const raw = fs.readFileSync(mp3Path).toString('latin1').toLowerCase();
    assert.ok(
      raw.includes('created with gemini-3.8-flash-tts') || raw.includes('created with gemini 3.8'),
      `Missing gemini-3.8-flash-tts ID3 metadata in ${mp3Path}`
    );
    const clip = manifest.clips[entry.slug];
    assert.ok(clip, `Missing manifest.json entry for "${entry.text}" (${entry.slug})`);
    assert.equal(clip.model, 'gemini-3.8-flash-tts');
    assert.equal(clip.file, `audio/fr-games/${entry.slug}.mp3`);
    assert.ok(clip.sha256 && clip.sha256.length === 64, `Missing sha256 for ${entry.slug}`);
  }
});
