#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
const IMAGE_MODELS = ['gemini-2.5-flash-image', 'gemini-3-pro-image-preview'];

const STYLE_SQUARE =
  'Cute 3D Pixar-inspired children\'s storybook illustration, vibrant friendly colors, soft clean warm cream background, centered subject, crisp readable silhouette for an 8-year-old child, NO text, NO letters, NO words, NO labels';

const HUB_CARDS = [
  {
    id: 'de-p3-quest',
    outRel: 'images/hub/de-p3-quest.jpg',
    width: 640,
    height: 480,
    refImages: ['images/avatar-ale.png'],
    prompt:
      'Playful 3D Pixar-style children\'s adventure illustration featuring the cheerful 8-year-old boy from the reference image (keep his exact face, hair, and big joyful smile): he is dressed as a happy young explorer holding a bright German black-red-gold flag in one hand and a glowing golden star trophy in the other, standing on a magical winding colorful treasure-map path with seven sparkling stepping stones, floating golden stars, and a sunny fairytale castle in the soft background. Bold, warm, inviting composition, NO text, NO letters, NO numbers, NO words.'
  },
  {
    id: 'de-p3-silben',
    outRel: 'images/hub/de-p3-silben.jpg',
    width: 640,
    height: 480,
    prompt:
      'Playful 3D Pixar-style children\'s illustration: a cute smiling kangaroo, a cheerful golden lion, and a bright yellow lemon hopping joyfully along glowing rainbow stepping-stone arcs over a sunny pastel meadow, with tiny sparkling musical claps and golden stars floating in the sky. Vibrant friendly colors, clean composition, NO text, NO letters, NO words.'
  },
  {
    id: 'de-p3-abc',
    outRel: 'images/hub/de-p3-abc.jpg',
    width: 640,
    height: 480,
    prompt:
      'Playful 3D Pixar-style children\'s illustration: three adorable chunky glossy wooden alphabet blocks side by side on a bright pastel rainbow path — left sky-blue block clearly displays a bold white letter "A", middle sunny-yellow block clearly displays a bold white letter "B", right coral-red block clearly displays a bold white letter "C" — with cute smiling faces, twinkling golden stars, and soft sunlit clouds. Crisp exact letters A, B, C only, NO other text or gibberish.'
  },
  {
    id: 'de-p3-satzarten',
    outRel: 'images/hub/de-p3-satzarten.jpg',
    width: 640,
    height: 480,
    prompt:
      'Playful 3D Pixar-style children\'s illustration: three adorable giant colorful 3D punctuation characters with cute expressive cartoon eyes and smiles standing together happily on a bright cream storybook stage — on the left a friendly calm royal-blue round period dot ".", in the middle a curious playful purple question mark "?", on the right an excited energetic orange-red exclamation mark "!" with tiny sparkles. Crisp clean symbols ".", "?", "!" ONLY, NO words, NO letters.'
  },
  {
    id: 'de-p3-cases',
    outRel: 'images/hub/de-p3-cases.jpg',
    width: 640,
    height: 480,
    prompt:
      'Playful 3D Pixar-style fairytale storybook illustration for children: a charming friendly little white ghost floating gently above a tall green pine tree, a cute smiling red-haired storybook girl with a tiny brown monkey and a friendly spotted horse, and a cozy wooden treasure chest glowing with golden sparkles in a sunny enchanted forest. Vibrant warm colors, NO text, NO letters, NO words.'
  },
  {
    id: 'de-p3-adjektive',
    outRel: 'images/hub/de-p3-adjektive.jpg',
    width: 640,
    height: 480,
    prompt:
      'Playful 3D Pixar-style children\'s illustration showing fun visual opposites and colorful qualities together in a sunny storybook park: a tiny cute smiling turtle next to a super-fast red rocket-cheetah, a frosty blue ice cube next to a warm cozy glowing sun, and a rainbow-painted balloon floating above bright flowers. Joyful vibrant style, NO text, NO letters, NO words.'
  },
  {
    id: 'de-p3-rechtschreiben',
    outRel: 'images/hub/de-p3-rechtschreiben.jpg',
    width: 640,
    height: 480,
    prompt:
      'Playful 3D Pixar-style children\'s illustration: a cute cheerful detective owl wearing tiny round glasses holding a shiny golden magnifying glass, inspecting adorable miniature storybook objects on a wooden desk — a friendly little bee, a glowing golden star, a tiny red rain boot, and a cute letter envelope with sparkles. Warm bright lighting, NO text, NO letters, NO words.'
  },
  {
    id: 'de-p3-lesetraining',
    outRel: 'images/hub/de-p3-lesetraining.jpg',
    width: 640,
    height: 480,
    prompt:
      'Playful 3D Pixar-style children\'s illustration: a big magical open picture book glowing warmly on a cozy green meadow, with a cute smiling cartoon platypus wearing a tiny explorer hat and an adorable hedgehog peeking happily out of the pages surrounded by golden autumn leaves and twinkling stars. Vibrant storybook charm, NO text, NO letters, NO words.'
  }
];

