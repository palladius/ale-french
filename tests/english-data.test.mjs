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

function loadEnglishData() {
  return require('../english-data.js');
}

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

test('1. english-data.js exports RULES (there/their/they\'re), 24 unique SENTENCES, and helpers', () => {
  const data = loadEnglishData();
  assert.equal(data.AUDIO_BASE, 'audio/en/');
  assert.equal(typeof data.phraseToSlug, 'function');
  assert.equal(typeof data.getAudioPath, 'function');
  assert.equal(typeof data.buildEnglishExamDeck, 'function');

  for (const key of ['there', 'their', "they're"]) {
    const rule = data.RULES[key];
    assert.ok(rule, `Missing rule for ${key}`);
    assert.equal(rule.key, key);
    assert.ok(rule.label && rule.icon && rule.short && rule.trick);
  }

  assert.equal(data.SENTENCES.length, 24, `Expected 24 sentences, got ${data.SENTENCES.length}`);
  assert.equal(new Set(data.SENTENCES.map((s) => s.id)).size, 24, 'Duplicate sentence IDs');
  assert.equal(new Set(data.SENTENCES.map((s) => s.fullSentence)).size, 24, 'Duplicate fullSentence');
  assert.equal(new Set(data.SENTENCES.map((s) => s.audioSlug)).size, 24, 'Duplicate audioSlug');
});

test('2. Exact 8/8/8 split across there, their, they\'re + ZERO answer leaks in before/after', () => {
  const { SENTENCES } = loadEnglishData();
  const counts = { there: 0, their: 0, "they're": 0 };
  const leakPattern = /\b(there|their|they['’]re)\b/i;

  for (const s of SENTENCES) {
    assert.ok(Object.prototype.hasOwnProperty.call(counts, s.answer), `Invalid answer ${s.answer} for ${s.id}`);
    counts[s.answer]++;

    assert.equal(typeof s.before, 'string', `Missing before for ${s.id}`);
    assert.equal(typeof s.after, 'string', `Missing after for ${s.id}`);
    assert.ok(s.explanation && s.explanation.length > 10, `Missing explanation for ${s.id}`);
    assert.ok(s.emoji && s.audioSlug, `Missing emoji/audioSlug for ${s.id}`);

    assert.ok(!leakPattern.test(s.before), `Answer leak in before of ${s.id}: "${s.before}"`);
    assert.ok(!leakPattern.test(s.after), `Answer leak in after of ${s.id}: "${s.after}"`);

    const formattedAnswer = s.before.trim() === ''
      ? s.answer.charAt(0).toUpperCase() + s.answer.slice(1)
      : s.answer;
    const joined = `${s.before}${formattedAnswer}${s.after}`.replace(/\s+/g, ' ').trim();
    assert.equal(joined, s.fullSentence, `Reconstructed sentence mismatch for ${s.id}`);
  }

  assert.deepEqual(counts, { there: 8, their: 8, "they're": 8 });
});

test('3. 10-Run Variability Guard: buildEnglishExamDeck(10) yields balanced, diverse decks with 0 duplicates', () => {
  const { buildEnglishExamDeck } = loadEnglishData();

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const rng = mulberry32(20261206);
  const unionIds = new Set();
  const subsetSignatures = new Set();
  const orderSignatures = new Set();

  for (let run = 0; run < 10; run++) {
    const deck = buildEnglishExamDeck(10, rng);
    assert.equal(deck.length, 10, `Expected 10-item deck on run ${run + 1}`);
    const ids = deck.map((s) => s.id);
    assert.equal(new Set(ids).size, 10, `Duplicate item in exam deck on run ${run + 1}`);

    const cats = new Set(deck.map((s) => s.answer));
    assert.equal(cats.size, 3, `Deck on run ${run + 1} must include all 3 homophones`);

    ids.forEach((id) => unionIds.add(id));
    subsetSignatures.add([...ids].sort().join(','));
    orderSignatures.add(ids.join(','));
  }

  assert.ok(unionIds.size >= 19, `10 runs covered only ${unionIds.size}/24 sentences (expected >= 19)`);
  assert.ok(subsetSignatures.size >= 9, `10 runs yielded only ${subsetSignatures.size} distinct subsets (expected >= 9)`);
  assert.equal(orderSignatures.size, 10, 'Expected 10/10 distinct question orders across 10 runs');
});

test('4. Hub card images/hub/en-homophones.jpg exists and is a valid JPEG > 5KB', () => {
  assertValidJpeg('images/hub/en-homophones.jpg', 5000);
});

test('5. Generator script scripts/generate-english-tts.mjs follows GEMINI.md rules', () => {
  const scriptPath = path.join(ROOT_DIR, 'scripts', 'generate-english-tts.mjs');
  assert.ok(fs.existsSync(scriptPath), 'scripts/generate-english-tts.mjs must exist');
  const src = fs.readFileSync(scriptPath, 'utf8');
  assert.match(src, /gemini-3\.8-flash-tts/, 'Must use gemini-3.8-flash-tts');
  assert.match(src, /speech_metadata/, 'Must pass style via parts[].speech_metadata.style');
  assert.match(src, /en-GB/, 'Must specify en-GB style');
  assert.match(src, /Created with gemini-3\.8-flash-tts/, 'Must embed ID3 metadata');
  assert.match(src, /isUpToDateGeminiClip\(/, 'Must skip already-valid MP3s idempotently');
});

test('6. 24/24 static gemini-3.8-flash-tts MP3s + ID3 tags + audio/en/manifest.json exist', () => {
  const { SENTENCES } = loadEnglishData();
  const manifestPath = path.join(ROOT_DIR, 'audio', 'en', 'manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'audio/en/manifest.json must exist');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.model, 'gemini-3.8-flash-tts');
  assert.equal(manifest.voiceName, 'Aoede');
  assert.equal(manifest.lang, 'en-GB');

  for (const s of SENTENCES) {
    const mp3Path = path.join(ROOT_DIR, 'audio', 'en', `${s.audioSlug}.mp3`);
    assert.ok(fs.existsSync(mp3Path), `Missing English MP3 for "${s.fullSentence}" (${mp3Path})`);
    const stat = fs.statSync(mp3Path);
    assert.ok(stat.size > 1000, `MP3 too small (${stat.size} bytes) for "${s.fullSentence}"`);
    const raw = fs.readFileSync(mp3Path).toString('latin1').toLowerCase();
    assert.ok(
      raw.includes('created with gemini-3.8-flash-tts') || raw.includes('created with gemini 3.8'),
      `Missing gemini-3.8-flash-tts ID3 metadata in ${mp3Path}`
    );
    const clip = manifest.clips[s.audioSlug];
    assert.ok(clip, `Missing manifest entry for "${s.fullSentence}" (${s.audioSlug})`);
    assert.equal(clip.model, 'gemini-3.8-flash-tts');
    assert.equal(clip.file, `audio/en/${s.audioSlug}.mp3`);
    assert.ok(clip.sha256 && clip.sha256.length === 64, `Missing sha256 for ${s.audioSlug}`);
  }
});
