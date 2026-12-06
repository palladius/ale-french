#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const LISTE_COURSES = require('../liste-courses-data.js');
const P3_CROSS = require('../p3-cross-data.js');
const MOTS_CACHES = require('../mots-caches-data.js');
const ITALIAN_DATA = require('../italian-data.js');
const { slugifyAudio } = require('../src/lang-hint.js');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function loadEnvKey() {
  if (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY) {
    return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  }
  const envPath = path.join(ROOT_DIR, '.env');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(/^\s*(?:GEMINI_API_KEY|GOOGLE_API_KEY)\s*=\s*(.+?)\s*$/);
      if (m) return m[1].replace(/^['"]|['"]$/g, '');
    }
  }
  return '';
}

const API_KEY = loadEnvKey();
const MODEL = 'gemini-3.8-flash-tts';
const DEFAULT_VOICE = process.env.GEMINI_TTS_VOICE || 'Aoede';

// GEMINI.md rule: NEVER put stage directions in parts[].text — ONLY in speech_metadata.style!
const LANG_CONFIG = {
  fr: {
    locale: 'fr-FR',
    dir: 'audio/fr-games',
    style:
      'Warm, clear, articulate native French primary school teacher pronouncing French vocabulary and sentences slowly and distinctly for an 8-year-old child (fr-FR)'
  },
  de: {
    locale: 'de-DE',
    dir: 'audio/de/games',
    style:
      'Warm, clear, articulate native German primary school teacher (de-DE / Hochdeutsch) pronouncing German vocabulary and sentences slowly and distinctly for an 8-year-old child'
  },
  it: {
    locale: 'it-IT',
    dir: 'audio/it/games',
    style:
      'Warm, clear, articulate native Italian primary school teacher pronouncing Italian vocabulary and sentences slowly and distinctly for an 8-year-old child (it-IT)'
  },
  en: {
    locale: 'en-GB',
    dir: 'audio/en/games',
    style:
      'Warm, clear, articulate native British English primary school teacher pronouncing English vocabulary and sentences slowly and distinctly for an 8-year-old child (en-GB)'
  }
};

function hasGeminiMetadata(mp3Path) {
  if (!fs.existsSync(mp3Path)) return false;
  const stat = fs.statSync(mp3Path);
  if (stat.size <= 1000) return false;
  const buf = fs.readFileSync(mp3Path);
  const text = buf.toString('latin1').toLowerCase();
  return (
    text.includes('created with gemini-3.8-flash-tts') ||
    text.includes('created with gemini 3.8') ||
    text.includes('gemini-3.8-flash-tts')
  );
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function collectAllEntries() {
  const byDir = new Map();
  function add(entry) {
    if (!entry || !entry.path || !entry.slug || !entry.text || !entry.lang) return;
    const dir = entry.path.split('/').slice(0, -1).join('/');
    if (!byDir.has(dir)) byDir.set(dir, new Map());
    const map = byDir.get(dir);
    if (!map.has(entry.slug)) {
      map.set(entry.slug, {
        lang: entry.lang,
        slug: entry.slug,
        text: String(entry.text).trim(),
        relPath: entry.path,
        dir
      });
    }
  }

  for (const e of LISTE_COURSES.getAllAudioEntries()) add(e);
  for (const e of P3_CROSS.getAllAudioEntries()) add(e);
  for (const e of MOTS_CACHES.getAllAudioEntries()) add(e);

  for (const a of ITALIAN_DATA.IT_ARTICLES || []) {
    const def = a.defArt === "l'" ? `l'${a.word}` : `${a.defArt} ${a.word}`;
    const indef = a.indefArt === "un'" ? `un'${a.word}` : `${a.indefArt} ${a.word}`;
    const plur = `${a.pluralArt} ${a.plural}`;
    for (const phrase of [a.word, a.plural, def, indef, plur]) {
      const slug = slugifyAudio(phrase);
      add({ lang: 'it', text: phrase, slug, path: `audio/it/games/${slug}.mp3` });
    }
  }
  for (const v of ITALIAN_DATA.IT_VERBS || []) {
    const slug = slugifyAudio(v.inf);
    add({ lang: 'it', text: v.inf, slug, path: `audio/it/games/${slug}.mp3` });
  }

  return byDir;
}

async function synthesizePhrase(phrase, lang, voiceName) {
  if (!API_KEY) {
    throw new Error('GEMINI_API_KEY or GOOGLE_API_KEY is required.');
  }
  const cfg = LANG_CONFIG[lang];
  if (!cfg) throw new Error(`Unsupported language: ${lang}`);

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;
  const payload = {
    contents: [
      {
        parts: [
          {
            text: phrase,
            speech_metadata: { style: cfg.style }
          }
        ]
      }
    ],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName } }
      }
    }
  };

  let lastErr = null;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`HTTP ${res.status}: ${errBody.slice(0, 220)}`);
      }
      const data = await res.json();
      const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
      if (!part) throw new Error('No audio inlineData in response');
      return {
        buffer: Buffer.from(part.inlineData.data, 'base64'),
        mimeType: part.inlineData.mimeType || 'audio/wav'
      };
    } catch (err) {
      lastErr = err;
      const delayMs = attempt * 1600;
      console.warn(`  [Retry ${attempt}/5] [${lang}] "${phrase}": ${err.message}`);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw lastErr;
}

