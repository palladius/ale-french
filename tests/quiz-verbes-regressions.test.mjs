// Fast (no-browser) guards for the quiz.html / verbes.html fixes.
// The behavioural regressions live in tests/e2e/test_quiz_verbes.py (run by e2e-browser.test.mjs);
// this file keeps a cheap safety net for CI machines without Chrome.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const U = require(path.join(ROOT, 'src', 'game-utils.js'));
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

function inlineScript(html) {
  // The page's main inline <script> (the largest one without a src attribute).
  const blocks = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  return blocks.sort((a, b) => b.length - a.length)[0];
}

for (const page of ['quiz.html', 'verbes.html']) {
  test(`${page}: loads game-utils before the page script and parses`, () => {
    const html = read(page);
    const utilsIdx = html.indexOf('src="src/game-utils.js');
    assert.ok(utilsIdx > 0, 'game-utils.js not loaded');
    const script = inlineScript(html);
    assert.ok(utilsIdx < html.indexOf(script), 'game-utils.js must load before the inline script');
    assert.doesNotThrow(() => new vm.Script(script), 'inline script must parse');
  });

  test(`${page}: no biased sort-shuffles remain (LOG-23)`, () => {
    const script = inlineScript(read(page));
    assert.doesNotMatch(script, /\.sort\(\s*\(\)\s*=>\s*(0\.5\s*-\s*Math\.random\(\)|Math\.random\(\)\s*-\s*0\.5)\s*\)/);
  });
}

test('LOG-23: shared shuffle puts the correct answer in every slot ~uniformly (4 and 3 options)', () => {
  let a = 12345; // mulberry32: deterministic, good-quality PRNG
  const rng = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (const n of [4, 3]) {
    const counts = new Array(n).fill(0);
    const N = 20000;
    for (let i = 0; i < N; i++) {
      const opts = U.shuffle(['OK', ...Array.from({ length: n - 1 }, (_, k) => `d${k}`)], rng);
      counts[opts.indexOf('OK')]++;
    }
    const exp = N / n;
    const chi2 = counts.reduce((s, c) => s + ((c - exp) ** 2) / exp, 0);
    assert.ok(chi2 < 16, `chi2=${chi2.toFixed(2)} counts=${counts}`);
  }
});

test('T15: isBotRun ignores names like Robot/Abbott/Talbot', () => {
  for (const name of ['Robot', 'Abbott', 'Talbot']) {
    assert.equal(U.isBotRun({ search: `?player=${name}`, botFlag: undefined }), false);
  }
  assert.equal(U.isBotRun({ search: '', botFlag: true }), true);
});
