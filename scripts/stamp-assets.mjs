#!/usr/bin/env node
// scripts/stamp-assets.mjs — UX-11: one consistent cache-busting `?v=` per local JS/CSS asset across ALL pages.
// The version is the first 8 hex chars of the asset's SHA-256, so any edit to a shared file busts every page at once.
//   node scripts/stamp-assets.mjs          → rewrite all references in place
//   node scripts/stamp-assets.mjs --check  → exit 1 if any reference is missing/stale/inconsistent (used by tests)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set(['node_modules', '.git', 'parents-portal', 'audio', 'images', 'assets', 'tests', 'scripts', '.github']);

export function listHtmlPages(root = ROOT) {
  const out = [];
  (function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.isDirectory()) {
        if (!SKIP_DIRS.has(ent.name)) walk(path.join(dir, ent.name));
      } else if (ent.name.endsWith('.html')) {
        out.push(path.join(dir, ent.name));
      }
    }
  })(root);
  return out.sort();
}

export function assetVersion(absPath) {
  return crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex').slice(0, 8);
}

// Matches src="x.js?v=..", href="x.css", and ES `import ... from './src/x.js'` / `'./puffin-cards.js'`
const REF_RE = /(\b(?:src|href)=["']|\bfrom\s+["']|\bimport\(\s*["'])(\.{0,2}\/?[A-Za-z0-9_./-]+\.(?:js|css|mjs))(\?v=[^"'#]*)?(["'])/g;

export function scanFile(absFile, root = ROOT) {
  const text = fs.readFileSync(absFile, 'utf8');
  const refs = [];
  let m;
  REF_RE.lastIndex = 0;
  while ((m = REF_RE.exec(text)) !== null) {
    const rawPath = m[2];
    if (/^https?:/i.test(rawPath) || rawPath.startsWith('//')) continue;
    const abs = path.resolve(path.dirname(absFile), rawPath);
    if (!abs.startsWith(root) || !fs.existsSync(abs)) continue;
    refs.push({ file: absFile, asset: path.relative(root, abs), raw: m[0], version: m[3] ? m[3].slice(3) : null });
  }
  return refs;
}

export function checkAll(root = ROOT) {
  const problems = [];
  const files = [...listHtmlPages(root), path.join(root, 'src', 'puffin-login.js')].filter((f) => fs.existsSync(f));
  for (const f of files) {
    for (const r of scanFile(f, root)) {
      const want = assetVersion(path.join(root, r.asset));
      if (r.version !== want) problems.push(`${path.relative(root, r.file)}: ${r.asset} has ?v=${r.version ?? '(none)'} but expected ?v=${want}`);
    }
  }
  return problems;
}

export function stampAll(root = ROOT) {
  const files = [...listHtmlPages(root), path.join(root, 'src', 'puffin-login.js')].filter((f) => fs.existsSync(f));
  let changed = 0;
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8');
    const next = text.replace(REF_RE, (whole, pre, rawPath, _v, quote) => {
      if (/^https?:/i.test(rawPath) || rawPath.startsWith('//')) return whole;
      const abs = path.resolve(path.dirname(f), rawPath);
      if (!abs.startsWith(root) || !fs.existsSync(abs)) return whole;
      return `${pre}${rawPath}?v=${assetVersion(abs)}${quote}`;
    });
    if (next !== text) {
      fs.writeFileSync(f, next);
      changed += 1;
    }
  }
  return changed;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    const problems = checkAll();
    if (problems.length) {
      console.error(problems.join('\n'));
      console.error(`\n${problems.length} stale/missing ?v= references. Run: node scripts/stamp-assets.mjs`);
      process.exit(1);
    }
    console.log('All asset ?v= stamps are consistent.');
  } else {
    // puffin-login.js is stamped last-but-one problem: its own hash changes when its import line is stamped,
    // so stamp twice to reach a fixed point for pages that reference it.
    let n = stampAll();
    n += stampAll();
    console.log(`Stamped ${n} file(s).`);
  }
}
