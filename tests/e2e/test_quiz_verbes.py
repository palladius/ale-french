"""Behavioural regressions for quiz.html + verbes.html (EXAM-B / quizverbes slice).

Covers LOG-02, LOG-03, LOG-08, LOG-15, LOG-23, LOG-25, LOG-27, T15 and UX-03.
Run: PYTHONPATH=tests/e2e uv run --with playwright python3 tests/e2e/test_quiz_verbes.py
"""
from __future__ import annotations

import json

from harness import main_guard, run_page

# --------------------------------------------------------------------------- helpers

QUIZ_READY = "typeof allVerbs !== 'undefined' && allVerbs.length > 0"


def quiz_answer(page, correct: bool):
    """Click the correct (or a wrong) option of the current quiz question."""
    page.evaluate(
        """(correct) => {
          const q = currentQuizState.questions[currentQuizState.currentIndex];
          const btns = [...document.querySelectorAll('.answer-btn')];
          const btn = btns.find(b => {
            const t = b.querySelector('.ans-text').textContent.trim();
            return correct ? t === q.infinitive : t !== q.infinitive;
          });
          btn.click();
        }""",
        correct,
    )


def quiz_counter(page) -> str:
    return page.inner_text('#hud-counter')


def quiz_start(page, count_label='5 veloci'):
    page.wait_for_function(QUIZ_READY)
    page.get_by_text(count_label, exact=True).click()
    page.get_by_text('Inizia il Quiz!').click()
    page.wait_for_function("document.getElementById('view-quiz').style.display === 'block'")


def telemetry(page):
    return page.evaluate("JSON.parse(localStorage.getItem('ale_french_telemetry_v1') || '[]')")


VERBES_READY = "typeof quizCurrent !== 'undefined' && quizCurrent && quizCurrent.conj"


def verbes_choice_click(page, correct: bool):
    page.evaluate(
        """(correct) => {
          const target = quizCurrent.conj.full;
          const btns = [...document.querySelectorAll('.quiz-choice-btn')];
          const btn = btns.find(b => {
            const t = b.querySelector('span').textContent.trim();
            return correct ? t === target : t !== target;
          });
          btn.click();
        }""",
        correct,
    )


# --------------------------------------------------------------------------- quiz.html

def test_quiz_resume_after_answer_not_stuck_log02_log27():
    """LOG-02: answer, reload before auto-advance, resume -> game moves on.
    LOG-27: the resumed game keeps the original player (Sebastian) for telemetry."""
    with run_page('quiz.html?cat=objects', local_storage={'french_active_user': 'ale'}) as (page, _):
        page.wait_for_function(QUIZ_READY)
        page.evaluate("selectPlayer('Sebastian 🐻')")
        quiz_start(page)
        quiz_answer(page, True)
        page.reload(wait_until='load')
        page.wait_for_function(QUIZ_READY)
        page.wait_for_function("document.getElementById('resume-banner').style.display === 'flex'")
        page.get_by_text('Riprendi').click()
        # Either we are already on question 2, or Next is visible and works.
        page.wait_for_function(
            "document.getElementById('hud-counter').textContent.includes('Domanda 2')"
            " || document.getElementById('btn-next').style.display === 'inline-flex'",
            timeout=4000,
        )
        if 'Domanda 2' not in quiz_counter(page):
            page.click('#btn-next')
        assert 'Domanda 2' in quiz_counter(page), quiz_counter(page)
        enabled = page.evaluate("[...document.querySelectorAll('.answer-btn')].filter(b => !b.disabled).length")
        assert enabled == 4, enabled
        quiz_answer(page, False)
        last = telemetry(page)[-1]
        assert last['user'] == 'seby', last
        assert not page.js_errors, page.js_errors


def test_quiz_corrupted_history_still_finishes_log03():
    """LOG-03: a broken history key must not block results / submit / history view."""
    ls = {'ale_french_quiz_history': '{bad', 'french_active_user': 'ale'}
    with run_page('quiz.html?cat=objects', local_storage=ls) as (page, _):
        quiz_start(page)
        for i in range(5):
            quiz_answer(page, i != 0)  # one deliberate wrong answer
            page.click('#btn-next')
        page.wait_for_function("document.getElementById('view-results').style.display === 'block'", timeout=4000)
        subs = page.evaluate('window.__submits')
        assert len(subs) == 1, subs
        assert subs[0]['extra']['correct'] == 4, subs[0]
        assert page.evaluate("localStorage.getItem('ale_french_active_quiz')") is None
        hist = page.evaluate("JSON.parse(localStorage.getItem('ale_french_quiz_history'))")
        assert isinstance(hist, list) and len(hist) == 1, hist
        # A history with junk entries must still render.
        page.evaluate("localStorage.setItem('ale_french_quiz_history', JSON.stringify([null, 5, {percentage: 'x'}, ...JSON.parse(localStorage.getItem('ale_french_quiz_history'))]))")
        page.evaluate('openHistoryView()')
        assert page.inner_text('#stat-total-games') == '1', page.inner_text('#stat-total-games')
        assert not page.js_errors, page.js_errors


