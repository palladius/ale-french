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

const P3_REDIRECTS = [
  ['silben', 'silben'],
  ['abc', 'abc'],
  ['satzarten', 'satzarten'],
  ['ein-eine', 'artikel-cases'],
  ['adjektive', 'adjektive'],
  ['rechtschreiben', 'rechtschreiben'],
  ['lesetraining', 'lesetraining']
];

test('1. german-p3.html mounts unified <puffin-header> & <puffin-footer> (0 white headers) and loads german-p3-data.js', () => {
  const filePath = path.join(ROOT_DIR, 'german-p3.html');
  assert.ok(fs.existsSync(filePath), 'german-p3.html must exist');
  const html = fs.readFileSync(filePath, 'utf8');
  assert.match(html, /<puffin-header\s+mode="subpage"\s+lang="de"\s+page="german-p3\.html"/, 'must mount <puffin-header> for german-p3.html');
  assert.match(html, /<puffin-footer\b/, 'must mount <puffin-footer>');
  assert.match(html, /src="src\/puffin-header\.js\?v=4"/, 'must load src/puffin-header.js?v=4');
  assert.match(html, /src="src\/puffin-footer\.js"/, 'must load src/puffin-footer.js');
  assert.match(html, /src="german-p3-data\.js"/, 'must load german-p3-data.js');
  assert.doesNotMatch(html, /<header[\s>]/i, 'must NOT have hand-coded <header>');
  assert.doesNotMatch(html, /<footer[\s>]/i, 'must NOT have hand-coded <footer>');
});

test('2. german-p3.html implements 7-stage Quest map, localStorage badges/stars, and PuffinLogin rich telemetry', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'german-p3.html'), 'utf8');
  for (const stage of ['silben', 'abc', 'satzarten', 'artikel-cases', 'adjektive', 'rechtschreiben', 'lesetraining']) {
    assert.ok(html.includes(stage), `german-p3.html must wire stage "${stage}"`);
  }
  assert.match(html, /puffin_de_p3_quest_v1/, 'must persist Quest completion badges/stars in localStorage');
  assert.match(html, /PuffinLogin\.submitScore/, 'must submit exam score to PuffinLogin');
  assert.match(html, /right_answers/, 'must send right_answers in PuffinLogin extra telemetry');
  assert.match(html, /wrong_answers/, 'must send wrong_answers in PuffinLogin extra telemetry');
});

test('3. german-p3.html implements Ex 2.1 A-Z helper -30% penalty, Ex 2.3 3:4 portrait cards in 4 slots + Pointer DnD + confirm button', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'german-p3.html'), 'utf8');
  // Ex 2.1 A-Z helper -30% penalty
  assert.match(html, /-30%|0\.7/, 'Ex 2.1 must apply -30% penalty when A-Z helper is used in Exam mode');
  // Ex 2.3 3:4 portrait cards side-by-side in 4 slots
  assert.match(html, /aspect-ratio:\s*3\s*\/\s*4/, 'Ex 2.3 portrait cards must use 3:4 aspect ratio');
  assert.match(html, /grid-template-columns:\s*repeat\(4,\s*1fr\)/, 'Ex 2.3 must lay out 4 portrait slots side-by-side');
  // Touch + Mouse Pointer Events drag-and-drop swap + explicit verify button
  assert.match(html, /pointerdown/, 'must support Pointer Events drag-and-drop for touch & mouse');
  assert.match(html, /pointerup/, 'must handle pointerup for drag-and-drop swap');
  assert.match(html, /Sì, sono convinto!|Verifica/, 'must include explicit "Sì, sono convinto! / Verifica" confirmation button');
});

test('4. german-p3.html implements Green ✓ / Red ✗ + Ale/Seby head-nod (YES) & head-shake (NO) reactions, Ex 3.3 Sentence Builder, neutral grey das, and audio/de/p3/ playback', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'german-p3.html'), 'utf8');
  assert.match(html, /headNodYes/, 'must define vertical head-nod animation for YES');
  assert.match(html, /headShakeNo/, 'must define horizontal head-shake animation for NO');
  assert.match(html, /images\/avatar-ale\.png/, 'must use Ale avatar for feedback reaction');
  assert.match(html, /images\/avatar-seby\.png/, 'must use Seby avatar for feedback reaction');
  assert.ok(html.includes('✓') && html.includes('✗'), 'must render colorful Green ✓ and Red ✗ icons');
  // Ex 3.3 Sentence Builder punctuation
  assert.match(html, /sentence-builder|buildSentence|renderSentenceBuilder/i, 'must implement Ex 3.3 Sentence Builder');
  // Neutral grey das (#475569 / #e2e8f0)
  assert.ok(html.includes('#475569') && html.includes('#e2e8f0'), 'must style das (Neutrum) in neutral grey (#475569 / #e2e8f0)');
  // Static audio/de/p3/ playback
  assert.match(html, /audio\/de\/p3\//, 'must play static gemini-3.8-flash-tts MP3s from audio/de/p3/');
});

test('5. index.html DE Hub adds Deutschprofi P3 Quest card and src/puffin-header.js adds Quest P3 DE nav tab + breadcrumb', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  assert.match(indexHtml, /de-p3-quest/, 'index.html DE Hub must include de-p3-quest card');
  assert.match(indexHtml, /Deutschprofi P3 Quest/, 'index.html DE Hub must display Deutschprofi P3 Quest title');
  assert.match(indexHtml, /german-p3\.html/, 'index.html DE Hub card must link to german-p3.html');
  assert.match(indexHtml, /CONTEXTUAL_NAV\s*=\s*\{[\s\S]*?de:\s*\[[\s\S]*?Quest P3/, 'index.html CONTEXTUAL_NAV.de must include Quest P3 tab');

  const { buildHeaderHTML, detectLangFromLocation, buildBreadcrumbsForPage } = require(path.join(ROOT_DIR, 'src', 'puffin-header.js'));
  assert.equal(detectLangFromLocation('/german-p3.html', ''), 'de', 'detectLangFromLocation must detect german-p3.html as de');

  const heroDe = buildHeaderHTML({ mode: 'hero', lang: 'de', page: 'index.html' });
  assert.ok(heroDe.includes('german-p3.html'), 'DE hero nav must link to german-p3.html');
  assert.ok(heroDe.includes('Quest P3'), 'DE hero nav must show Quest P3 label');

  const subDe = buildHeaderHTML({ mode: 'subpage', lang: 'de', page: 'german-p3.html' });
  assert.ok(subDe.includes('german-p3.html'), 'DE subpage nav must include Quest P3 link');
  assert.ok(subDe.includes('Quest P3'), 'DE subpage nav must show Quest P3 label');

  const crumbs = buildBreadcrumbsForPage('german-p3.html', '?tab=silben');
  assert.ok(crumbs.some((c) => /Quest P3|Deutschprofi/i.test(c.label)), 'Breadcrumbs for german-p3.html must include Quest P3');
  assert.ok(crumbs.some((c) => /Silben/i.test(c.label)), 'Breadcrumbs for german-p3.html?tab=silben must include Silben');
});

test('6. All 7 P3 Quest redirect routes exist under german/<slug>/index.html', () => {
  for (const [slug, tab] of P3_REDIRECTS) {
    const routeFile = path.join(ROOT_DIR, 'german', slug, 'index.html');
    assert.ok(fs.existsSync(routeFile), `Redirect route german/${slug}/index.html must exist`);
    const html = fs.readFileSync(routeFile, 'utf8');
    assert.ok(html.includes(`german-p3.html?tab=${tab}`), `german/${slug}/index.html must redirect to german-p3.html?tab=${tab}`);
  }
});
