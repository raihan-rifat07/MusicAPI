/* ==========================================================================
   MusicAPI v3.3.0 — LastWave mobile theme applier (mobile <=900px only)
   Companion to static/css/mobile-lastwave.css. Loads AFTER static/js/app.js.

   What it does:
   - Owns localStorage 'wf_lw_theme': { mode, accent, preset, custom,
     glass, signature, dynamicSeed }.
     mode:    'system' | 'dark' | 'light' | 'amoled'   (default: the app's
               current saved theme on first run, so desktop is untouched)
     accent:  'dynamic' | 'manual' | 'mono'           (default 'dynamic')
     preset:  one of the 6 LastWave presets, 'mono' or 'custom'
     glass:   Liquid Glass opt-in (default off, Experimental)
     signature: LastWave Signature theme (lime #C9FB00 + teal, opt-in)
   - Resolves the mode (system -> prefers-color-scheme; amoled -> dark +
     amoled flag) and writes data-lw-* attributes + --lw-accent vars on
     <body>. When the resolved theme differs from the app's
     body[data-theme], it calls the app's own setTheme() so icons,
     toasts and the gooey search bar stay in sync — it never edits
     app.js state directly.
   - Dynamic accent: watches #mpArt for the playing track's cover and
     #nowPlaying's --cover-color, runs the app's own extractPalette()
     (no new extraction code) and uses the dominant color as the seed.
     Browsers have no wallpaper-color API: "dynamic" on web is
     cover-derived, never wallpaper-derived. Falls back to the chosen
     preset while no cover is known.
   - Injects a "LastWave theme" section into the EXISTING Settings
     modal on mobile only (MutationObserver on #modalRoot, so it
     survives the modal's re-renders). Desktop modal is untouched.
   - Keeps the two theme systems in sync: legacy theme buttons /
     accent dots (app.js) update the LW state via a setTheme() wrapper
     and a body[data-accent] observer.
   - Drag-across-the-dock tab switching (LastWave dock behavior):
     pointer drag > 8px across #mobileNav activates the tab under the
     pointer. The pointerup click that follows a programmatic switch
     is swallowed once (500ms window) so navigation is not pushed
     twice into history.

   Exposes window.LWTheme for tests / other agents:
   { state(), setMode, setPreset, setCustom, setDynamic, setGlass,
     setSignature, apply, presets, applyDynamicSeed }

   Honest limits: no wallpaper Monet on web; AutoEQ / Last.fm /
   translation need keys or datasets and are NOT built here; the
   600ms theme transition is color roles only (see mobile-lastwave.css).
   ========================================================================== */
