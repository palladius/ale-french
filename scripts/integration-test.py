#!/usr/bin/env python3
"""
Slinguazzo End-to-End Adversarial Playability & Integration Test Runner.

Runs a real headless Chromium/Chrome browser via Playwright against an ephemeral
local HTTP server (or an explicit --base-url), logs in as guest Bot ("IntegrationBot"),
plays through German P3 standalone exams from Q1 to the 🏆 Esame Completato medal screen,
verifies anti-spoiler/anti-lame rules, fixed denominators, zero duplicates, automatic advance,
score submission (extra.play_id & extra.is_bot), and 10-run deck variability.

Every exam answers at least ONE question wrong on purpose and asserts correct == total - 1, so
"any answer is accepted" / "every answer is rejected" bugs fail the run (see scripts/mutation-smoke.py).

Firestore safety: by default every NON-GET request to *.run.app (POST /v1/scores, /v1/logins,
/v1/cards/unlock, ...) is answered by a local stub (HTTP 201) and never reaches production.
Pass --live to really submit (is_bot=true) to the production Cloud Run API.

Usage:
  just integration-test                      # stubbed, safe
  just integration-test --exam adjektive
  just integration-test-live                 # REAL production writes
  uv run --with playwright python3 scripts/integration-test.py --exam adjektive
"""

from __future__ import annotations

import argparse
import functools
import http.server
import json
import os
import random
import re
import socketserver
import sys
import threading
import time
from pathlib import Path
from typing import Any

from playwright.sync_api import Page, Response, sync_playwright

ROOT_DIR = Path(__file__).resolve().parent.parent
CLOUD_API_URL = "https://puffin-login-932724269481.europe-west1.run.app/v1"
CLOUD_SCORES_URL_SUBSTR = "puffin-login-932724269481.europe-west1.run.app/v1/scores"
BOT_GUEST_NAME = "IntegrationBot"
BOT_DISPLAY_LABEL = "Bot"
# Question index (1-based) answered WRONG on purpose in every exam (T5).
WRONG_Q = 2
_STUB_COUNTER = {"n": 0}


def install_network_guards(context: Any, live: bool) -> None:
    """T16: keep production clean. In stub mode, writes to *.run.app get a fake 201 locally."""
    context.route("**://api.ipify.org/**", lambda route: route.abort())
    if live:
        return

    def handle(route: Any) -> None:
        req = route.request
        if req.method.upper() in ("GET", "HEAD", "OPTIONS"):
            route.continue_()
            return
        _STUB_COUNTER["n"] += 1
        body: dict[str, Any] = {"ok": True, "stub": True, "id": f"stub_{_STUB_COUNTER['n']}"}
        try:
            body["echo"] = json.loads(req.post_data or "{}")
        except Exception:
            pass
        route.fulfill(
            status=201,
            content_type="application/json",
            headers={"Access-Control-Allow-Origin": "*"},
            body=json.dumps(body),
        )

    context.route("**/*.run.app/**", handle)


def hud_correct_count(hud_text: str) -> int | None:
    """Read the running 'correct' counter from an exam HUD ('✅ Giuste: 3', '✅ Correct: 3', '✅ 3')."""
    m = re.search(r"✅\s*(?:Giuste|Correct|Richtig)?\s*:?\s*(\d+)", hud_text or "")
    return int(m.group(1)) if m else None


def pick_wrong(choices: list[str], *also_ok: str) -> str:
    """Pick a choice that is NOT any accepted answer (raises if the UI offers no wrong option)."""
    ok = {a for a in also_ok if a}
    for c in choices:
        if c not in ok:
            return c
    raise AssertionError(f"Nessuna opzione sbagliata disponibile: choices={choices} ok={sorted(ok)}")


def wrong_cut(word: str, correct_cuts: list[int]) -> int:
    for c in range(1, len(word)):
        if c not in correct_cuts:
            return c
    raise AssertionError(f"Impossibile trovare un taglio sbagliato per {word!r}")


class QuietHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: Any) -> None:
        pass


class ThreadedTCPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def start_ephemeral_server(directory: Path) -> tuple[ThreadedTCPServer, str]:
    handler = functools.partial(QuietHTTPRequestHandler, directory=str(directory))
    server = ThreadedTCPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, f"http://127.0.0.1:{port}"


def launch_browser(p: Any):
    chrome_path = "/usr/bin/google-chrome"
    launch_kwargs: dict[str, Any] = {
        "headless": True,
        "args": [
            "--no-sandbox",
            "--disable-dev-shm-usage",
            "--autoplay-policy=no-user-gesture-required",
        ],
    }
    if os.path.exists(chrome_path):
        launch_kwargs["executable_path"] = chrome_path
    return p.chromium.launch(**launch_kwargs)


def login_as_bot(page: Page) -> None:
    page.wait_for_function(
        "() => window.PuffinLogin && typeof window.PuffinLogin.loginAsGuest === 'function'",
        timeout=10000,
    )
    page.evaluate(
        """(guestName) => {
            window.PuffinLogin.loginAsGuest(guestName);
            const dlg = document.querySelector('puffin-login dialog[open]');
            if (dlg) try { dlg.close(); } catch (_) {}
        }""",
        BOT_GUEST_NAME,
    )


def check_header_not_white(page: Page, page_label: str) -> None:
    res = page.evaluate(
        """() => {
            const hero = document.querySelector('header.hero-banner');
            if (hero) {
                const cs = getComputedStyle(hero);
                return { kind: 'hero', bg: cs.backgroundColor, bgImg: cs.backgroundImage };
            }
            const ph = document.querySelector('puffin-header');
            if (!ph) return { kind: 'missing', bg: '', bgImg: '' };
            const inner = ph.querySelector('header, .ph-bar, .puffin-header-bar') || ph.shadowRoot?.querySelector('header, .ph-bar, .puffin-header-bar') || ph;
            // T18: a transparent header over a white page IS a white header -> walk up to the
            // first element that actually paints a background colour or image.
            const isClear = (c) => !c || c === 'transparent' || /rgba\\([^)]*,\\s*0\\)$/.test(c.replace(/\\s/g, ''));
            let el = inner, cs = getComputedStyle(inner);
            while (el && isClear(cs.backgroundColor) && (!cs.backgroundImage || cs.backgroundImage === 'none')) {
                el = el.parentElement || (el.getRootNode && el.getRootNode().host) || null;
                cs = el ? getComputedStyle(el) : null;
                if (!cs) break;
            }
            const bg = cs ? cs.backgroundColor : 'rgb(255, 255, 255)';
            const bgImg = cs ? cs.backgroundImage : 'none';
            return { kind: 'puffin-header', bg: isClear(bg) ? 'rgb(255, 255, 255)' : bg, bgImg, text: (inner.textContent || '').trim().slice(0, 60), paintedBy: el ? el.tagName : 'none' };
        }"""
    )
    bg = (res.get("bg") or "").replace(" ", "")
    bg_img = res.get("bgImg") or ""
    if res.get("kind") == "missing":
        raise AssertionError(f"[{page_label}] Header mancante!")
    if bg in ("rgb(255,255,255)", "rgba(255,255,255,1)") and (not bg_img or bg_img == "none"):
        raise AssertionError(f"[{page_label}] Header bianco rilevato! ({res})")


def check_images_loaded(page: Page, scope_selector: str = "main") -> list[str]:
    return page.evaluate(
        """(sel) => {
            const root = document.querySelector(sel) || document.body;
            const broken = [];
            for (const img of root.querySelectorAll('img')) {
                const cs = getComputedStyle(img);
                if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                if (!img.complete || img.naturalWidth === 0) {
                    broken.push(img.getAttribute('src') || '(no-src)');
                }
            }
            return broken;
        }""",
        scope_selector,
    )


def parse_hud_progress(hud_text: str) -> tuple[int, int, int]:
    """Parse 'Domanda X / N · ✅ Giuste: Y' -> (X, N, Y)."""
    m = re.search(r"Domanda\s+(\d+)\s*/\s*(\d+).*?Giuste:\s*(\d+)", hud_text)
    if not m:
        raise AssertionError(f"Formato HUD inatteso: {hud_text!r}")
    return int(m.group(1)), int(m.group(2)), int(m.group(3))


def wait_for_auto_advance(page: Page, prev_q_num: int, expected_total: int, is_last: bool, timeout_ms: int = 5000) -> None:
    """Assert automatic advance (~1.1s) WITHOUT clicking any 'Prossimo' button."""
    if is_last:
        page.wait_for_selector("#roundCompleteCard", state="visible", timeout=timeout_ms)
    else:
        expected_next = prev_q_num + 1
        page.wait_for_function(
            """([nextQ, total]) => {
                const el = document.getElementById('examHudProgress');
                if (!el) return false;
                const txt = el.textContent || '';
                const m = txt.match(/Domanda\\s+(\\d+)\\s*\\/\\s*(\\d+)/);
                if (!m) return false;
                return Number(m[1]) === nextQ && Number(m[2]) === total;
            }""",
            arg=[expected_next, expected_total],
            timeout=timeout_ms,
        )


def audit_hub_and_standalone_shell(page: Page, base_url: str, page_errors: list[str]) -> None:
    print("🔎 [Audit Hub & Shell] Verifica index.html?lang=de + german-p3.html standalone...")
    page.goto(f"{base_url}/index.html?lang=de", wait_until="networkidle")
    login_as_bot(page)
    page.wait_for_timeout(300)

    check_header_not_white(page, "index.html?lang=de")
    broken = check_images_loaded(page, "main")
    if broken:
        raise AssertionError(f"Immagini rotte su index.html?lang=de: {broken}")

    hub_check = page.evaluate(
        """() => {
            const bodyText = document.body.innerText || '';
            const navText = (document.querySelector('#homeNavTabs') || document.body).innerText || '';
            const questCard = document.querySelector('[data-card-id="de-p3-quest"], a[href="german-p3.html"]');
            const cards = Array.from(document.querySelectorAll('.hub-card')).map(c => c.innerText.trim().split('\\n')[0]);
            return {
                hasQuestTitle: bodyText.includes('Deutschprofi P3 Quest'),
                hasQuestNav: navText.includes('Quest P3'),
                hasQuestCardEl: Boolean(questCard),
                cardCount: cards.length,
                cards
            };
        }"""
    )
    if hub_check["hasQuestTitle"] or hub_check["hasQuestNav"] or hub_check["hasQuestCardEl"]:
        raise AssertionError(f"Quest P3 NON nascosta su index.html?lang=de! {hub_check}")

    # Verify standalone german-p3.html shell in Exam vs Play mode
    page.goto(f"{base_url}/german-p3.html?tab=adjektive&mode=exam&standalone=1", wait_until="networkidle")
    login_as_bot(page)
    shell_exam = page.evaluate(
        """() => {
            const visible = (sel) => {
                const el = document.querySelector(sel);
                if (!el) return false;
                const cs = getComputedStyle(el);
                return cs.display !== 'none' && cs.visibility !== 'hidden' && el.offsetParent !== null;
            };
            return {
                questHeroVisible: visible('#questHero'),
                questMapVisible: visible('#questMap'),
                openFullQuestExists: Boolean(document.querySelector('#btnOpenFullQuest')),
                completeStageVisibleInExam: visible('#btnCompleteStage'),
                hudVisibleInExam: visible('#examHud')
            };
        }"""
    )
    if shell_exam["questHeroVisible"] or shell_exam["questMapVisible"] or shell_exam["openFullQuestExists"]:
        raise AssertionError(f"Quest UI ancora visibile in standalone mode! {shell_exam}")
    if shell_exam["completeStageVisibleInExam"]:
        raise AssertionError("Bottone '⭐ Segna tappa completata' VISIBILE in Exam Mode (deve essere nascosto)!")
    if not shell_exam["hudVisibleInExam"]:
        raise AssertionError("Exam HUD non visibile in Exam Mode!")

    # Verify Play Mode DOES show #btnCompleteStage
    page.goto(f"{base_url}/german-p3.html?tab=adjektive&mode=play&standalone=1", wait_until="networkidle")
    complete_in_play = page.evaluate(
        """() => {
            const el = document.querySelector('#btnCompleteStage');
            if (!el) return false;
            return getComputedStyle(el).display !== 'none';
        }"""
    )
    if not complete_in_play:
        raise AssertionError("Bottone '⭐ Segna tappa completata' nascosto anche in Play Mode!")

    check_header_not_white(page, "german-p3.html")

    # Verify French Hub (`index.html?lang=fr`) has GHI #5 Mots Cachés + GHI #6 La Liste des Courses (with keyboard badge)
    page.goto(f"{base_url}/index.html?lang=fr", wait_until="networkidle")
    login_as_bot(page)
    page.wait_for_timeout(250)
    check_header_not_white(page, "index.html?lang=fr")
    broken_fr = check_images_loaded(page, "main")
    if broken_fr:
        raise AssertionError(f"Immagini rotte su index.html?lang=fr: {broken_fr}")
    fr_hub = page.evaluate(
        """() => {
            const text = document.body.innerText || '';
            const html = document.body.innerHTML || '';
            return {
                hasMotsCaches: text.includes('Mots Cachés') && html.includes('mots-caches.html'),
                hasListeCourses: text.includes('Liste des Courses') && html.includes('liste-courses.html'),
                hasKeyboardBadge: text.includes('Tastiera'),
                cardCount: document.querySelectorAll('.hub-card').length
            };
        }"""
    )
    if not (fr_hub["hasMotsCaches"] and fr_hub["hasListeCourses"] and fr_hub["hasKeyboardBadge"]):
        raise AssertionError(f"Card FR mancanti su index.html?lang=fr! {fr_hub}")

    # Verify Italian Hub (`index.html?lang=it`) has all 5 new cross-pollinated IT cards
    page.goto(f"{base_url}/index.html?lang=it", wait_until="networkidle")
    login_as_bot(page)
    page.wait_for_timeout(200)
    check_header_not_white(page, "index.html?lang=it")
    broken_it = check_images_loaded(page, "main")
    if broken_it:
        raise AssertionError(f"Immagini rotte su index.html?lang=it: {broken_it}")
    it_hub = page.evaluate(
        """() => {
            const html = document.body.innerHTML || '';
            return {
                hasCrucipuzzle: html.includes('it-crucipuzzle.jpg'),
                hasParoleBuchi: html.includes('it-parole-buchi.jpg'),
                hasSillabe: html.includes('it-sillabe.jpg'),
                hasContrari: html.includes('it-contrari.jpg'),
                hasPunteggiatura: html.includes('it-punteggiatura.jpg'),
                cardCount: document.querySelectorAll('.hub-card').length
            };
        }"""
    )
    if not all([it_hub["hasCrucipuzzle"], it_hub["hasParoleBuchi"], it_hub["hasSillabe"], it_hub["hasContrari"], it_hub["hasPunteggiatura"]]):
        raise AssertionError(f"Card cross-pollination IT mancanti su index.html?lang=it! {it_hub}")

    # Verify English Hub (`index.html?lang=en`) stays compact (ONLY There/They're/Their) + 4-language slider single-row intact at 960x900 & 1280x800 + uiLang toggle
    page.goto(f"{base_url}/index.html?lang=en", wait_until="networkidle")
    login_as_bot(page)
    page.wait_for_timeout(250)
    check_header_not_white(page, "index.html?lang=en")
    broken_en = check_images_loaded(page, "main")
    if broken_en:
        raise AssertionError(f"Immagini rotte su index.html?lang=en: {broken_en}")
    en_hub = page.evaluate(
        """() => {
            const html = document.body.innerHTML || '';
            const text = document.body.innerText || '';
            const img = document.querySelector('img[src*="en-homophones.jpg"]');
            return {
                hasEnCard: text.includes("There") && text.includes("Their") && html.includes('english.html'),
                enImgLoaded: Boolean(img && img.complete && img.naturalWidth > 0),
                cardCount: document.querySelectorAll('.hub-card').length
            };
        }"""
    )
    if not (en_hub["hasEnCard"] and en_hub["enImgLoaded"] and en_hub["cardCount"] == 1):
        raise AssertionError(f"Hub EN deve avere SOLO la card There/They're/Their! {en_hub}")

    # Test uiLang toggle it <-> en
    ui_toggle_ok = page.evaluate(
        """() => {
            if (typeof window.setPuffinSettings !== 'function' || typeof window.getPuffinSettings !== 'function') return true;
            window.setPuffinSettings({ uiLang: 'en' });
            const isEn = window.getPuffinSettings().uiLang === 'en';
            window.setPuffinSettings({ uiLang: 'it' });
            const isIt = window.getPuffinSettings().uiLang === 'it';
            return isEn && isIt;
        }"""
    )
    if not ui_toggle_ok:
        raise AssertionError("Toggle uiLang it <-> en non funzionante!")

    for vw, vh in [(960, 900), (1280, 800)]:
        page.set_viewport_size({"width": vw, "height": vh})
        page.wait_for_timeout(120)
        slider_ok = page.evaluate(
            """() => {
                const slider = document.getElementById('lang-slider-control');
                if (!slider) return { ok: false, reason: 'missing #lang-slider-control' };
                const btns = Array.from(slider.querySelectorAll('.lang-slider-btn'));
                const langs = btns.map(b => b.dataset.lang);
                const tops = btns.map(b => Math.round(b.getBoundingClientRect().top));
                const maxDiff = tops.length ? Math.max(...tops) - Math.min(...tops) : 999;
                const sr = slider.getBoundingClientRect();
                const overflow = document.documentElement.scrollWidth > window.innerWidth + 2;
                return {
                    ok: langs.join(',') === 'fr,de,it,en' && maxDiff <= 3 && sr.height <= 48 && !overflow,
                    langs,
                    maxDiff,
                    sliderHeight: Math.round(sr.height),
                    overflow
                };
            }"""
        )
        if not slider_ok["ok"]:
            raise AssertionError(f"Slider 4-lingue rotto/wrapped a {vw}x{vh}: {slider_ok}")
    page.set_viewport_size({"width": 1280, "height": 900})

    if page_errors:
        raise AssertionError(f"pageerror durante audit Hub/Shell: {page_errors}")

    print(
        f"  ✅ Hub DE ({hub_check['cardCount']} card, Quest nascosta) | "
        f"Hub FR ({fr_hub['cardCount']} card) | Hub IT ({it_hub['cardCount']} card) | "
        f"Hub EN ({en_hub['cardCount']} card) | Slider FR|DE|IT|EN 1-riga @ 960x900 & 1280x800 + uiLang IT/EN ✅"
    )


