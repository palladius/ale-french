import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

test('1. critic-fr P0 #2: seby.html syncs active tab on init, supports ?cat=objets and ?mode=study|game', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'seby.html'), 'utf8');
  assert.doesNotMatch(html, /class="cat-btn active"\s+id="cat-salutations"/, 'cat-salutations must not hardcode .active while default category is nombres');
  assert.match(html, /class="cat-btn active"\s+id="cat-nombres"/, 'cat-nombres should be the default active tab');
  assert.match(html, /\['salutations',\s*'nombres',\s*'couleurs',\s*'objets',\s*'quiz'\]/, 'seby.html ?cat= whitelist must include objets');
  assert.match(html, /params\.get\('mode'\)/, 'seby.html must honor ?mode=study|game from URL');
});

test('2. critic-fr P0 #3 & P1 #7: quiz.html honors ?cat=verbs|objects|all, syncs player with PuffinLogin, no empty src="" on quiz-img', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'quiz.html'), 'utf8');
  assert.match(html, /params\.get\('cat'\)|searchParams\.get\('cat'\)/, 'quiz.html must honor ?cat=verbs|objects|all');
  assert.doesNotMatch(html, /id="quiz-img"[^>]*\bsrc=""/, 'quiz-img must not have broken empty src="" attribute');
  assert.match(html, /syncQuizPlayerFromProfile/, 'quiz.html must sync setup player chip with active PuffinLogin/profile user');
});

test('3. critic-fr P0 #3: verbes.html honors ?mode=quiz|exam from URL', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'verbes.html'), 'utf8');
  assert.match(html, /searchParams\.get\('mode'\)|params\.get\('mode'\)/, 'verbes.html must honor ?mode=quiz|exam');
});

test('4. critic-fr P1 #6: grid.html honors ?filter=objects and brings matching items to top / filters view', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'grid.html'), 'utf8');
  assert.match(html, /searchParams\.get\('filter'\)|params\.get\('filter'\)/, 'grid.html must honor ?filter=objects');
  assert.match(html, /activeGridFilter/, 'grid.html must track activeGridFilter so Solo Oggetti actually shows objects first/only');
});

test('5. critic-fr P2 #8: cards.html includes a visible audio hint button on card-front', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'cards.html'), 'utf8');
  const frontStart = html.indexOf('class="card-face card-front"');
  const backStart = html.indexOf('class="card-face card-back"');
  assert.ok(frontStart > 0 && backStart > frontStart, 'cards.html must have card-front before card-back');
  const frontSection = html.slice(frontStart, backStart);
  assert.match(frontSection, /playFrontAudio|playFrenchAudio|card-front-audio/, 'card-front must include an audio hint button');
});

test('6. critic-de P0 #2: german.html Level 5 submitAnswer guards against double-submit and cancels pending advance timers', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'german.html'), 'utf8');
  const l5Start = html.indexOf('function submitAnswer()');
  const l5End = html.indexOf('function selectLevel(', l5Start);
  const l5Code = html.slice(l5Start, l5End);
  assert.match(l5Code, /if\s*\(\s*answered\s*\)\s*return/, 'Level 5 submitAnswer must guard against double-submit');
  assert.match(html, /scheduleAdvance\s*\(|clearAdvanceTimer\s*\(/, 'german.html must cancel pending advance timers on exit/switch');
});

test('7. critic-de P0 #3: german.html Level 2 (Categorie) and Level 4 (Laute) include visible 🔊 Ascolta audio buttons', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'german.html'), 'utf8');
  const l2Start = html.indexOf('function renderLevel2(');
  const l2End = html.indexOf('function renderLevel3(', l2Start);
  const l2Code = html.slice(l2Start, l2End);
  assert.match(l2Code, /id="btnHearL2"[^>]*>🔊/, 'Level 2 Categorie must render a visible 🔊 Ascolta button');

  const l4Start = html.indexOf('function renderLevel4(');
  const l4End = html.indexOf('function renderLevel5(', l4Start);
  const l4Code = html.slice(l4Start, l4End);
  assert.match(l4Code, /id="btnHearL4"[^>]*>🔊/, 'Level 4 Laute (Sounds exam) must render a visible 🔊 Ascolta button');
});

test('8. critic-de P1 #4, #5 & P2 #8: german.html hides breadcrumbs in exam-focus-mode, updates breadcrumb on selectLevel, honors ?filter=, and syncs gate pool count', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'german.html'), 'utf8');
  assert.match(html, /body\.exam-focus-mode\s+[^{]*\.puffin-breadcrumbs/s, 'exam-focus-mode must hide .puffin-breadcrumbs');
  assert.match(html, /updateGermanBreadcrumb\s*\(/, 'selectLevel must update breadcrumb text dynamically');
  assert.match(html, /urlParams\.get\('filter'\)|params\.get\('filter'\)|searchParams\.get\('filter'\)/, 'german.html must honor ?filter=1|2|3 from URL');
  const prepStart = html.indexOf('function prepareDeckForLevel(');
  const prepEnd = html.indexOf('function advanceExamOrNext(', prepStart);
  const prepCode = html.slice(prepStart, prepEnd);
  assert.doesNotMatch(prepCode, /if\s*\(\s*state\.level\s*===\s*4\s*\)\s*\{[^}]*GERMAN_NOUNS\.filter/s, 'Level 4 deck must use filtered nouns matching launch gate count');
});
