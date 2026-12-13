// Behavioural tests for the slinguazzo-patches in src/puffin-login.js (vendored lib):
// UX-02 / LOG-14 outbox, LOG-28 persist-before-await, UX-12 API URL, UX-18 no IP collection by default.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k)
};

let calls = [];
let responder = async () => ({ ok: true, status: 200, json: async () => ({ id: 'srv' }) });
globalThis.fetch = (url, opts = {}) => {
  calls.push({ url: String(url), method: (opts.method || 'GET').toUpperCase() });
  return responder(String(url), opts);
};

const mod = await import('../src/puffin-login.js');
const { PuffinLogin, STORAGE_KEYS, resolvePuffinConfig, DEFAULT_CLOUD_API_URL } = mod;

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const outbox = () => JSON.parse(localStorage.getItem(STORAGE_KEYS.OUTBOX) || '[]');
const scorePosts = () => calls.filter((c) => c.method === 'POST' && /\/scores$/.test(c.url));
function reset() {
  store.clear();
  calls = [];
  responder = async () => ({ ok: true, status: 200, json: async () => ({ id: 'srv' }) });
}
const payload = (n = 1) => ({ appId: 'ale-french-test', score: 10 * n, mode: 'unit', skipCardDrop: true, duration_sec: 30, extra: { play_id: `p${n}` } });

test('UX-02: a successfully POSTed score is removed from the outbox and never re-sent by a flush', async () => {
  reset();
  await PuffinLogin.submitScore(payload(1));
  await tick();
  assert.equal(scorePosts().length, 1);
  assert.equal(outbox().length, 0, 'sent score must leave the outbox');
  await PuffinLogin.flushOfflineOutbox();
  await PuffinLogin.flushOfflineOutbox();
  assert.equal(scorePosts().length, 1, 'flush must not re-POST an already-sent score');
});

test('UX-02: a failed POST stays queued and is flushed exactly once later', async () => {
  reset();
  responder = async (url) => { if (/\/scores$/.test(url)) throw new Error('offline'); return { ok: false, status: 503, json: async () => ({}) }; };
  await PuffinLogin.submitScore(payload(2));
  await tick();
  assert.equal(outbox().length, 1, 'failed score must stay in the outbox');
  responder = async () => ({ ok: true, status: 200, json: async () => ({}) });
  const before = scorePosts().length;
  await Promise.all([PuffinLogin.flushOfflineOutbox(), PuffinLogin.flushOfflineOutbox()]);
  assert.equal(scorePosts().length - before, 1, 'concurrent flushes must POST each queued score once (in-flight guard)');
  assert.equal(outbox().length, 0);
});

test('UX-02: HTTP error response (non-2xx) keeps the score queued', async () => {
  reset();
  responder = async () => ({ ok: false, status: 500, json: async () => ({}) });
  await PuffinLogin.submitScore(payload(3));
  await tick();
  assert.equal(outbox().length, 1);
});

test('LOG-28: the score is persisted locally synchronously, before any network await', async () => {
  reset();
  responder = () => new Promise(() => {}); // network hangs forever
  const p = PuffinLogin.submitScore(payload(4));
  // no await: a kid tapping "Home" right away
  const scores = JSON.parse(localStorage.getItem(STORAGE_KEYS.SCORES) || '[]');
  assert.ok(scores.some((s) => s.extra && s.extra.play_id === 'p4'), 'score must be in local history immediately');
  assert.ok(outbox().some((s) => s.extra && s.extra.play_id === 'p4'), 'score must be queued immediately');
  void p;
});

test('UX-18: no IP lookup (ipify / whoami) and no hard-coded LAN IP unless explicitly enabled', async () => {
  reset();
  const s = await PuffinLogin.submitScore(payload(5));
  await tick();
  assert.equal(calls.filter((c) => /ipify|whoami/.test(c.url)).length, 0, `unexpected IP lookups: ${JSON.stringify(calls)}`);
  assert.notEqual(s.ip_address, '192.168.1.27');
  assert.notEqual(s.source_ip, '192.168.1.27');
});

test('UX-12: localhost / LAN hosts default to the Cloud API unless PUFFINLOGIN_ENV.apiUrl is set', () => {
  globalThis.window = { location: { hostname: 'localhost', pathname: '/index.html', search: '' } };
  try {
    assert.equal(resolvePuffinConfig({}).apiUrl, DEFAULT_CLOUD_API_URL);
    globalThis.window.location.hostname = '192.168.1.50';
    assert.equal(resolvePuffinConfig({}).apiUrl, DEFAULT_CLOUD_API_URL);
    globalThis.window.PUFFINLOGIN_ENV = { apiUrl: '/v1' };
    assert.equal(resolvePuffinConfig({}).apiUrl, '/v1');
  } finally {
    delete globalThis.window;
  }
});