class FirestoreScoreCapture:
    """Captures real POST /v1/scores requests and HTTP responses from PuffinLogin."""

    def __init__(self, page: Page) -> None:
        self.events: list[dict[str, Any]] = []
        self._page = page
        page.on("response", self._on_response)

    def _on_response(self, response: Response) -> None:
        if CLOUD_SCORES_URL_SUBSTR not in response.url:
            return
        if response.request.method.upper() != "POST":
            return
        req_body: dict[str, Any] = {}
        try:
            raw = response.request.post_data or "{}"
            req_body = json.loads(raw)
        except Exception:
            req_body = {}
        resp_body: Any = None
        try:
            resp_body = response.json()
        except Exception:
            try:
                resp_body = response.text()
            except Exception:
                resp_body = None
        self.events.append(
            {
                "url": response.url,
                "status": response.status,
                "req": req_body,
                "resp": resp_body,
            }
        )

    def reset(self) -> None:
        self.events.clear()

    def wait_for_score(self, expected_play_id: str, timeout_s: float = 8.0) -> dict[str, Any]:
        deadline = time.time() + timeout_s
        while time.time() < deadline:
            for ev in reversed(self.events):
                extra = (ev.get("req") or {}).get("extra") or {}
                if not expected_play_id or extra.get("play_id") == expected_play_id:
                    return ev
            self._page.wait_for_timeout(120)
        raise AssertionError(
            f"Nessuna POST live a {CLOUD_SCORES_URL_SUBSTR} ricevuta entro {timeout_s}s "
            f"(play_id={expected_play_id}, catturati={len(self.events)})"
        )


def verify_firestore_and_summary(
    page: Page,
    capture: FirestoreScoreCapture,
    expected_total: int,
    expected_correct: int,
    seen_prompts: list[str],
    require_is_bot: bool = True,
) -> None:
    snap = page.evaluate("() => window.__SLINGUAZZO_LAST_EXAM || null")
    if not snap:
        raise AssertionError("window.__SLINGUAZZO_LAST_EXAM non impostato a fine esame!")
    play_id = snap.get("playId") or ""
    if not play_id.startswith("play_"):
        raise AssertionError(f"playId mancante o invalido: {snap}")
    if snap.get("total") != expected_total:
        raise AssertionError(f"Snapshot total={snap.get('total')} != expected={expected_total}")
    if snap.get("correct") != expected_correct:
        raise AssertionError(f"Snapshot correct={snap.get('correct')} != expected={expected_correct}")

    unique_count = len(set(seen_prompts))
    if unique_count != expected_total:
        raise AssertionError(
            f"DUPLICATI RILEVATI! unique={unique_count}/{expected_total}, prompts={seen_prompts}"
        )

    card_text = page.locator("#roundCompleteCard").inner_text()
    if not any(tok in card_text for tok in ("Esame Completato", "Grille Completata", "Crucipuzzle Completato", "Exam Complete", "Puzzle Complete", "Geschafft", "Completat")):
        raise AssertionError(f"Schermata finale non mostra completamento: {card_text}")

    ev = capture.wait_for_score(play_id)
    status = ev["status"]
    if status not in (200, 201):
        raise AssertionError(f"Firestore Cloud Run POST /v1/scores HTTP {status}: {ev['resp']}")

    req = ev["req"]
    extra = req.get("extra") or {}
    if extra.get("play_id") != play_id:
        raise AssertionError(f"Mismatch extra.play_id={extra.get('play_id')} vs {play_id}")
    if require_is_bot and extra.get("is_bot") is not True:
        raise AssertionError(f"extra.is_bot mancante o != true nel payload Firestore! extra={extra}")
    # The submitted payload must carry the SAME correct/total the kid saw (no free points).
    if "correct" in extra and extra.get("correct") != expected_correct:
        raise AssertionError(f"Payload extra.correct={extra.get('correct')} != expected={expected_correct}")
    if "total" in extra and extra.get("total") != expected_total:
        raise AssertionError(f"Payload extra.total={extra.get('total')} != expected={expected_total}")
    # Exactly ONE submission per play_id (outbox re-POSTs / double-submit are bugs).
    page.wait_for_timeout(400)
    same_play = [e for e in capture.events if ((e.get("req") or {}).get("extra") or {}).get("play_id") == play_id]
    if len(same_play) != 1:
        raise AssertionError(f"Attesa 1 POST /v1/scores per play_id={play_id}, trovate {len(same_play)}")

    resp = ev["resp"] if isinstance(ev["resp"], dict) else {}
    score_id = (
        resp.get("id")
        or resp.get("score_id")
        or (resp.get("score") or {}).get("id")
        or req.get("id")
        or snap.get("submittedScoreId")
        or "ok"
    )
    points = snap.get("score", 0)
    print(
        f"🏁 DONE [play_id={play_id}] {expected_correct}/{expected_total} ({points} pt) "
        f"| unique={unique_count}/{expected_total} | fixed_total={expected_total} "
        f"| firestore={score_id} (HTTP {status})"
    )


def get_app_version_and_play_id(page: Page) -> tuple[str, str]:
    info = page.evaluate(
        """() => ({
            ver: window.ALE_FRENCH_VERSION || '2.1.0',
            // playId is exposed on __SLINGUAZZO_LAST_EXAM at completion; read pre-exam if exposed
            prePlayId: (window.__SLINGUAZZO_CURRENT_PLAY_ID || '')
        })"""
    )
    return str(info["ver"]), str(info["prePlayId"])


def open_exam(page: Page, base_url: str, tab: str, sub_index: int = 0) -> None:
    # Explicit ?sub=N = single sub-exercise exam (without it, exam mode runs the 10-question Hub chain).
    page.goto(f"{base_url}/german-p3.html?tab={tab}&mode=exam&standalone=1&sub={sub_index}", wait_until="domcontentloaded")
    login_as_bot(page)
    page.wait_for_selector("#examHud", state="visible", timeout=8000)
    page.wait_for_selector("#examHudProgress", state="visible", timeout=5000)


def run_exam_adjektive(page: Page, base_url: str, capture: FirestoreScoreCapture) -> None:
    capture.reset()
    open_exam(page, base_url, "adjektive", sub_index=0)
    ver, _ = get_app_version_and_play_id(page)

    hud_txt = page.locator("#examHudProgress").inner_text()
    _, fixed_total, _ = parse_hud_progress(hud_txt)
    if fixed_total != 10:
        raise AssertionError(f"Adjektive exam deve avere 10 domande fisse, trovato {fixed_total}!")

    words_lookup = page.evaluate(
        "() => (window.GERMAN_P3_DATA?.adjektive?.words || []).map(w => ({ word: w.word, it: w.it, img: w.img }))"
    )
    if len(words_lookup) < 16:
        raise AssertionError(f"Pool adjektive.words troppo piccolo ({len(words_lookup)} < 16)!")

    # Intentional 1 wrong answer on Q2 to exercise wrong_answers + Da ripassare
    intentional_wrong_idx = 2
    seen: list[str] = []
    correct_count = 0
    lines: list[str] = []

    for q_idx in range(1, fixed_total + 1):
        hud_q, hud_tot, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
        if hud_tot != fixed_total or hud_q != q_idx:
            raise AssertionError(f"HUD rotto: atteso {q_idx}/{fixed_total}, trovato {hud_q}/{hud_tot}")

        # Anti-spoiler: NO audio spoiler button in Exam Mode before answering!
        if page.locator("#btnSpeakAdj").count() > 0:
            raise AssertionError("SPOILER! #btnSpeakAdj presente in Ex 5.1 Exam Mode prima della risposta!")

        broken = check_images_loaded(page, "#exercisePanel")
        if broken:
            raise AssertionError(f"Immagine rotta in Adjektive Q{q_idx}: {broken}")

        state_q = page.evaluate(
            """() => {
                const img = document.querySelector('#exercisePanel img.ex-img');
                const hintEl = Array.from(document.querySelectorAll('#exercisePanel p'))
                    .find(p => (p.textContent || '').includes('Suggerimento:'));
                const hint = hintEl ? hintEl.textContent.replace('Suggerimento:', '').trim() : '';
                const choices = Array.from(document.querySelectorAll('[data-adj]')).map(b => b.dataset.adj);
                return { imgSrc: img ? img.getAttribute('src') : '', hint, choices };
            }"""
        )
        if len(set(state_q["choices"])) != len(state_q["choices"]):
            raise AssertionError(f"Scelte duplicate in Adjektive Q{q_idx}: {state_q['choices']}")

        matches = [
            w for w in words_lookup
            if w["img"] == state_q["imgSrc"] and (w["it"] or "").strip() == state_q["hint"]
        ]
        if not matches:
            matches = [w for w in words_lookup if w["word"] in state_q["choices"] and (w["it"] or "").strip() == state_q["hint"]]
        if not matches:
            raise AssertionError(f"Impossibile identificare aggettivo atteso da DOM: {state_q}")
        expected = matches[0]["word"]
        seen.append(expected)

        if q_idx == intentional_wrong_idx:
            chosen = next(c for c in state_q["choices"] if c != expected)
        else:
            chosen = expected

        is_ok = chosen == expected
        if is_ok:
            correct_count += 1

        page.locator(f'[data-adj="{chosen}"]').click()
        # Verify answer lock immediately disables buttons
        disabled_after = page.evaluate(
            "() => Array.from(document.querySelectorAll('[data-adj]')).every(b => b.disabled)"
        )
        if not disabled_after:
            raise AssertionError(f"Bottoni non bloccati subito dopo click in Adjektive Q{q_idx}!")

        wait_for_auto_advance(page, q_idx, fixed_total, is_last=(q_idx == fixed_total))
        status_mark = "✅ OK" if is_ok else "❌ WRONG"
        lines.append(
            f"{q_idx:02d}/{fixed_total:02d} | prompt={state_q['hint']} | chosen={chosen} | expected={expected} -> {status_mark}"
        )

    play_id = page.evaluate("() => window.__SLINGUAZZO_LAST_EXAM?.playId || 'unknown'")
    print(f"\n=== [play_id={play_id}] German Adjektive (v{ver}) | player={BOT_DISPLAY_LABEL} ===")
    for ln in lines:
        print(ln)
    verify_firestore_and_summary(page, capture, fixed_total, correct_count, seen)


