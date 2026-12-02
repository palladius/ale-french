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

const GERMAN_DATA = require('../german-data.js');

test('1. index.html is the Cartoon Kids Hub with Hero Language Banner, 4:3 NanoBanana cards, and Scopri vs Esame per-card split (no bulky mode-strip)', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const headerJs = fs.readFileSync(path.join(ROOT_DIR, 'src', 'puffin-header.js'), 'utf8');
  assert.ok(html.includes('<puffin-header mode="hero">') && headerJs.includes('id="heroBanner"'), 'index.html must include clickable Hero Banner via puffin-header');
  assert.doesNotMatch(html, /<section\s+class="mode-strip"/, 'index.html must NOT render the redundant bulky .mode-strip sub-header');
  assert.ok(html.includes('card-btn play') && html.includes('card-btn exam'), 'Each Hub card must keep its own Scopri & Esame buttons');
  assert.ok(html.includes('aspect-ratio: 4 / 3'), 'Hub cards must use uniform 4:3 aspect ratio');
  assert.ok(html.includes('verbes.html'), 'French Verbs card must link to verbes.html');
  assert.ok(html.includes('german.html?level=1'), 'German Articles card must link to german.html?level=1');
  assert.ok(html.includes('ale-lang-switch'), 'index.html must listen to top-left FR/DE slider switches');

  const expectedHubImages = [
    'fr-numbers.jpg', 'fr-articles.jpg', 'fr-verbs.jpg', 'fr-objects.jpg', 'fr-colors.jpg',
    'de-articles.jpg', 'de-plurals.jpg', 'de-categories.jpg', 'de-sounds.jpg', 'de-keyboard.jpg'
  ];
  for (const img of expectedHubImages) {
    const p = path.join(ROOT_DIR, 'images', 'hub', img);
    assert.ok(fs.existsSync(p), `Missing NanoBanana hub card image: images/hub/${img}`);
    assert.ok(fs.statSync(p).size > 5000, `Hub card image images/hub/${img} is unexpectedly small`);
  }
});

test('2. home.html is a synonym for index.html and Google-style /lang/*, /l/*, /french/*, /german/* routes exist', () => {
  const homeHtml = fs.readFileSync(path.join(ROOT_DIR, 'home.html'), 'utf8');
  assert.ok(homeHtml.includes('index.html'), 'home.html must redirect to index.html');

  const requiredRoutes = [
    'lang/fr/index.html',
    'lang/de/index.html',
    'l/fr/index.html',
    'l/de/index.html',
    'l/french/index.html',
    'l/german/index.html',
    'french/index.html',
    'french/verbes/index.html',
    'french/cards/index.html',
    'french/quiz/index.html',
    'french/seby/index.html',
    'german/index.html',
    'german/der-die-das/index.html',
    'german/plurals/index.html',
    'german/categories/index.html',
    'german/sounds/index.html',
    'german/keyboard/index.html'
  ];

  for (const rel of requiredRoutes) {
    const full = path.join(ROOT_DIR, rel);
    assert.ok(fs.existsSync(full), `Missing clean taxonomy route: ${rel}`);
  }
});

test('3. Every sub-page provides a 1-tap Home link back to the Cartoon Hub and das (Neutrum) is boring grey', () => {
  const { buildHeaderHTML } = require('../src/puffin-header.js');
  for (const page of ['verbes.html', 'cards.html', 'grid.html', 'quiz.html', 'seby.html']) {
    const html = fs.readFileSync(path.join(ROOT_DIR, page), 'utf8');
    assert.ok(html.includes('<puffin-header'), `${page} must mount <puffin-header>`);
    const rendered = buildHeaderHTML({ mode: 'subpage', lang: 'fr', page });
    assert.ok(rendered.includes('href="index.html?lang=fr"'), `${page} header must include Home link to index.html?lang=fr`);
    assert.ok(rendered.includes('href="verbes.html"'), `${page} header must link Coniugazioni to verbes.html`);
  }

  const germanHtml = fs.readFileSync(path.join(ROOT_DIR, 'german.html'), 'utf8');
  assert.ok(germanHtml.includes('<puffin-header'), 'german.html must mount <puffin-header>');
  assert.ok(buildHeaderHTML({ mode: 'subpage', lang: 'de', page: 'german.html' }).includes('href="index.html?lang=de"'), 'german.html header must include Home link to index.html?lang=de');
  assert.equal(GERMAN_DATA.GERMAN_ARTICLES.das.color, '#475569', 'das (Neutrum) must be neutral grey (#475569)');
  assert.equal(GERMAN_DATA.GERMAN_ARTICLES.das.bg, '#e2e8f0', 'das (Neutrum) background must be neutral grey (#e2e8f0)');
});

