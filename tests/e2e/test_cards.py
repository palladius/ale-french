"""Behavioural browser regressions for cards.html (LOG-10, LOG-11, LOG-21, LOG-22, LOG-23, T15, UX-03).

Run: UV_CACHE_DIR=/tmp/uv-cache UV_LINK_MODE=copy UV_INDEX_URL=https://pypi.org/simple \
     PYTHONPATH=tests/e2e uv run --with playwright python3 tests/e2e/test_cards.py
"""
from harness import run_page, main_guard

TWO_CARDS = 'cards.html?ids=un-ordinateur,un-tableau'
ALE = {'french_active_user': 'ale'}


def _ready(page):
    page.wait_for_function("() => typeof filteredVerbs !== 'undefined' && filteredVerbs.length > 0")
    page.evaluate("""() => {
      window.__tele = [];
      window.addEventListener('french-telemetry-logged', (e) => window.__tele.push(e.detail.record));
      try { const d = document.querySelector('dialog[open]'); if (d) d.close(); } catch (e) {}
    }""")


def _set_mode(page, mode):
    page.evaluate("(m) => setSpellingDifficulty(m)", mode)


def _click_correct_choice(page):
    page.evaluate("""() => {
      const verb = filteredVerbs[currentIndex];
      const btn = [...document.querySelectorAll('#card-choice4-el .choice4-btn')]
        .find(b => b.textContent === verb.infinitive);
      btn.click();
    }""")


def _type_word(page):
    """Type the current card's letters as real keydown events (moyen accepts base letters)."""
    letters = page.evaluate("() => currentSlots.map(s => s.baseChar)")
    for ch in letters:
        page.evaluate("(k) => document.dispatchEvent(new KeyboardEvent('keydown', {key: k, bubbles: true}))", ch)


def test_log10_stale_autoflip_does_not_reveal_next_card():
    with run_page(TWO_CARDS, local_storage=ALE) as (page, _):
        _ready(page)
        _set_mode(page, 'choice4')
        _click_correct_choice(page)
        page.wait_for_timeout(50)
        page.evaluate("() => nextCard()")
        page.wait_for_timeout(900)
        flipped = page.evaluate("() => isFlipped")
        assert flipped is False, 'stale 650 ms auto-flip revealed the NEXT card'
        # Staying on the card still auto-flips (feature kept).
        _click_correct_choice(page)
        page.wait_for_timeout(900)
        assert page.evaluate("() => isFlipped") is True, 'auto-flip after a correct choice4 answer must still work'


def test_log11_choice4_success_records_telemetry():
    with run_page(TWO_CARDS, local_storage=ALE) as (page, _):
        _ready(page)
        _set_mode(page, 'choice4')
        _click_correct_choice(page)
        tele = page.evaluate("() => window.__tele")
        assert len(tele) == 1, f'choice4 correct must record exactly 1 telemetry row, got {len(tele)}'
        assert tele[0]['exercise'] == 'card_spelling' and tele[0]['correct'] is True
        assert tele[0]['mode'] == 'choice4'
        assert tele[0]['userInput'] == 'un ordinateur', tele[0]['userInput']


def test_log11_one_submit_per_session_at_deck_end():
    with run_page(TWO_CARDS, local_storage=ALE) as (page, _):
        _ready(page)
        _set_mode(page, 'moyen')
        _type_word(page)
        assert page.evaluate("() => wordCompleted") is True, 'typing the word must complete it'
        mid = page.evaluate("() => window.__submits.length")
        assert mid == 0, f'must not post one leaderboard row per word (got {mid} after word 1 of 2)'
        page.evaluate("() => nextCard()")
        _type_word(page)
        subs = page.evaluate("() => window.__submits")
        assert len(subs) == 1, f'deck end must submit exactly once, got {len(subs)}'
        s = subs[0]
        assert s['score'] == 20, s
        assert s['extra']['words_completed'] == 2, s
        # Re-completing / leaving after the flush must not resubmit an empty session.
        page.evaluate("() => window.dispatchEvent(new Event('pagehide'))")
        assert page.evaluate("() => window.__submits.length") == 1


def test_log11_choice4_session_flushes_on_pagehide():
    with run_page(TWO_CARDS, local_storage=ALE) as (page, _):
        _ready(page)
        _set_mode(page, 'choice4')
        _click_correct_choice(page)
        assert page.evaluate("() => window.__submits.length") == 0
        page.evaluate("() => window.dispatchEvent(new Event('pagehide'))")
        subs = page.evaluate("() => window.__submits")
        assert len(subs) == 1, f'pagehide must flush the session once, got {len(subs)}'
        assert subs[0]['score'] == 10 and subs[0]['mode'] == 'cards_choice4', subs[0]
        page.evaluate("() => window.dispatchEvent(new Event('pagehide'))")
        assert page.evaluate("() => window.__submits.length") == 1, 'second pagehide must not resubmit'


def test_t15_ux03_payload_has_player_and_bot_flag():
    with run_page(TWO_CARDS, local_storage=ALE) as (page, _):
        _ready(page)
        _set_mode(page, 'choice4')
        _click_correct_choice(page)
        page.evaluate("() => window.dispatchEvent(new Event('pagehide'))")
        s = page.evaluate("() => window.__submits[0]")
        assert s.get('player_id') == 'ale', f"player_id must come from the active profile, got {s.get('player_id')!r}"
        assert s['extra'].get('is_bot') is True, 'extra.is_bot must be set from isBotRun()'


