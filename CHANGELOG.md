# Changelog

All notable changes to **Slinguazzo** (`ale-french` / FR · DE · IT) are documented here.

## [2.1.0] - 2026-12-02
### Fixed
- **🇩🇪 Deutsch Level 1 (`der / die / das`) Anti-Cheat Audio Fix:** Rimossa la possibilità di barare ascoltando l'audio prima di rispondere — il pulsante `🔊 Ascolta parola` in `german.html` ora pronuncia **solo il sostantivo** (es. *"Luchs"*) senza rivelare l'articolo (`der` / `die` / `das`). L'articolo completo (`"der Luchs"`) viene pronunciato solo **dopo** aver dato la risposta corretta.

### Added
- **👨‍👩‍👦 Slinguazzo Parents Portal (`parents-portal/`):** Dashboard privata standalone (pronta per Cloud Run + IAP fuori da GitHub Pages, iterabile in locale su `http://localhost:8088`) con:
  - Matrice Bambino × Lingua (`FR` / `DE` / `IT`) con bandiere SVG smussate e avatar Pixar di famiglia.
  - Diagnosi automatica degli esercizi (**Sfida Perfetta — Da Richiedere** vs **Calibrazione Ideale** vs **Test Debole / Troppo Banale**).
  - Tagghini compatti in ordine alfabetico (verde = giusto, rosso = sbagliato con hover sulla risposta corretta, click = filtro parola) e raggruppamento *Sempre sbagliate / Miste / Sempre giuste*.
  - Sinottica esami con versione app (`v1` / `v2.0.7` / `v2.1.0`), dispositivo, durata e link diretto Home.

## [2.0.7] - 2026-11-23
### Added
- Flashcards (`cards.html`) collegate a `PuffinLogin.submitScore()` su Firestore.
- Seby Mode (`v2.0.6`): tab `🎒 Oggetti` in `seby.html`, solo Colori + Oggetti senza verbi per Seby.
