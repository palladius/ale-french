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
  assert.match(html, /src="src\/puffin-header\.js\?v=[0-9a-z]+"/, 'parents.html must load src/puffin-header.js?v=5');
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

test('6. filterScoresByDateAndChild supports yesterday using Europe/Zurich calendar day', () => {
  const { filterScoresByDateAndChild, getZurichYesterdayKey } = require(path.join(ROOT_DIR, 'parents-dashboard.js'));
  assert.equal(typeof getZurichYesterdayKey, 'function', 'parents-dashboard.js must export getZurichYesterdayKey');

  // 2026-12-02 07:30 Zurich (CET = UTC+1) -> 2026-12-02T06:30:00Z
  const now = new Date('2026-12-02T06:30:00.000Z');
  assert.equal(getZurichYesterdayKey(now), '2026-12-01');

  const rows = [
    // Dec 1 07:16 Zurich -> yesterday
    { player_id: 'seby', score: 1700, ended_at: '2026-12-01T06:16:27.430Z' },
    // Dec 1 23:30 Zurich (22:30 UTC) -> still yesterday in Zurich!
    { player_id: 'ale', score: 1000, ended_at: '2026-12-01T22:30:00.000Z' },
    // Dec 2 00:30 Zurich (23:30 UTC Dec 1) -> today in Zurich, NOT yesterday!
    { player_id: 'ale', score: 900, ended_at: '2026-12-01T23:30:00.000Z' },
    // Nov 29 -> neither today nor yesterday
    { player_id: 'ale', score: 800, ended_at: '2026-11-29T08:14:49.787Z' }
  ];

  const yesterdayRows = filterScoresByDateAndChild(rows, { dateRange: 'yesterday', child: 'all', now });
  assert.equal(yesterdayRows.length, 2, 'Should return exactly the 2 Zurich Dec 1 exams');
  const todayRows = filterScoresByDateAndChild(rows, { dateRange: 'today', child: 'all', now });
  assert.equal(todayRows.length, 1, '23:30 UTC Dec 1 is 00:30 CET Dec 2 (today in Zurich)');
  const yesterdaySeby = filterScoresByDateAndChild(rows, { dateRange: 'yesterday', child: 'seby', now });
  assert.equal(yesterdaySeby.length, 1);
});

test('7. resolveInitialDateRange auto-selects yesterday when today has 0 exams, or 7d otherwise', () => {
  const { resolveInitialDateRange } = require(path.join(ROOT_DIR, 'parents-dashboard.js'));
  assert.equal(typeof resolveInitialDateRange, 'function', 'parents-dashboard.js must export resolveInitialDateRange');

  const now = new Date('2026-12-02T06:30:00.000Z'); // Dec 2 Zurich

  // Case A: Today has an exam -> 'today'
  const withToday = [{ player_id: 'ale', score: 1000, ended_at: '2026-12-02T06:00:00.000Z' }];
  const resToday = resolveInitialDateRange(withToday, { now });
  assert.equal(resToday.dateRange, 'today');
  assert.equal(resToday.autoFallback, false);

  // Case B: Today has 0 exams, Yesterday (Dec 1) has exams -> 'yesterday' + clear Italian pill message
  const onlyYesterday = [
    { player_id: 'seby', score: 1700, ended_at: '2026-12-01T06:16:27.430Z' },
    { player_id: 'ale', score: 1000, ended_at: '2026-12-01T06:25:08.299Z' }
  ];
  const resYesterday = resolveInitialDateRange(onlyYesterday, { now });
  assert.equal(resYesterday.dateRange, 'yesterday');
  assert.equal(resYesterday.autoFallback, true);
  assert.match(resYesterday.reason, /Nessun esame oggi.*Ieri/i);

  // Case C: Neither today nor yesterday has exams, but 3 days ago does -> '7d'
  const onlyThreeDaysAgo = [{ player_id: 'ale', score: 1700, ended_at: '2026-11-29T08:14:49.787Z' }];
  const res7d = resolveInitialDateRange(onlyThreeDaysAgo, { now });
  assert.equal(res7d.dateRange, '7d');
  assert.equal(res7d.autoFallback, true);
});

