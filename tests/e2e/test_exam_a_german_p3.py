"""EXAM-A behavioural regressions for german-p3.html (LOG-01/09/17/18/19, UX-03/04/08/09, T15).

Runs through tests/e2e/harness.py: production traffic is aborted and submitScore is stubbed.
"""
from __future__ import annotations

import json
import re

from harness import run_page, main_guard

EN_SETTINGS = {'puffin_settings_v1': json.dumps({'uiLang': 'en', 'keyboard': True})}
IT_SETTINGS = {'puffin_settings_v1': json.dumps({'uiLang': 'it', 'keyboard': True})}


def hud_correct(page) -> int:
    txt = page.inner_text('#examHudProgress')
    m = re.search(r'(?:Giuste|Right):\s*(\d+)', txt)
    return int(m.group(1)) if m else -1


def hud_total(page) -> int:
    txt = page.inner_text('#examHudProgress')
    m = re.search(r'(\d+)\s*/\s*(\d+)', txt)
    return int(m.group(2)) if m else -1


def solve_order_puzzle(page):
    """Answer the current 'Ordina le sillabe' question correctly using the data module."""
    word = page.get_attribute('#exercisePanel img.ex-img', 'alt')
    syls = page.evaluate(
        "(w) => { const it = (window.GERMAN_P3_DATA.silben.arcWords || []).find(x => x.word === w); return it ? it.syllables : null; }",
        word,
    )
    assert syls, f'no syllables for {word}'
    for syl in syls:
        page.evaluate(
            "(s) => { const b = [...document.querySelectorAll('[data-ord-idx]')].find(x => !x.disabled && x.textContent.trim() === s); if (b) b.click(); }",
            syl,
        )
    return syls


def test_log01_mode_toggle_cannot_rescore():
    with run_page('german-p3.html?tab=silben&mode=exam&standalone=1', local_storage=IT_SETTINGS) as (page, _):
        page.wait_for_selector('#btnSilbenModeOrder')
        for _ in range(3):
            if page.is_enabled('#btnSilbenModeOrder'):
                page.click('#btnSilbenModeOrder')
            page.wait_for_timeout(80)
            if page.query_selector('[data-ord-idx]:not([disabled])'):
                solve_order_puzzle(page)
            page.wait_for_timeout(80)
            toggle = page.query_selector('#btnSilbenModeSlice')
            if toggle and toggle.is_enabled():
                toggle.click()
            page.wait_for_timeout(80)
        correct = hud_correct(page)
        assert correct <= 1, f'one question scored {correct} times (HUD: {page.inner_text("#examHudProgress")})'
        assert not page.js_errors, page.js_errors


def test_log17_exam_next_locked_until_answered():
    with run_page('german-p3.html?tab=silben&mode=exam&standalone=1', local_storage=IT_SETTINGS) as (page, _):
        page.wait_for_selector('#btnNextSilben')
        assert page.is_disabled('#btnNextSilben'), 'exam Next must be disabled before answering'
        page.click('#btnSilbenModeOrder')
        page.wait_for_selector('[data-ord-idx]')
        assert page.is_disabled('#btnNextSilbenOrd'), 'exam Next must stay disabled after a local redraw'
        solve_order_puzzle(page)
        page.wait_for_timeout(60)
        nxt = page.query_selector('#btnNextSilbenOrd')
        assert nxt is None or nxt.is_enabled(), 'Next must unlock once answered'


def test_log17_no_free_three_stars():
    with run_page('german-p3.html?tab=satzarten&mode=play&standalone=1', local_storage=IT_SETTINGS) as (page, _):
        page.wait_for_selector('#btnCompleteStage')
        page.evaluate("document.getElementById('btnCompleteStage').click()")
        prog = page.evaluate("JSON.parse(localStorage.getItem('puffin_de_p3_quest_v1') || '{}')")
        stars = (prog.get('satzarten') or {}).get('stars', 0)
        assert stars < 3, f'"Completa tappa" without playing gave {stars} stars'


def test_ux04_every_hub_exam_has_10_questions():
    tabs = ['silben', 'abc', 'satzarten', 'artikel-cases', 'adjektive', 'rechtschreiben', 'lesetraining']
    with run_page('german-p3.html?tab=silben&mode=exam&standalone=1', local_storage=IT_SETTINGS) as (page, base):
        for tab in tabs:
            page.goto(f'{base}/german-p3.html?tab={tab}&mode=exam&standalone=1')
            page.wait_for_selector('#examHudProgress')
            page.wait_for_timeout(100)
            total = hud_total(page)
            assert total == 10, f'Hub exam {tab} has {total} questions, expected 10'
        # Satzarten exam must not open on the 3-question rule quiz whose Italian gloss gives the answer away
        page.goto(f'{base}/german-p3.html?tab=satzarten&mode=exam&standalone=1')
        page.wait_for_selector('#exercisePanel .ex-instruction')
        txt = page.inner_text('#exercisePanel')
        assert 'Frase interrogativa' not in txt and 'fa una domanda' not in txt, 'answer-giving hint shown in exam'


def _finish_regola(page, wrong_first: bool):
    page.click(".sub-tab-btn[data-sub='1']")
    page.wait_for_selector('[data-gr]')
    if wrong_first:
        page.click("[data-gr='Konsonant']")
    for w in ['Vokal', 'Umlaut', 'Zwielaut']:
        btn = page.query_selector(f"[data-gr='{w}']:not([disabled])")
        if btn:
            btn.click()
    page.wait_for_selector('#roundCompleteCard', timeout=5000)
    return page.inner_text('#roundCompleteCard')


