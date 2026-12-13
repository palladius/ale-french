// T3: bot / guest exam runs must not pollute the parents dashboard; unknown players get a neutral avatar.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const D = require(path.join(ROOT_DIR, 'parents-dashboard.js'));

const now = new Date('2026-12-13T12:00:00.000Z');
const today = '2026-12-13T09:00:00.000Z';
const yesterday = '2026-12-12T09:00:00.000Z';

test('T3: bot and guest scores are excluded by default from filter + initial range, shown with includeTest', () => {
  const bot = { player_id: 'guest', guest_name: 'IntegrationBot', score: 100, extra: { is_bot: true }, ended_at: today };
  const guest = { player_id: 'guest', guest_name: 'Nonna', score: 50, ended_at: today };
  const flaggedAle = { player_id: 'ale', score: 70, extra: { is_bot: true }, ended_at: today };
  const ale = { player_id: 'ale', score: 80, ended_at: yesterday };
  const all = [bot, guest, flaggedAle, ale];

  assert.deepEqual(D.filterScoresByDateAndChild(all, { dateRange: 'today', child: 'all', now }), []);
  assert.equal(D.filterScoresByDateAndChild(all, { dateRange: 'today', child: 'all', now, includeTest: true }).length, 3);

  const init = D.resolveInitialDateRange(all, { child: 'all', now });
  assert.equal(init.dateRange, 'yesterday', 'bot runs today must not hide the real exam from yesterday');
  assert.equal(init.count, 1);

  const ach = D.computeChildAchievements(all, 'ale');
  const aleScores = all.filter((s) => !D.isTestOrGuestScore(s) && D.normalizeChildId(s) === 'ale');
  assert.equal(aleScores.length, 1);
  assert.ok(ach, 'achievements still computed');
});

test('T3: normalizeChildId uses whole words (no Valentina→ale, Talbot→ale)', () => {
  assert.equal(D.normalizeChildId({ player_id: 'ale' }), 'ale');
  assert.equal(D.normalizeChildId({ player_name: 'Alessandro (P3)' }), 'ale');
  assert.equal(D.normalizeChildId({ player_id: 'seby' }), 'seby');
  assert.equal(D.normalizeChildId({ player_name: 'Valentina' }), 'valentina');
  assert.equal(D.normalizeChildId({ player_name: 'Talbot' }), 'talbot');
  assert.equal(D.normalizeChildId({}), 'other');
});

test('T3: neutral avatar for unknown players (never Alessandro by default)', () => {
  assert.equal(D.avatarForChild('ale'), 'images/avatar-ale.png');
  assert.equal(D.avatarForChild('seby'), 'images/avatar-seby.png');
  assert.equal(D.avatarForChild('other'), 'assets/avatars/guest.png');
  assert.equal(D.avatarForChild('valentina'), 'assets/avatars/guest.png');
});
