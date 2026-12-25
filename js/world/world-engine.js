/* ==========================================================================
   Solstice Study — World Engine (60fps High-DPI Canvas + Click-Anywhere)
   ========================================================================== */
(function (global) {
  'use strict';

  const Solstice = (global.Solstice = global.Solstice || {});

  let canvas, ctx, tooltipEl, hintTextEl;
  let width = 1280;
  let height = 720;
  let dpr = 1;
  let particles = null;
  let activeProps = [];
  let hoveredProp = null;

  let pointerNormX = 0;
  let pointerNormY = 0;
  let smoothPx = 0;
  let smoothPy = 0;
  let isDraggingWorld = false;
  let lastDragX = 0;
  let lastDragY = 0;
  let dragDistance = 0;
  let lastFrame = performance.now();

  function resize() {
    if (!canvas) return;
    dpr = Math.min(global.devicePixelRatio || 1, 2);
    width = global.innerWidth;
    height = global.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (particles) particles.resize(width, height);
  }

  function getActiveRelics() {
    const state = Solstice.Storage.load();
    return (state.achievements && state.achievements.activeRelics) || [];
  }

  function findHitProp(x, y) {
    // Check specific props before large subtle water zones
    let subtleMatch = null;
    for (let i = 0; i < activeProps.length; i++) {
      const p = activeProps[i];
      if (Math.hypot(x - p.x, y - p.y) <= p.r) {
        if (p.subtle) {
          subtleMatch = p;
        } else {
          return p;
        }
      }
    }
    return subtleMatch;
  }

  function updateTooltip(x, y) {
    if (!tooltipEl || !canvas) return;
    const prop = findHitProp(x, y);
    hoveredProp = prop;
    canvas.classList.toggle('is-prop-hover', !!(prop && !prop.subtle));
    if (prop && !prop.subtle) {
      tooltipEl.textContent = prop.label;
      tooltipEl.style.left = x + 'px';
      tooltipEl.style.top = y + 'px';
      tooltipEl.classList.add('is-visible');
    } else {
      tooltipEl.classList.remove('is-visible');
    }
  }

  function handleWorldClick(x, y) {
    const atmo = Solstice.ThemeEngine.getAtmosphere();
    const hit = findHitProp(x, y);

    if (hit) {
      const msg = Solstice.Scenes.triggerProp(hit.id, x, y, atmo, particles);
      if (msg && hintTextEl) hintTextEl.textContent = msg;
      global.dispatchEvent(new CustomEvent('solstice:world-interact', {
        detail: { kind: hit.subtle ? 'sky' : 'prop', propId: hit.id }
      }));
      return;
    }

    // Clicked open sky or anywhere else in the environment!
    const isNightOrObs = atmo.time === 'night' || atmo.scene === 'observatory';
    particles.spawnClickBurst(x, y, atmo.accentHex, { count: 14 });
    if (isNightOrObs && y < height * 0.65) {
      particles.spawnMeteor(x, y);
      Solstice.Scenes.connectNearbyStars(x, y, width, height, particles);
      if (hintTextEl) hintTextEl.textContent = 'Starlight traced across the sky';
    } else if (atmo.time === 'dusk') {
      particles.spawnWaterLantern(x, y);
      if (hintTextEl) hintTextEl.textContent = 'Warm dusk lantern released';
    } else {
      if (hintTextEl) hintTextEl.textContent = 'Seasonal breeze shimmered';
    }

    if (Solstice.SynthEngine && Solstice.SynthEngine.playPropSound) {
      Solstice.SynthEngine.playPropSound(isNightOrObs ? 'chime' : 'water');
    }

    global.dispatchEvent(new CustomEvent('solstice:world-interact', {
      detail: { kind: 'sky', propId: 'open-sky' }
    }));
  }

  function celebrateUnlock() {
    if (!particles) return;
    const atmo = Solstice.ThemeEngine.getAtmosphere();
    particles.spawnClickBurst(width * 0.5, height * 0.25, atmo.accentHex, { count: 28, maxR: 150 });
    particles.spawnMeteor(width * 0.72, height * 0.14);
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    const nowSec = now / 1000;

    smoothPx += (pointerNormX - smoothPx) * Math.min(1, dt * 4);
    smoothPy += (pointerNormY - smoothPy) * Math.min(1, dt * 4);

    const atmo = Solstice.ThemeEngine.getAtmosphere();
    const activeRelics = getActiveRelics();

    Solstice.Scenes.updatePropPhysics(dt);
    particles.update(dt, activeRelics);

    // 1. Sky & celestials
    Solstice.Scenes.drawSkyAndCelestials(ctx, width, height, atmo, nowSec, smoothPx, smoothPy);

    // 2. Scene architecture & props
    if (atmo.scene === 'cozy') {
      activeProps = Solstice.Scenes.renderCozyScene(ctx, width, height, atmo, nowSec, smoothPx, smoothPy, particles);
    } else if (atmo.scene === 'lakeside') {
      activeProps = Solstice.Scenes.renderLakesideScene(ctx, width, height, atmo, nowSec, smoothPx, smoothPy, activeRelics);
    } else if (atmo.scene === 'zen') {
      activeProps = Solstice.Scenes.renderZenScene(ctx, width, height, atmo, nowSec, smoothPx, smoothPy, activeRelics);
    } else {
      activeProps = Solstice.Scenes.renderObservatoryScene(ctx, width, height, atmo, nowSec, smoothPx, smoothPy);
    }

    // 3. Subtle interactive aura on hovered prop
    if (hoveredProp && !hoveredProp.subtle) {
      ctx.save();
      ctx.strokeStyle = atmo.accentHex;
      ctx.globalAlpha = 0.45 + 0.2 * Math.sin(nowSec * 5);
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(hoveredProp.x, hoveredProp.y, Math.min(hoveredProp.r, 52), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Particles, relics, ripples & breeze trails
    particles.render(ctx, nowSec, activeRelics, atmo.accentHex);

    global.requestAnimationFrame(frame);
  }

  function init() {
    canvas = document.getElementById('world-canvas');
    tooltipEl = document.getElementById('world-tooltip');
    hintTextEl = document.getElementById('world-hint-text');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    particles = new Solstice.ParticleSystem();

    resize();
    const initial = Solstice.ThemeEngine.getAtmosphere();
    particles.setAtmosphere(initial.season, initial.time);

    global.addEventListener('resize', resize);
    global.addEventListener('orientationchange', function () {
      setTimeout(resize, 160);
    });
    if (global.visualViewport) {
      global.visualViewport.addEventListener('resize', function () {
        if (!document.body.classList.contains('is-keyboard-open')) resize();
      });
    }
    global.addEventListener('solstice:atmosphere-change', function (e) {
      if (e.detail && particles) {
        particles.setAtmosphere(e.detail.season, e.detail.time);
      }
    });

    // Global gentle parallax even when hovering over glass panels
    global.addEventListener('pointermove', function (e) {
      pointerNormX = (e.clientX / Math.max(1, width) - 0.5) * 2;
      pointerNormY = (e.clientY / Math.max(1, height) - 0.5) * 2;

      if (e.pointerType !== 'touch' && e.target === canvas) {
        updateTooltip(e.clientX, e.clientY);
      } else if (tooltipEl) {
        tooltipEl.classList.remove('is-visible');
        hoveredProp = null;
      }

      if (isDraggingWorld) {
        const dx = e.clientX - lastDragX;
        const dy = e.clientY - lastDragY;
        dragDistance += Math.hypot(dx, dy);
        particles.injectBreeze(e.clientX, e.clientY, dx, dy);
        lastDragX = e.clientX;
        lastDragY = e.clientY;
      }
    }, { passive: true });

    canvas.addEventListener('pointerdown', function (e) {
      isDraggingWorld = true;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      dragDistance = 0;
    });

    global.addEventListener('pointerup', function (e) {
      if (!isDraggingWorld) return;
      isDraggingWorld = false;
      if (dragDistance < 14 && e.target === canvas) {
        handleWorldClick(e.clientX, e.clientY);
      } else if (dragDistance >= 45) {
        if (hintTextEl) hintTextEl.textContent = 'You stirred a seasonal breeze';
        global.dispatchEvent(new CustomEvent('solstice:world-interact', {
          detail: { kind: 'breeze', propId: 'drag-breeze' }
        }));
      }
    });

    global.addEventListener('pointercancel', function () {
      isDraggingWorld = false;
    });

    lastFrame = performance.now();
    global.requestAnimationFrame(frame);
  }

  Solstice.WorldEngine = {
    init: init,
    celebrateUnlock: celebrateUnlock,
    triggerClickAt: handleWorldClick
  };
})(window);