const HERO_SCENES = [
  {
    id: 'schnabeltier-win',
    outRel: 'images/de/p3/schnabeltier-win.jpg',
    width: 800,
    height: 600,
    prompt:
      'Adorable 3D Pixar-style cartoon platypus (Schnabeltier) with soft warm brown fur, a cute wide duck bill, webbed feet, and big sparkling joyful eyes, jumping in celebration while holding a shiny golden trophy cup high in the air, surrounded by colorful floating confetti, festive streamers, and twinkling golden stars on a bright sunny pastel sky background. Pure joy and victory for a child, NO text, NO letters, NO words.'
  },
  {
    id: 'autumn-scene',
    outRel: 'images/de/p3/autumn-scene.jpg',
    width: 800,
    height: 600,
    prompt:
      'Cute bright 3D Pixar-style children\'s storybook autumn garden scene, super clean, clear, well-separated elements easy for an 8-year-old child to inspect carefully: (1) on the left-center stands a very tall bright yellow sunflower with green leaves, and standing VISIBLY right BEHIND the tall sunflower peeking out happily is a smiling little girl wearing a bright red autumn jacket; (2) in the center-right foreground on the grassy ground sits a large round smiling orange pumpkin; (3) perched right on top of the orange pumpkin (surrounded by a few fallen orange and golden autumn leaves) is a cute small bright blue songbird; (4) sitting on the grass right next to the pumpkin is an adorable little brown hedgehog; (5) lying clearly visible on the grass near the hedgehog is a cute brown acorn with its textured cap. Sunny clear blue-gold autumn sky, warm cozy garden fence in the far background, STRICTLY NO dog, NO cat, NO cake, NO rain, NO text, NO letters, NO words.'
  }
];

