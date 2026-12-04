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

function loadP3Data() {
  return require('../german-p3-data.js');
}

test('1. german-p3-data.js exports all 7 Quest stages and core helper utilities', () => {
  const data = loadP3Data();
  assert.equal(data.AUDIO_BASE, 'audio/de/p3/');
  assert.equal(typeof data.p3PhraseToSlug, 'function');
  assert.equal(typeof data.getP3AudioPath, 'function');
  assert.equal(typeof data.tokenizePhonics, 'function');
  assert.equal(typeof data.collectAllAudioPhrases, 'function');

  assert.equal(data.STAGES.length, 7);
  const stageIds = data.STAGES.map((s) => s.id);
  assert.deepEqual(stageIds, [
    'silben',
    'abc',
    'satzarten',
    'artikelCases',
    'adjektive',
    'rechtschreiben',
    'lesetraining'
  ]);
  for (const s of data.STAGES) {
    assert.ok(s.tab && s.route && s.title && s.img && s.color);
    assert.ok(s.img.startsWith('images/hub/de-p3-'), `Unexpected stage image path: ${s.img}`);
  }

  assert.equal(data.p3PhraseToSlug('Känguru'), 'kaenguru');
  assert.equal(data.p3PhraseToSlug('Elefantenfuß'), 'elefantenfuss');
  assert.equal(data.getP3AudioPath('Känguru'), 'audio/de/p3/kaenguru.mp3');
});

test('2. Module 1 (silben): >=9 multi-syllable arcWords with splitIndices (ZERO monosyllables), Golden Rule, 24 gridWords (1-5), 3 giantWords (6)', () => {
  const { silben } = loadP3Data();
  assert.ok(silben.arcWords.length >= 9, `Expected >= 9 multi-syllable arcWords, got ${silben.arcWords.length}`);

  for (const item of silben.arcWords) {
    assert.ok(item.syllables.length >= 2, `Monosyllable forbidden in arcWords: ${item.word}`);
    assert.equal(item.syllables.join(''), item.word, `Syllables mismatch for ${item.word}`);
    assert.equal(item.count, item.syllables.length, `Count mismatch for ${item.word}`);
    assert.ok(Array.isArray(item.splitIndices), `Missing splitIndices for ${item.word}`);
    assert.equal(
      item.splitIndices.length,
      item.syllables.length - 1,
      `splitIndices length mismatch for ${item.word}`
    );
    const bounds = [0, ...item.splitIndices, item.word.length];
    const sliced = [];
    for (let i = 0; i < bounds.length - 1; i++) {
      assert.ok(bounds[i] < bounds[i + 1], `Non-increasing splitIndices for ${item.word}`);
      sliced.push(item.word.slice(bounds[i], bounds[i + 1]));
    }
    assert.deepEqual(sliced, item.syllables, `splitIndices do not reconstruct syllables for ${item.word}`);
    assert.ok(item.img && item.it && item.audioSlug, `Missing metadata for ${item.word}`);
    assert.ok(Array.isArray(item.phonics) && item.phonics.length > 0, `Missing phonics for ${item.word}`);
  }

  assert.deepEqual(silben.goldenRule.answers, ['Vokal', 'Umlaut', 'Zwielaut']);
  assert.equal(
    silben.goldenRule.fullText,
    'In jeder Silbe befindet sich stets ein Vokal, Umlaut oder Zwielaut.'
  );

  assert.equal(silben.gridWords.length, 24);
  for (const item of silben.gridWords) {
    assert.equal(item.syllables.join(''), item.word, `Grid syllables mismatch for ${item.word}`);
    assert.equal(item.count, item.syllables.length, `Grid count mismatch for ${item.word}`);
    assert.ok(item.count >= 1 && item.count <= 5, `Grid count out of range for ${item.word}`);
    assert.ok(item.audioSlug, `Missing audioSlug for ${item.word}`);
  }

  assert.equal(silben.giantWords.length, 3);
  for (const item of silben.giantWords) {
    assert.equal(item.syllables.join(''), item.word, `Giant syllables mismatch for ${item.word}`);
    assert.equal(item.count, 6, `Expected 6 syllables for ${item.word}`);
    assert.ok(item.audioSlug, `Missing audioSlug for ${item.word}`);
  }
});

