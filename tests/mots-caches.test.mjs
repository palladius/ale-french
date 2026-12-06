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

function makeRng(seed = 20261206) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('1. mots-caches-engine.js exports all 8 DIRECTIONS and core helpers', () => {
  const engine = require(path.join(ROOT_DIR, 'mots-caches-engine.js'));
  assert.ok(engine.DIRECTIONS, 'DIRECTIONS must be exported');
  const expectedDirs = ['E', 'W', 'S', 'N', 'SE', 'NW', 'SW', 'NE'];
  for (const dir of expectedDirs) {
    assert.ok(engine.DIRECTIONS[dir], `Direction ${dir} must exist`);
    assert.equal(typeof engine.DIRECTIONS[dir].dr, 'number');
    assert.equal(typeof engine.DIRECTIONS[dir].dc, 'number');
  }
  assert.equal(engine.normalizeWord('février'), 'FEVRIER');
  assert.equal(engine.normalizeWord('août'), 'AOUT');
  assert.equal(engine.normalizeWord('décembre'), 'DECEMBRE');
  assert.equal(engine.normalizeWord('pâtes'), 'PATES');
  assert.equal(typeof engine.generateWordSearchGrid, 'function');
  assert.equal(typeof engine.getLineCells, 'function');
  assert.equal(typeof engine.matchSelection, 'function');
});

test('2. generateWordSearchGrid places 100% of words across multiple directions (H, V, Diag, Reverse)', () => {
  const engine = require(path.join(ROOT_DIR, 'mots-caches-engine.js'));
  const homeworkWords = [
    { word: 'LUNDI', display: 'lundi' },
    { word: 'OCTOBRE', display: 'octobre' },
    { word: 'JANVIER', display: 'janvier' },
    { word: 'MARDI', display: 'mardi' },
    { word: 'JUILLET', display: 'juillet' },
    { word: 'MARS', display: 'mars' },
    { word: 'VENDREDI', display: 'vendredi' },
    { word: 'JUIN', display: 'juin' },
    { word: 'DIMANCHE', display: 'dimanche' },
    { word: 'JEUDI', display: 'jeudi' }
  ];

  const seenDirs = new Set();
  for (let run = 0; run < 10; run++) {
    const rng = makeRng(1000 + run * 77);
    const res = engine.generateWordSearchGrid(homeworkWords, { size: 10, rng });
    assert.equal(res.size, 10);
    assert.equal(res.grid.length, 10);
    assert.equal(res.placements.length, homeworkWords.length, `Run ${run}: 100% of 10 homework words must be placed`);

    // Every cell is uppercase A-Z
    for (let r = 0; r < 10; r++) {
      assert.equal(res.grid[r].length, 10);
      for (let c = 0; c < 10; c++) {
        assert.match(res.grid[r][c], /^[A-Z]$/, `Cell (${r},${c}) must be uppercase A-Z`);
      }
    }

    // Every placement matches the exact grid letters along its cells
    for (const p of res.placements) {
      seenDirs.add(p.direction);
      assert.equal(p.cells.length, p.normalized.length);
      const spelled = p.cells.map(({ r, c }) => res.grid[r][c]).join('');
      assert.equal(spelled, p.normalized, `Placed cells for ${p.display} must spell ${p.normalized}`);
    }
  }

  // Must use horizontal, vertical, diagonal, AND reverse directions across runs
  assert.ok(seenDirs.has('E') || seenDirs.has('W'), 'Must place horizontal words');
  assert.ok(seenDirs.has('S') || seenDirs.has('N'), 'Must place vertical words');
  assert.ok(
    seenDirs.has('SE') || seenDirs.has('NW') || seenDirs.has('SW') || seenDirs.has('NE'),
    'Must place diagonal words'
  );
  assert.ok(
    seenDirs.has('W') || seenDirs.has('N') || seenDirs.has('NW') || seenDirs.has('NE') || seenDirs.has('SW'),
    'Must place reverse/non-trivial directions'
  );
});

