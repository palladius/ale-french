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

test('1. src/lang-hint.js exports Anti-Self-Spoiler contract (resolvePromptLanguage, getPromptHint, hasSelfSpoiler)', () => {
  const hintPath = path.join(ROOT_DIR, 'src', 'lang-hint.js');
  assert.ok(fs.existsSync(hintPath), 'src/lang-hint.js must exist');
  const { resolvePromptLanguage, getPromptHint, hasSelfSpoiler } = require(hintPath);

  // Core Anti-Self-Spoiler base language rule
  assert.equal(resolvePromptLanguage('it', 'it'), 'en', 'Target IT with uiLang=it MUST use EN prompt!');
  assert.equal(resolvePromptLanguage('it', 'en'), 'en', 'Target IT with uiLang=en MUST use EN prompt!');
  assert.equal(resolvePromptLanguage('en', 'en'), 'it', 'Target EN with uiLang=en MUST use IT prompt!');
  assert.equal(resolvePromptLanguage('en', 'it'), 'it', 'Target EN with uiLang=it MUST use IT prompt!');
  assert.equal(resolvePromptLanguage('fr', 'it'), 'it', 'Target FR with uiLang=it uses IT');
  assert.equal(resolvePromptLanguage('fr', 'en'), 'en', 'Target FR with uiLang=en uses EN');
  assert.equal(resolvePromptLanguage('de', 'it'), 'it', 'Target DE with uiLang=it uses IT');
  assert.equal(resolvePromptLanguage('de', 'en'), 'en', 'Target DE with uiLang=en uses EN');

  // Self-spoiler detection
  assert.equal(hasSelfSpoiler('lunedì', 'lunedì'), true, 'Exact match must be flagged as self-spoiler');
  assert.equal(hasSelfSpoiler('lunedi', 'lunedì'), true, 'Diacritic-folded match must be flagged as self-spoiler');
  assert.equal(hasSelfSpoiler('il lunedi', 'lunedì'), true, 'Contained significant token must be flagged');
  assert.equal(hasSelfSpoiler('Monday', 'lunedì'), false, 'Non-cognate translation must pass');

  // getPromptHint
  const hIt = getPromptHint({ full: 'lunedì', it: 'lunedì', en: 'Monday' }, 'it', 'it');
  assert.equal(hIt.lang, 'en');
  assert.equal(hIt.text, 'Monday');
  const hEn = getPromptHint({ full: 'strawberry', it: 'la fragola', en: 'strawberry' }, 'en', 'en');
  assert.equal(hEn.lang, 'it');
  assert.equal(hEn.text, 'la fragola');
});

test('2. liste-courses-data.js supports all 4 languages (FR 40, DE >=24, IT >=24, EN >=24) with ZERO self-spoilers under BOTH uiLang=it and uiLang=en', () => {
  const { resolvePromptLanguage, getPromptHint, hasSelfSpoiler } = require(path.join(ROOT_DIR, 'src', 'lang-hint.js'));
  const data = require(path.join(ROOT_DIR, 'liste-courses-data.js'));

  assert.equal(typeof data.getWordsByLang, 'function', 'Must export getWordsByLang');
  assert.equal(typeof data.getCategoriesByLang, 'function', 'Must export getCategoriesByLang');
  assert.equal(typeof data.getAllAudioEntries, 'function', 'Must export getAllAudioEntries');
  assert.ok(data.LANG_CONFIGS && data.LANG_CONFIGS.fr && data.LANG_CONFIGS.de && data.LANG_CONFIGS.it && data.LANG_CONFIGS.en, 'Must export LANG_CONFIGS for all 4 languages');

  const mins = { fr: 40, de: 24, it: 24, en: 24 };
  for (const lang of ['fr', 'de', 'it', 'en']) {
    const words = data.getWordsByLang(lang);
    assert.ok(words.length >= mins[lang], `${lang} must have >= ${mins[lang]} words (got ${words.length})`);
    const seen = new Set();
    for (const w of words) {
      assert.ok(!seen.has(w.full.toLowerCase()), `Duplicate word in ${lang}: ${w.full}`);
      seen.add(w.full.toLowerCase());
      assert.ok(w.it && w.en, `${lang} word "${w.full}" must have BOTH it and en hints`);
      for (const uiLang of ['it', 'en']) {
        const hint = getPromptHint(w, lang, uiLang);
        assert.equal(hint.lang, resolvePromptLanguage(lang, uiLang));
        assert.equal(
          hasSelfSpoiler(hint.text, w.word || w.full),
          false,
          `SELF-SPOILER in liste-courses (${lang}, uiLang=${uiLang}): hint "${hint.text}" leaks target "${w.full}"`
        );
      }
      assert.ok(Array.isArray(w.missingIndices) && w.missingIndices.length >= 2, `${lang} "${w.full}" must have >=2 missingIndices`);
    }
  }
});