test('3. Module 2 (abc): 9 neighbors, 6 sequences, and 6 themed 4-word ABC sort groups', () => {
  const { abc } = loadP3Data();
  assert.equal(abc.alphabet.length, 26);

  assert.equal(abc.neighbors.length, 9);
  const expectedTargets = ['K', 'R', 'Y', 'C', 'G', 'M', 'V', 'E', 'J'];
  assert.deepEqual(abc.neighbors.map((n) => n.target), expectedTargets);
  for (const n of abc.neighbors) {
    const idx = abc.alphabet.indexOf(n.target);
    assert.ok(idx > 0 && idx < 25);
    assert.equal(n.prev, abc.alphabet[idx - 1]);
    assert.equal(n.next, abc.alphabet[idx + 1]);
  }

  assert.equal(abc.sequences.length, 6);
  for (const seq of abc.sequences) {
    let ansIdx = 0;
    const filled = seq.slots.map((s) => (s === null ? seq.answers[ansIdx++] : s));
    assert.equal(ansIdx, seq.answers.length, `Answer count mismatch in ${seq.id}`);
    assert.deepEqual(filled, seq.full, `Filled sequence mismatch in ${seq.id}`);
    // Verify strictly increasing alphabet order (treating 'Qu' as 'Q')
    const indices = filled.map((ch) => abc.alphabet.indexOf(ch === 'Qu' ? 'Q' : ch));
    for (let i = 1; i < indices.length; i++) {
      assert.equal(indices[i], indices[i - 1] + 1, `Non-consecutive sequence in ${seq.id}`);
    }
  }

  assert.equal(abc.sortGroups.length, 6);
  for (const g of abc.sortGroups) {
    assert.equal(g.items.length, 4, `Expected 4 items in ${g.id}`);
    assert.equal(g.scrambled.length, 4);
    assert.equal(g.sorted.length, 4);

    const computedSorted = [...g.scrambled].sort((a, b) => a.localeCompare(b, 'de'));
    assert.deepEqual(g.sorted, computedSorted, `Incorrect German ABC sort in ${g.id}`);
    assert.notDeepEqual(g.scrambled, g.sorted, `Scrambled order should differ from sorted in ${g.id}`);

    const itemWords = g.items.map((it) => it.word).sort((a, b) => a.localeCompare(b, 'de'));
    assert.deepEqual(itemWords, g.sorted, `Items words mismatch in ${g.id}`);
    for (const it of g.items) {
      assert.ok(it.emoji && it.color && it.bg && it.it && it.audioSlug);
    }
  }
});

test('4. Module 3 (satzarten): 3 rules, 9 PDF sentences, and 6 sentence builders (2 per type)', () => {
  const { satzarten } = loadP3Data();
  assert.equal(satzarten.rules.length, 3);
  assert.deepEqual(satzarten.rules.map((r) => r.punct), ['.', '?', '!']);

  assert.equal(satzarten.sentences.length, 9);
  for (const s of satzarten.sentences) {
    assert.ok(['.', '?', '!'].includes(s.punctuation));
    assert.equal(`${s.textWithoutPunct}${s.punctuation}`, s.fullText);
    assert.ok(s.audioSlug && s.it);
  }

  assert.equal(satzarten.builders.length, 6);
  const byType = { Aussagesatz: 0, Fragesatz: 0, Aufforderungssatz: 0 };
  for (const b of satzarten.builders) {
    byType[b.type] = (byType[b.type] || 0) + 1;
    assert.equal(`${b.tokens.join(' ')}${b.punctuation}`, b.fullText);
    assert.notDeepEqual(b.scrambled, b.tokens, `Builder ${b.id} must be scrambled`);
    assert.deepEqual([...b.scrambled].sort(), [...b.tokens].sort());
    assert.ok(b.audioSlug && b.it);
  }
  assert.deepEqual(byType, { Aussagesatz: 2, Fragesatz: 2, Aufforderungssatz: 2 });
});

