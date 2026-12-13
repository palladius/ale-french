"""EXAM-B follow-ups (#199): german.html breadcrumbs owned by <puffin-header>; UX-16 articles exam in quiz.html."""
import json

from harness import main_guard, run_page

QUIZ_READY = "typeof allVerbs !== 'undefined' && allVerbs.length > 0"

# Expected definite / indefinite article for every object noun in verbs.json.
EXPECTED_DEF = {
    'un-ordinateur': "l'", 'un-tableau': 'le', 'une-table': 'la', 'une-chaise': 'la',
    'une-bibliotheque': 'la', 'une-armoire': "l'", 'un-grimoire': 'le', 'une-poubelle': 'la',
    'une-fenetre': 'la', 'une-porte': 'la', 'un-cartable': 'le', 'une-trousse': 'la',
    'un-crayon': 'le', 'un-stylo': 'le', 'une-regle': 'la', 'une-colle': 'la', 'une-gomme': 'la',
    'des-ciseaux': 'les', 'un-hopital': "l'", 'l-eau': "l'",
}


def _crumb_texts(page):
    return page.eval_on_selector_all('#puffin-breadcrumbs a, #puffin-breadcrumbs .crumb-current',
                                     'els => els.map(e => e.textContent.trim())')


def test_german_breadcrumbs_follow_header_and_uilang():
    ls = {'french_active_user': 'ale', 'puffin_settings_v1': json.dumps({'uiLang': 'en', 'keyboard': True})}
    with run_page('german.html?level=0', ls) as (page, _):
        page.wait_for_selector('#puffin-breadcrumbs .crumb-current')
        crumbs = _crumb_texts(page)
        assert crumbs[0] == 'Slinguazzo', crumbs
        assert crumbs[-1] == 'Explore', crumbs
        page.click('#germanNavTabs [data-nav-level="3"]')
        crumbs = _crumb_texts(page)
        assert crumbs[0] == 'Slinguazzo', crumbs
        assert 'PuffinLingua' not in crumbs, crumbs
        assert crumbs[-1] == 'Plurals', crumbs
        assert 'Nomen' in crumbs, crumbs


def test_german_breadcrumbs_level_switch_from_no_level_url():
    with run_page('german.html', {'french_active_user': 'ale'}) as (page, _):
        page.wait_for_selector('#puffin-breadcrumbs .crumb-current')
        page.click('#germanNavTabs [data-nav-level="1"]')
        crumbs = _crumb_texts(page)
        assert crumbs[0] == 'Slinguazzo', crumbs
        assert crumbs[-2:] == ['Nomen', 'der / die / das'], crumbs


def test_articles_exam_is_about_articles():
    with run_page('quiz.html?cat=objects&focus=articles', {'french_active_user': 'ale'}) as (page, _):
        page.wait_for_function(QUIZ_READY)
        page.get_by_text('Inizia il Quiz!').click()
        page.wait_for_function("document.getElementById('view-quiz').style.display === 'block'")
        assert page.inner_text('#hud-counter').endswith('di 10'), page.inner_text('#hud-counter')
        seen_kinds = set()
        for i in range(10):
            q = page.evaluate('currentQuizState.questions[currentQuizState.currentIndex]')
            opts = page.eval_on_selector_all('.answer-btn .ans-text', 'els => els.map(e => e.textContent.trim())')
            assert q.get('focus') == 'articles', q
            assert set(opts) <= {'le', 'la', "l'", 'les', 'un', 'une', 'des'}, opts
            assert q['answer'] in opts, (q, opts)
            assert len(set(opts)) == len(opts) >= 3, opts
            seen_kinds.add(q['articleKind'])
            if q['articleKind'] == 'def':
                assert q['answer'] == EXPECTED_DEF[q['wordId']], (q['wordId'], q['answer'])
            else:
                assert q['answer'] == q['infinitive'].split(' ')[0], q
            prompt = page.inner_text('#quiz-italian-text')
            assert '___' in prompt, prompt
            fr_part = prompt.split('→')[-1].strip()
            assert fr_part.startswith('___') and q['infinitive'] not in prompt, prompt
            correct = i != 3  # one deliberate wrong answer
            page.evaluate("""(correct) => {
              const q = currentQuizState.questions[currentQuizState.currentIndex];
              const btn = [...document.querySelectorAll('.answer-btn')].find(b => {
                const t = b.querySelector('.ans-text').textContent.trim();
                return correct ? t === q.answer : t !== q.answer;
              });
              btn.click();
            }""", correct)
            page.click('#btn-next')
        page.wait_for_function('window.__submits.length === 1')
        sub = page.evaluate('window.__submits[0]')
        assert sub['extra']['correct'] == 9 and sub['extra']['total'] == 10, sub['extra']
        assert sub['extra']['word_set'] == 'objects-articles', sub['extra']
        assert seen_kinds == {'def', 'indef'}, seen_kinds
        # Audio: only existing MP3s are requested (the noun with its data article).
        srcs = page.evaluate('window.__audioSrcs')
        assert srcs, 'audio must play after answering'


def test_plain_objects_exam_unchanged():
    with run_page('quiz.html?cat=objects', {'french_active_user': 'ale'}) as (page, _):
        page.wait_for_function(QUIZ_READY)
        page.get_by_text('Inizia il Quiz!').click()
        page.wait_for_function("document.getElementById('view-quiz').style.display === 'block'")
        q = page.evaluate('currentQuizState.questions[0]')
        assert q.get('focus') != 'articles'
        opts = page.eval_on_selector_all('.answer-btn .ans-text', 'els => els.map(e => e.textContent.trim())')
        assert q['infinitive'] in opts


if __name__ == '__main__':
    main_guard([
        ('german breadcrumbs = header crumbs + uiLang', test_german_breadcrumbs_follow_header_and_uilang),
        ('german breadcrumbs from bare URL', test_german_breadcrumbs_level_switch_from_no_level_url),
        ('UX-16 articles exam', test_articles_exam_is_about_articles),
        ('objects exam unchanged', test_plain_objects_exam_unchanged),
    ])
