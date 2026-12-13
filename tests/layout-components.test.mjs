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

const MAIN_PAGES = [
  'index.html',
  'verbes.html',
  'cards.html',
  'grid.html',
  'quiz.html',
  'seby.html',
  'german.html',
  'italian.html'
];

test('1. Single Source of Truth: src/puffin-header.js and src/puffin-footer.js exist and export render helpers', () => {
  const headerPath = path.join(ROOT_DIR, 'src', 'puffin-header.js');
  const footerPath = path.join(ROOT_DIR, 'src', 'puffin-footer.js');
  assert.ok(fs.existsSync(headerPath), 'src/puffin-header.js must exist');
  assert.ok(fs.existsSync(footerPath), 'src/puffin-footer.js must exist');

  const headerMod = require(headerPath);
  const footerMod = require(footerPath);
  assert.equal(typeof headerMod.buildHeaderHTML, 'function', 'puffin-header.js must export buildHeaderHTML');
  assert.equal(typeof footerMod.buildFooterHTML, 'function', 'puffin-footer.js must export buildFooterHTML');
});

test('2. All 8 main pages mount <puffin-header> and <puffin-footer> with ZERO duplicated <header> or <footer> markup', () => {
  for (const page of MAIN_PAGES) {
    const html = fs.readFileSync(path.join(ROOT_DIR, page), 'utf8');
    assert.match(html, /<puffin-header\b/, `${page} must mount <puffin-header>`);
    assert.match(html, /<puffin-footer\b/, `${page} must mount <puffin-footer>`);
    assert.match(html, /src="src\/puffin-header\.js/, `${page} must load src/puffin-header.js`);
    assert.match(html, /src="src\/puffin-footer\.js/, `${page} must load src/puffin-footer.js`);
    assert.doesNotMatch(html, /<header[\s>]/i, `${page} must NOT contain hand-coded <header> markup`);
    assert.doesNotMatch(html, /<footer[\s>]/i, `${page} must NOT contain hand-coded <footer> markup`);
  }
});

test('3. puffin-header.js renders FR|DE|IT slider, PuffinLingua branding, monochrome SVGs, non-blocking puffin-login, and breadcrumbs', () => {
  const { buildHeaderHTML } = require(path.join(ROOT_DIR, 'src', 'puffin-header.js'));

  const heroHtml = buildHeaderHTML({ mode: 'hero', lang: 'fr', page: 'index.html' });
  assert.ok(heroHtml.includes('id="heroBanner"'), 'Hero header must include id="heroBanner"');
  assert.ok(heroHtml.includes('Slinguazzo'), 'Hero header must use Slinguazzo branding');
  assert.ok(heroHtml.includes('lang-slider'), 'Hero header must include FR|DE|IT slider');
  assert.ok(heroHtml.includes('data-lang="it"'), 'Slider must include IT option');
  assert.ok(heroHtml.includes('require-login="false"'), 'puffin-login must have require-login="false" so it never blocks clicks');
  assert.ok(heroHtml.includes('class="nav-tabs"'), 'Hero header must include contextual nav-tabs');

  const gridHtml = buildHeaderHTML({ mode: 'subpage', lang: 'fr', page: 'grid.html' });
  assert.ok(gridHtml.includes('Slinguazzo'), 'Subpage header must use Slinguazzo branding');
  assert.ok(gridHtml.includes('href="index.html?lang=fr"'), 'FR subpage must link Home to index.html?lang=fr');
  assert.ok(gridHtml.includes('href="verbes.html"'), 'FR subpage must link verbes.html');
  assert.ok(gridHtml.includes('nav-svg-icon'), 'Subpage header must include monochrome SVG icons');
  assert.ok(gridHtml.includes('puffin-breadcrumbs'), 'Subpage header must include breadcrumbs');
  assert.ok(!gridHtml.includes('🥖'), 'Subpage header must not show legacy baguette emoji');

  const deHtml = buildHeaderHTML({ mode: 'subpage', lang: 'de', page: 'german.html' });
  assert.ok(deHtml.includes('id="germanNavTabs"'), 'German header must preserve #germanNavTabs');
  assert.ok(deHtml.includes('href="index.html?lang=de"'), 'German header must link Home to index.html?lang=de');

  const itHtml = buildHeaderHTML({ mode: 'subpage', lang: 'it', page: 'italian.html' });
  assert.ok(itHtml.includes('id="itNavTabs"'), 'Italian header must preserve #itNavTabs');
  assert.ok(itHtml.includes('href="index.html?lang=it"'), 'Italian header must link Home to index.html?lang=it');
});

test('4. puffin-footer.js renders language-aware footer with consistent VERSION and GitHub link', () => {
  const version = fs.readFileSync(path.join(ROOT_DIR, 'VERSION'), 'utf8').trim();
  const { buildFooterHTML } = require(path.join(ROOT_DIR, 'src', 'puffin-footer.js'));

  const frFooter = buildFooterHTML('fr');
  assert.ok(frFooter.includes('Fait avec'), 'FR footer must be in French');
  assert.ok(frFooter.includes(`v${version}`), 'FR footer must include VERSION');
  assert.ok(frFooter.includes('https://github.com/palladius/ale-french'), 'FR footer must include GitHub link');

  const itFooter = buildFooterHTML('it');
  assert.ok(itFooter.includes('Fatto con'), 'IT footer must be in Italian (not French!)');
  assert.ok(!itFooter.includes('Fait avec'), 'IT footer must NOT render French text');

  const deFooter = buildFooterHTML('de');
  assert.ok(deFooter.includes('Mit'), 'DE footer must be in German');
});

test('5. puffin-login.js guards un-upgraded custom element before calling el.getCurrentUser / el.getAuthSession', () => {
  const src = fs.readFileSync(path.join(ROOT_DIR, 'src', 'puffin-login.js'), 'utf8');
  assert.doesNotMatch(src, /if\s*\(el\)\s*return\s+el\.getCurrentUser\(\)/, 'Must guard typeof el.getCurrentUser === "function"');
  assert.doesNotMatch(src, /if\s*\(el\)\s*return\s+el\.getAuthSession\(\)/, 'Must guard typeof el.getAuthSession === "function"');
});

test('6. critic-it regressions: IT hub CTA, IT Feeling Lucky, /l/italian/ route, and italian.html quiz & audio fixes', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  // IT switchLabel must point to English (4-language cycle FR -> DE -> IT -> EN -> FR)
  assert.match(indexHtml, /it:\s*\{[\s\S]*?switchLabel:\s*['"]Passa all\\'Inglese 🇬🇧 →['"]/, 'IT hub switchLabel must say Passa all\'Inglese');
  // Feeling Lucky must scope to activeLang
  assert.match(indexHtml, /LUCKY_POOLS|activeLang === 'it'/, 'Feeling Lucky must pick from activeLang pool');
  // IT Articoli card must not reuse French "le la les" image
  assert.doesNotMatch(indexHtml, /id:\s*'it-articles'[\s\S]*?fr-articles\.jpg/, 'IT Articoli card must not use French le/la/les image');
  // IT hub Scopri vs Esame links must be distinct
  assert.match(indexHtml, /id:\s*'it-verbs'[\s\S]*?examUrl:\s*'italian\.html\?tab=verbs&mode=exam'/, 'IT Verbs Esame link must open exam mode');
  assert.match(indexHtml, /id:\s*'it-articles'[\s\S]*?playUrl:\s*'italian\.html\?tab=articles&mode=play'/, 'IT Articles Scopri link must open play mode');

  // /l/italian/ route must exist
  const lItalian = path.join(ROOT_DIR, 'l', 'italian', 'index.html');
  assert.ok(fs.existsSync(lItalian), '/l/italian/index.html route must exist');

  // italian.html fixes: audio playback, locked answer buttons, 10-question completion screen, URL sync
  const italianHtml = fs.readFileSync(path.join(ROOT_DIR, 'italian.html'), 'utf8');
  assert.match(italianHtml, /speakItalian\s*\(/, 'italian.html must provide Italian audio pronunciation');
  assert.match(italianHtml, /answered\s*=\s*true|disabled\s*=\s*true/, 'italian.html articles quiz must disable buttons after answering');
  assert.match(italianHtml, /qIdx\s*>=\s*(?:IT_ARTICLES|articleDeck)\.length/, 'italian.html articles quiz must end cleanly after all 10 questions');
  assert.match(italianHtml, /replaceState/, 'italian.html tab switch must sync ?tab= in URL');
});

test('7. Single-row compact header on desktop & split-screen (>=900px FR/DE, >=720px IT), 2-row fallback only on narrow screens, and ?v=2 cache-bust', () => {
  const headerJs = fs.readFileSync(path.join(ROOT_DIR, 'src', 'puffin-header.js'), 'utf8');
  assert.match(headerJs, /@media\s*\(min-width:\s*900px\)[\s\S]*?flex-wrap:\s*nowrap/, 'FR/DE desktop & split-screen (>=900px) must stay single row (flex-wrap: nowrap)');
  assert.match(headerJs, /@media\s*\(min-width:\s*720px\)[\s\S]*?\.lang-it[\s\S]*?flex-wrap:\s*nowrap/, 'IT header (>=720px) must stay single row (flex-wrap: nowrap)');
  assert.match(headerJs, /@media\s*\(max-width:\s*899px\)[\s\S]*?\.nav-tabs[\s\S]*?order:\s*3[\s\S]*?flex:\s*1\s+0\s+100%/, 'Only narrow screens (<=899px) should drop FR/DE nav-tabs to Row 2');
  assert.match(headerJs, /@media\s*\(max-width:\s*719px\)[\s\S]*?\.lang-it[\s\S]*?\.nav-tabs[\s\S]*?order:\s*3/, 'Only narrow screens (<=719px) should drop IT nav-tabs to Row 2');
  assert.doesNotMatch(headerJs, /@media\s*\(max-width:\s*1180px\)/, 'Must NOT force 2-row header at 1180px split-screen');

  for (const page of MAIN_PAGES) {
    const html = fs.readFileSync(path.join(ROOT_DIR, page), 'utf8');
    assert.match(html, /src="src\/puffin-header\.js\?v=[0-9a-z]+"/, `${page} must cache-bust puffin-header.js with ?v=5`);
  }
});

test('8. Anti-White-Header Guard: ALL 8 pages render PuffinLingua panoramic banner inside <header> and puffin-header.js NEVER sets white background on header', () => {
  const headerSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'puffin-header.js'), 'utf8');
  assert.doesNotMatch(
    headerSrc,
    /header\.puffin-sub-header\s*\{[^}]*background:\s*(?:#fff(?:fff)?|white)\b/is,
    'src/puffin-header.js must NEVER set white background on header.puffin-sub-header'
  );
  assert.doesNotMatch(
    headerSrc,
    /header\.hero-banner\s*\{[^}]*background:\s*(?:#fff(?:fff)?|white)\b/is,
    'src/puffin-header.js must NEVER set white background on header.hero-banner'
  );

  const { buildHeaderHTML } = require(path.join(ROOT_DIR, 'src', 'puffin-header.js'));
  const pageConfigs = [
    { mode: 'hero', lang: 'fr', page: 'index.html' },
    { mode: 'subpage', lang: 'fr', page: 'verbes.html' },
    { mode: 'subpage', lang: 'fr', page: 'cards.html' },
    { mode: 'subpage', lang: 'fr', page: 'grid.html' },
    { mode: 'subpage', lang: 'fr', page: 'quiz.html' },
    { mode: 'subpage', lang: 'fr', page: 'seby.html' },
    { mode: 'subpage', lang: 'de', page: 'german.html' },
    { mode: 'subpage', lang: 'it', page: 'italian.html' }
  ];
  for (const cfg of pageConfigs) {
    const html = buildHeaderHTML(cfg);
    assert.ok(html.includes('images/hub/puffin-lingua-wide-banner.jpg'), `${cfg.page} header must render PuffinLingua panoramic banner`);
    assert.ok(html.includes('class="hero-banner-bg"'), `${cfg.page} header must include .hero-banner-bg`);
    if (cfg.mode === 'subpage') {
      assert.ok(html.includes('class="sub-header-row"'), `${cfg.page} subpage header must wrap top controls in .sub-header-row`);
    }
  }
});