(function () {
  'use strict';

  var MQ = window.matchMedia('(max-width: 900px)');
  var STORE_KEY = 'wf_lw_theme';

  /* The 6 presets in the LastWave source (SettingsAppearanceSection.kt).
     The README claims 19; the source has 6 — do not invent more. */
  var PRESETS = [
    { key: 'crimson', name: 'Crimson', seed: '#E03030' },
    { key: 'violet', name: 'Violet', seed: '#7C4DFF' },
    { key: 'ocean', name: 'Ocean', seed: '#2196C6' },
    { key: 'sage', name: 'Sage', seed: '#6B9E6B' },
    { key: 'amber', name: 'Amber', seed: '#E0A030' },
    { key: 'rose', name: 'Rose', seed: '#E0507A' },
  ];
  var MONO_SEED = '#777777';
  var SIGNATURE = { dark: '#C9FB00', light: '#486300' };
  /* Legacy accent dots (app.js ACCENTS) -> their dark hex, so picking a
     legacy dot while the LW theme is active keeps both systems in sync. */
  var LEGACY_ACCENTS = {
    lilac: '#D6B0FA', sky: '#8EC5FF', mint: '#8FE3C0',
    sun: '#F6C453', rose: '#FF9EB5', flame: '#FF9A5C',
  };
  var DEFAULTS = {
    mode: null, /* filled on first run from the app's current theme */
    accent: 'dynamic', preset: 'crimson', custom: '#E03030',
    glass: false, signature: false, dynamicSeed: null,
  };

  /* ---------------- state ---------------- */
  function loadLw() {
    var s = {};
    try { s = JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) { s = {}; }
    var out = {};
    for (var k in DEFAULTS) out[k] = (s[k] === undefined) ? DEFAULTS[k] : s[k];
    if (!out.mode) {
      /* First run: keep whatever theme the app already has, so desktop
         (and the first mobile paint) do not change under the user. */
      out.mode = (document.body.dataset.theme === 'light') ? 'light' : 'dark';
    }
    if (['system', 'dark', 'light', 'amoled'].indexOf(out.mode) < 0) out.mode = 'dark';
    if (['dynamic', 'manual', 'mono'].indexOf(out.accent) < 0) out.accent = 'dynamic';
    return out;
  }
  var lw = loadLw();
  function saveLw() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(lw)); } catch (e) { /* private mode */ }
  }

  /* ---------------- color helpers (fresh code, HSL approximation) ---------------- */
  function hexToHsl(hex) {
    var n = parseInt(String(hex || '#808080').replace('#', ''), 16);
    var r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return { h: h, s: Math.round(s * 100), l: Math.round(l * 100) };
  }
  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(100, s)) / 100; l = Math.max(0, Math.min(100, l)) / 100;
    var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2, r, g, b;
    if (h < 60) { r = c; g = x; b = 0; } else if (h < 120) { r = x; g = c; b = 0; }
    else if (h < 180) { r = 0; g = c; b = x; } else if (h < 240) { r = 0; g = x; b = c; }
    else if (h < 300) { r = x; g = 0; b = c; } else { r = c; g = 0; b = x; }
    var to = function (v) { return Math.round((v + m) * 255).toString(16).padStart(2, '0'); };
    return '#' + to(r) + to(g) + to(b);
  }
  function rgbaHex(hex, a) {
    var n = parseInt(String(hex).replace('#', ''), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function luminance(hex) {
    var n = parseInt(String(hex).replace('#', ''), 16);
    var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
  }
  /* M3 tonal-palette preview: same hue, lightness = tone; light tones
     desaturate toward pastel (tones 24 / 45 / 68 / 85, contract §1.4). */
  function toneHex(seed, tone) {
    var hsl = hexToHsl(seed);
    var s = tone <= 45 ? hsl.s : Math.max(24, Math.round(hsl.s * (1 - (tone - 45) / 90)));
    return hslToHex(hsl.h, s, tone);
  }
  /* Seed -> usable accent for the resolved mode. Light mode needs a
     darker tone of the seed for contrast (M3 light primary ~ tone 40).
     When the seed is already in range it is returned UNCHANGED, so the
     preset hexes stay exact (an HSL round-trip drifts them by a few
     units, e.g. #E03030 -> #e02e2e). */
  function accentForMode(seed, resolved) {
    var hsl = hexToHsl(seed);
    if (resolved === 'light') {
      if (hsl.l >= 30 && hsl.l <= 45) return seed;
      return hslToHex(hsl.h, Math.min(100, Math.max(35, hsl.s)), Math.min(42, Math.max(18, Math.round(hsl.l * 0.55))));
    }
    if (hsl.l >= 28 && hsl.l <= 82) return seed;
    return hslToHex(hsl.h, hsl.s, Math.min(82, Math.max(28, hsl.l)));
  }

  /* ---------------- resolution ---------------- */
  var sysDark = window.matchMedia('(prefers-color-scheme: dark)');
  function resolveMode() {
    if (lw.mode === 'system') return sysDark.matches ? 'dark' : 'light';
    if (lw.mode === 'amoled') return 'dark';
    return lw.mode;
  }
  function presetByKey(key) {
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].key === key) return PRESETS[i];
    return null;
  }
  function accentSeed(resolved) {
    if (lw.signature) return SIGNATURE[resolved] || SIGNATURE.dark;
    if (lw.accent === 'mono') return MONO_SEED;
    if (lw.accent === 'dynamic' && lw.dynamicSeed) return lw.dynamicSeed;
    if (lw.preset === 'custom') return lw.custom || '#E03030';
    var p = presetByKey(lw.preset);
    return p ? p.seed : '#E03030';
  }

  var origSetTheme = (typeof window.setTheme === 'function') ? window.setTheme : null;
  var syncingFromLw = false;
  var animT = null;

  function applyLw(animate) {
    var resolved = resolveMode();
    var b = document.body;
    b.dataset.lwMode = lw.mode;
    b.dataset.lwResolved = resolved;
    b.dataset.lwAmoled = (lw.mode === 'amoled') ? 'on' : 'off';
    b.dataset.lwGlass = lw.glass ? 'on' : 'off';
    b.dataset.lwSignature = lw.signature ? 'on' : 'off';
    b.dataset.lwAccentMode = lw.signature ? 'manual' : lw.accent;
    b.dataset.lwAccentActive = 'on';
    var seed = accentSeed(resolved);
    var acc = accentForMode(seed, resolved);
    b.style.setProperty('--lw-accent', acc);
    b.style.setProperty('--lw-accent-soft', rgbaHex(acc, resolved === 'light' ? 0.14 : 0.16));
    b.style.setProperty('--lw-on-accent', lw.signature
      ? (resolved === 'light' ? '#FFFFFF' : '#012226')
      : (luminance(acc) > 0.55 ? '#0B0B0D' : '#FFFFFF'));
    /* Keep the app's own theme in sync (icons, toasts, gooey bar) via
       its own setTheme(); only when the resolved theme actually differs. */
    if (b.dataset.theme !== resolved && origSetTheme) {
      syncingFromLw = true;
      try { origSetTheme(resolved); } finally { syncingFromLw = false; }
    }
    if (animate !== false) {
      b.classList.add('lw-animating');
      clearTimeout(animT);
      animT = setTimeout(function () { b.classList.remove('lw-animating'); }, 650);
    }
  }

  function refreshSettingsModal() {
    try {
      var root = document.getElementById('modalRoot');
      if (root && root.innerHTML) {
        var h = root.querySelector('.modal-head h2');
        if (h && h.textContent.trim() === 'Settings' && typeof window.openSettings === 'function') {
          window.openSettings();
        }
      }
    } catch (e) { /* modal closed mid-call */ }
  }

  /* ---------------- public setters ---------------- */
  function setMode(mode) {
    if (['system', 'dark', 'light', 'amoled'].indexOf(mode) < 0) return;
    lw.mode = mode; saveLw(); applyLw(); refreshSettingsModal();
  }
  function setPreset(key) {
    if (key === 'mono') { lw.accent = 'mono'; lw.preset = 'mono'; }
    else if (presetByKey(key)) { lw.accent = 'manual'; lw.preset = key; }
    else return;
    lw.signature = false; saveLw(); applyLw(); refreshSettingsModal();
  }
  function setCustom(hex, live) {
    if (!/^#[0-9a-fA-F]{6}$/.test(hex || '')) return;
    lw.accent = 'manual'; lw.preset = 'custom'; lw.custom = hex; lw.signature = false;
    saveLw(); applyLw();
    if (!live) refreshSettingsModal();
  }
  function setDynamic(on) {
    lw.accent = on ? 'dynamic' : 'manual'; saveLw(); applyLw(); refreshSettingsModal();
  }
  function setGlass(on) {
    lw.glass = !!on; saveLw(); applyLw(); refreshSettingsModal();
  }
  function setSignature(on) {
    lw.signature = !!on; saveLw(); applyLw(); refreshSettingsModal();
  }

  /* ---------------- keep legacy controls in sync ----------------
     Wrapping window.setTheme (header/rail toggles + Settings seg tabs):
     a user-driven dark/light switch also updates the LW mode, so the
     two systems never disagree. Calls that originate from applyLw()
     set syncingFromLw and skip the mode update. */
  if (origSetTheme && !origSetTheme.__lwWrapped) {
    var wrapped = function (t) {
      if (!syncingFromLw) { lw.mode = (t === 'light') ? 'light' : 'dark'; saveLw(); }
      origSetTheme(t);
      applyLw(false);
    };
    wrapped.__lwWrapped = true;
    window.setTheme = wrapped;
  }
  /* Legacy accent dots: body[data-accent] changes come only from the
     app's own setAccent(); adopt the color as a manual custom accent. */
  var lastLegacyAccent = document.body.dataset.accent || null;
  if (window.MutationObserver) {
    new MutationObserver(function () {
      var a = document.body.dataset.accent;
      if (a && a !== lastLegacyAccent) {
        lastLegacyAccent = a;
        var hex = LEGACY_ACCENTS[a];
        if (hex) {
          lw.accent = 'manual'; lw.preset = 'custom'; lw.custom = hex;
          lw.signature = false; saveLw(); applyLw(false); refreshSettingsModal();
        }
      }
    }).observe(document.body, { attributes: true, attributeFilter: ['data-accent'] });
  }

  /* ---------------- dynamic accent from the playing cover ---------------- */
  function setDynamicSeed(seed) {
    if (!seed || typeof seed !== 'string') return;
    if (lw.dynamicSeed === seed) return;
    lw.dynamicSeed = seed; saveLw();
    if (lw.accent === 'dynamic') applyLw(false);
  }
  function watchDynamicAccent() {
    var art = document.getElementById('mpArt');
    if (art && window.MutationObserver) {
      var lastSrc = null;
      var check = function () {
        var img = art.querySelector('img');
        var src = img ? img.getAttribute('src') : null;
        if (src && src !== lastSrc) {
          lastSrc = src;
          if (typeof window.extractPalette === 'function') {
            window.extractPalette(src, function (p) {
              if (p && p.dominant) setDynamicSeed(p.dominant);
            });
          }
        } else if (!src) { lastSrc = null; }
      };
      new MutationObserver(check).observe(art, { childList: true, subtree: true });
      check();
    }
    /* Backup: Now Playing sets --cover-color on #nowPlaying whenever it
       opens or the track changes (app.js setCoverColor). */
    var np = document.getElementById('nowPlaying');
    if (np && window.MutationObserver) {
      new MutationObserver(function () {
        setDynamicSeed(np.style.getPropertyValue('--cover-color') || null);
      }).observe(np, { attributes: true, attributeFilter: ['style'] });
    }
  }

  /* ---------------- Settings modal injection (mobile only) ---------------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  function toggleBtn(label, on, fn) {
    var b = el('button', 'btn-ghost');
    b.type = 'button';
    b.textContent = on ? 'On' : 'Off';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.addEventListener('click', fn);
    return b;
  }
  function injectLwSection(modal) {
    if (!MQ.matches) return;
    if (modal.querySelector('.lw-set-section')) return;
    var section = el('div', 'lw-set-section');
    section.appendChild(el('div', 'lw-set-title', 'LastWave theme'));

    /* Theme mode row */
    var modeRow = el('div', 'set-row');
    modeRow.appendChild(el('span', null, 'Theme mode'));
    var seg = el('div', 'seg-tabs');
    [['system', 'System'], ['dark', 'Dark'], ['light', 'Light'], ['amoled', 'AMOLED']].forEach(function (pair) {
      var b = el('button', lw.mode === pair[0] ? 'active' : '');
      b.type = 'button'; b.textContent = pair[1];
      b.addEventListener('click', function () { setMode(pair[0]); });
      seg.appendChild(b);
    });
    modeRow.appendChild(seg);
    section.appendChild(modeRow);

    /* Accent presets row: 6 presets + Mono + Custom */
    var accRow = el('div', 'set-row');
    accRow.appendChild(el('span', null, 'Accent'));
    var grid = el('div', 'lw-presets');
    var tiles = PRESETS.map(function (p) {
      return { key: p.key, name: p.name, seed: p.seed, mono: false, custom: false };
    });
    tiles.push({ key: 'mono', name: 'Mono', seed: MONO_SEED, mono: true, custom: false });
    tiles.push({ key: 'custom', name: 'Custom', seed: null, mono: false, custom: true });
    tiles.forEach(function (t) {
      var active = (!lw.signature && lw.preset === t.key &&
        ((t.key === 'mono' && lw.accent === 'mono') ||
         (t.key !== 'mono' && lw.accent === 'manual' && lw.preset === t.key) ||
         (t.key === 'custom' && lw.accent === 'manual')));
      var tile = el('button', 'lw-preset' + (active ? ' active' : ''));
      tile.type = 'button';
      tile.title = t.name;
      tile.setAttribute('aria-label', 'Accent ' + t.name);
      tile.setAttribute('aria-pressed', active ? 'true' : 'false');
      var sw = el('span', 'lw-swatches');
      if (t.custom) {
        sw.classList.add('lw-sweep');
        var input = el('input', 'lw-custom-input');
        input.type = 'color';
        input.value = /^#[0-9a-fA-F]{6}$/.test(lw.custom || '') ? lw.custom : '#E03030';
        input.setAttribute('aria-label', 'Custom accent color');
        input.addEventListener('input', function () { setCustom(input.value, true); });
        input.addEventListener('change', function () { setCustom(input.value, false); });
        tile.appendChild(sw);
        tile.appendChild(input);
      } else {
        [24, 45, 68, 85].forEach(function (tone) {
          var i = document.createElement('i');
          i.style.background = toneHex(t.seed, tone);
          sw.appendChild(i);
        });
        tile.appendChild(sw);
        tile.addEventListener('click', function () { setPreset(t.key); });
      }
      tile.appendChild(el('span', 'lw-preset-name', t.name));
      grid.appendChild(tile);
    });
    accRow.appendChild(grid);
    section.appendChild(accRow);

    /* Dynamic color row */
    var dynRow = el('div', 'set-row');
    dynRow.appendChild(el('span', null, 'Dynamic color (from cover)'));
    dynRow.appendChild(toggleBtn('dynamic', lw.accent === 'dynamic' && !lw.signature, function () {
      setDynamic(!(lw.accent === 'dynamic' && !lw.signature));
    }));
    section.appendChild(dynRow);

    /* Liquid Glass row (opt-in, Experimental) */
    var glassRow = el('div', 'set-row');
    var glassLabel = el('span', null, 'Liquid Glass');
    var tag = el('span', 'lw-tag', 'Experimental');
    glassLabel.appendChild(tag);
    glassRow.appendChild(glassLabel);
    glassRow.appendChild(toggleBtn('glass', lw.glass, function () { setGlass(!lw.glass); }));
    section.appendChild(glassRow);

    /* Signature row */
    var sigRow = el('div', 'set-row');
    sigRow.appendChild(el('span', null, 'LastWave Signature'));
    sigRow.appendChild(toggleBtn('signature', lw.signature, function () { setSignature(!lw.signature); }));
    section.appendChild(sigRow);

    section.appendChild(el('div', 'lw-set-note',
      'Mobile only — the desktop look is unchanged. Dynamic color follows the playing track\u2019s cover. ' +
      'Bit-perfect output and lossless audio are not available in the web app (320kbps AAC max).'));

    var note = modal.querySelector(':scope > .modal-note');
    if (note) modal.insertBefore(section, note);
    else modal.appendChild(section);
  }
  function watchSettingsModal() {
    var root = document.getElementById('modalRoot');
    if (!root || !window.MutationObserver) return;
    var scan = function () {
      if (!MQ.matches) return;
      var modal = root.querySelector('.modal');
      if (!modal) return;
      var h = modal.querySelector('.modal-head h2');
      if (h && h.textContent.trim() === 'Settings') injectLwSection(modal);
    };
    new MutationObserver(scan).observe(root, { childList: true, subtree: true });
    scan();
  }

  /* ---------------- nav drag-to-switch (LastWave dock behavior) ---------------- */
  function wireNavDrag() {
    var nav = document.getElementById('mobileNav');
    if (!nav || !window.PointerEvent) return;
    var drag = null;
    var lastProgClick = 0;
    nav.addEventListener('pointerdown', function (e) {
      drag = { x: e.clientX, active: nav.querySelector('.abb-btn.active') };
    });
    nav.addEventListener('pointermove', function (e) {
      if (!drag) return;
      if (Math.abs(e.clientX - drag.x) <= 8) return;
      var t = document.elementFromPoint(e.clientX, e.clientY);
      var btn = t && t.closest ? t.closest('.abb-btn[data-nav]') : null;
      if (btn && btn !== drag.active) {
        drag.active = btn;
        btn.click();
        lastProgClick = Date.now();
      }
    });
    var end = function () { drag = null; };
    nav.addEventListener('pointerup', end);
    nav.addEventListener('pointercancel', end);
    /* The pointerup click after a programmatic switch would navigate
       twice (duplicate history entry); swallow it once. isTrusted
       separates the real pointerup click (trusted) from programmatic
       btn.click() calls (untrusted) — without it, a fast drag across
       two tabs would swallow the second programmatic switch. */
    nav.addEventListener('click', function (e) {
      if (e.isTrusted && Date.now() - lastProgClick < 500) { e.stopPropagation(); e.preventDefault(); }
    }, true);
  }

  /* ---------------- init ---------------- */
  if (sysDark.addEventListener) sysDark.addEventListener('change', function () { if (lw.mode === 'system') applyLw(); });
  else if (sysDark.addListener) sysDark.addListener(function () { if (lw.mode === 'system') applyLw(); });

  applyLw(false);
  watchDynamicAccent();
  watchSettingsModal();
  wireNavDrag();

  window.LWTheme = {
    state: function () { var c = {}; for (var k in lw) c[k] = lw[k]; return c; },
    presets: PRESETS,
    setMode: setMode, setPreset: setPreset, setCustom: setCustom,
    setDynamic: setDynamic, setGlass: setGlass, setSignature: setSignature,
    apply: applyLw,
    applyDynamicSeed: setDynamicSeed,
  };
})();