def run_exam_rechtschreiben_stsp(page: Page, base_url: str, capture: FirestoreScoreCapture) -> None:
    capture.reset()
    open_exam(page, base_url, "rechtschreiben", sub_index=0)
    ver, _ = get_app_version_and_play_id(page)

    _, fixed_total, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
    if fixed_total != 10:
        raise AssertionError(f"Rechtschreiben St/Sp exam deve avere 10 domande fisse, trovato {fixed_total}!")

    words_lookup = page.evaluate(
        "() => (window.GERMAN_P3_DATA?.rechtschreiben?.stSpWords || []).map(w => ({ word: w.word, it: w.it, img: w.img, category: w.category, alsoHasSt: Boolean(w.alsoHasSt) }))"
    )
    if len(words_lookup) < 16:
        raise AssertionError(f"Pool stSpWords troppo piccolo ({len(words_lookup)} < 16)!")

    seen: list[str] = []
    correct_count = 0
    lines: list[str] = []

    for q_idx in range(1, fixed_total + 1):
        hud_q, hud_tot, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
        if hud_tot != fixed_total or hud_q != q_idx:
            raise AssertionError(f"HUD rotto in St/Sp: atteso {q_idx}/{fixed_total}, trovato {hud_q}/{hud_tot}")

        broken = check_images_loaded(page, "#exercisePanel")
        if broken:
            raise AssertionError(f"Immagine rotta in St/Sp Q{q_idx}: {broken}")

        dom_before = page.evaluate(
            """() => {
                const panel = document.getElementById('exercisePanel');
                const img = panel.querySelector('img.ex-img');
                const reveal = panel.querySelector('#stSpWordReveal');
                const revealVisible = reveal ? getComputedStyle(reveal).display !== 'none' && reveal.textContent.trim().length > 0 : false;
                const itEl = Array.from(panel.querySelectorAll('p')).find(p => !p.classList.contains('ex-instruction'));
                return {
                    imgSrc: img ? img.getAttribute('src') : '',
                    imgAlt: img ? img.getAttribute('alt') : '',
                    itText: itEl ? itEl.textContent.trim() : '',
                    panelVisibleText: panel.innerText || '',
                    revealVisible
                };
            }"""
        )

        matches = [w for w in words_lookup if w["img"] == dom_before["imgSrc"] and (w["it"] or "").strip() == dom_before["itText"]]
        if not matches:
            matches = [w for w in words_lookup if w["img"] == dom_before["imgSrc"]]
        if not matches:
            raise AssertionError(f"Impossibile identificare parola St/Sp da DOM: {dom_before}")
        item = matches[0]
        word = item["word"]
        expected = item["category"]
        seen.append(word)

        # CRITICAL ANTI-SPOILER CHECK: written German word MUST BE HIDDEN before answering!
        if dom_before["revealVisible"]:
            raise AssertionError(f"SPOILER LAME! #stSpWordReveal già visibile prima della risposta per '{word}'!")
        if re.search(rf"\b{re.escape(word)}\b", dom_before["panelVisibleText"], re.IGNORECASE):
            raise AssertionError(
                f"SPOILER LAME! La parola tedesca '{word}' è visibile nel pannello PRIMA della risposta! "
                f"Testo: {dom_before['panelVisibleText']!r}"
            )
        if dom_before["imgAlt"].lower() == word.lower():
            raise AssertionError(f"SPOILER alt! img alt='{dom_before['imgAlt']}' rivela '{word}'!")

        chosen = expected if q_idx != 3 else ("sp" if expected == "st" else "st")
        is_ok = chosen == expected or (item["alsoHasSt"] and chosen == "st")
        if is_ok:
            correct_count += 1

        page.locator(f'[data-stsp="{chosen}"]').click()

        # Verify word IS revealed right AFTER answering!
        reveal_after = page.evaluate(
            """() => {
                const el = document.querySelector('#stSpWordReveal');
                return {
                    visible: el ? getComputedStyle(el).display !== 'none' : false,
                    text: el ? el.textContent.trim() : ''
                };
            }"""
        )
        if not reveal_after["visible"] or word.lower() not in reveal_after["text"].lower():
            raise AssertionError(
                f"Parola '{word}' NON rivelata in #stSpWordReveal dopo la risposta! ({reveal_after})"
            )

        wait_for_auto_advance(page, q_idx, fixed_total, is_last=(q_idx == fixed_total))
        status_mark = "✅ OK" if is_ok else "❌ WRONG"
        lines.append(
            f"{q_idx:02d}/{fixed_total:02d} | prompt={dom_before['itText']} [hidden=✅->'{word}'] | chosen={chosen} | expected={expected} -> {status_mark}"
        )

    play_id = page.evaluate("() => window.__SLINGUAZZO_LAST_EXAM?.playId || 'unknown'")
    print(f"\n=== [play_id={play_id}] German Rechtschreiben St/Sp (v{ver}) | player={BOT_DISPLAY_LABEL} ===")
    for ln in lines:
        print(ln)
    verify_firestore_and_summary(page, capture, fixed_total, correct_count, seen)


def run_exam_rechtschreiben_ie(page: Page, base_url: str, capture: FirestoreScoreCapture) -> None:
    capture.reset()
    open_exam(page, base_url, "rechtschreiben", sub_index=1)
    ver, _ = get_app_version_and_play_id(page)

    _, fixed_total, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
    if fixed_total != 10:
        raise AssertionError(f"Rechtschreiben i/ie exam deve avere 10 domande fisse, trovato {fixed_total}!")

    words_lookup = page.evaluate(
        """() => (window.GERMAN_P3_DATA?.rechtschreiben?.ieWords || []).map(w => ({
            word: w.word,
            it: w.it,
            img: w.img,
            expected: w.answer || w.missing || 'ie'
        }))"""
    )
    if len(words_lookup) < 18:
        raise AssertionError(f"Pool ieWords troppo piccolo ({len(words_lookup)} < 18)!")

    seen: list[str] = []
    expected_answers: list[str] = []
    correct_count = 0
    lines: list[str] = []

    for q_idx in range(1, fixed_total + 1):
        hud_q, hud_tot, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
        if hud_tot != fixed_total or hud_q != q_idx:
            raise AssertionError(f"HUD rotto in i/ie: atteso {q_idx}/{fixed_total}, trovato {hud_q}/{hud_tot}")

        dom_q = page.evaluate(
            """() => {
                const panel = document.getElementById('exercisePanel');
                const img = panel.querySelector('img.ex-img');
                const masked = panel.querySelector('.ex-word-big')?.textContent?.trim() || '';
                const itEl = Array.from(panel.querySelectorAll('p')).find(p => !p.classList.contains('ex-instruction'));
                return {
                    imgSrc: img ? img.getAttribute('src') : '',
                    imgAlt: img ? img.getAttribute('alt') : '',
                    masked,
                    itText: itEl ? itEl.textContent.trim() : '',
                    panelText: panel.innerText || ''
                };
            }"""
        )
        if "___" not in dom_q["masked"]:
            raise AssertionError(f"SPOILER! Parola i/ie NON mascherata con ___: {dom_q['masked']!r}")

        matches = [w for w in words_lookup if w["img"] == dom_q["imgSrc"] and (w["it"] or "").strip() == dom_q["itText"]]
        if not matches:
            matches = [w for w in words_lookup if w["img"] == dom_q["imgSrc"]]
        if not matches:
            raise AssertionError(f"Impossibile identificare parola i/ie: {dom_q}")
        item = matches[0]
        word = item["word"]
        expected = item["expected"]
        if re.search(rf"\b{re.escape(word)}\b", dom_q["panelText"]):
            raise AssertionError(f"SPOILER! Parola completa '{word}' visibile prima di rispondere in i/ie!")
        if dom_q["imgAlt"].lower() == word.lower():
            raise AssertionError(f"SPOILER alt! img alt='{dom_q['imgAlt']}' rivela '{word}' in i/ie!")

        seen.append(word)
        expected_answers.append(expected)
        if q_idx == WRONG_Q:
            opts = page.evaluate("() => Array.from(document.querySelectorAll('[data-ie]')).map(b => b.dataset.ie)")
            chosen = pick_wrong(opts, expected)
        else:
            chosen = expected
        is_ok = chosen == expected
        if is_ok:
            correct_count += 1

        page.locator(f'[data-ie="{chosen}"]').click()
        wait_for_auto_advance(page, q_idx, fixed_total, is_last=(q_idx == fixed_total))
        lines.append(
            f"{q_idx:02d}/{fixed_total:02d} | prompt={dom_q['masked']} ({dom_q['itText']}) | chosen={chosen} | expected={expected} -> {'✅ OK' if is_ok else '❌ WRONG'}"
        )

    if len(set(expected_answers)) < 2:
        raise AssertionError(f"Esame i/ie NON bilanciato! Solo risposte {set(expected_answers)}")

    play_id = page.evaluate("() => window.__SLINGUAZZO_LAST_EXAM?.playId || 'unknown'")
    print(f"\n=== [play_id={play_id}] German Rechtschreiben i/ie (v{ver}) | player={BOT_DISPLAY_LABEL} ===")
    for ln in lines:
        print(ln)
    verify_firestore_and_summary(page, capture, fixed_total, correct_count, seen)


def run_exam_rechtschreiben_endings(page: Page, base_url: str, capture: FirestoreScoreCapture) -> None:
    capture.reset()
    open_exam(page, base_url, "rechtschreiben", sub_index=2)
    ver, _ = get_app_version_and_play_id(page)

    _, fixed_total, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
    if fixed_total != 10:
        raise AssertionError(f"Rechtschreiben -en/-er/-el exam deve avere 10 domande fisse, trovato {fixed_total}!")

    words_lookup = page.evaluate(
        """() => (window.GERMAN_P3_DATA?.rechtschreiben?.endingWords || []).map(w => ({
            word: w.word,
            stem: w.stem || w.word.slice(0, -2),
            ending: String(w.ending || '').replace(/^-/, ''),
            img: w.img || ''
        }))"""
    )

    seen: list[str] = []
    correct_count = 0
    lines: list[str] = []

    for q_idx in range(1, fixed_total + 1):
        hud_q, hud_tot, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
        if hud_tot != fixed_total or hud_q != q_idx:
            raise AssertionError(f"HUD rotto in -en/-er/-el: atteso {q_idx}/{fixed_total}, trovato {hud_q}/{hud_tot}")

        dom_q = page.evaluate(
            """() => {
                const panel = document.getElementById('exercisePanel');
                const img = panel.querySelector('img.ex-img');
                const masked = panel.querySelector('.ex-word-big')?.textContent?.trim() || '';
                return {
                    masked,
                    imgSrc: img ? img.getAttribute('src') : '',
                    imgAlt: img ? img.getAttribute('alt') : '',
                    panelText: panel.innerText || ''
                };
            }"""
        )
        if not dom_q["masked"].endswith("___"):
            raise AssertionError(f"SPOILER! Finale -en/-er/-el NON mascherato con ___: {dom_q['masked']!r}")

        stem = dom_q["masked"][:-3]
        matches = [w for w in words_lookup if w["stem"] == stem]
        if not matches:
            raise AssertionError(f"Impossibile trovare parola per stem={stem!r} in endingWords")
        item = matches[0]
        word = item["word"]
        expected = item["ending"]
        if re.search(rf"\b{re.escape(word)}\b", dom_q["panelText"]):
            raise AssertionError(f"SPOILER! Parola completa '{word}' visibile prima di rispondere in Ex 6.3!")
        if dom_q["imgAlt"] and dom_q["imgAlt"].lower() == word.lower():
            raise AssertionError(f"SPOILER alt! img alt='{dom_q['imgAlt']}' rivela '{word}' in Ex 6.3!")

        seen.append(word)
        if q_idx == WRONG_Q:
            opts = page.evaluate("() => Array.from(document.querySelectorAll('[data-end]')).map(b => b.dataset.end)")
            chosen = pick_wrong(opts, expected)
        else:
            chosen = expected
        is_ok = chosen == expected
        if is_ok:
            correct_count += 1
        page.locator(f'[data-end="{chosen}"]').click()
        wait_for_auto_advance(page, q_idx, fixed_total, is_last=(q_idx == fixed_total))
        lines.append(
            f"{q_idx:02d}/{fixed_total:02d} | prompt={dom_q['masked']} | chosen=-{chosen} | expected=-{expected} ({word}) -> {'✅ OK' if is_ok else '❌ WRONG'}"
        )

    play_id = page.evaluate("() => window.__SLINGUAZZO_LAST_EXAM?.playId || 'unknown'")
    print(f"\n=== [play_id={play_id}] German Rechtschreiben -en/-er/-el (v{ver}) | player={BOT_DISPLAY_LABEL} ===")
    for ln in lines:
        print(ln)
    verify_firestore_and_summary(page, capture, fixed_total, correct_count, seen)


def run_exam_abc(page: Page, base_url: str, capture: FirestoreScoreCapture) -> None:
    capture.reset()
    open_exam(page, base_url, "abc", sub_index=0)
    ver, _ = get_app_version_and_play_id(page)

    _, fixed_total, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
    if fixed_total < 5 or fixed_total > 10:
        raise AssertionError(f"ABC neighbors exam deckLen inatteso: {fixed_total}")

    seen: list[str] = []
    correct_count = 0
    lines: list[str] = []

    for q_idx in range(1, fixed_total + 1):
        hud_q, hud_tot, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
        if hud_tot != fixed_total or hud_q != q_idx:
            raise AssertionError(f"HUD rotto in ABC: atteso {q_idx}/{fixed_total}, trovato {hud_q}/{hud_tot}")

        dom_q = page.evaluate(
            """() => {
                const helper = document.getElementById('abcHelperBar');
                const row = document.querySelector('.abc-neighbor-row span');
                return {
                    helperHidden: !helper || getComputedStyle(helper).display === 'none',
                    target: row ? row.textContent.trim() : '',
                    prevFocused: document.activeElement && document.activeElement.id === 'abcPrev'
                };
            }"""
        )
        if not dom_q["helperHidden"]:
            raise AssertionError("SPOILER! Barra A-Z helper visibile di default in Ex 2.1!")
        target = dom_q["target"]
        prev_ch = chr(ord(target) - 1)
        next_ch = chr(ord(target) + 1)
        seen.append(target)

        # Type via real keyboard (tests auto-focus -> auto-advance to abcNext -> auto-grade -> auto-advance!)
        typed_prev = prev_ch
        if q_idx == WRONG_Q:
            typed_prev = next((c for c in "XQZY" if c.lower() != prev_ch.lower()), "X")
            typed_prev = typed_prev if prev_ch.isupper() else typed_prev.lower()
        page.locator("#abcPrev").click()
        page.keyboard.type(typed_prev)
        page.keyboard.type(next_ch)

        is_ok = typed_prev == prev_ch
        if is_ok:
            correct_count += 1
        wait_for_auto_advance(page, q_idx, fixed_total, is_last=(q_idx == fixed_total))
        lines.append(
            f"{q_idx:02d}/{fixed_total:02d} | prompt=_ {target} _ | chosen={typed_prev},{next_ch} | expected={prev_ch},{next_ch} -> {'✅ OK' if is_ok else '❌ WRONG'}"
        )

    play_id = page.evaluate("() => window.__SLINGUAZZO_LAST_EXAM?.playId || 'unknown'")
    print(f"\n=== [play_id={play_id}] German Das ABC (v{ver}) | player={BOT_DISPLAY_LABEL} ===")
    for ln in lines:
        print(ln)
    verify_firestore_and_summary(page, capture, fixed_total, correct_count, seen)


