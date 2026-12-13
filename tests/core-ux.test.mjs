// CORE UX regressions: header nav (UX-05/06/17), header device detection (UX-10), settings persistence (UX-15).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HEADER_PATH = path.join(ROOT_DIR, 'src', 'puffin-header.js');
const DEVICE_PATH = path.join(ROOT_DIR, 'src', 'device-mode.js');

function freshRequire(p) {
  delete require.cache[require.resolve(p)];
  return require(p);
}

test('UX-05: DE/IT header nav renders real links off german.html / italian.html (no dead buttons)', () => {
  const { buildHeaderHTML } = freshRequire(HEADER_PATH);
  for (const page of ['liste-courses.html', 'mots-caches.html', 'german-p3.html']) {
    const html = buildHeaderHTML({ mode: 'subpage', lang: 'de', page });
    assert.ok(!/<button[^>]*data-nav-level/.test(html), `${page}: DE nav must not contain in-page level buttons`);
    for (const lv of ['0', '1', '2', '3', '4']) assert.ok(html.includes(`href="german.html?level=${lv}"`), `${page}: missing link to level ${lv}`);
  }
  for (const page of ['liste-courses.html', 'mots-caches.html', 'p3-cross.html']) {
    const html = buildHeaderHTML({ mode: 'subpage', lang: 'it', page });
    assert.ok(!/<button[^>]*data-tab=/.test(html), `${page}: IT nav must not contain in-page tab buttons`);
    assert.ok(html.includes('href="italian.html?tab=verbs"') && html.includes('href="italian.html?tab=articles"'));
  }
  // The owning pages keep their in-page buttons (their listeners live there)
  assert.match(buildHeaderHTML({ mode: 'subpage', lang: 'de', page: 'german.html' }), /<button[^>]*data-nav-level="1"/);
  assert.match(buildHeaderHTML({ mode: 'subpage', lang: 'it', page: 'italian.html' }), /<button[^>]*data-tab="articles"/);
});

test('UX-06: keyboard-only Tastiera tab is hidden everywhere when keyboard=false, and CSS really hides [hidden] tabs', () => {
  const { buildHeaderHTML } = freshRequire(HEADER_PATH);
  const cases = [
    { mode: 'hero', lang: 'de', page: 'index.html' },
    { mode: 'subpage', lang: 'de', page: 'german.html' },
    { mode: 'subpage', lang: 'de', page: 'german-p3.html' },
    { mode: 'subpage', lang: 'de', page: 'liste-courses.html' }
  ];
  for (const c of cases) {
    const ipad = buildHeaderHTML({ ...c, settings: { keyboard: false, uiLang: 'it' } });
    const tastiera = ipad.match(/<(a|button)[^>]*data-requires-keyboard="1"[^>]*>/g) || [];
    assert.equal(tastiera.length, 1, `${c.page}/${c.mode}: Tastiera tab must be tagged data-requires-keyboard`);
    assert.match(tastiera[0], /\shidden(\s|>)/, `${c.page}/${c.mode}: Tastiera must be hidden on iPad`);
    const desk = buildHeaderHTML({ ...c, settings: { keyboard: true, uiLang: 'it' } });
    assert.doesNotMatch((desk.match(/<(a|button)[^>]*data-requires-keyboard="1"[^>]*>/g) || [''])[0], /\shidden(\s|>)/);
  }
  const src = fs.readFileSync(HEADER_PATH, 'utf8');
  // must out-rank `header.hero-banner:not(.lang-it) .hero-top-bar .nav-tab` (0,4,1) and the inline-flex !important rule
  assert.match(src, /html body \.nav-tab\.nav-tab\.nav-tab\[hidden\]/);
  assert.match(src, /html body \.nav-tab\.nav-tab\.nav-tab\[style\*="display: none"\]/);
});

test('UX-17: nav and breadcrumb labels follow uiLang and carry both labels for in-place relabel', () => {
  const { buildHeaderHTML } = freshRequire(HEADER_PATH);
  const en = buildHeaderHTML({ mode: 'subpage', lang: 'de', page: 'german.html', search: '?level=2', settings: { keyboard: true, uiLang: 'en' } });
  assert.ok(en.includes('>Explore<') && en.includes('>Categories<') && en.includes('>Keyboard<'));
  assert.ok(!/>Esplora</.test(en) && !/>Tastiera</.test(en));
  assert.ok(en.includes('data-label-it="Esplora"') && en.includes('data-label-en="Explore"'));
  const it = buildHeaderHTML({ mode: 'subpage', lang: 'de', page: 'german.html', search: '?level=2', settings: { keyboard: true, uiLang: 'it' } });
  assert.ok(it.includes('>Esplora<') && it.includes('>Categorie<'));
  const crumbsEn = buildHeaderHTML({ mode: 'subpage', lang: 'it', page: 'parents.html', settings: { uiLang: 'en' } });
  assert.ok(crumbsEn.includes('Parents Dashboard'));
});

test('UX-10: header fallback detection (no device-mode.js) treats coarse-pointer / Tablet UA as touch like device-mode', () => {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: { platform: 'Linux armv8l', maxTouchPoints: 5, userAgent: 'Mozilla/5.0 (Linux) Tablet' }, configurable: true });
  globalThis.window = { location: { search: '' }, matchMedia: () => ({ matches: true }) };
  try {
    const { readHeaderSettings } = freshRequire(HEADER_PATH);
    assert.equal(readHeaderSettings().keyboard, false);
    const dm = freshRequire(DEVICE_PATH);
    assert.equal(dm.getPuffinSettings({ search: '', platform: 'Linux armv8l', maxTouchPoints: 5, userAgent: 'Mozilla/5.0 (Linux) Tablet', coarsePointer: true }).keyboard, false);
  } finally {
    delete globalThis.window;
    if (saved) Object.defineProperty(globalThis, 'navigator', saved);
  }
});

test('UX-15: a ?ipad=1 / ?desktop=1 URL override is never persisted when another setting changes', () => {
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  globalThis.window = { location: { search: '?ipad=1' }, matchMedia: () => ({ matches: false }), dispatchEvent: () => true };
  globalThis.CustomEvent = globalThis.CustomEvent || class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } };
  try {
    const dm = freshRequire(DEVICE_PATH);
    assert.equal(dm.getPuffinSettings().keyboard, false, 'URL override applies while on the URL');
    dm.savePuffinSettings({ uiLang: 'en' });
    const stored = JSON.parse(store.get('puffin_settings_v1'));
    assert.equal(stored.uiLang, 'en');
    assert.notEqual(stored.keyboard, false, 'keyboard:false from ?ipad=1 must not be persisted');
    globalThis.window.location.search = '';
    assert.equal(dm.getPuffinSettings().uiLang, 'en');
    // explicit choice IS persisted
    dm.savePuffinSettings({ keyboard: false });
    assert.equal(JSON.parse(store.get('puffin_settings_v1')).keyboard, false);
    globalThis.window.location.search = '?desktop=1';
    dm.savePuffinSettings({ level: 'pro' });
    assert.equal(JSON.parse(store.get('puffin_settings_v1')).keyboard, false, '?desktop=1 must not overwrite the stored iPad choice');
  } finally {
    delete globalThis.window;
    delete globalThis.localStorage;
  }
});
