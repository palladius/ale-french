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

function expectedItalianArticles(word, gender) {
  const w = word.toLowerCase();
  const startsVowel = /^[aeiouàèéìòù]/.test(w);
  const startsSImpura = /^s[^aeiouàèéìòù]/.test(w);
  const startsSpecialM = startsSImpura || /^(z|gn|ps|pn|x|y)/.test(w);

  if (gender === 'f') {
    return {
      defArt: startsVowel ? "l'" : 'la',
      indefArt: startsVowel ? "un'" : 'una',
      pluralArt: 'le'
    };
  }
  return {
    defArt: startsVowel ? "l'" : (startsSpecialM ? 'lo' : 'il'),
    indefArt: startsSpecialM ? 'uno' : 'un',
    pluralArt: (startsVowel || startsSpecialM) ? 'gli' : 'i'
  };
}

test('1. italian-data.js exists, has >= 24 nouns covering all 6 P3 traps, valid Italian grammar, and 100% existing images', () => {
  const dataPath = path.join(ROOT_DIR, 'italian-data.js');
  assert.ok(fs.existsSync(dataPath), 'italian-data.js must exist');
  const { IT_ARTICLES, buildArticleQuizDeck } = require(dataPath);

  assert.ok(Array.isArray(IT_ARTICLES) && IT_ARTICLES.length >= 24, `Expected >= 24 Italian nouns, got ${IT_ARTICLES?.length}`);

  const requiredTraps = ['s-impura-m', 's-pura-m', 's-impura-f', 'z-gn-m', 'vowel-m', 'vowel-f'];
  const presentTraps = new Set(IT_ARTICLES.map((x) => x.trapType));
  for (const t of requiredTraps) {
    assert.ok(presentTraps.has(t), `IT_ARTICLES must include trapType "${t}"`);
  }

  for (const item of IT_ARTICLES) {
    assert.ok(item.word && item.plural && item.ruleHint, `Item ${item.word} must have word, plural, ruleHint`);
    assert.ok(['m', 'f'].includes(item.gender), `Item ${item.word} must declare gender 'm' or 'f'`);
    const exp = expectedItalianArticles(item.word, item.gender);
    assert.equal(item.defArt, exp.defArt, `Wrong defArt for ${item.word} (${item.gender})`);
    assert.equal(item.indefArt, exp.indefArt, `Wrong indefArt for ${item.word} (${item.gender})`);
    assert.equal(item.pluralArt, exp.pluralArt, `Wrong pluralArt for ${item.word} (${item.gender})`);

    const imgPath = path.join(ROOT_DIR, item.img);
    assert.ok(fs.existsSync(imgPath), `Missing image on disk for ${item.word}: ${item.img}`);
  }

  assert.equal(typeof buildArticleQuizDeck, 'function', 'italian-data.js must export buildArticleQuizDeck');
  const deck = buildArticleQuizDeck(10);
  assert.equal(deck.length, 10, 'buildArticleQuizDeck(10) must return 10 questions');
  const trapCount = deck.filter((x) => x.trapType !== 'regular').length;
  assert.ok(trapCount >= 6, `Expected >= 60% traps (>=6/10) in article quiz deck, got ${trapCount}/10`);
});

test('2. italian-data.js includes tricky irregular verbs with realistic kid-mistake distractors and 100% existing images', () => {
  const { IT_VERBS, buildVerbQuizQuestions } = require(path.join(ROOT_DIR, 'italian-data.js'));
  const infs = new Set(IT_VERBS.map((v) => v.inf));
  for (const reqVerb of ['fare', 'dire', 'uscire', 'venire', 'potere', 'volere', 'essere', 'avere', 'andare']) {
    assert.ok(infs.has(reqVerb), `IT_VERBS must include irregular verb "${reqVerb}"`);
  }

  const allDistractors = IT_VERBS.flatMap((v) => v.kidTraps || []);
  for (const trap of ['faco', 'usco', 'ando', 'bero', 'venio']) {
    assert.ok(allDistractors.includes(trap), `IT_VERBS must include realistic kid-mistake distractor "${trap}"`);
  }

  for (const v of IT_VERBS) {
    assert.ok(fs.existsSync(path.join(ROOT_DIR, v.img)), `Missing verb image on disk for ${v.inf}: ${v.img}`);
  }

  const qs = buildVerbQuizQuestions(10);
  assert.equal(qs.length, 10, 'buildVerbQuizQuestions(10) must return 10 questions');
  for (const q of qs) {
    assert.equal(q.opts.length, 4, `Each verb question must have 4 unique options (${q.inf})`);
    assert.ok(q.opts.includes(q.correct), `Verb question options must include correct answer (${q.inf})`);
  }
});

