"""EXAM-A behavioural regressions for p3-cross, liste-courses, english and mots-caches.

LOG-04, LOG-16/UX-01, LOG-17, LOG-24, UX-03/T15, UX-08/09, C-01, T10.
Runs through tests/e2e/harness.py (production traffic aborted, submitScore stubbed).
"""
from __future__ import annotations

import json
import re

from harness import run_page, main_guard

IT = {'puffin_settings_v1': json.dumps({'uiLang': 'it', 'keyboard': True})}
EN = {'puffin_settings_v1': json.dumps({'uiLang': 'en', 'keyboard': True})}

SETTINGS_CHANGED = "window.dispatchEvent(new CustomEvent('puffin-settings-changed', { detail: { uiLang: 'en' } }))"


def hud_correct(page, sel='#examHudProgress') -> int:
    m = re.search(r'✅\s*(?:Giuste:\s*|Correct:\s*)?(\d+)', page.inner_text(sel))
    return int(m.group(1)) if m else -1


# ---------------- p3-cross ----------------

def p3_answer_punct(page, lang):
    stem = page.inner_text('#stageContent .word-big').replace('___', '').strip().rstrip('\u202f').strip()
    punct = page.evaluate(
        "([lang, stem]) => { const it = (window.P3_CROSS_DATA.PUNTEGGIATURA[lang] || []).find(s => s.stem.trim() === stem); return it ? it.punctuation : null; }",
        [lang, stem],
    )
    assert punct, f'no item for stem {stem!r}'
    btn = page.query_selector(f"[data-pun='{punct}']:not([disabled])")
    if btn:
        btn.click()
    return punct


def test_p3cross_settings_change_cannot_rescore():
    with run_page('p3-cross.html?lang=it&tab=punteggiatura&mode=exam', local_storage=IT) as (page, _):
        page.wait_for_selector('[data-pun]')
        punct = p3_answer_punct(page, 'it')
        page.wait_for_timeout(50)
        page.evaluate(SETTINGS_CHANGED)
        page.wait_for_timeout(50)
        again = page.query_selector(f"[data-pun='{punct}']:not([disabled])")
        if again:
            again.click()
        page.wait_for_timeout(50)
        assert hud_correct(page) <= 1, f'question re-scored after settings change: {page.inner_text("#examHudProgress")}'


def test_p3cross_exam_next_locked():
    with run_page('p3-cross.html?lang=it&tab=punteggiatura&mode=exam', local_storage=IT) as (page, _):
        page.wait_for_selector('#btnNextPun')
        assert page.is_disabled('#btnNextPun'), 'exam Next must be disabled before answering'
        p3_answer_punct(page, 'it')
        page.wait_for_timeout(50)
        assert page.is_enabled('#btnNextPun')


def _finish_p3_punct(page, lang, mode):
    for _ in range(40):
        if page.query_selector('#roundCompleteCard'):
            break
        page.wait_for_selector('[data-pun], #roundCompleteCard')
        if page.query_selector('#roundCompleteCard'):
            break
        p3_answer_punct(page, lang)
        page.wait_for_timeout(30)
        page.click('#btnNextPun')
        page.wait_for_timeout(30)
    page.wait_for_selector('#roundCompleteCard')
    return page.inner_text('#roundCompleteCard')


def test_p3cross_medals_i18n_and_play_has_no_medal():
    with run_page('p3-cross.html?lang=it&tab=punteggiatura&mode=exam', local_storage=EN) as (page, _):
        card = _finish_p3_punct(page, 'it', 'exam')
        assert 'Gold' in card, card[:200]
        assert not re.search(r'Oro|Argento|Bronzo|Hub IT', card), f'mixed language: {card[:200]}'
        sub = page.evaluate('window.__submits[window.__submits.length - 1]')
        assert sub['extra']['correct'] <= sub['extra']['total']
    with run_page('p3-cross.html?lang=it&tab=punteggiatura&mode=play', local_storage=IT) as (page, _):
        card = _finish_p3_punct(page, 'it', 'play')
        assert not re.search(r'Oro|Argento|Bronzo|🥇|🥈|🥉', card), f'medal shown in practice: {card[:200]}'