test('3. generateWordSearchGrid works cleanly on 8x8 easy grids (100% placement of fitting words)', () => {
  const engine = require(path.join(ROOT_DIR, 'mots-caches-engine.js'));
  const words = ['LUNDI', 'MARDI', 'JEUDI', 'SAMEDI', 'MARS', 'JUIN', 'AVRIL', 'OCTOBRE'];
  for (let run = 0; run < 10; run++) {
    const res = engine.generateWordSearchGrid(words, { size: 8, rng: makeRng(500 + run) });
    assert.equal(res.size, 8);
    assert.equal(res.placements.length, words.length, `8x8 run ${run}: all ${words.length} words must be placed`);
    for (const p of res.placements) {
      const spelled = p.cells.map(({ r, c }) => res.grid[r][c]).join('');
      assert.equal(spelled, p.normalized);
    }
  }
});

test('4. getLineCells snaps cleanly to all 8 directions (H, V, 4 diagonals) and handles off-axis finger drag', () => {
  const engine = require(path.join(ROOT_DIR, 'mots-caches-engine.js'));

  // Exact E
  assert.deepEqual(engine.getLineCells({ r: 2, c: 1 }, { r: 2, c: 4 }, 10), [
    { r: 2, c: 1 }, { r: 2, c: 2 }, { r: 2, c: 3 }, { r: 2, c: 4 }
  ]);
  // Exact W (reverse)
  assert.deepEqual(engine.getLineCells({ r: 2, c: 4 }, { r: 2, c: 1 }, 10), [
    { r: 2, c: 4 }, { r: 2, c: 3 }, { r: 2, c: 2 }, { r: 2, c: 1 }
  ]);
  // Exact S
  assert.deepEqual(engine.getLineCells({ r: 1, c: 3 }, { r: 4, c: 3 }, 10), [
    { r: 1, c: 3 }, { r: 2, c: 3 }, { r: 3, c: 3 }, { r: 4, c: 3 }
  ]);
  // Exact N (reverse)
  assert.deepEqual(engine.getLineCells({ r: 4, c: 3 }, { r: 1, c: 3 }, 10), [
    { r: 4, c: 3 }, { r: 3, c: 3 }, { r: 2, c: 3 }, { r: 1, c: 3 }
  ]);
  // Exact SE
  assert.deepEqual(engine.getLineCells({ r: 1, c: 1 }, { r: 4, c: 4 }, 10), [
    { r: 1, c: 1 }, { r: 2, c: 2 }, { r: 3, c: 3 }, { r: 4, c: 4 }
  ]);
  // Exact NW
  assert.deepEqual(engine.getLineCells({ r: 4, c: 4 }, { r: 1, c: 1 }, 10), [
    { r: 4, c: 4 }, { r: 3, c: 3 }, { r: 2, c: 2 }, { r: 1, c: 1 }
  ]);
  // Exact SW
  assert.deepEqual(engine.getLineCells({ r: 1, c: 5 }, { r: 4, c: 2 }, 10), [
    { r: 1, c: 5 }, { r: 2, c: 4 }, { r: 3, c: 3 }, { r: 4, c: 2 }
  ]);
  // Exact NE
  assert.deepEqual(engine.getLineCells({ r: 4, c: 2 }, { r: 1, c: 5 }, 10), [
    { r: 4, c: 2 }, { r: 3, c: 3 }, { r: 2, c: 4 }, { r: 1, c: 5 }
  ]);

  // Single cell
  assert.deepEqual(engine.getLineCells({ r: 3, c: 3 }, { r: 3, c: 3 }, 10), [{ r: 3, c: 3 }]);

  // Off-axis drag snapping: mostly vertical (dr=5, dc=1) -> snaps to pure vertical S
  const snapV = engine.getLineCells({ r: 1, c: 4 }, { r: 6, c: 5 }, 10);
  assert.equal(snapV.length, 6);
  assert.ok(snapV.every((cell) => cell.c === 4), 'Mostly-vertical drag must snap to column 4');

  // Off-axis drag snapping: nearly 45° diagonal (dr=4, dc=3) -> snaps to SE diagonal
  const snapDiag = engine.getLineCells({ r: 1, c: 1 }, { r: 5, c: 4 }, 10);
  assert.ok(snapDiag.length >= 4);
  assert.ok(snapDiag.every((cell, idx) => cell.r === 1 + idx && cell.c === 1 + idx), 'Near-45° drag must snap to SE diagonal');
});