def run_exam_silben(page: Page, base_url: str, capture: FirestoreScoreCapture) -> None:
    capture.reset()
    open_exam(page, base_url, "silben", sub_index=0)
    ver, _ = get_app_version_and_play_id(page)

    _, fixed_total, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
    if fixed_total < 5 or fixed_total > 10:
        raise AssertionError(f"Silben exam deckLen inatteso: {fixed_total}")

    words_lookup = page.evaluate(
        """() => (window.GERMAN_P3_DATA?.silben?.arcWords || []).map(w => ({
            word: w.word,
            syllables: w.syllables || [w.word],
            splitIndices: w.splitIndices || null
        }))"""
    )

    seen: list[str] = []
    correct_count = 0
    lines: list[str] = []

    for q_idx in range(1, fixed_total + 1):
        hud_q, hud_tot, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
        if hud_tot != fixed_total or hud_q != q_idx:
            raise AssertionError(f"HUD rotto in Silben: atteso {q_idx}/{fixed_total}, trovato {hud_q}/{hud_tot}")

        dom_q = page.evaluate(
            """() => {
                const chars = Array.from(document.querySelectorAll('#slicerStrip .slicer-char')).map(el => el.textContent);
                const activeCuts = document.querySelectorAll('#slicerStrip .slicer-cut-btn.active').length;
                return { word: chars.join(''), activeCuts };
            }"""
        )
        if dom_q["activeCuts"] != 0:
            raise AssertionError(f"SPOILER! Parola Silben già tagliata prima della risposta: {dom_q}")

        word = dom_q["word"]
        matches = [w for w in words_lookup if w["word"] == word]
        if not matches:
            raise AssertionError(f"Parola Silben '{word}' non trovata in arcWords!")
        item = matches[0]
        if len(item["syllables"]) < 2:
            raise AssertionError(f"Monosillabo vietato in Ex 1.1: {item}")

        cuts = item["splitIndices"]
        if not cuts:
            cuts = []
            acc = 0
            for s in item["syllables"][:-1]:
                acc += len(s)
                cuts.append(acc)

        seen.append(word)
        to_click = [wrong_cut(word, cuts)] if q_idx == WRONG_Q else cuts
        for c in to_click:
            page.locator(f'[data-cut-idx="{c}"]').click()
        page.locator("#btnVerifySilben").click()

        is_ok = q_idx != WRONG_Q
        if is_ok:
            correct_count += 1
        wait_for_auto_advance(page, q_idx, fixed_total, is_last=(q_idx == fixed_total))
        expected_str = "-".join(item["syllables"])
        lines.append(
            f"{q_idx:02d}/{fixed_total:02d} | prompt={word} (unsplit=✅) | cuts={to_click} | expected={expected_str} -> {'✅ OK' if is_ok else '❌ WRONG'}"
        )

    play_id = page.evaluate("() => window.__SLINGUAZZO_LAST_EXAM?.playId || 'unknown'")
    print(f"\n=== [play_id={play_id}] German Silben (v{ver}) | player={BOT_DISPLAY_LABEL} ===")
    for ln in lines:
        print(ln)
    verify_firestore_and_summary(page, capture, fixed_total, correct_count, seen)


def run_exam_artikel(page: Page, base_url: str, capture: FirestoreScoreCapture) -> None:
    capture.reset()
    open_exam(page, base_url, "artikel-cases", sub_index=0)
    ver, _ = get_app_version_and_play_id(page)

    _, fixed_total, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
    if fixed_total != 10:
        raise AssertionError(f"Artikel exam deve avere 10 domande fisse, trovato {fixed_total}!")

    nouns_lookup = page.evaluate(
        "() => (window.GERMAN_P3_DATA?.artikelCases?.nouns || []).map(n => ({ word: n.word || n.singular, article: n.article }))"
    )

    seen: list[str] = []
    correct_count = 0
    lines: list[str] = []

    for q_idx in range(1, fixed_total + 1):
        hud_q, hud_tot, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
        if hud_tot != fixed_total or hud_q != q_idx:
            raise AssertionError(f"HUD rotto in Artikel: atteso {q_idx}/{fixed_total}, trovato {hud_q}/{hud_tot}")

        word_text = page.locator("#exercisePanel .ex-word-big").inner_text().strip()
        if re.match(r"^(der|die|das)\s+", word_text, re.IGNORECASE):
            raise AssertionError(f"SPOILER! Articolo visibile nel nome: {word_text!r}")

        matches = [n for n in nouns_lookup if n["word"] == word_text]
        if not matches:
            raise AssertionError(f"Nome '{word_text}' non trovato in artikelCases.nouns!")
        expected = matches[0]["article"]
        seen.append(word_text)

        if q_idx == WRONG_Q:
            opts = page.evaluate("() => Array.from(document.querySelectorAll('[data-art]')).map(b => b.dataset.art)")
            chosen = pick_wrong(opts, expected)
        else:
            chosen = expected
        is_ok = chosen == expected
        if is_ok:
            correct_count += 1
        page.locator(f'[data-art="{chosen}"]').click()
        wait_for_auto_advance(page, q_idx, fixed_total, is_last=(q_idx == fixed_total))
        lines.append(
            f"{q_idx:02d}/{fixed_total:02d} | prompt={word_text} | chosen={chosen} | expected={expected} -> {'✅ OK' if is_ok else '❌ WRONG'}"
        )

    play_id = page.evaluate("() => window.__SLINGUAZZO_LAST_EXAM?.playId || 'unknown'")
    print(f"\n=== [play_id={play_id}] German Artikel & Fälle (v{ver}) | player={BOT_DISPLAY_LABEL} ===")
    for ln in lines:
        print(ln)
    verify_firestore_and_summary(page, capture, fixed_total, correct_count, seen)


def run_exam_satzarten(page: Page, base_url: str, capture: FirestoreScoreCapture) -> None:
    capture.reset()
    open_exam(page, base_url, "satzarten", sub_index=1)
    ver, _ = get_app_version_and_play_id(page)

    _, fixed_total, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
    if fixed_total < 5 or fixed_total > 10:
        raise AssertionError(f"Satzarten Ex 3.2 deckLen inatteso: {fixed_total}")

    sents_lookup = page.evaluate(
        "() => (window.GERMAN_P3_DATA?.satzarten?.sentences || []).map(s => ({ text: s.text || s.stem || s.fullText, punct: s.punctuation || s.sign }))"
    )

    seen: list[str] = []
    correct_count = 0
    lines: list[str] = []

    for q_idx in range(1, fixed_total + 1):
        hud_q, hud_tot, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
        if hud_tot != fixed_total or hud_q != q_idx:
            raise AssertionError(f"HUD rotto in Satzarten: atteso {q_idx}/{fixed_total}, trovato {hud_q}/{hud_tot}")

        shown = page.locator("#exercisePanel .ex-word-big").inner_text().strip()
        stem = shown.replace("___", "").strip()
        if stem.endswith((".", "?", "!")):
            raise AssertionError(f"SPOILER! Punteggiatura già visibile in Satzarten: {shown!r}")

        matches = [s for s in sents_lookup if s["text"].rstrip(".?!") == stem]
        if not matches:
            raise AssertionError(f"Frase Satzarten '{stem}' non trovata nei dati!")
        expected = matches[0]["punct"]
        seen.append(stem)

        if q_idx == WRONG_Q:
            opts = page.evaluate("() => Array.from(document.querySelectorAll('[data-p]')).map(b => b.dataset.p)")
            chosen = pick_wrong(opts, expected)
        else:
            chosen = expected
        is_ok = chosen == expected
        if is_ok:
            correct_count += 1
        page.locator(f'[data-p="{chosen}"]').click()
        wait_for_auto_advance(page, q_idx, fixed_total, is_last=(q_idx == fixed_total))
        lines.append(
            f"{q_idx:02d}/{fixed_total:02d} | prompt={stem} ___ | chosen={chosen} | expected={expected} -> {'✅ OK' if is_ok else '❌ WRONG'}"
        )

    play_id = page.evaluate("() => window.__SLINGUAZZO_LAST_EXAM?.playId || 'unknown'")
    print(f"\n=== [play_id={play_id}] German Satzarten (v{ver}) | player={BOT_DISPLAY_LABEL} ===")
    for ln in lines:
        print(ln)
    verify_firestore_and_summary(page, capture, fixed_total, correct_count, seen)


def run_exam_lesetraining(page: Page, base_url: str, capture: FirestoreScoreCapture) -> None:
    capture.reset()
    open_exam(page, base_url, "lesetraining", sub_index=0)
    ver, _ = get_app_version_and_play_id(page)

    _, fixed_total, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
    if fixed_total != 12:
        raise AssertionError(f"Lesetraining SCHNABELTIER deve avere 12 domande fisse, trovato {fixed_total}!")

    stmts_lookup = page.evaluate(
        "() => (window.GERMAN_P3_DATA?.lesetraining?.secretStatements || []).map(s => ({ text: s.text, ans: Boolean(s.answer ?? s.isTrue) }))"
    )

    seen: list[str] = []
    correct_count = 0
    lines: list[str] = []

    for q_idx in range(1, fixed_total + 1):
        hud_q, hud_tot, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
        if hud_tot != fixed_total or hud_q != q_idx:
            raise AssertionError(f"HUD rotto in Lesetraining: atteso {q_idx}/{fixed_total}, trovato {hud_q}/{hud_tot}")

        stmt_text = page.locator("#exercisePanel .ex-word-big").inner_text().strip()
        matches = [s for s in stmts_lookup if s["text"] == stmt_text]
        if not matches:
            raise AssertionError(f"Affermazione '{stmt_text}' non trovata in secretStatements!")
        expected = matches[0]["ans"]
        seen.append(stmt_text)

        answer_val = bool(expected) if q_idx != WRONG_Q else not bool(expected)
        chosen_val = "true" if answer_val else "false"
        is_ok = answer_val == bool(expected)
        if is_ok:
            correct_count += 1
        page.locator(f'[data-tf="{chosen_val}"]').click()
        wait_for_auto_advance(page, q_idx, fixed_total, is_last=(q_idx == fixed_total))
        short_stmt = stmt_text if len(stmt_text) <= 44 else stmt_text[:41] + "..."
        lbl = "Richtig" if expected else "Falsch"
        lines.append(
            f"{q_idx:02d}/{fixed_total:02d} | prompt={short_stmt} | chosen={'Richtig' if answer_val else 'Falsch'} | expected={lbl} -> {'✅ OK' if is_ok else '❌ WRONG'}"
        )

    play_id = page.evaluate("() => window.__SLINGUAZZO_LAST_EXAM?.playId || 'unknown'")
    print(f"\n=== [play_id={play_id}] German Lesetraining SCHNABELTIER (v{ver}) | player={BOT_DISPLAY_LABEL} ===")
    for ln in lines:
        print(ln)
    verify_firestore_and_summary(page, capture, fixed_total, correct_count, seen)


def run_exam_seby_couleurs(page: Page, base_url: str, capture: FirestoreScoreCapture) -> None:
    """GHI #4: Verify Seby French Colors has ZERO French answer word spoilers before answering."""
    page.goto(f"{base_url}/seby.html?cat=couleurs&mode=game", wait_until="domcontentloaded")
    login_as_bot(page)
    page.wait_for_selector("#couleurs-game-stage .quiz-opt-btn", state="visible", timeout=8000)
    check_header_not_white(page, "seby.html?cat=couleurs&mode=game")

    ver, _ = get_app_version_and_play_id(page)
    print(f"\n=== [GHI #4 Anti-Spoiler] French Seby Couleurs & Formes (v{ver}) | player={BOT_DISPLAY_LABEL} ===")

    rounds_to_check = 5
    for q_idx in range(1, rounds_to_check + 1):
        dom_q = page.evaluate(
            """() => {
                const stage = document.getElementById('couleurs-game-stage');
                const promptVisibleText = stage ? stage.innerText : '';
                const buttons = Array.from(stage.querySelectorAll('.quiz-opt-btn')).map((btn, idx) => {
                    const reveal = btn.querySelector('.couleur-reveal-word');
                    const revealHidden = !reveal || getComputedStyle(reveal).display === 'none';
                    const onclick = btn.getAttribute('onclick') || '';
                    return {
                        idx,
                        visibleText: (btn.innerText || '').trim(),
                        revealText: reveal ? reveal.textContent.trim() : '',
                        revealHidden,
                        onclick
                    };
                });
                return { promptVisibleText, buttons };
            }"""
        )
        if len(dom_q["buttons"]) < 4:
            raise AssertionError(f"Seby Couleurs Q{q_idx}: attesi 4 bottoni, trovati {len(dom_q['buttons'])}")

        # Parse expected answer from onclick: checkCouleurAnswer(this, 'chosen', 'correct')
        correct_btn_idx = None
        expected_word = ""
        for b in dom_q["buttons"]:
            if not b["revealHidden"]:
                raise AssertionError(f"SPOILER GHI #4! Word '{b['revealText']}' visibile sul bottone prima di rispondere!")
            if b["revealText"] and re.search(rf"\b{re.escape(b['revealText'])}\b", dom_q["promptVisibleText"], re.IGNORECASE):
                raise AssertionError(
                    f"SPOILER GHI #4! Parola francese '{b['revealText']}' trovata nel testo visibile prima di rispondere! "
                    f"Testo: {dom_q['promptVisibleText']!r}"
                )
            m = re.search(r"checkCouleurAnswer\(this,\s*'([^']+)',\s*'([^']+)'\)", b["onclick"])
            if m:
                chosen_arg, correct_arg = m.group(1), m.group(2)
                if chosen_arg == correct_arg:
                    correct_btn_idx = b["idx"]
                    expected_word = correct_arg

        if correct_btn_idx is None:
            raise AssertionError(f"Impossibile trovare bottone corretto in Seby Couleurs Q{q_idx}: {dom_q}")

        prev_step = page.locator("#couleurs-game-stage .game-step-badge").inner_text()
        page.locator("#couleurs-game-stage .quiz-opt-btn").nth(correct_btn_idx).click()

        # Verify reveal appears AFTER answering
        revealed_after = page.evaluate(
            """(idx) => {
                const btn = document.querySelectorAll('#couleurs-game-stage .quiz-opt-btn')[idx];
                const rev = btn && btn.querySelector('.couleur-reveal-word');
                return rev ? { visible: getComputedStyle(rev).display !== 'none', text: rev.textContent.trim() } : { visible: false, text: '' };
            }""",
            correct_btn_idx,
        )
        if not revealed_after["visible"] or expected_word.lower() not in revealed_after["text"].lower():
            raise AssertionError(f"Parola '{expected_word}' NON rivelata dopo risposta in Seby Couleurs: {revealed_after}")

        print(
            f"{q_idx:02d}/{rounds_to_check:02d} | swatch_only=✅ (0 leaked FR words) | "
            f"clicked='{expected_word}' -> revealed='{revealed_after['text']}' ✅ OK"
        )

        if q_idx < rounds_to_check:
            page.wait_for_function(
                """(prevStep) => {
                    const el = document.querySelector('#couleurs-game-stage .game-step-badge');
                    return el && el.textContent.trim() !== prevStep.trim();
                }""",
                arg=prev_step,
                timeout=4500,
            )

    print(f"🏁 DONE [GHI #4 Seby Couleurs] {rounds_to_check}/{rounds_to_check} round anti-spoiler verificati (0 parole francesi leaked!) ✅")


