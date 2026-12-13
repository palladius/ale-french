// Runs every tests/e2e/test_*.py Playwright regression script (behavioural, browser-driven).
// Each script uses tests/e2e/harness.py, which aborts *.run.app / ipify / Firestore traffic and
// stubs PuffinLogin.submitScore, so nothing is ever written to production.
// Skips (does not fail) when `uv` or a Chromium/Chrome binary is not available.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const E2E_DIR = path.join(ROOT, 'tests', 'e2e');

const hasUv = spawnSync('uv', ['--version'], { stdio: 'ignore' }).status === 0;
const hasChrome = fs.existsSync('/usr/bin/google-chrome') || !!process.env.PLAYWRIGHT_BROWSERS_PATH;
const skip = (!hasUv || !hasChrome || process.env.SKIP_BROWSER_TESTS === '1')
  ? 'uv/Chrome not available (or SKIP_BROWSER_TESTS=1)'
  : false;

const scripts = fs.existsSync(E2E_DIR)
  ? fs.readdirSync(E2E_DIR).filter((f) => /^test_.*\.py$/.test(f)).sort()
  : [];

for (const script of scripts) {
  test(`browser regression: ${script}`, { skip, timeout: 240000 }, () => {
    const env = {
      ...process.env,
      UV_CACHE_DIR: process.env.UV_CACHE_DIR || '/tmp/uv-cache',
      UV_LINK_MODE: 'copy',
      UV_INDEX_URL: process.env.UV_INDEX_URL || 'https://pypi.org/simple',
      PYTHONPATH: E2E_DIR,
    };
    const res = spawnSync('uv', ['run', '--with', 'playwright', 'python3', path.join(E2E_DIR, script)], {
      cwd: ROOT, env, encoding: 'utf8', timeout: 230000,
    });
    const out = `${res.stdout || ''}\n${res.stderr || ''}`;
    assert.equal(res.status, 0, `${script} failed:\n${out.slice(-4000)}`);
  });
}