test('5. Module 4 (artikelCases): 17 new PDF nouns, 4 def/indef pairs, and 4 storybook case sentences', () => {
  const { artikelCases } = loadP3Data();
  assert.equal(artikelCases.nouns.length, 17);
  const expectedWords = [
    'Planet', 'Kanne', 'Nudel', 'Tee', 'Butter', 'Salz', 'Märchen', 'Lupe',
    'Pause', 'Wald', 'Schiff', 'Anker', 'Schule', 'Monster', 'Hut', 'Ohr', 'Rakete'
  ];
  assert.deepEqual(artikelCases.nouns.map((n) => n.word), expectedWords);
  for (const n of artikelCases.nouns) {
    assert.ok(['der', 'die', 'das'].includes(n.article));
    assert.equal(n.indef, n.article === 'die' ? 'eine' : 'ein');
    assert.ok(n.img.startsWith('images/de/p3/') && n.it && n.audioSlug && n.wordAudioSlug);
  }

  assert.equal(artikelCases.defIndefPairs.length, 4);
  assert.deepEqual(artikelCases.defIndefPairs.map((p) => p.word), ['Katze', 'Hut', 'Ohr', 'Rakete']);

  assert.equal(artikelCases.caseSentences.length, 4);
  assert.deepEqual(artikelCases.caseSentences.map((c) => c.answers), [
    ['eine'],
    ['eine'],
    ['einem'],
    ['einen', 'ein']
  ]);
  for (const c of artikelCases.caseSentences) {
    assert.equal(c.parts.length, c.answers.length + 1);
    let reconstructed = '';
    for (let i = 0; i < c.answers.length; i++) {
      reconstructed += c.parts[i] + c.answers[i];
    }
    reconstructed += c.parts[c.parts.length - 1];
    assert.equal(reconstructed, c.fullText);
    assert.ok(c.audioSlug && c.hint && c.it);
  }
});

test('6. Module 5 (adjektive): >=20 adjectives (12 PDF + expanded pool), 6 noun-phrase fill-ins, and 8 opposites', () => {
  const { adjektive } = loadP3Data();
  assert.ok(adjektive.words.length >= 20, `Expected >= 20 adjectives for 10-run variability, got ${adjektive.words.length}`);
  const expectedPdfAdj = [
    'wild', 'witzig', 'kalt', 'sauer', 'langsam', 'schnell',
    'reif', 'nass', 'warm', 'fröhlich', 'rund', 'bunt'
  ];
  const adjSet = new Set(adjektive.words.map((a) => a.word));
  assert.equal(adjSet.size, adjektive.words.length, 'Duplicate adjectives found');
  for (const req of expectedPdfAdj) {
    assert.ok(adjSet.has(req), `Missing PDF adjective: ${req}`);
  }
  for (const a of adjektive.words) {
    assert.ok(a.img && a.img.startsWith('images/de/') && a.it && a.hint && a.audioSlug, `Invalid metadata for adjective ${a.word}`);
    const fullImg = path.join(ROOT_DIR, a.img);
    assert.ok(fs.existsSync(fullImg) && fs.statSync(fullImg).size > 5000, `Missing/tiny image ${a.img} for adjective ${a.word}`);
  }

  assert.equal(adjektive.nounPhrases.length, 6);
  for (const p of adjektive.nounPhrases) {
    assert.ok(p.choices.includes(p.best), `Best choice missing in choices for ${p.id}`);
    assert.ok(p.accepted.includes(p.best), `Best choice missing in accepted for ${p.id}`);
    assert.equal(p.template.replace('___', p.best), p.fullText);
    assert.ok(p.audioSlug && p.it);
  }

  assert.equal(adjektive.opposites.length, 8);
  for (const o of adjektive.opposites) {
    assert.ok(o.left && o.right && o.itLeft && o.itRight && o.audioSlugLeft && o.audioSlugRight);
  }
});