test('3. italian.html loads italian-data.js, exposes all 3 article challenge modes, and renders grammar ruleHint explanations', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'italian.html'), 'utf8');
  assert.match(html, /<script\s+src="italian-data\.js(?:\?v=[0-9a-z]+)?"><\/script>/, 'italian.html must load italian-data.js');
  assert.match(html, /Determinativi/, 'italian.html must expose Determinativi (il/lo/la/l\') mode');
  assert.match(html, /Indeterminativi/, 'italian.html must expose Indeterminativi (un/uno/una/un\') mode');
  assert.match(html, /Plurali/, 'italian.html must expose Plurali (i/gli/le) mode');
  assert.match(html, /ruleHint/, 'italian.html must display grammar ruleHint explanations');
  assert.match(html, /Passato Remoto/, 'italian.html must expose Passato Remoto tense selector');
});

test('4. italian-data.js includes full 6-person Passato Remoto conjugations & kid-mistake distractors for all verbs', () => {
  const { IT_VERBS, buildVerbQuizQuestions } = require(path.join(ROOT_DIR, 'italian-data.js'));
  for (const v of IT_VERBS) {
    assert.ok(Array.isArray(v.passatoRemoto) && v.passatoRemoto.length === 6, `${v.inf} must have 6-person passatoRemoto array`);
  }
  const byInf = Object.fromEntries(IT_VERBS.map((v) => [v.inf, v]));
  assert.equal(byInf.essere.passatoRemoto[0], 'io fui');
  assert.equal(byInf.avere.passatoRemoto[0], 'io ebbi');
  assert.equal(byInf.fare.passatoRemoto[0], 'io feci');
  assert.equal(byInf.dire.passatoRemoto[0], 'io dissi');
  assert.equal(byInf.bere.passatoRemoto[0], 'io bevvi');
  assert.equal(byInf.leggere.passatoRemoto[0], 'io lessi');
  assert.equal(byInf.scrivere.passatoRemoto[0], 'io scrissi');
  assert.equal(byInf.venire.passatoRemoto[0], 'io venni');
  assert.equal(byInf.volere.passatoRemoto[0], 'io volli');

  const prTraps = IT_VERBS.flatMap((v) => v.prKidTraps || []);
  for (const trap of ['fetti', 'leggii', 'scrivii', 'bevii', 'venii', 'avetti', 'volii']) {
    assert.ok(prTraps.includes(trap), `IT_VERBS must include Passato Remoto kid-mistake distractor "${trap}"`);
  }

  const prQs = buildVerbQuizQuestions(10, 'passatoRemoto');
  assert.equal(prQs.length, 10, 'buildVerbQuizQuestions(10, "passatoRemoto") must return 10 questions');
  assert.ok(prQs.every((q) => q.tense === 'passatoRemoto'), 'Passato Remoto questions must be tagged with tense passatoRemoto');

  const mixQs = buildVerbQuizQuestions(10, 'mix');
  assert.equal(mixQs.length, 10, 'buildVerbQuizQuestions(10, "mix") must return 10 questions');
});

test('5. italian.html submitItalianScore sends rich extra telemetry (right_answers, wrong_answers, language, app_version)', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'italian.html'), 'utf8');
  assert.match(html, /extra:\s*\{[\s\S]*?language:\s*'it'[\s\S]*?right_answers[\s\S]*?wrong_answers[\s\S]*?app_version/s, 'submitItalianScore must send rich extra telemetry (not details)');
});
