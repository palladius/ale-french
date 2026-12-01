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
    keyboard: '<svg class="nav-svg-icon" viewBox="0 0 24 24" aria-hidden="true"><rect width="20" height="14" x="2" y="5" rx="2"/><path d="M6 9h.01"/><path d="M10 9h.01"/><path d="M14 9h.01"/><path d="M18 9h.01"/><path d="M8 13h.01"/><path d="M12 13h.01"/><path d="M16 13h.01"/><path d="M7 16h10"/></svg>'
  };

  function detectLangFromLocation(pathname, search, explicitLang) {
    if (explicitLang && ['fr', 'de', 'it'].includes(explicitLang)) return explicitLang;
    const p = String(pathname || '');
    const qs = new URLSearchParams(String(search || ''));
    const qLang = qs.get('lang');
    const isHome = p === '/' || p.endsWith('/index.html') || p === 'index.html' || p.endsWith('/ale-french') || p.endsWith('/ale-french/');
    if (isHome) {
      if (qLang === 'de') return 'de';
      if (qLang === 'it') return 'it';
      return 'fr';
    }
    if (p.endsWith('german.html') || p.includes('/german/') || p.includes('/l/de') || p.includes('/lang/de')) return 'de';
    if (p.endsWith('italian.html') || p.includes('/italian/') || p.includes('/l/it') || p.includes('/lang/it')) return 'it';
    return 'fr';
  }

  function buildSliderHTML(activeLang) {
    return `
      <div id="lang-slider-control" class="lang-slider is-${activeLang}" role="group" aria-label="Scegli lingua: Francese, Tedesco o Italiano">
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
      </div>
    `;
  }

  function buildNavTabsHTML(lang, activePage, mode) {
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
          { href: 'german.html?level=5', label: 'Tastiera', icon: ICONS.keyboard }
        ],
        it: [
          { href: 'italian.html?tab=verbs', label: 'Verbi IT', icon: ICONS.verbes },
          { href: 'italian.html?tab=articles', label: 'Articoli IT', icon: ICONS.articles }
        ]
      };
      const items = heroLinks[lang] || heroLinks.fr;
      return `<div class="nav-tabs" id="homeNavTabs">${items.map((t) => `<a class="nav-tab" href="${t.href}">${t.icon}<span>${t.label}</span></a>`).join('')}</div>`;
    }

    if (lang === 'de') {
      return `
        <div class="nav-tabs" id="germanNavTabs">
          <a href="index.html?lang=de" class="nav-tab nav-tab-home" aria-label="Home" title="Home">${ICONS.home}<span class="home-label">Home</span></a>
          <button type="button" class="nav-tab active" data-nav-level="0">${ICONS.explore}<span>Esplora</span></button>
          <button type="button" class="nav-tab" data-nav-level="1">${ICONS.articles}<span>der/die/das</span></button>
          <button type="button" class="nav-tab" data-nav-level="2">${ICONS.categories}<span>Categorie</span></button>
          <button type="button" class="nav-tab" data-nav-level="3">${ICONS.plurals}<span>Plurali</span></button>
          <button type="button" class="nav-tab" data-nav-level="4">${ICONS.sounds}<span>Laute</span></button>
          <button type="button" class="nav-tab" data-nav-level="5">${ICONS.keyboard}<span>Tastiera</span></button>
        </div>
      `;
    }

    if (lang === 'it') {
      return `
        <div class="nav-tabs" id="itNavTabs">
          <a href="index.html?lang=it" class="nav-tab nav-tab-home" aria-label="Home" title="Home">${ICONS.home}<span class="home-label">Home</span></a>
          <button type="button" class="nav-tab active" data-tab="verbs">${ICONS.verbes}<span>Verbi</span></button>
          <button type="button" class="nav-tab" data-tab="articles">${ICONS.articles}<span>Articoli</span></button>
        </div>
      `;
    }

    const frTabs = [
      { href: 'index.html?lang=fr', page: 'index.html', label: 'Home', icon: ICONS.home, isHome: true },
      { href: 'verbes.html', page: 'verbes.html', label: 'Coniug.', icon: ICONS.verbes },
      { href: 'cards.html', page: 'cards.html', label: 'Flashcards', icon: ICONS.cards },
      { href: 'grid.html', page: 'grid.html', label: 'Griglia', icon: ICONS.grid },
      { href: 'quiz.html', page: 'quiz.html', label: 'Quiz', icon: ICONS.quiz },
      { href: 'seby.html', page: 'seby.html', label: 'Seby', icon: ICONS.seby, extraClass: 'nav-tab-seby' }
    ];
    return `
      <div class="nav-tabs" id="frNavTabs">
        ${frTabs.map((t) => {
          const isActive = activePage === t.page ? ' active' : '';
          const extra = t.extraClass ? ` ${t.extraClass}` : '';
          if (t.isHome) {
            return `<a href="${t.href}" class="nav-tab nav-tab-home${isActive}" aria-label="Home" title="Home">${t.icon}<span class="home-label">${t.label}</span></a>`;
          }
          return `<a href="${t.href}" class="nav-tab${isActive}${extra}">${t.icon}<span>${t.label}</span></a>`;
        }).join('')}
      </div>
    `;
  }

  function buildBreadcrumbsForPage(page, search) {
    const p = String(page || '');
    const qs = new URLSearchParams(String(search || ''));
    if (!p || p === 'index.html') return [];

    if (p === 'verbes.html') {
      return [
        { label: 'PuffinLingua', href: 'index.html?lang=fr' },
        { label: 'Français', href: 'index.html?lang=fr' },
        { label: 'Verbes (Présent)', href: null }
      ];
    }
    if (p === 'cards.html') {
      return [
        { label: 'PuffinLingua', href: 'index.html?lang=fr' },
        { label: 'Français', href: 'index.html?lang=fr' },
        { label: 'Flashcards 3D', href: null }
      ];
    }
    if (p === 'grid.html') {
      return [
        { label: 'PuffinLingua', href: 'index.html?lang=fr' },
        { label: 'Français', href: 'index.html?lang=fr' },
        { label: 'Griglia 4x4', href: null }
      ];
    }
    if (p === 'quiz.html') {
      return [
        { label: 'PuffinLingua', href: 'index.html?lang=fr' },
        { label: 'Français', href: 'index.html?lang=fr' },
        { label: 'Quiz Finale', href: null }
      ];
    }
    if (p === 'seby.html') {
      return [
        { label: 'PuffinLingua', href: 'index.html?lang=fr' },
        { label: 'Français', href: 'index.html?lang=fr' },
        { label: 'Spazio Seby (A1)', href: null }
      ];
    }
    if (p === 'german.html') {
      const lv = qs.get('level');
      const lvNames = { '0': 'Esplora', '1': 'der / die / das', '2': 'Categorie', '3': 'Plurali', '4': 'Laute', '5': 'Tastiera' };
      const crumbs = [
        { label: 'PuffinLingua', href: 'index.html?lang=de' },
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
    if (p === 'italian.html') {
      return [
        { label: 'PuffinLingua', href: 'index.html?lang=it' },
        { label: 'Italiano', href: 'index.html?lang=it' },
        { label: 'Verbi & Articoli', href: null }
      ];
    }
    return [];
  }

  function buildBreadcrumbsHTML(page, search) {
    const crumbs = buildBreadcrumbsForPage(page, search);
    if (!crumbs.length) return '';
    return `
      <nav id="puffin-breadcrumbs" class="puffin-breadcrumbs" aria-label="Percorso di navigazione">
        ${crumbs.map((c, idx) => {
          const sep = idx > 0 ? '<span class="crumb-sep">›</span>' : '';
          return c.href ? `${sep}<a href="${c.href}">${c.label}</a>` : `${sep}<span class="crumb-current">${c.label}</span>`;
        }).join('')}
      </nav>
    `;
  }

  function buildHeaderHTML({ mode = 'subpage', lang = 'fr', page = '', search = '' } = {}) {
    const sliderHtml = buildSliderHTML(lang);
    const navHtml = buildNavTabsHTML(lang, page, mode);
    const loginHtml = '<puffin-login id="puffin-widget" app-id="ale-french" require-login="false"></puffin-login>';

    if (mode === 'hero') {
      return `
        <header class="hero-banner lang-${lang}" id="heroBanner" aria-label="PuffinLingua Header e Selezione Lingua">
          <img class="hero-banner-bg" src="images/hub/puffin-lingua-wide-banner.jpg" alt="PuffinLingua con Alessandro, Sebastian e le bandiere" onerror="this.src='images/hub/puffin-lingua-banner.jpg'">
          <div class="hero-banner-overlay">
            <div class="hero-top-bar">
              <div class="brand">
                ${sliderHtml}
                <h1 id="headerTitle">PuffinLingua</h1>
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

    const crumbsHtml = buildBreadcrumbsHTML(page, search);
    return `
      <header class="puffin-sub-header lang-${lang}" id="puffinMainHeader">
        <img class="hero-banner-bg" src="images/hub/puffin-lingua-wide-banner.jpg" alt="" onerror="this.src='images/hub/puffin-lingua-banner.jpg'">
        <div class="sub-header-row">
          <div class="brand">
            ${sliderHtml}
            <a class="puffin-brand-link" href="index.html?lang=${lang}" title="Torna alla Home PuffinLingua">
              <h1 id="headerTitle">PuffinLingua</h1>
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

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { buildHeaderHTML, buildNavTabsHTML, buildBreadcrumbsForPage, detectLangFromLocation };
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

        this.innerHTML = buildHeaderHTML({ mode, lang, page, search });

        if (extraNodes.length) {
          const actionsBox = this.querySelector('#puffinHeaderActions') || this.querySelector('.nav-actions');
          if (actionsBox) {
            extraNodes.forEach((node) => actionsBox.appendChild(node));
          }
        }

        wireSlider(this);
      }
    }
    customElements.define('puffin-header', PuffinHeaderElement);
  }
})();