test('7. Module 6 (rechtschreiben): >=18 balanced St/Sp/none words, 20 balanced i-vs-ie words (50/50), and >=15 -en/-er/-el words with stems', () => {
  const { rechtschreiben } = loadP3Data();
  assert.ok(rechtschreiben.stSpWords.length >= 18, `Expected >= 18 St/Sp/none words, got ${rechtschreiben.stSpWords.length}`);
  const stCount = rechtschreiben.stSpWords.filter((w) => w.category === 'st').length;
  const spCount = rechtschreiben.stSpWords.filter((w) => w.category === 'sp').length;
  const noneCount = rechtschreiben.stSpWords.filter((w) => w.category === 'none').length;
  assert.ok(stCount >= 6 && spCount >= 6 && noneCount >= 5, `Unbalanced St/Sp/none counts: st=${stCount}, sp=${spCount}, none=${noneCount}`);
  for (const w of rechtschreiben.stSpWords) {
    assert.ok(['st', 'sp', 'none'].includes(w.category), `Invalid category for ${w.word}`);
    if (w.category === 'none') {
      assert.deepEqual(w.highlightIndices, []);
    } else {
      assert.equal(w.highlightIndices.length, 2);
      const slice = w.word.slice(w.highlightIndices[0], w.highlightIndices[1] + 1).toLowerCase();
      assert.equal(slice, w.category, `Highlight mismatch for ${w.word}`);
    }
    assert.ok(w.img && w.it && w.audioSlug);
    const fullImg = path.join(ROOT_DIR, w.img);
    assert.ok(fs.existsSync(fullImg) && fs.statSync(fullImg).size > 5000, `Missing/tiny image ${w.img} for ${w.word}`);
  }

  assert.ok(rechtschreiben.ieWords.length >= 20, `ieWords must have >= 20 words (10 i + 10 ie), got ${rechtschreiben.ieWords.length}`);
  const iCount = rechtschreiben.ieWords.filter((w) => w.answer === 'i').length;
  const ieCount = rechtschreiben.ieWords.filter((w) => w.answer === 'ie').length;
  assert.equal(iCount, ieCount, `Expected exact 50/50 split in ieWords, got i=${iCount}, ie=${ieCount}`);
  assert.ok(
    iCount / rechtschreiben.ieWords.length >= 0.4,
    `Anti-trivial guard: expected >= 40% 'i' words, got ${iCount}/${rechtschreiben.ieWords.length}`
  );
  assert.ok(
    ieCount / rechtschreiben.ieWords.length >= 0.4,
    `Anti-trivial guard: expected >= 40% 'ie' words, got ${ieCount}/${rechtschreiben.ieWords.length}`
  );
  for (const w of rechtschreiben.ieWords) {
    assert.ok(['i', 'ie'].includes(w.answer), `Invalid i/ie answer for ${w.word}`);
    assert.equal(w.missing, w.answer, `missing should match answer for ${w.word}`);
    assert.equal(typeof w.displayBefore, 'string', `Missing displayBefore for ${w.word}`);
    assert.equal(typeof w.displayAfter, 'string', `Missing displayAfter for ${w.word}`);
    assert.equal(
      `${w.displayBefore}${w.answer}${w.displayAfter}`.toLowerCase(),
      w.word.toLowerCase(),
      `displayBefore + answer + displayAfter must reconstruct ${w.word}`
    );
    assert.ok(w.ruleHint && w.ruleHint.length > 8, `Missing ruleHint for ${w.word}`);
    assert.ok(w.img && w.it && w.audioSlug, `Missing metadata for ${w.word}`);
    const fullImgPath = path.join(ROOT_DIR, w.img);
    assert.ok(fs.existsSync(fullImgPath) && fs.statSync(fullImgPath).size > 5000, `Missing/tiny image ${w.img} for ${w.word}`);
  }

  assert.ok(rechtschreiben.endingWords.length >= 15, `Expected >= 15 endingWords, got ${rechtschreiben.endingWords.length}`);
  const nonBonus = rechtschreiben.endingWords.filter((w) => !w.bonus);
  const bonus = rechtschreiben.endingWords.filter((w) => w.bonus);
  assert.equal(nonBonus.length, 6);
  assert.ok(bonus.length >= 9);
  for (const w of rechtschreiben.endingWords) {
    assert.ok(['en', 'er', 'el'].includes(w.ending));
    assert.ok(typeof w.stem === 'string' && w.stem.length >= 2, `Missing stem for ${w.word}`);
    assert.equal(`${w.stem}${w.ending}`, w.word);
    assert.ok(w.audioSlug && w.it);
  }
});

test('8. Module 7 (lesetraining): SCHNABELTIER decoding + 7 autumn scene True/False statements', () => {
  const { lesetraining } = loadP3Data();
  assert.equal(lesetraining.secretWord, 'SCHNABELTIER');
  assert.equal(lesetraining.readOrder, 'bottom-to-top');
  assert.equal(lesetraining.winImage, 'images/de/p3/schnabeltier-win.jpg');
  assert.equal(lesetraining.secretStatements.length, 12);

  const decoded = lesetraining.secretStatements
    .map((s) => (s.isTrue ? s.letterRichtig : s.letterFalsch))
    .reverse()
    .join('');
  assert.equal(decoded, 'SCHNABELTIER', `Decoded secret word must be SCHNABELTIER, got ${decoded}`);

  const secretTrue = lesetraining.secretStatements.filter((s) => s.isTrue).length;
  const secretFalse = lesetraining.secretStatements.filter((s) => !s.isTrue).length;
  assert.ok(secretTrue > 0 && secretFalse > 0, 'secretStatements must contain both richtig and falsch');

  for (const s of lesetraining.secretStatements) {
    assert.ok(typeof s.isTrue === 'boolean' && s.text && s.audioSlug && s.it && s.explanation);
  }

  assert.equal(lesetraining.autumnScene.img, 'images/de/p3/autumn-scene.jpg');
  assert.equal(lesetraining.autumnScene.statements.length, 7);
  const trueCount = lesetraining.autumnScene.statements.filter((s) => s.isTrue).length;
  const falseCount = lesetraining.autumnScene.statements.filter((s) => !s.isTrue).length;
  assert.equal(trueCount, 4, 'Autumn scene should have 4 true statements');
  assert.equal(falseCount, 3, 'Autumn scene should have 3 false statements');
  for (const s of lesetraining.autumnScene.statements) {
    assert.ok(typeof s.isTrue === 'boolean' && s.text && s.audioSlug && s.it && s.explanation);
  }
});

