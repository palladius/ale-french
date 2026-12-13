"""EXAM-B regressions for german.html (LOG-05, LOG-20, LOG-21 UI path, T15/UX-03)."""
from harness import run_page, main_guard

LS = {'french_active_user': 'ale'}


def _install_clock(ctx):
    ctx.clock.install()


def _start_l5(page):
    page.wait_for_selector('#btnStartExamNow')
    page.click('#btnStartExamNow')
    page.wait_for_selector('#typingInput')


def _type_correct(page):
    d = page.evaluate('window.__germanDebug()')
    word = d['noun']['plural'] if d['l5Mode'] == 'plural' else d['noun']['singular']
    page.fill('#typingInput', word)
    page.press('#typingInput', 'Enter')


def test_skip_after_correct_on_last_question_submits_once():
    with run_page('german.html?level=5', LS, before_load=_install_clock) as (page, _):
        _start_l5(page)
        for i in range(10):
            _type_correct(page)
            if i == 9:
                page.click('#btnSkipL5')  # within the 1050 ms auto-advance window
            page.clock.fast_forward(1500)
        page.clock.fast_forward(3000)
        subs = page.evaluate('window.__submits')
        assert len(subs) == 1, f'expected exactly 1 submit, got {len(subs)}'
        assert subs[0]['extra']['correct'] == 10, subs[0]['extra']
        assert subs[0]['extra']['is_bot'] is True
        assert subs[0].get('player_id') == 'ale', subs[0]


def test_skip_after_correct_mid_exam_counts_once():
    with run_page('german.html?level=5', LS, before_load=_install_clock) as (page, _):
        _start_l5(page)
        _type_correct(page)
        page.click('#btnSkipL5')
        page.clock.fast_forward(1500)
        ex = page.evaluate('window.__germanDebug().exam')
        assert ex['answered'] == 1, ex
        assert ex['firstTryCorrect'] == 1, ex
        assert ex['mistakes'] == [], ex['mistakes']


def test_umlaut_pad_inserts_at_caret_zero():
    with run_page('german.html?level=5', LS) as (page, _):
        _start_l5(page)
        page.fill('#typingInput', 'pfel')
        page.evaluate("() => { const i = document.getElementById('typingInput'); i.focus(); i.setSelectionRange(0, 0); }")
        page.click('.umlaut-key[data-ch="Ä"]')
        val = page.input_value('#typingInput')
        assert val == 'Äpfel', val


def test_filter_change_mid_exam_cancels_pending_advance():
    with run_page('german.html?level=5', LS, before_load=_install_clock) as (page, _):
        _start_l5(page)
        _type_correct(page)
        page.evaluate("document.querySelector('#worksheetFilters .rail-chip[data-filter=\"1\"]').click()")
        page.clock.fast_forward(2000)
        d = page.evaluate('window.__germanDebug()')
        assert d['qIndex'] == 0, d['qIndex']
        assert d['exam']['answered'] == 0, d['exam']


def test_decomposed_umlaut_input_is_accepted():
    with run_page('german.html?level=5', LS) as (page, _):
        _start_l5(page)
        import unicodedata
        for _ in range(30):
            d = page.evaluate('window.__germanDebug()')
            word = d['noun']['plural'] if d['l5Mode'] == 'plural' else d['noun']['singular']
            nfd = unicodedata.normalize('NFD', word)
            if nfd != word:
                break
            page.click('#btnSkipL5')  # move on without scoring
        else:
            raise AssertionError('no umlaut noun found in 30 questions')
        page.fill('#typingInput', nfd)
        page.press('#typingInput', 'Enter')
        fb = page.inner_text('#fbL5')
        assert 'Perfetto' in fb, fb


if __name__ == '__main__':
    main_guard([
        ('LOG-05 skip after last correct submits once', test_skip_after_correct_on_last_question_submits_once),
        ('LOG-05 skip after correct counts once', test_skip_after_correct_mid_exam_counts_once),
        ('LOG-20 umlaut caret 0', test_umlaut_pad_inserts_at_caret_zero),
        ('LOG-20 filter change cancels advance', test_filter_change_mid_exam_cancels_pending_advance),
        ('LOG-21 NFD umlaut accepted', test_decomposed_umlaut_input_is_accepted),
    ])