const P3_ITEMS = [
  // --- Silben (6 missing) ---
  ['korb', 'A charming woven wicker picnic basket (Korb) with a sturdy arched handle and a red-and-white checkered cloth peeking out'],
  ['zitrone', 'A bright sunny yellow whole lemon with a fresh green leaf next to a juicy half lemon slice'],
  ['kaenguru', 'An adorable smiling light-brown cartoon kangaroo with a tiny cute joey peeking happily out of its pouch'],
  ['moehre', 'A crisp vibrant orange carrot with lush leafy green tops smiling gently'],
  ['pirat', 'A friendly smiling cartoon kid pirate wearing a tricorn hat with a yellow feather, striped shirt, and holding a rolled treasure map'],
  ['eimer', 'A cheerful bright blue metal-and-plastic beach sand bucket (Eimer) with a yellow handle and a tiny red shovel'],

  // --- Artikel & Faelle (17 new PDF nouns) ---
  ['planet', 'A colorful friendly cartoon ringed planet like Saturn in deep pastel lavender and turquoise with sparkling mini stars around it'],
  ['kanne', 'A cozy cheerful polka-dot ceramic teapot pitcher (Kanne) with a curved spout and lid with tiny steam puffs'],
  ['nudel', 'A cheerful pile of golden curly pasta noodles (Nudeln / fusilli & bowtie pasta) on a clean little white plate'],
  ['tee', 'A cozy pastel-green ceramic mug filled with warm amber tea, a cute paper tea bag tag hanging over the rim, and gentle steam wisps'],
  ['butter', 'A neat golden-yellow block of creamy butter resting on a charming little porcelain butter dish with a butter curl on top'],
  ['salz', 'A cute clear glass salt shaker filled with sparkling white sea salt crystals and a shiny silver perforated cap'],
  ['maerchen', 'A magical glowing fairytale storybook open wide with a tiny pastel castle, twinkling golden stardust, and a miniature rainbow rising from its pages'],
  ['lupe', 'A shiny classic detective magnifying glass (Lupe) with a warm polished wooden handle and gleaming glass lens'],
  ['pause', 'A cheerful sunny school recess scene showing a cute red lunchbox with an apple, a colorful bouncing ball, and a friendly jump rope on green grass'],
  ['wald', 'A lush enchanting fairytale forest (Wald) with tall leafy green trees, mossy paths, warm sunbeams filtering through the canopy, and tiny wildflowers'],
  ['schiff', 'A charming colorful wooden sailing ship with billowing white sails gliding happily on sparkling turquoise waves'],
  ['anker', 'A sturdy friendly cartoon nautical anchor in glossy navy-blue and silver with a neatly coiled rope loop'],
  ['schule', 'A warm welcoming colorful storybook elementary school building with a red tiled roof, friendly clock tower, and sunny green yard'],
  ['monster', 'A super cute goofy friendly fluffy purple monster with big smiling eyes, tiny turquoise horns, and polka dots waving happily'],
  ['hut', 'A stylish whimsical brown explorer felt hat (Hut) decorated with a cheerful red ribbon band and a little yellow feather'],
  ['ohr', 'A friendly clean Pixar-style cartoon illustration of a cute human ear (Ohr) with subtle colorful musical notes gently floating near it to represent listening'],
  ['rakete', 'A bright red-and-white retro cartoon space rocket blasting off joyfully with fluffy golden flame clouds and twinkling stars'],

  // --- Adjektive (12 PDF adjectives) ---
  ['wild', 'A playful energetic untamed little lion cub roaring joyfully with wind-blown mane leaping over rocks in a sunny savanna'],
  ['witzig', 'A super funny goofy cartoon clown monkey with oversized polka-dot bow tie juggling colorful balls and laughing heartily'],
  ['kalt', 'A shivering cute blue cartoon penguin wearing a cozy knitted scarf next to sparkling icicles and frosty snowflakes'],
  ['sauer', 'A cute cartoon kid making a hilarious puckered-up squinting face after biting into a bright yellow sour lemon slice with zingy sparkles'],
  ['langsam', 'A super cute tiny smiling garden snail with a colorful spiral shell slowly inching along a mossy twig'],
  ['schnell', 'A joyful sleek golden cartoon cheetah sprinting super fast with bright dynamic comic speed lines and wind swirls behind it'],
  ['reif', 'A gorgeous plump deep-red ripe strawberry and a sweet golden-blushed ripe peach glistening with fresh morning dew on a sunny green leaf'],
  ['nass', 'A cute fluffy golden puppy happily shaking sparkling water droplets all around in a big blue rain puddle wearing a yellow raincoat'],
  ['warm', 'A cozy smiling red knitted mitten and a steaming mug of hot cocoa beside a softly glowing fireplace with warm golden light'],
  ['froehlich', 'A super happy radiant child jumping joyfully with arms wide open under a bright rainbow surrounded by floating colorful balloons'],
  ['rund', 'A cheerful glossy colorful striped beach ball next to a shiny round soap bubble and a round orange, emphasizing perfect circular roundness'],
  ['bunt', 'A dazzling joyful explosion of rainbow colors: bright colorful paintbrushes, vibrant polka-dot balloons, colorful butterflies, and a rainbow arc'],

  // --- Rechtschreiben (18 missing) ---
  ['pantoffeln', 'A cozy pair of cute fuzzy warm blue house slippers (Pantoffeln) with adorable smiling bunny faces on the toes'],
  ['gespenst', 'A super cute friendly smiling little white cartoon ghost floating playfully with rosy cheeks and tiny sparkles'],
  ['storch', 'A graceful cute white stork with black wing tips, long orange beak and long red legs standing happily near a cozy nest'],
  ['spitzer', 'A bright cheerful red-and-blue school pencil sharpener (Spitzer) with colorful curly wooden pencil shavings spiraling out'],
  ['spritze', 'A friendly clean cartoon doctor toy syringe (Spritze) with soft pastel blue accents and cute healing sparkles on a light cream background'],
  ['spaten', 'A sturdy bright red-and-wood garden digging spade shovel (Spaten) standing upright in a small mound of rich garden soil next to a tiny sprout'],
  ['spiegel', 'An ornate charming golden fairytale hand mirror (Spiegel) reflecting soft sparkly pastel clouds and a little star'],
  ['specht', 'A colorful cute red-headed woodpecker bird (Specht) with crisp black-and-white plumage perched happily on a mossy tree trunk'],
  ['ziege', 'An adorable friendly white-and-brown Alpine goat (Ziege) with cute little curved horns smiling in a sunny green mountain meadow'],
  ['sieb', 'A shiny cute kitchen mesh strainer colander sieve (Sieb) with a bright red handle holding fresh washed red berries'],
  ['knie', 'A friendly clear Pixar-style cartoon illustration of a cheerful kid sitting on a wooden bench pointing gently with both hands to their own bent knee (Knie) wearing colorful shorts and sneakers'],
  ['brief', 'A charming cream paper letter envelope (Brief) sealed with a cute red heart wax seal and a tiny colorful postage stamp'],
  ['sieben', 'A giant cheerful glossy 3D rainbow-colored cartoon number "7" with cute smiling eyes surrounded by exactly seven tiny twinkling golden stars on a soft cream background. Exact numeral 7 ONLY, NO words or letters.'],
  ['stiefel', 'A cheerful pair of shiny yellow rubber rain boots (Stiefel) with cute white polka dots standing next to a tiny splashy puddle'],
  ['fliege', 'A cute goofy cartoon housefly (Fliege) with big expressive eyes and iridescent translucent wings hovering happily'],
  ['laufen', 'An energetic cheerful cartoon kid in bright sneakers and sporty clothes happily running fast along a sunny park path with motion swooshes'],
  ['gabel', 'A friendly gleaming silver dinner fork (Gabel) with a cheerful blue ergonomic handle resting neatly on a light napkin'],
  ['malen', 'A happy little cartoon artist kid holding a wooden paintbrush painting a bright rainbow on a sunny easel with colorful paint pots']
];

