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

const HUB_CARDS = [
  'images/hub/de-p3-quest.jpg',
  'images/hub/de-p3-silben.jpg',
  'images/hub/de-p3-abc.jpg',
  'images/hub/de-p3-satzarten.jpg',
  'images/hub/de-p3-cases.jpg',
  'images/hub/de-p3-adjektive.jpg',
  'images/hub/de-p3-rechtschreiben.jpg',
  'images/hub/de-p3-lesetraining.jpg'
];

const HERO_SCENES = [
  'images/de/p3/schnabeltier-win.jpg',
  'images/de/p3/autumn-scene.jpg'
];

const P3_ILLUSTRATIONS = [
  // Silben (6 missing — Loewe, Eule, Hai reused from images/de/)
  'images/de/p3/korb.jpg',
  'images/de/p3/zitrone.jpg',
  'images/de/p3/kaenguru.jpg',
  'images/de/p3/moehre.jpg',
  'images/de/p3/pirat.jpg',
  'images/de/p3/eimer.jpg',
  // Artikel & Faelle (17 new PDF nouns)
  'images/de/p3/planet.jpg',
  'images/de/p3/kanne.jpg',
  'images/de/p3/nudel.jpg',
  'images/de/p3/tee.jpg',
  'images/de/p3/butter.jpg',
  'images/de/p3/salz.jpg',
  'images/de/p3/maerchen.jpg',
  'images/de/p3/lupe.jpg',
  'images/de/p3/pause.jpg',
  'images/de/p3/wald.jpg',
  'images/de/p3/schiff.jpg',
  'images/de/p3/anker.jpg',
  'images/de/p3/schule.jpg',
  'images/de/p3/monster.jpg',
  'images/de/p3/hut.jpg',
  'images/de/p3/ohr.jpg',
  'images/de/p3/rakete.jpg',
  // Adjektive (12 PDF adjectives)
  'images/de/p3/wild.jpg',
  'images/de/p3/witzig.jpg',
  'images/de/p3/kalt.jpg',
  'images/de/p3/sauer.jpg',
  'images/de/p3/langsam.jpg',
  'images/de/p3/schnell.jpg',
  'images/de/p3/reif.jpg',
  'images/de/p3/nass.jpg',
  'images/de/p3/warm.jpg',
  'images/de/p3/froehlich.jpg',
  'images/de/p3/rund.jpg',
  'images/de/p3/bunt.jpg',
  // Rechtschreiben (18 missing — Spinne, Stern, Bleistift, Stuhl, Biene, Ampel, Kaefer, Fenster reused)
  'images/de/p3/pantoffeln.jpg',
  'images/de/p3/gespenst.jpg',
  'images/de/p3/storch.jpg',
  'images/de/p3/spitzer.jpg',
  'images/de/p3/spritze.jpg',
  'images/de/p3/spaten.jpg',
  'images/de/p3/spiegel.jpg',
  'images/de/p3/specht.jpg',
  'images/de/p3/ziege.jpg',
  'images/de/p3/sieb.jpg',
  'images/de/p3/knie.jpg',
  'images/de/p3/brief.jpg',
  'images/de/p3/sieben.jpg',
  'images/de/p3/stiefel.jpg',
  'images/de/p3/fliege.jpg',
  'images/de/p3/laufen.jpg',
  'images/de/p3/gabel.jpg',
  'images/de/p3/malen.jpg'
];

const REUSED_ASSETS = [
  'images/de/der-loewe.jpg',
  'images/de/die-eule.jpg',
  'images/de/der-hai.jpg',
  'images/de/die-katze.jpg',
  'images/de/das-auto.jpg',
  'images/de/der-fuchs.jpg',
  'images/de/die-spinne.jpg',
  'images/de/der-stern.jpg',
  'images/de/die-biene.jpg',
  'images/de/die-ampel.jpg',
  'images/de/der-kaefer.jpg',
  'images/de/der-apfel.jpg',
  'images/de/der-lehrer.jpg',
  'images/un-crayon.jpg',
  'images/une-chaise.jpg',
  'images/une-fenetre.jpg'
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

function collectImgPaths(node, acc = new Set()) {
  if (!node || typeof node !== 'object') return acc;
  if (Array.isArray(node)) {
    for (const item of node) collectImgPaths(item, acc);
    return acc;
  }
  for (const [, v] of Object.entries(node)) {
    if (typeof v === 'string' && v.startsWith('images/')) {
      acc.add(v);
    } else if (v && typeof v === 'object') {
      collectImgPaths(v, acc);
    }
  }
  return acc;
}

test('1. Generator script scripts/generate-german-p3-images.mjs exists and is idempotent', () => {
  const scriptPath = path.join(ROOT_DIR, 'scripts', 'generate-german-p3-images.mjs');
  assert.ok(fs.existsSync(scriptPath), 'scripts/generate-german-p3-images.mjs must exist');
  const src = fs.readFileSync(scriptPath, 'utf8');
  assert.match(src, /size\s*>\s*5000/, 'Generator must skip existing images > 5000 bytes');
  assert.match(src, /gemini-2\.5-flash-image/, 'Generator must use NanoBanana Gemini image pipeline');
});

test('2. All 8 Hub & Stage cards (images/hub/de-p3-*.jpg) exist and are valid JPEGs > 5KB', () => {
  for (const rel of HUB_CARDS) {
    assertValidJpeg(rel, 5000);
  }
});

test('3. Both Hero Lesson Scenes (schnabeltier-win.jpg & autumn-scene.jpg) exist and are rich JPEGs > 15KB', () => {
  for (const rel of HERO_SCENES) {
    assertValidJpeg(rel, 15000);
  }
});

test('4. All 53 P3 lesson illustrations (images/de/p3/*.jpg) exist and are valid JPEGs > 5KB', () => {
  for (const rel of P3_ILLUSTRATIONS) {
    assertValidJpeg(rel, 5000);
  }
});

test('5. All reused existing assets exist on disk and are > 5KB', () => {
  for (const rel of REUSED_ASSETS) {
    assertValidJpeg(rel, 5000);
  }
});

test('6. Every image referenced in german-p3-data.js (if present) exists on disk > 5KB', () => {
  const dataPath = path.join(ROOT_DIR, 'german-p3-data.js');
  if (!fs.existsSync(dataPath)) return;
  const data = require(dataPath);
  const paths = collectImgPaths(data);
  assert.ok(paths.size > 0, 'german-p3-data.js should reference image paths');
  for (const rel of paths) {
    assertValidJpeg(rel, 5000);
  }
});
