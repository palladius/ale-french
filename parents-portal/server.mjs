// parents-portal/server.mjs
// Standalone private Parents Weekly Dashboard server:
// - Fast local iteration: `node parents-portal/server.mjs` -> http://localhost:8088
// - Private production: Cloud Run behind Identity-Aware Proxy (IAP) on PORT=8080

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  filterWeeklyScores,
  computeWeeklyReport,
  generateRemediationPlan,
  formatPlanMarkdown
} from './lib/weekly-analytics.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');
const VERSION_PATH = path.resolve(__dirname, '..', 'VERSION');
const APP_VERSION = fs.existsSync(VERSION_PATH) ? fs.readFileSync(VERSION_PATH, 'utf8').trim() : '2.1.0';
const RUNTIME_ENV = process.env.NODE_ENV || 'development';

const DEFAULT_SCORES_URL =
  process.env.PUFFIN_SCORES_URL ||
  'https://puffin-login-932724269481.europe-west1.run.app/v1/scores?game_id=ale-french&limit=300';
const APP_BASE_URL = process.env.SLINGUAZZO_APP_URL || 'https://palladius.github.io/ale-french';
const CACHE_TTL_MS = Number(process.env.SCORES_CACHE_TTL_MS || 15_000);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg'
};

let cache = { fetchedAt: 0, scores: [] };

async function fetchLiveScores(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cache.scores.length > 0 && now - cache.fetchedAt < CACHE_TTL_MS) {
    return { scores: cache.scores, cached: true, fetchedAt: cache.fetchedAt };
  }
  const res = await fetch(DEFAULT_SCORES_URL, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`Upstream PuffinLogin HTTP ${res.status}`);
  }
  const data = await res.json();
  const scores = Array.isArray(data) ? data : (data.scores || data.items || []);
  cache = { fetchedAt: now, scores };
  return { scores, cached: false, fetchedAt: now };
}

function getAuthenticatedParent(req) {
  // Cloud Run IAP injects X-Goog-Authenticated-User-Email: accounts.google.com:user@example.com
  const raw = req.headers['x-goog-authenticated-user-email'];
  if (raw) {
    return {
      mode: 'cloud-run-iap',
      email: String(raw).replace(/^accounts\.google\.com:/i, '')
    };
  }
  return { mode: 'local-dev', email: 'localhost (Riccardo & Kate dev)' };
}

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(payload));
}

export function createPortalServer({ scoresFetcher = fetchLiveScores } = {}) {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = url.pathname;
      const auth = getAuthenticatedParent(req);

      if (pathname === '/api/health') {
        return sendJson(res, 200, {
          ok: true,
          service: 'slinguazzo-parents-portal',
          version: APP_VERSION,
          env: RUNTIME_ENV,
          auth,
          upstream: DEFAULT_SCORES_URL
        });
      }

      if (pathname === '/api/scores') {
        const forceRefresh = url.searchParams.get('refresh') === '1';
        const { scores, cached, fetchedAt } = await scoresFetcher(forceRefresh);
        return sendJson(res, 200, { ok: true, count: scores.length, cached, fetchedAt, auth, scores });
      }

      if (pathname === '/api/weekly-report') {
        const forceRefresh = url.searchParams.get('refresh') === '1';
        const range = url.searchParams.get('range') || '7d';
        const child = url.searchParams.get('child') || 'all';
        const lang = url.searchParams.get('lang') || 'all';
        const includeNonKids = url.searchParams.get('includeNonKids') === '1';

        const { scores, cached, fetchedAt } = await scoresFetcher(forceRefresh);
        const filtered = filterWeeklyScores(scores, { range, child, lang, includeNonKids });
        const report = computeWeeklyReport(filtered);
        // Always keep Ale & Seby's card totals accurate for the selected time range (never zeroed when viewing Kate/Riccardo/Guest)
        const kidsInRange = filterWeeklyScores(scores, { range, child: 'all', lang: 'all', includeNonKids: false });
        const kidsByChild = computeWeeklyReport(kidsInRange).byChild;
        const plan = generateRemediationPlan(report, { baseUrl: APP_BASE_URL });
        const markdown = formatPlanMarkdown(report, plan, { periodLabel: range });

        // Compact summary for other family members (Riccardo, Kate, Nonna Lucilla, Guest) in the selected period
        const allInPeriod = filterWeeklyScores(scores, { range, child: 'all', lang, includeNonKids: true });
        const otherDefs = [
          { id: 'riccardo', name: 'Papà Riccardo', ring: '#facc15', avatar: '/avatars/riccardo.png' },
          { id: 'kate', name: 'Mamma Kate', ring: '#a855f7', avatar: '/avatars/kate.png' },
          { id: 'lucilla', name: 'Nonna Lucilla', ring: '#ec4899', avatar: '/avatars/lucilla.png' },
          { id: 'guest', name: 'Guest / Test', ring: '#94a3b8', avatar: '/avatars/guest.png' }
        ];
        const otherPlayers = otherDefs.map((o) => {
          const rows = allInPeriod.filter((s) => String(s.player_id || '').toLowerCase() === o.id);
          return { ...o, exams: rows.length };
        });

        return sendJson(res, 200, {
          ok: true,
          version: APP_VERSION,
          env: RUNTIME_ENV,
          auth,
          cached,
          fetchedAt,
          filters: { range, child, lang, includeNonKids },
          totalRawScores: scores.length,
          filteredScores: filtered,
          otherPlayers,
          kidsByChild,
          report,
          plan,
          markdown
        });
      }

      // Serve static files from parents-portal/public/
      const safeRel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const targetPath = path.resolve(PUBLIC_DIR, safeRel);
      if (!targetPath.startsWith(PUBLIC_DIR)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      if (!fs.existsSync(targetPath) || fs.statSync(targetPath).isDirectory()) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const ext = path.extname(targetPath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(targetPath).pipe(res);
    } catch (err) {
      sendJson(res, 502, { ok: false, error: err?.message || String(err) });
    }
  });
}

// Start server when run directly
const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  const port = Number(process.env.PORT || 8088);
  const server = createPortalServer();
  server.listen(port, () => {
    console.log(`👨‍👩‍👦 Slinguazzo Parents Portal running at http://localhost:${port}`);
    console.log(`   Upstream scores: ${DEFAULT_SCORES_URL}`);
  });
}