def run_exam_mots_caches_lang(
    page: Page,
    base_url: str,
    capture: FirestoreScoreCapture,
    lang: str = "fr",
    pack_id: str = "fr-jours-mois",
) -> None:
    """Multilingual Word Search E2E: real Playwright mouse drag/swipe + anti-self-spoiler chip check + MP3 HTTP 200 + Firestore."""
    capture.reset()
    audio_dir = "/audio/fr-games/" if lang == "fr" else f"/audio/{lang}/games/"
    audio_statuses: dict[str, int] = {}

    def on_audio_resp(resp: Response) -> None:
        if audio_dir in resp.url and resp.url.endswith(".mp3"):
            audio_statuses[resp.url] = resp.status

    page.on("response", on_audio_resp)
    try:
        page.goto(f"{base_url}/mots-caches.html?lang={lang}&pack={pack_id}&size=10&mode=exam", wait_until="domcontentloaded")
        login_as_bot(page)
        page.wait_for_selector("#mcGrid .mc-cell", state="visible", timeout=8000)
        check_header_not_white(page, f"mots-caches.html?lang={lang}&mode=exam")

        # Verify Anti-Self-Spoiler on any visible word hints BEFORE finding (play mode)
        chip_spoilers_before = page.evaluate(
            """() => {
                const bad = [];
                for (const item of document.querySelectorAll('#mcWordList .mc-word-item')) {
                    const word = (item.querySelector('.mc-word-label')?.textContent || '').trim();
                    const hintEl = item.querySelector('.mc-word-hint');
                    if (!hintEl) continue;
                    const hint = (hintEl.textContent || '').replace(/^[🇬🇧🇮🇹\\s]+/, '').trim();
                    if (window.PuffinLangHint && window.PuffinLangHint.hasSelfSpoiler(hint, word)) {
                        bad.push({ word, hint, reason: 'self-spoiler' });
                    }
                }
                return bad;
            }"""
        )
        if chip_spoilers_before:
            raise AssertionError(f"SELF-SPOILER in Mots Cachés ({lang}): {chip_spoilers_before}")

        # Verify compact above-the-fold layout: entire 10x10 grid fits inside 1280x900
        grid_rect = page.evaluate(
            """() => {
                const r = document.getElementById('mcGridWrap').getBoundingClientRect();
                return { top: r.top, bottom: r.bottom, width: r.width, height: r.height, vh: window.innerHeight };
            }"""
        )
        if grid_rect["bottom"] > grid_rect["vh"] + 40:
            raise AssertionError(f"Griglia 10x10 Mots Cachés ({lang}) esce dallo schermo! {grid_rect}")

        ver, _ = get_app_version_and_play_id(page)
        debug = page.evaluate("() => window.__MOTS_CACHES_DEBUG")
        placements = debug["placements"]
        play_id = debug["playId"]
        total_words = len(placements)
        if total_words < 6:
            raise AssertionError(f"Mots Cachés ({lang}): troppe poche parole piazzate ({total_words})")

        dir_families = set()
        for pl in placements:
            d = pl["direction"]
            dir_families.add("H" if d in ("E", "W") else ("V" if d in ("N", "S") else "D"))
        if len(dir_families) < 2:
            raise AssertionError(f"Mots Cachés ({lang}): direzioni troppo monotone ({dir_families})")

        seen: list[str] = []
        lines: list[str] = []

        def drag_cells(r0: int, c0: int, r1: int, c1: int) -> None:
            b0 = page.locator(f'#mcGrid .mc-cell[data-r="{r0}"][data-c="{c0}"]').bounding_box()
            b1 = page.locator(f'#mcGrid .mc-cell[data-r="{r1}"][data-c="{c1}"]').bounding_box()
            if not b0 or not b1:
                raise AssertionError(f"Celle mancanti per drag ({r0},{c0})->({r1},{c1})")
            page.mouse.move(b0["x"] + b0["width"] / 2, b0["y"] + b0["height"] / 2)
            page.mouse.down()
            page.mouse.move(b1["x"] + b1["width"] / 2, b1["y"] + b1["height"] / 2, steps=8)
            page.mouse.up()

        # T5: one deliberate WRONG drag first — the word minus its last letter must NOT count as found.
        wpl = placements[0]
        dr = (wpl["end"]["r"] > wpl["start"]["r"]) - (wpl["end"]["r"] < wpl["start"]["r"])
        dc = (wpl["end"]["c"] > wpl["start"]["c"]) - (wpl["end"]["c"] < wpl["start"]["c"])
        drag_cells(wpl["start"]["r"], wpl["start"]["c"], wpl["end"]["r"] - dr, wpl["end"]["c"] - dc)
        page.wait_for_timeout(250)
        found_after_wrong = page.evaluate("() => (window.__MOTS_CACHES_DEBUG?.found || []).length")
        if found_after_wrong != 0:
            raise AssertionError(
                f"Mots Cachés ({lang}): un drag SBAGLIATO (prefisso di {wpl['display']}) è stato contato come trovato! found={found_after_wrong}"
            )
        lines.append(f"00/{total_words:02d} | drag=prefix of {wpl['display']} (wrong) -> ❌ rejected ✅")

        for idx, pl in enumerate(placements, start=1):
            start_r, start_c = pl["start"]["r"], pl["start"]["c"]
            end_r, end_c = pl["end"]["r"], pl["end"]["c"]
            start_box = page.locator(f'#mcGrid .mc-cell[data-r="{start_r}"][data-c="{start_c}"]').bounding_box()
            end_box = page.locator(f'#mcGrid .mc-cell[data-r="{end_r}"][data-c="{end_c}"]').bounding_box()
            if not start_box or not end_box:
                raise AssertionError(f"Celle mancanti per {pl}")

            sx = start_box["x"] + start_box["width"] / 2
            sy = start_box["y"] + start_box["height"] / 2
            ex = end_box["x"] + end_box["width"] / 2
            ey = end_box["y"] + end_box["height"] / 2

            page.mouse.move(sx, sy)
            page.mouse.down()
            page.mouse.move(ex, ey, steps=8)
            page.mouse.up()

            page.wait_for_function(
                """(norm) => (window.__MOTS_CACHES_DEBUG?.found || []).includes(norm)""",
                arg=pl["normalized"],
                timeout=3000,
            )
            page.wait_for_timeout(160)

            slug = pl["audioSlug"]
            matched_audio_status = None
            for url, st in audio_statuses.items():
                if url.endswith(f"/{slug}.mp3"):
                    matched_audio_status = st
                    break
            if matched_audio_status is None:
                # T17: never accept "not requested" as OK — fetch the exact clip and require it to exist.
                direct = page.request.get(f"{base_url}{audio_dir}{slug}.mp3")
                matched_audio_status = direct.status
            if matched_audio_status not in (200, 206, 304):
                raise AssertionError(f"Audio MP3 {audio_dir}{slug}.mp3 ha restituito HTTP {matched_audio_status}!")

            seen.append(pl["normalized"])
            audio_tag = f"HTTP {matched_audio_status}" if matched_audio_status else "cached/ok"
            lines.append(
                f"{idx:02d}/{total_words:02d} | drag=({start_r},{start_c})->({end_r},{end_c}) [{pl['direction']}] "
                f"| word={pl['display']} | audio={audio_tag} -> ✅ FOUND"
            )

        page.wait_for_selector("#roundCompleteCard.visible", state="visible", timeout=5000)

        # Verify ALL revealed word hints in #mcWordList have the right base language & ZERO self-spoilers!
        chip_after = page.evaluate(
            """(targetLang) => {
                const expectedHintLang = targetLang === 'it' ? 'en' : (targetLang === 'en' ? 'it' : null);
                const bad = [];
                for (const item of document.querySelectorAll('#mcWordList .mc-word-item')) {
                    const word = (item.querySelector('.mc-word-label')?.textContent || '').trim();
                    const hintEl = item.querySelector('.mc-word-hint');
                    if (!hintEl) { bad.push({ word, reason: 'missing .mc-word-hint after found' }); continue; }
                    const hLang = hintEl.dataset.hintLang || '';
                    const hint = (hintEl.textContent || '').replace(/[🇬🇧🇮🇹]/gu, '').trim();
                    if (!hint) bad.push({ word, reason: 'empty hint' });
                    if (expectedHintLang && hLang !== expectedHintLang) bad.push({ word, hLang, expectedHintLang, reason: 'wrong hint lang' });
                    if (window.PuffinLangHint && window.PuffinLangHint.hasSelfSpoiler(hint, word)) {
                        bad.push({ word, hint, reason: 'self-spoiler' });
                    }
                }
                return bad;
            }""",
            lang,
        )
        if chip_after:
            raise AssertionError(f"SELF-SPOILER / hint errato dopo completamento Mots Cachés ({lang}): {chip_after}")

        ok_mp3s = [u for u, s in audio_statuses.items() if s in (200, 206)]
        if not ok_mp3s:
            raise AssertionError(f"Nessun file MP3 {audio_dir}*.mp3 caricato con HTTP 200! ({audio_statuses})")

        label = {"fr": "French Mots Cachés", "it": "Italian Crucipuzzle (EN hints)", "de": "German Suchsel", "en": "English Word Search"}.get(lang, lang)
        print(f"\n=== [play_id={play_id}] {label} (v{ver}) | player={BOT_DISPLAY_LABEL} ===")
        for ln in lines:
            print(ln)
        verify_firestore_and_summary(page, capture, total_words, total_words, seen)
    finally:
        page.remove_listener("response", on_audio_resp)


def run_exam_mots_caches(page: Page, base_url: str, capture: FirestoreScoreCapture) -> None:
    run_exam_mots_caches_lang(page, base_url, capture, lang="fr", pack_id="fr-jours-mois")


def run_exam_liste_courses_lang(page: Page, base_url: str, capture: FirestoreScoreCapture, lang: str = "fr") -> None:
    """Multilingual Keyboard Fill-in-the-Blanks (FR/DE/IT/EN): live Anti-Self-Spoiler check, auto-advance, accent keys, MP3 HTTP 200 & Firestore."""
    capture.reset()
    audio_dir = "/audio/fr-games/" if lang == "fr" else f"/audio/{lang}/games/"
    audio_statuses: dict[str, int] = {}

    def on_audio_resp(resp: Response) -> None:
        if audio_dir in resp.url and resp.url.endswith(".mp3"):
            audio_statuses[resp.url] = resp.status

    page.on("response", on_audio_resp)
    try:
        page.goto(f"{base_url}/liste-courses.html?lang={lang}&mode=exam", wait_until="domcontentloaded")
        login_as_bot(page)
        page.wait_for_selector("#examHud", state="visible", timeout=8000)
        check_header_not_white(page, f"liste-courses.html?lang={lang}&mode=exam")

        ver, _ = get_app_version_and_play_id(page)
        _, fixed_total, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
        if fixed_total != 10:
            raise AssertionError(f"Keyboard Gaps ({lang}) deve avere 10 domande fisse, trovato {fixed_total}!")

        words_lookup = page.evaluate(
            """(lang) => {
                const list = typeof window.LISTE_COURSES_DATA?.getWordsByLang === 'function'
                    ? window.LISTE_COURSES_DATA.getWordsByLang(lang)
                    : (window.LISTE_COURSES_DATA?.WORDS || []);
                return list.map(w => ({
                    full: w.full,
                    it: w.it,
                    en: w.en,
                    emoji: w.emoji,
                    missingIndices: w.missingIndices,
                    audioSlug: w.audioSlug
                }));
            }""",
            lang,
        )
        if len(words_lookup) < 24:
            raise AssertionError(f"Pool liste-courses ({lang}) troppo piccolo ({len(words_lookup)} < 24)!")

        accent_keys_available = set(
            page.evaluate("() => Array.from(document.querySelectorAll('.accent-key')).map(b => b.dataset.acc)")
        )
        intentional_wrong_idx = 2
        seen: list[str] = []
        correct_count = 0
        lines: list[str] = []

        for q_idx in range(1, fixed_total + 1):
            hud_q, hud_tot, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
            if hud_tot != fixed_total or hud_q != q_idx:
                raise AssertionError(f"HUD rotto in Keyboard Gaps ({lang}): atteso {q_idx}/{fixed_total}, trovato {hud_q}/{hud_tot}")

            if page.locator("#btnSpeakWord").count() > 0:
                raise AssertionError(f"SPOILER! #btnSpeakWord visibile prima della risposta in Exam Mode ({lang})!")

            dom_q = page.evaluate(
                """() => {
                    const promptText = (document.getElementById('itemPromptIt')?.textContent || '').trim();
                    const emoji = (document.querySelector('#stageContent .item-emoji')?.textContent || '').trim();
                    const blanks = Array.from(document.querySelectorAll('#wordSlotsRow .blank-input')).map(el => ({
                        pos: Number(el.dataset.blankPos),
                        charIdx: Number(el.dataset.charIdx)
                    }));
                    const firstFocused = document.activeElement && document.activeElement.classList.contains('blank-input')
                        && Number(document.activeElement.dataset.blankPos) === 0;
                    const masked = Array.from(document.querySelectorAll('#wordSlotsRow > *')).map(el => {
                        if (el.classList.contains('slot-space')) return ' ';
                        if (el.classList.contains('blank-input')) return '_';
                        return el.textContent;
                    }).join('');
                    return { promptText, emoji, blanks, firstFocused, masked };
                }"""
            )
            if not dom_q["blanks"]:
                raise AssertionError(f"Nessun blank input trovato in Keyboard Gaps ({lang}) Q{q_idx}!")

            expected_hint_key = "en" if lang == "it" else "it"
            matches = [
                w for w in words_lookup
                if (w.get(expected_hint_key) or "").strip() == dom_q["promptText"] and w["emoji"].strip() == dom_q["emoji"]
            ]
            if not matches:
                matches = [
                    w for w in words_lookup
                    if dom_q["promptText"] in ((w.get("it") or "").strip(), (w.get("en") or "").strip())
                    and w["emoji"].strip() == dom_q["emoji"]
                ]
            if not matches:
                matches = [
                    w for w in words_lookup
                    if dom_q["promptText"] in ((w.get("it") or "").strip(), (w.get("en") or "").strip())
                ]
            if not matches:
                raise AssertionError(f"Parola Keyboard Gaps ({lang}) non identificata da DOM: {dom_q}")
            item = matches[0]
            expected_full = item["full"]
            seen.append(expected_full)

            # CRITICAL LIVE ANTI-SELF-SPOILER CHECK!
            is_spoiler = page.evaluate(
                """([p, target]) => window.PuffinLangHint ? window.PuffinLangHint.hasSelfSpoiler(p, target) : false""",
                [dom_q["promptText"], expected_full],
            )
            if is_spoiler:
                raise AssertionError(
                    f"SELF-SPOILER LIVE ({lang})! Prompt '{dom_q['promptText']}' rivela '{expected_full}'!"
                )
            if lang == "it" and (item.get("en") or "").strip() != dom_q["promptText"]:
                raise AssertionError(
                    f"Italian target '{expected_full}' MUST prompt in English ('{item.get('en')}'), got '{dom_q['promptText']}'!"
                )
            if lang == "en" and (item.get("it") or "").strip() != dom_q["promptText"]:
                raise AssertionError(
                    f"English target '{expected_full}' MUST prompt in Italian ('{item.get('it')}'), got '{dom_q['promptText']}'!"
                )

            if not dom_q["firstFocused"]:
                page.locator('#wordSlotsRow .blank-input[data-blank-pos="0"]').click()

            typed_chars: list[str] = list(expected_full)
            for b_i, b in enumerate(dom_q["blanks"]):
                ci = b["charIdx"]
                ch = expected_full[ci]
                ch_low = ch.lower()
                if q_idx == intentional_wrong_idx and b_i == 0:
                    ch_low = "z" if ch_low != "z" else "x"
                    ch = ch_low
                typed_chars[ci] = ch_low
                if ch_low in accent_keys_available:
                    page.locator(f'.accent-key[data-acc="{ch_low}"]').click()
                elif ch in accent_keys_available:
                    page.locator(f'.accent-key[data-acc="{ch}"]').click()
                else:
                    page.keyboard.type(ch_low)

            chosen_full = "".join(typed_chars)
            is_ok = chosen_full.lower() == expected_full.lower()
            if is_ok:
                correct_count += 1

            wait_for_auto_advance(page, q_idx, fixed_total, is_last=(q_idx == fixed_total))
            status_mark = "✅ OK" if is_ok else "❌ WRONG"
            lines.append(
                f"{q_idx:02d}/{fixed_total:02d} | prompt={dom_q['masked']} ({dom_q['promptText']}) "
                f"| chosen={chosen_full} | expected={expected_full} -> {status_mark}"
            )

        ok_mp3s = [u for u, s in audio_statuses.items() if s in (200, 206)]
        if not ok_mp3s:
            raise AssertionError(f"Nessun file MP3 {audio_dir}*.mp3 caricato in Keyboard Gaps ({lang})! ({audio_statuses})")

        play_id = page.evaluate("() => window.__SLINGUAZZO_LAST_EXAM?.playId || 'unknown'")
        label = {
            "fr": "French Liste des Courses",
            "de": "German Lückenwörter",
            "it": "Italian Parole coi Buchi (EN prompts)",
            "en": "English Spelling Gaps (IT prompts)",
        }.get(lang, lang)
        print(f"\n=== [play_id={play_id}] {label} (v{ver}) | player={BOT_DISPLAY_LABEL} ===")
        for ln in lines:
            print(ln)
        verify_firestore_and_summary(page, capture, fixed_total, correct_count, seen)
    finally:
        page.remove_listener("response", on_audio_resp)