def test_quiz_start_before_data_log15():
    """LOG-15: an empty pool must not throw; a failed verbs.json shows a message, Start disabled."""
    with run_page('quiz.html') as (page, _):
        page.wait_for_function(QUIZ_READY)
        page.evaluate('allVerbs = []; startQuizSession()')
        assert not page.js_errors, page.js_errors
        assert page.evaluate("document.getElementById('view-quiz').style.display") != 'block'

    def fail_verbs(ctx):
        ctx.route('**/verbs.json', lambda route: route.fulfill(status=500, body='nope'))

    with run_page('quiz.html', before_load=fail_verbs) as (page, _):
        page.wait_for_function("document.getElementById('btn-start-quiz')")
        page.wait_for_function("document.getElementById('quiz-load-error') && document.getElementById('quiz-load-error').style.display !== 'none'", timeout=4000)
        assert page.evaluate("document.getElementById('btn-start-quiz').disabled") is True
        assert not page.js_errors, page.js_errors


def test_quiz_options_unbiased_log23():
    """LOG-23: correct answer must land in slot D ~25% of the time (biased sort gave 18.7%)."""
    with run_page('quiz.html?cat=all') as (page, _):
        page.wait_for_function(QUIZ_READY)
        counts = page.evaluate(
            """() => {
              window.scrollTo = () => {};
              selectedQuestionCount = 15;
              const c = [0, 0, 0, 0];
              for (let i = 0; i < 400; i++) {
                startQuizSession();
                for (const q of currentQuizState.questions) {
                  if (q.options.length === 4) c[q.options.indexOf(q.infinitive)]++;
                }
              }
              return c;
            }"""
        )
        total = sum(counts)
        shares = [c / total for c in counts]
        assert all(0.225 < s < 0.275 for s in shares), (counts, shares)


def test_quiz_submit_attribution_t15_ux03():
    """T15/UX-03: player_id from resolvePlayer(); is_bot from isBotRun(), never from the name."""
    with run_page('quiz.html?cat=objects', local_storage={'french_active_user': 'seby'}) as (page, _):
        quiz_start(page)
        for _ in range(5):
            quiz_answer(page, True)
            page.click('#btn-next')
        page.wait_for_function('window.__submits.length === 1')
        s = page.evaluate('window.__submits[0]')
        assert s.get('player_id') == 'seby', s
        assert s['extra'].get('is_bot') is True, s
    # A human guest named "Robot" is NOT a bot.
    with run_page('quiz.html?cat=objects') as (page, _):
        page.evaluate('window.__SLINGUAZZO_BOT = false')
        page.wait_for_function(QUIZ_READY)
        page.evaluate("selectedPlayer = 'Robot'")
        quiz_start(page)
        for _ in range(5):
            quiz_answer(page, True)
            page.click('#btn-next')
        page.wait_for_function('window.__submits.length === 1')
        s = page.evaluate('window.__submits[0]')
        assert s['extra'].get('is_bot') is False, s
        # LOG-27: a guest is not logged as Ale.
        assert all(r['user'] != 'ale' for r in telemetry(page)), telemetry(page)


# --------------------------------------------------------------------------- verbes.html

