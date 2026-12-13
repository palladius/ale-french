// Unit tests for src/exam-kit.js (EXAM-A shared exam state machine helpers).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const KIT = require('../src/exam-kit.js');

test('answer ledger scores a question only once (LOG-01 / LOG-16 / UX-01)', () => {
  const l = KIT.createAnswerLedger();
  assert.equal(l.record('silben:0:0', true), true);
  assert.equal(l.record('silben:0:0', true), false, 're-render must not re-score');
  assert.equal(l.record('silben:0:0', false), false);
  assert.equal(l.record('silben:0:1', false), true);
  assert.equal(l.size(), 2);
  assert.equal(l.correctCount(), 1);
  assert.equal(l.has('silben:0:0'), true);
});

test('exam result never exceeds 100% and wrong attempts lower the score (LOG-01 / LOG-09)', () => {
  assert.deepEqual(KIT.computeExamResult({ correct: 13, attempts: 13, deckLen: 10 }), { correct: 13, total: 13, pct: 100 });
  const r = KIT.computeExamResult({ correct: 1, attempts: 4, deckLen: 1 });
  assert.equal(r.total, 4);
  assert.ok(r.pct < 50, `1 right after 3 wrong must not be a pass: ${r.pct}%`);
  assert.ok(r.correct <= r.total);
  assert.equal(KIT.computeExamResult({ correct: 0, attempts: 0, deckLen: 0 }).total, 1);
});

test('medals: uiLang aware, Bronze needs ≥ 50% (UX-08 / UX-09)', () => {
  assert.equal(KIT.medalLabel(100, 'en'), '🥇 Gold');
  assert.equal(KIT.medalLabel(75, 'en'), '🥈 Silver');
  assert.equal(KIT.medalLabel(50, 'it'), '🥉 Bronzo');
  assert.doesNotMatch(KIT.medalLabel(0, 'it'), /Bronzo|Oro|Argento/);
  assert.doesNotMatch(KIT.medalLabel(49, 'en'), /Bronze/);
  assert.equal(KIT.stars(30), 0);
  assert.equal(KIT.pointsLabel(30, 'en'), '30 pts');
  assert.equal(KIT.pointsLabel(30, 'it'), '30 punti');
  assert.match(KIT.modeLabels('en').exam, /Medal Exam/);
});

test('shuffleNotIdentity never returns the original order and keeps elements (LOG-18)', () => {
  const syl = ['Schmet', 'ter', 'ling'];
  for (let i = 0; i < 200; i++) {
    const out = KIT.shuffleNotIdentity(syl);
    assert.notDeepEqual(out, syl);
    assert.deepEqual([...out].sort(), [...syl].sort());
  }
  // not a deterministic rotation
  const seen = new Set();
  for (let i = 0; i < 200; i++) seen.add(KIT.shuffleNotIdentity(syl).join('|'));
  assert.ok(seen.size >= 3, `expected several permutations, got ${[...seen]}`);
  assert.deepEqual(KIT.shuffleNotIdentity(['a']), ['a']);
});

test('normalizeAnswer: NFC + curly apostrophes (LOG-21)', () => {
  assert.equal(KIT.normalizeAnswer('e\u0301'), 'é');
  assert.equal(KIT.normalizeAnswer('  l’eau  '), "l'eau");
  assert.equal(KIT.normalizeAnswer('Ma\u0308dchen'), 'Mädchen');
});

test('French display spacing before ? ! (C-17)', () => {
  assert.equal(KIT.frenchPunctSpacing('Où est ton cartable bleu?', 'fr'), 'Où est ton cartable bleu\u202F?');
  assert.equal(KIT.frenchPunctSpacing('Quelle surprise !', 'fr'), 'Quelle surprise\u202F!');
  assert.equal(KIT.frenchPunctSpacing('Where is it?', 'en'), 'Where is it?');
});

test('is_bot only from explicit flag, never from the name (T15)', () => {
  const g = globalThis;
  const prev = { bot: g.__SLINGUAZZO_BOT, loc: g.location, pl: g.PuffinLogin, win: g.window };
  try {
    if (!g.window) g.window = g;
    g.PuffinLogin = { getCurrentUser: () => ({ id: 'guest', guest_name: 'Robot Abbott', guestName: 'Robot Abbott' }) };
    delete g.__SLINGUAZZO_BOT;
    const f = KIT.playerPayloadFields();
    assert.equal(f.extra.is_bot, false, 'a guest called "Robot" is not a bot');
    g.__SLINGUAZZO_BOT = true;
    assert.equal(KIT.playerPayloadFields().extra.is_bot, true);
  } finally {
    g.__SLINGUAZZO_BOT = prev.bot;
    g.PuffinLogin = prev.pl;
    if (prev.win === undefined) delete g.window;
  }
});