test('5. matchSelection matches forward AND reverse drags and ignores already-found words', () => {
  const engine = require(path.join(ROOT_DIR, 'mots-caches-engine.js'));
  const words = [
    { word: 'LUNDI', display: 'lundi', audioSlug: 'lundi' },
    { word: 'MARS', display: 'mars', audioSlug: 'mars' }
  ];
  const res = engine.generateWordSearchGrid(words, { size: 8, rng: makeRng(42) });
  const lundiPlacement = res.placements.find((p) => p.normalized === 'LUNDI');
  assert.ok(lundiPlacement);

  // Forward drag matches
  const fwd = engine.matchSelection(lundiPlacement.cells, res.grid, words);
  assert.ok(fwd, 'Forward drag must match LUNDI');
  assert.equal(fwd.normalized, 'LUNDI');

  // Reverse drag also matches!
  const revCells = [...lundiPlacement.cells].reverse();
  const rev = engine.matchSelection(revCells, res.grid, words);
  assert.ok(rev, 'Reverse drag must also match LUNDI');
  assert.equal(rev.normalized, 'LUNDI');

  // Once removed from remainingWords, returns null
  const remaining = words.filter((w) => w.word !== 'LUNDI');
  assert.equal(engine.matchSelection(lundiPlacement.cells, res.grid, remaining), null);

  // Single cell returns null
  assert.equal(engine.matchSelection([lundiPlacement.cells[0]], res.grid, words), null);
});

test('6. mots-caches-data.js contains all FR homework days/months + food + school + DE & IT packs', () => {
  const data = require(path.join(ROOT_DIR, 'mots-caches-data.js'));
  assert.ok(Array.isArray(data.PACKS) && data.PACKS.length >= 5, 'Must have at least 5 multilingual packs');

  const joursPack = data.PACKS.find((p) => p.id === 'fr-jours-mois');
  assert.ok(joursPack, 'fr-jours-mois pack must exist');
  const joursWords = new Set(joursPack.words.map((w) => w.word));

  const requiredDaysMonths = [
    'LUNDI', 'MARDI', 'MERCREDI', 'JEUDI', 'VENDREDI', 'SAMEDI', 'DIMANCHE',
    'JANVIER', 'FEVRIER', 'MARS', 'AVRIL', 'MAI', 'JUIN',
    'JUILLET', 'AOUT', 'SEPTEMBRE', 'OCTOBRE', 'NOVEMBRE', 'DECEMBRE'
  ];
  for (const w of requiredDaysMonths) {
    assert.ok(joursWords.has(w), `fr-jours-mois must contain ${w}`);
  }

  const coursesPack = data.PACKS.find((p) => p.id === 'fr-courses');
  assert.ok(coursesPack, 'fr-courses pack must exist');
  const coursesWords = new Set(coursesPack.words.map((w) => w.word));
  for (const w of ['POULET', 'STEAK', 'POMME', 'FROMAGE', 'PAIN', 'LAIT', 'BEURRE', 'TOMATE', 'CAROTTE', 'BANANE', 'ORANGE', 'SUCRE', 'RIZ', 'PATES']) {
    assert.ok(coursesWords.has(w), `fr-courses must contain ${w}`);
  }

  const ecolePack = data.PACKS.find((p) => p.id === 'fr-ecole-verbes');
  assert.ok(ecolePack, 'fr-ecole-verbes pack must exist');
  const ecoleWords = new Set(ecolePack.words.map((w) => w.word));
  for (const w of ['CRAYON', 'CAHIER', 'TABLE', 'CHAISE', 'GOMME', 'LIVRE', 'STYLO', 'COLLE', 'CHANTER', 'MANGER', 'LIRE', 'COURIR']) {
    assert.ok(ecoleWords.has(w), `fr-ecole-verbes must contain ${w}`);
  }

  const dePack = data.PACKS.find((p) => p.lang === 'de');
  const itPack = data.PACKS.find((p) => p.lang === 'it');
  assert.ok(dePack && dePack.words.length >= 10, 'DE bonus pack must have >= 10 words');
  assert.ok(itPack && itPack.words.length >= 10, 'IT bonus pack must have >= 10 words');

  // Audio slugs for all FR words
  const frAudio = data.getFrenchAudioEntries();
  assert.ok(frAudio.length >= 45, `Expected >= 45 French audio entries, got ${frAudio.length}`);
  const seenSlugs = new Set();
  for (const entry of frAudio) {
    assert.match(entry.audioSlug, /^[a-z0-9-]+$/, `Invalid audioSlug: ${entry.audioSlug}`);
    assert.equal(entry.path, `audio/fr-games/${entry.audioSlug}.mp3`);
    assert.ok(!seenSlugs.has(entry.audioSlug), `Duplicate French audioSlug: ${entry.audioSlug}`);
    seenSlugs.add(entry.audioSlug);
  }
});

