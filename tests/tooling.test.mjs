// Tooling guards (T4, T9, T16, T21): secrets/markers never committed, full suite in `just test` + CI,
// integration test stubs production Firestore by default.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');

function isGitIgnored(rel) {
  try {
    execFileSync('git', ['check-ignore', '-q', '--no-index', rel], { cwd: ROOT_DIR, stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function recipeBody(justfile, name) {
  const lines = justfile.split(/\r?\n/);
  const start = lines.findIndex((l) => new RegExp(`^${name}(\\s|:)`).test(l));
  assert.ok(start >= 0, `Justfile recipe "${name}" must exist`);
  const body = [];
  for (let i = start + 1; i < lines.length && /^\s+\S/.test(lines[i]); i++) body.push(lines[i].trim());
  return { header: lines[start], body };
}

test('T4: .gitignore keeps API keys (.env) and the local .chumbia.touch marker out of git', { skip: !fs.existsSync(path.join(ROOT_DIR, '.git')) }, () => {
  assert.ok(fs.existsSync(path.join(ROOT_DIR, '.gitignore')), '.gitignore must exist');
  assert.equal(isGitIgnored('.env'), true, '.env must be git-ignored (generators read GEMINI_API_KEY from ROOT/.env)');
  assert.equal(isGitIgnored('.env.local'), true, '.env.* must be git-ignored');
  assert.equal(isGitIgnored('.chumbia.touch'), true, '.chumbia.touch must be git-ignored');
  assert.equal(isGitIgnored('audio/fr-games/sucre.mp3'), false, 'audio MP3s must NOT be ignored');
});

test('T4: deploy recipes take an explicit commit message and exclude secrets from `git add`', () => {
  const jf = read('Justfile');
  const deploy = recipeBody(jf, 'deploy');
  assert.match(deploy.header, /^deploy\s+msg\s*:\s*test\b/, 'deploy must take a msg parameter and depend on test');
  const addLine = deploy.body.find((l) => l.startsWith('git add'));
  assert.ok(addLine, 'deploy must stage files');
  for (const ex of ['.env', '.chumbia.touch']) {
    assert.ok(addLine.includes(`:(exclude)${ex}`), `deploy git add must exclude ${ex}`);
  }
  assert.ok(deploy.body.some((l) => l.includes('git commit -m "{{msg}}"')), 'deploy must commit with the caller-provided message');
  assert.ok(!/fix\(audio\): fix silent cards/.test(jf), 'no hard-coded stale commit messages');
});

test('T9: `just test` and CI both run the FULL suite (tests/*.test.mjs)', () => {
  const jf = read('Justfile');
  const t = recipeBody(jf, 'test');
  assert.deepEqual(t.body, ['node --test tests/*.test.mjs'], '`just test` must run every test file');

  const wf = path.join(ROOT_DIR, '.github', 'workflows', 'test.yml');
  assert.ok(fs.existsSync(wf), 'CI workflow .github/workflows/test.yml must exist');
  const yml = fs.readFileSync(wf, 'utf8');
  assert.match(yml, /on:\s*\n\s+push:/, 'CI must run on push');
  assert.match(yml, /pull_request:/, 'CI must run on pull_request');
  assert.match(yml, /node --test tests\/\*\.test\.mjs/, 'CI must run the full node suite');
  assert.doesNotMatch(yml, /--live/, 'CI must never write to production Firestore');
});

test('T1: mutation-smoke mutants (M1..M9) still apply to the current answer-checking code (no STALE mutant)', () => {
  const r = spawnSync('python3', [path.join(ROOT_DIR, 'scripts', 'mutation-smoke.py'), '--check-patterns'], { cwd: ROOT_DIR, encoding: 'utf8' });
  assert.equal(r.status, 0, `mutation-smoke has STALE mutants — update their patterns when refactoring answer checks:\n${r.stdout}${r.stderr}`);
  for (const id of ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9']) {
    assert.match(r.stdout, new RegExp(`ok\\s+${id}:`), `${id} must be defined and applicable`);
  }
});

test('UX-13: GitHub Pages (Jekyll) does not publish the Cloud Run parents-portal or test/tooling dirs', () => {
  const cfgPath = path.join(ROOT_DIR, '_config.yml');
  assert.ok(fs.existsSync(cfgPath), '_config.yml must exist');
  const cfg = fs.readFileSync(cfgPath, 'utf8');
  const excludeBlock = cfg.split(/\r?\n/).filter((l) => /^\s+-\s+/.test(l)).map((l) => l.replace(/^\s+-\s+/, '').replace(/["']/g, '').trim());
  for (const dir of ['parents-portal/', 'tests/', 'scripts/']) {
    assert.ok(excludeBlock.includes(dir), `_config.yml must exclude ${dir}`);
  }
  assert.ok(!fs.existsSync(path.join(ROOT_DIR, '.nojekyll')), '.nojekyll would bypass _config.yml excludes');
});

test('T16/T21: integration-test.py stubs /v1/scores by default, flags the bot, and --random is honestly documented', () => {
  const py = read('scripts/integration-test.py');
  assert.match(py, /add_argument\("--live"/, 'must expose an explicit --live opt-in');
  assert.match(py, /page\.route\(|context\.route\(/, 'must route (stub) score submissions when not --live');
  assert.match(py, /__SLINGUAZZO_BOT\s*=\s*true/, 'must flag the browser as a bot run via window.__SLINGUAZZO_BOT');
  const randomHelp = py.match(/add_argument\("--random"[^)]*\)/);
  assert.ok(randomHelp, '--random flag must exist');
  assert.doesNotMatch(randomHelp[0], /German P3/, '--random picks from ALL exams; help text must not claim German-only');
  const jf = read('Justfile');
  assert.doesNotMatch(jf, /random German P3 exam/, 'Justfile must not claim --random is German-only');
});
