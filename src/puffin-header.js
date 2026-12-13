// src/puffin-header.js — Single Source of Truth for PuffinLingua Header, Slider, Nav & Breadcrumbs
(function () {
  const ICONS = {
    home: '<svg class="nav-svg-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
    verbes: '<svg class="nav-svg-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
    cards: '<svg class="nav-svg-icon" viewBox="0 0 24 24" aria-hidden="true"><rect width="14" height="18" x="5" y="3" rx="2"/><path d="M9 7h6"/><path d="M9 11h6"/></svg>',
    grid: '<svg class="nav-svg-icon" viewBox="0 0 24 24" aria-hidden="true"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>',
    quiz: '<svg class="nav-svg-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>',
    seby: '<svg class="nav-svg-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M6 20a6 6 0 0 1 12 0"/></svg>',
    explore: '<svg class="nav-svg-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    articles: '<svg class="nav-svg-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 2 7l10 5 10-5-10-5Z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/></svg>',
    categories: '<svg class="nav-svg-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
    plurals: '<svg class="nav-svg-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="11" r="3.5"/><path d="M3 21a6 6 0 0 1 12 0"/><circle cx="16.5" cy="6.5" r="3"/><path d="M16.5 11.5a5 5 0 0 1 5 5"/></svg>',
    sounds: '<svg class="nav-svg-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    keyboard: '<svg class="nav-svg-icon" viewBox="0 0 24 24" aria-hidden="true"><rect width="20" height="14" x="2" y="5" rx="2"/><path d="M6 9h.01"/><path d="M10 9h.01"/><path d="M14 9h.01"/><path d="M18 9h.01"/><path d="M8 13h.01"/><path d="M12 13h.01"/><path d="M16 13h.01"/><path d="M7 16h10"/></svg>',
    quest: '<svg class="nav-svg-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>'
  };

  function detectLangFromLocation(pathname, search, explicitLang) {
    const p = String(pathname || '');
    const qs = new URLSearchParams(String(search || ''));
    const qLang = qs.get('lang');
    const isMultiLangPage = p.endsWith('mots-caches.html') || p.endsWith('liste-courses.html') || p.endsWith('p3-cross.html');
    if (isMultiLangPage && qLang && ['fr', 'de', 'it', 'en'].includes(qLang)) return qLang;
    if (explicitLang && ['fr', 'de', 'it', 'en'].includes(explicitLang)) return explicitLang;
    const isHome = p === '/' || p.endsWith('/index.html') || p === 'index.html' || p.endsWith('/ale-french') || p.endsWith('/ale-french/');
    if (isHome) {
      if (qLang === 'de') return 'de';
      if (qLang === 'it') return 'it';
      if (qLang === 'en') return 'en';
      return 'fr';
    }
    if (p.endsWith('german.html') || p.endsWith('german-p3.html') || p.includes('/german/') || p.includes('/l/de') || p.includes('/lang/de')) return 'de';
    if (p.endsWith('italian.html') || p.includes('/italian/') || p.includes('/l/it') || p.includes('/lang/it')) return 'it';
    if (p.endsWith('english.html') || p.includes('/english/') || p.includes('/l/en') || p.includes('/lang/en')) return 'en';
    return 'fr';
  }

  function buildSliderHTML(activeLang) {
    return `
      <div id="lang-slider-control" class="lang-slider is-${activeLang}" role="group" aria-label="Scegli lingua: Francese, Tedesco, Italiano o Inglese">
        <span class="lang-slider-thumb" aria-hidden="true"></span>
        <button type="button" class="lang-slider-btn ${activeLang === 'fr' ? 'active' : ''}" data-lang="fr" title="Francese 🇫🇷">
          <span class="lang-slider-flag">🇫🇷</span><span>FR</span>
        </button>
        <button type="button" class="lang-slider-btn ${activeLang === 'de' ? 'active' : ''}" data-lang="de" title="Tedesco 🇩🇪">
          <span class="lang-slider-flag">🇩🇪</span><span>DE</span>
        </button>
        <button type="button" class="lang-slider-btn ${activeLang === 'it' ? 'active' : ''}" data-lang="it" title="Italiano 🇮🇹">
          <span class="lang-slider-flag">🇮🇹</span><span>IT</span>
        </button>
        <button type="button" class="lang-slider-btn ${activeLang === 'en' ? 'active' : ''}" data-lang="en" title="English 🇬🇧">
          <span class="lang-slider-flag">🇬🇧</span><span>EN</span>
        </button>
      </div>
    `;
  }

  // UX-17: nav labels in both reading languages (data-label-it / data-label-en) so the header can relabel in place.
  const NAV_LABEL_EN = {
    'Home': 'Home', 'Coniugazioni': 'Conjugations', 'Coniug.': 'Conjug.', 'Flashcards': 'Flashcards',
    'Griglia 4x4': '4x4 Grid', 'Griglia': 'Grid', 'Quiz Ale': 'Ale Quiz', 'Quiz': 'Quiz',
    'Spazio Seby': 'Seby Space', 'Seby': 'Seby', 'Esplora': 'Explore', 'der/die/das': 'der/die/das',
    'Categorie': 'Categories', 'Plurali': 'Plurals', 'Laute': 'Sounds', 'Tastiera': 'Keyboard',
    'Verbi IT': 'IT Verbs', 'Articoli IT': 'IT Articles', 'Verbi': 'Verbs', 'Articoli': 'Articles',
    "There · They're · Their": "There · They're · Their"
  };
  function navLabel(it, uiLang) {
    return uiLang === 'en' ? (NAV_LABEL_EN[it] || it) : it;
  }
  function escAttr(v) {
    return String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  }

  // One nav tab (anchor or in-page button). Keyboard-only tabs carry data-requires-keyboard and are `hidden`
  // when the device has no physical keyboard (UX-06); the CSS rule `.nav-tab[hidden]` really hides them.
  function navTabHTML(t, opts) {
    const ui = opts.uiLang === 'en' ? 'en' : 'it';
    const cls = ['nav-tab'];
    if (t.isHome) cls.push('nav-tab-home');
    if (t.active) cls.push('active');
    if (t.extraClass) cls.push(t.extraClass);
    const attrs = [`class="${cls.join(' ')}"`, `data-label-it="${escAttr(t.label)}"`, `data-label-en="${escAttr(NAV_LABEL_EN[t.label] || t.label)}"`];
    if (t.kbd) {
      attrs.push('data-requires-keyboard="1"');
      if (opts.keyboard === false) attrs.push('hidden');
    }
    if (t.isHome) attrs.push('aria-label="Home"', 'title="Home"');
    const span = t.isHome ? `<span class="home-label">${navLabel(t.label, ui)}</span>` : `<span>${navLabel(t.label, ui)}</span>`;
    if (t.href) return `<a href="${t.href}" ${attrs.join(' ')}>${t.icon}${span}</a>`;
    const data = Object.entries(t.data || {}).map(([k, v]) => `data-${k}="${escAttr(v)}"`).join(' ');
    return `<button type="button" ${attrs.join(' ')} ${data}>${t.icon}${span}</button>`;
  }

  function buildNavTabsHTML(lang, activePage, mode, opts = {}) {
    const o = { keyboard: opts.keyboard !== false, uiLang: opts.uiLang === 'en' ? 'en' : 'it' };
    const render = (id, items) => `<div class="nav-tabs" id="${id}">${items.map((t) => navTabHTML(t, o)).join('')}</div>`;
    const home = (lg) => ({ href: `index.html?lang=${lg}`, label: 'Home', icon: ICONS.home, isHome: true });

    if (mode === 'hero') {
      const heroLinks = {
        fr: [
          { href: 'verbes.html', label: 'Coniugazioni', icon: ICONS.verbes },
          { href: 'cards.html', label: 'Flashcards', icon: ICONS.cards },
          { href: 'grid.html', label: 'Griglia 4x4', icon: ICONS.grid },
          { href: 'quiz.html', label: 'Quiz Ale', icon: ICONS.quiz },
          { href: 'seby.html', label: 'Spazio Seby', icon: ICONS.seby }
        ],
        de: [
          { href: 'german.html?level=0', label: 'Esplora', icon: ICONS.explore },
          { href: 'german.html?level=1', label: 'der/die/das', icon: ICONS.articles },
          { href: 'german.html?level=2', label: 'Categorie', icon: ICONS.categories },
          { href: 'german.html?level=3', label: 'Plurali', icon: ICONS.plurals },
          { href: 'german.html?level=4', label: 'Laute', icon: ICONS.sounds },
          { href: 'german.html?level=5', label: 'Tastiera', icon: ICONS.keyboard, kbd: true }
        ],
        it: [
          { href: 'italian.html?tab=verbs', label: 'Verbi IT', icon: ICONS.verbes },
          { href: 'italian.html?tab=articles', label: 'Articoli IT', icon: ICONS.articles }
        ],
        en: [
          { href: 'english.html', label: "There · They're · Their", icon: ICONS.verbes }
        ]
      };
      return render('homeNavTabs', heroLinks[lang] || heroLinks.fr);
    }

    if (lang === 'de') {
      const levels = [
        { lvl: '0', label: 'Esplora', icon: ICONS.explore },
        { lvl: '1', label: 'der/die/das', icon: ICONS.articles },
        { lvl: '2', label: 'Categorie', icon: ICONS.categories },
        { lvl: '3', label: 'Plurali', icon: ICONS.plurals },
        { lvl: '4', label: 'Laute', icon: ICONS.sounds },
        { lvl: '5', label: 'Tastiera', icon: ICONS.keyboard, kbd: true }
      ];
      // UX-05: in-page level buttons only exist on german.html; every other DE page gets real links.
      const onGerman = activePage === 'german.html';
      return render('germanNavTabs', [home('de'), ...levels.map((l, idx) => (onGerman
        ? { label: l.label, icon: l.icon, kbd: l.kbd, active: idx === 0, data: { 'nav-level': l.lvl } }
        : { href: `german.html?level=${l.lvl}`, label: l.label, icon: l.icon, kbd: l.kbd }))]);
    }

    if (lang === 'it') {
      const onItalian = activePage === 'italian.html';
      const tabs = [
        { tab: 'verbs', label: 'Verbi', icon: ICONS.verbes },
        { tab: 'articles', label: 'Articoli', icon: ICONS.articles }
      ];
      return render('itNavTabs', [home('it'), ...tabs.map((t, idx) => (onItalian
        ? { label: t.label, icon: t.icon, active: idx === 0, data: { tab: t.tab } }
        : { href: `italian.html?tab=${t.tab}`, label: t.label, icon: t.icon }))]);
    }

    if (lang === 'en') {
      return render('enNavTabs', [home('en'), { href: 'english.html', label: "There · They're · Their", icon: ICONS.verbes, active: activePage === 'english.html' }]);
    }

    const frTabs = [
      { href: 'index.html?lang=fr', page: 'index.html', label: 'Home', icon: ICONS.home, isHome: true },
      { href: 'verbes.html', page: 'verbes.html', label: 'Coniug.', icon: ICONS.verbes },
      { href: 'cards.html', page: 'cards.html', label: 'Flashcards', icon: ICONS.cards },
      { href: 'grid.html', page: 'grid.html', label: 'Griglia', icon: ICONS.grid },
      { href: 'quiz.html', page: 'quiz.html', label: 'Quiz', icon: ICONS.quiz },
      { href: 'seby.html', page: 'seby.html', label: 'Seby', icon: ICONS.seby, extraClass: 'nav-tab-seby' }
    ];
    return render('frNavTabs', frTabs.map((t) => ({ ...t, active: activePage === t.page })));
  }

  function buildBreadcrumbsForPage(page, search) {
    const p = String(page || '');
    const qs = new URLSearchParams(String(search || ''));
    if (!p || p === 'index.html') return [];

    if (p === 'verbes.html') {
      return [
        { label: 'Slinguazzo', href: 'index.html?lang=fr' },
        { label: 'Français', href: 'index.html?lang=fr' },
        { label: 'Verbes (Présent)', href: null }
      ];
    }
    if (p === 'cards.html') {
      return [
        { label: 'Slinguazzo', href: 'index.html?lang=fr' },
        { label: 'Français', href: 'index.html?lang=fr' },
        { label: 'Flashcards 3D', href: null }
      ];
    }
    if (p === 'grid.html') {
      return [
        { label: 'Slinguazzo', href: 'index.html?lang=fr' },
        { label: 'Français', href: 'index.html?lang=fr' },
        { label: 'Griglia 4x4', href: null }
      ];
    }
    if (p === 'quiz.html') {
      return [
        { label: 'Slinguazzo', href: 'index.html?lang=fr' },
        { label: 'Français', href: 'index.html?lang=fr' },
        { label: 'Quiz Finale', href: null }
      ];
    }
    if (p === 'seby.html') {
      return [
        { label: 'Slinguazzo', href: 'index.html?lang=fr' },
        { label: 'Français', href: 'index.html?lang=fr' },
        { label: 'Spazio Seby (A1)', href: null }
      ];
    }
    const langLabelMap = { fr: 'Français', de: 'Deutsch', it: 'Italiano', en: 'English' };
    if (p === 'mots-caches.html') {
      const lg = ['fr', 'de', 'it', 'en'].includes(qs.get('lang')) ? qs.get('lang') : 'fr';
      const titleMap = { fr: 'Mots Cachés', de: 'Suchsel', it: 'Crucipuzzle', en: 'Word Search' };
      return [
        { label: 'Slinguazzo', href: `index.html?lang=${lg}` },
        { label: langLabelMap[lg], href: `index.html?lang=${lg}` },
        { label: titleMap[lg], href: null }
      ];
    }
    if (p === 'liste-courses.html') {
      const lg = ['fr', 'de', 'it', 'en'].includes(qs.get('lang')) ? qs.get('lang') : 'fr';
      const titleMap = { fr: 'La Liste des Courses', de: 'Lückenwörter', it: 'Parole coi Buchi', en: 'Spelling Gaps' };
      return [
        { label: 'Slinguazzo', href: `index.html?lang=${lg}` },
        { label: langLabelMap[lg], href: `index.html?lang=${lg}` },
        { label: titleMap[lg], href: null }
      ];
    }
    if (p === 'p3-cross.html') {
      const lg = ['it', 'fr', 'en'].includes(qs.get('lang')) ? qs.get('lang') : 'it';
      const rawTab = (qs.get('tab') || (lg === 'en' ? 'contrari' : 'sillabe')).toLowerCase();
      const tabAliases = {
        sillabe: 'sillabe', syllabes: 'sillabe', syllables: 'sillabe',
        contrari: 'contrari', contraires: 'contrari', opposites: 'contrari',
        punteggiatura: 'punteggiatura', sentences: 'punteggiatura', punctuation: 'punteggiatura', ponctuation: 'punteggiatura'
      };
      const tab = tabAliases[rawTab] || rawTab;
      const tabLabel = tab === 'contrari' ? 'Contrari / Opposites' : (tab === 'punteggiatura' ? 'Punteggiatura (. ? !)' : 'Sillabe / Syllabes');
      return [
        { label: 'Slinguazzo', href: `index.html?lang=${lg}` },
        { label: langLabelMap[lg], href: `index.html?lang=${lg}` },
        { label: tabLabel, href: null }
      ];
    }
    if (p === 'german.html') {
      const lv = qs.get('level');
      const lvNames = { '0': 'Esplora', '1': 'der / die / das', '2': 'Categorie', '3': 'Plurali', '4': 'Laute', '5': 'Tastiera' };
      const crumbs = [
        { label: 'Slinguazzo', href: 'index.html?lang=de' },
        { label: 'Deutsch', href: 'index.html?lang=de' }
      ];
      if (lv && lvNames[lv]) {
        crumbs.push({ label: 'Nomen', href: 'german.html?level=0' });
        crumbs.push({ label: lvNames[lv], href: null });
      } else {
        crumbs.push({ label: 'Nomen & Artikel', href: null });
      }
      return crumbs;
    }
    if (p === 'german-p3.html') {
      const tab = qs.get('tab');
      const tabNames = {
        silben: '1. Silben',
        abc: '2. Das ABC',
        satzarten: '3. Satzarten',
        'artikel-cases': '4. Artikel & Fälle',
        adjektive: '5. Adjektive',
        rechtschreiben: '6. Rechtschreiben',
        lesetraining: '7. Lesetraining'
      };
      const crumbs = [
        { label: 'Slinguazzo', href: 'index.html?lang=de' },
        { label: 'Deutsch', href: 'index.html?lang=de' }
      ];
      if (tab && tabNames[tab]) {
        crumbs.push({ label: 'Deutsch P3', href: 'index.html?lang=de' });
        crumbs.push({ label: tabNames[tab], href: null });
      } else {
        crumbs.push({ label: 'Deutsch P3', href: null });
      }
      return crumbs;
    }
    if (p === 'italian.html') {
      return [
        { label: 'Slinguazzo', href: 'index.html?lang=it' },
        { label: 'Italiano', href: 'index.html?lang=it' },
        { label: 'Verbi & Articoli', href: null }
      ];
    }
    if (p === 'english.html') {
      return [
        { label: 'Slinguazzo', href: 'index.html?lang=en' },
        { label: 'English', href: 'index.html?lang=en' },
        { label: "There · They're · Their", href: null }
      ];
    }
    if (p === 'parents.html') {
      return [
        { label: 'Slinguazzo', href: 'index.html?lang=it' },
        { label: 'Dashboard Genitori', href: null }
      ];
    }
    return [];
  }

  // UX-17: breadcrumb labels follow the reading language too.
  const CRUMB_LABEL_EN = {
    'Esplora': 'Explore', 'Categorie': 'Categories', 'Plurali': 'Plurals', 'Laute': 'Sounds', 'Tastiera': 'Keyboard',
    'Griglia 4x4': '4x4 Grid', 'Quiz Finale': 'Final Quiz', 'Spazio Seby (A1)': 'Seby Space (A1)',
    'Verbi & Articoli': 'Verbs & Articles', 'Dashboard Genitori': 'Parents Dashboard', 'Nomen & Artikel': 'Nomen & Artikel',
    'Contrari / Opposites': 'Opposites', 'Punteggiatura (. ? !)': 'Punctuation (. ? !)', 'Sillabe / Syllabes': 'Syllables'
  };
  function buildBreadcrumbsHTML(page, search, uiLang) {
    const crumbs = buildBreadcrumbsForPage(page, search);
    if (!crumbs.length) return '';
    const en = uiLang === 'en';
    const lab = (c) => {
      const enLabel = CRUMB_LABEL_EN[c.label] || c.label;
      return `<span data-label-it="${escAttr(c.label)}" data-label-en="${escAttr(enLabel)}">${en ? enLabel : c.label}</span>`;
    };
    return `
      <nav id="puffin-breadcrumbs" class="puffin-breadcrumbs" aria-label="${en ? 'Breadcrumbs' : 'Percorso di navigazione'}">
        ${crumbs.map((c, idx) => {
          const sep = idx > 0 ? '<span class="crumb-sep">›</span>' : '';
          return c.href ? `${sep}<a href="${c.href}">${lab(c)}</a>` : `${sep}<span class="crumb-current">${lab(c)}</span>`;
        }).join('')}
      </nav>
    `;
  }

  function buildHeaderMimicHTML() {
    return `
      <div class="slinguazzo-header-mimic" id="slinguazzoHeaderMimic" role="button" tabindex="0" title="Slinguazzo! Passa sopra o tocca il forziere 👅" aria-label="Slinguazzo Mimic">
        <img class="mimic-closed" src="images/hub/slinguazzo-chest-closed.jpg" alt="Slinguazzo" onerror="this.parentElement.style.display='none'">
        <img class="mimic-tongue" src="images/hub/slinguazzo-chest-tongue.jpg" alt="Slinguazzo!" onerror="this.style.display='none'">
        <video class="mimic-video" src="images/hub/slinguazzo-chest-loop.mp4" muted loop playsinline preload="metadata"></video>
      </div>
    `;
  }

  function buildHeaderHTML({ mode = 'subpage', lang = 'fr', page = '', search = '', settings = null } = {}) {
    const s = settings || { keyboard: true, uiLang: 'it' };
    const sliderHtml = buildSliderHTML(lang);
    const mimicHtml = buildHeaderMimicHTML();
    const navHtml = buildNavTabsHTML(lang, page, mode, s);
    const gearSvg = '<svg class="nav-svg-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
    const loginHtml = `<puffin-login id="puffin-widget" app-id="ale-french" require-login="false" hide-utility-pill="true"></puffin-login><button type="button" id="puffin-settings-btn" class="puffin-gear-btn" title="Impostazioni / Settings" aria-label="Impostazioni">${gearSvg}</button>`;

    if (mode === 'hero') {
      return `
        <header class="hero-banner lang-${lang}" id="heroBanner" aria-label="Slinguazzo Header e Selezione Lingua">
          <img class="hero-banner-bg" src="images/hub/puffin-lingua-wide-banner.jpg" alt="Slinguazzo con Alessandro, Sebastian e le bandiere" onerror="this.src='images/hub/puffin-lingua-banner.jpg'">
          <div class="hero-banner-overlay">
            <div class="hero-top-bar">
              <div class="brand">
                ${sliderHtml}
                ${mimicHtml}
                <h1 id="headerTitle">Slinguazzo</h1>
              </div>
              ${navHtml}
              <div class="nav-actions">
                ${loginHtml}
              </div>
            </div>

            <div class="hero-bottom-bar" id="heroBottomBar" role="button" tabindex="0" aria-label="Cambia lingua tra Francese, Tedesco e Italiano">
              <div class="hero-left">
                <div class="hero-flag" id="heroFlag">🇫🇷</div>
                <div>
                  <div class="hero-title" id="heroTitle">Bienvenue ! Hai scelto il Francese 🇫🇷</div>
                  <div class="hero-sub" id="heroSub">Tocca una carta per giocare gratis oppure sfida la Medaglia con l'Esame!</div>
                </div>
              </div>
              <div class="hero-right">
                <button type="button" class="btn-lucky" id="btnFeelingLucky">🎲 Mi sento fortunato!</button>
                <button type="button" class="hero-switch-cta" id="heroSwitchBtn">Passa al Tedesco 🇩🇪 →</button>
              </div>
            </div>
          </div>
        </header>
      `;
    }

    const crumbsHtml = buildBreadcrumbsHTML(page, search, s.uiLang);
    return `
      <header class="puffin-sub-header lang-${lang}" id="puffinMainHeader">
        <img class="hero-banner-bg" src="images/hub/puffin-lingua-wide-banner.jpg" alt="" onerror="this.src='images/hub/puffin-lingua-banner.jpg'">
        <div class="sub-header-row">
          <div class="brand">
            ${sliderHtml}
            ${mimicHtml}
            <a class="puffin-brand-link" href="index.html?lang=${lang}" title="Torna alla Home Slinguazzo">
              <h1 id="headerTitle">Slinguazzo</h1>
            </a>
          </div>
          ${navHtml}
          <div class="nav-actions" id="puffinHeaderActions">
            ${loginHtml}
          </div>
        </div>
      </header>
      ${crumbsHtml}
    `;
  }

  function injectSharedHeaderStyles() {
    if (typeof document === 'undefined' || document.getElementById('puffin-header-styles')) return;
    const style = document.createElement('style');
    style.id = 'puffin-header-styles';
    style.textContent = `
      puffin-header { display: block; width: 100%; }
      /* UX-06: keyboard-only / profile-hidden tabs must really disappear, beating the display:inline-flex !important rules below */
      html body .nav-tab.nav-tab.nav-tab[hidden],
      html body .nav-tab.nav-tab.nav-tab[style*="display: none"],
      html body .nav-tab.nav-tab.nav-tab[style*="display:none"] { display: none !important; }

      header.puffin-sub-header {
        background: #0f172a !important;
        border-bottom: 3px solid #3b82f6 !important;
        padding: 8px 14px !important;
        display: flex !important;
        align-items: flex-start !important;
        justify-content: center !important;
        position: relative !important;
        overflow: hidden !important;
        z-index: 40;
        min-height: 118px !important;
        width: 100%;
        max-width: 100%;
        box-shadow: 0 8px 24px -8px rgba(15, 23, 42, 0.28);
      }
      header.puffin-sub-header.lang-fr { border-bottom-color: #3b82f6 !important; }
      header.puffin-sub-header.lang-de { border-bottom-color: #f59e0b !important; }
      header.puffin-sub-header.lang-it { border-bottom-color: #10b981 !important; }
      header.puffin-sub-header.lang-en { border-bottom-color: #3b82f6 !important; }
      header .lang-slider-btn { padding: 3px 6px !important; font-size: 0.7rem !important; gap: 2px !important; }
      header .lang-slider-flag { font-size: 0.82rem !important; }

      header.puffin-sub-header .hero-banner-bg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center 42%;
        display: block;
        z-index: 0;
      }

      header.puffin-sub-header::after {
        content: '';
        position: absolute;
        inset: 0;
        background:
          linear-gradient(180deg, rgba(15,23,42,0.54) 0%, rgba(15,23,42,0.06) 46%, rgba(15,23,42,0.28) 100%),
          linear-gradient(90deg, rgba(15,23,42,0.48) 0%, rgba(15,23,42,0.0) 32%, rgba(15,23,42,0.0) 68%, rgba(15,23,42,0.45) 100%);
        pointer-events: none;
        z-index: 0;
      }

      header.puffin-sub-header .sub-header-row {
        position: relative;
        z-index: 1;
        width: 100%;
        max-width: 1280px;
        margin: 0 auto;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }

      header.puffin-sub-header .brand {
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
        flex-shrink: 0;
      }
      .puffin-brand-link {
        text-decoration: none;
        display: inline-flex;
        align-items: center;
      }
      header.puffin-sub-header .brand h1 {
        font-size: 1.05rem !important;
        font-weight: 700 !important;
        color: #ffffff !important;
        text-shadow: 0 2px 6px rgba(15, 23, 42, 0.65);
        white-space: nowrap !important;
        margin: 0;
      }

      header.puffin-sub-header .nav-tabs {
        display: flex !important;
        align-items: center !important;
        flex-wrap: wrap !important;
        justify-content: center;
        gap: 3px !important;
        background: rgba(255, 255, 255, 0.92) !important;
        backdrop-filter: blur(8px);
        padding: 3px !important;
        border-radius: 999px !important;
        border: 1px solid rgba(255, 255, 255, 0.72) !important;
        box-shadow: 0 4px 12px rgba(15, 23, 42, 0.16);
        overflow: visible !important;
        max-width: 100%;
      }
      header.puffin-sub-header .nav-tab {
        padding: 4px 8px !important;
        border-radius: 999px !important;
        font-size: 0.78rem !important;
        font-weight: 600 !important;
        text-decoration: none !important;
        color: #334155;
        border: none;
        background: transparent;
        cursor: pointer;
        font-family: inherit;
        white-space: nowrap !important;
        display: inline-flex !important;
        align-items: center !important;
        gap: 4px !important;
      }
      header.puffin-sub-header .nav-tab.nav-tab-seby { color: #059669; font-weight: 700 !important; }
      header.puffin-sub-header .nav-tab:hover { color: #1e3a8a; background: rgba(241,245,249,0.85); }
      header.puffin-sub-header .nav-tab.active {
        background: #ffffff !important;
        color: #1e3a8a !important;
        box-shadow: 0 2px 5px rgba(0, 0, 0, 0.08);
        font-weight: 700 !important;
      }
      header.puffin-sub-header.lang-de .nav-tab.active { color: #b45309 !important; }
      header.puffin-sub-header.lang-it .nav-tab.active { color: #059669 !important; }

      header.puffin-sub-header .nav-actions {
        display: flex !important;
        align-items: center !important;
        gap: 6px !important;
        flex-wrap: wrap !important;
        flex-shrink: 0;
      }

      .slinguazzo-header-mimic {
        position: relative;
        width: 42px;
        height: 42px;
        border-radius: 12px;
        overflow: hidden;
        border: 2px solid #fbbf24;
        box-shadow: 0 3px 10px rgba(245, 158, 11, 0.42);
        cursor: pointer;
        flex-shrink: 0;
        background: #fffbeb;
        transform-origin: center top;
        transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease;
        z-index: 2;
      }
      .slinguazzo-header-mimic:hover,
      .slinguazzo-header-mimic.is-open {
        transform: scale(1.55);
        z-index: 60;
        box-shadow: 0 10px 24px rgba(15, 23, 42, 0.45), 0 0 0 2px #fde047;
      }
      .slinguazzo-header-mimic img,
      .slinguazzo-header-mimic video {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        transition: opacity 0.16s ease;
      }
      .slinguazzo-header-mimic img.mimic-tongue,
      .slinguazzo-header-mimic video.mimic-video { opacity: 0; }
      .slinguazzo-header-mimic:hover img.mimic-tongue,
      .slinguazzo-header-mimic.is-open img.mimic-tongue { opacity: 1; }
      .slinguazzo-header-mimic.is-playing video.mimic-video { opacity: 1; z-index: 2; }

      .puffin-gear-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 34px;
        height: 34px;
        border-radius: 999px;
        border: 1.5px solid rgba(255, 255, 255, 0.72);
        background: rgba(255, 255, 255, 0.92);
        color: #1e293b;
        cursor: pointer;
        box-shadow: 0 3px 10px rgba(15, 23, 42, 0.16);
        transition: transform 0.16s ease, background 0.16s ease;
        flex-shrink: 0;
      }
      .puffin-gear-btn:hover { background: #ffffff; transform: rotate(24deg) scale(1.05); }
      .puffin-gear-btn .nav-svg-icon { width: 17px; height: 17px; opacity: 0.92; }

      .puffin-settings-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.62);
        backdrop-filter: blur(6px);
        z-index: 10050;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 16px;
      }
      .puffin-settings-backdrop.open { display: flex; }
      .puffin-settings-card {
        background: #ffffff;
        color: #0f172a;
        border-radius: 22px;
        border: 2px solid #e2e8f0;
        max-width: 440px;
        width: 100%;
        padding: 20px 22px;
        box-shadow: 0 24px 48px rgba(15, 23, 42, 0.28);
        font-family: 'Fredoka', 'Lexend', system-ui, sans-serif;
      }
      .puffin-settings-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 14px;
      }
      .puffin-settings-head h2 { font-size: 1.2rem; font-weight: 700; margin: 0; }
      .puffin-settings-close {
        border: none;
        background: #f1f5f9;
        color: #475569;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        font-size: 1.1rem;
        font-weight: 700;
        cursor: pointer;
      }
      .puffin-settings-row { margin-bottom: 14px; }
      .puffin-settings-label { font-size: 0.86rem; font-weight: 700; color: #334155; margin-bottom: 6px; display: block; }
      .puffin-settings-pills { display: flex; flex-wrap: wrap; gap: 6px; }
      .puffin-set-pill {
        border: 1.5px solid #cbd5e1;
        background: #f8fafc;
        color: #334155;
        padding: 6px 12px;
        border-radius: 999px;
        font-family: inherit;
        font-size: 0.84rem;
        font-weight: 700;
        cursor: pointer;
      }
      .puffin-set-pill.active {
        background: #2563eb;
        color: #ffffff;
        border-color: #2563eb;
      }
      .puffin-parents-link {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        width: 100%;
        margin-top: 6px;
        padding: 10px 14px;
        border-radius: 14px;
        background: #ecfdf5;
        color: #065f46;
        border: 1.5px solid #6ee7b7;
        font-weight: 700;
        font-size: 0.9rem;
        text-decoration: none;
      }
      .puffin-parents-link:hover { background: #d1fae5; }

      /* Compact Home label on <= 1240px so Home tab is crisp icon-only */
      @media (max-width: 1240px) {
        header.puffin-sub-header .nav-tab-home .home-label {
          display: none !important;
        }
      }

      /* Desktop & Split-Screen (>= 900px): SINGLE COMPACT ROW for ALL languages (FR, DE, IT) */
      @media (min-width: 900px) {
        header.puffin-sub-header {
          padding: 8px 12px !important;
          min-height: 118px !important;
        }
        header.puffin-sub-header .sub-header-row,
        header.hero-banner .hero-top-bar {
          flex-wrap: nowrap !important;
          gap: 6px !important;
        }
        header.puffin-sub-header .brand,
        header.hero-banner .hero-top-bar .brand {
          order: 1 !important;
          flex-shrink: 0 !important;
          gap: 6px !important;
        }
        header.puffin-sub-header .brand h1,
        header.hero-banner .hero-top-bar .brand h1 {
          font-size: 0.96rem !important;
        }
        header .lang-slider-btn {
          padding: 2px 6px !important;
          font-size: 0.72rem !important;
          gap: 2px !important;
        }
        header .lang-slider-flag {
          font-size: 0.92rem !important;
        }
        header.puffin-sub-header .nav-tabs,
        header.hero-banner .hero-top-bar .nav-tabs {
          order: 2 !important;
          flex: 0 1 auto !important;
          width: auto !important;
          flex-wrap: nowrap !important;
          gap: 2px !important;
          padding: 2px !important;
          min-width: 0 !important;
        }
        header.puffin-sub-header .nav-tab,
        header.hero-banner .hero-top-bar .nav-tab {
          padding: 4px 7px !important;
          font-size: 0.74rem !important;
          gap: 3px !important;
        }
        header.puffin-sub-header .nav-actions,
        header.hero-banner .hero-top-bar .nav-actions {
          order: 3 !important;
          flex-shrink: 0 !important;
          flex-wrap: nowrap !important;
          margin-left: 0 !important;
          gap: 4px !important;
        }
        header puffin-login {
          transform: scale(0.84);
          transform-origin: right center;
        }
      }

      /* Split-screen 900px..1140px: hide non-Home tab SVGs so 6-7 tabs fit comfortably inside 960px on 1 row */
      @media (min-width: 900px) and (max-width: 1140px) {
        header.puffin-sub-header:not(.lang-it) .nav-tab:not(.nav-tab-home) .nav-svg-icon,
        header.hero-banner:not(.lang-it) .hero-top-bar .nav-tab .nav-svg-icon {
          display: none !important;
        }
        header.puffin-sub-header:not(.lang-it) .nav-tab,
        header.hero-banner:not(.lang-it) .hero-top-bar .nav-tab {
          padding: 4px 6px !important;
          font-size: 0.73rem !important;
        }
      }

      /* Italian (>= 720px): ONLY 3 tiny tabs -> stays SINGLE ROW even on narrow tablets! */
      @media (min-width: 720px) {
        header.puffin-sub-header.lang-it .sub-header-row,
        header.hero-banner.lang-it .hero-top-bar {
          flex-wrap: nowrap !important;
          gap: 6px !important;
        }
        header.puffin-sub-header.lang-it .brand,
        header.hero-banner.lang-it .hero-top-bar .brand {
          order: 1 !important;
          flex-shrink: 0 !important;
        }
        header.puffin-sub-header.lang-it .nav-tabs,
        header.hero-banner.lang-it .hero-top-bar .nav-tabs {
          order: 2 !important;
          flex: 0 1 auto !important;
          width: auto !important;
          flex-wrap: nowrap !important;
        }
        header.puffin-sub-header.lang-it .nav-actions,
        header.hero-banner.lang-it .hero-top-bar .nav-actions {
          order: 3 !important;
          flex-shrink: 0 !important;
          margin-left: 0 !important;
        }
      }

      /* Narrow Tablet / Mobile fallback (<= 899px for FR/DE): Row 1 = brand + login, Row 2 = centered nav-tabs */
      @media (max-width: 899px) {
        header.puffin-sub-header:not(.lang-it) .sub-header-row,
        header.hero-banner:not(.lang-it) .hero-top-bar {
          flex-wrap: wrap !important;
          align-items: center !important;
          gap: 6px 8px !important;
        }
        header.puffin-sub-header:not(.lang-it) .brand,
        header.hero-banner:not(.lang-it) .hero-top-bar .brand {
          order: 1 !important;
          flex: 0 1 auto !important;
          min-width: 0;
        }
        header.puffin-sub-header:not(.lang-it) .nav-actions,
        header.hero-banner:not(.lang-it) .hero-top-bar .nav-actions {
          order: 2 !important;
          margin-left: auto !important;
          flex-wrap: nowrap !important;
          flex-shrink: 0 !important;
        }
        header.puffin-sub-header:not(.lang-it) .nav-tabs,
        header.hero-banner:not(.lang-it) .hero-top-bar .nav-tabs {
          order: 3 !important;
          flex: 1 0 100% !important;
          width: 100% !important;
          flex-wrap: wrap !important;
          justify-content: center !important;
          border-radius: 14px !important;
          overflow: visible !important;
        }
      }

      /* Mobile fallback for Italian (<= 719px): Row 1 = brand + login, Row 2 = centered nav-tabs */
      @media (max-width: 719px) {
        header.puffin-sub-header.lang-it .sub-header-row,
        header.hero-banner.lang-it .hero-top-bar {
          flex-wrap: wrap !important;
          align-items: center !important;
          gap: 6px 8px !important;
        }
        header.puffin-sub-header.lang-it .brand,
        header.hero-banner.lang-it .hero-top-bar .brand {
          order: 1 !important;
          flex: 0 1 auto !important;
          min-width: 0;
        }
        header.puffin-sub-header.lang-it .nav-actions,
        header.hero-banner.lang-it .hero-top-bar .nav-actions {
          order: 2 !important;
          margin-left: auto !important;
          flex-wrap: nowrap !important;
          flex-shrink: 0 !important;
        }
        header.puffin-sub-header.lang-it .nav-tabs,
        header.hero-banner.lang-it .hero-top-bar .nav-tabs {
          order: 3 !important;
          flex: 1 0 100% !important;
          width: 100% !important;
          flex-wrap: wrap !important;
          justify-content: center !important;
          border-radius: 14px !important;
          overflow: visible !important;
        }
      }

      /* Mobile compact tweaks (<= 759px, e.g. 412x915) */
      @media (max-width: 759px) {
        header.puffin-sub-header {
          padding: 8px 10px !important;
          gap: 6px !important;
        }
        header.puffin-sub-header .nav-actions {
          flex-wrap: wrap !important;
          justify-content: flex-end;
        }
        header.hero-banner {
          min-height: 175px !important;
        }
        header.hero-banner .hero-banner-overlay {
          min-height: 175px !important;
          padding: 8px 10px 10px !important;
          gap: 12px !important;
        }
        header.hero-banner .hero-top-bar {
          gap: 6px !important;
        }
        header.hero-banner .hero-flag {
          font-size: 1.6rem !important;
          padding: 4px 8px !important;
        }
        header.hero-banner .hero-title {
          font-size: 1.05rem !important;
        }
        header.hero-banner .hero-sub {
          font-size: 0.78rem !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function wireSlider(root) {
    const slider = root.querySelector('#lang-slider-control');
    if (!slider) return;
    slider.querySelectorAll('.lang-slider-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const targetLang = btn.dataset.lang;
        const p = window.location.pathname;
        const s = window.location.search;
        const currentLang = detectLangFromLocation(p, s);
        if (currentLang === targetLang) return;

        slider.className = `lang-slider is-${targetLang}`;
        slider.querySelectorAll('.lang-slider-btn').forEach((b) => b.classList.toggle('active', b.dataset.lang === targetLang));

        const isHome = p === '/' || p.endsWith('/index.html') || p === 'index.html' || p.endsWith('/ale-french') || p.endsWith('/ale-french/');
        if (isHome) {
          window.dispatchEvent(new CustomEvent('ale-lang-switch', { detail: { lang: targetLang } }));
          return;
        }
        setTimeout(() => {
          window.location.href = `index.html?lang=${targetLang}`;
        }, 120);
      });
    });
  }

  function readHeaderSettings() {
    if (typeof window !== 'undefined' && typeof window.getPuffinSettings === 'function') {
      return window.getPuffinSettings();
    }
    const qs = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
    const ipadUrl = qs.get('ipad') === '1' || qs.get('ipad') === 'true';
    const desktopUrl = qs.get('desktop') === '1' || qs.get('ipad') === '0';
    let stored = null;
    try {
      const raw = localStorage.getItem('puffin_settings_v1');
      if (raw) stored = JSON.parse(raw);
    } catch {}
    // UX-10: same detection rules as src/device-mode.js (MacIntel+touch, iPad/iPhone/Android/Tablet UA, coarse pointer)
    const isTouch = typeof navigator !== 'undefined' && (
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
      /iPad|iPhone|iPod|Android|Tablet/i.test(navigator.userAgent || '') ||
      (typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches)
    );
    let keyboard = typeof stored?.keyboard === 'boolean' ? stored.keyboard : !isTouch;
    if (ipadUrl) keyboard = false;
    if (desktopUrl) keyboard = true;
    return {
      keyboard,
      uiLang: stored?.uiLang === 'en' ? 'en' : 'it',
      level: ['principiante', 'intermedio', 'pro'].includes(stored?.level) ? stored.level : 'intermedio'
    };
  }

  function writeHeaderSettings(patch) {
    if (typeof window !== 'undefined' && typeof window.savePuffinSettings === 'function') {
      return window.savePuffinSettings(patch);
    }
    const cur = readHeaderSettings();
    const next = {
      keyboard: typeof patch?.keyboard === 'boolean' ? patch.keyboard : cur.keyboard,
      uiLang: patch?.uiLang === 'en' ? 'en' : (patch?.uiLang === 'it' ? 'it' : cur.uiLang),
      level: ['principiante', 'intermedio', 'pro'].includes(patch?.level) ? patch.level : cur.level
    };
    try { localStorage.setItem('puffin_settings_v1', JSON.stringify(next)); } catch {}
    window.dispatchEvent(new CustomEvent('puffin-settings-changed', { detail: next }));
    return next;
  }

  function ensureSettingsModal() {
    if (typeof document === 'undefined') return null;
    let modal = document.getElementById('puffin-settings-modal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'puffin-settings-modal';
    modal.className = 'puffin-settings-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Impostazioni PuffinLingua');
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('open');
    });
    return modal;
  }

  function renderSettingsModal(modal) {
    const s = readHeaderSettings();
    const en = s.uiLang === 'en';
    modal.innerHTML = `
      <div class="puffin-settings-card">
        <div class="puffin-settings-head">
          <h2>⚙️ ${en ? 'Settings' : 'Impostazioni'}</h2>
          <button type="button" class="puffin-settings-close" id="puffin-settings-close" aria-label="Chiudi">✕</button>
        </div>
        <div class="puffin-settings-row">
          <span class="puffin-settings-label">⌨️ ${en ? 'Physical Keyboard' : 'Tastiera fisica'}</span>
          <div class="puffin-settings-pills">
            <button type="button" class="puffin-set-pill ${s.keyboard ? 'active' : ''}" data-set-kbd="1">${en ? 'Yes (Desktop)' : 'Sì (PC)'}</button>
            <button type="button" class="puffin-set-pill ${!s.keyboard ? 'active' : ''}" data-set-kbd="0">${en ? 'No (iPad / Touch)' : 'No (iPad / Touch)'}</button>
          </div>
        </div>
        <div class="puffin-settings-row">
          <span class="puffin-settings-label">🌐 ${en ? 'Reading Language' : 'Lingua di lettura'}</span>
          <div class="puffin-settings-pills">
            <button type="button" class="puffin-set-pill ${s.uiLang === 'it' ? 'active' : ''}" data-set-lang="it">🇮🇹 Italiano</button>
            <button type="button" class="puffin-set-pill ${s.uiLang === 'en' ? 'active' : ''}" data-set-lang="en">🇬🇧 English</button>
          </div>
        </div>
        <div class="puffin-settings-row">
          <span class="puffin-settings-label">🎯 ${en ? 'Difficulty Level' : 'Livello'}</span>
          <div class="puffin-settings-pills">
            <button type="button" class="puffin-set-pill ${s.level === 'principiante' ? 'active' : ''}" data-set-level="principiante">${en ? 'Beginner (Seby)' : 'Principiante (Seby)'}</button>
            <button type="button" class="puffin-set-pill ${s.level === 'intermedio' ? 'active' : ''}" data-set-level="intermedio">${en ? 'Intermediate (Ale P3)' : 'Intermedio (Ale P3)'}</button>
            <button type="button" class="puffin-set-pill ${s.level === 'pro' ? 'active' : ''}" data-set-level="pro">${en ? 'Pro Challenge' : 'Sfida Pro'}</button>
          </div>
        </div>
        <a class="puffin-parents-link" href="parents.html">📊 ${en ? 'Parents Dashboard (Riccardo & Kate)' : 'Dashboard Genitori (Riccardo & Kate)'}</a>
      </div>
    `;
    modal.querySelector('#puffin-settings-close').addEventListener('click', () => modal.classList.remove('open'));
    modal.querySelectorAll('[data-set-kbd]').forEach((b) => {
      b.addEventListener('click', () => {
        writeHeaderSettings({ keyboard: b.dataset.setKbd === '1' });
        renderSettingsModal(modal);
      });
    });
    modal.querySelectorAll('[data-set-lang]').forEach((b) => {
      b.addEventListener('click', () => {
        writeHeaderSettings({ uiLang: b.dataset.setLang });
        renderSettingsModal(modal);
      });
    });
    modal.querySelectorAll('[data-set-level]').forEach((b) => {
      b.addEventListener('click', () => {
        writeHeaderSettings({ level: b.dataset.setLevel });
        renderSettingsModal(modal);
      });
    });
  }

  // Applies reading language + keyboard availability to an already-rendered header (no re-render).
  // Also covers nav tabs injected later by pages (e.g. index.html #homeNavTabs) when they use data-label-*.
  function applyHeaderSettings(root, settings) {
    if (!root || typeof root.querySelectorAll !== 'function') return;
    const s = settings || { keyboard: true, uiLang: 'it' };
    const en = s.uiLang === 'en';
    const scope = (typeof document !== 'undefined' && document) || root;
    root.querySelectorAll('[data-label-it]').forEach((el) => {
      const txt = en ? (el.getAttribute('data-label-en') || el.getAttribute('data-label-it')) : el.getAttribute('data-label-it');
      const span = el.matches && el.matches('.nav-tab') ? el.querySelector('span') : el;
      if (span) span.textContent = txt;
    });
    scope.querySelectorAll('.nav-tab[data-requires-keyboard]').forEach((el) => {
      el.hidden = s.keyboard === false;
    });
    const crumbs = typeof document !== 'undefined' ? document.getElementById('puffin-breadcrumbs') : null;
    if (crumbs && !root.contains(crumbs)) {
      crumbs.querySelectorAll('[data-label-it]').forEach((el) => {
        el.textContent = en ? (el.getAttribute('data-label-en') || el.getAttribute('data-label-it')) : el.getAttribute('data-label-it');
      });
    }
  }

  function wireHeaderMimic(root) {
    const box = root.querySelector('.slinguazzo-header-mimic');
    if (!box) return;
    const vid = box.querySelector('video.mimic-video');
    let pinnedOpen = false;
    function startMimic(resetTime) {
      box.classList.add('is-open');
      if (!vid) return;
      if (resetTime) {
        try { vid.currentTime = 0; } catch {}
      }
      const p = vid.play();
      if (p && typeof p.then === 'function') {
        p.then(() => box.classList.add('is-playing')).catch(() => box.classList.remove('is-playing'));
      } else {
        box.classList.add('is-playing');
      }
    }
    function stopMimic() {
      box.classList.remove('is-open', 'is-playing');
      if (!vid) return;
      try { vid.pause(); vid.currentTime = 0; } catch {}
    }
    box.addEventListener('mouseenter', () => { if (!pinnedOpen) startMimic(false); });
    box.addEventListener('mouseleave', () => { if (!pinnedOpen) stopMimic(); });
    box.addEventListener('click', (e) => {
      e.stopPropagation();
      pinnedOpen = !pinnedOpen;
      if (pinnedOpen) startMimic(true);
      else stopMimic();
    });
  }

  function wireSettingsButton(root) {
    const btn = root.querySelector('#puffin-settings-btn');
    if (!btn) return;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const modal = ensureSettingsModal();
      if (!modal) return;
      renderSettingsModal(modal);
      modal.classList.add('open');
    });
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { buildHeaderHTML, buildNavTabsHTML, buildBreadcrumbsForPage, detectLangFromLocation, readHeaderSettings, applyHeaderSettings };
  }

  if (typeof window !== 'undefined' && typeof HTMLElement !== 'undefined' && !customElements.get('puffin-header')) {
    class PuffinHeaderElement extends HTMLElement {
      connectedCallback() {
        if (this._rendered) return;
        this._rendered = true;
        injectSharedHeaderStyles();

        // Capture any page-specific extra action buttons placed inside <puffin-header>...</puffin-header>
        const extraNodes = Array.from(this.children);

        const mode = this.getAttribute('mode') || 'subpage';
        const explicitLang = this.getAttribute('lang') || '';
        const pathname = window.location.pathname || '';
        const page = this.getAttribute('page') || pathname.split('/').pop() || 'index.html';
        const search = window.location.search || '';
        const lang = detectLangFromLocation(pathname, search, explicitLang);

        this.innerHTML = buildHeaderHTML({ mode, lang, page, search, settings: readHeaderSettings() });

        if (extraNodes.length) {
          const actionsBox = this.querySelector('#puffinHeaderActions') || this.querySelector('.nav-actions');
          if (actionsBox) {
            extraNodes.forEach((node) => actionsBox.appendChild(node));
          }
        }

        wireSlider(this);
        wireHeaderMimic(this);
        wireSettingsButton(this);

        // UX-17 / UX-06: relabel + show/hide keyboard tabs IN PLACE (keeps page listeners on nav buttons intact)
        this._onSettingsChanged = () => applyHeaderSettings(this, readHeaderSettings());
        window.addEventListener('puffin-settings-changed', this._onSettingsChanged);
        applyHeaderSettings(this, readHeaderSettings());
      }

      disconnectedCallback() {
        if (this._onSettingsChanged) window.removeEventListener('puffin-settings-changed', this._onSettingsChanged);
      }
    }
    customElements.define('puffin-header', PuffinHeaderElement);
  }
})();
