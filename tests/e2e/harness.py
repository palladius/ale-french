"""Shared Playwright harness for EXAM-B behavioural regression tests.

Guarantees (never writes to production):
  * all *.run.app, ipify and Firestore traffic is aborted;
  * window.PuffinLogin.submitScore is replaced by a recorder -> window.__submits;
  * window.__SLINGUAZZO_BOT = true (so isBotRun() is true for harness runs).

Usage inside a test script:
    from harness import run_page
    with run_page('quiz.html?cat=objects') as (page, base):
        ...
        assert page.evaluate('window.__submits.length') == 1
"""
from __future__ import annotations

import contextlib
import functools
import http.server
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))

INIT_SCRIPT = r"""
(() => {
  window.__SLINGUAZZO_BOT = true;
  // Keep PuffinLogin on a local, aborted API (UX-12 made localhost default to prod).
  window.PUFFINLOGIN_ENV = Object.assign({}, window.PUFFINLOGIN_ENV, { apiUrl: '/v1', collectIp: false });
  window.__submits = [];
  const wrap = (obj) => {
    if (!obj || obj.__stubbed) return obj;
    try {
      const stub = function (payload) {
        window.__submits.push(JSON.parse(JSON.stringify(payload || {})));
        return Promise.resolve({ ok: true, stub: true });
      };
      Object.defineProperty(obj, 'submitScore', { configurable: false, get: () => stub, set: () => {} });
      Object.defineProperty(obj, '__stubbed', { value: true });
    } catch (e) {}
    return obj;
  };
  let current;
  Object.defineProperty(window, 'PuffinLogin', {
    configurable: true,
    get() { return current; },
    set(v) { current = wrap(v); },
  });
  // Silence Web Speech so tests are deterministic.
  try {
    window.__spoken = [];
    if (window.speechSynthesis) {
      window.speechSynthesis.speak = (u) => { window.__spoken.push(u && u.text); };
    }
  } catch (e) {}
  // Record audio element src requests.
  window.__audioSrcs = [];
  const origPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    try { window.__audioSrcs.push(this.currentSrc || this.src); } catch (e) {}
    return Promise.resolve();
  };
})();
"""


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):  # noqa: D401
        pass


@contextlib.contextmanager
def serve():
    handler = functools.partial(_QuietHandler, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.ThreadingTCPServer(('127.0.0.1', 0), handler) as httpd:
        port = httpd.server_address[1]
        t = threading.Thread(target=httpd.serve_forever, daemon=True)
        t.start()
        try:
            yield f'http://127.0.0.1:{port}'
        finally:
            httpd.shutdown()


def _launch(p):
    kw = {'headless': True, 'args': ['--no-sandbox', '--disable-dev-shm-usage',
                                      '--autoplay-policy=no-user-gesture-required']}
    if os.path.exists('/usr/bin/google-chrome'):
        kw['executable_path'] = '/usr/bin/google-chrome'
    return p.chromium.launch(**kw)


@contextlib.contextmanager
def run_page(path: str, local_storage: dict | None = None, viewport=None, before_load=None):
    """Open `path` (relative to repo root) with network to prod blocked and submitScore stubbed."""
    with serve() as base, sync_playwright() as p:
        browser = _launch(p)
        ctx = browser.new_context(viewport=viewport or {'width': 1280, 'height': 900})
        for pat in ('**/*.run.app/**', '**/api.ipify.org/**', '**/*ipify*/**',
                    '**/firestore.googleapis.com/**', '**/*.googleapis.com/**', '**/v1/**'):
            ctx.route(pat, lambda route: route.abort())
        ctx.add_init_script(INIT_SCRIPT)
        if local_storage:
            import json
            ctx.add_init_script(
                "(() => { const d = %s; if (!sessionStorage.getItem('__ls_seeded')) {"
                " for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v);"
                " sessionStorage.setItem('__ls_seeded', '1'); } })();" % json.dumps(local_storage)
            )
        if before_load:
            before_load(ctx)
        page = ctx.new_page()
        errors: list[str] = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.__dict__['js_errors'] = errors
        page.goto(f'{base}/{path}', wait_until='load')
        try:
            yield page, base
        finally:
            browser.close()


def main_guard(tests):
    """Run a list of (name, fn) and exit non-zero on first failure."""
    failed = 0
    for name, fn in tests:
        try:
            fn()
            print(f'PASS {name}')
        except Exception as e:  # noqa: BLE001
            failed += 1
            print(f'FAIL {name}: {e!r}')
    sys.exit(1 if failed else 0)