test('7. 10-run grid variability & anti-trivial random drag check', () => {
  const engine = require(path.join(ROOT_DIR, 'mots-caches-engine.js'));
  const data = require(path.join(ROOT_DIR, 'mots-caches-data.js'));

  const wordSetFingerprints = new Set();
  const gridFingerprints = new Set();

  let randomDrags = 0;
  let randomHits = 0;

  for (let run = 0; run < 10; run++) {
    const rng = makeRng(9000 + run * 1337);
    const picked = data.pickWordsForGrid('fr-jours-mois', { count: 8, maxLength: 10, rng });
    assert.equal(picked.length, 8);
    wordSetFingerprints.add(picked.map((w) => w.word).sort().join(','));

    const res = engine.generateWordSearchGrid(picked, { size: 10, rng });
    assert.equal(res.placements.length, 8);
    gridFingerprints.add(res.grid.map((row) => row.join('')).join('/'));

    // 25 random drags per grid (250 total)
    for (let t = 0; t < 25; t++) {
      randomDrags++;
      const r0 = Math.floor(rng() * 10);
      const c0 = Math.floor(rng() * 10);
      const r1 = Math.floor(rng() * 10);
      const c1 = Math.floor(rng() * 10);
      const cells = engine.getLineCells({ r: r0, c: c0 }, { r: r1, c: c1 }, 10);
      if (engine.matchSelection(cells, res.grid, picked)) {
        randomHits++;
      }
    }
  }

  assert.ok(wordSetFingerprints.size >= 7, `10 runs must produce >= 7 distinct word subsets (got ${wordSetFingerprints.size})`);
  assert.equal(gridFingerprints.size, 10, '10 runs must produce 10 distinct grids');
  assert.ok(randomHits / randomDrags < 0.05, `Random-drag accuracy ${(randomHits / randomDrags * 100).toFixed(2)}% must be < 5%`);
});