def _fire_settings_change(page: Page, ui_lang: str) -> None:
    page.evaluate(
        """(ui) => {
            if (typeof window.savePuffinSettings === 'function') window.savePuffinSettings({ uiLang: ui });
            else window.dispatchEvent(new CustomEvent('puffin-settings-changed', { detail: { uiLang: ui } }));
        }""",
        ui_lang,
    )


def _hud_q_and_correct(page: Page) -> tuple[int, int | None]:
    txt = page.locator("#examHudProgress").inner_text()
    m = re.search(r"(?:Domanda|Question)\s+(\d+)", txt)
    return (int(m.group(1)) if m else -1), hud_correct_count(txt)


def run_check_settings_rerender(page: Page, base_url: str, capture: FirestoreScoreCapture) -> None:
    """UX-01 regression: answer Q1, change a setting (uiLang) mid-exam, try to answer Q1 AGAIN.
    The second answer must not count: HUD must read Q2 with exactly 1 correct."""
    results: list[str] = []
    try:
        # --- p3-cross contrari ---
        page.goto(f"{base_url}/p3-cross.html?lang=it&tab=contrari&mode=exam", wait_until="domcontentloaded")
        login_as_bot(page)
        page.wait_for_selector("[data-opp]", state="visible", timeout=8000)
        lookup = page.evaluate("() => window.P3_CROSS_DATA.CONTRARI.it")
        base = page.locator(".word-big").inner_text().split("↔")[0].strip()
        item = next(p for p in lookup if p["word"] == base)
        page.locator(f'[data-opp="{item["opposite"]}"]').click()
        _fire_settings_change(page, "en")
        page.wait_for_timeout(200)
        again = page.locator(f'[data-opp="{item["opposite"]}"]:not([disabled])')
        same_q = page.locator(".word-big").count() > 0 and page.locator(".word-big").inner_text().split("↔")[0].strip() == base
        if same_q and again.count() > 0:
            again.first.click()
        page.wait_for_function(
            "() => /(?:Domanda|Question)\\s+2\\b/.test(document.getElementById('examHudProgress')?.textContent || '')",
            timeout=6000,
        )
        page.wait_for_timeout(300)
        q, correct = _hud_q_and_correct(page)
        if q != 2 or correct != 1:
            raise AssertionError(f"UX-01 p3-cross: dopo cambio impostazioni attesi Q2 e 1 giusta, HUD={page.locator('#examHudProgress').inner_text()!r}")
        results.append("p3-cross contrari: answer→settings→answer again => Q2, ✅ 1 (no double score)")
        _fire_settings_change(page, "it")

        # --- liste-courses (fr) ---
        page.goto(f"{base_url}/liste-courses.html?lang=fr&mode=exam", wait_until="domcontentloaded")
        login_as_bot(page)
        page.wait_for_selector("#wordSlotsRow .blank-input", state="visible", timeout=8000)

        def answer_current() -> bool:
            info = page.evaluate(
                """() => ({
                    prompt: (document.getElementById('itemPromptIt')?.textContent || '').trim(),
                    blanks: Array.from(document.querySelectorAll('#wordSlotsRow .blank-input:not([disabled])')).map(el => Number(el.dataset.charIdx))
                })"""
            )
            if not info["blanks"]:
                return False
            words = page.evaluate("() => window.LISTE_COURSES_DATA.getWordsByLang('fr')")
            w = next((x for x in words if info["prompt"] in ((x.get("it") or "").strip(), (x.get("en") or "").strip())), None)
            if not w:
                return False
            page.locator("#wordSlotsRow .blank-input:not([disabled])").first.click()
            for ci in info["blanks"]:
                page.keyboard.type(w["full"][ci].lower())
            return True

        if not answer_current():
            raise AssertionError("UX-01 liste-courses: impossibile rispondere a Q1")
        _fire_settings_change(page, "en")
        page.wait_for_timeout(200)
        q_now, _ = _hud_q_and_correct(page)
        if q_now == 1:
            answer_current()
        page.wait_for_function(
            "() => /(?:Domanda|Question)\\s+2\\b/.test(document.getElementById('examHudProgress')?.textContent || '')",
            timeout=6000,
        )
        page.wait_for_timeout(300)
        q, correct = _hud_q_and_correct(page)
        if q != 2 or correct != 1:
            raise AssertionError(f"UX-01 liste-courses: attesi Q2 e 1 giusta, HUD={page.locator('#examHudProgress').inner_text()!r}")
        results.append("liste-courses fr: answer→settings→answer again => Q2, ✅ 1 (no double score)")
    finally:
        _fire_settings_change(page, "it")
    print("\n=== [UX-01] Settings re-render must not re-score ===")
    for r in results:
        print("✅ " + r)


def run_check_seby_numbers(page: Page, base_url: str, capture: FirestoreScoreCapture) -> None:
    """T5 for Seby 'Nombres' (M6): a WRONG number must not score; the right one must score +10."""
    page.goto(f"{base_url}/seby.html?cat=nombres&mode=game", wait_until="domcontentloaded")
    login_as_bot(page)
    page.wait_for_selector(".big-num-opt-btn", state="visible", timeout=8000)
    opts = page.evaluate(
        """() => Array.from(document.querySelectorAll('.big-num-opt-btn')).map((b, i) => {
            const m = (b.getAttribute('onclick') || '').match(/checkNumberAnswer\\(this,\\s*(\\d+),\\s*(\\d+)\\)/);
            return m ? { i, chosen: Number(m[1]), correct: Number(m[2]) } : null;
        }).filter(Boolean)"""
    )
    if len(opts) < 2:
        raise AssertionError(f"Seby Nombres: opzioni non riconosciute ({opts})")
    score = lambda: int((page.locator("#game-score-val").inner_text() or "0").strip() or 0)  # noqa: E731
    before = score()
    wrong = next(o for o in opts if o["chosen"] != o["correct"])
    right = next(o for o in opts if o["chosen"] == o["correct"])
    page.locator(".big-num-opt-btn").nth(wrong["i"]).click()
    page.wait_for_timeout(250)
    after_wrong = score()
    if after_wrong != before:
        raise AssertionError(f"Seby Nombres: risposta SBAGLIATA {wrong['chosen']} (giusta {wrong['correct']}) ha dato punti! {before} -> {after_wrong}")
    page.locator(".big-num-opt-btn").nth(right["i"]).click()
    page.wait_for_timeout(250)
    after_right = score()
    if after_right <= after_wrong:
        raise AssertionError(f"Seby Nombres: risposta GIUSTA {right['chosen']} non ha dato punti ({after_wrong} -> {after_right})")
    print(f"\n=== [Seby Nombres] wrong={wrong['chosen']} -> {after_wrong} pt (no points ✅) | right={right['chosen']} -> {after_right} pt ✅")


def run_check_hub_exam_lengths(page: Page, base_url: str, capture: FirestoreScoreCapture) -> None:
    """UX-04: every Hub 'Esame' URL with an exam HUD must be exactly 10 questions."""
    index_html = (ROOT_DIR / "index.html").read_text(encoding="utf-8")
    urls = list(dict.fromkeys(re.findall(r"examUrl:\s*'([^']+)'", index_html)))
    bad: list[str] = []
    no_hud: list[str] = []
    print(f"\n=== [UX-04] Hub exam lengths ({len(urls)} URL) ===")
    for u in urls:
        page.goto(f"{base_url}/{u}", wait_until="domcontentloaded")
        try:
            login_as_bot(page)
        except Exception:
            pass
        if u.startswith("mots-caches.html"):
            print(f"  ⏭️  {u} (word search: N words, not questions)")
            continue
        try:
            page.wait_for_selector("#examHudProgress, #hudCenter, #quiz-progress-label", state="attached", timeout=4000)
            page.wait_for_timeout(250)
        except Exception:
            no_hud.append(u)
            print(f"  ⚠️  {u}: nessun HUD esame riconosciuto")
            continue
        txt = page.evaluate(
            """() => ['#examHudProgress', '#hudCenter', '#quiz-progress-label']
                .map(s => document.querySelector(s)).filter(Boolean)
                .map(el => el.textContent || '').join(' | ')"""
        )
        m = re.search(r"\d+\s*/\s*(\d+)", txt)
        total = int(m.group(1)) if m else None
        mark = "✅" if total == 10 else "❌"
        print(f"  {mark} {u}: total={total} ({txt.strip()[:60]!r})")
        if total != 10:
            bad.append(f"{u} -> {total}")
    if no_hud:
        print(f"  ℹ️  {len(no_hud)} Hub exam URL senza HUD standard: {no_hud}")
    if bad:
        raise AssertionError(f"UX-04: esami Hub con lunghezza != 10: {bad}")


def run_exam_liste_courses(page: Page, base_url: str, capture: FirestoreScoreCapture) -> None:
    run_exam_liste_courses_lang(page, base_url, capture, lang="fr")


def run_exam_p3_cross(page: Page, base_url: str, capture: FirestoreScoreCapture, lang: str, tab: str) -> None:
    """Cross-pollinated P3 exams (`sillabe`, `contrari`, `punteggiatura`) across IT/FR/EN + Anti-Self-Spoiler + MP3 HTTP 200 + Firestore."""
    capture.reset()
    audio_dir = "/audio/fr-games/" if lang == "fr" else f"/audio/{lang}/games/"
    audio_statuses: dict[str, int] = {}

    def on_audio_resp(resp: Response) -> None:
        if audio_dir in resp.url and resp.url.endswith(".mp3"):
            audio_statuses[resp.url] = resp.status

    page.on("response", on_audio_resp)
    try:
        page.goto(f"{base_url}/p3-cross.html?lang={lang}&tab={tab}&mode=exam", wait_until="domcontentloaded")
        login_as_bot(page)
        page.wait_for_selector("#examHud", state="visible", timeout=8000)
        check_header_not_white(page, f"p3-cross.html?lang={lang}&tab={tab}&mode=exam")

        ver, _ = get_app_version_and_play_id(page)
        hud_m = re.search(r"(?:Domanda|Question)\s+(\d+)\s*/\s*(\d+)", page.locator("#examHudProgress").inner_text())
        if not hud_m or int(hud_m.group(2)) != 10:
            raise AssertionError(f"p3-cross ({lang}/{tab}) deve avere 10 domande fisse, HUD={page.locator('#examHudProgress').inner_text()!r}")
        fixed_total = 10

        lookup = page.evaluate(
            """([lang, tab]) => {
                const d = window.P3_CROSS_DATA;
                if (tab === 'sillabe') return d.SILLABE[lang] || [];
                if (tab === 'contrari') return d.CONTRARI[lang] || [];
                return d.PUNTEGGIATURA[lang] || [];
            }""",
            [lang, tab],
        )
        seen: list[str] = []
        correct_count = 0
        lines: list[str] = []

        for q_idx in range(1, fixed_total + 1):
            hud_txt = page.locator("#examHudProgress").inner_text()
            hm = re.search(r"(?:Domanda|Question)\s+(\d+)\s*/\s*(\d+)", hud_txt)
            if not hm or int(hm.group(1)) != q_idx or int(hm.group(2)) != fixed_total:
                raise AssertionError(f"HUD rotto in p3-cross ({lang}/{tab}) Q{q_idx}: {hud_txt!r}")

            if tab == "sillabe":
                dom_q = page.evaluate(
                    """() => ({
                        word: Array.from(document.querySelectorAll('.slicer-char')).map(e => e.textContent).join(''),
                        activeCuts: document.querySelectorAll('.slicer-cut-btn.active').length,
                        hint: (document.getElementById('promptHintPill')?.textContent || '').trim()
                    })"""
                )
                if dom_q["activeCuts"] != 0:
                    raise AssertionError(f"SPOILER! Sillabe ({lang}) già tagliata prima di rispondere!")
                item = next(w for w in lookup if w["word"] == dom_q["word"])
                if page.evaluate("([h, w]) => window.PuffinLangHint.hasSelfSpoiler(h, w)", [dom_q["hint"], item["word"]]):
                    raise AssertionError(f"SELF-SPOILER in p3-cross sillabe ({lang}): hint='{dom_q['hint']}' vs '{item['word']}'")
                seen.append(item["word"])
                to_click = [wrong_cut(item["word"], item["splitIndices"])] if q_idx == WRONG_Q else item["splitIndices"]
                for c in to_click:
                    page.locator(f'[data-cut-idx="{c}"]').click()
                page.locator("#btnVerifySyl").click()
                is_ok = q_idx != WRONG_Q
                if is_ok:
                    correct_count += 1
                expected_str = "-".join(item["syllables"])
                lines.append(
                    f"{q_idx:02d}/{fixed_total:02d} | prompt={item['word']} ({dom_q['hint']}) | cuts={to_click} | expected={expected_str} -> {'✅ OK' if is_ok else '❌ WRONG'}"
                )
            elif tab == "contrari":
                dom_q = page.evaluate(
                    """() => ({
                        wordBig: (document.querySelector('.word-big')?.textContent || '').trim(),
                        hint: (document.getElementById('promptHintPill')?.textContent || '').trim(),
                        choices: Array.from(document.querySelectorAll('[data-opp]')).map(b => b.dataset.opp)
                    })"""
                )
                base_word = dom_q["wordBig"].split("↔")[0].strip()
                item = next(p for p in lookup if p["word"] == base_word)
                if page.evaluate("([h, opp]) => window.PuffinLangHint.hasSelfSpoiler(h, opp)", [dom_q["hint"], item["opposite"]]):
                    raise AssertionError(f"SELF-SPOILER in p3-cross contrari ({lang}): hint='{dom_q['hint']}' vs '{item['opposite']}'")
                seen.append(item["word"])
                accepted = [item["opposite"], *(item.get("alsoValid") or [])]
                chosen = pick_wrong(dom_q["choices"], *accepted) if q_idx == WRONG_Q else item["opposite"]
                is_ok = chosen in accepted
                if is_ok:
                    correct_count += 1
                page.locator(f'[data-opp="{chosen}"]').click()
                lines.append(
                    f"{q_idx:02d}/{fixed_total:02d} | prompt={item['word']} ({dom_q['hint']}) | chosen={chosen} | expected={item['opposite']} -> {'✅ OK' if is_ok else '❌ WRONG'}"
                )
            else:
                shown = page.locator(".word-big").inner_text().strip()
                stem = shown.replace("___", "").strip()
                if stem.endswith((".", "?", "!")):
                    raise AssertionError(f"SPOILER! Punteggiatura già visibile in p3-cross ({lang}): {shown!r}")
                item = next(s for s in lookup if s["stem"].strip() == stem)
                seen.append(item["stem"])
                expected = item["punctuation"]
                accepted = [expected, *(item.get("alsoValid") or [])]
                chosen = pick_wrong([".", "?", "!"], *accepted) if q_idx == WRONG_Q else expected
                is_ok = chosen in accepted
                if is_ok:
                    correct_count += 1
                key_map = {".": "1", "?": "2", "!": "3"}
                if q_idx % 2 == 1:
                    page.keyboard.press(key_map[chosen])
                else:
                    page.locator(f'[data-pun="{chosen}"]').click()
                short_s = stem if len(stem) <= 42 else stem[:39] + "..."
                lines.append(
                    f"{q_idx:02d}/{fixed_total:02d} | prompt={short_s} ___ | chosen={chosen} | expected={expected} -> {'✅ OK' if is_ok else '❌ WRONG'}"
                )

            if q_idx == fixed_total:
                page.wait_for_selector("#roundCompleteCard", state="visible", timeout=5000)
            else:
                page.wait_for_function(
                    """([nextQ, total]) => {
                        const el = document.getElementById('examHudProgress');
                        if (!el) return false;
                        const mm = (el.textContent || '').match(/(?:Domanda|Question)\\s+(\\d+)\\s*\\/\\s*(\\d+)/);
                        return mm && Number(mm[1]) === nextQ && Number(mm[2]) === total;
                    }""",
                    arg=[q_idx + 1, fixed_total],
                    timeout=5000,
                )

        ok_mp3s = [u for u, s in audio_statuses.items() if s in (200, 206)]
        if not ok_mp3s:
            raise AssertionError(f"Nessun file MP3 {audio_dir}*.mp3 caricato in p3-cross ({lang}/{tab})! ({audio_statuses})")

        play_id = page.evaluate("() => window.__SLINGUAZZO_LAST_EXAM?.playId || 'unknown'")
        print(f"\n=== [play_id={play_id}] Cross-P3 {lang.upper()} {tab} (v{ver}) | player={BOT_DISPLAY_LABEL} ===")
        for ln in lines:
            print(ln)
        verify_firestore_and_summary(page, capture, fixed_total, correct_count, seen)
    finally:
        page.remove_listener("response", on_audio_resp)


