// UX-07 / UX-19 / C-09: Hub cards are bilingual (uiLang it|en) and the card image is a real link.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');

function loadHubData() {
  const start = html.indexOf('const HUB_DATA = ');
  const end = html.indexOf('const params = new URLSearchParams', start);
  assert.ok(start > 0 && end > start, 'HUB_DATA block not found');
  const src = html.slice(start, end).replace('const HUB_DATA = ', 'globalThis.__HUB = ');
  const ctx = {};
  vm.runInNewContext(src, ctx);
  return ctx.__HUB;
}

const IT_MARKERS = /\b(Scopri|Trova|griglia|parole|Allena|Completa|Taglia|Scegli|Indovina|Ordina|Scrivi|Tastiera|Nuovo|Sillabe|Colori|Oggetti|Numeri|Verbi|Articoli|Plurali|Categorie|Suoni|frasi|con gli|nella|e le)\b/;

test('UX-07: every Hub card has English title/tag/desc with no Italian UI words; every hub has heroSubEn', () => {
  const hub = loadHubData();
  for (const lang of ['fr', 'de', 'it', 'en']) {
    assert.ok(hub[lang].heroSubEn, `${lang} hub needs heroSubEn`);
    assert.doesNotMatch(hub[lang].heroSubEn, IT_MARKERS, `${lang}.heroSubEn has Italian words`);
    for (const c of hub[lang].cards) {
      for (const k of ['titleEn', 'tagEn', 'descEn']) {
        assert.ok(typeof c[k] === 'string' && c[k].trim(), `${c.id} missing ${k}`);
        assert.doesNotMatch(c[k], IT_MARKERS, `${c.id}.${k} has Italian UI words: ${c[k]}`);
      }
    }
  }
});

test('UX-07: Hub render() picks the *En fields when uiLang=en', () => {
  assert.match(html, /const pick = \(obj, key\) => \(isEn && obj\[`\$\{key\}En`\]\)/);
  for (const k of ["pick(c, 'title')", "pick(c, 'desc')", "pick(c, 'tag')", "pick(cfg, 'heroSub')"]) {
    assert.ok(html.includes(k), `render must use ${k}`);
  }
});

test('UX-19: Hub card image is a focusable <a href>, never a div with onclick', () => {
  assert.ok(!/class="hub-card-media"[^>]*onclick/.test(html));
  assert.ok(/<a class="hub-card-media" href="\$\{primaryUrl\}"/.test(html));
  assert.ok(!/onclick=/.test(html), 'index.html should not use inline onclick handlers');
});

test('UX-06: Hub hero nav marks the keyboard-only tab and hides it when keyboard=false', () => {
  assert.match(html, /label: 'Tastiera', labelEn: 'Keyboard', requiresKeyboard: true/);
  assert.match(html, /data-requires-keyboard="1"\$\{ipadHideKeyboard \? ' hidden' : ''\}/);
});

test('C-09: German articles card calls the puffin "pulcinella di mare" (puffino is a shearwater)', () => {
  const hub = loadHubData();
  const card = hub.de.cards.find((c) => c.id === 'de-articles');
  assert.ok(card.desc.includes('pulcinella di mare'));
  assert.ok(!/puffino/.test(card.desc));
});

test('UX-16: no two Hub cards share the same exam; FR articles card opens the articles-focused quiz', () => {
  const hub = loadHubData();
  for (const lang of ['fr', 'de', 'it', 'en']) {
    const seen = new Map();
    for (const c of hub[lang].cards) {
      assert.ok(!seen.has(c.examUrl), `${lang}: ${c.id} and ${seen.get(c.examUrl)} share examUrl ${c.examUrl}`);
      seen.set(c.examUrl, c.id);
    }
  }
  assert.equal(hub.fr.cards.find((c) => c.id === 'fr-articles').examUrl, 'quiz.html?cat=objects&focus=articles');
});
