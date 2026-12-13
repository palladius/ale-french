import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const U = require(path.join(ROOT_DIR, 'src', 'game-utils.js'));

test('game-utils: shuffle is a non-mutating Fisher-Yates permutation', () => {
  const src = [1, 2, 3, 4, 5, 6, 7, 8];
  const copy = src.slice();
  const out = U.shuffle(src);
  assert.deepEqual(src, copy, 'input must not be mutated');
  assert.notEqual(out, src);
  assert.deepEqual(out.slice().sort((a, b) => a - b), copy);
  // deterministic rng: always pick j=0 → known permutation
  assert.deepEqual(U.shuffle([1, 2, 3, 4], () => 0), [2, 3, 4, 1]);
  assert.deepEqual(U.shuffle([], Math.random), []);
  assert.deepEqual(U.shuffle(null), []);
});

test('game-utils: shuffle is unbiased (each element reaches every slot)', () => {
  let seed = 42;
  const rng = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const counts = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  for (let k = 0; k < 8000; k++) {
    U.shuffle([0, 1, 2, 3], rng).forEach((v, slot) => counts[v][slot]++);
  }
  for (const row of counts) for (const c of row) assert.ok(c > 1700 && c < 2300, `biased count ${c}`);
});

test('game-utils: safeParseJSON never throws', () => {
  assert.deepEqual(U.safeParseJSON('{"a":1}', null), { a: 1 });
  assert.equal(U.safeParseJSON('{broken', 'fb'), 'fb');
  assert.equal(U.safeParseJSON(null, 7), 7);
  assert.equal(U.safeParseJSON(undefined, 7), 7);
  assert.equal(U.safeParseJSON('', 7), 7);
  assert.equal(U.safeParseJSON('null', 7), null);
});

test('game-utils: createTimerBag.clearAll cancels every pending timer', async () => {
  const bag = U.createTimerBag();
  let fired = 0;
  bag.set(() => fired++, 10);
  bag.set(() => fired++, 20);
  assert.equal(bag.size(), 2);
  bag.clearAll();
  assert.equal(bag.size(), 0);
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(fired, 0);
  bag.set(() => fired++, 5);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(fired, 1);
  assert.equal(bag.size(), 0);
});

test('game-utils: normalizeAnswer (NFC, trim, spaces, curly quotes)', () => {
  assert.equal(U.normalizeAnswer('  l\u2019armadio  '), "l'armadio");
  assert.equal(U.normalizeAnswer('e\u0301te\u0301'), '\u00e9t\u00e9');
  assert.equal(U.normalizeAnswer('je   suis\u00a0\tlà'), 'je suis là');
  assert.equal(U.normalizeAnswer('\u201Chi\u201D'), '"hi"');
  assert.equal(U.normalizeAnswer(null), '');
});

test('game-utils: isBotRun only via ?bot=1 or __SLINGUAZZO_BOT, never by name', () => {
  assert.equal(U.isBotRun({ search: '?bot=1' }), true);
  assert.equal(U.isBotRun({ search: '?lang=fr&bot=true' }), true);
  assert.equal(U.isBotRun({ search: '', botFlag: true }), true);
  assert.equal(U.isBotRun({ search: '?bot=0' }), false);
  assert.equal(U.isBotRun({ search: '', botFlag: 'yes' }), false);
  const robot = { getCurrentUser: () => ({ id: 'guest', guest_name: 'Robot Abbott' }) };
  assert.equal(U.isBotRun({ search: '', puffinLogin: robot }), false);
});

test('game-utils: resolvePlayer prefers PuffinLogin user, then profile, else null', () => {
  const store = (v) => ({ getItem: (k) => (k === 'french_active_user' ? v : null) });
  const pl = { getCurrentUser: () => ({ id: 'ale', name: 'Alessandro' }) };
  assert.deepEqual(U.resolvePlayer({ puffinLogin: pl, storage: store('seby') }), { id: 'ale', name: 'Alessandro', guestName: null, source: 'puffin-login' });
  const guest = { getCurrentUser: () => ({ id: 'guest', guest_name: 'Nonna' }) };
  assert.equal(U.resolvePlayer({ puffinLogin: guest }).guestName, 'Nonna');
  assert.deepEqual(U.resolvePlayer({ puffinLogin: { getCurrentUser: () => null }, storage: store('seby') }), { id: 'seby', name: 'Sebastian', guestName: null, source: 'profile' });
  assert.equal(U.resolvePlayer({ storage: store(null) }), null);
  assert.equal(U.resolvePlayer({ puffinLogin: { getCurrentUser: () => { throw new Error('x'); } } }), null);
});
