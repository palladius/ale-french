#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT_DIR, 'images', 'hub');

const API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
const IMAGE_MODELS = ['gemini-2.5-flash-image', 'gemini-3-pro-image-preview'];

const HUB_CARDS = [
  {
    id: 'fr-numbers',
    prompt: 'Playful 3D Pixar-style cartoon illustration for children: giant cheerful colorful 3D numbers "1", "2", "3" with cute smiling faces bouncing happily among colorful balloons and golden stars on a soft sunny pastel sky background. Vibrant, joyful, clean composition, NO other text or words.'
  },
  {
    id: 'fr-articles',
    prompt: 'Playful 3D Pixar-style cartoon illustration for children: three giant cheerful chunky 3D rounded wooden blocks side by side with clear bold white text printed on each block — left sky-blue block clearly reads "le", middle warm pink block clearly reads "la", right lavender-purple block clearly reads "les" — surrounded by cute smiling cartoon clouds and golden stars on a warm cream background. Crisp exact spelling: le, la, les.'
  },
  {
    id: 'fr-verbs',
    prompt: 'Playful 3D Pixar-style cartoon illustration for children: energetic happy kids in a sunny green park doing fun actions — one jumping joyfully, one reading a picture book, one singing with musical notes, and one riding a scooter. Bright vibrant children book style, NO text, NO letters, NO words.'
  },
  {
    id: 'fr-objects',
    refImages: ['images/avatar-ale.png', 'images/avatar-seby.png'],
    prompt: 'Playful 3D Pixar-style cartoon illustration for children featuring the two cheerful brothers from the reference images (keep their faces and hair): they are smiling curiously in a colorful cozy classroom pointing at cute oversized cartoon school objects — a wooden table, a charming wardrobe cupboard, a glue stick, a yellow pencil, and a blue fountain pen. Vibrant storybook colors, NO text, NO letters, NO words.'
  },
  {
    id: 'fr-colors',
    prompt: 'Playful 3D Pixar-style cartoon illustration for children: adorable smiling 3D geometric shapes — a bright red circle, a royal blue square, a sunny yellow triangle, and a green star — playing with paintbrushes and colorful splashes on a clean light pastel background. NO text, NO letters, NO words.'
  },
  {
    id: 'de-articles',
    prompt: 'Playful 3D Pixar-style cartoon illustration for children: three giant cheerful chunky 3D rounded storybook blocks side by side with clear bold white text printed on each block — left bright sky-blue block clearly reads "der" with a tiny red apple on top, middle warm pink block clearly reads "die" with a tiny cute grey mouse on top, right calm neutral slate-grey block clearly reads "das" with a tiny cozy house on top — on a soft light cream background. Crisp exact German spelling: der, die, das.'
  },
  {
    id: 'de-plurals',
    prompt: 'Playful 3D Pixar-style cartoon illustration for children: on the left stands ONE cute smiling little mouse with one red apple; on the right stands a joyful group of THREE cute smiling mice with a basket full of red apples, separated by a cheerful rainbow arch. Clean bright background, NO text, NO letters, NO words.'
  },
  {
    id: 'de-categories',
    prompt: 'Playful 3D Pixar-style cartoon illustration for children showing four cute storybook friends together on a sunny meadow: a smiling child, a cute brown owl and tiger cub, a blooming sunflower next to a pine tree, and a cheerful red cartoon car. Vibrant children book art, NO text, NO letters, NO words.'
  },
  {
    id: 'de-sounds',
    prompt: 'Playful 3D Pixar-style cartoon illustration for children: a cute green turtle, a smiling brown owl, and a happy green frog singing together with colorful floating musical notes and glowing bubbles on a sunny pastel background. NO text, NO letters, NO words.'
  },
  {
    id: 'de-keyboard',
    refImages: ['images/avatar-ale.png'],
    prompt: 'Playful 3D Pixar-style cartoon illustration for children featuring the cheerful 8-year-old boy from the reference image (keep his face and hair): he is happily typing on a colorful oversized kid-friendly computer keyboard with glowing pastel keys and floating golden stars in a cozy bright desk setup. NO text, NO letters, NO words.'
  }
];

async function generateImage(card) {
  if (!API_KEY) throw new Error('GEMINI_API_KEY is required');
  const parts = [];
  for (const rel of card.refImages || []) {
    const abs = path.join(ROOT_DIR, rel);
    if (fs.existsSync(abs)) {
      const mimeType = abs.endsWith('.png') ? 'image/png' : 'image/jpeg';
      parts.push({ inlineData: { mimeType, data: fs.readFileSync(abs).toString('base64') } });
    }
  }
  parts.push({ text: card.prompt });

  let lastErr = null;
  for (const model of IMAGE_MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY },
        body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseModalities: ['IMAGE'] } })
      });
      if (!res.ok) throw new Error(`${model} HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
      const data = await res.json();
      const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
      if (!part) throw new Error(`${model} returned no image`);
      return Buffer.from(part.inlineData.data, 'base64');
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

function save4x3Jpg(buf, outPath) {
  const tmp = `${outPath}.tmp.bin`;
  fs.writeFileSync(tmp, buf);
  try {
    execFileSync(
      'ffmpeg',
      ['-y', '-v', 'error', '-i', tmp, '-vf', 'scale=640:480:force_original_aspect_ratio=increase,crop=640:480', '-q:v', '4', outPath],
      { stdio: 'inherit' }
    );
  } finally {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  let idx = 0;
  let generated = 0;
  let skipped = 0;
  const CONCURRENCY = 5;

  async function worker() {
    while (idx < HUB_CARDS.length) {
      const card = HUB_CARDS[idx++];
      const outPath = path.join(OUT_DIR, `${card.id}.jpg`);
      if (fs.existsSync(outPath) && fs.statSync(outPath).size > 5000) {
        skipped++;
        continue;
      }
      const buf = await generateImage(card);
      save4x3Jpg(buf, outPath);
      generated++;
      console.log(`  🍌 Hub card ${card.id}.jpg (${generated} new, ${skipped} skipped)`);
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  console.log(`✅ Hub cards done: ${generated} generated, ${skipped} skipped.`);
}

main().catch((err) => {
  console.error('❌ Hub card error:', err);
  process.exit(1);
});
