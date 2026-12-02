// src/device-mode.js — Pure testable iPad / Touch device detector & PuffinSettings store
(function () {
  const SETTINGS_KEY = 'puffin_settings_v1';
  const LEGACY_KEY = 'puffin_ipad_hide_keyboard';

  function isIpadOrTouchDevice(env) {
    const search = env && env.search !== undefined
      ? String(env.search)
      : (typeof window !== 'undefined' && window.location ? window.location.search : '');
    const qs = new URLSearchParams(search);
    if (qs.get('ipad') === '1' || qs.get('ipad') === 'true') return true;
    if (qs.get('desktop') === '1' || qs.get('ipad') === '0' || qs.get('ipad') === 'false') return false;

    const platform = env && env.platform !== undefined
      ? String(env.platform)
      : (typeof navigator !== 'undefined' ? String(navigator.platform || '') : '');
    const maxTouchPoints = env && env.maxTouchPoints !== undefined
      ? Number(env.maxTouchPoints)
      : (typeof navigator !== 'undefined' ? Number(navigator.maxTouchPoints || 0) : 0);
    const ua = env && env.userAgent !== undefined
      ? String(env.userAgent)
      : (typeof navigator !== 'undefined' ? String(navigator.userAgent || '') : '');
    const coarsePointer = env && env.coarsePointer !== undefined
      ? Boolean(env.coarsePointer)
      : (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
          ? window.matchMedia('(pointer: coarse)').matches
          : false);

    // Real iPadOS Safari reports MacIntel + maxTouchPoints > 1
    if (platform === 'MacIntel' && maxTouchPoints > 1) return true;
    if (/iPad|iPhone|iPod|Android|Tablet/i.test(ua)) return true;
    if (coarsePointer) return true;
    return false;
  }

  function getPuffinSettings(env) {
    const search = env && env.search !== undefined
      ? String(env.search)
      : (typeof window !== 'undefined' && window.location ? window.location.search : '');
    const qs = new URLSearchParams(search);
    const urlIpadOverride = qs.get('ipad') === '1' || qs.get('ipad') === 'true';
    const urlDesktopOverride = qs.get('desktop') === '1' || qs.get('ipad') === '0' || qs.get('ipad') === 'false';

    const defaults = {
      keyboard: !isIpadOrTouchDevice(env),
      uiLang: 'it',
      level: 'intermedio'
    };

    let stored = null;
    if (!env) {
      try {
        if (typeof localStorage !== 'undefined') {
          const raw = localStorage.getItem(SETTINGS_KEY);
          if (raw) stored = JSON.parse(raw);
        }
      } catch {}
    }

    const merged = {
      keyboard: typeof stored?.keyboard === 'boolean' ? stored.keyboard : defaults.keyboard,
      uiLang: stored?.uiLang === 'en' ? 'en' : 'it',
      level: ['principiante', 'intermedio', 'pro'].includes(stored?.level) ? stored.level : 'intermedio'
    };

    if (urlIpadOverride) merged.keyboard = false;
    if (urlDesktopOverride) merged.keyboard = true;
    return merged;
  }

  function savePuffinSettings(patch) {
    const current = getPuffinSettings();
    const next = {
      keyboard: typeof patch?.keyboard === 'boolean' ? patch.keyboard : current.keyboard,
      uiLang: patch?.uiLang === 'en' ? 'en' : (patch?.uiLang === 'it' ? 'it' : current.uiLang),
      level: ['principiante', 'intermedio', 'pro'].includes(patch?.level) ? patch.level : current.level
    };
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
        localStorage.setItem(LEGACY_KEY, next.keyboard ? '0' : '1');
      }
    } catch {}
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('puffin-settings-changed', { detail: next }));
    }
    return next;
  }

  function shouldHideKeyboardExercises(env) {
    return !getPuffinSettings(env).keyboard;
  }

  function setIpadHideKeyboard(hide) {
    return savePuffinSettings({ keyboard: !hide });
  }

  const exported = {
    isIpadOrTouchDevice,
    getPuffinSettings,
    savePuffinSettings,
    shouldHideKeyboardExercises,
    setIpadHideKeyboard,
    SETTINGS_KEY,
    STORAGE_KEY: LEGACY_KEY
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof window !== 'undefined') {
    window.PuffinDeviceMode = exported;
    window.isIpadOrTouchDevice = isIpadOrTouchDevice;
    window.shouldHideKeyboardExercises = shouldHideKeyboardExercises;
    window.getPuffinSettings = getPuffinSettings;
    window.savePuffinSettings = savePuffinSettings;
  }
})();
