"""EXAM-B regressions for italian.html (LOG-06, LOG-07, LOG-26, T15/UX-03).

Each test drives the real page in Chrome with prod traffic blocked and submitScore stubbed.
"""
from harness import run_page, main_guard

LS = {'french_active_user': 'ale'}


def _install_clock(ctx):
    ctx.clock.install()


def _opts(page):
    return page.eval_on_selector_all('.opt-btn', 'els => els.map(e => e.dataset.opt)')


def _answer(page, expected, wrong_first):
    opts = _opts(page)
    if wrong_first:
        wrong = next(o for o in opts if o != expected)
        page.click(f'.opt-btn[data-opt="{wrong}"]')
    page.click(f'.opt-btn[data-opt="{expected}"]')
    page.clock.fast_forward(1500)


def _verb_expected(page):
    return page.evaluate('window.__italianDebug().verbQuestion.correct')


def _article_expected(page):
    return page.evaluate('window.__italianDebug().articleExpected')


def test_verbs_wrong_then_right_is_not_gold():
    with run_page('italian.html?tab=verbs&mode=exam&tense=presente', LS, before_load=_install_clock) as (page, _):
        page.wait_for_selector('.opt-btn')
        for _ in range(10):
            _answer(page, _verb_expected(page), wrong_first=True)
        page.wait_for_selector('#btnReplayVerbs')
        medal = page.inner_text('.medal-big')
        subs = page.evaluate('window.__submits')
        assert medal != '🥇', f'medal must not be gold after 10 mistakes, got {medal}'
        assert len(subs) == 1, subs
        assert subs[0]['score'] < 1000, subs[0]['score']
        assert subs[0]['extra']['correct'] == 0


def test_articles_wrong_then_right_is_not_gold():
    with run_page('italian.html?tab=articles&amode=def', LS, before_load=_install_clock) as (page, _):
        page.wait_for_selector('.opt-btn')
        for _ in range(10):
            _answer(page, _article_expected(page), wrong_first=True)
        page.wait_for_selector('#btnReplayArticles')
        medal = page.inner_text('.medal-big')
        subs = page.evaluate('window.__submits')
        assert medal != '🥇', medal
        assert len(subs) == 1 and subs[0]['score'] < 1000, subs


def test_completion_rerender_does_not_resubmit():
    with run_page('italian.html?tab=verbs&mode=exam&tense=presente', LS, before_load=_install_clock) as (page, _):
        page.wait_for_selector('.opt-btn')
        for _ in range(10):
            _answer(page, _verb_expected(page), wrong_first=False)
        page.wait_for_selector('#btnReplayVerbs')
        assert page.inner_text('.medal-big') == '🥇'
        page.wait_for_selector('#itNavTabs [data-tab="articles"]')
        for _ in range(3):
            page.click('#itNavTabs [data-tab="articles"]')
            page.click('#itNavTabs [data-tab="verbs"]')
        subs = page.evaluate('window.__submits')
        verb_subs = [s for s in subs if str(s.get('level', '')).startswith('it-verbs')]
        assert len(verb_subs) == 1, f'expected 1 verbs submit, got {len(verb_subs)}'


def test_tense_switch_resets_round_history():
    with run_page('italian.html?tab=verbs&mode=exam&tense=presente', LS, before_load=_install_clock) as (page, _):
        page.wait_for_selector('.opt-btn')
        _answer(page, _verb_expected(page), wrong_first=True)  # pollute round 1
        page.clock.fast_forward(60_000)  # 1 min passes in the abandoned round
        page.click('[data-tense="passatoRemoto"]')
        page.wait_for_selector('.opt-btn')
        for _ in range(10):
            _answer(page, _verb_expected(page), wrong_first=False)
        page.wait_for_selector('#btnReplayVerbs')
        subs = page.evaluate('window.__submits')
        assert len(subs) == 1, subs
        extra = subs[0]['extra']
        assert extra['wrong_answers'] == [], extra['wrong_answers']
        assert len(extra['right_answers']) == 10
        assert subs[0]['durationSec'] < 60, subs[0]['durationSec']


def test_payload_identity_and_bot_flag():
    with run_page('italian.html?tab=articles&amode=plural', LS, before_load=_install_clock) as (page, _):
        page.wait_for_selector('.opt-btn')
        for _ in range(10):
            _answer(page, _article_expected(page), wrong_first=False)
        page.wait_for_selector('#btnReplayArticles')
        sub = page.evaluate('window.__submits')[0]
        assert sub.get('player_id') == 'ale', sub
        assert sub['extra'].get('is_bot') is True, sub['extra']


if __name__ == '__main__':
    main_guard([
        ('LOG-06 verbs wrong→right not gold', test_verbs_wrong_then_right_is_not_gold),
        ('LOG-06 articles wrong→right not gold', test_articles_wrong_then_right_is_not_gold),
        ('LOG-07 no resubmit on re-render', test_completion_rerender_does_not_resubmit),
        ('LOG-26 tense switch resets history', test_tense_switch_resets_round_history),
        ('T15/UX-03 identity + is_bot', test_payload_identity_and_bot_flag),
    ])