def test_c01_also_valid_never_offered_as_wrong_choice():
    offenders = []
    with run_page('p3-cross.html?lang=it&tab=contrari&mode=play', local_storage=IT) as (page, base):
        for lang in ('it', 'fr', 'en'):
            for _ in range(4):
                page.goto(f'{base}/p3-cross.html?lang={lang}&tab=contrari&mode=play')
                for _q in range(20):
                    if page.query_selector('#roundCompleteCard'):
                        break
                    page.wait_for_selector('[data-opp]')
                    word = page.inner_text('#stageContent .word-big').split('↔')[0].strip()
                    item = page.evaluate(
                        "([lang, w]) => (window.P3_CROSS_DATA.CONTRARI[lang] || []).find(p => p.word === w) || null",
                        [lang, word],
                    )
                    choices = page.eval_on_selector_all('[data-opp]', 'els => els.map(e => e.dataset.opp)')
                    also = (item or {}).get('alsoValid') or []
                    bad = [c for c in choices if c in also]
                    if bad:
                        offenders.append((lang, word, bad))
                    # pick an alsoValid answer if present, else the main one → must be accepted
                    page.click(f"[data-opp='{item['opposite']}']")
                    page.wait_for_timeout(20)
                    page.click('#btnNextOpp')
    assert not offenders, f'equally valid opposites offered as wrong choices: {offenders[:5]}'


def test_t10_contrari_hint_checks_the_answer():
    with run_page('p3-cross.html?lang=fr&tab=contrari&mode=play', local_storage=IT) as (page, base):
        found = False
        for _ in range(6):
            page.goto(f'{base}/p3-cross.html?lang=fr&tab=contrari&mode=play')
            for _q in range(20):
                if page.query_selector('#roundCompleteCard'):
                    break
                page.wait_for_selector('[data-opp]')
                word = page.inner_text('#stageContent .word-big').split('↔')[0].strip()
                if word in ('grand', 'fort'):
                    item = page.evaluate("(w) => window.P3_CROSS_DATA.CONTRARI.fr.find(p => p.word === w)", word)
                    pill = page.inner_text('#promptHintPill').strip()
                    assert pill == item['it'].strip(), f'{word}: hint fell back to {pill!r} instead of Italian {item["it"]!r}'
                    found = True
                    break
                page.click('#btnNextOpp')
            if found:
                break
        assert found, 'never reached grand/fort'


# ---------------- liste-courses ----------------

def lc_fill_current(page, lang):
    """Type the correct missing letters of the current word (reconstructed from the slots)."""
    pattern = page.evaluate(
        """() => [...document.querySelectorAll('#wordSlotsRow > *')].map(el =>
             el.classList.contains('slot-space') ? ' ' : (el.tagName === 'INPUT' ? '\\u0000' : el.textContent)).join('')"""
    )
    full = page.evaluate(
        """([lang, pat]) => {
             const ws = window.LISTE_COURSES_DATA ? window.LISTE_COURSES_DATA.getWordsByLang(lang) : [];
             const hit = ws.find(w => w.full.length === pat.length && [...w.full].every((ch, i) => pat[i] === '\\u0000' || pat[i] === ch));
             return hit ? hit.full : null; }""",
        [lang, pattern],
    )
    assert full, f'no word for pattern {pattern!r}'
    idxs = page.eval_on_selector_all('.blank-input', 'els => els.map(e => Number(e.dataset.charIdx))')
    for k, ci in enumerate(idxs):
        inp = page.query_selector(f'.blank-input[data-blank-pos="{k}"]')
        if inp and inp.is_enabled():
            inp.fill(full[ci])
            inp.dispatch_event('input')
    return full


def test_liste_settings_change_cannot_rescore():
    with run_page('liste-courses.html?lang=fr&mode=exam', local_storage=IT) as (page, _):
        page.wait_for_selector('.blank-input')
        lc_fill_current(page, 'fr')
        page.wait_for_timeout(60)
        page.evaluate(SETTINGS_CHANGED)
        page.wait_for_timeout(60)
        if page.query_selector('.blank-input:not([disabled])'):
            lc_fill_current(page, 'fr')
            page.wait_for_timeout(60)
        assert hud_correct(page) <= 1, f'question re-scored after settings change: {page.inner_text("#examHudProgress")}'


def test_liste_exam_next_locked():
    with run_page('liste-courses.html?lang=fr&mode=exam', local_storage=IT) as (page, _):
        page.wait_for_selector('#btnNext')
        assert page.is_disabled('#btnNext'), 'exam Next must be disabled before answering'


def test_log24_completion_link_keeps_language():
    with run_page('liste-courses.html?lang=de&mode=play', local_storage=IT) as (page, _):
        for _ in range(60):
            if page.query_selector('#roundCompleteCard'):
                break
            page.click('#btnNext')
            page.wait_for_timeout(15)
        page.wait_for_selector('#roundCompleteCard')
        hrefs = page.eval_on_selector_all('#roundCompleteCard a', 'els => els.map(a => a.getAttribute("href"))')
        assert hrefs and all('lang=de' in h for h in hrefs), f'completion links: {hrefs}'
        card = page.inner_text('#roundCompleteCard')
        assert not re.search(r'🥇|🥈|🥉', card), 'medal shown in practice'


