/* ==========================================================================
   Solstice Study — Unified Atmosphere Token Engine
   Synchronizes Scene × Season × TimeOfDay across Canvas, Glass UI & AI Chat
   ========================================================================== */
(function (global) {
  'use strict';

  const Solstice = (global.Solstice = global.Solstice || {});

  const SCENE_META = {
    cozy: { name: 'Study', fullName: 'Cozy Study Window', emblem: '🕯', moodHint: 'warm desk shelter' },
    lakeside: { name: 'Lakeside', fullName: 'Mountain Lakeside', emblem: '⛰', moodHint: 'alpine stillness' },
    zen: { name: 'Zen', fullName: 'Zen Courtyard', emblem: '🎐', moodHint: 'tranquil pavilion' },
    observatory: { name: 'Observatory', fullName: 'Starlit Observatory', emblem: '✦', moodHint: 'celestial dome' }
  };

  const SEASON_META = {
    spring: { name: 'Spring', tintRgb: [242, 168, 192], foliageA: '#f4a9c4', foliageB: '#7ab98d', accentDay: '#d15a85', accentDark: '#f5a9c4' },
    summer: { name: 'Summer', tintRgb: [94, 194, 178], foliageA: '#3d9970', foliageB: '#72be8e', accentDay: '#1c8c7c', accentDark: '#6ee2c5' },
    autumn: { name: 'Autumn', tintRgb: [232, 134, 74], foliageA: '#d96b38', foliageB: '#e8a247', accentDay: '#c45a28', accentDark: '#f3a461' },
    winter: { name: 'Winter', tintRgb: [138, 186, 232], foliageA: '#9eb8d0', foliageB: '#dce8f5', accentDay: '#356ea8', accentDark: '#9bc9f8' }
  };

  const TIME_META = {
    day: { name: 'Day' },
    dusk: { name: 'Dusk' },
    night: { name: 'Night' }
  };

  // Curated sky gradients per Season × Time
  const SKY_PALETTES = {
    spring: {
      day:   ['#7db7e8', '#b7daf5', '#f9e3e8'],
      dusk:  ['#3c3464', '#9e5d84', '#f7b29c'],
      night: ['#0c1224', '#1a2340', '#2c2f4f']
    },
    summer: {
      day:   ['#3a8cd4', '#79c2ee', '#d8f1f4'],
      dusk:  ['#283366', '#ba5d67', '#f6b36c'],
      night: ['#071222', '#0f2239', '#19394e']
    },
    autumn: {
      day:   ['#6695c4', '#b4c9dc', '#f5dcc0'],
      dusk:  ['#33213e', '#9c4347', '#ec9a5a'],
      night: ['#13101e', '#261b2e', '#3a2736']
    },
    winter: {
      day:   ['#7ca2c9', '#bdd4e8', '#edf4fa'],
      dusk:  ['#202a4b', '#665c87', '#d89b9d'],
      night: ['#090f1d', '#132038', '#1f324f']
    }
  };

  // Curated sky gradients per Season × Time
  // Scene-specific glass hue & accent modifiers
  const SCENE_MODIFIERS = {
    cozy:        { warmShift: 1, glassRgbDark: [18, 16, 25], glassRgbLight: [252, 249, 244], accentOverrideDark: '#f3b56c' },
    lakeside:    { warmShift: 0.3, glassRgbDark: [12, 20, 30], glassRgbLight: [246, 250, 253], accentOverrideDark: null },
    zen:         { warmShift: 0.5, glassRgbDark: [15, 22, 22], glassRgbLight: [250, 250, 246], accentOverrideDark: null },
    observatory: { warmShift: 0, glassRgbDark: [11, 15, 32], glassRgbLight: [18, 25, 48], forceDark: true, accentOverrideDark: '#9cb7ff' }
  };

  function detectRealSeason(hemisphere) {
    const m = new Date().getMonth(); // 0-11
    let s;
    if (m === 11 || m === 0 || m === 1) s = 'winter';
    else if (m >= 2 && m <= 4) s = 'spring';
    else if (m >= 5 && m <= 7) s = 'summer';
    else s = 'autumn';

    if (hemisphere === 'south') {
      const flip = { winter: 'summer', summer: 'winter', spring: 'autumn', autumn: 'spring' };
      return flip[s];
    }
    return s;
  }

  function detectRealTime() {
    const h = new Date().getHours();
    if (h >= 6 && h < 17) return 'day';
    if (h >= 17 && h < 20) return 'dusk';
    return 'night';
  }

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const n = parseInt(clean, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function mixRgb(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }

  function rgba(rgb, alpha) {
    return 'rgba(' + rgb[0] + ', ' + rgb[1] + ', ' + rgb[2] + ', ' + alpha + ')';
  }

  let currentAtmosphere = null;

  function computeAtmosphere() {
    const state = Solstice.Storage.load().atmosphere;
    const scene = SCENE_META[state.scene] ? state.scene : 'cozy';
    const season = state.seasonMode === 'auto' ? detectRealSeason(state.hemisphere) : state.seasonMode;
    const time = state.timeMode === 'auto' ? detectRealTime() : state.timeMode;
    const mod = SCENE_MODIFIERS[scene];
    const sMeta = SEASON_META[season];

    const isLight = time === 'day' && !mod.forceDark;
    const sky = SKY_PALETTES[season][time].slice();

    // Observatory deepens daytime sky into high-altitude sapphire zenith
    if (scene === 'observatory' && time === 'day') {
      sky[0] = '#101d3c';
      sky[1] = '#233c6e';
      sky[2] = '#5575a8';
    }

    // Warm light bleed from interactive scene lamp / hearth / lantern
    const lightBoost =
      (scene === 'cozy' && state.lampOn) ||
      (scene === 'lakeside' && state.cabinLit) ||
      (scene === 'zen' && state.lanternOn);

    // Compute unified accent color
    let accentHex = isLight ? sMeta.accentDay : sMeta.accentDark;
    if (!isLight && scene === 'cozy' && state.lampOn && time !== 'day') {
      accentHex = '#f5b971';
    } else if (!isLight && scene === 'observatory') {
      accentHex = season === 'autumn' ? '#f0b878' : (season === 'spring' ? '#e6a8dc' : '#9bbaff');
    } else if (time === 'dusk') {
      accentHex = season === 'winter' ? '#e7a8b4' : '#f5a976';
    }
    const accentRgb = hexToRgb(accentHex);

    // Compute glass & environment-paired AI chat colors (high contrast across Day, Dusk & Night)
    const baseGlassRgb = isLight
      ? mixRgb(mod.glassRgbLight, sMeta.tintRgb, 0.10)
      : mixRgb(mod.glassRgbDark, sMeta.tintRgb, time === 'dusk' ? 0.14 : 0.09);

    const warmGlassRgb = (!isLight && lightBoost && scene === 'cozy')
      ? mixRgb(baseGlassRgb, [78, 48, 24], 0.20)
      : baseGlassRgb;

    const glassBg = rgba(warmGlassRgb, isLight ? 0.78 : (time === 'dusk' ? 0.68 : 0.62));
    const glassBgStrong = rgba(warmGlassRgb, isLight ? 0.90 : 0.86);
    const glassBgSubtle = isLight ? 'rgba(20, 26, 38, 0.075)' : 'rgba(255, 255, 255, 0.07)';
    const glassBorder = isLight ? rgba(mixRgb([26, 34, 48], accentRgb, 0.25), 0.20) : rgba(mixRgb([255, 255, 255], accentRgb, 0.38), 0.20);
    const glassBorderStrong = isLight ? rgba(mixRgb([26, 34, 48], accentRgb, 0.4), 0.34) : rgba(mixRgb([255, 255, 255], accentRgb, 0.52), 0.35);
    const specular = isLight ? rgba([255, 255, 255], 0.72) : rgba(mixRgb([255, 255, 255], accentRgb, 0.55), 0.24);

    // Chat box specifically tuned to bleed the sky & season tint seamlessly while staying crystal readable
    const skyMidRgb = hexToRgb(sky[1]);
    const chatRgb = mixRgb(warmGlassRgb, skyMidRgb, isLight ? 0.09 : (time === 'dusk' ? 0.16 : 0.18));
    const chatBg = rgba(chatRgb, isLight ? 0.82 : (time === 'dusk' ? 0.72 : 0.65));
    const chatHeaderBg = 'linear-gradient(135deg, ' + rgba(accentRgb, isLight ? 0.20 : 0.22) + ', ' + rgba(skyMidRgb, isLight ? 0.15 : 0.16) + ')';
    const chatUserBg = rgba(accentRgb, isLight ? 0.20 : 0.24);
    const chatUserBorder = rgba(accentRgb, isLight ? 0.45 : 0.44);
    const chatAiBg = isLight ? 'rgba(255, 255, 255, 0.66)' : 'rgba(255, 255, 255, 0.085)';
    const chatAiBorder = isLight ? 'rgba(24, 30, 42, 0.12)' : rgba(mixRgb([255, 255, 255], sMeta.tintRgb, 0.3), 0.16);
    const chatInputBg = isLight ? 'rgba(255, 255, 255, 0.68)' : rgba(mixRgb(chatRgb, [6, 9, 16], 0.48), 0.58);
    const chatCodeBg = isLight ? 'rgba(20, 26, 40, 0.09)' : 'rgba(6, 9, 16, 0.62)';

    return {
      scene: scene,
      season: season,
      time: time,
      seasonMode: state.seasonMode,
      timeMode: state.timeMode,
      polarity: isLight ? 'light' : 'dark',
      lampOn: !!state.lampOn,
      cabinLit: !!state.cabinLit,
      lanternOn: !!state.lanternOn,
      lightBoost: !!lightBoost,
      sceneMeta: SCENE_META[scene],
      seasonMeta: sMeta,
      timeMeta: TIME_META[time],
      label: sMeta.name + ' ' + TIME_META[time].name + ' · ' + SCENE_META[scene].name,
      shortLabel: sMeta.name + ' ' + TIME_META[time].name,
      sky: sky,
      accentHex: accentHex,
      accentRgb: accentRgb,
      css: {
        '--glass-bg': glassBg,
        '--glass-bg-strong': glassBgStrong,
        '--glass-bg-subtle': glassBgSubtle,
        '--glass-border': glassBorder,
        '--glass-border-strong': glassBorderStrong,
        '--glass-specular': specular,
        '--glass-shadow': isLight
          ? '0 22px 48px -16px rgba(24, 34, 52, 0.20), inset 0 1px 0 rgba(255, 255, 255, 0.72)'
          : '0 24px 56px -14px rgba(3, 6, 16, 0.60), inset 0 1px 0 rgba(255, 255, 255, 0.14)',
        '--grain-opacity': isLight ? '0.06' : '0.10',
        '--text-primary': isLight ? '#141b26' : '#f8f5ef',
        '--text-secondary': isLight ? 'rgba(20, 27, 38, 0.84)' : 'rgba(244, 239, 231, 0.86)',
        '--text-muted': isLight ? 'rgba(20, 27, 38, 0.62)' : 'rgba(226, 220, 210, 0.64)',
        '--accent': accentHex,
        '--accent-contrast': isLight ? '#ffffff' : '#131110',
        '--accent-soft': rgba(accentRgb, isLight ? 0.16 : 0.18),
        '--accent-glow': rgba(accentRgb, isLight ? 0.34 : 0.44),
        '--chat-bg': chatBg,
        '--chat-header-bg': chatHeaderBg,
        '--chat-user-bg': chatUserBg,
        '--chat-user-border': chatUserBorder,
        '--chat-ai-bg': chatAiBg,
        '--chat-ai-border': chatAiBorder,
        '--chat-input-bg': chatInputBg,
        '--chat-code-bg': chatCodeBg
      }
    };
  }

  function applyAtmosphere(emitEvent) {
    const atmo = computeAtmosphere();
    currentAtmosphere = atmo;

    const root = document.documentElement;
    root.dataset.scene = atmo.scene;
    root.dataset.season = atmo.season;
    root.dataset.time = atmo.time;
    root.dataset.polarity = atmo.polarity;

    Object.keys(atmo.css).forEach(function (prop) {
      root.style.setProperty(prop, atmo.css[prop]);
    });

    // Update top bar active button states
    syncControlButtons(atmo);

    // Update live atmosphere badges across panels
    const timerTag = document.getElementById('timer-atmosphere-tag');
    if (timerTag) timerTag.textContent = atmo.label;

    const mobileAtmoLbl = document.getElementById('mobile-atmo-label');
    if (mobileAtmoLbl) mobileAtmoLbl.textContent = atmo.sceneMeta.name + ' · ' + atmo.shortLabel;

    const aiBadge = document.getElementById('ai-atmosphere-badge');
    if (aiBadge) aiBadge.textContent = 'Paired · ' + atmo.label;

    const aiEmblem = document.getElementById('ai-emblem');
    if (aiEmblem) aiEmblem.textContent = atmo.sceneMeta.emblem;

    root.style.setProperty('--sky-top', atmo.sky[0]);
    const metaTheme = document.getElementById('meta-theme-color');
    if (metaTheme) metaTheme.setAttribute('content', atmo.sky[0]);

    if (emitEvent !== false) {
      global.dispatchEvent(new CustomEvent('solstice:atmosphere-change', { detail: atmo }));
    }
    return atmo;
  }

  function syncControlButtons(atmo) {
    document.querySelectorAll('#scene-selector .seg-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.scene === atmo.scene);
    });
    document.querySelectorAll('#season-selector .seg-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.season === atmo.seasonMode);
    });
    document.querySelectorAll('#time-selector .seg-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.time === atmo.timeMode);
    });
  }

  function setScene(scene) {
    if (!SCENE_META[scene]) return;
    Solstice.Storage.updateSection('atmosphere', function (a) { a.scene = scene; });
    applyAtmosphere(true);
  }

  function setSeasonMode(mode) {
    if (mode !== 'auto' && !SEASON_META[mode]) return;
    Solstice.Storage.updateSection('atmosphere', function (a) { a.seasonMode = mode; });
    applyAtmosphere(true);
  }

  function setTimeMode(mode) {
    if (mode !== 'auto' && !TIME_META[mode]) return;
    Solstice.Storage.updateSection('atmosphere', function (a) { a.timeMode = mode; });
    applyAtmosphere(true);
  }

  function togglePropLight(key) {
    let newVal = true;
    Solstice.Storage.updateSection('atmosphere', function (a) {
      a[key] = !a[key];
      newVal = a[key];
    });
    applyAtmosphere(true);
    return newVal;
  }

  function init() {
    applyAtmosphere(false);

    // Bind top bar selectors
    const sceneSel = document.getElementById('scene-selector');
    if (sceneSel) {
      sceneSel.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-scene]');
        if (btn) setScene(btn.dataset.scene);
      });
    }

    const seasonSel = document.getElementById('season-selector');
    if (seasonSel) {
      seasonSel.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-season]');
        if (btn) setSeasonMode(btn.dataset.season);
      });
    }

    const timeSel = document.getElementById('time-selector');
    if (timeSel) {
      timeSel.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-time]');
        if (btn) setTimeMode(btn.dataset.time);
      });
    }

    // Re-check clock every 60s if in auto mode
    setInterval(function () {
      const state = Solstice.Storage.load().atmosphere;
      if (state.timeMode === 'auto' || state.seasonMode === 'auto') {
        const prev = currentAtmosphere;
        const next = computeAtmosphere();
        if (!prev || prev.time !== next.time || prev.season !== next.season) {
          applyAtmosphere(true);
        }
      }
    }, 60000);
  }

  Solstice.ThemeEngine = {
    init: init,
    refresh: function () { return applyAtmosphere(true); },
    getAtmosphere: function () { return currentAtmosphere || computeAtmosphere(); },
    setScene: setScene,
    setSeasonMode: setSeasonMode,
    setTimeMode: setTimeMode,
    togglePropLight: togglePropLight,
    SCENE_META: SCENE_META,
    SEASON_META: SEASON_META
  };
})(window);