test('8. computeChildAchievements calculates medals, XP, Magic Cards, Seby Fulmine dei Suoni, and Ale Perfetto 10/10', () => {
  const { computeChildAchievements } = require(path.join(ROOT_DIR, 'parents-dashboard.js'));
  assert.equal(typeof computeChildAchievements, 'function', 'parents-dashboard.js must export computeChildAchievements');

  const sampleScores = [
    // Seby Dec 1: 10/10 in 38s (Gold + ⚡ Fulmine dei Suoni + 👑 Perfetto 10/10)
    {
      player_id: 'seby',
      score: 1700,
      duration_sec: 38,
      ended_at: '2026-12-01T06:16:27.430Z',
      extra: { mode: 'deutsch-l4', language: 'de', level: 4, correct: 10, total: 10 }
    },
    // Seby Dec 1: 4/10 deutsch-l3 (Bronze + 🦁 Sfida Plurali DE)
    {
      player_id: 'seby',
      score: 600,
      duration_sec: 379,
      ended_at: '2026-12-01T06:39:32.716Z',
      extra: { mode: 'deutsch-l3', language: 'de', level: 3, correct: 4, total: 10 }
    },
    // Seby Nov 29: 7/10 deutsch-l1 (Silver + 🎯 Maestro Articoli + 🔥 Maratoneta 3+ + 🌍 Poliglotta 2+ modes)
    {
      player_id: 'seby',
      score: 730,
      duration_sec: 117,
      ended_at: '2026-11-29T10:52:14.832Z',
      extra: { mode: 'deutsch-l1', language: 'de', level: 1, correct: 7, total: 10 }
    },
    // Ale Dec 1: 1000pt (Gold + 👑 Perfetto 10/10, 210s -> NOT Fulmine dei Suoni)
    {
      player_id: 'ale',
      score: 1000,
      duration_sec: 210,
      ended_at: '2026-12-01T06:25:08.299Z',
      extra: {}
    },
    // Ale Dec 1: 6/10 deutsch-l1 (Bronze + 🎯 Maestro Articoli)
    {
      player_id: 'ale',
      score: 800,
      duration_sec: 84,
      ended_at: '2026-12-01T06:22:04.441Z',
      extra: { mode: 'deutsch-l1', language: 'de', level: 1, correct: 6, total: 10 }
    }
  ];

  const sampleCards = [
    { player_id: 'ale', card_id: 'tubature:fratelli', count: 2 },
    { player_id: 'ale', card_id: 'tubature:maialino', count: 4 },
    { player_id: 'seby', card_id: 'tubature:hotwheel', count: 3 }
  ];

  const sebyAch = computeChildAchievements(sampleScores, 'seby', sampleCards);
  assert.equal(sebyAch.totalExams, 3);
  assert.equal(sebyAch.bestScore, 1700);
  assert.equal(sebyAch.totalXP, 3030);
  assert.deepEqual(sebyAch.medals, { gold: 1, silver: 1, bronze: 1 });
  assert.equal(sebyAch.magicCards.unique, 1);
  assert.equal(sebyAch.magicCards.total, 3);

  const byId = (list, id) => list.find((b) => b.id === id);
  assert.equal(byId(sebyAch.badges, 'speed-lightning').earned, true, 'Seby must earn ⚡ Fulmine dei Suoni (10/10 in 38s)');
  assert.equal(byId(sebyAch.badges, 'perfect-10').earned, true, 'Seby must earn 👑 Perfetto 10/10');
  assert.equal(byId(sebyAch.badges, 'de-plurals').earned, true, 'Seby must earn 🦁 Sfida Plurali DE');
  assert.equal(byId(sebyAch.badges, 'articles-master').earned, true, 'Seby must earn 🎯 Maestro Articoli');
  assert.equal(byId(sebyAch.badges, 'marathon-3').earned, true, 'Seby must earn 🔥 Maratoneta (3+ Esami)');
  assert.equal(byId(sebyAch.badges, 'polyglot').earned, true, 'Seby must earn 🌍 Poliglotta (2+ modes)');

  const aleAch = computeChildAchievements(sampleScores, 'ale', sampleCards);
  assert.equal(aleAch.totalExams, 2);
  assert.equal(aleAch.bestScore, 1000);
  assert.equal(aleAch.totalXP, 1800);
  assert.deepEqual(aleAch.medals, { gold: 1, silver: 0, bronze: 1 });
  assert.equal(aleAch.magicCards.unique, 2);
  assert.equal(aleAch.magicCards.total, 6);
  assert.equal(byId(aleAch.badges, 'perfect-10').earned, true, 'Ale must earn 👑 Perfetto 10/10');
  assert.equal(byId(aleAch.badges, 'speed-lightning').earned, false, 'Ale 1000pt in 210s must NOT earn ⚡ Fulmine dei Suoni');
  assert.equal(byId(aleAch.badges, 'de-plurals').earned, false, 'Ale has no deutsch-l3 in sample');
  assert.equal(byId(aleAch.badges, 'marathon-3').earned, false, 'Ale has only 2 exams in sample');
});

