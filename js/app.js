/* ==========================================================================
   Focus — Application Bootstrap & Global Keyboard Shortcuts
   ========================================================================== */
(function (global) {
  'use strict';

  const Solstice = (global.Solstice = global.Solstice || {});

  function bindShortcuts() {
    document.addEventListener('keydown', function (e) {
      const tag = (e.target && e.target.tagName) || '';
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);

      if (e.key === 'F11' || (e.altKey && e.key === 'Enter' && !isTyping)) {
        e.preventDefault();
        if (Solstice.Workspace && Solstice.Workspace.toggleFullscreen) {
          Solstice.Workspace.toggleFullscreen();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (Solstice.Settings && Solstice.Settings.isMainMenuOpen()) {
          Solstice.Settings.closeMainMenu();
          return;
        }
        if (document.body.classList.contains('is-zen')) {
          Solstice.Workspace.setZenMode(false);
          return;
        }
        if (!isTyping && Solstice.Workspace && Solstice.Workspace.isFullscreen && Solstice.Workspace.isFullscreen()) {
          Solstice.Workspace.setFullscreen(false);
          return;
        }
      }
      if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

      const settings = Solstice.Storage.load().settings || {};
      if (e.code === 'Space' && !(Solstice.Settings && Solstice.Settings.isMainMenuOpen())) {
        e.preventDefault();
        if (Solstice.Timer) Solstice.Timer.toggle();
      } else if (e.key === 'm' || e.key === 'M') {
        Solstice.Workspace.togglePanel('music');
      } else if (e.key === 'd' || e.key === 'D') {
        Solstice.Workspace.togglePanel('dictionary');
      } else if ((e.key === 'a' || e.key === 'A') && settings.aiEnabled !== false) {
        Solstice.Workspace.togglePanel('ai');
      } else if (e.key === 'p' || e.key === 'P') {
        Solstice.Workspace.togglePanel('pet');
      } else if (e.key === 'h' || e.key === 'H') {
        if (Solstice.Settings) {
          if (Solstice.Settings.isMainMenuOpen()) Solstice.Settings.closeMainMenu();
          else Solstice.Settings.openMainMenu();
        }
      } else if (e.key === ',') {
        if (Solstice.Settings) Solstice.Settings.openConfigure('general');
      } else if (e.key === 'z' || e.key === 'Z') {
        Solstice.Workspace.setZenMode(!document.body.classList.contains('is-zen'));
      }
    });
  }

  function bindAntiZoomGuards() {
    // Block iOS Safari pinch-to-zoom WebKit gesture events
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (evName) {
      document.addEventListener(evName, function (e) {
        e.preventDefault();
      }, { passive: false });
    });

    // Block multi-finger pinch zoom while keeping single-finger scrolling intact
    function preventPinch(e) {
      if (e.touches && e.touches.length > 1 && e.cancelable) {
        e.preventDefault();
      }
    }
    document.addEventListener('touchstart', preventPinch, { passive: false });
    document.addEventListener('touchmove', preventPinch, { passive: false });

    // Block desktop trackpad pinch / Ctrl+wheel zoom
    document.addEventListener('wheel', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.cancelable) {
        e.preventDefault();
      }
    }, { passive: false });

    // Block browser zoom hotkeys (Ctrl/Cmd + +, -, =, 0) inside the app
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        const k = e.key;
        if (k === '+' || k === '-' || k === '=' || k === '0') {
          e.preventDefault();
        }
      }
    });
  }

  function boot() {
    Solstice.ThemeEngine.init();
    Solstice.WorldEngine.init();
    Solstice.MusicPlayer.init();
    Solstice.Timer.init();
    Solstice.Achievements.init();
    Solstice.Dictionary.init();
    Solstice.AIChat.init();
    Solstice.Workspace.init();
    if (Solstice.Pet) Solstice.Pet.init();
    if (Solstice.Settings) Solstice.Settings.init();
    bindAntiZoomGuards();
    bindShortcuts();

    if ('serviceWorker' in navigator && (global.location.protocol === 'https:' || global.location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