# ---------------- english ----------------

def en_answer(page):
    text = page.inner_text('#sentenceBox')
    ans = page.evaluate(
        """(t) => { const norm = s => s.replace(/\\s+/g, ' ').trim();
             const it = (window.ENGLISH_DATA.SENTENCES || []).find(s => norm(s.before + '___' + s.after) === norm(t));
             return it ? String(it.answer).toLowerCase() : null; }""",
        text,
    )
    assert ans, f'no sentence for {text!r}'
    page.click(f'[data-choice="{ans}"]')


def test_english_exam_next_locked_and_italian_card():
    with run_page('english.html?mode=exam', local_storage=IT) as (page, _):
        page.wait_for_selector('#btnNextEn')
        assert page.is_disabled('#btnNextEn'), 'exam Next must be disabled before answering'
        for _ in range(12):
            if page.query_selector('#roundCompleteCard'):
                break
            en_answer(page)
            page.wait_for_timeout(30)
            page.click('#btnNextEn')
            page.wait_for_timeout(30)
        page.wait_for_selector('#roundCompleteCard')
        card = page.inner_text('#roundCompleteCard')
        assert 'Oro' in card and 'Gold' not in card, f'medal not in uiLang=it: {card[:200]}'


# ---------------- mots-caches ----------------

def mc_solve_all(page):
    dbg = page.evaluate('window.__MOTS_CACHES_DEBUG')
    box = page.query_selector('#mcGrid').bounding_box()
    cw = box['width'] / dbg['size']
    for p in dbg['placements']:
        s, e = p['start'], p['end']
        page.mouse.move(box['x'] + (s['c'] + .5) * cw, box['y'] + (s['r'] + .5) * cw)
        page.mouse.down()
        page.mouse.move(box['x'] + (e['c'] + .5) * cw, box['y'] + (e['r'] + .5) * cw, steps=4)
        page.mouse.up()
        page.wait_for_timeout(30)
    return dbg


def test_log04_new_grid_race_keeps_real_score():
    ls = dict(IT)
    ls['french_active_user'] = 'seby'
    with run_page('mots-caches.html?lang=fr&pack=fr-mix&size=8&mode=exam', local_storage=ls) as (page, _):
        page.wait_for_function('window.__MOTS_CACHES_DEBUG && window.__MOTS_CACHES_DEBUG.placements.length > 0')
        page.evaluate('window.__SLINGUAZZO_BOT = false')
        dbg = mc_solve_all(page)
        page.click('#btnNewGrid')
        page.wait_for_timeout(700)
        subs = page.evaluate('window.__submits')
        assert len(subs) == 1, f'expected exactly 1 submission, got {len(subs)}: {subs}'
        ex = subs[0]['extra']
        assert ex['correct'] == ex['total'] == len(dbg['placements']), ex
        assert subs[0]['score'] > 0
        assert subs[0].get('player_id') == 'seby', subs[0].get('player_id')
        assert ex.get('is_bot') is False
        visible = page.evaluate("document.getElementById('roundCompleteCard').classList.contains('visible')")
        assert not visible, 'victory card shown on the fresh, unsolved grid'


if __name__ == '__main__':
    main_guard([
        ('p3-cross UX-01 settings change cannot re-score', test_p3cross_settings_change_cannot_rescore),
        ('p3-cross LOG-17 exam Next locked', test_p3cross_exam_next_locked),
        ('p3-cross UX-08/09 medals i18n + none in play', test_p3cross_medals_i18n_and_play_has_no_medal),
        ('p3-cross C-01 alsoValid never a wrong choice', test_c01_also_valid_never_offered_as_wrong_choice),
        ('p3-cross T10 hint checks the answer', test_t10_contrari_hint_checks_the_answer),
        ('liste UX-01 settings change cannot re-score', test_liste_settings_change_cannot_rescore),
        ('liste LOG-17 exam Next locked', test_liste_exam_next_locked),
        ('liste LOG-24 completion link keeps language', test_log24_completion_link_keeps_language),
        ('english LOG-17 + UX-08 Italian card', test_english_exam_next_locked_and_italian_card),
        ('mots-caches LOG-04 race + UX-03/T15', test_log04_new_grid_race_keeps_real_score),
    ])