test('3. p3-cross-data.js exports sillabe (IT/FR >=20 multi-syllable), contrari (IT/FR/EN >=20), punteggiatura (IT/FR/EN >=20 balanced) with ZERO self-spoilers', () => {
  const { getPromptHint, hasSelfSpoiler } = require(path.join(ROOT_DIR, 'src', 'lang-hint.js'));
  const dataPath = path.join(ROOT_DIR, 'p3-cross-data.js');
  assert.ok(fs.existsSync(dataPath), 'p3-cross-data.js must exist');
  const data = require(dataPath);

  assert.equal(typeof data.getAllAudioEntries, 'function', 'Must export getAllAudioEntries');
  assert.equal(typeof data.getAudioPath, 'function', 'Must export getAudioPath');

  // 1. Sillabe (IT & FR, >= 20 each, ZERO monosyllables, valid splitIndices)
  for (const lang of ['it', 'fr']) {
    const list = data.SILLABE[lang];
    assert.ok(Array.isArray(list) && list.length >= 20, `SILLABE.${lang} must have >=20 words (got ${list?.length})`);
    for (const w of list) {
      assert.ok(w.syllables.length >= 2, `Monosyllable forbidden in SILLABE.${lang}: ${w.word}`);
      assert.equal(w.syllables.join(''), w.word, `Syllables must reconstruct word in SILLABE.${lang}: ${w.word}`);
      assert.equal(w.splitIndices.length, w.syllables.length - 1, `splitIndices length mismatch for ${w.word}`);
      for (const uiLang of ['it', 'en']) {
        const hint = getPromptHint(w, lang, uiLang);
        assert.equal(hasSelfSpoiler(hint.text, w.word), false, `SELF-SPOILER in SILLABE.${lang} (ui=${uiLang}): "${hint.text}" leaks "${w.word}"`);
      }
    }
  }

  // 2. Contrari (IT, FR, EN >= 20 each)
  for (const lang of ['it', 'fr', 'en']) {
    const list = data.CONTRARI[lang];
    assert.ok(Array.isArray(list) && list.length >= 20, `CONTRARI.${lang} must have >=20 pairs (got ${list?.length})`);
    for (const p of list) {
      assert.ok(p.word && p.opposite && p.word !== p.opposite, `Invalid opposite pair in CONTRARI.${lang}: ${JSON.stringify(p)}`);
      assert.ok(p.it && p.en, `CONTRARI.${lang} "${p.word}" must have it & en hints`);
      for (const uiLang of ['it', 'en']) {
        const hint = getPromptHint(p, lang, uiLang);
        assert.equal(hasSelfSpoiler(hint.text, p.opposite), false, `SELF-SPOILER in CONTRARI.${lang}: "${hint.text}" leaks opposite "${p.opposite}"`);
      }
    }
  }

  // 3. Punteggiatura (IT, FR, EN >= 20 each, balanced . / ? / !)
  for (const lang of ['it', 'fr', 'en']) {
    const list = data.PUNTEGGIATURA[lang];
    assert.ok(Array.isArray(list) && list.length >= 20, `PUNTEGGIATURA.${lang} must have >=20 sentences (got ${list?.length})`);
    const counts = { '.': 0, '?': 0, '!': 0 };
    for (const s of list) {
      assert.ok(['.', '?', '!'].includes(s.punctuation), `Invalid punctuation in ${lang}: ${s.punctuation}`);
      assert.doesNotMatch(s.stem, /[.?!]$/, `Stem must strip end punctuation in ${lang}: "${s.stem}"`);
      counts[s.punctuation]++;
    }
    assert.ok(counts['.'] >= 6 && counts['?'] >= 6 && counts['!'] >= 6, `PUNTEGGIATURA.${lang} must be balanced (got ${JSON.stringify(counts)})`);
  }
});