test('9. Parent Lock Gate unlocks for riccardo/kate, session flag, ?unlock=1, and valid family passphrases', () => {
  const { isAuthorizedParentUser, validateParentPassphrase, isParentDashboardUnlocked } = require(path.join(ROOT_DIR, 'parents-dashboard.js'));
  assert.equal(typeof isAuthorizedParentUser, 'function');
  assert.equal(typeof validateParentPassphrase, 'function');
  assert.equal(typeof isParentDashboardUnlocked, 'function');

  // Authorized parent users
  assert.equal(isAuthorizedParentUser('riccardo'), true);
  assert.equal(isAuthorizedParentUser('Kate'), true);
  assert.equal(isAuthorizedParentUser('ale'), false);
  assert.equal(isAuthorizedParentUser('seby'), false);
  assert.equal(isAuthorizedParentUser(null), false);

  // Passphrases (case-insensitive)
  for (const ok of ['papino', 'PAPINO', 'kate', 'Kate', 't27', 'T27', 'slinguazzo', '  Slinguazzo  ']) {
    assert.equal(validateParentPassphrase(ok), true, `Passphrase "${ok}" must unlock`);
  }
  for (const bad of ['', 'ale', 'seby', '1234', 'wrong']) {
    assert.equal(validateParentPassphrase(bad), false, `Passphrase "${bad}" must be rejected`);
  }

  // Combined gate evaluation
  assert.equal(isParentDashboardUnlocked({ activeUser: null, sessionUnlocked: null, search: '' }), false);
  assert.equal(isParentDashboardUnlocked({ activeUser: 'ale', sessionUnlocked: '0', search: '' }), false);
  assert.equal(isParentDashboardUnlocked({ activeUser: 'riccardo', sessionUnlocked: null, search: '' }), true);
  assert.equal(isParentDashboardUnlocked({ activeUser: 'kate', sessionUnlocked: null, search: '' }), true);
  assert.equal(isParentDashboardUnlocked({ activeUser: 'ale', sessionUnlocked: '1', search: '' }), true);
  assert.equal(isParentDashboardUnlocked({ activeUser: null, sessionUnlocked: null, search: '?unlock=1' }), true);
});

test('10. parents.html wires Lock Gate, Ieri filter, smart auto-default, Achievements Wall, and /v1/cards fetch', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'parents.html'), 'utf8');
  assert.match(html, /Area Privata Genitori/, 'parents.html must render Private Parents Lock Gate');
  assert.match(html, /id="parentLockGate"/, 'parents.html must have #parentLockGate');
  assert.match(html, /id="btnLockParents"/, 'parents.html must have Blocca button in top bar');
  assert.match(html, /slinguazzo_parent_unlocked/, 'parents.html must persist unlock in sessionStorage');
  assert.match(html, /data-range="yesterday"/, 'parents.html must have explicit Ieri date filter button');
  assert.match(html, /resolveInitialDateRange\s*\(/, 'parents.html must use smart auto-default resolveInitialDateRange');
  assert.match(html, /Bacheca Achievement/, 'parents.html must render Achievements & Trophy Cabinet');
  assert.match(html, /computeChildAchievements\s*\(/, 'parents.html must call computeChildAchievements');
  assert.ok(
    html.includes('https://puffin-login-932724269481.europe-west1.run.app/v1/cards'),
    'parents.html must fetch /v1/cards for Magic Cards counts'
  );
});
