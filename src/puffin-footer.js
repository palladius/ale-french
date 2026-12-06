// src/puffin-footer.js — Single Source of Truth for PuffinLingua Language-Aware Footer
(function () {
  const APP_VERSION = '2.1.0';
  const GITHUB_REPO_URL = 'https://github.com/palladius/ale-french';

  function detectFooterLang(pathname, search, explicitLang) {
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

  function speakFooterFallback(text, langCode) {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const utt = new SpeechSynthesisUtterance(text);
      utt.lang = langCode;
      utt.rate = 0.92;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utt);
    } catch {}
  }

  function buildFooterHTML(lang = 'fr') {
    const githubSvg = '<svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>';

    let phraseHtml = '';
    if (lang === 'it') {
      phraseHtml = `
        <span class="love-footer-phrase" onclick="window.__puffinSpeakFooter && window.__puffinSpeakFooter('Fatto con amore da papà', 'it-IT')" title="Ascolta in italiano">
          🇮🇹 Fatto con ❤️ da
        </span>
        <button type="button" class="papa-audio-btn" onclick="event.stopPropagation(); window.__puffinSpeakFooter && window.__puffinSpeakFooter('papà', 'it-IT')">
          🔊 papà
        </button>
      `;
    } else if (lang === 'en') {
      phraseHtml = `
        <span class="love-footer-phrase" onclick="window.__puffinSpeakFooter && window.__puffinSpeakFooter('Made with love by Dad', 'en-GB')" title="Listen in English">
          🇬🇧 Made with ❤️ by
        </span>
        <button type="button" class="papa-audio-btn" onclick="event.stopPropagation(); window.__puffinSpeakFooter && window.__puffinSpeakFooter('Dad', 'en-GB')">
          🔊 Dad
        </button>
      `;
    } else if (lang === 'de') {
      phraseHtml = `
        <span class="love-footer-phrase" onclick="window.__puffinSpeakFooter && window.__puffinSpeakFooter('Mit Liebe gemacht von Papa', 'de-DE')" title="Auf Deutsch anhören">
          🇩🇪 Mit ❤️ gemacht von
        </span>
        <button type="button" class="papa-audio-btn" onclick="event.stopPropagation(); window.__puffinSpeakFooter && window.__puffinSpeakFooter('Papa', 'de-DE')">
          🔊 Papa
        </button>
      `;
    } else {
      phraseHtml = `
        <span class="love-footer-phrase" onclick="if (typeof playFrenchAudio === 'function') playFrenchAudio('Fait avec amour par mon papa');" title="Ascolta in francese">
          🇫🇷 Fait avec ❤️ par
        </span>
        <button type="button" class="papa-audio-btn" onclick="event.stopPropagation(); if (typeof playFrenchAudio === 'function') playFrenchAudio('mon papa');">
          🔊 mon papa
        </button>
      `;
    }

    return `
      <footer class="site-love-footer" data-lang="${lang}">
        ${phraseHtml}
        <span class="footer-meta-sep" aria-hidden="true">•</span>
        <span class="footer-version-badge" title="Versione corrente dell'app">v${APP_VERSION}</span>
        <a class="footer-github-link" href="${GITHUB_REPO_URL}" target="_blank" rel="noopener noreferrer" title="Codice sorgente su GitHub">
          ${githubSvg}
          <span>GitHub</span>
        </a>
      </footer>
    `;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { buildFooterHTML, APP_VERSION, GITHUB_REPO_URL };
  }

  if (typeof window !== 'undefined' && typeof HTMLElement !== 'undefined') {
    window.__puffinSpeakFooter = speakFooterFallback;

    if (!customElements.get('puffin-footer')) {
      class PuffinFooterElement extends HTMLElement {
        connectedCallback() {
          const lang = detectFooterLang(window.location.pathname, window.location.search, this.getAttribute('lang'));
          this.renderLang(lang);
          if (!this._boundSwitch) {
            this._boundSwitch = (e) => {
              if (e.detail?.lang) this.renderLang(e.detail.lang);
            };
            window.addEventListener('ale-lang-switch', this._boundSwitch);
          }
        }
        renderLang(lang) {
          this.innerHTML = buildFooterHTML(lang);
        }
      }
      customElements.define('puffin-footer', PuffinFooterElement);
    }
  }
})();
