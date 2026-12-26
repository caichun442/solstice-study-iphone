/* ==========================================================================
   Focus — World Engine (Silky 60-120fps Canvas + Smooth Sky Color Lerp)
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
  let smoothSky = null; // Smoothly interpolated RGB triplets for sky[0..2]
  let isDraggingWorld = false;
  let lastDragX = 0;
  let lastDragY = 0;
  let dragDistance = 0;
  let lastFrame = performance.now();

  function hexToRgb(hex) {
    const clean = String(hex || '#132038').replace('#', '');
    const n = parseInt(clean, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbToCss(rgb) {
    return 'rgb(' + Math.round(rgb[0]) + ',' + Math.round(rgb[1]) + ',' + Math.round(rgb[2]) + ')';
  }

  function updateSmoothSky(targetSkyHexes, dt) {
    const targets = targetSkyHexes.map(hexToRgb);
    if (!smoothSky) {
      smoothSky = targets;
    } else {
      const settings = Solstice.Storage.load().settings || {};
      const rate = settings.smoothness === 'reduced' ? 25 : (settings.smoothness === 'standard' ? 7.5 : 4.6);
      const alpha = 1 - Math.exp(-rate * dt);
      for (let i = 0; i < 3; i++) {
        smoothSky[i][0] += (targets[i][0] - smoothSky[i][0]) * alpha;
        smoothSky[i][1] += (targets[i][1] - smoothSky[i][1]) * alpha;
        smoothSky[i][2] += (targets[i][2] - smoothSky[i][2]) * alpha;
      }
    }
    return [rgbToCss(smoothSky[0]), rgbToCss(smoothSky[1]), rgbToCss(smoothSky[2])];
  }

  function resize() {
    if (!canvas) return;
    const nextW = Math.max(1, document.documentElement.clientWidth || global.innerWidth);
    const nextH = Math.max(1, document.documentElement.clientHeight || global.innerHeight);

    // Ignore transient vertical shrink caused by mobile soft keyboard so the
    // background canvas never freezes at half-height while typing.
    const sameWidth = Math.abs(nextW - width) < 40;
    const kbOpen = document.body.classList.contains('is-keyboard-open');
    if (kbOpen && sameWidth && nextH < height && height > 200) {
      return;
    }

    dpr = Math.min(global.devicePixelRatio || 1, 2);
    width = nextW;
    height = nextH;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    // Keep CSS dimensions strictly locked to inset:0; 100% (never shrink inline height)
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (particles) particles.resize(width, height);
  }

  function getActiveRelics() {
    const state = Solstice.Storage.load();
    if (state.settings && state.settings.achievementsEnabled === false) return [];
    return (state.achievements && state.achievements.activeRelics) || [];
  }

  function findHitProp(x, y) {
    let subtleMatch = null;
    for (let i = 0; i < activeProps.length; i++) {
      const p = activeProps[i];
      if (Math.hypot(x - p.x, y - p.y) <= p.r) {
        if (p.subtle) subtleMatch = p;
        else return p;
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

  function playSfxIfEnabled(soundName) {
    const settings = Solstice.Storage.load().settings || {};
    if (settings.sfxEnabled === false) return;
    if (Solstice.SynthEngine && Solstice.SynthEngine.playPropSound) {
      Solstice.SynthEngine.playPropSound(soundName);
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

    playSfxIfEnabled(isNightOrObs ? 'chime' : 'water');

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
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    const nowSec = now / 1000;

    const settings = Solstice.Storage.load().settings || {};
    const parallaxScale = settings.smoothness === 'reduced' ? 0 : (settings.parallax !== undefined ? settings.parallax : 1.0);
    const damp = 1 - Math.exp(-5.4 * dt);

    smoothPx += (pointerNormX * parallaxScale - smoothPx) * damp;
    smoothPy += (pointerNormY * parallaxScale - smoothPy) * damp;

    const rawAtmo = Solstice.ThemeEngine.getAtmosphere();
    const interpolatedSky = updateSmoothSky(rawAtmo.sky, dt);
    const atmo = Object.assign({}, rawAtmo, { sky: interpolatedSky });
    const activeRelics = getActiveRelics();

    Solstice.Scenes.updatePropPhysics(dt);
    particles.update(dt, activeRelics);

    // 1. Sky & celestials with silky interpolated gradient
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
    global.addEventListener('solstice:atmosphere-change', function (e) {
      if (e.detail && particles) {
        particles.setAtmosphere(e.detail.season, e.detail.time);
      }
    });

    global.addEventListener('pointermove', function (e) {
      pointerNormX = (e.clientX / Math.max(1, width) - 0.5) * 2;
      pointerNormY = (e.clientY / Math.max(1, height) - 0.5) * 2;

      if (e.target === canvas && e.pointerType !== 'touch') {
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

    document.addEventListener('pointerdown', function (e) {
      if (e.target !== canvas && tooltipEl) {
        tooltipEl.classList.remove('is-visible');
        hoveredProp = null;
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

    lastFrame = performance.now();
    global.requestAnimationFrame(frame);
  }

  Solstice.WorldEngine = {
    init: init,
    celebrateUnlock: celebrateUnlock,
    triggerClickAt: handleWorldClick
  };
})(window);