const ALL_TARGETS = [
  ...HUB_CARDS,
  ...HERO_SCENES,
  ...P3_ITEMS.map(([slug, desc]) => ({
    id: slug,
    outRel: `images/de/p3/${slug}.jpg`,
    width: 512,
    height: 512,
    prompt: slug === 'sieben' ? `Cute 3D Pixar-inspired children's storybook illustration: ${desc}` : `${STYLE_SQUARE}: ${desc}.`
  }))
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function generateImageBuffer(prompt, refImages = []) {
  if (!API_KEY) throw new Error('GEMINI_API_KEY is required');
  const parts = [];
  for (const rel of refImages) {
    const abs = path.join(ROOT_DIR, rel);
    if (fs.existsSync(abs)) {
      const ext = path.extname(abs).toLowerCase();
      const mimeType = ext === '.png' ? 'image/png' : 'image/jpeg';
      parts.push({
        inlineData: {
          mimeType,
          data: fs.readFileSync(abs).toString('base64')
        }
      });
    }
  }
  parts.push({ text: prompt });

  let lastErr = null;
  for (const model of IMAGE_MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const payload = {
      contents: [{ parts }],
      generationConfig: { responseModalities: ['IMAGE'] }
    };
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY },
          body: JSON.stringify(payload)
        });
        if (!res.ok) {
          const txt = await res.text();
          if ((res.status === 429 || res.status >= 500) && attempt < 3) {
            await sleep(1500 * attempt);
            continue;
          }
          throw new Error(`${model} HTTP ${res.status}: ${txt.slice(0, 200)}`);
        }
        const data = await res.json();
        const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
        if (!part) throw new Error(`${model} returned no image`);
        return {
          buffer: Buffer.from(part.inlineData.data, 'base64'),
          mimeType: part.inlineData.mimeType || 'image/png'
        };
      } catch (err) {
        lastErr = err;
        if (attempt < 3) await sleep(1200 * attempt);
      }
    }
  }
  throw lastErr;
}

function saveCroppedJpg(buffer, outPath, width, height) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const tmpFile = `${outPath}.tmp.bin`;
  fs.writeFileSync(tmpFile, buffer);
  const q = width >= 800 ? '3' : '4';
  try {
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-v',
        'error',
        '-i',
        tmpFile,
        '-vf',
        `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}`,
        '-q:v',
        q,
        outPath
      ],
      { stdio: 'inherit' }
    );
  } finally {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
}

async function main() {
  const forceIds = new Set(
    process.argv
      .filter((a) => a.startsWith('--force='))
      .flatMap((a) => a.slice('--force='.length).split(','))
      .filter(Boolean)
  );

  fs.mkdirSync(path.join(ROOT_DIR, 'images', 'hub'), { recursive: true });
  fs.mkdirSync(path.join(ROOT_DIR, 'images', 'de', 'p3'), { recursive: true });

  let idx = 0;
  let generated = 0;
  let skipped = 0;
  const failures = [];
  const CONCURRENCY = 6;

  async function worker() {
    while (idx < ALL_TARGETS.length) {
      const item = ALL_TARGETS[idx++];
      const outPath = path.join(ROOT_DIR, item.outRel);
      if (!forceIds.has(item.id) && fs.existsSync(outPath) && fs.statSync(outPath).size > 5000) {
        skipped++;
        continue;
      }
      try {
        const { buffer } = await generateImageBuffer(item.prompt, item.refImages || []);
        saveCroppedJpg(buffer, outPath, item.width, item.height);
        const bytes = fs.statSync(outPath).size;
        generated++;
        console.log(`  🍌 [${generated + skipped}/${ALL_TARGETS.length}] ${item.outRel} (${bytes} B)`);
      } catch (err) {
        failures.push({ id: item.id, outRel: item.outRel, error: err.message });
        console.error(`  ❌ Failed ${item.outRel}: ${err.message}`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  console.log(`✅ German P3 NanoBanana images done: ${generated} generated, ${skipped} skipped, ${failures.length} failed.`);
  if (failures.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('❌ German P3 image generation error:', err);
  process.exit(1);
});