def test_verbes_wrong_then_right_not_full_credit_log08():
    """LOG-08: wrong -> right must not count as correct (choice and typing)."""
    with run_page('verbes.html?mode=quiz', local_storage={'french_active_user': 'seby'}) as (page, _):
        page.wait_for_function(VERBES_READY)
        page.evaluate("setVerbExerciseMode('choice'); setQuizLength(5)")
        for i in range(5):
            page.wait_for_function(VERBES_READY)
            idx = page.evaluate('quizQuestionIndex')
            verbes_choice_click(page, False)
            verbes_choice_click(page, True)
            if i < 4:
                page.wait_for_function(f'quizQuestionIndex === {idx + 1}', timeout=4000)
        page.wait_for_function('window.__submits.length === 1', timeout=4000)
        s = page.evaluate('window.__submits[0]')
        assert s['extra']['correct'] == 0 and s['extra']['percentage'] == 0, s
        assert s['extra'].get('is_bot') is True, s
        assert s.get('player_id') == 'seby', s

    with run_page('verbes.html?mode=quiz', local_storage={'french_active_user': 'ale'}) as (page, _):
        page.wait_for_function(VERBES_READY)
        page.evaluate("setVerbExerciseMode('typing'); setQuizLength(5)")
        for i in range(5):
            page.wait_for_function(VERBES_READY)
            target = page.evaluate('quizCurrent.conj.full')
            if i == 0:
                page.fill('#quiz-input-el', 'zzz')
                page.click('#quiz-btn-el')
            page.fill('#quiz-input-el', target)
            page.click('#quiz-btn-el')
            page.click('#quiz-btn-el')  # Prossimo / Fine serie
        page.wait_for_function('window.__submits.length === 1', timeout=4000)
        s = page.evaluate('window.__submits[0]')
        assert s['extra']['correct'] == 4 and s['extra']['total'] == 5, s
        assert s.get('player_id') == 'ale', s


def test_verbes_study_cancels_advance_log25():
    """LOG-25: switching to Studio cancels the pending choice auto-advance."""
    with run_page('verbes.html?mode=quiz', local_storage={'french_active_user': 'seby'}) as (page, _):
        page.wait_for_function(VERBES_READY)
        page.evaluate("setVerbExerciseMode('choice'); setQuizLength(5)")
        page.wait_for_function(VERBES_READY)
        verbes_choice_click(page, True)
        page.evaluate("setMode('study')")
        page.wait_for_timeout(1700)  # > 1300 ms advance timer
        assert page.evaluate('quizQuestionIndex') == 1, page.evaluate('quizQuestionIndex')
        assert page.evaluate('window.__submits.length') == 0


def test_verbes_choice_unbiased_log23():
    """LOG-23: correct option in the last of 3 slots ~33% (biased sort gave 25%)."""
    with run_page('verbes.html?mode=quiz', local_storage={'french_active_user': 'seby'}) as (page, _):
        page.wait_for_function(VERBES_READY)
        counts = page.evaluate(
            """() => {
              const { verb, conj } = quizCurrent;
              const c = [0, 0, 0];
              for (let i = 0; i < 3000; i++) {
                renderQuizChoiceOptions(verb, conj);
                const t = [...document.querySelectorAll('.quiz-choice-btn span:first-child')].map(s => s.textContent.trim());
                c[t.indexOf(conj.full)]++;
              }
              return c;
            }"""
        )
        shares = [c / sum(counts) for c in counts]
        assert all(0.30 < s < 0.367 for s in shares), (counts, shares)


def test_verbes_review_list_is_per_profile_log27():
    """LOG-27: 'Verbi da ripassare' shows only the active profile's errors."""
    recs = [
        {'id': f't{i}', 'timestamp': '2026-01-01T00:00:00Z', 'user': 'seby', 'exercise': 'verb_quiz',
         'target': 'nous sommes', 'userInput': 'x', 'correct': False, 'durationMs': 1000, 'hintsUsed': 0}
        for i in range(4)
    ]
    ls = {'french_active_user': 'ale', 'ale_french_telemetry_v1': json.dumps(recs)}
    with run_page('verbes.html?mode=quiz', local_storage=ls) as (page, _):
        page.wait_for_function(VERBES_READY)
        page.evaluate('toggleQuizHistory(true)')
        html = page.inner_html('#quiz-history-el')
        assert 'nous sommes' not in html, 'Seby errors shown to Ale'
        assert not page.js_errors, page.js_errors


if __name__ == '__main__':
    main_guard([
        ('quiz LOG-02/27 resume', test_quiz_resume_after_answer_not_stuck_log02_log27),
        ('quiz LOG-03 corrupted history', test_quiz_corrupted_history_still_finishes_log03),
        ('quiz LOG-15 start before data', test_quiz_start_before_data_log15),
        ('quiz LOG-23 unbiased options', test_quiz_options_unbiased_log23),
        ('quiz T15/UX-03 attribution', test_quiz_submit_attribution_t15_ux03),
        ('verbes LOG-08 wrong-then-right', test_verbes_wrong_then_right_not_full_credit_log08),
        ('verbes LOG-25 study cancels advance', test_verbes_study_cancels_advance_log25),
        ('verbes LOG-23 unbiased choices', test_verbes_choice_unbiased_log23),
        ('verbes LOG-27 per-profile review', test_verbes_review_list_is_per_profile_log27),
    ])