test('4. TDD: FR/DE/IT top-left slider routing never kicks user off active language page and routes cleanly between languages', () => {
  const { resolveLangSwitchTarget } = require('../profile-switcher.js');
  assert.equal(typeof resolveLangSwitchTarget, 'function', 'profile-switcher.js must export resolveLangSwitchTarget');

  // Staying on same language subpage must be a no-op (null) — NEVER kick user out!
  assert.equal(resolveLangSwitchTarget('/german.html', '', 'de'), null);
  assert.equal(resolveLangSwitchTarget('/seby.html', '', 'fr'), null);
  assert.equal(resolveLangSwitchTarget('/verbes.html', '', 'fr'), null);
  assert.equal(resolveLangSwitchTarget('/cards.html', '', 'fr'), null);
  assert.equal(resolveLangSwitchTarget('/italian.html', '', 'it'), null);

  // Switching to a different language from a subpage routes to that language Hub
  assert.equal(resolveLangSwitchTarget('/seby.html', '', 'de'), 'index.html?lang=de');
  assert.equal(resolveLangSwitchTarget('/german.html', '', 'fr'), 'index.html?lang=fr');
  assert.equal(resolveLangSwitchTarget('/german.html', '', 'it'), 'index.html?lang=it');

  // On Home (index.html / /), switching returns 'in-place' so Home updates without reload
  assert.equal(resolveLangSwitchTarget('/index.html', '?lang=fr', 'de'), 'in-place');
  assert.equal(resolveLangSwitchTarget('/', '', 'de'), 'in-place');
  assert.equal(resolveLangSwitchTarget('/index.html', '?lang=de', 'de'), null);
});

test('5. TDD: seby.html only submits PuffinLogin score at round completion (never on every single number/question!)', () => {
  const sebyHtml = fs.readFileSync(path.join(ROOT_DIR, 'seby.html'), 'utf8');
  const calls = [...sebyHtml.matchAll(/submitPuffinScore\s*\(/g)];
  // Only 1 definition + 1 end-of-round call (never 6 per-question calls!)
  assert.ok(
    calls.length <= 2,
    `Expected submitPuffinScore to be called only once at round end (<=2 total occurrences incl. def), found ${calls.length}`
  );
});

test('6. TDD: index.html uses Slinguazzo branding and preserves monochrome SVG contextual nav-tabs in header', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const { buildHeaderHTML } = require('../src/puffin-header.js');
  assert.ok(html.includes('Slinguazzo'), 'index.html must use inclusive Slinguazzo branding');
  assert.ok(buildHeaderHTML({ mode: 'hero', lang: 'fr', page: 'index.html' }).includes('class="nav-tabs"'), 'index.html hero header must keep the contextual monochrome SVG nav-tabs');
});

test('7. TDD: Slinguazzo Mimic Veo 3.1 hover/click mascot exists (>10KB) and is mounted in puffin-header.js between FR|DE|IT slider and Slinguazzo title', () => {
  const videoPath = path.join(ROOT_DIR, 'images', 'hub', 'slinguazzo-chest-loop.mp4');
  assert.ok(fs.existsSync(videoPath), 'Missing Veo 3.1 loop video: images/hub/slinguazzo-chest-loop.mp4');
  assert.ok(fs.statSync(videoPath).size > 10000, 'slinguazzo-chest-loop.mp4 must be > 10KB');

  const { buildHeaderHTML } = require('../src/puffin-header.js');
  for (const cfg of [{ mode: 'hero', lang: 'de', page: 'index.html' }, { mode: 'subpage', lang: 'fr', page: 'cards.html' }]) {
    const hdr = buildHeaderHTML(cfg);
    const sliderIdx = hdr.indexOf('id="lang-slider-control"');
    const mimicIdx = hdr.indexOf('class="slinguazzo-header-mimic"');
    const titleIdx = hdr.indexOf('id="headerTitle"');
    assert.ok(sliderIdx > 0 && mimicIdx > sliderIdx && titleIdx > mimicIdx, `${cfg.page} must place .slinguazzo-header-mimic directly between #lang-slider-control and #headerTitle`);
    assert.ok(hdr.includes('images/hub/slinguazzo-chest-closed.jpg'), 'Header mimic must include closed chest image');
    assert.ok(hdr.includes('images/hub/slinguazzo-chest-tongue.jpg'), 'Header mimic must include tongue chest image');
    assert.ok(hdr.includes('images/hub/slinguazzo-chest-loop.mp4'), 'Header mimic must include Veo 3.1 loop video');
  }
});
