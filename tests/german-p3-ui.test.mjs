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
  assert.match(html, /src="src\/puffin-header\.js\?v=[0-9a-z]+"/, 'must load src/puffin-header.js?v=5');
  assert.match(html, /src="src\/puffin-footer\.js(?:\?v=[0-9a-z]+)?"/, 'must load src/puffin-footer.js');
  assert.match(html, /src="german-p3-data\.js(?:\?v=[0-9a-z]+)?"/, 'must load german-p3-data.js');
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

test('5. index.html DE Hub hides Quest P3 card/tab for now, and src/puffin-header.js detects german-p3.html as de with breadcrumbs', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  assert.doesNotMatch(indexHtml, /id:\s*'de-p3-quest'/, 'index.html DE Hub must hide Deutschprofi P3 Quest card for now');
  assert.doesNotMatch(indexHtml, /CONTEXTUAL_NAV\s*=\s*\{[\s\S]*?de:\s*\[[\s\S]*?Quest P3/, 'index.html CONTEXTUAL_NAV.de must hide Quest P3 tab for now');

  const { buildHeaderHTML, detectLangFromLocation, buildBreadcrumbsForPage } = require(path.join(ROOT_DIR, 'src', 'puffin-header.js'));
  assert.equal(detectLangFromLocation('/german-p3.html', ''), 'de', 'detectLangFromLocation must detect german-p3.html as de');

  const heroDe = buildHeaderHTML({ mode: 'hero', lang: 'de', page: 'index.html' });
  assert.ok(!heroDe.includes('Quest P3'), 'DE hero nav must hide Quest P3 tab for now');

  const subDe = buildHeaderHTML({ mode: 'subpage', lang: 'de', page: 'german-p3.html' });
  assert.ok(!subDe.includes('Quest P3'), 'DE subpage nav must hide Quest P3 tab for now');

  const crumbs = buildBreadcrumbsForPage('german-p3.html', '?tab=silben');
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

test('7. index.html DE Hub exposes all 7 P3 exercises as standalone 4:3 cards with ?standalone=1 and german-p3.html defaults to clean standalone focus mode (hiding Quest banner/map)', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const standaloneTabs = ['silben', 'abc', 'satzarten', 'artikel-cases', 'adjektive', 'rechtschreiben', 'lesetraining'];
  const standaloneImgs = [
    'de-p3-silben.jpg', 'de-p3-abc.jpg', 'de-p3-satzarten.jpg',
    'de-p3-cases.jpg', 'de-p3-adjektive.jpg', 'de-p3-rechtschreiben.jpg', 'de-p3-lesetraining.jpg'
  ];
  for (const tab of standaloneTabs) {
    assert.ok(indexHtml.includes(`german-p3.html?tab=${tab}&standalone=1`), `index.html DE Hub must link standalone Scopri for tab=${tab}`);
    assert.ok(indexHtml.includes(`german-p3.html?tab=${tab}&mode=exam&standalone=1`), `index.html DE Hub must link standalone Esame for tab=${tab}`);
  }
  for (const img of standaloneImgs) {
    assert.ok(indexHtml.includes(`images/hub/${img}`), `index.html DE Hub must use card image images/hub/${img}`);
  }

  const p3Html = fs.readFileSync(path.join(ROOT_DIR, 'german-p3.html'), 'utf8');
  assert.match(p3Html, /standalone-bar|standaloneBar/, 'german-p3.html must render compact standalone bar');
  assert.doesNotMatch(p3Html, /Apri tutta la Quest/, 'german-p3.html must hide "Apri tutta la Quest" button for now');
});

test('8. Ex 1.1 Silben is a non-trivial Unsplit-Word Syllable Slicer + Strict-Order Puzzle (no pre-split auto-pass, no count spoiler)', () => {
  const p3Html = fs.readFileSync(path.join(ROOT_DIR, 'german-p3.html'), 'utf8');
  assert.match(p3Html, /splitIndices/, 'Ex 1.1 must compare child cuts against item.splitIndices');
  assert.match(p3Html, /data-cut-idx/, 'Ex 1.1 must render clickable cut divider slots between letters');
  assert.match(p3Html, /silbenOrderMode|Ordina le Sillabe/, 'Ex 1.1 must include strict-order scrambled syllable puzzle mode');
  assert.doesNotMatch(p3Html, /Batti \$\{syllables\.length\} sillabe/, 'Ex 1.1 must NOT spoil the exact syllable count before verifying');
});

test('9. Ex 6.2 (i vs ie) shuffles 50/50 mix, evaluates item.answer (i or ie), and displays item.ruleHint', () => {
  const p3Html = fs.readFileSync(path.join(ROOT_DIR, 'german-p3.html'), 'utf8');
  assert.match(p3Html, /ieDeck|shuffleIeWords/, 'Ex 6.2 must shuffle ieWords so i and ie are mixed');
  assert.match(p3Html, /item\.displayBefore|item\.stemBefore/, 'Ex 6.2 must support displayBefore/stemBefore');
  assert.match(p3Html, /item\.answer/, 'Ex 6.2 must check against item.answer (i or ie)');
  assert.match(p3Html, /item\.ruleHint/, 'Ex 6.2 must display pedagogical ruleHint feedback');
});

test('10. Ex 2.1 (Das ABC neighbors) auto-focuses #abcPrev, auto-advances to #abcNext on 1 letter, auto-checks on 2nd letter, supports Backspace + global keydown + QWERTY touch pad', () => {
  const p3Html = fs.readFileSync(path.join(ROOT_DIR, 'german-p3.html'), 'utf8');
  assert.match(p3Html, /id="abcPrev"/, 'Ex 2.1 must render #abcPrev input');
  assert.match(p3Html, /id="abcNext"/, 'Ex 2.1 must render #abcNext input');
  assert.match(p3Html, /abcPrev\.focus\(\)/, 'Ex 2.1 must auto-focus #abcPrev on render');
  assert.match(p3Html, /abcNext\.focus\(\)/, 'Ex 2.1 must auto-advance focus to #abcNext after 1 letter');
  assert.match(p3Html, /Backspace/, 'Ex 2.1 must jump back to #abcPrev on Backspace in empty #abcNext');
  assert.match(p3Html, /qwerty-pad|QWERTY_ROWS/, 'Ex 2.1 must include a compact QWERTY touch-tap pad (non-alphabetical)');
});

test('11. Finite unique decks (zero modulo wrap, zero duplicates), fixed Exam HUD denominator, answer lock, and Esame Completato screen across all 7 P3 stages', () => {
  const p3Html = fs.readFileSync(path.join(ROOT_DIR, 'german-p3.html'), 'utf8');
  assert.match(p3Html, /function buildUniqueDeck\s*\(/, 'german-p3.html must define buildUniqueDeck() for deduplicated Fisher-Yates decks');
  assert.doesNotMatch(p3Html, /state\.qIndex\s*%\s*Math\.max/, 'german-p3.html must NOT use infinite modulo wrap (state.qIndex % list.length)');
  assert.match(p3Html, /function renderRoundComplete\s*\(/, 'german-p3.html must render Esame Completato / round completion screen when qIndex >= deck.length');
  assert.match(p3Html, /Esame Completato/, 'Completion screen must show Esame Completato heading');
  assert.match(p3Html, /Domanda \$\{/, 'Exam HUD must display fixed denominator Domanda X / N');
  assert.match(p3Html, /let answered\s*=\s*false/, 'Answer handlers must lock against double-clicks with answered guard');
});

test('12. Automatic advance (~1.1s) after answering via scheduleAutoAdvance / clearAutoAdvance', () => {
  const p3Html = fs.readFileSync(path.join(ROOT_DIR, 'german-p3.html'), 'utf8');
  assert.match(p3Html, /function clearAutoAdvance\s*\(/, 'german-p3.html must define clearAutoAdvance()');
  assert.match(p3Html, /function scheduleAutoAdvance\s*\(/, 'german-p3.html must define scheduleAutoAdvance()');
  const calls = p3Html.match(/scheduleAutoAdvance\s*\(/g) || [];
  assert.ok(calls.length >= 10, `Expected scheduleAutoAdvance() wired across all P3 exercises (found ${calls.length})`);
});

test('13. Anti-Lame / Anti-Spoiler guards & Fixed 10-Q Exam Cap: Ex 6.1 hides German word before answering, Ex 5.1 hides audio spoiler in Exam Mode, #btnCompleteStage hidden in Exam Mode', () => {
  const p3Html = fs.readFileSync(path.join(ROOT_DIR, 'german-p3.html'), 'utf8');
  // Fixed 10-question exam cap
  assert.match(p3Html, /EXAM_LEN\s*=\s*10|Math\.min\(10,/, 'Exam mode must cap decks to fixed 10 questions (EXAM_LEN = 10)');
  // Ex 6.1 St/Sp: hidden word before answering + reveal after
  assert.match(p3Html, /id="stSpWordReveal"/, 'Ex 6.1 must have a hidden word reveal container (#stSpWordReveal) revealed ONLY after answering');
  assert.doesNotMatch(p3Html, /Caccia a <strong>St\/st<\/strong>[\s\S]{0,300}<div class="ex-word-big">\$\{item\.word\}<\/div>/, 'Ex 6.1 must NOT print item.word directly before answering');
  // Ex 5.1 Adjektive: hide audio button before answering in Exam Mode
  assert.match(p3Html, /state\.mode !== 'exam'[\s\S]{0,120}btnSpeakAdj/, 'Ex 5.1 must hide btnSpeakAdj audio spoiler before answering in Exam Mode');
  // Hide "Segna tappa completata" in Exam Mode
  assert.match(p3Html, /btnCompleteStage[\s\S]{0,140}state\.mode === 'exam'[\s\S]{0,40}none/, '#btnCompleteStage must be hidden in Exam Mode');
  // Unique play_id + is_bot + window.__SLINGUAZZO_LAST_EXAM telemetry
  assert.match(p3Html, /play_id:\s*state\.exam\.playId/, 'submitP3ExamScore must include play_id in extra telemetry');
  assert.match(p3Html, /is_bot:/, 'submitP3ExamScore must tag extra.is_bot for Bot/IntegrationBot runs');
  assert.match(p3Html, /window\.__SLINGUAZZO_LAST_EXAM/, 'german-p3.html must expose window.__SLINGUAZZO_LAST_EXAM for integration test tracing');
  assert.doesNotMatch(p3Html, /Ex 5\.1 12 Aggettivi Illustrati/, 'Ex 5.1 label should not hardcode stale count 12');
});