function convertToMp3WithMetadata(rawBuffer, mimeType, mp3Path, phrase, lang, voiceName) {
  const tmpWav = `${mp3Path}.tmp.wav`;
  fs.writeFileSync(tmpWav, rawBuffer);
  try {
    const isRawPcm = mimeType.includes('l16') || mimeType.includes('pcm');
    const inputArgs = isRawPcm
      ? ['-f', 's16le', '-ar', '24000', '-ac', '1', '-i', tmpWav]
      : ['-i', tmpWav];
    const commentTag = `Created with gemini-3.8-flash-tts (gemini38tts, lang=${lang}, voice=${voiceName})`;
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-v',
        'error',
        ...inputArgs,
        '-codec:a',
        'libmp3lame',
        '-b:a',
        '64k',
        '-metadata',
        `title=${phrase}`,
        '-metadata',
        `artist=${MODEL}`,
        '-metadata',
        `comment=${commentTag}`,
        mp3Path
      ],
      { stdio: 'inherit' }
    );
  } finally {
    if (fs.existsSync(tmpWav)) fs.unlinkSync(tmpWav);
  }
}

async function main() {
  const byDir = collectAllEntries();
  const manifests = new Map();
  const queue = [];

  for (const [dir, map] of byDir.entries()) {
    const absDir = path.join(ROOT_DIR, dir);
    fs.mkdirSync(absDir, { recursive: true });
    const manifestPath = path.join(absDir, 'manifest.json');
    const first = [...map.values()][0];
    const cfg = LANG_CONFIG[first.lang];
    let manifest = {
      model: MODEL,
      voiceName: DEFAULT_VOICE,
      lang: cfg.locale,
      clips: {}
    };
    if (fs.existsSync(manifestPath)) {
      try {
        const existing = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        if (existing && typeof existing.clips === 'object') {
          manifest = { ...manifest, ...existing, model: MODEL, voiceName: DEFAULT_VOICE, lang: cfg.locale };
        }
      } catch (_) {}
    }
    manifests.set(dir, { manifestPath, manifest });
    for (const entry of map.values()) {
      queue.push(entry);
    }
  }

  console.log(`🎧 Cross-Pollination TTS: preparing ${queue.length} unique phrases across ${byDir.size} audio dirs...`);

  let skipped = 0;
  let generated = 0;
  const CONCURRENCY = 10;
  let idx = 0;

  async function worker() {
    while (idx < queue.length) {
      const item = queue[idx++];
      const mp3Path = path.join(ROOT_DIR, item.relPath);
      const { manifest } = manifests.get(item.dir);

      if (hasGeminiMetadata(mp3Path)) {
        skipped++;
        if (!manifest.clips[item.slug]) {
          manifest.clips[item.slug] = {
            slug: item.slug,
            text: item.text,
            file: item.relPath,
            model: MODEL,
            voiceName: DEFAULT_VOICE,
            createdAt: new Date().toISOString(),
            sha256: sha256File(mp3Path)
          };
        }
        continue;
      }

      const { buffer, mimeType } = await synthesizePhrase(item.text, item.lang, DEFAULT_VOICE);
      convertToMp3WithMetadata(buffer, mimeType, mp3Path, item.text, item.lang, DEFAULT_VOICE);
      manifest.clips[item.slug] = {
        slug: item.slug,
        text: item.text,
        file: item.relPath,
        model: MODEL,
        voiceName: DEFAULT_VOICE,
        createdAt: new Date().toISOString(),
        sha256: sha256File(mp3Path)
      };
      generated++;
      if (generated % 30 === 0 || generated + skipped === queue.length) {
        console.log(`  🔊 Progress: ${generated} generated, ${skipped} skipped / ${queue.length} ([${item.lang}] ${item.text})`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  for (const [, { manifestPath, manifest }] of manifests.entries()) {
    manifest.updatedAt = new Date().toISOString();
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  }
  console.log(`✅ Cross-Pollination TTS complete: ${generated} generated, ${skipped} skipped (total ${queue.length}).`);
}

main().catch((err) => {
  console.error('❌ Cross-Pollination TTS error:', err);
  process.exit(1);
});
