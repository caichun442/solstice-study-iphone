/* ==========================================================================
   Focus — Main Menu Hub, Centralized Configure Menu & Change Log Viewer
   Controls: UI/Dictionary Language, Disable AI Chat, Timer, Audio, Texture & Pet
   ========================================================================== */
(function (global) {
  'use strict';

  const Solstice = (global.Solstice = global.Solstice || {});

  let clockInterval = null;
  let menuCloseTimer = null;

  const APP_ICONS = {
    portal: {
      id: 'portal',
      i18nKey: 'appIconPortal',
      apple: 'icons/apple-touch-icon.png',
      icon192: 'icons/icon-192.png',
      icon512: 'icons/icon-512.png',
      manifest: 'manifest.json'
    },
    dial: {
      id: 'dial',
      i18nKey: 'appIconDial',
      apple: 'icons/icon-dial-180.png',
      icon192: 'icons/icon-dial-192.png',
      icon512: 'icons/icon-dial-512.png',
      manifest: 'manifest-dial.json'
    },
    hourglass: {
      id: 'hourglass',
      i18nKey: 'appIconHourglass',
      apple: 'icons/icon-hourglass-180.png',
      icon192: 'icons/icon-hourglass-192.png',
      icon512: 'icons/icon-hourglass-512.png',
      manifest: 'manifest-hourglass.json'
    }
  };

  function getSettings() {
    return Solstice.Storage.load().settings;
  }

  function applyAppIcon(iconId) {
    const cfg = APP_ICONS[iconId] || APP_ICONS.portal;
    const favicon = document.getElementById('app-favicon');
    if (favicon && favicon.getAttribute('href') !== cfg.icon192) {
      favicon.setAttribute('href', cfg.icon192);
    }
    const appleIcon = document.getElementById('app-apple-icon');
    if (appleIcon && appleIcon.getAttribute('href') !== cfg.apple) {
      appleIcon.setAttribute('href', cfg.apple);
    }
    const manifestLink = document.getElementById('app-manifest');
    if (manifestLink && manifestLink.getAttribute('href') !== cfg.manifest) {
      manifestLink.setAttribute('href', cfg.manifest);
    }
    const brandIcon = document.getElementById('brand-app-icon');
    if (brandIcon && brandIcon.getAttribute('src') !== cfg.icon192) {
      brandIcon.setAttribute('src', cfg.icon192);
    }
    const menuIcon = document.getElementById('menu-app-icon');
    if (menuIcon && menuIcon.getAttribute('src') !== cfg.icon192) {
      menuIcon.setAttribute('src', cfg.icon192);
    }
    document.querySelectorAll('#cfg-icon-picker [data-app-icon]').forEach(function (btn) {
      const active = btn.dataset.appIcon === cfg.id;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function setAppIcon(iconId, showFeedback) {
    const cfg = APP_ICONS[iconId] || APP_ICONS.portal;
    const prev = (Solstice.Storage.load().settings && Solstice.Storage.load().settings.appIcon) || 'portal';
    Solstice.Storage.updateSection('settings', function (s) { s.appIcon = cfg.id; });
    applyAppIcon(cfg.id);
    if (showFeedback && prev !== cfg.id && Solstice.Workspace) {
      const name = Solstice.I18n ? Solstice.I18n.t(cfg.i18nKey) : cfg.id;
      const title = Solstice.I18n ? Solstice.I18n.t('appIconUpdated') : 'App Icon Updated';
      Solstice.Workspace.showToast('✦', title, name);
    }
  }

  function applyAllSettings(emit) {
    const state = Solstice.Storage.load();
    const s = state.settings;
    const root = document.documentElement;

    // 1. Motion smoothness & tactile glass texture overrides
    root.dataset.smoothness = s.smoothness || 'ultra';
    root.style.setProperty('--glass-blur', (s.glassBlur !== undefined ? s.glassBlur : 24) + 'px');
    root.style.setProperty('--grain-opacity', String(s.grainOpacity !== undefined ? s.grainOpacity : 0.09));

    // 2. Master AI Chat & Achievements Enable / Disable switches
    const aiDisabled = s.aiEnabled === false;
    document.body.classList.toggle('is-ai-disabled', aiDisabled);
    if (aiDisabled && Solstice.Workspace) {
      Solstice.Workspace.closePanel('ai');
    }

    const achDisabled = s.achievementsEnabled === false;
    document.body.classList.toggle('is-achievements-disabled', achDisabled);
    if (achDisabled && Solstice.Workspace) {
      Solstice.Workspace.closePanel('achievements');
    }

    // Update Main Menu AI & Relics tile badges
    const menuAiTile = document.getElementById('menu-tile-ai');
    const menuAiSub = document.getElementById('menu-tile-ai-sub');
    if (menuAiTile) menuAiTile.classList.toggle('is-disabled', aiDisabled);
    if (menuAiSub) {
      menuAiSub.textContent = aiDisabled ? Solstice.I18n.t('aiDisabledTag') : 'OpenRouter Companion';
    }

    const menuRelicsTile = document.getElementById('menu-tile-relics');
    const menuRelicsSub = document.getElementById('menu-tile-relics-sub');
    if (menuRelicsTile) menuRelicsTile.classList.toggle('is-disabled', achDisabled);
    if (menuRelicsSub) {
      menuRelicsSub.textContent = achDisabled ? Solstice.I18n.t('aiDisabledTag') : 'Milestones & Scene FX';
    }

    // Update Main Menu dictionary language subtitle
    const menuDictSub = document.getElementById('menu-tile-dict-sub');
    if (menuDictSub && Solstice.I18n) {
      const cfg = Solstice.I18n.getDictLangConfig(s.dictLang);
      menuDictSub.textContent = cfg.code === 'none' ? 'English Definitions' : ('English · ' + cfg.label.split(' ')[0]);
    }

    // 3. Apply UI strings & selected App Icon
    if (Solstice.I18n) Solstice.I18n.applyUiStrings();
    applyAppIcon(s.appIcon || 'portal');

    // 4. Sync controls inside Configure panel
    syncConfigureControls();

    if (emit !== false) {
      global.dispatchEvent(new CustomEvent('solstice:settings-change', { detail: s }));
    }
  }

  function syncConfigureControls() {
    const state = Solstice.Storage.load();
    const s = state.settings;
    const t = state.timer;
    const a = state.audio;
    const atmo = state.atmosphere;
    const pet = state.pet;

    function setVal(id, val) {
      const el = document.getElementById(id);
      if (!el) return;
      if (el.type === 'checkbox') el.checked = !!val;
      else el.value = String(val);
    }

    setVal('cfg-ai-enabled', s.aiEnabled !== false);
    setVal('cfg-achievements-enabled', s.achievementsEnabled !== false);
    setVal('cfg-menu-on-start', s.showMainMenuOnStart !== false);
    setVal('cfg-fullscreen-mode', Solstice.Workspace && Solstice.Workspace.isFullscreen ? Solstice.Workspace.isFullscreen() : false);
    setVal('cfg-start-fullscreen', !!s.startInFullscreen);
    setVal('cfg-ui-lang', s.uiLang || 'en');
    setVal('cfg-dict-lang', s.dictLang || 'zh-TW');
    setVal('cfg-pet-enabled', pet && pet.enabled !== false);
    setVal('cfg-hemisphere', (atmo && atmo.hemisphere) || 'north');

    setVal('cfg-pomo-mins', t.pomoMins || 25);
    setVal('cfg-short-mins', t.shortBreakMins || 5);
    setVal('cfg-long-mins', t.longBreakMins || 15);
    setVal('cfg-deep-mins', t.deepMins || 50);
    setVal('cfg-auto-advance', !!s.autoAdvance);
    setVal('cfg-bell-enabled', s.bellEnabled !== false);
    setVal('cfg-sfx-enabled', s.sfxEnabled !== false);
    setVal('cfg-audio-autosync', a.autoSync !== false);
    setVal('cfg-master-vol', a.masterVolume !== undefined ? a.masterVolume : 0.8);

    const volLbl = document.getElementById('cfg-master-vol-val');
    if (volLbl) volLbl.textContent = Math.round((a.masterVolume !== undefined ? a.masterVolume : 0.8) * 100) + '%';

    setVal('cfg-smoothness', s.smoothness || 'ultra');
    setVal('cfg-glass-blur', s.glassBlur !== undefined ? s.glassBlur : 24);
    const blurLbl = document.getElementById('cfg-glass-blur-val');
    if (blurLbl) blurLbl.textContent = (s.glassBlur !== undefined ? s.glassBlur : 24) + 'px';

    setVal('cfg-grain-opacity', Math.round((s.grainOpacity !== undefined ? s.grainOpacity : 0.09) * 100));
    const grainLbl = document.getElementById('cfg-grain-opacity-val');
    if (grainLbl) grainLbl.textContent = Math.round((s.grainOpacity !== undefined ? s.grainOpacity : 0.09) * 100) + '%';

    setVal('cfg-parallax', Math.round((s.parallax !== undefined ? s.parallax : 1.0) * 100));
    const parLbl = document.getElementById('cfg-parallax-val');
    if (parLbl) parLbl.textContent = Math.round((s.parallax !== undefined ? s.parallax : 1.0) * 100) + '%';
  }

  function renderChangelog() {
    const box = document.getElementById('changelog-list');
    if (!box || !Solstice.I18n) return;
    const esc = Solstice.Workspace ? Solstice.Workspace.escapeHtml : function (x) { return String(x); };

    box.innerHTML = Solstice.I18n.CHANGELOG.map(function (entry) {
      return '<article class="changelog-card">' +
        '<div class="changelog-head">' +
          '<span class="changelog-ver">' + esc(entry.version) + '</span>' +
          '<span class="changelog-tag">' + esc(entry.tag) + '</span>' +
          '<span class="changelog-date">' + esc(entry.date) + '</span>' +
        '</div>' +
        '<h4 class="changelog-title">' + esc(entry.title) + '</h4>' +
        '<ul class="changelog-items">' +
          entry.items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') +
        '</ul>' +
      '</article>';
    }).join('');
  }

  function switchConfigureTab(tabName) {
    const tabs = document.getElementById('settings-tabs');
    if (!tabs) return;
    tabs.querySelectorAll('.sub-tab').forEach(function (t) {
      t.classList.toggle('is-active', t.dataset.tab === tabName);
    });
    document.querySelectorAll('.settings-pane').forEach(function (p) {
      p.classList.toggle('is-active', p.dataset.pane === tabName);
    });
  }

  function openConfigure(tabName) {
    closeMainMenu();
    syncConfigureControls();
    if (tabName) switchConfigureTab(tabName);
    if (Solstice.Workspace) Solstice.Workspace.openPanel('settings');
  }

  /* ---- MAIN MENU HUB ---- */
  function updateMenuClock() {
    const clockEl = document.getElementById('menu-live-clock');
    if (clockEl) {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      clockEl.textContent = hh + ':' + mm;
    }
    const atmoEl = document.getElementById('menu-atmo-pill');
    if (atmoEl && Solstice.ThemeEngine) {
      const atmo = Solstice.ThemeEngine.getAtmosphere();
      atmoEl.textContent = atmo.label;
    }
    syncMenuAtmoPills();
  }

  function syncMenuAtmoPills() {
    if (!Solstice.ThemeEngine) return;
    const atmo = Solstice.ThemeEngine.getAtmosphere();
    document.querySelectorAll('#menu-scene-pills [data-menu-scene]').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.menuScene === atmo.scene);
    });
    document.querySelectorAll('#menu-season-pills [data-menu-season]').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.menuSeason === atmo.seasonMode);
    });
    document.querySelectorAll('#menu-time-pills [data-menu-time]').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.menuTime === atmo.timeMode);
    });
  }

  function openMainMenu() {
    const overlay = document.getElementById('main-menu-overlay');
    if (!overlay) return;
    if (menuCloseTimer) {
      clearTimeout(menuCloseTimer);
      menuCloseTimer = null;
    }
    if (Solstice.Workspace && document.body.classList.contains('is-zen')) {
      Solstice.Workspace.setZenMode(false);
    }
    updateMenuClock();
    overlay.classList.remove('hidden');
    void overlay.offsetWidth;
    overlay.classList.add('is-visible');
    document.body.classList.add('is-menu-open');
  }

  function closeMainMenu() {
    const overlay = document.getElementById('main-menu-overlay');
    if (!overlay) return;
    if (menuCloseTimer) {
      clearTimeout(menuCloseTimer);
      menuCloseTimer = null;
    }
    overlay.classList.remove('is-visible');
    document.body.classList.remove('is-menu-open');
    menuCloseTimer = setTimeout(function () {
      menuCloseTimer = null;
      if (!overlay.classList.contains('is-visible')) {
        overlay.classList.add('hidden');
      }
    }, 340);
  }

  function isMainMenuOpen() {
    const overlay = document.getElementById('main-menu-overlay');
    return !!(overlay && overlay.classList.contains('is-visible'));
  }

  function bindConfigureEvents() {
    // Tabs inside Configure Menu
    const tabs = document.getElementById('settings-tabs');
    if (tabs) {
      tabs.addEventListener('click', function (e) {
        const tab = e.target.closest('[data-tab]');
        if (tab) switchConfigureTab(tab.dataset.tab);
      });
    }

    // Populate Dictionary language select inside Configure
    const dictSel = document.getElementById('cfg-dict-lang');
    if (dictSel && Solstice.I18n) {
      dictSel.innerHTML = Solstice.I18n.DICT_LANGUAGES.map(function (l) {
        return '<option value="' + l.code + '">' + l.label + '</option>';
      }).join('');
      dictSel.addEventListener('change', function () {
        Solstice.Storage.updateSection('settings', function (s) { s.dictLang = dictSel.value; });
        applyAllSettings(true);
      });
    }

    // UI Language
    const uiLangSel = document.getElementById('cfg-ui-lang');
    if (uiLangSel) {
      uiLangSel.addEventListener('change', function () {
        Solstice.Storage.updateSection('settings', function (s) { s.uiLang = uiLangSel.value; });
        applyAllSettings(true);
      });
    }

    // Master AI Chat Enable / Disable Toggle
    const aiToggle = document.getElementById('cfg-ai-enabled');
    if (aiToggle) {
      aiToggle.addEventListener('change', function () {
        const enabled = aiToggle.checked;
        Solstice.Storage.updateSection('settings', function (s) { s.aiEnabled = enabled; });
        applyAllSettings(true);
        if (Solstice.Workspace) {
          Solstice.Workspace.showToast(
            enabled ? '✦' : '⊘',
            enabled ? 'AI Chat Enabled' : 'AI Chat Disabled',
            enabled ? 'Focus AI is back in your dock and Dictionary.' : 'AI Chat hidden everywhere. Re-enable anytime in Configure.'
          );
        }
      });
    }

    // Master Achievements & Relics Enable / Disable Toggle
    const achToggle = document.getElementById('cfg-achievements-enabled');
    if (achToggle) {
      achToggle.addEventListener('change', function () {
        const enabled = achToggle.checked;
        Solstice.Storage.updateSection('settings', function (s) { s.achievementsEnabled = enabled; });
        applyAllSettings(true);
        if (Solstice.Workspace) {
          Solstice.Workspace.showToast(
            enabled ? '★' : '⊘',
            enabled ? 'Achievements Enabled' : 'Achievements Disabled',
            enabled ? 'Relics, XP, and streaks restored.' : 'Achievements, toasts, and XP badges hidden.'
          );
        }
      });
    }

    // Show Main Menu on Startup
    const menuStart = document.getElementById('cfg-menu-on-start');
    if (menuStart) {
      menuStart.addEventListener('change', function () {
        Solstice.Storage.updateSection('settings', function (s) { s.showMainMenuOnStart = menuStart.checked; });
      });
    }

    // Study Pet Visibility toggle inside Configure
    const petVis = document.getElementById('cfg-pet-enabled');
    if (petVis) {
      petVis.addEventListener('change', function () {
        Solstice.Storage.updateSection('pet', function (p) { p.enabled = petVis.checked; });
        const petPanelToggle = document.getElementById('pet-visible-toggle');
        if (petPanelToggle) petPanelToggle.checked = petVis.checked;
      });
    }

    // Fullscreen Mode live toggle & Start in Fullscreen preference
    const fsMode = document.getElementById('cfg-fullscreen-mode');
    if (fsMode) {
      fsMode.addEventListener('change', function () {
        if (Solstice.Workspace && Solstice.Workspace.setFullscreen) {
          Solstice.Workspace.setFullscreen(fsMode.checked);
        }
      });
    }
    const startFs = document.getElementById('cfg-start-fullscreen');
    if (startFs) {
      startFs.addEventListener('change', function () {
        Solstice.Storage.updateSection('settings', function (s) { s.startInFullscreen = startFs.checked; });
      });
    }

    // Hemisphere selector
    const hemiSel = document.getElementById('cfg-hemisphere');
    if (hemiSel) {
      hemiSel.addEventListener('change', function () {
        Solstice.Storage.updateSection('atmosphere', function (a) { a.hemisphere = hemiSel.value; });
        if (Solstice.ThemeEngine && Solstice.ThemeEngine.refresh) Solstice.ThemeEngine.refresh();
      });
    }

    // Timer durations apply button
    const applyTimerBtn = document.getElementById('btn-cfg-apply-timer');
    if (applyTimerBtn) {
      applyTimerBtn.addEventListener('click', function () {
        const p = Math.max(1, Math.min(180, parseInt(document.getElementById('cfg-pomo-mins').value, 10) || 25));
        const sb = Math.max(1, Math.min(60, parseInt(document.getElementById('cfg-short-mins').value, 10) || 5));
        const lb = Math.max(1, Math.min(90, parseInt(document.getElementById('cfg-long-mins').value, 10) || 15));
        const dp = Math.max(5, Math.min(180, parseInt(document.getElementById('cfg-deep-mins').value, 10) || 50));
        Solstice.Storage.updateSection('timer', function (t) {
          t.pomoMins = p;
          t.shortBreakMins = sb;
          t.longBreakMins = lb;
          t.deepMins = dp;
        });
        if (Solstice.Timer && Solstice.Timer.reset) Solstice.Timer.reset();
        if (Solstice.Workspace) Solstice.Workspace.showToast('⏱', 'Timer Defaults Updated', 'Pomodoro ' + p + 'm · Short ' + sb + 'm · Long ' + lb + 'm · Deep ' + dp + 'm');
      });
    }

    // Auto-advance, Bell, SFX, Auto-Sync Audio
    const autoAdv = document.getElementById('cfg-auto-advance');
    if (autoAdv) autoAdv.addEventListener('change', function () {
      Solstice.Storage.updateSection('settings', function (s) { s.autoAdvance = autoAdv.checked; });
    });

    const bellEn = document.getElementById('cfg-bell-enabled');
    if (bellEn) bellEn.addEventListener('change', function () {
      Solstice.Storage.updateSection('settings', function (s) { s.bellEnabled = bellEn.checked; });
    });

    const sfxEn = document.getElementById('cfg-sfx-enabled');
    if (sfxEn) sfxEn.addEventListener('change', function () {
      Solstice.Storage.updateSection('settings', function (s) { s.sfxEnabled = sfxEn.checked; });
    });

    const audioSync = document.getElementById('cfg-audio-autosync');
    if (audioSync) audioSync.addEventListener('change', function () {
      Solstice.Storage.updateSection('audio', function (a) { a.autoSync = audioSync.checked; });
      const musicCheck = document.getElementById('audio-autosync');
      if (musicCheck) musicCheck.checked = audioSync.checked;
    });

    const masterVol = document.getElementById('cfg-master-vol');
    if (masterVol) masterVol.addEventListener('input', function () {
      const v = parseFloat(masterVol.value);
      const lbl = document.getElementById('cfg-master-vol-val');
      if (lbl) lbl.textContent = Math.round(v * 100) + '%';
      const musicVol = document.getElementById('master-volume');
      if (musicVol) musicVol.value = String(v);
      if (Solstice.SynthEngine) Solstice.SynthEngine.setMasterVolume(v);
      Solstice.Storage.updateSection('audio', function (a) { a.masterVolume = v; });
    });

    // Motion smoothness & Glass Texture sliders
    const smoothSel = document.getElementById('cfg-smoothness');
    if (smoothSel) smoothSel.addEventListener('change', function () {
      Solstice.Storage.updateSection('settings', function (s) { s.smoothness = smoothSel.value; });
      applyAllSettings(true);
    });

    const blurSlider = document.getElementById('cfg-glass-blur');
    if (blurSlider) blurSlider.addEventListener('input', function () {
      const px = parseInt(blurSlider.value, 10) || 24;
      Solstice.Storage.updateSection('settings', function (s) { s.glassBlur = px; });
      applyAllSettings(false);
    });

    const grainSlider = document.getElementById('cfg-grain-opacity');
    if (grainSlider) grainSlider.addEventListener('input', function () {
      const val = (parseInt(grainSlider.value, 10) || 0) / 100;
      Solstice.Storage.updateSection('settings', function (s) { s.grainOpacity = val; });
      applyAllSettings(false);
    });

    const parSlider = document.getElementById('cfg-parallax');
    if (parSlider) parSlider.addEventListener('input', function () {
      const val = (parseInt(parSlider.value, 10) || 0) / 100;
      Solstice.Storage.updateSection('settings', function (s) { s.parallax = val; });
      applyAllSettings(false);
    });

    // App Icon 3-photo picker inside Configure
    const iconPicker = document.getElementById('cfg-icon-picker');
    if (iconPicker) {
      iconPicker.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-app-icon]');
        if (!btn) return;
        setAppIcon(btn.dataset.appIcon, true);
      });
    }

    // Utility buttons inside Configure
    const openMenuBtn = document.getElementById('btn-cfg-open-menu');
    if (openMenuBtn) openMenuBtn.addEventListener('click', function () {
      if (Solstice.Workspace) Solstice.Workspace.closePanel('settings');
      openMainMenu();
    });

    const resetLayoutBtn = document.getElementById('btn-cfg-reset-layout');
    if (resetLayoutBtn) resetLayoutBtn.addEventListener('click', function () {
      if (Solstice.Workspace) Solstice.Workspace.resetLayout();
    });
  }

  function bindMainMenuEvents() {
    // Top bar Brand button opens Main Menu; Top bar Gear button opens Configure
    const brandBtn = document.getElementById('btn-open-main-menu');
    if (brandBtn) brandBtn.addEventListener('click', openMainMenu);

    const cfgBtn = document.getElementById('btn-open-configure');
    if (cfgBtn) cfgBtn.addEventListener('click', function () {
      if (Solstice.Workspace) Solstice.Workspace.togglePanel('settings');
      syncConfigureControls();
    });

    const menuIconBtn = document.getElementById('btn-menu-app-icon');
    if (menuIconBtn) menuIconBtn.addEventListener('click', function () {
      openConfigure('general');
      const card = document.getElementById('cfg-app-icon-card');
      if (card && card.scrollIntoView) {
        setTimeout(function () { card.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 80);
      }
    });

    const startBtn = document.getElementById('btn-menu-start');
    if (startBtn) startBtn.addEventListener('click', function () {
      closeMainMenu();
      if (Solstice.Workspace) Solstice.Workspace.openPanel('timer');
    });

    const closeBtn = document.getElementById('btn-menu-close');
    if (closeBtn) closeBtn.addEventListener('click', closeMainMenu);

    // Clicking dark backdrop around the card closes Main Menu cleanly
    const overlay = document.getElementById('main-menu-overlay');
    if (overlay) {
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay) closeMainMenu();
      });
    }

    // Main Menu Launch Tiles
    document.querySelectorAll('[data-menu-launch]').forEach(function (tile) {
      tile.addEventListener('click', function () {
        const target = tile.dataset.menuLaunch;
        if (target === 'ai' && getSettings().aiEnabled === false) {
          openConfigure('general');
          return;
        }
        if (target === 'achievements' && getSettings().achievementsEnabled === false) {
          openConfigure('general');
          return;
        }
        if (target === 'changelog') {
          openConfigure('changelog');
          return;
        }
        if (target === 'settings') {
          openConfigure('general');
          return;
        }
        closeMainMenu();
        if (Solstice.Workspace) Solstice.Workspace.openPanel(target);
      });
    });

    // Quick Atmosphere Strip inside Main Menu
    const scRow = document.getElementById('menu-scene-pills');
    if (scRow) scRow.addEventListener('click', function (e) {
      const b = e.target.closest('[data-menu-scene]');
      if (b && Solstice.ThemeEngine) Solstice.ThemeEngine.setScene(b.dataset.menuScene);
    });
    const seRow = document.getElementById('menu-season-pills');
    if (seRow) seRow.addEventListener('click', function (e) {
      const b = e.target.closest('[data-menu-season]');
      if (b && Solstice.ThemeEngine) Solstice.ThemeEngine.setSeasonMode(b.dataset.menuSeason);
    });
    const tiRow = document.getElementById('menu-time-pills');
    if (tiRow) tiRow.addEventListener('click', function (e) {
      const b = e.target.closest('[data-menu-time]');
      if (b && Solstice.ThemeEngine) Solstice.ThemeEngine.setTimeMode(b.dataset.menuTime);
    });

    global.addEventListener('solstice:atmosphere-change', updateMenuClock);
  }

  function init() {
    renderChangelog();
    bindConfigureEvents();
    bindMainMenuEvents();
    applyAllSettings(false);
    updateMenuClock();
    clockInterval = setInterval(updateMenuClock, 15000);

    // Show Main Menu smoothly on launch if enabled
    if (getSettings().showMainMenuOnStart !== false) {
      openMainMenu();
    }
  }

  Solstice.Settings = {
    init: init,
    applyAllSettings: applyAllSettings,
    setAppIcon: setAppIcon,
    openConfigure: openConfigure,
    openMainMenu: openMainMenu,
    closeMainMenu: closeMainMenu,
    isMainMenuOpen: isMainMenuOpen
  };
})(window);