def _answer_any_and_advance(page: Page, q_idx: int, answer_sel: str = "", typed: bool = False, hud_sel: str = "#examHudProgress") -> None:
    """Variability helper: exam 'Next' is locked until answered (LOG-17), so answer ANY option and
    fast-forward the fake clock past the auto-advance, then require the HUD to show question q_idx+1."""
    if typed:
        blanks = page.locator("#wordSlotsRow .blank-input:not([disabled])")
        n = blanks.count()
        if n == 0:
            raise AssertionError(f"Variabilità: nessun blank attivo a Q{q_idx}")
        blanks.first.click()
        for _ in range(n):
            page.keyboard.type("z")
    else:
        page.locator(f"{answer_sel}:not([disabled])").first.click()
    page.clock.run_for(2500)
    page.wait_for_function(
        """([sel, n]) => {
            const m = /(?:Domanda|Question)\\s+(\\d+)/.exec(document.querySelector(sel)?.textContent || '');
            return m && Number(m[1]) === n;
        }""",
        arg=[hud_sel, q_idx + 1],
        timeout=6000,
    )


def run_variability_check(page: Page, base_url: str, runs: int = 10) -> None:
    print(f"\n🎲 [Test Variabilità — {runs} run consecutive per esame]")
    # Fake clock: auto-advance timers are fast-forwarded instead of waited for (~1.1 s x 900 answers).
    page.clock.install()
    specs = [
        {
            "label": "Adjektive (Ex 5.1)",
            "tab": "adjektive",
            "sub": 0,
            "next_sel": "#btnNextAdj",
            "answer_sel": "[data-adj]",
            "pool_expr": "(window.GERMAN_P3_DATA?.adjektive?.words || []).length",
            "key_expr": """() => {
                const img = document.querySelector('#exercisePanel img.ex-img')?.getAttribute('src') || '';
                const hint = (Array.from(document.querySelectorAll('#exercisePanel p')).find(p => p.textContent.includes('Suggerimento:'))?.textContent || '').trim();
                return img + '|' + hint;
            }""",
            "min_unique": 15,
        },
        {
            "label": "Rechtschreiben St/Sp (Ex 6.1)",
            "tab": "rechtschreiben",
            "sub": 0,
            "next_sel": "#btnNextStSp",
            "answer_sel": "[data-stsp]",
            "pool_expr": "(window.GERMAN_P3_DATA?.rechtschreiben?.stSpWords || []).length",
            "key_expr": """() => {
                const img = document.querySelector('#exercisePanel img.ex-img')?.getAttribute('src') || '';
                const it = (Array.from(document.querySelectorAll('#exercisePanel p')).find(p => !p.classList.contains('ex-instruction'))?.textContent || '').trim();
                return img + '|' + it;
            }""",
            "min_unique": 15,
        },
        {
            "label": "Rechtschreiben i/ie (Ex 6.2)",
            "tab": "rechtschreiben",
            "sub": 1,
            "next_sel": "#btnNextIe",
            "answer_sel": "[data-ie]",
            "pool_expr": "(window.GERMAN_P3_DATA?.rechtschreiben?.ieWords || []).length",
            "key_expr": """() => {
                const masked = document.querySelector('#exercisePanel .ex-word-big')?.textContent?.trim() || '';
                const img = document.querySelector('#exercisePanel img.ex-img')?.getAttribute('src') || '';
                return masked + '|' + img;
            }""",
            "min_unique": 15,
        },
    ]

    for spec in specs:
        orders: list[tuple[str, ...]] = []
        sets: list[frozenset[str]] = []
        all_seen: set[str] = set()
        pool_size = 0

        for _ in range(runs):
            open_exam(page, base_url, spec["tab"], sub_index=spec["sub"])
            if pool_size == 0:
                pool_size = int(page.evaluate(f"() => {spec['pool_expr']}"))
            _, fixed_total, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
            if fixed_total != 10:
                raise AssertionError(f"Variabilità {spec['label']}: atteso 10 domande fisse, trovato {fixed_total}")

            run_keys: list[str] = []
            for q_idx in range(1, fixed_total + 1):
                k = page.evaluate(spec["key_expr"])
                run_keys.append(k)
                if q_idx < fixed_total:
                    _answer_any_and_advance(page, q_idx, answer_sel=spec["answer_sel"])

            if len(set(run_keys)) != fixed_total:
                raise AssertionError(f"Duplicati in un singolo run di {spec['label']}: {run_keys}")
            orders.append(tuple(run_keys))
            sets.append(frozenset(run_keys))
            all_seen.update(run_keys)

        distinct_orders = len(set(orders))
        distinct_sets = len(set(sets))
        unique_total = len(all_seen)

        print(
            f"  → {spec['label']}: coperti {unique_total}/{pool_size} unici "
            f"| {distinct_orders}/{runs} ordini diversi | {distinct_sets}/{runs} set diversi ✅"
        )
        if unique_total < min(spec["min_unique"], pool_size):
            raise AssertionError(
                f"Variabilità insufficiente in {spec['label']}: coperti solo {unique_total}/{pool_size} "
                f"(atteso >= {min(spec['min_unique'], pool_size)})!"
            )
        if distinct_orders < 8:
            raise AssertionError(
                f"Ordini troppo ripetitivi in {spec['label']}: solo {distinct_orders}/{runs} ordini diversi!"
            )
        if pool_size > 12 and distinct_sets < 6:
            raise AssertionError(
                f"Set di domande troppo ripetitivi in {spec['label']}: solo {distinct_sets}/{runs} set diversi!"
            )

    # French GHI #6 Liste des Courses — 10-run variability (40-word pool, 10-Q decks)
    lc_orders: list[tuple[str, ...]] = []
    lc_sets: list[frozenset[str]] = []
    lc_seen: set[str] = set()
    lc_pool_size = 0
    for _ in range(runs):
        page.goto(f"{base_url}/liste-courses.html?mode=exam", wait_until="domcontentloaded")
        login_as_bot(page)
        page.wait_for_selector("#examHudProgress", state="visible", timeout=8000)
        if lc_pool_size == 0:
            lc_pool_size = int(page.evaluate("() => (window.LISTE_COURSES_DATA?.WORDS || []).length"))
        _, fixed_total, _ = parse_hud_progress(page.locator("#examHudProgress").inner_text())
        if fixed_total != 10:
            raise AssertionError(f"Variabilità Liste des Courses: atteso 10 domande fisse, trovato {fixed_total}")
        run_keys: list[str] = []
        for q_idx in range(1, fixed_total + 1):
            k = page.evaluate(
                "() => (document.getElementById('itemPromptIt')?.textContent || '').trim() + '|' + (document.querySelector('#stageContent .item-emoji')?.textContent || '').trim()"
            )
            run_keys.append(k)
            if q_idx < fixed_total:
                _answer_any_and_advance(page, q_idx, typed=True)
        if len(set(run_keys)) != fixed_total:
            raise AssertionError(f"Duplicati in un singolo run di Liste des Courses: {run_keys}")
        lc_orders.append(tuple(run_keys))
        lc_sets.append(frozenset(run_keys))
        lc_seen.update(run_keys)

    print(
        f"  → French Liste des Courses (GHI #6): coperti {len(lc_seen)}/{lc_pool_size} unici "
        f"| {len(set(lc_orders))}/{runs} ordini diversi | {len(set(lc_sets))}/{runs} set diversi ✅"
    )
    if len(lc_seen) < 26 or len(set(lc_orders)) < 8 or len(set(lc_sets)) < 7:
        raise AssertionError(
            f"Variabilità insufficiente in Liste des Courses: unique={len(lc_seen)}/{lc_pool_size}, "
            f"orders={len(set(lc_orders))}/{runs}, sets={len(set(lc_sets))}/{runs}"
        )

    # French GHI #5 Mots Cachés — 10-run grid & word-subset variability
    mc_grids: set[str] = set()
    mc_sets: set[frozenset[str]] = set()
    mc_seen: set[str] = set()
    mc_pool_size = 0
    for _ in range(runs):
        page.goto(f"{base_url}/mots-caches.html?pack=fr-jours-mois&size=10&mode=exam", wait_until="domcontentloaded")
        login_as_bot(page)
        page.wait_for_selector("#mcGrid .mc-cell", state="visible", timeout=8000)
        snap = page.evaluate(
            """() => {
                const dbg = window.__MOTS_CACHES_DEBUG;
                const pack = window.MOTS_CACHES_DATA.getPackById('fr-jours-mois');
                return {
                    poolSize: pack.words.length,
                    gridSig: dbg.grid.map(r => r.join('')).join('/'),
                    words: dbg.placements.map(p => p.normalized)
                };
            }"""
        )
        mc_pool_size = snap["poolSize"]
        mc_grids.add(snap["gridSig"])
        mc_sets.add(frozenset(snap["words"]))
        mc_seen.update(snap["words"])

    print(
        f"  → French Mots Cachés (GHI #5): coperti {len(mc_seen)}/{mc_pool_size} unici "
        f"| {len(mc_grids)}/{runs} griglie diverse | {len(mc_sets)}/{runs} set diversi ✅"
    )
    if len(mc_grids) < 9 or len(mc_sets) < 7 or len(mc_seen) < 14:
        raise AssertionError(
            f"Variabilità insufficiente in Mots Cachés: grids={len(mc_grids)}/{runs}, "
            f"sets={len(mc_sets)}/{runs}, unique={len(mc_seen)}/{mc_pool_size}"
        )

    # English GHI #1 There/They're/Their — 10-run variability (24-sentence pool, 10-Q balanced decks)
    en_orders: list[tuple[str, ...]] = []
    en_sets: list[frozenset[str]] = []
    en_seen: set[str] = set()
    en_pool_size = 0
    for _ in range(runs):
        page.goto(f"{base_url}/english.html?mode=exam", wait_until="domcontentloaded")
        login_as_bot(page)
        page.wait_for_selector("#hudCenter", state="visible", timeout=8000)
        if en_pool_size == 0:
            en_pool_size = int(page.evaluate("() => (window.ENGLISH_DATA?.SENTENCES || []).length"))
        hud_m = re.search(r"Question\s+(\d+)\s*/\s*(\d+)", page.locator("#hudCenter").inner_text())
        if not hud_m or int(hud_m.group(2)) != 10:
            raise AssertionError(f"Variabilità English Homophones: HUD inatteso {page.locator('#hudCenter').inner_text()!r}")
        run_keys: list[str] = []
        for q_idx in range(1, 11):
            k = page.locator("#sentenceBox").inner_text().strip()
            run_keys.append(k)
            if q_idx < 10:
                _answer_any_and_advance(page, q_idx, answer_sel=".giant-btn[data-choice]", hud_sel="#hudCenter")
        if len(set(run_keys)) != 10:
            raise AssertionError(f"Duplicati in un singolo run di English Homophones: {run_keys}")
        en_orders.append(tuple(run_keys))
        en_sets.append(frozenset(run_keys))
        en_seen.update(run_keys)

    print(
        f"  → English There/They're/Their (GHI #1): coperti {len(en_seen)}/{en_pool_size} unici "
        f"| {len(set(en_orders))}/{runs} ordini diversi | {len(set(en_sets))}/{runs} set diversi ✅"
    )
    if len(en_seen) < 18 or len(set(en_orders)) < 8 or len(set(en_sets)) < 7:
        raise AssertionError(
            f"Variabilità insufficiente in English Homophones: unique={len(en_seen)}/{en_pool_size}, "
            f"orders={len(set(en_orders))}/{runs}, sets={len(set(en_sets))}/{runs}"
        )

    # Cross-Pollination Italian Parole coi Buchi (`liste-courses.html?lang=it&mode=exam`) — 10-run variability
    it_lc_orders: list[tuple[str, ...]] = []
    it_lc_sets: list[frozenset[str]] = []
    it_lc_seen: set[str] = set()
    for _ in range(runs):
        page.goto(f"{base_url}/liste-courses.html?lang=it&mode=exam", wait_until="domcontentloaded")
        login_as_bot(page)
        page.wait_for_selector("#examHudProgress", state="visible", timeout=8000)
        run_keys = []
        for q_idx in range(1, 11):
            k = page.evaluate("() => (document.getElementById('itemPromptIt')?.textContent || '').trim()")
            run_keys.append(k)
            if q_idx < 10:
                _answer_any_and_advance(page, q_idx, typed=True)
        if len(set(run_keys)) != 10:
            raise AssertionError(f"Duplicati in un singolo run di Italian Parole coi Buchi: {run_keys}")
        it_lc_orders.append(tuple(run_keys))
        it_lc_sets.append(frozenset(run_keys))
        it_lc_seen.update(run_keys)
    print(
        f"  → Italian Parole coi Buchi (Cross): coperti {len(it_lc_seen)}/24 unici "
        f"| {len(set(it_lc_orders))}/{runs} ordini diversi | {len(set(it_lc_sets))}/{runs} set diversi ✅"
    )
    if len(it_lc_seen) < 18 or len(set(it_lc_orders)) < 8:
        raise AssertionError(f"Variabilità insufficiente in Italian Parole coi Buchi: {len(it_lc_seen)}/24")

    # Cross-Pollination Italian Contrari (`p3-cross.html?lang=it&tab=contrari&mode=exam`) — 10-run variability
    it_opp_orders: list[tuple[str, ...]] = []
    it_opp_sets: list[frozenset[str]] = []
    it_opp_seen: set[str] = set()
    for _ in range(runs):
        page.goto(f"{base_url}/p3-cross.html?lang=it&tab=contrari&mode=exam", wait_until="domcontentloaded")
        login_as_bot(page)
        page.wait_for_selector("#examHudProgress", state="visible", timeout=8000)
        run_keys = []
        for q_idx in range(1, 11):
            k = page.locator(".word-big").inner_text().strip()
            run_keys.append(k)
            if q_idx < 10:
                _answer_any_and_advance(page, q_idx, answer_sel="[data-opp]")
        if len(set(run_keys)) != 10:
            raise AssertionError(f"Duplicati in un singolo run di Italian Contrari: {run_keys}")
        it_opp_orders.append(tuple(run_keys))
        it_opp_sets.append(frozenset(run_keys))
        it_opp_seen.update(run_keys)
    print(
        f"  → Italian Contrari (Cross): coperti {len(it_opp_seen)}/20 unici "
        f"| {len(set(it_opp_orders))}/{runs} ordini diversi | {len(set(it_opp_sets))}/{runs} set diversi ✅"
    )
    if len(it_opp_seen) < 15 or len(set(it_opp_orders)) < 8:
        raise AssertionError(f"Variabilità insufficiente in Italian Contrari: {len(it_opp_seen)}/20")


