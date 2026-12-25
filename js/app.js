/* ==========================================================================
   Solstice Study — Application Bootstrap & Global Keyboard Shortcuts
   ========================================================================== */
(function (global) {
  'use strict';

  const Solstice = (global.Solstice = global.Solstice || {});

  function bindShortcuts() {
    document.addEventListener('keydown', function (e) {
      const tag = (e.target && e.target.tagName) || '';
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);

      if (e.key === 'Escape' && document.body.classList.contains('is-zen')) {
        Solstice.Workspace.setZenMode(false);
        return;
      }
      if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (Solstice.Timer) Solstice.Timer.toggle();
      } else if (e.key === 'm' || e.key === 'M') {
        Solstice.Workspace.togglePanel('music');
      } else if (e.key === 'd' || e.key === 'D') {
        Solstice.Workspace.togglePanel('dictionary');
      } else if (e.key === 'a' || e.key === 'A') {
        Solstice.Workspace.togglePanel('ai');
      } else if (e.key === 'p' || e.key === 'P') {
        Solstice.Workspace.togglePanel('pet');
      } else if (e.key === 'z' || e.key === 'Z') {
        Solstice.Workspace.setZenMode(!document.body.classList.contains('is-zen'));
      }
    });
  }

  function boot() {
    // Ordered initialization so downstream modules always receive live atmosphere & state
    Solstice.ThemeEngine.init();
    Solstice.WorldEngine.init();
    Solstice.MusicPlayer.init();
    Solstice.Timer.init();
    Solstice.Achievements.init();
    Solstice.Dictionary.init();
    Solstice.AIChat.init();
    Solstice.Workspace.init();
    if (Solstice.Pet) Solstice.Pet.init();
    bindShortcuts();

    // Register offline PWA service worker on HTTPS / localhost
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
