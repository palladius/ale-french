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

test('1. src/device-mode.js detects iPadOS (MacIntel + maxTouchPoints>1), iPad/Android UA, coarse pointer, ?ipad=1/?desktop=1, and returns false on desktop', () => {
  const modPath = path.join(ROOT_DIR, 'src', 'device-mode.js');
  assert.ok(fs.existsSync(modPath), 'src/device-mode.js must exist');
  const { isIpadOrTouchDevice, getPuffinSettings } = require(modPath);
  assert.equal(typeof isIpadOrTouchDevice, 'function');
  assert.equal(typeof getPuffinSettings, 'function', 'src/device-mode.js must export getPuffinSettings');

  assert.equal(isIpadOrTouchDevice({ platform: 'MacIntel', maxTouchPoints: 5, userAgent: 'Mozilla/5.0 (Macintosh)', search: '' }), true);
  assert.equal(isIpadOrTouchDevice({ platform: 'iPad', maxTouchPoints: 5, userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_0)', search: '' }), true);
  assert.equal(isIpadOrTouchDevice({ platform: 'Linux armv8l', maxTouchPoints: 5, userAgent: 'Mozilla/5.0 (Linux; Android 14)', search: '' }), true);
  assert.equal(isIpadOrTouchDevice({ platform: 'Linux', maxTouchPoints: 0, userAgent: 'Mozilla/5.0', coarsePointer: true, search: '' }), true);
  assert.equal(isIpadOrTouchDevice({ platform: 'Linux x86_64', maxTouchPoints: 0, userAgent: 'Chrome', search: '?lang=de&ipad=1' }), true);
  assert.equal(isIpadOrTouchDevice({ platform: 'MacIntel', maxTouchPoints: 5, userAgent: 'iPad', search: '?desktop=1' }), false);
  assert.equal(isIpadOrTouchDevice({ platform: 'Linux x86_64', maxTouchPoints: 0, userAgent: 'Mozilla/5.0 (X11; Linux x86_64)', coarsePointer: false, search: '' }), false);

  // PuffinSettings defaults: keyboard:false on iPad/touch, true on desktop, uiLang:'it', level:'intermedio'
  const ipadSettings = getPuffinSettings({ platform: 'MacIntel', maxTouchPoints: 5, search: '' });
  assert.equal(ipadSettings.keyboard, false);
  assert.equal(ipadSettings.uiLang, 'it');
  const desktopSettings = getPuffinSettings({ platform: 'Linux x86_64', maxTouchPoints: 0, search: '' });
  assert.equal(desktopSettings.keyboard, true);
  assert.equal(desktopSettings.uiLang, 'it');
});

test('2. puffin-login.js supports hide-utility-pill="true" and puffin-header.js renders Settings Gear (#puffin-settings-btn) + modal with Tastiera/Lingua/Livello/Parents', () => {
  const loginJs = fs.readFileSync(path.join(ROOT_DIR, 'src', 'puffin-login.js'), 'utf8');
  assert.match(loginJs, /hide-utility-pill/, 'src/puffin-login.js must support hide-utility-pill attribute');

  const headerJs = fs.readFileSync(path.join(ROOT_DIR, 'src', 'puffin-header.js'), 'utf8');
  assert.match(headerJs, /hide-utility-pill="true"/, 'puffin-header.js must pass hide-utility-pill="true" to puffin-login');
  assert.match(headerJs, /id="puffin-settings-btn"/, 'puffin-header.js must render Settings Gear button (#puffin-settings-btn)');
  assert.match(headerJs, /puffin-settings-modal/, 'puffin-header.js must render Settings modal (#puffin-settings-modal)');
  assert.match(headerJs, /puffin_settings_v1/, 'puffin-header.js must persist settings in localStorage puffin_settings_v1');
  assert.match(headerJs, /puffin-settings-changed/, 'puffin-header.js must dispatch puffin-settings-changed event');
  assert.match(headerJs, /parents\.html/, 'Settings modal must include quick link to Dashboard Genitori (parents.html)');
});

test('3. index.html marks keyboard-only cards with requiresKeyboard: true, renders cute keyboard badge, reacts to puffin-settings-changed, and supports IT/EN UI copy', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  assert.match(html, /src="src\/device-mode\.js/, 'index.html must load src/device-mode.js');
  assert.match(html, /id:\s*'de-keyboard'[\s\S]*?requiresKeyboard:\s*true/, 'de-keyboard card must be tagged requiresKeyboard: true');
  assert.match(html, /hub-card-kbd-badge/, 'index.html must render cute keyboard badge on keyboard cards');
  assert.match(html, /puffin-settings-changed/, 'index.html must listen to puffin-settings-changed');
  assert.match(html, /UI_STRINGS/, 'index.html must support IT/EN UI reading language strings');
  assert.doesNotMatch(html, /id="btnIpadToggle"/, 'index.html should move iPad toggle into the unified Settings Gear modal (no redundant mode-strip button)');
});

test('4. cards.html defaults to facile (tap bubbles) when keyboard is disabled / on iPad and german.html hides Tastiera tab', () => {
  const cardsHtml = fs.readFileSync(path.join(ROOT_DIR, 'cards.html'), 'utf8');
  assert.match(cardsHtml, /src="src\/device-mode\.js/, 'cards.html must load src/device-mode.js');
  assert.match(cardsHtml, /isIpadOrTouchDevice\s*\(|shouldHideKeyboardExercises\s*\(/, 'cards.html must check iPad/keyboard setting to default to facile bubbles');

  const germanHtml = fs.readFileSync(path.join(ROOT_DIR, 'german.html'), 'utf8');
  assert.match(germanHtml, /src="src\/device-mode\.js/, 'german.html must load src/device-mode.js');
  assert.match(germanHtml, /shouldHideKeyboardExercises\s*\(/, 'german.html must hide Tastiera tab when keyboard is disabled');
});
