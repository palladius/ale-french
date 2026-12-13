// UX-11: every local JS/CSS asset is referenced with ONE consistent cache-busting ?v= (its content hash) on ALL pages.
// If this fails after editing a shared file, run: node scripts/stamp-assets.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const stamp = await import(pathToFileURL(path.join(ROOT_DIR, 'scripts', 'stamp-assets.mjs')).href);

test('UX-11: all shared asset references carry the same, current ?v= on every page', () => {
  const problems = stamp.checkAll(ROOT_DIR);
  assert.deepEqual(problems, [], `Stale/inconsistent ?v= (run node scripts/stamp-assets.mjs):\n${problems.slice(0, 20).join('\n')}`);
});

test('UX-11: per asset, every page uses an identical version string', () => {
  const byAsset = new Map();
  for (const f of stamp.listHtmlPages(ROOT_DIR)) {
    for (const r of stamp.scanFile(f, ROOT_DIR)) {
      if (!byAsset.has(r.asset)) byAsset.set(r.asset, new Set());
      byAsset.get(r.asset).add(r.version);
    }
  }
  for (const shared of ['profile-switcher.css', 'profile-switcher.js', 'src/puffin-header.js', 'src/puffin-footer.js', 'src/puffin-login.js', 'src/device-mode.js']) {
    assert.ok(byAsset.has(shared), `${shared} should be referenced by some page`);
  }
  for (const [asset, versions] of byAsset) {
    assert.equal(versions.size, 1, `${asset} is referenced with ${versions.size} different ?v= values: ${[...versions].join(', ')}`);
  }
});

test('UX-11: the checker detects a mismatch (self-test on a temp tree)', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stamp-'));
  fs.mkdirSync(path.join(tmp, 'src'));
  fs.writeFileSync(path.join(tmp, 'shared.js'), 'console.log(1)');
  fs.writeFileSync(path.join(tmp, 'a.html'), '<script src="shared.js?v=1"></script>');
  fs.writeFileSync(path.join(tmp, 'b.html'), '<script src="shared.js?v=2"></script>');
  assert.equal(stamp.checkAll(tmp).length, 2);
  stamp.stampAll(tmp);
  assert.deepEqual(stamp.checkAll(tmp), []);
  const v = stamp.assetVersion(path.join(tmp, 'shared.js'));
  assert.ok(fs.readFileSync(path.join(tmp, 'a.html'), 'utf8').includes(`shared.js?v=${v}`));
  fs.rmSync(tmp, { recursive: true, force: true });
});