def test_log22_oe_ligature_and_leading_article_are_playable():
    with run_page(TWO_CARDS, local_storage=ALE) as (page, _):
        _ready(page)
        _set_mode(page, 'moyen')
        res = page.evaluate("""() => {
          filteredVerbs = [{ id: 'x-oeuf', infinitive: 'un œuf', italian: 'uovo', category: 'objects' },
                           { id: 'x-stylo', infinitive: 'le stylo', italian: 'penna', category: 'objects' },
                           { id: 'x-eau', infinitive: 'l’eau', italian: 'acqua', category: 'objects', gender: 'f' }];
          currentIndex = 0; renderCurrentCard();
          for (const k of ['œ', 'u', 'f']) document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
          const oeuf = wordCompleted;
          nextCard();
          const styloSlots = currentSlots.length;
          const styloTiles = document.querySelectorAll('#card-riddle-el .riddle-tile').length;
          nextCard();
          const eauSlots = currentSlots.map(s => s.targetChar).join('');
          const eauTiles = document.querySelectorAll('#card-riddle-el .riddle-tile').length;
          return { oeuf, styloSlots, styloTiles, eauSlots, eauTiles };
        }""")
        assert res['oeuf'] is True, '"un œuf" must be solvable from the keyboard'
        assert res['styloSlots'] == 5 and res['styloTiles'] == 5, res
        assert res['eauSlots'] == 'eau' and res['eauTiles'] == 3, res


def test_log21_decomposed_accent_from_mobile_input_is_accepted():
    with run_page(TWO_CARDS, local_storage=ALE) as (page, _):
        _ready(page)
        _set_mode(page, 'difficile')
        done = page.evaluate("""() => {
          filteredVerbs = [{ id: 'x-ete', infinitive: 'un été', italian: 'estate', category: 'objects' }];
          currentIndex = 0; renderCurrentCard();
          const inp = document.getElementById('mobile-kbd-input');
          for (const v of ['e\\u0301', 't', 'e\\u0301']) {   // decomposed é from an IME / paste
            inp.value = v;
            inp.dispatchEvent(new Event('input', { bubbles: true }));
          }
          return { done: wordCompleted, typed: typedChars.join('') };
        }""")
        assert done['done'] is True, f'NFD é must count as é in difficile mode, typed={done["typed"]!r}'


def test_log23_letter_bubbles_use_fisher_yates():
    with run_page(TWO_CARDS, local_storage=ALE) as (page, _):
        _ready(page)
        calls = page.evaluate("""() => {
          let n = 0;
          const orig = PuffinGameUtils.shuffle;
          PuffinGameUtils.shuffle = (a, r) => { n++; return orig(a, r); };
          setSpellingDifficulty('facile');
          PuffinGameUtils.shuffle = orig;
          return n;
        }""")
        assert calls >= 1, 'letter bubbles must be shuffled with PuffinGameUtils.shuffle (unbiased Fisher-Yates)'
        assert not page.js_errors, page.js_errors


def test_profile_switch_keeps_session_attribution():
    with run_page(TWO_CARDS, local_storage=ALE) as (page, _):
        _ready(page)
        _set_mode(page, 'choice4')
        _click_correct_choice(page)
        assert page.evaluate("() => window.__submits.length") == 0
        page.evaluate("""() => {
          localStorage.setItem('french_active_user', 'seby');
          window.dispatchEvent(new CustomEvent('french-profile-updated', { detail: { user: 'seby' } }));
        }""")
        subs = page.evaluate("() => window.__submits")
        assert len(subs) == 1, f'profile switch must flush the open session once, got {len(subs)}'
        assert subs[0].get('player_id') == 'ale', f"words played as ale must stay ale's, got {subs[0].get('player_id')!r}"
        page.evaluate("() => window.dispatchEvent(new CustomEvent('puffin-user-changed'))")
        assert page.evaluate("() => window.__submits.length") == 1, 'empty session must not resubmit'


if __name__ == '__main__':
    main_guard([
        ('LOG-10 stale auto-flip', test_log10_stale_autoflip_does_not_reveal_next_card),
        ('LOG-11 choice4 telemetry', test_log11_choice4_success_records_telemetry),
        ('LOG-11 one submit at deck end', test_log11_one_submit_per_session_at_deck_end),
        ('LOG-11 choice4 pagehide flush', test_log11_choice4_session_flushes_on_pagehide),
        ('T15/UX-03 player + is_bot', test_t15_ux03_payload_has_player_and_bot_flag),
        ('LOG-22 œ + le/l’ prefixes', test_log22_oe_ligature_and_leading_article_are_playable),
        ('LOG-21 NFD mobile input', test_log21_decomposed_accent_from_mobile_input_is_accepted),
        ('LOG-23 bubbles shuffle', test_log23_letter_bubbles_use_fisher_yates),
        ('profile switch attribution', test_profile_switch_keeps_session_attribution),
    ])
