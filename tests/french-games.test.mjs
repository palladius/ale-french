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

test('1. GHI #4: seby.html Couleurs & Formes game hides French/Italian answer labels before answering (anti-spoiler)', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'seby.html'), 'utf8');
  const start = html.indexOf('function initCouleursRound()');
  const end = html.indexOf('function checkCouleurAnswer(');
  assert.ok(start > 0 && end > start, 'initCouleursRound must exist in seby.html');
  const fnBody = html.slice(start, end);

  assert.doesNotMatch(fnBody, /<div style="font-size: 1\.25rem;">\$\{opt\.fr\}<\/div>/, 'Couleurs option buttons must NOT print visible ${opt.fr} before answering');
  assert.doesNotMatch(fnBody, /<div style="font-size: 0\.85rem[^>]*>\$\{opt\.it\}<\/div>/, 'Couleurs option buttons must NOT print visible ${opt.it} before answering');
  assert.match(fnBody, /couleur-swatch-btn|background:\s*\$\{opt\.hex\}/, 'Couleurs option buttons must render vivid visual color swatches');
});

test('2. GHI #6: liste-courses-data.js exports >=28 unique French words across 4 categories including all 6 homework items', () => {
  const dataPath = path.join(ROOT_DIR, 'liste-courses-data.js');
  assert.ok(fs.existsSync(dataPath), 'liste-courses-data.js must exist');
  const data = require(dataPath);

  assert.ok(Array.isArray(data.CATEGORIES) && data.CATEGORIES.length === 4, 'Must export 4 thematic categories');
  assert.ok(Array.isArray(data.WORDS) && data.WORDS.length >= 28, `Must export >= 28 words (found ${data.WORDS?.length})`);
  assert.equal(typeof data.phraseToSlug, 'function', 'Must export phraseToSlug');
  assert.equal(typeof data.getAudioPath, 'function', 'Must export getAudioPath');

  const fulls = new Set(data.WORDS.map((w) => w.full.toLowerCase()));
  assert.equal(fulls.size, data.WORDS.length, 'All words in liste-courses-data.js must be unique');

  // All 6 exact homework shopping-list items from assets/homework/liste-courses-sample.jpg
  for (const hw of ['le poulet', 'les frites', 'la fraise', 'la pomme de terre', 'le steak', 'le gâteau']) {
    assert.ok(fulls.has(hw), `Missing homework shopping-list item: ${hw}`);
  }

  // Validate every item structure & missingIndices
  for (const w of data.WORDS) {
    assert.ok(w.full && w.word && w.it && w.emoji && w.category && w.audioSlug, `Incomplete item: ${JSON.stringify(w)}`);
    assert.ok(Array.isArray(w.missingIndices) && w.missingIndices.length >= 2, `${w.full} must have >= 2 missingIndices`);
    for (const idx of w.missingIndices) {
      assert.ok(idx >= 0 && idx < w.full.length, `Invalid missingIndex ${idx} for "${w.full}"`);
      assert.notEqual(w.full[idx], ' ', `missingIndex ${idx} for "${w.full}" must not target a space`);
      assert.notEqual(w.full[idx], "'", `missingIndex ${idx} for "${w.full}" must not target an apostrophe`);
    }
  }
});

test('3. GHI #6: liste-courses.html mounts unified header/footer, keyboard auto-advance, accent keys, audio/fr-games/, and fixed 10-Q Exam Mode', () => {
  const htmlPath = path.join(ROOT_DIR, 'liste-courses.html');
  assert.ok(fs.existsSync(htmlPath), 'liste-courses.html must exist');
  const html = fs.readFileSync(htmlPath, 'utf8');

  assert.match(html, /<puffin-header\s+mode="subpage"[^>]*page="liste-courses\.html"/, 'must mount unified <puffin-header>');
  assert.match(html, /<puffin-footer\s+lang="fr"/, 'must mount <puffin-footer lang="fr">');
  assert.match(html, /src="src\/puffin-header\.js\?v=[0-9a-z]+"/, 'must load src/puffin-header.js?v=5');
  assert.match(html, /src="liste-courses-data\.js(?:\?v=[0-9a-z]+)?"/, 'must load liste-courses-data.js');
  assert.doesNotMatch(html, /<header[\s>]/i, 'must NOT hand-code <header>');
  assert.doesNotMatch(html, /<footer[\s>]/i, 'must NOT hand-code <footer>');

  // Keyboard UX: auto-focus, auto-advance, Backspace, French accent keys
  assert.match(html, /\.focus\(\)/, 'must auto-focus first blank input');
  assert.match(html, /Backspace/, 'must handle Backspace stepping back');
  for (const acc of ['é', 'è', 'ê', 'à', 'â', 'ç', 'ô', 'û']) {
    assert.ok(html.includes(acc), `must include French accent helper key: ${acc}`);
  }
  assert.match(html, /audio\/fr-games\//, 'must play native audio/fr-games/ MP3s');

  // Fixed 10-question Exam Mode + telemetry
  assert.match(html, /EXAM_LEN\s*=\s*10/, 'must enforce fixed 10-question Exam Mode');
  assert.match(html, /Domanda \$\{/, 'must show fixed Domanda X / 10 HUD');
  assert.match(html, /Esame Completato/, 'must render Esame Completato Medal screen');
  assert.match(html, /play_id:/, 'must include play_id in PuffinLogin.submitScore extra');
  assert.match(html, /is_bot:/, 'must include is_bot in PuffinLogin.submitScore extra');
  assert.match(html, /window\.__SLINGUAZZO_LAST_EXAM/, 'must expose window.__SLINGUAZZO_LAST_EXAM');
});

test('4. Hub (index.html), Header breadcrumbs (src/puffin-header.js), and /french/courses/ redirect route are wired', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  assert.match(indexHtml, /mots-caches\.html/, 'index.html FR Hub must link mots-caches.html');
  assert.match(indexHtml, /images\/hub\/fr-mots-caches\.jpg/, 'index.html FR Hub must use images/hub/fr-mots-caches.jpg');
  assert.match(indexHtml, /liste-courses\.html/, 'index.html FR Hub must link liste-courses.html');
  assert.match(indexHtml, /images\/hub\/fr-courses\.jpg/, 'index.html FR Hub must use images/hub/fr-courses.jpg');
  assert.match(indexHtml, /id:\s*'fr-courses'[\s\S]{0,250}requiresKeyboard:\s*true/, 'La Liste des Courses card must set requiresKeyboard: true');

  const { buildBreadcrumbsForPage } = require(path.join(ROOT_DIR, 'src', 'puffin-header.js'));
  const mcCrumbs = buildBreadcrumbsForPage('mots-caches.html', '');
  assert.ok(mcCrumbs.some((c) => /Mots Cachés/i.test(c.label)), 'puffin-header.js must render breadcrumbs for mots-caches.html');
  const lcCrumbs = buildBreadcrumbsForPage('liste-courses.html', '');
  assert.ok(lcCrumbs.some((c) => /Liste des Courses/i.test(c.label)), 'puffin-header.js must render breadcrumbs for liste-courses.html');

  const routeFile = path.join(ROOT_DIR, 'french', 'courses', 'index.html');
  assert.ok(fs.existsSync(routeFile), 'french/courses/index.html redirect route must exist');
  assert.ok(fs.readFileSync(routeFile, 'utf8').includes('liste-courses.html'), 'french/courses/index.html must redirect to liste-courses.html');
});