test('4. p3-cross.html, liste-courses.html, italian.html, index.html Hub cards, puffin-header.js, and all 10 redirect routes are wired', () => {
  const p3CrossHtml = fs.readFileSync(path.join(ROOT_DIR, 'p3-cross.html'), 'utf8');
  assert.match(p3CrossHtml, /<puffin-header\b/, 'p3-cross.html must mount <puffin-header>');
  assert.match(p3CrossHtml, /<puffin-footer\b/, 'p3-cross.html must mount <puffin-footer>');
  assert.match(p3CrossHtml, /src="src\/lang-hint\.js/, 'p3-cross.html must load src/lang-hint.js');
  assert.match(p3CrossHtml, /EXAM_LEN\s*=\s*10/, 'p3-cross.html must enforce fixed 10-Q Exam Mode');
  assert.match(p3CrossHtml, /play_id:/, 'p3-cross.html must send play_id');
  assert.match(p3CrossHtml, /is_bot:/, 'p3-cross.html must send is_bot');
  assert.match(p3CrossHtml, /window\.__SLINGUAZZO_LAST_EXAM/, 'p3-cross.html must expose window.__SLINGUAZZO_LAST_EXAM');

  const lcHtml = fs.readFileSync(path.join(ROOT_DIR, 'liste-courses.html'), 'utf8');
  assert.match(lcHtml, /src="src\/lang-hint\.js/, 'liste-courses.html must load src/lang-hint.js');
  assert.match(lcHtml, /getWordsByLang/, 'liste-courses.html must use getWordsByLang for 4 languages');

  const itHtml = fs.readFileSync(path.join(ROOT_DIR, 'italian.html'), 'utf8');
  assert.match(itHtml, /audio\/it\/games\//, 'italian.html speakItalian must try static audio/it/games/ MP3 first');

  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const expectedCards = [
    'fr-syllabes', 'fr-contraires',
    'de-suchsel', 'de-luecken',
    'it-crucipuzzle', 'it-parole-buchi', 'it-sillabe', 'it-contrari', 'it-punteggiatura',
    'en-homophones'
  ];
  for (const cid of expectedCards) {
    assert.ok(indexHtml.includes(`id: '${cid}'`), `index.html must include Hub card "${cid}"`);
  }
  for (const hiddenEn of ['en-word-search', 'en-spelling', 'en-opposites', 'en-sentences']) {
    assert.ok(!indexHtml.includes(`id: '${hiddenEn}'`), `English Hub must stay small (only en-homophones); unexpected "${hiddenEn}"`);
  }

  const routes = [
    'german/luecken/index.html',
    'italian/parole-buchi/index.html',
    'english/spelling/index.html',
    'italian/sillabe/index.html',
    'italian/contrari/index.html',
    'italian/punteggiatura/index.html',
    'french/syllabes/index.html',
    'french/contraires/index.html',
    'english/opposites/index.html',
    'english/sentences/index.html'
  ];
  for (const r of routes) {
    assert.ok(fs.existsSync(path.join(ROOT_DIR, r)), `Redirect route ${r} must exist`);
  }
});
