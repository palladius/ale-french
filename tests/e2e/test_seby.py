"""Behavioural regressions for seby.html (EXAM-B: LOG-12, LOG-13, C-11, C-23, T15/UX-03).

Run directly:
  UV_CACHE_DIR=/tmp/uv-cache UV_LINK_MODE=copy UV_INDEX_URL=https://pypi.org/simple \
    PYTHONPATH=tests/e2e uv run --with playwright python3 tests/e2e/test_seby.py
"""
from __future__ import annotations

import os
from urllib.parse import urlparse

from harness import ROOT, main_guard, run_page

LS_SEBY = {'french_active_user': 'seby'}


def _ready(page):
    page.wait_for_function("typeof currentQuestion !== 'undefined' && currentQuestion !== null")


def _click_correct_listen(page):
    """Click the correct big-number option of the listen/count game."""
    num = page.evaluate('currentQuestion.num')
    page.locator('.big-num-opt-btn', has=page.locator(f'.opt-digit:text-is("{num}")')).first.click()


def _audio_files(page):
    out = []
    for src in page.evaluate('window.__audioSrcs'):
        if not src:
            continue
        out.append(urlparse(src).path.lstrip('/'))
    return out


def _force_count_target(page, predicate_js, tries=400):
    """Re-enter the count game until the first question matches predicate_js."""
    for _ in range(tries):
        if page.evaluate(predicate_js):
            return
        page.evaluate("setNumbersSubMode('count')")
    raise AssertionError(f'could not get a count question matching {predicate_js}')


def test_log12_stale_timer_does_not_corrupt_new_submode():
    with run_page('seby.html?cat=nombres&mode=game', local_storage=LS_SEBY) as (page, _):
        _ready(page)
        assert page.evaluate('numbersGameSubMode') == 'listen'
        _click_correct_listen(page)
        # Switch to the spell game while the 1.3 s advance timer is pending.
        page.get_by_role('button', name='Scrivi con le Bolle').click()
        page.wait_for_timeout(1900)
        assert page.evaluate('numbersGameSubMode') == 'spell'
        assert page.locator('#nombres-game-stage .bubble-btn').count() > 0, 'stage no longer shows letter bubbles'
        assert page.locator('#nombres-game-stage .big-num-opt-btn').count() == 0, 'stale listen game rendered'
        assert page.evaluate('currentQuestionIndex') == 0, 'stale timer bumped the new game index'
        assert not page.js_errors, page.js_errors


def test_log12_italian_toggle_does_not_reset_answered_question():
    with run_page('seby.html?cat=nombres&mode=game', local_storage=LS_SEBY) as (page, _):
        _ready(page)
        _click_correct_listen(page)
        page.click('#btn-toggle-italian')
        page.wait_for_timeout(1900)
        assert page.evaluate('currentQuestionIndex') == 1, 'question skipped or not advanced'
        assert page.evaluate('roundScore') == 10


def _play_listen_round(page, wrong_first=False):
    for i in range(5):
        page.wait_for_function(f'currentQuestionIndex === {i} && !questionAnswered && !!document.querySelector(".big-num-opt-btn")')
        if wrong_first and i == 0:
            num = page.evaluate('currentQuestion.num')
            page.locator('.big-num-opt-btn').filter(has_not=page.locator(f'.opt-digit:text-is("{num}")')).first.click()
        _click_correct_listen(page)
    page.wait_for_function('window.__submits.length > 0 && !!document.querySelector("puffin-leaderboard")')


def test_log13_score_is_per_round_with_mode_and_timing():
    with run_page('seby.html?cat=nombres&mode=game', local_storage=LS_SEBY) as (page, _):
        _ready(page)
        _play_listen_round(page, wrong_first=True)
        assert page.evaluate('window.__submits.length') == 1
        page.get_by_role('button', name='Gioca Ancora').click()
        _play_listen_round(page)
        page.wait_for_function('window.__submits.length === 2')
        subs = page.evaluate('window.__submits')
        for s in subs:
            assert s['score'] == 50, f'cumulative score submitted: {s["score"]}'
            assert s['mode'] == 'seby-nombres-listen', s.get('mode')
            assert isinstance(s.get('started_at'), str) and 'T' in s['started_at'], s.get('started_at')
            assert isinstance(s.get('duration_sec'), int) and s['duration_sec'] >= 0, s.get('duration_sec')
            # T15 / UX-03
            assert s['player_id'] == 'seby', s.get('player_id')
            assert s['extra']['is_bot'] is True, s.get('extra')
        assert not page.js_errors, page.js_errors


def test_c23_counting_uses_running_counter():
    with run_page('seby.html?cat=nombres&mode=game', local_storage=LS_SEBY) as (page, _):
        _ready(page)
        page.evaluate("setNumbersSubMode('count')")
        _force_count_target(page, 'targetCroissantsCount >= 5')
        page.evaluate('window.__audioSrcs.length = 0')
        page.locator('#croissant-5').dispatch_event('click')
        assert _audio_files(page)[-1:] == ['audio/un.mp3'], _audio_files(page)
        page.locator('#croissant-5').dispatch_event('click')  # re-tap: must be ignored
        assert len(_audio_files(page)) == 1, _audio_files(page)
        page.locator('#croissant-1').dispatch_event('click')
        assert _audio_files(page)[-1] == 'audio/deux.mp3', _audio_files(page)
        assert page.evaluate('countedCroissants') == 2


def test_c11_singular_croissant_and_only_existing_mp3s():
    with run_page('seby.html?cat=nombres&mode=game', local_storage=LS_SEBY) as (page, _):
        _ready(page)
        page.evaluate("setNumbersSubMode('count')")
        _force_count_target(page, 'targetCroissantsCount === 1')
        page.locator('#croissant-1').dispatch_event('click')
        _click_correct_listen(page)
        fb = page.inner_text('#game-feedback-msg')
        assert 'un croissant !' in fb and 'croissants' not in fb, fb
        # Listen game: answer once so the "bravo" feedback is spoken too.
        page.evaluate("setNumbersSubMode('listen')")
        page.wait_for_timeout(450)
        _click_correct_listen(page)
        page.wait_for_timeout(450)
        files = _audio_files(page)
        assert files, 'no audio requested'
        missing = sorted({f for f in files if not os.path.isfile(os.path.join(ROOT, f))})
        assert not missing, f'phrases without pre-generated MP3 (speechSynthesis fallback): {missing}'


if __name__ == '__main__':
    main_guard([
        ('LOG-12 stale timer vs submode switch', test_log12_stale_timer_does_not_corrupt_new_submode),
        ('LOG-12 italian toggle keeps answered question', test_log12_italian_toggle_does_not_reset_answered_question),
        ('LOG-13 per-round score + mode/timing + T15', test_log13_score_is_per_round_with_mode_and_timing),
        ('C-23 running counter', test_c23_counting_uses_running_counter),
        ('C-11 singular + only existing MP3s', test_c11_singular_croissant_and_only_existing_mp3s),
    ])
