import test from 'node:test';
import assert from 'node:assert/strict';
import {
  inferLanguage,
  filterWeeklyScores,
  computeWeeklyReport,
  generateRemediationPlan,
  formatPlanMarkdown
} from '../parents-portal/lib/weekly-analytics.mjs';
import { createPortalServer } from '../parents-portal/server.mjs';

const NOW = new Date('2026-12-02T07:30:00.000Z'); // Wednesday 2026-12-02 in Zurich

const SAMPLE_SCORES = [
  {
    player_id: 'seby',
    score: 1700,
    duration_sec: 38,
    ended_at: '2026-12-01T06:16:00.000Z',
    extra: { language: 'de', mode: 'deutsch-l4', correct: 10, total: 10, right_answers: ['die Sonne'], wrong_answers: [] }
  },
  {
    player_id: 'ale',
    score: 800,
    duration_sec: 84,
    ended_at: '2026-12-01T06:22:00.000Z',
    extra: {
      language: 'de',
      mode: 'deutsch-l1',
      correct: 6,
      total: 10,
      right_answers: ['der Baum'],
      wrong_answers: [{ expected: 'die Tafel', chosen: 'der' }, { expected: 'der Arzt', chosen: 'das' }]
    }
  },
  {
    player_id: 'ale',
    score: 1000,
    duration_sec: 210,
    ended_at: '2026-12-01T06:25:00.000Z',
    extra: {} // Legacy Italian exam without explicit language/mode
  },
  {
    player_id: 'seby',
    score: 600,
    duration_sec: 379,
    ended_at: '2026-12-01T06:39:00.000Z',
    extra: {
      language: 'de',
      mode: 'deutsch-l3',
      correct: 4,
      total: 10,
      right_answers: [],
      wrong_answers: [{ expected: 'die Wasser', chosen: 'die Wassern' }, { expected: 'die Wasser', chosen: 'die Wässern' }]
    }
  },
  {
    player_id: 'ale',
    score: 90,
    duration_sec: 55,
    ended_at: '2026-12-01T08:00:00.000Z',
    extra: { mode: 'verbs_typing', correct: 9, total: 10 }
  },
  {
    player_id: 'guest',
    guest_name: 'papino devtest',
    score: 800,
    duration_sec: 43,
    ended_at: '2026-12-01T13:49:00.000Z',
    extra: { language: 'de', mode: 'deutsch-l1', correct: 6, total: 10 }
  },
  {
    player_id: 'ale',
    score: 1700,
    duration_sec: 54,
    ended_at: '2026-11-29T08:14:00.000Z', // Sunday last week
    extra: { language: 'de', mode: 'deutsch-l2', correct: 10, total: 10 }
  }
];

test('1. inferLanguage classifies explicit FR/DE/IT and legacy modes accurately', () => {
  assert.equal(inferLanguage(SAMPLE_SCORES[0]), 'de');
  assert.equal(inferLanguage(SAMPLE_SCORES[2]), 'it');
  assert.equal(inferLanguage(SAMPLE_SCORES[4]), 'fr');
});

test('2. filterWeeklyScores respects this-week, last-week, child, lang and hides guest by default', () => {
  const thisWeek = filterWeeklyScores(SAMPLE_SCORES, { range: 'this-week', now: NOW });
  assert.equal(thisWeek.length, 5, 'Should include 5 Ale/Seby exams from Mon-Sun and exclude guest + last week');

  const withGuest = filterWeeklyScores(SAMPLE_SCORES, { range: 'this-week', includeNonKids: true, now: NOW });
  assert.equal(withGuest.length, 6);

  const lastWeek = filterWeeklyScores(SAMPLE_SCORES, { range: 'last-week', now: NOW });
  assert.equal(lastWeek.length, 1);

  const onlyFr = filterWeeklyScores(SAMPLE_SCORES, { range: 'this-week', lang: 'fr', now: NOW });
  assert.equal(onlyFr.length, 1);
});

test('3. computeWeeklyReport & generateRemediationPlan produce NOOP, WATCH, RETRY buckets and Markdown', () => {
  const thisWeek = filterWeeklyScores(SAMPLE_SCORES, { range: 'this-week', now: NOW });
  const report = computeWeeklyReport(thisWeek, { now: NOW });

  assert.equal(report.byChild.ale.exams, 3);
  assert.equal(report.byChild.seby.exams, 2);
  assert.equal(report.byChild.ale.byLanguage.fr.exams, 1);
  assert.equal(report.byChild.ale.byLanguage.de.exams, 1);
  assert.equal(report.byChild.ale.byLanguage.it.exams, 1);

  assert.equal(report.mistakes[0].expected, 'die Wasser');
  assert.equal(report.mistakes[0].wrongCount, 2);

  const plan = generateRemediationPlan(report);
  assert.ok(plan.retry.some((r) => r.childId === 'seby' && r.mode === 'deutsch-l3' && r.deepLink.includes('german.html?level=3')));
  assert.ok(plan.watch.some((w) => w.childId === 'ale' && w.mode === 'deutsch-l1'));
  assert.ok(plan.noop.some((n) => n.childId === 'seby' && n.mode === 'deutsch-l4'));

  const md = formatPlanMarkdown(report, plan, { periodLabel: 'Questa Settimana' });
  assert.match(md, /SBAGLIATISSIMO|Rifacciamolo/i);
  assert.match(md, /NOOP/);
});

test('4. parents-portal server serves /, /api/health, and /api/weekly-report with IAP header detection', async () => {
  const server = createPortalServer({
    scoresFetcher: async () => ({ scores: SAMPLE_SCORES, cached: false, fetchedAt: Date.now() })
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const healthRes = await fetch(`${base}/api/health`, {
      headers: { 'X-Goog-Authenticated-User-Email': 'accounts.google.com:riccardo@example.com' }
    });
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.auth.mode, 'cloud-run-iap');
    assert.equal(health.auth.email, 'riccardo@example.com');

    const htmlRes = await fetch(`${base}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.match(html, /Slinguazzo Parents Portal/);

    const reportRes = await fetch(`${base}/api/weekly-report?range=all`);
    assert.equal(reportRes.status, 200);
    const payload = await reportRes.json();
    assert.equal(payload.ok, true);
    assert.ok(payload.plan.retry.length >= 1);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
