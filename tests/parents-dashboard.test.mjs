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

test('1. parents-dashboard.js exists and exports pure calibration & aggregation helpers', () => {
  const modPath = path.join(ROOT_DIR, 'parents-dashboard.js');
  assert.ok(fs.existsSync(modPath), 'parents-dashboard.js must exist');
  const mod = require(modPath);
  for (const fn of ['classifyExamDifficulty', 'aggregateParentStats', 'extractTopMistakes', 'filterScoresByDateAndChild']) {
    assert.equal(typeof mod[fn], 'function', `parents-dashboard.js must export ${fn}`);
  }
});

test('2. classifyExamDifficulty flags >85% too-easy, 50-85% calibrated, <50% hard', () => {
  const { classifyExamDifficulty } = require(path.join(ROOT_DIR, 'parents-dashboard.js'));
  assert.equal(classifyExamDifficulty(0.95).status, 'too-easy');
  assert.equal(classifyExamDifficulty(0.86).status, 'too-easy');
  assert.equal(classifyExamDifficulty(0.85).status, 'calibrated');
  assert.equal(classifyExamDifficulty(0.70).status, 'calibrated');
  assert.equal(classifyExamDifficulty(0.50).status, 'calibrated');
  assert.equal(classifyExamDifficulty(0.49).status, 'hard');
  assert.equal(classifyExamDifficulty(0.20).status, 'hard');
});

test('3. aggregateParentStats & extractTopMistakes compute per-mode calibration, Ale vs Seby KPIs, and top mistakes', () => {
  const { aggregateParentStats, extractTopMistakes, filterScoresByDateAndChild } = require(path.join(ROOT_DIR, 'parents-dashboard.js'));
  const nowIso = new Date().toISOString();
  const sampleScores = [
    {
      player_id: 'ale',
      player_name: 'Alessandro',
      score: 1000,
      duration_sec: 42,
      created_at: nowIso,
      extra: {
        mode: 'it-articles',
        correct: 10,
        total: 10,
        right_answers: [{ expected: 'lo squalo', chosen: 'lo' }],
        wrong_answers: []
      }
    },
    {
      player_id: 'ale',
      player_name: 'Alessandro',
      score: 700,
      duration_sec: 58,
      created_at: nowIso,
      extra: {
        mode: 'deutsch-l1',
        correct: 7,
        total: 10,
        right_answers: [{ expected: 'der Apfel', chosen: 'der' }],
        wrong_answers: [
          { expected: 'das Auto', chosen: 'der' },
          { expected: 'das Auto', chosen: 'die' },
          { expected: 'die Maus', chosen: 'das' }
        ]
      }
    },
    {
      player_id: 'seby',
      player_name: 'Sebastian',
      score: 400,
      duration_sec: 65,
      created_at: nowIso,
      extra: {
        mode: 'deutsch-l4',
        correct: 4,
        total: 10,
        right_answers: [],
        wrong_answers: [{ expected: 'das Auto', chosen: 'der' }]
      }
    }
  ];

  const stats = aggregateParentStats(sampleScores);
  assert.equal(stats.byChild.ale.exams, 2);
  assert.equal(stats.byChild.seby.exams, 1);

  const itMode = stats.byMode.find((m) => m.mode === 'it-articles');
  assert.equal(itMode.calibration.status, 'too-easy');
  const deL1 = stats.byMode.find((m) => m.mode === 'deutsch-l1');
  assert.equal(deL1.calibration.status, 'calibrated');
  const deL4 = stats.byMode.find((m) => m.mode === 'deutsch-l4');
  assert.equal(deL4.calibration.status, 'hard');

  const mistakes = extractTopMistakes(sampleScores);
  assert.ok(mistakes.length >= 2);
  assert.equal(mistakes[0].expected, 'das Auto');
  assert.equal(mistakes[0].count, 3);

  const onlyAle = filterScoresByDateAndChild(sampleScores, { dateRange: 'all', child: 'ale' });
  assert.equal(onlyAle.length, 2);
});

test('4. parents.html mounts unified <puffin-header> & <puffin-footer>, loads parents-dashboard.js, and fetches live Cloud Run scores', () => {
  const htmlPath = path.join(ROOT_DIR, 'parents.html');
  assert.ok(fs.existsSync(htmlPath), 'parents.html must exist');
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.match(html, /<puffin-header\b/, 'parents.html must mount <puffin-header>');
  assert.match(html, /<puffin-footer\b/, 'parents.html must mount <puffin-footer>');
  assert.match(html, /src="src\/puffin-header\.js\?v=3"/, 'parents.html must load src/puffin-header.js?v=3');
  assert.match(html, /src="parents-dashboard\.js/, 'parents.html must load parents-dashboard.js');
  assert.doesNotMatch(html, /<header[\s>]/i, 'parents.html must NOT hand-code <header>');
  assert.doesNotMatch(html, /<footer[\s>]/i, 'parents.html must NOT hand-code <footer>');
  assert.ok(
    html.includes('https://puffin-login-932724269481.europe-west1.run.app/v1/scores?game_id=ale-french&limit=200'),
    'parents.html must fetch live scores from PuffinLogin Cloud Run endpoint'
  );
  assert.match(html, /Oggi/, 'parents.html must include Oggi date filter');
  assert.match(html, /Ultimi 7 giorni/, 'parents.html must include Ultimi 7 giorni date filter');
  assert.match(html, /Da ripassare a cena/, 'parents.html must include Parole più sbagliate section');
});

test('5. Cloud Run scores using ended_at / started_at (no created_at) are parsed for Oggi / 7d filters and Zurich timestamp display', () => {
  const { resolveScoreTimestamp, filterScoresByDateAndChild } = require(path.join(ROOT_DIR, 'parents-dashboard.js'));
  assert.equal(typeof resolveScoreTimestamp, 'function', 'parents-dashboard.js must export resolveScoreTimestamp');

  const now = new Date('2026-12-01T08:00:00.000Z');
  const cloudRunRow = {
    player_id: 'ale',
    score: 1000,
    ended_at: '2026-12-01T07:15:00.000Z',
    started_at: '2026-12-01T07:14:00.000Z'
  };
  assert.equal(resolveScoreTimestamp(cloudRunRow), '2026-12-01T07:15:00.000Z');
  assert.equal(filterScoresByDateAndChild([cloudRunRow], { dateRange: 'today', child: 'all', now }).length, 1);
  assert.equal(filterScoresByDateAndChild([cloudRunRow], { dateRange: '7d', child: 'all', now }).length, 1);

  const html = fs.readFileSync(path.join(ROOT_DIR, 'parents.html'), 'utf8');
  assert.match(html, /resolveScoreTimestamp\s*\(/, 'parents.html must format timestamps using resolveScoreTimestamp');
});
