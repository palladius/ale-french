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

test('1. 4-language slider (FR | DE | IT | EN) is wired in puffin-header.js, puffin-footer.js, profile-switcher.js, and profile-switcher.css', () => {
  const { buildHeaderHTML, detectLangFromLocation, buildBreadcrumbsForPage } = require(path.join(ROOT_DIR, 'src', 'puffin-header.js'));
  assert.equal(detectLangFromLocation('/english.html', ''), 'en', 'detectLangFromLocation must detect english.html as en');
  assert.equal(detectLangFromLocation('/index.html', '?lang=en'), 'en', 'detectLangFromLocation must detect ?lang=en as en');

  const heroEn = buildHeaderHTML({ mode: 'hero', lang: 'en', page: 'index.html' });
  assert.ok(heroEn.includes('data-lang="en"'), '4-language slider must include data-lang="en"');
  assert.ok(heroEn.includes('🇬🇧'), '4-language slider must show UK flag');

  const crumbs = buildBreadcrumbsForPage('english.html', '');
  assert.ok(crumbs.some((c) => /English/i.test(c.label)), 'Breadcrumbs for english.html must include English');

  const { buildFooterHTML } = require(path.join(ROOT_DIR, 'src', 'puffin-footer.js'));
  const enFooter = buildFooterHTML('en');
  assert.ok(enFooter.includes('Made with'), 'EN footer must render "Made with"');
  assert.ok(enFooter.includes('Dad'), 'EN footer must include "Dad"');

  const switcher = require(path.join(ROOT_DIR, 'profile-switcher.js'));
  assert.equal(switcher.detectPageLang('/english.html', ''), 'en', 'profile-switcher detectPageLang must detect english.html as en');
  assert.equal(switcher.resolveLangSwitchTarget('/german.html', '', 'en'), 'index.html?lang=en', 'resolveLangSwitchTarget must route to index.html?lang=en');

  const css = fs.readFileSync(path.join(ROOT_DIR, 'profile-switcher.css'), 'utf8');
  assert.match(css, /grid-template-columns:\s*repeat\(4,\s*1fr\)/, 'profile-switcher.css .lang-slider must use 4 columns');
  assert.match(css, /\.lang-slider\.is-en\s+\.lang-slider-thumb/, 'profile-switcher.css must style .lang-slider.is-en thumb');
});

test('2. index.html adds English Hub (HUB_DATA.en, CONTEXTUAL_NAV.en, 4-lang cycle) with There / They\'re / Their card', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  assert.match(indexHtml, /id:\s*'en-homophones'/, 'index.html must include en-homophones card');
  assert.match(indexHtml, /images\/hub\/en-homophones\.jpg/, 'index.html must reference images/hub/en-homophones.jpg');
  assert.match(indexHtml, /english\.html\?mode=exam/, 'index.html must link Esame to english.html?mode=exam');
  assert.match(indexHtml, /\['fr',\s*'de',\s*'it',\s*'en'\]/, 'index.html toggleLang must cycle all 4 languages');
});

test('3. english.html mounts unified header/footer, 3 giant buttons, 1/2/3 shortcuts, cheat-sheet, audio/en/, and fixed 10-Q Exam Mode', () => {
  const filePath = path.join(ROOT_DIR, 'english.html');
  assert.ok(fs.existsSync(filePath), 'english.html must exist');
  const html = fs.readFileSync(filePath, 'utf8');

  assert.match(html, /<puffin-header\s+mode="subpage"\s+lang="en"\s+page="english\.html"/, 'must mount unified <puffin-header> for en');
  assert.match(html, /<puffin-footer\s+lang="en"/, 'must mount <puffin-footer lang="en">');
  assert.match(html, /src="english-data\.js(?:\?v=[0-9a-z]+)?"/, 'must load english-data.js');
  assert.doesNotMatch(html, /<header[\s>]/i, 'must NOT hand-code <header>');
  assert.doesNotMatch(html, /<footer[\s>]/i, 'must NOT hand-code <footer>');

  // 3 giant buttons + 1/2/3 keyboard shortcuts + mnemonic cheat-sheet
  assert.ok(html.includes('THERE') && html.includes("THEY'RE") && html.includes('THEIR'), 'must render THERE, THEY\'RE, THEIR buttons');
  assert.match(html, /e\.key === '1'|key === '1'/, 'must support 1/2/3 keyboard shortcuts');
  assert.match(html, /cheatSheet|cheat-sheet/i, 'must render collapsible mnemonic cheat-sheet');
  assert.match(html, /audio\/en\//, 'must play native audio/en/ MP3s');
  assert.match(html, /puffin_en_homophones_best_v1|bestStreak/, 'must persist best streak in localStorage');

  // Fixed 10-Q Exam Mode + telemetry
  assert.match(html, /EXAM_LEN\s*=\s*10/, 'must enforce fixed 10-Q Exam Mode');
  assert.match(html, /Question \$\{/, 'must display fixed Question X / 10 HUD');
  assert.match(html, /Exam Complete/, 'must display Exam Complete Medal screen');
  assert.match(html, /play_id:/, 'must send play_id in PuffinLogin.submitScore');
  assert.match(html, /is_bot:/, 'must send is_bot in PuffinLogin.submitScore');
  assert.match(html, /window\.__SLINGUAZZO_LAST_EXAM/, 'must expose window.__SLINGUAZZO_LAST_EXAM');
});

test('4. All 4 English clean redirect routes exist', () => {
  const routes = [
    ['english', 'index.html', '../english.html'],
    ['lang', 'en', 'index.html', '../../index.html?lang=en'],
    ['l', 'en', 'index.html', '../../index.html?lang=en'],
    ['l', 'english', 'index.html', '../../index.html?lang=en']
  ];
  for (const r of routes) {
    const target = r[r.length - 1];
    const file = path.join(ROOT_DIR, ...r.slice(0, -1));
    assert.ok(fs.existsSync(file), `Route ${file} must exist`);
    assert.ok(fs.readFileSync(file, 'utf8').includes(target), `Route ${file} must redirect to ${target}`);
  }
});
