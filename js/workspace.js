/* ==========================================================================
   Solstice Study — Spatial Workspace Manager
   Draggable + 8-Direction Resizable panels, focus stacking, tactile glass & Zen
   ========================================================================== */
(function (global) {
  'use strict';

  const Solstice = (global.Solstice = global.Solstice || {});

  let topZ = 24;
  let desktopFullscreen = false;
  const panels = {};

  const PANEL_MIN_SIZES = {
    timer:        { w: 268, h: 350 },
    ai:           { w: 288, h: 320 },
    music:        { w: 286, h: 310 },
    dictionary:   { w: 298, h: 330 },
    achievements: { w: 310, h: 320 },
    pet:          { w: 280, h: 310 },
    settings:     { w: 340, h: 380 }
  };

  function bringToFront(panelEl) {
    if (!panelEl) return;
    topZ += 1;
    panelEl.style.zIndex = String(topZ);
  }

  function syncDockState() {
    document.querySelectorAll('[data-toggle-panel]').forEach(function (btn) {
      const id = btn.dataset.togglePanel;
      const el = panels[id];
      btn.classList.toggle('is-active', !!(el && el.classList.contains('is-open')));
    });
  }

  function persistOpenPanels() {
    const open = Object.keys(panels).filter(function (id) {
      return panels[id].classList.contains('is-open');
    });
    Solstice.Storage.updateSection('workspace', function (w) {
      w.openPanels = open;
    });
  }

  function isMobileViewport() {
    return global.innerWidth <= 900 || global.innerHeight <= 500;
  }

  function enforceMobileSinglePanel() {
    if (!isMobileViewport()) return;
    const openIds = Object.keys(panels).filter(function (id) {
      return panels[id].classList.contains('is-open');
    });
    if (openIds.length > 1) {
      // Keep the highest z-index open panel on top, close all others so sheets never stack/overlap
      openIds.sort(function (a, b) {
        return (parseInt(panels[b].style.zIndex, 10) || 0) - (parseInt(panels[a].style.zIndex, 10) || 0);
      });
      for (let i = 1; i < openIds.length; i++) {
        panels[openIds[i]].classList.remove('is-open');
      }
      syncDockState();
    }
  }

  function setMobileAtmoDrawer(open) {
    const bar = document.getElementById('top-bar');
    const btn = document.getElementById('btn-mobile-atmo');
    if (!bar) return;
    const next = typeof open === 'boolean' ? open : !bar.classList.contains('is-atmo-open');
    bar.classList.toggle('is-atmo-open', next);
    if (btn) btn.setAttribute('aria-expanded', next ? 'true' : 'false');
  }

  function openPanel(id) {
    const el = panels[id];
    if (!el) return;
    const settings = Solstice.Storage.load().settings || {};
    if (id === 'ai' && settings.aiEnabled === false) return;
    if (id === 'achievements' && settings.achievementsEnabled === false) return;
    // On phones, keep one focused sheet open at a time so widgets never cover each other
    if (isMobileViewport()) {
      setMobileAtmoDrawer(false);
      Object.keys(panels).forEach(function (otherId) {
        if (otherId !== id) panels[otherId].classList.remove('is-open');
      });
    }
    el.classList.add('is-open');
    bringToFront(el);
    clampPanelIntoViewport(el);
    const tip = document.getElementById('world-tooltip');
    if (tip) tip.classList.remove('is-visible');
    syncDockState();
    persistOpenPanels();
  }

  function closePanel(id) {
    const el = panels[id];
    if (!el) return;
    el.classList.remove('is-open');
    syncDockState();
    persistOpenPanels();
  }

  function togglePanel(id) {
    const el = panels[id];
    if (!el) return;
    if (el.classList.contains('is-open')) {
      closePanel(id);
    } else {
      openPanel(id);
    }
  }

  function clampPanelIntoViewport(el) {
    if (!el || isMobileViewport()) return;
    const rect = el.getBoundingClientRect();
    if (el.style.width) {
      const maxW = Math.max(260, global.innerWidth - 20);
      if (parseFloat(el.style.width) > maxW) el.style.width = maxW + 'px';
    }
    if (el.style.height) {
      const maxH = Math.max(280, global.innerHeight - 96);
      if (parseFloat(el.style.height) > maxH) el.style.height = maxH + 'px';
    }
    if (el.style.left && el.style.top) {
      const maxL = Math.max(8, global.innerWidth - Math.min(rect.width, 240));
      const maxT = Math.max(64, global.innerHeight - 96);
      const left = Math.min(Math.max(8, parseFloat(el.style.left) || 20), maxL);
      const top = Math.min(Math.max(64, parseFloat(el.style.top) || 84), maxT);
      el.style.left = left + 'px';
      el.style.top = top + 'px';
    }
  }

  function makeDraggable(panelEl, id) {
    const handle = panelEl.querySelector('.panel-drag-handle');
    if (!handle) return;

    let dragging = false;
    let startX = 0;
    let startY = 0;
    let originLeft = 0;
    let originTop = 0;

    handle.addEventListener('pointerdown', function (e) {
      if (isMobileViewport()) return;
      if (e.target.closest('button, input, select, a, .resize-handle')) return;
      dragging = true;
      bringToFront(panelEl);

      const rect = panelEl.getBoundingClientRect();
      originLeft = rect.left;
      originTop = rect.top;
      startX = e.clientX;
      startY = e.clientY;

      panelEl.style.left = originLeft + 'px';
      panelEl.style.top = originTop + 'px';
      panelEl.style.right = 'auto';
      panelEl.style.bottom = 'auto';
      panelEl.classList.add('is-dragging');
      if (handle.setPointerCapture) handle.setPointerCapture(e.pointerId);
    });

    handle.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const rect = panelEl.getBoundingClientRect();
      const nextL = Math.min(Math.max(8, originLeft + dx), global.innerWidth - Math.min(rect.width, 160));
      const nextT = Math.min(Math.max(64, originTop + dy), global.innerHeight - 80);
      panelEl.style.left = nextL + 'px';
      panelEl.style.top = nextT + 'px';
    });

    function endDrag() {
      if (!dragging) return;
      dragging = false;
      panelEl.classList.remove('is-dragging');
      Solstice.Storage.updateSection('workspace', function (w) {
        w.positions[id] = {
          left: parseFloat(panelEl.style.left),
          top: parseFloat(panelEl.style.top)
        };
      });
    }

    handle.addEventListener('pointerup', endDrag);
    handle.addEventListener('pointercancel', endDrag);

    panelEl.addEventListener('pointerdown', function () {
      bringToFront(panelEl);
    });
  }

  // 8-Direction Resizing (N, S, E, W, NE, NW, SE, SW) on every floating widget
  function makeResizable(panelEl, id) {
    const dirs = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
    const mins = PANEL_MIN_SIZES[id] || { w: 280, h: 300 };

    dirs.forEach(function (dir) {
      const h = document.createElement('div');
      h.className = 'resize-handle resize-' + dir;
      h.dataset.resizeDir = dir;
      if (dir === 'se') h.title = 'Drag any edge or corner to resize widget';
      panelEl.appendChild(h);

      let resizing = false;
      let startX = 0;
      let startY = 0;
      let startRect = null;

      h.addEventListener('pointerdown', function (e) {
        if (isMobileViewport()) return;
        e.stopPropagation();
        e.preventDefault();
        resizing = true;
        bringToFront(panelEl);

        startRect = panelEl.getBoundingClientRect();
        startX = e.clientX;
        startY = e.clientY;

        panelEl.style.left = startRect.left + 'px';
        panelEl.style.top = startRect.top + 'px';
        panelEl.style.width = startRect.width + 'px';
        panelEl.style.height = startRect.height + 'px';
        panelEl.style.maxHeight = 'none';
        panelEl.style.right = 'auto';
        panelEl.style.bottom = 'auto';
        panelEl.classList.add('is-resizing');
        if (h.setPointerCapture) h.setPointerCapture(e.pointerId);
      });

      h.addEventListener('pointermove', function (e) {
        if (!resizing || !startRect) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        const maxW = Math.max(mins.w + 80, global.innerWidth - 20);
        const maxH = Math.max(mins.h + 80, global.innerHeight - 86);

        let newLeft = startRect.left;
        let newTop = startRect.top;
        let newW = startRect.width;
        let newH = startRect.height;

        if (dir.indexOf('e') !== -1) {
          newW = Math.min(maxW, Math.max(mins.w, startRect.width + dx));
        }
        if (dir.indexOf('s') !== -1) {
          newH = Math.min(maxH, Math.max(mins.h, startRect.height + dy));
        }
        if (dir.indexOf('w') !== -1) {
          const tentativeW = Math.min(maxW, Math.max(mins.w, startRect.width - dx));
          newLeft = startRect.right - tentativeW;
          if (newLeft < 8) {
            newLeft = 8;
            newW = startRect.right - 8;
          } else {
            newW = tentativeW;
          }
        }
        if (dir.indexOf('n') !== -1) {
          const tentativeH = Math.min(maxH, Math.max(mins.h, startRect.height - dy));
          newTop = startRect.bottom - tentativeH;
          if (newTop < 64) {
            newTop = 64;
            newH = startRect.bottom - 64;
          } else {
            newH = tentativeH;
          }
        }

        // Keep right/bottom inside viewport
        if (newLeft + newW > global.innerWidth - 8) {
          newW = Math.max(mins.w, global.innerWidth - 8 - newLeft);
        }
        if (newTop + newH > global.innerHeight - 12) {
          newH = Math.max(mins.h, global.innerHeight - 12 - newTop);
        }

        panelEl.style.left = Math.round(newLeft) + 'px';
        panelEl.style.top = Math.round(newTop) + 'px';
        panelEl.style.width = Math.round(newW) + 'px';
        panelEl.style.height = Math.round(newH) + 'px';
      });

      function endResize() {
        if (!resizing) return;
        resizing = false;
        panelEl.classList.remove('is-resizing');
        Solstice.Storage.updateSection('workspace', function (w) {
          w.positions[id] = {
            left: parseFloat(panelEl.style.left),
            top: parseFloat(panelEl.style.top)
          };
          w.sizes = w.sizes || {};
          w.sizes[id] = {
            width: parseFloat(panelEl.style.width),
            height: parseFloat(panelEl.style.height)
          };
        });
      }

      h.addEventListener('pointerup', endResize);
      h.addEventListener('pointercancel', endResize);
    });
  }

  function resetLayout() {
    Object.keys(panels).forEach(function (id) {
      const el = panels[id];
      el.style.left = '';
      el.style.top = '';
      el.style.right = '';
      el.style.bottom = '';
      el.style.width = '';
      el.style.height = '';
      el.style.maxHeight = '';
    });
    Solstice.Storage.updateSection('workspace', function (w) {
      w.positions = {};
      w.sizes = {};
    });
    showToast('✦', 'Workspace Reset', 'Widget sizes and positions restored to default.');
  }

  function setZenMode(enabled) {
    setMobileAtmoDrawer(false);
    document.body.classList.toggle('is-zen', enabled);
    const exitBtn = document.getElementById('btn-exit-zen');
    if (exitBtn) {
      exitBtn.classList.toggle('hidden', !enabled);
      exitBtn.textContent = isMobileViewport() ? 'Exit Zen Mode' : 'Exit Zen Mode (Z)';
    }
    const zenBtn = document.getElementById('btn-zen-mode');
    if (zenBtn) zenBtn.classList.toggle('is-active', enabled);
    Solstice.Storage.updateSection('workspace', function (w) {
      w.zenMode = enabled;
    });
  }

  // Returns rectangles of currently open panels so the Website Pet can perch/walk on top of widgets!
  function getOpenPanelRects() {
    const rects = [];
    Object.keys(panels).forEach(function (id) {
      const el = panels[id];
      if (!el || !el.classList.contains('is-open')) return;
      if (document.body.classList.contains('is-zen')) return;
      const r = el.getBoundingClientRect();
      if (r.width > 40 && r.height > 40) {
        rects.push({ id: id, left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width });
      }
    });
    return rects;
  }

  function initTactileGlassEffects() {
    let ptrX = 0;
    let ptrY = 0;
    let rafPending = false;

    function flushSpecular() {
      rafPending = false;
      const settings = Solstice.Storage.load().settings || {};
      if (settings.smoothness === 'reduced') return;
      document.querySelectorAll('.glass-panel').forEach(function (panel) {
        if (panel.offsetParent === null) return;
        const rect = panel.getBoundingClientRect();
        panel.style.setProperty('--local-px', (ptrX - rect.left) + 'px');
        panel.style.setProperty('--local-py', (ptrY - rect.top) + 'px');
      });
    }

    document.addEventListener('pointermove', function (e) {
      // Skip expensive per-panel rect reads on touch screens (prevents iOS scroll/drag jank)
      if (e.pointerType === 'touch' || isMobileViewport()) return;
      ptrX = e.clientX;
      ptrY = e.clientY;
      if (!rafPending) {
        rafPending = true;
        global.requestAnimationFrame(flushSpecular);
      }
    }, { passive: true });

    document.addEventListener('pointerdown', function (e) {
      const panel = e.target.closest('.glass-panel');
      if (!panel || panel.id === 'top-bar' || panel.classList.contains('main-menu-card') || e.target.closest('input, textarea, select, .resize-handle')) return;
      const rect = panel.getBoundingClientRect();
      const rip = document.createElement('span');
      rip.className = 'surface-ripple';
      const size = Math.max(rect.width, rect.height) * 0.45;
      rip.style.width = size + 'px';
      rip.style.height = size + 'px';
      rip.style.left = (e.clientX - rect.left) + 'px';
      rip.style.top = (e.clientY - rect.top) + 'px';
      panel.appendChild(rip);
      setTimeout(function () { rip.remove(); }, 680);
    });
  }

  function initMobileViewportSync() {
    const root = document.documentElement;
    let isTextInputFocused = false;
    let lastOrientation = global.innerWidth > global.innerHeight ? 'landscape' : 'portrait';
    let stableFullHeight = Math.max(global.innerHeight || 0, root.clientHeight || 0);

    let wasKeyboardOpen = false;

    function resetWindowScroll() {
      const vv = global.visualViewport;
      const vvShifted = vv && (Math.abs(vv.offsetTop || 0) > 0.5 || Math.abs(vv.offsetLeft || 0) > 0.5);
      if (global.scrollY !== 0 || global.scrollX !== 0 || vvShifted) {
        global.scrollTo(0, 0);
      }
      if (root.scrollTop !== 0) root.scrollTop = 0;
      if (document.body.scrollTop !== 0) document.body.scrollTop = 0;
    }

    function syncVisualViewport() {
      const orient = global.innerWidth > global.innerHeight ? 'landscape' : 'portrait';
      const rawH = Math.max(global.innerHeight || 0, root.clientHeight || 0);
      if (orient !== lastOrientation) {
        lastOrientation = orient;
        stableFullHeight = rawH;
      } else if (!isTextInputFocused && rawH > stableFullHeight - 60) {
        stableFullHeight = rawH;
      }

      const vv = global.visualViewport;
      const scale = vv ? (vv.scale || 1) : 1;
      const isZoomed = scale > 1.03;

      // Never mistake visual-viewport pinch zoom for an open virtual keyboard
      const vvh = vv && !isZoomed ? Math.round(vv.height) : (root.clientHeight || global.innerHeight);
      const vvTop = vv && !isZoomed ? Math.max(0, Math.round(vv.offsetTop)) : 0;

      const keyboardLikelyOpen = isMobileViewport() && !isZoomed && (
        (vv && stableFullHeight - vv.height > 140) ||
        isTextInputFocused
      );

      root.style.setProperty('--vvh', vvh + 'px');
      root.style.setProperty('--vv-top', keyboardLikelyOpen ? (vvTop + 'px') : '0px');
      document.body.classList.toggle('is-keyboard-open', !!keyboardLikelyOpen);

      if (!keyboardLikelyOpen) {
        resetWindowScroll();
        if (wasKeyboardOpen) {
          global.dispatchEvent(new Event('resize'));
        }
      }
      wasKeyboardOpen = !!keyboardLikelyOpen;
    }

    document.addEventListener('focusin', function (e) {
      const t = e.target;
      if (!t) return;
      const tag = t.tagName;
      if ((tag === 'INPUT' && t.type !== 'checkbox' && t.type !== 'radio' && t.type !== 'range' && t.type !== 'file') || tag === 'TEXTAREA' || tag === 'SELECT') {
        isTextInputFocused = true;
        syncVisualViewport();
      }
    });

    document.addEventListener('focusout', function () {
      isTextInputFocused = false;
      setTimeout(function () {
        resetWindowScroll();
        syncVisualViewport();
      }, 60);
      setTimeout(function () {
        resetWindowScroll();
        syncVisualViewport();
        global.dispatchEvent(new Event('resize'));
      }, 280);
    });

    if (global.visualViewport) {
      global.visualViewport.addEventListener('resize', syncVisualViewport);
      global.visualViewport.addEventListener('scroll', syncVisualViewport);
    }
    global.addEventListener('resize', syncVisualViewport);
    global.addEventListener('orientationchange', function () {
      setTimeout(function () {
        stableFullHeight = Math.max(global.innerHeight || 0, root.clientHeight || 0);
        resetWindowScroll();
        syncVisualViewport();
      }, 180);
    });
    syncVisualViewport();
  }

  function showToast(icon, title, subtitle) {
    const stack = document.getElementById('toast-stack');
    if (!stack) return;
    const card = document.createElement('div');
    card.className = 'toast-card';
    card.innerHTML =
      '<span class="toast-badge">' + icon + '</span>' +
      '<div class="toast-meta"><strong>' + escapeHtml(title) + '</strong><span>' + escapeHtml(subtitle || '') + '</span></div>';
    stack.appendChild(card);

    setTimeout(function () {
      card.classList.add('is-leaving');
      setTimeout(function () { card.remove(); }, 320);
    }, 4200);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function init() {
    const state = Solstice.Storage.load().workspace;

    document.querySelectorAll('.floating-panel[data-panel]').forEach(function (el) {
      const id = el.dataset.panel;
      panels[id] = el;
      makeDraggable(el, id);
      makeResizable(el, id);

      if (state.sizes && state.sizes[id]) {
        el.style.width = state.sizes[id].width + 'px';
        el.style.height = state.sizes[id].height + 'px';
        el.style.maxHeight = 'none';
      }
      if (state.positions && state.positions[id]) {
        el.style.left = state.positions[id].left + 'px';
        el.style.top = state.positions[id].top + 'px';
        el.style.right = 'auto';
        el.style.bottom = 'auto';
      }
      clampPanelIntoViewport(el);

      let shouldOpen = Array.isArray(state.openPanels) ? state.openPanels.indexOf(id) !== -1 : (id === 'timer' || id === 'ai');
      const cfgSettings = Solstice.Storage.load().settings || {};
      if (id === 'ai' && cfgSettings.aiEnabled === false) shouldOpen = false;
      if (id === 'achievements' && cfgSettings.achievementsEnabled === false) shouldOpen = false;
      if (id === 'settings') shouldOpen = false;
      if (isMobileViewport()) {
        const firstOpen = (Array.isArray(state.openPanels) && state.openPanels.find(function (p) {
          return !(p === 'ai' && cfgSettings.aiEnabled === false) &&
            !(p === 'achievements' && cfgSettings.achievementsEnabled === false) &&
            p !== 'settings';
        })) || 'timer';
        shouldOpen = (id === firstOpen);
      }
      el.classList.toggle('is-open', shouldOpen);
    });

    // Mobile atmosphere drawer toggle
    const mobileAtmoBtn = document.getElementById('btn-mobile-atmo');
    if (mobileAtmoBtn) {
      mobileAtmoBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        setMobileAtmoDrawer();
      });
    }
    document.addEventListener('pointerdown', function (e) {
      const topBar = document.getElementById('top-bar');
      if (topBar && topBar.classList.contains('is-atmo-open') && !topBar.contains(e.target)) {
        setMobileAtmoDrawer(false);
      }
    });

    document.querySelectorAll('[data-action="minimize"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closePanel(btn.dataset.target);
      });
    });

    document.querySelectorAll('[data-toggle-panel]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        togglePanel(btn.dataset.togglePanel);
      });
    });

    const zenBtn = document.getElementById('btn-zen-mode');
    if (zenBtn) {
      zenBtn.addEventListener('click', function () {
        setZenMode(!document.body.classList.contains('is-zen'));
      });
    }

    const exitZen = document.getElementById('btn-exit-zen');
    if (exitZen) {
      exitZen.addEventListener('click', function () { setZenMode(false); });
    }

    const resetBtn = document.getElementById('btn-reset-layout');
    if (resetBtn) {
      resetBtn.addEventListener('click', resetLayout);
    }

    const fsBtn = document.getElementById('btn-fullscreen');
    if (fsBtn) {
      fsBtn.addEventListener('click', function () {
        toggleFullscreen();
      });
    }

    document.addEventListener('fullscreenchange', function () {
      if (!hasNativeDesktopFullscreen()) {
        syncFullscreenUI(!!document.fullscreenElement);
      }
    });

    if (hasNativeDesktopFullscreen()) {
      const cfg = Solstice.Storage.load().settings || {};
      if (cfg.startInFullscreen) {
        setFullscreen(true);
      } else if (typeof global.solsticeDesktopIsFullscreen === 'function') {
        Promise.resolve(global.solsticeDesktopIsFullscreen()).then(function (active) {
          syncFullscreenUI(!!active);
        }).catch(function () {});
      }
    } else {
      syncFullscreenUI(!!document.fullscreenElement);
    }

    syncDockState();
    initTactileGlassEffects();
    initMobileViewportSync();

    function handleViewportChange() {
      enforceMobileSinglePanel();
      if (!isMobileViewport()) {
        setMobileAtmoDrawer(false);
        Object.keys(panels).forEach(function (id) {
          clampPanelIntoViewport(panels[id]);
        });
      }
    }

    global.addEventListener('resize', handleViewportChange);
    global.addEventListener('orientationchange', function () {
      setTimeout(handleViewportChange, 160);
    });
  }

  function hasNativeDesktopFullscreen() {
    return typeof global.solsticeDesktopSetFullscreen === 'function';
  }

  function isFullscreen() {
    if (hasNativeDesktopFullscreen()) return desktopFullscreen;
    return !!document.fullscreenElement;
  }

  function syncFullscreenUI(active) {
    desktopFullscreen = !!active;
    document.body.classList.toggle('is-fullscreen', desktopFullscreen);
    const fsBtn = document.getElementById('btn-fullscreen');
    if (fsBtn) {
      fsBtn.classList.toggle('is-active', desktopFullscreen);
      fsBtn.setAttribute('aria-pressed', desktopFullscreen ? 'true' : 'false');
      fsBtn.title = desktopFullscreen ? 'Exit Fullscreen (F11)' : 'Toggle Fullscreen (F11)';
    }
    const cfgFs = document.getElementById('cfg-fullscreen-mode');
    if (cfgFs) cfgFs.checked = desktopFullscreen;
    global.dispatchEvent(new CustomEvent('solstice:fullscreen-change', { detail: { fullscreen: desktopFullscreen } }));
  }

  function setFullscreen(enable) {
    const target = !!enable;
    if (hasNativeDesktopFullscreen()) {
      return Promise.resolve(global.solsticeDesktopSetFullscreen(target))
        .then(function (active) {
          syncFullscreenUI(!!active);
          setTimeout(function () { global.dispatchEvent(new Event('resize')); }, 60);
          return !!active;
        })
        .catch(function () {
          return desktopFullscreen;
        });
    }

    const root = document.documentElement;
    if (target) {
      if (document.fullscreenElement) {
        syncFullscreenUI(true);
        return Promise.resolve(true);
      }
      if (root.requestFullscreen) {
        return root.requestFullscreen().then(function () {
          syncFullscreenUI(true);
          return true;
        }).catch(function () {
          return false;
        });
      }
      return Promise.resolve(false);
    }

    if (document.fullscreenElement && document.exitFullscreen) {
      return document.exitFullscreen().then(function () {
        syncFullscreenUI(false);
        return false;
      }).catch(function () {
        return !!document.fullscreenElement;
      });
    }
    syncFullscreenUI(false);
    return Promise.resolve(false);
  }

  function toggleFullscreen() {
    return setFullscreen(!isFullscreen());
  }

  Solstice.Workspace = {
    init: init,
    openPanel: openPanel,
    closePanel: closePanel,
    togglePanel: togglePanel,
    setZenMode: setZenMode,
    setFullscreen: setFullscreen,
    toggleFullscreen: toggleFullscreen,
    isFullscreen: isFullscreen,
    resetLayout: resetLayout,
    showToast: showToast,
    escapeHtml: escapeHtml,
    getOpenPanelRects: getOpenPanelRects,
    isMobileViewport: isMobileViewport
  };
})(window);