def test_log09_wrong_attempt_counts_in_exam():
    with run_page('german-p3.html?tab=silben&mode=exam&standalone=1', local_storage=IT_SETTINGS) as (page, _):
        card = _finish_regola(page, wrong_first=True)
        assert 'Oro' not in card and '100%' not in card, f'wrong attempt ignored: {card[:160]}'
        sub = page.evaluate('window.__submits[window.__submits.length - 1]')
        assert sub and sub['extra']['correct'] <= sub['extra']['total']
        assert sub['extra']['correct'] < sub['extra']['total'] or sub['extra']['total'] > 1


def test_ux08_ux09_medal_language_and_threshold():
    with run_page('german-p3.html?tab=silben&mode=exam&standalone=1', local_storage=EN_SETTINGS) as (page, _):
        card = _finish_regola(page, wrong_first=False)
        assert 'Gold' in card, card[:200]
        assert not re.search(r'Oro|Argento|Bronzo|punti', card), f'Italian medal text under uiLang=en: {card[:200]}'
    with run_page('german-p3.html?tab=silben&mode=exam&standalone=1', local_storage=IT_SETTINGS) as (page, _):
        card = _finish_regola(page, wrong_first=True)
        assert 'Bronzo' not in card, f'0% must not earn Bronze: {card[:200]}'


def test_ux03_t15_payload_player_and_bot_flag():
    ls = dict(IT_SETTINGS)
    ls['french_active_user'] = 'ale'
    with run_page('german-p3.html?tab=silben&mode=exam&standalone=1', local_storage=ls) as (page, _):
        page.evaluate('window.__SLINGUAZZO_BOT = false')
        _finish_regola(page, wrong_first=False)
        sub = page.evaluate('window.__submits[window.__submits.length - 1]')
        assert sub, 'no submission'
        assert sub.get('player_id') == 'ale', f"player_id={sub.get('player_id')!r}"
        assert sub['extra'].get('is_bot') is False, sub['extra']
    with run_page('german-p3.html?tab=silben&mode=exam&standalone=1&bot=1', local_storage=ls) as (page, _):
        _finish_regola(page, wrong_first=False)
        sub = page.evaluate('window.__submits[window.__submits.length - 1]')
        assert sub['extra'].get('is_bot') is True


def test_log18_syllable_order_is_shuffled():
    seen_non_rotation = False
    checked = 0
    with run_page('german-p3.html?tab=silben&mode=play&standalone=1', local_storage=IT_SETTINGS) as (page, _):
        page.wait_for_selector('#btnSilbenModeOrder')
        page.click('#btnSilbenModeOrder')
        for _ in range(10):
            page.wait_for_selector('[data-ord-idx]')
            word = page.get_attribute('#exercisePanel img.ex-img', 'alt')
            syls = page.evaluate(
                "(w) => ((window.GERMAN_P3_DATA.silben.arcWords || []).find(x => x.word === w) || {}).syllables || []",
                word,
            )
            tiles = page.eval_on_selector_all('[data-ord-idx]', 'els => els.map(e => e.textContent.trim())')
            if len(syls) >= 3 and len(set(syls)) == len(syls):
                checked += 1
                rotation = syls[1:] + syls[:1]
                assert tiles != syls, f'tiles already in order for {word}'
                if tiles != rotation:
                    seen_non_rotation = True
            page.click('#btnNextSilbenOrd')
            page.wait_for_timeout(40)
    assert checked >= 2, 'not enough 3+ syllable words sampled'
    assert seen_non_rotation, 'syllable tiles are always the same left rotation (predictable)'


def test_log19_stale_tap_selection_does_not_swap_next_group():
    with run_page('german-p3.html?tab=abc&mode=play&standalone=1', local_storage=IT_SETTINGS) as (page, _):
        page.wait_for_selector(".sub-tab-btn[data-sub='2']")
        page.click(".sub-tab-btn[data-sub='2']")
        page.wait_for_selector('.portrait-card')
        page.click('.portrait-card >> nth=2')  # tap-to-select
        page.click('#btnNextAbcGroup')
        page.wait_for_selector('.portrait-card')
        before = page.eval_on_selector_all('.portrait-card', 'els => els.map(e => e.dataset.word)')
        page.click('.portrait-card >> nth=0')  # first tap on the new group
        page.wait_for_timeout(60)
        after = page.eval_on_selector_all('.portrait-card', 'els => els.map(e => e.dataset.word)')
        assert before == after, f'stale selection swapped cards: {before} -> {after}'


if __name__ == '__main__':
    main_guard([
        ('LOG-01 mode toggle cannot re-score', test_log01_mode_toggle_cannot_rescore),
        ('LOG-17 exam Next locked until answered', test_log17_exam_next_locked_until_answered),
        ('LOG-17 no free 3 stars', test_log17_no_free_three_stars),
        ('UX-04 every Hub exam = 10 questions', test_ux04_every_hub_exam_has_10_questions),
        ('LOG-09 wrong attempt counts', test_log09_wrong_attempt_counts_in_exam),
        ('UX-08/09 medal language + Bronze threshold', test_ux08_ux09_medal_language_and_threshold),
        ('UX-03/T15 payload player + is_bot', test_ux03_t15_payload_player_and_bot_flag),
        ('LOG-18 syllable order shuffled', test_log18_syllable_order_is_shuffled),
        ('LOG-19 stale tap selection', test_log19_stale_tap_selection_does_not_swap_next_group),
    ])