test('9. 100% static gemini-3.8-flash-tts MP3 coverage + ID3 metadata + manifest.json in audio/de/p3/', () => {
  const data = loadP3Data();
  const manifestPath = path.join(ROOT_DIR, 'audio', 'de', 'p3', 'manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'audio/de/p3/manifest.json must exist');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.model, 'gemini-3.8-flash-tts');
  assert.equal(manifest.voiceName, 'Aoede');

  const allPhrases = data.collectAllAudioPhrases();
  assert.ok(allPhrases.length >= 120, `Expected >= 120 unique P3 audio clips, got ${allPhrases.length}`);

  for (const entry of allPhrases) {
    const mp3Path = path.join(ROOT_DIR, 'audio', 'de', 'p3', `${entry.slug}.mp3`);
    assert.ok(fs.existsSync(mp3Path), `Missing P3 MP3 for "${entry.text}" (${mp3Path})`);
    const stat = fs.statSync(mp3Path);
    assert.ok(stat.size > 1000, `MP3 too small (${stat.size} bytes) for "${entry.text}"`);
    const raw = fs.readFileSync(mp3Path).toString('latin1').toLowerCase();
    assert.ok(
      raw.includes('created with gemini 3.8') || raw.includes('gemini-3.8-flash-tts'),
      `Missing gemini-3.8-flash-tts ID3 metadata in ${mp3Path}`
    );
    const clip = manifest.clips[entry.slug];
    assert.ok(clip, `Missing manifest.json entry for "${entry.text}" (${entry.slug})`);
    assert.equal(clip.model, 'gemini-3.8-flash-tts');
    assert.equal(clip.file, `audio/de/p3/${entry.slug}.mp3`);
  }
});

test('10. 10-Run Variability Guard: drawing 10-question decks from expanded pools yields rich subset & order diversity', () => {
  const data = loadP3Data();

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawDeck(pool, size, rng) {
    const copy = [...pool];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, size);
  }

  const pools = [
    { name: 'adjektive.words', items: data.adjektive.words, minUnion: 17, minSubsets: 8 },
    { name: 'rechtschreiben.stSpWords', items: data.rechtschreiben.stSpWords, minUnion: 17, minSubsets: 8 },
    { name: 'rechtschreiben.ieWords', items: data.rechtschreiben.ieWords, minUnion: 17, minSubsets: 8 },
    { name: 'rechtschreiben.endingWords', items: data.rechtschreiben.endingWords, minUnion: 14, minSubsets: 7 }
  ];

  const rng = mulberry32(20261204);
  for (const { name, items, minUnion, minSubsets } of pools) {
    const unionIds = new Set();
    const subsetSignatures = new Set();
    const orderSignatures = new Set();

    for (let run = 0; run < 10; run++) {
      const deck = drawDeck(items, 10, rng);
      const ids = deck.map((x) => x.id);
      assert.equal(new Set(ids).size, 10, `Duplicate item in 10-question deck for ${name}`);
      ids.forEach((id) => unionIds.add(id));
      subsetSignatures.add([...ids].sort().join(','));
      orderSignatures.add(ids.join(','));
    }

    assert.ok(
      unionIds.size >= minUnion,
      `${name}: 10 runs covered only ${unionIds.size}/${items.length} unique items (expected >= ${minUnion})`
    );
    assert.ok(
      subsetSignatures.size >= minSubsets,
      `${name}: 10 runs yielded only ${subsetSignatures.size} distinct subsets (expected >= ${minSubsets})`
    );
    assert.equal(
      orderSignatures.size,
      10,
      `${name}: expected 10/10 distinct question orders across 10 runs`
    );
  }
});
