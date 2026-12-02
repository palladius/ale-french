#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const P3_DATA = require('../german-p3-data.js');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const AUDIO_DIR = path.join(ROOT_DIR, 'audio', 'de', 'p3');
const MANIFEST_PATH = path.join(AUDIO_DIR, 'manifest.json');

// Optional .env fallback if GEMINI_API_KEY is not exported in shell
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

const STYLE_PROMPTS = {
  word: 'Warm, clear, articulate native German primary school teacher (de-DE / Hochdeutsch) pronouncing German vocabulary slowly and distinctly for an 8-year-old child',
  sentence: 'Warm, clear, articulate native German primary school teacher (de-DE / Hochdeutsch) reading a German primary school sentence slowly, clearly, and with natural punctuation intonation for an 8-year-old child'
};

function hasGeminiMetadata(mp3Path) {
  if (!fs.existsSync(mp3Path)) return false;
  const stat = fs.statSync(mp3Path);
  if (stat.size <= 1000) return false;
  const buf = fs.readFileSync(mp3Path);
  const text = buf.toString('latin1').toLowerCase();
  return (
    text.includes('created with gemini 3.8') ||
    text.includes('created with gemini-3.8-flash-tts') ||
    text.includes('gemini-3.8-flash-tts')
  );
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

async function synthesizePhrase(phrase, styleType, voiceName) {
  if (!API_KEY) {
    throw new Error('GEMINI_API_KEY or GOOGLE_API_KEY is required.');
  }
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;
  const style = STYLE_PROMPTS[styleType] || STYLE_PROMPTS.word;

  // GEMINI.md rule: NEVER put stage directions in parts[].text — ONLY in speech_metadata.style!
  const payload = {
    contents: [
      {
        parts: [
          {
            text: phrase,
            speech_metadata: { style }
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
        throw new Error(`HTTP ${res.status}: ${errBody.slice(0, 250)}`);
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
      const delayMs = attempt * 1500;
      console.warn(`  [Retry ${attempt}/5] "${phrase}": ${err.message}`);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw lastErr;
}

function convertToMp3WithMetadata(rawBuffer, mimeType, mp3Path, phrase, voiceName) {
  const tmpWav = `${mp3Path}.tmp.wav`;
  fs.writeFileSync(tmpWav, rawBuffer);
  try {
    const isRawPcm = mimeType.includes('l16') || mimeType.includes('pcm');
    const inputArgs = isRawPcm
      ? ['-f', 's16le', '-ar', '24000', '-ac', '1', '-i', tmpWav]
      : ['-i', tmpWav];
    const commentTag = `Created with ${MODEL} (gemini38tts, voice=${voiceName})`;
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
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  const entries = P3_DATA.collectAllAudioPhrases();
  console.log(`🎧 German P3 TTS: preparing ${entries.length} unique phrases in audio/de/p3/...`);

  let manifest = {
    model: MODEL,
    voiceName: DEFAULT_VOICE,
    lang: 'de-DE',
    clips: {}
  };
  if (fs.existsSync(MANIFEST_PATH)) {
    try {
      const existing = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
      if (existing && typeof existing.clips === 'object') {
        manifest = { ...manifest, ...existing, model: MODEL, voiceName: DEFAULT_VOICE };
      }
    } catch (_) {}
  }

  let skipped = 0;
  let generated = 0;
  const CONCURRENCY = 6;
  let idx = 0;

  async function worker() {
    while (idx < entries.length) {
      const entry = entries[idx++];
      const { slug, text, styleType } = entry;
      const mp3Path = path.join(AUDIO_DIR, `${slug}.mp3`);

      if (hasGeminiMetadata(mp3Path)) {
        skipped++;
        if (!manifest.clips[slug]) {
          manifest.clips[slug] = {
            slug,
            text,
            file: `audio/de/p3/${slug}.mp3`,
            model: MODEL,
            voiceName: DEFAULT_VOICE,
            createdAt: new Date().toISOString(),
            sha256: sha256File(mp3Path)
          };
        }
        continue;
      }

      const { buffer, mimeType } = await synthesizePhrase(text, styleType, DEFAULT_VOICE);
      convertToMp3WithMetadata(buffer, mimeType, mp3Path, text, DEFAULT_VOICE);
      manifest.clips[slug] = {
        slug,
        text,
        file: `audio/de/p3/${slug}.mp3`,
        model: MODEL,
        voiceName: DEFAULT_VOICE,
        createdAt: new Date().toISOString(),
        sha256: sha256File(mp3Path)
      };
      generated++;
      if (generated % 15 === 0 || generated + skipped === entries.length) {
        console.log(`  🔊 Progress: ${generated} generated, ${skipped} skipped / ${entries.length} (${text})`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  manifest.updatedAt = new Date().toISOString();
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`✅ German P3 TTS complete: ${generated} generated, ${skipped} skipped (total ${entries.length}).`);
}

main().catch((err) => {
  console.error('❌ German P3 TTS error:', err);
  process.exit(1);
});