def run_exam_english_homophones(page: Page, base_url: str, capture: FirestoreScoreCapture) -> None:
    """GHI #1: Full 10-question English There/They're/Their exam with auto-advance, 1/2/3 keys, MP3 HTTP 200 & Firestore."""
    capture.reset()
    audio_statuses: dict[str, int] = {}

    def on_audio_resp(resp: Response) -> None:
        if "/audio/en/" in resp.url and resp.url.endswith(".mp3"):
            audio_statuses[resp.url] = resp.status

    page.on("response", on_audio_resp)
    try:
        page.goto(f"{base_url}/english.html?mode=exam", wait_until="domcontentloaded")
        login_as_bot(page)
        page.wait_for_selector("#hudCenter", state="visible", timeout=8000)
        check_header_not_white(page, "english.html?mode=exam")

        # Anti-spoiler: Cheat-Sheet bar MUST be hidden in Exam Mode
        cheat_hidden = page.evaluate(
            "() => { const el = document.getElementById('cheatSheetBar'); return !el || getComputedStyle(el).display === 'none'; }"
        )
        if not cheat_hidden:
            raise AssertionError("SPOILER GHI #1! #cheatSheetBar visibile in Exam Mode!")

        ver, _ = get_app_version_and_play_id(page)
        hud_m = re.search(r"Question\s+(\d+)\s*/\s*(\d+)", page.locator("#hudCenter").inner_text())
        if not hud_m or int(hud_m.group(2)) != 10:
            raise AssertionError(f"English exam deve avere 10 domande fisse, HUD={page.locator('#hudCenter').inner_text()!r}")
        fixed_total = 10

        sents_lookup = page.evaluate(
            """() => (window.ENGLISH_DATA?.SENTENCES || []).map(s => ({
                id: s.id,
                before: s.before,
                after: s.after,
                answer: s.answer,
                fullSentence: s.fullSentence,
                audioSlug: s.audioSlug
            }))"""
        )
        if len(sents_lookup) < 24:
            raise AssertionError(f"Pool ENGLISH_DATA.SENTENCES troppo piccolo ({len(sents_lookup)} < 24)!")

        KEY_MAP = {"there": "1", "they're": "2", "their": "3"}
        intentional_wrong_idx = 2
        seen: list[str] = []
        correct_count = 0
        lines: list[str] = []

        for q_idx in range(1, fixed_total + 1):
            hud_text = page.locator("#hudCenter").inner_text()
            m = re.search(r"Question\s+(\d+)\s*/\s*(\d+)", hud_text)
            if not m or int(m.group(1)) != q_idx or int(m.group(2)) != fixed_total:
                raise AssertionError(f"HUD rotto in English Q{q_idx}: {hud_text!r}")

            prompt_text = page.locator("#sentenceBox").inner_text().strip()
            if "___" not in prompt_text:
                raise AssertionError(f"SPOILER GHI #1! Gap '___' mancante in sentenceBox: {prompt_text!r}")

            norm_prompt = re.sub(r"\s+", " ", prompt_text).strip()
            matches = [
                s for s in sents_lookup
                if re.sub(r"\s+", " ", f"{s['before']}____{s['after']}".replace("____", "___")).strip() == norm_prompt
                or re.sub(r"\s+", " ", f"{s['before']} ___ {s['after']}").strip() == norm_prompt
            ]
            if not matches:
                # Fallback substring match on before & after
                matches = [
                    s for s in sents_lookup
                    if (not s["before"].strip() or s["before"].strip() in norm_prompt)
                    and (not s["after"].strip() or s["after"].strip() in norm_prompt)
                ]
            if not matches:
                raise AssertionError(f"Frase English non identificata da DOM: {norm_prompt!r}")
            item = matches[0]
            expected = item["answer"].lower()
            seen.append(item["id"])

            if re.search(rf"\b{re.escape(expected)}\b", norm_prompt, re.IGNORECASE):
                raise AssertionError(f"SPOILER GHI #1! Risposta '{expected}' trovata nel prompt: {norm_prompt!r}")

            if q_idx == intentional_wrong_idx:
                chosen = "their" if expected != "their" else "there"
            else:
                chosen = expected
            is_ok = chosen == expected
            if is_ok:
                correct_count += 1

            # Exercise BOTH keyboard shortcuts (1/2/3 on odd Qs) AND giant button clicks (on even Qs)
            if q_idx % 2 == 1:
                page.keyboard.press(KEY_MAP[chosen])
            else:
                page.locator(f'.giant-btn[data-choice="{chosen}"]').click()

            disabled_after = page.evaluate(
                "() => Array.from(document.querySelectorAll('.giant-btn')).every(b => b.disabled)"
            )
            if not disabled_after:
                raise AssertionError(f"Bottoni English non bloccati subito dopo risposta in Q{q_idx}!")

            if q_idx == fixed_total:
                page.wait_for_selector("#roundCompleteCard", state="visible", timeout=5000)
            else:
                page.wait_for_function(
                    """([nextQ, total]) => {
                        const el = document.getElementById('hudCenter');
                        if (!el) return false;
                        const mm = (el.textContent || '').match(/Question\\s+(\\d+)\\s*\\/\\s*(\\d+)/);
                        return mm && Number(mm[1]) === nextQ && Number(mm[2]) === total;
                    }""",
                    arg=[q_idx + 1, fixed_total],
                    timeout=5000,
                )

            short_prompt = norm_prompt if len(norm_prompt) <= 46 else norm_prompt[:43] + "..."
            status_mark = "✅ OK" if is_ok else "❌ WRONG"
            lines.append(
                f"{q_idx:02d}/{fixed_total:02d} | prompt={short_prompt} | chosen={chosen} | expected={expected} -> {status_mark}"
            )

        ok_mp3s = [u for u, s in audio_statuses.items() if s in (200, 206)]
        if not ok_mp3s:
            raise AssertionError(f"Nessun file MP3 /audio/en/*.mp3 caricato con HTTP 200! ({audio_statuses})")

        play_id = page.evaluate("() => window.__SLINGUAZZO_LAST_EXAM?.playId || 'unknown'")
        print(f"\n=== [play_id={play_id}] English There/They're/Their (v{ver}) | player={BOT_DISPLAY_LABEL} ===")
        for ln in lines:
            print(ln)
        verify_firestore_and_summary(page, capture, fixed_total, correct_count, seen)
    finally:
        page.remove_listener("response", on_audio_resp)


EXAMS = {
    "settings-rerender": run_check_settings_rerender,
    "hub-lengths": run_check_hub_exam_lengths,
    "seby-nombres": run_check_seby_numbers,
    "variability": lambda p, u, c: run_variability_check(p, u, runs=10),
    "it-parole-buchi": lambda p, u, c: run_exam_liste_courses_lang(p, u, c, lang="it"),
    "de-luecken": lambda p, u, c: run_exam_liste_courses_lang(p, u, c, lang="de"),
    "en-spelling": lambda p, u, c: run_exam_liste_courses_lang(p, u, c, lang="en"),
    "it-crucipuzzle": lambda p, u, c: run_exam_mots_caches_lang(p, u, c, lang="it", pack_id="it-giorni-mesi"),
    "it-sillabe": lambda p, u, c: run_exam_p3_cross(p, u, c, lang="it", tab="sillabe"),
    "it-contrari": lambda p, u, c: run_exam_p3_cross(p, u, c, lang="it", tab="contrari"),
    "en-punteggiatura": lambda p, u, c: run_exam_p3_cross(p, u, c, lang="en", tab="punteggiatura"),
    "fr-contrari": lambda p, u, c: run_exam_p3_cross(p, u, c, lang="fr", tab="contrari"),
    "english": run_exam_english_homophones,
    "seby-couleurs": run_exam_seby_couleurs,
    "mots-caches": run_exam_mots_caches,
    "liste-courses": run_exam_liste_courses,
    "adjektive": run_exam_adjektive,
    "stsp": run_exam_rechtschreiben_stsp,
    "ie": run_exam_rechtschreiben_ie,
    "endings": run_exam_rechtschreiben_endings,
    "abc": run_exam_abc,
    "silben": run_exam_silben,
    "artikel": run_exam_artikel,
    "satzarten": run_exam_satzarten,
    "lesetraining": run_exam_lesetraining,
}

DEFAULT_EXAM_ORDER = [
    "it-parole-buchi",
    "de-luecken",
    "en-spelling",
    "it-crucipuzzle",
    "it-sillabe",
    "it-contrari",
    "en-punteggiatura",
    "fr-contrari",
    "english",
    "seby-couleurs",
    "mots-caches",
    "liste-courses",
    "adjektive",
    "stsp",
    "ie",
    "endings",
    "abc",
    "silben",
    "artikel",
    "satzarten",
    "lesetraining",
]


def main() -> int:
    try:
        sys.stdout.reconfigure(line_buffering=True)  # keep stdout/stderr in order in logs
    except Exception:
        pass
    parser = argparse.ArgumentParser(description="Slinguazzo E2E Playability & Integration Tests")
    parser.add_argument("--base-url", default="", help="Use an existing server URL instead of ephemeral server")
    parser.add_argument("--exam", choices=sorted(EXAMS.keys()), help="Run a single specific exam")
    parser.add_argument("--random", action="store_true", help="Pick 1 random exam (any language) from the default order and run it")
    parser.add_argument("--live", action="store_true", help="REALLY submit scores to production Cloud Run/Firestore (default: stubbed locally)")
    parser.add_argument("--root", default="", help="Serve this directory instead of the repo root (used by mutation-smoke)")
    parser.add_argument("--skip-variability", action="store_true", help="Skip 10-run variability check")
    args = parser.parse_args()

    server: ThreadedTCPServer | None = None
    if args.base_url:
        base_url = args.base_url.rstrip("/")
    else:
        server, base_url = start_ephemeral_server(Path(args.root).resolve() if args.root else ROOT_DIR)

    started = time.time()
    page_errors: list[str] = []

    try:
        with sync_playwright() as p:
            browser = launch_browser(p)
            context = browser.new_context(viewport={"width": 1280, "height": 900})
            context.add_init_script(
                f"window.PUFFINLOGIN_ENV = Object.assign({{}}, window.PUFFINLOGIN_ENV || {{}}, {{ apiUrl: '{CLOUD_API_URL}' }});"
                " window.__SLINGUAZZO_BOT = true;"
            )
            install_network_guards(context, live=args.live)
            print(f"🛡️  Firestore: {'LIVE production writes (is_bot=true)' if args.live else 'STUBBED (no production writes)'}")
            page = context.new_page()
            page.on("pageerror", lambda err: page_errors.append(str(err)))
            capture = FirestoreScoreCapture(page)

            audit_hub_and_standalone_shell(page, base_url, page_errors)

            if args.random:
                chosen_key = random.choice(DEFAULT_EXAM_ORDER)
                print(f"\n🎯 [--random] Esame scelto a caso: {chosen_key}")
                EXAMS[chosen_key](page, base_url, capture)
            elif args.exam:
                EXAMS[args.exam](page, base_url, capture)
            else:
                # Run EVERY exam/check and report all failures at the end (not just the first one).
                failures: list[str] = []
                for key in [*DEFAULT_EXAM_ORDER, "settings-rerender", "seby-nombres", "hub-lengths"]:
                    try:
                        EXAMS[key](page, base_url, capture)
                    except Exception as exc:  # noqa: BLE001
                        failures.append(f"{key}: {exc}")
                        print(f"\n❌ [{key}] {exc}")
                if failures:
                    raise AssertionError(f"{len(failures)} esami/check falliti:\n  - " + "\n  - ".join(failures))
                if not args.skip_variability:
                    run_variability_check(page, base_url, runs=10)

            if page_errors:
                raise AssertionError(f"Errori JS (pageerror) rilevati durante l'esecuzione: {page_errors}")

            browser.close()

        elapsed = time.time() - started
        print(f"\n✅ TUTTI I TEST DI INTEGRAZIONE SLINGUAZZO SUPERATI IN {elapsed:.1f}s! (0 pageerrors, 0 spoiler, 0 duplicati)")
        return 0
    except Exception as exc:
        print(f"\n❌ INTEGRATION TEST FALLITO: {exc}", file=sys.stderr)
        return 1
    finally:
        if server is not None:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    sys.exit(main())