test('8. mots-caches.html and french/mots-caches/index.html follow Slinguazzo UI, audio, pointer & telemetry contracts', () => {
  const htmlPath = path.join(ROOT_DIR, 'mots-caches.html');
  const routePath = path.join(ROOT_DIR, 'french', 'mots-caches', 'index.html');
  assert.ok(fs.existsSync(htmlPath), 'mots-caches.html must exist');
  assert.ok(fs.existsSync(routePath), 'french/mots-caches/index.html must exist');

  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.match(html, /<puffin-header\s+[^>]*mode="subpage"[^>]*lang="fr"[^>]*page="mots-caches\.html"/, 'Must mount Slinguazzo puffin-header');
  assert.match(html, /<puffin-footer\s+[^>]*lang="fr"/, 'Must mount Slinguazzo puffin-footer');
  assert.doesNotMatch(html, /<header[\s>]/i, 'Must NOT contain hand-coded <header> (zero white headers!)');
  assert.doesNotMatch(html, /<footer[\s>]/i, 'Must NOT contain hand-coded <footer>');
  assert.match(html, /src="src\/puffin-header\.js/, 'Must load src/puffin-header.js');
  assert.match(html, /src="src\/puffin-footer\.js/, 'Must load src/puffin-footer.js');
  assert.match(html, /src="mots-caches-data\.js/, 'Must load mots-caches-data.js');
  assert.match(html, /src="mots-caches-engine\.js/, 'Must load mots-caches-engine.js');
  assert.match(html, /touch-action:\s*none/, 'Grid must use touch-action: none for silky iPad touch swipe');
  assert.match(html, /pointerdown/, 'Must wire pointerdown');
  assert.match(html, /pointermove/, 'Must wire pointermove');
  assert.match(html, /pointerup/, 'Must wire pointerup');
  assert.match(html, /audio\/fr-games\//, 'Must play static audio/fr-games/<slug>.mp3');
  assert.match(html, /speechSynthesis/, 'Must provide speechSynthesis fallback');
  assert.match(html, /Grille Completata/, 'Must display Grille Completata victory card');
  assert.match(html, /PuffinLogin\.submitScore/, 'Must submit exam score via PuffinLogin.submitScore');
  assert.match(html, /play_id/, 'Must include unique play_id');
  assert.match(html, /is_bot/, 'Must include extra.is_bot');
  assert.match(html, /__SLINGUAZZO_LAST_EXAM/, 'Must expose window.__SLINGUAZZO_LAST_EXAM');
  assert.match(html, /__MOTS_CACHES_DEBUG/, 'Must expose window.__MOTS_CACHES_DEBUG for Playwright E2E');

  const routeHtml = fs.readFileSync(routePath, 'utf8');
  assert.match(routeHtml, /\.\.\/\.\.\/mots-caches\.html/, 'french/mots-caches/index.html must redirect to ../../mots-caches.html');
});

// Local fallback matching src/lang-hint.js contract so tests work both standalone and with src/lang-hint.js
function resolvePromptLang(targetLang, uiLang) {
  if (targetLang === 'it') return 'en';
  if (targetLang === 'en') return 'it';
  return uiLang === 'en' ? 'en' : 'it';
}

function foldForSpoiler(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasSelfSpoiler(promptText, targetAnswer) {
  const p = foldForSpoiler(promptText);
  const a = foldForSpoiler(targetAnswer);
  if (!p || !a) return false;
  if (p === a) return true;
  const tokens = a.split(' ').filter((t) => t.length >= 3);
  return tokens.some((tok) => p.includes(tok));
}

test('9. mots-caches-data.js expands to 4 languages (FR, DE>=32, IT>=32, EN>=32) with per-lang audio entries', () => {
  const data = require(path.join(ROOT_DIR, 'mots-caches-data.js'));
  assert.equal(typeof data.getAudioEntriesByLang, 'function', 'Must export getAudioEntriesByLang');
  assert.equal(typeof data.getAllAudioEntries, 'function', 'Must export getAllAudioEntries');

  const frPacks = data.getPacksByLang('fr');
  const dePacks = data.getPacksByLang('de');
  const itPacks = data.getPacksByLang('it');
  const enPacks = data.getPacksByLang('en');

  assert.ok(frPacks.length >= 3, 'FR must have >= 3 packs');
  assert.ok(dePacks.length >= 2, 'DE must have >= 2 packs');
  assert.ok(itPacks.length >= 2, 'IT must have >= 2 packs');
  assert.ok(enPacks.length >= 2, 'EN must have >= 2 packs');

  const frEntries = data.getAudioEntriesByLang('fr');
  const deEntries = data.getAudioEntriesByLang('de');
  const itEntries = data.getAudioEntriesByLang('it');
  const enEntries = data.getAudioEntriesByLang('en');

  assert.ok(frEntries.length >= 45, `FR must have >= 45 unique words (got ${frEntries.length})`);
  assert.ok(deEntries.length >= 32, `DE must have >= 32 unique words (got ${deEntries.length})`);
  assert.ok(itEntries.length >= 32, `IT must have >= 32 unique words (got ${itEntries.length})`);
  assert.ok(enEntries.length >= 32, `EN must have >= 32 unique words (got ${enEntries.length})`);

  // Verify exact audio path contract per language
  for (const e of frEntries) assert.equal(e.path, `audio/fr-games/${e.audioSlug}.mp3`);
  for (const e of deEntries) assert.equal(e.path, `audio/de/games/${e.audioSlug}.mp3`);
  for (const e of itEntries) assert.equal(e.path, `audio/it/games/${e.audioSlug}.mp3`);
  for (const e of enEntries) assert.equal(e.path, `audio/en/games/${e.audioSlug}.mp3`);

  const allEntries = data.getAllAudioEntries();
  assert.equal(allEntries.length, frEntries.length + deEntries.length + itEntries.length + enEntries.length);

  // Every word across all 4 languages must fit 10x10 grid and carry BOTH it and en translations
  for (const pack of data.PACKS) {
    for (const w of pack.words) {
      assert.ok(w.word.length <= 10, `${pack.id}/${w.display} length ${w.word.length} exceeds 10x10 grid`);
      assert.ok(typeof w.it === 'string' && w.it.trim().length > 0, `${pack.id}/${w.display} missing it hint`);
      assert.ok(typeof w.en === 'string' && w.en.trim().length > 0, `${pack.id}/${w.display} missing en hint`);
      assert.match(w.audioSlug, /^[a-z0-9-]+$/, `${pack.id}/${w.display} invalid audioSlug: ${w.audioSlug}`);
    }
  }
});

test('10. Anti-Self-Spoiler Guard: ZERO self-spoiling hints across all 4 languages in BOTH uiLang=it and uiLang=en', () => {
  const data = require(path.join(ROOT_DIR, 'mots-caches-data.js'));
  let langHint = null;
  const langHintPath = path.join(ROOT_DIR, 'src', 'lang-hint.js');
  if (fs.existsSync(langHintPath)) {
    langHint = require(langHintPath);
  }
  const resolveLang = langHint ? langHint.resolvePromptLanguage : resolvePromptLang;
  const checkSpoiler = langHint ? langHint.hasSelfSpoiler : hasSelfSpoiler;

  // Verify IT pack fixed zaino -> zaino self-spoiler!
  const itPack = data.getPackById('it-natura-scuola');
  const zaino = itPack.words.find((w) => w.word === 'ZAINO');
  assert.ok(zaino, 'it-natura-scuola must still include zaino');
  assert.equal(zaino.en.toLowerCase(), 'backpack');
  assert.notEqual(zaino.it.toLowerCase(), 'zaino', 'zaino.it must not self-spoil');

  for (const uiLang of ['it', 'en']) {
    for (const pack of data.PACKS) {
      const hintLang = resolveLang(pack.lang, uiLang);
      if (pack.lang === 'it') assert.equal(hintLang, 'en', `IT target must ALWAYS use EN hint (even uiLang=${uiLang})`);
      if (pack.lang === 'en') assert.equal(hintLang, 'it', `EN target must ALWAYS use IT hint (even uiLang=${uiLang})`);

      for (const w of pack.words) {
        const hintText = w[hintLang];
        assert.ok(hintText && hintText.trim().length > 0, `${pack.id}/${w.display} missing ${hintLang} hint`);
        assert.equal(
          checkSpoiler(hintText, w.display),
          false,
          `SELF-SPOILER in ${pack.id} (target=${pack.lang}, uiLang=${uiLang}, hintLang=${hintLang}): "${w.display}" spoiled by "${hintText}"`
        );
      }
    }
  }
});

test('11. 10-run grid variability & 100% placement across all 4 languages (FR, DE, IT, EN)', () => {
  const engine = require(path.join(ROOT_DIR, 'mots-caches-engine.js'));
  const data = require(path.join(ROOT_DIR, 'mots-caches-data.js'));

  for (const packId of ['de-tage-monate', 'it-giorni-mesi', 'en-days-months', 'en-adventure']) {
    assert.equal(data.getPackById(packId).id, packId, `${packId} must exist in PACKS`);
    const sets = new Set();
    for (let run = 0; run < 10; run++) {
      const rng = makeRng(4200 + run * 97 + packId.length);
      const picked = data.pickWordsForGrid(packId, { count: 8, maxLength: 10, rng });
      assert.equal(picked.length, 8, `${packId} run ${run} must pick 8 words`);
      const res = engine.generateWordSearchGrid(picked, { size: 10, rng });
      assert.equal(res.placements.length, 8, `${packId} run ${run} must place 100% of 8 words`);
      sets.add(picked.map((w) => w.word).sort().join(','));
    }
    assert.ok(sets.size >= 7, `${packId} must produce >= 7 distinct subsets over 10 runs (got ${sets.size})`);
  }
});

test('12. mots-caches.html multilingual upgrade & redirect routes for DE/IT/EN exist', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'mots-caches.html'), 'utf8');
  assert.match(html, /src="src\/lang-hint\.js/, 'mots-caches.html must load src/lang-hint.js');
  assert.match(html, /src="src\/puffin-header\.js\?v=5"/, 'mots-caches.html must use puffin-header.js?v=5');
  assert.match(html, /src="src\/puffin-footer\.js\?v=2"/, 'mots-caches.html must use puffin-footer.js?v=2');
  assert.match(html, /puffin-settings-changed/, 'mots-caches.html must listen to puffin-settings-changed for uiLang');
  assert.match(html, /audio\/de\/games\//, 'mots-caches.html must play audio/de/games/<slug>.mp3');
  assert.match(html, /audio\/it\/games\//, 'mots-caches.html must play audio/it/games/<slug>.mp3');
  assert.match(html, /audio\/en\/games\//, 'mots-caches.html must play audio/en/games/<slug>.mp3');
  assert.match(html, /resolvePromptLanguage|PuffinLangHint/, 'mots-caches.html must use PuffinLangHint/resolvePromptLanguage');

  const routes = [
    ['german/suchsel/index.html', /\.\.\/\.\.\/mots-caches\.html\?lang=de/],
    ['italian/crucipuzzle/index.html', /\.\.\/\.\.\/mots-caches\.html\?lang=it/],
    ['english/word-search/index.html', /\.\.\/\.\.\/mots-caches\.html\?lang=en/]
  ];
  for (const [rel, pattern] of routes) {
    const full = path.join(ROOT_DIR, rel);
    assert.ok(fs.existsSync(full), `${rel} must exist`);
    assert.match(fs.readFileSync(full, 'utf8'), pattern, `${rel} must redirect to ${pattern}`);
  }
});

test('13. 6 new themed packs (FR/DE/IT Colors & Shapes, Animals, Food) exist with 16 words each & 0 self-spoilers', () => {
  const data = require(path.join(ROOT_DIR, 'mots-caches-data.js'));
  const langHint = require(path.join(ROOT_DIR, 'src', 'lang-hint.js'));

  const expectedNewPacks = [
    ['fr-couleurs-formes', 'fr', 16],
    ['fr-animaux', 'fr', 16],
    ['de-farben-formen', 'de', 16],
    ['de-essen-trinken', 'de', 16],
    ['it-colori-forme', 'it', 16],
    ['it-cibo-animali', 'it', 16]
  ];

  for (const [packId, lang, minWords] of expectedNewPacks) {
    const pack = data.getPackById(packId);
    assert.equal(pack.id, packId, `Pack ${packId} must exist`);
    assert.equal(pack.lang, lang, `Pack ${packId} must have lang=${lang}`);
    assert.ok(pack.words.length >= minWords, `Pack ${packId} must have >= ${minWords} words (got ${pack.words.length})`);

    for (const uiLang of ['it', 'en']) {
      const hl = langHint.resolvePromptLanguage(lang, uiLang);
      for (const w of pack.words) {
        assert.ok(w.word.length <= 10, `${packId}/${w.display} exceeds 10x10`);
        assert.equal(
          langHint.hasSelfSpoiler(w[hl], w.display),
          false,
          `SELF-SPOILER in ${packId} (ui=${uiLang}, hl=${hl}): "${w.display}" vs "${w[hl]}"`
        );
      }
    }
  }
});

test('14. Dynamic Mix Tutto (fr-mix, de-mix, it-mix, en-mix) mixes multiple themes across 10 runs & mots-caches.html defaults to Mix', () => {
  const data = require(path.join(ROOT_DIR, 'mots-caches-data.js'));
  const engine = require(path.join(ROOT_DIR, 'mots-caches-engine.js'));
  assert.equal(typeof data.getMixPack, 'function', 'Must export getMixPack');

  for (const lang of ['fr', 'de', 'it', 'en']) {
    const mixId = `${lang}-mix`;
    const mixPack = data.getPackById(mixId);
    assert.equal(mixPack.id, mixId, `getPackById(${mixId}) must return mix pack`);
    assert.equal(mixPack.lang, lang);
    assert.equal(mixPack.isMix, true);

    const realPacks = data.getPacksByLang(lang);
    assert.ok(realPacks.length >= 2, `${lang} must have >= 2 real packs`);

    const subsetFingerprints = new Set();
    const gridFingerprints = new Set();

    for (let run = 0; run < 10; run++) {
      const rng = makeRng(7700 + run * 313 + lang.charCodeAt(0));
      const picked = data.pickWordsForGrid(mixId, { count: 8, maxLength: 10, rng });
      assert.equal(picked.length, 8, `${mixId} run ${run} must pick 8 words`);

      // Must draw from >= 2 distinct themed packs on EVERY single Mix Tutto run!
      const themesHit = new Set(picked.map((w) => w.sourcePackId).filter(Boolean));
      assert.ok(themesHit.size >= 2, `${mixId} run ${run} must mix >= 2 themes (got ${Array.from(themesHit)})`);

      const res = engine.generateWordSearchGrid(picked, { size: 10, rng });
      assert.equal(res.placements.length, 8, `${mixId} run ${run} must place 100% of 8 words`);
      subsetFingerprints.add(picked.map((w) => w.word).sort().join(','));
      gridFingerprints.add(res.grid.map((row) => row.join('')).join('/'));
    }

    assert.ok(subsetFingerprints.size >= 8, `${mixId} must produce >= 8 distinct subsets across 10 runs (got ${subsetFingerprints.size})`);
    assert.equal(gridFingerprints.size, 10, `${mixId} must produce 10 distinct grids across 10 runs`);
  }

  const html = fs.readFileSync(path.join(ROOT_DIR, 'mots-caches.html'), 'utf8');
  assert.match(html, /-mix/, 'mots-caches.html must default to <lang>-mix when ?pack= is omitted');
  assert.match(html, /Griglia generata al volo/, 'mots-caches.html must display dynamic generation badge in IT');
  assert.match(html, /Freshly generated grid/, 'mots-caches.html must display dynamic generation badge in EN');
});
