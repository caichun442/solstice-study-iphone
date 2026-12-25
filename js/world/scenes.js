/* ==========================================================================
   Solstice Study — 4 Illustrated Living Scenes & Interactive Props
   Cozy Study Window · Mountain Lakeside · Zen Courtyard · Starlit Observatory
   ========================================================================== */
(function (global) {
  'use strict';

  const Solstice = (global.Solstice = global.Solstice || {});

  // Deterministic pseudo-random stars & clouds so scenes stay serene without flicker
  const STARS = (function () {
    const arr = [];
    for (let i = 0; i < 150; i++) {
      arr.push({
        nx: ((i * 73.137) % 100) / 100,
        ny: ((i * 31.719) % 62) / 100,
        size: 0.7 + ((i * 19) % 10) * 0.16,
        phase: i * 0.87
      });
    }
    return arr;
  })();

  const KOI = [
    { x: 0.36, y: 0.80, vx: 0.02, vy: 0.004, color: '#f26a4b', targetX: null, targetY: null },
    { x: 0.58, y: 0.84, vx: -0.018, vy: 0.005, color: '#f6d08a', targetX: null, targetY: null },
    { x: 0.48, y: 0.76, vx: 0.015, vy: -0.004, color: '#f8f4ec', targetX: null, targetY: null }
  ];

  // Live prop animation state
  const propAnim = {
    catWake: 0,
    plantRustle: 0,
    chimeAngle: 0.08,
    chimeVel: 0,
    treeShake: 0,
    telescopeAngle: -0.58,
    telescopeTarget: -0.58,
    telescopeBeam: 0,
    orrerySpeed: 0.55,
    orreryPhase: 0,
    steamTimer: 0
  };

  function getSeasonFoliage(season, time) {
    const isNight = time === 'night';
    const isDusk = time === 'dusk';
    if (season === 'spring') return isNight ? ['#3d2b44', '#6b4764'] : (isDusk ? ['#8f4d6e', '#e595ad'] : ['#5d8b6b', '#f4a9c4']);
    if (season === 'summer') return isNight ? ['#142c2a', '#214c44'] : (isDusk ? ['#2d4d42', '#4c7c63'] : ['#2d6b4f', '#5ca675']);
    if (season === 'autumn') return isNight ? ['#3b1f22', '#6b3628'] : (isDusk ? ['#782f28', '#d9783e'] : ['#9c3c29', '#e59642']);
    return isNight ? ['#1d2d44', '#4e6988'] : (isDusk ? ['#434f6e', '#a9b6cf'] : ['#5a7696', '#e2eef8']);
  }

  function drawSkyAndCelestials(ctx, w, h, atmo, nowSec, px, py) {
    // Rich sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, atmo.sky[0]);
    skyGrad.addColorStop(0.54, atmo.sky[1]);
    skyGrad.addColorStop(1, atmo.sky[2]);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Stars at Night, Dusk, or Observatory
    const starAlpha = atmo.time === 'night' ? 0.92 : (atmo.scene === 'observatory' ? 0.62 : (atmo.time === 'dusk' ? 0.34 : 0));
    if (starAlpha > 0) {
      for (let i = 0; i < STARS.length; i++) {
        const s = STARS[i];
        const twinkle = 0.45 + 0.55 * Math.sin(nowSec * 1.6 + s.phase);
        const sx = s.nx * w + px * 10;
        const sy = s.ny * h + py * 6;
        ctx.fillStyle = 'rgba(244, 248, 255, ' + (starAlpha * twinkle) + ')';
        ctx.beginPath();
        ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Sun or Moon
    const cx = w * (atmo.time === 'dusk' ? 0.52 : 0.72) + px * 16;
    const cy = h * (atmo.time === 'dusk' ? 0.48 : 0.22) + py * 10;
    if (atmo.time === 'night') {
      const halo = ctx.createRadialGradient(cx, cy, 8, cx, cy, 110);
      halo.addColorStop(0, 'rgba(224, 238, 255, 0.34)');
      halo.addColorStop(0.5, 'rgba(170, 200, 245, 0.10)');
      halo.addColorStop(1, 'rgba(170, 200, 245, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, 110, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f4f7ff';
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.fill();
      // Subtle crescent shadow
      ctx.fillStyle = atmo.sky[0];
      ctx.beginPath();
      ctx.arc(cx + 8, cy - 5, 20, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const sunR = atmo.time === 'dusk' ? 42 : 30;
      const halo = ctx.createRadialGradient(cx, cy, 6, cx, cy, sunR * 5.2);
      halo.addColorStop(0, atmo.time === 'dusk' ? 'rgba(255, 214, 152, 0.62)' : 'rgba(255, 252, 232, 0.58)');
      halo.addColorStop(0.45, atmo.time === 'dusk' ? 'rgba(248, 146, 108, 0.22)' : 'rgba(255, 244, 214, 0.16)');
      halo.addColorStop(1, 'rgba(255, 240, 200, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, sunR * 5.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = atmo.time === 'dusk' ? '#ffe0a8' : '#fffdf0';
      ctx.beginPath();
      ctx.arc(cx, cy, sunR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft drifting atmospheric clouds
    ctx.save();
    const cloudColor = atmo.time === 'night'
      ? 'rgba(130, 156, 200, 0.08)'
      : (atmo.time === 'dusk' ? 'rgba(255, 186, 154, 0.20)' : 'rgba(255, 255, 255, 0.34)');
    ctx.fillStyle = cloudColor;
    for (let c = 0; c < 4; c++) {
      const cw = w * (0.2 + c * 0.04);
      const speed = 7 + c * 3;
      const xPos = ((nowSec * speed + c * 380) % (w + cw * 2)) - cw;
      const yPos = h * (0.16 + c * 0.075) + py * 8;
      ctx.beginPath();
      ctx.ellipse(xPos, yPos, cw * 0.45, 22 + c * 4, 0, 0, Math.PI * 2);
      ctx.ellipse(xPos + cw * 0.22, yPos - 8, cw * 0.32, 18 + c * 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMountainRidge(ctx, w, h, baseY, amp, freq, phase, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 24) {
      const nx = x / w;
      const y = baseY
        - Math.sin(nx * Math.PI * freq + phase) * amp
        - Math.sin(nx * Math.PI * (freq * 2.3) + phase * 1.7) * (amp * 0.38);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  /* ========================================================================
     SCENE 1: COZY STUDY WINDOW
     ======================================================================== */
  function renderCozyScene(ctx, w, h, atmo, nowSec, px, py, particles) {
    const fol = getSeasonFoliage(atmo.season, atmo.time);

    // Distant hills visible through window
    drawMountainRidge(ctx, w, h, h * 0.67 + py * 8, h * 0.08, 2.2, 0.4 + px * 0.08, fol[0]);
    drawMountainRidge(ctx, w, h, h * 0.75 + py * 12, h * 0.055, 3.1, 1.9 + px * 0.14, atmo.time === 'night' ? '#121a28' : fol[1]);

    // Subtle winter snow caps or spring blossoms along horizon
    if (atmo.season === 'winter') {
      ctx.fillStyle = atmo.time === 'night' ? 'rgba(200, 224, 248, 0.12)' : 'rgba(255, 255, 255, 0.48)';
      ctx.fillRect(0, h * 0.74, w, h * 0.09);
    }

    // Window frame mullions (subtle architectural depth)
    const frameColor = atmo.time === 'day' ? '#4a3a30' : '#1b1518';
    const sillY = h * 0.80;

    // Warm room vignette walls around edges
    ctx.fillStyle = frameColor;
    ctx.fillRect(0, 0, w, 18);
    ctx.fillRect(0, 0, Math.max(18, w * 0.025), h);
    ctx.fillRect(w - Math.max(18, w * 0.025), 0, Math.max(18, w * 0.025), h);

    // Vertical & horizontal slender window muntin bars
    ctx.fillStyle = atmo.time === 'day' ? 'rgba(72, 54, 42, 0.55)' : 'rgba(24, 18, 22, 0.72)';
    ctx.fillRect(w * 0.34, 0, 8, sillY);
    ctx.fillRect(w * 0.66, 0, 8, sillY);
    ctx.fillRect(0, h * 0.44, w, 7);

    // Desk sill & wood bevel
    const deskGrad = ctx.createLinearGradient(0, sillY, 0, h);
    deskGrad.addColorStop(0, atmo.time === 'day' ? '#6a4f3c' : '#2c201b');
    deskGrad.addColorStop(0.18, atmo.time === 'day' ? '#513b2d' : '#1d1513');
    deskGrad.addColorStop(1, atmo.time === 'day' ? '#36261d' : '#110d0d');
    ctx.fillStyle = deskGrad;
    ctx.fillRect(0, sillY, w, h - sillY);

    // Highlight rim on sill edge
    ctx.fillStyle = atmo.lampOn ? 'rgba(255, 210, 145, 0.25)' : 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(0, sillY, w, 3);

    // ---- PROP 1: DESK LAMP (Left-center sill) ----
    const lampX = w * 0.23;
    const lampY = sillY + 14;
    if (atmo.lampOn) {
      const cone = ctx.createRadialGradient(lampX + 12, lampY - 52, 8, lampX + 26, lampY + 42, 240);
      cone.addColorStop(0, 'rgba(255, 214, 140, 0.44)');
      cone.addColorStop(0.45, 'rgba(255, 178, 92, 0.16)');
      cone.addColorStop(1, 'rgba(255, 160, 70, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.arc(lampX + 22, lampY + 18, 240, 0, Math.PI * 2);
      ctx.fill();
    }
    // Lamp base & stem
    ctx.fillStyle = '#a88355';
    ctx.beginPath();
    ctx.ellipse(lampX, lampY + 10, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c49d6a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(lampX, lampY + 8);
    ctx.lineTo(lampX - 8, lampY - 46);
    ctx.lineTo(lampX + 12, lampY - 68);
    ctx.stroke();
    // Shade
    ctx.fillStyle = atmo.lampOn ? '#e8b674' : '#4a474c';
    ctx.beginPath();
    ctx.moveTo(lampX - 10, lampY - 76);
    ctx.lineTo(lampX + 34, lampY - 76);
    ctx.lineTo(lampX + 46, lampY - 48);
    ctx.lineTo(lampX - 18, lampY - 48);
    ctx.closePath();
    ctx.fill();
    if (atmo.lampOn) {
      ctx.fillStyle = '#fff5d6';
      ctx.beginPath();
      ctx.ellipse(lampX + 13, lampY - 48, 24, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // ---- PROP 2: STEAMING COFFEE MUG ----
    const mugX = w * 0.43;
    const mugY = sillY + 8;
    ctx.fillStyle = atmo.time === 'day' ? '#e7ded2' : '#d6c8b8';
    ctx.beginPath();
    ctx.roundRect(mugX - 16, mugY - 26, 32, 34, 6);
    ctx.fill();
    ctx.strokeStyle = atmo.time === 'day' ? '#e7ded2' : '#d6c8b8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(mugX + 16, mugY - 10, 9, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    // Continuous subtle steam
    propAnim.steamTimer += 0.016;
    if (propAnim.steamTimer > 0.38) {
      propAnim.steamTimer = 0;
      particles.spawnSteam(mugX, mugY - 30, 1);
    }

    // ---- PROP 3: SLEEPING COMPANION CAT ----
    const catX = w * 0.59;
    const catY = sillY + 12;
    const breathe = Math.sin(nowSec * 1.9) * 1.8;
    const awake = propAnim.catWake > 0;
    ctx.save();
    ctx.translate(catX, catY);
    // Tail gently swishing
    ctx.strokeStyle = '#181820';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(28, 2);
    ctx.quadraticCurveTo(48, -6 + Math.sin(nowSec * 2.5) * 6, 44, -18 + Math.sin(nowSec * 2.5) * 5);
    ctx.stroke();
    // Body
    ctx.fillStyle = '#1d1d26';
    ctx.beginPath();
    ctx.ellipse(0, -6 - breathe * 0.5, 34, 19 + breathe * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head & ears
    const headLift = awake ? -7 : 0;
    ctx.beginPath();
    ctx.arc(-20, -18 + headLift, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-31, -26 + headLift);
    ctx.lineTo(-27, -40 + headLift);
    ctx.lineTo(-19, -29 + headLift);
    ctx.moveTo(-18, -29 + headLift);
    ctx.lineTo(-11, -40 + headLift);
    ctx.lineTo(-8, -25 + headLift);
    ctx.fill();
    // Eyes
    if (awake) {
      ctx.fillStyle = '#f7c96e';
      ctx.beginPath();
      ctx.arc(-25, -18 + headLift, 2.3, 0, Math.PI * 2);
      ctx.arc(-15, -18 + headLift, 2.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(245, 224, 195, 0.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(-25, -17, 3, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-15, -17, 3, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
    ctx.restore();

    // ---- PROP 4: POTTED DESK PLANT ----
    const plantX = w * 0.77;
    const plantY = sillY + 12;
    const rustle = Math.sin(nowSec * 14) * propAnim.plantRustle * 0.18 + Math.sin(nowSec * 1.4) * 0.04;
    ctx.save();
    ctx.translate(plantX, plantY);
    // Leaves
    const leafCol = atmo.time === 'night' ? '#244e3d' : '#3d825e';
    [-0.55, -0.2, 0.18, 0.52].forEach(function (ang, idx) {
      ctx.save();
      ctx.translate(0, -24);
      ctx.rotate(ang + rustle * (idx % 2 === 0 ? 1 : -1));
      ctx.fillStyle = idx % 2 === 0 ? leafCol : '#4fa074';
      ctx.beginPath();
      ctx.ellipse(0, -24 - idx * 3, 9, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    // Ceramic pot
    ctx.fillStyle = '#b96d51';
    ctx.beginPath();
    ctx.moveTo(-18, -24);
    ctx.lineTo(18, -24);
    ctx.lineTo(14, 10);
    ctx.lineTo(-14, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    return [
      { id: 'lamp', label: 'Desk Lamp · Toggle warm light', x: lampX + 8, y: lampY - 40, r: 48 },
      { id: 'mug', label: 'Coffee Mug · Puff warm steam', x: mugX, y: mugY - 10, r: 34 },
      { id: 'cat', label: 'Companion Cat · Pet & wake', x: catX, y: catY - 14, r: 44 },
      { id: 'plant', label: 'Desk Plant · Rustle leaves', x: plantX, y: plantY - 28, r: 42 }
    ];
  }

  /* ========================================================================
     SCENE 2: MOUNTAIN LAKESIDE
     ======================================================================== */
  function renderLakesideScene(ctx, w, h, atmo, nowSec, px, py, activeRelics) {
    const horizon = h * 0.62;
    const fol = getSeasonFoliage(atmo.season, atmo.time);

    // Layered alpine mountain silhouettes
    drawMountainRidge(ctx, w, horizon + 10, horizon * 0.78 + py * 5, h * 0.19, 1.8, 0.2 + px * 0.05, atmo.time === 'night' ? '#16253b' : '#5f7b9c');
    drawMountainRidge(ctx, w, horizon + 10, horizon * 0.88 + py * 8, h * 0.14, 2.5, 1.4 + px * 0.09, fol[0]);
    drawMountainRidge(ctx, w, horizon + 10, horizon * 0.96 + py * 11, h * 0.08, 3.3, 2.8 + px * 0.13, atmo.time === 'night' ? '#0d1a24' : fol[1]);

    // Reflecting Lake plane
    const waterGrad = ctx.createLinearGradient(0, horizon, 0, h);
    waterGrad.addColorStop(0, atmo.sky[2]);
    waterGrad.addColorStop(0.28, atmo.sky[1]);
    waterGrad.addColorStop(1, atmo.sky[0]);
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, horizon, w, h - horizon);

    // Subtle dark depth tint on lake
    ctx.fillStyle = atmo.time === 'night' ? 'rgba(6, 14, 28, 0.45)' : 'rgba(18, 42, 64, 0.22)';
    ctx.fillRect(0, horizon, w, h - horizon);

    // Shimmering celestial reflection ribbon across water
    const refX = w * (atmo.time === 'dusk' ? 0.52 : 0.72) + px * 14;
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const ry = horizon + 12 + i * ((h - horizon) / 17);
      const rw = Math.max(12, 85 - i * 3 + Math.sin(nowSec * 2.2 + i) * 18);
      ctx.fillStyle = atmo.time === 'night'
        ? 'rgba(220, 236, 255, ' + (0.26 - i * 0.012) + ')'
        : 'rgba(255, 232, 188, ' + (0.32 - i * 0.015) + ')';
      ctx.beginPath();
      ctx.roundRect(refX - rw / 2 + Math.sin(nowSec * 1.8 + i) * 8, ry, rw, 3, 2);
      ctx.fill();
    }
    ctx.restore();

    // Golden shimmer relic across lake
    if (activeRelics.indexOf('golden_koi') !== -1) {
      ctx.save();
      for (let g = 0; g < 8; g++) {
        const gx = w * (0.2 + g * 0.09) + Math.sin(nowSec + g) * 20;
        const gy = horizon + 45 + (g % 3) * 55;
        ctx.fillStyle = 'rgba(255, 218, 128, ' + (0.25 + 0.18 * Math.sin(nowSec * 2 + g)) + ')';
        ctx.beginPath();
        ctx.ellipse(gx, gy, 18, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Left shoreline headland + Cozy A-frame Cabin
    const cabX = w * 0.24;
    const cabY = horizon + 4;
    ctx.fillStyle = atmo.time === 'night' ? '#0b141e' : '#25393b';
    ctx.beginPath();
    ctx.ellipse(cabX - 20, cabY + 18, 170, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cabin structure
    ctx.fillStyle = atmo.time === 'night' ? '#191418' : '#3d2d26';
    ctx.beginPath();
    ctx.moveTo(cabX - 36, cabY + 4);
    ctx.lineTo(cabX, cabY - 46);
    ctx.lineTo(cabX + 36, cabY + 4);
    ctx.closePath();
    ctx.fill();

    // Cabin hearth window
    if (atmo.cabinLit) {
      const hg = ctx.createRadialGradient(cabX, cabY - 12, 2, cabX, cabY - 12, 68);
      hg.addColorStop(0, 'rgba(255, 206, 120, 0.65)');
      hg.addColorStop(1, 'rgba(255, 160, 72, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(cabX, cabY - 12, 68, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = atmo.cabinLit ? '#ffd88a' : '#29303b';
    ctx.beginPath();
    ctx.roundRect(cabX - 10, cabY - 22, 20, 18, 2);
    ctx.fill();

    // Right shoreline Pine Grove
    const pineX = w * 0.80;
    const pineY = horizon + 10;
    const sway = Math.sin(nowSec * 1.4) * 3 + Math.sin(nowSec * 16) * propAnim.treeShake * 6;
    ctx.fillStyle = atmo.time === 'night' ? '#0b1820' : fol[0];
    [-46, -12, 24, 56].forEach(function (dx, idx) {
      const th = 58 + (idx % 2) * 26;
      ctx.beginPath();
      ctx.moveTo(pineX + dx + sway * 0.5, pineY - th);
      ctx.lineTo(pineX + dx - 22, pineY + 8);
      ctx.lineTo(pineX + dx + 22, pineY + 8);
      ctx.closePath();
      ctx.fill();
    });

    return [
      { id: 'cabin', label: 'Lakeside Cabin · Toggle hearth glow', x: cabX, y: cabY - 18, r: 44 },
      { id: 'pines', label: 'Alpine Pines · Shake seasonal drift', x: pineX, y: pineY - 34, r: 58 },
      { id: 'lake', label: 'Mirror Lake · Ripple & float a lantern', x: w * 0.50, y: h * 0.78, r: Math.min(w * 0.28, 220), subtle: true }
    ];
  }

  /* ========================================================================
     SCENE 3: ZEN COURTYARD
     ======================================================================== */
  function renderZenScene(ctx, w, h, atmo, nowSec, px, py, activeRelics) {
    const fol = getSeasonFoliage(atmo.season, atmo.time);
    const pondTop = h * 0.68;

    // Distant garden wall & mist
    ctx.fillStyle = atmo.time === 'night' ? '#121c22' : '#506466';
    ctx.fillRect(0, h * 0.56, w, h * 0.14);

    // Calm Koi Pond
    const pondGrad = ctx.createLinearGradient(0, pondTop, 0, h);
    pondGrad.addColorStop(0, atmo.time === 'night' ? '#0e1d26' : '#35606e');
    pondGrad.addColorStop(1, atmo.time === 'night' ? '#081118' : '#1e3e4a');
    ctx.fillStyle = pondGrad;
    ctx.fillRect(0, pondTop, w, h - pondTop);

    // Animated swimming Koi Fish
    const hasGolden = activeRelics.indexOf('golden_koi') !== -1;
    KOI.forEach(function (k, idx) {
      if (k.targetX !== null) {
        const dx = k.targetX - k.x;
        const dy = k.targetY - k.y;
        const d = Math.hypot(dx, dy);
        if (d < 0.03) {
          k.targetX = null;
        } else {
          k.vx += (dx / d) * 0.0025;
          k.vy += (dy / d) * 0.0025;
        }
      }
      const sp = Math.hypot(k.vx, k.vy);
      if (sp > 0.038) {
        k.vx = (k.vx / sp) * 0.038;
        k.vy = (k.vy / sp) * 0.038;
      }
      k.x += k.vx * 0.016;
      k.y += k.vy * 0.016;
      if (k.x < 0.14 || k.x > 0.86) k.vx *= -1;
      if (k.y < 0.72 || k.y > 0.92) k.vy *= -1;

      const kx = k.x * w;
      const ky = k.y * h;
      const ang = Math.atan2(k.vy, k.vx);
      ctx.save();
      ctx.translate(kx, ky);
      ctx.rotate(ang);
      ctx.fillStyle = (hasGolden && idx === 1) ? '#ffe07d' : k.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      // Swishing tail
      const wag = Math.sin(nowSec * 7 + idx * 2) * 4;
      ctx.beginPath();
      ctx.moveTo(-13, 0);
      ctx.lineTo(-24, -6 + wag);
      ctx.lineTo(-24, 6 + wag);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    // Overhanging Seasonal Tree (Right-side courtyard)
    const treeX = w * 0.76;
    const treeY = h * 0.36;
    const shakeX = Math.sin(nowSec * 18) * propAnim.treeShake * 8;
    ctx.strokeStyle = atmo.time === 'night' ? '#1c181d' : '#3a2b25';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w + 20, h * 0.58);
    ctx.quadraticCurveTo(w * 0.84, h * 0.44, treeX - 65, treeY + 25);
    ctx.stroke();

    // Canopy clusters
    const clusters = [
      { dx: -70, dy: 12, r: 58 },
      { dx: -15, dy: -22, r: 68 },
      { dx: 48, dy: 8, r: 62 },
      { dx: -30, dy: 30, r: 48 }
    ];
    clusters.forEach(function (c, i) {
      ctx.fillStyle = i % 2 === 0 ? fol[1] : fol[0];
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.arc(treeX + c.dx + shakeX, treeY + c.dy, c.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Minimalist Wooden Eaves Top Frame
    ctx.fillStyle = atmo.time === 'night' ? '#121015' : '#2c221e';
    ctx.fillRect(0, 0, w, 24);

    // ---- PROP: FURIN WIND CHIME (Pendulum Physics) ----
    const chimeX = w * 0.33;
    const chimeY = 24;
    ctx.save();
    ctx.translate(chimeX, chimeY);
    ctx.rotate(propAnim.chimeAngle);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 68);
    ctx.stroke();
    // Glass bell
    ctx.fillStyle = 'rgba(215, 242, 255, 0.45)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(0, 82, 16, Math.PI, 0, false);
    ctx.lineTo(16, 94);
    ctx.lineTo(-16, 94);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Red paper tanzaku strip
    ctx.fillStyle = '#e0635d';
    ctx.fillRect(-5, 96, 10, 46);
    ctx.restore();

    // ---- PROP: STONE TORO LANTERN ----
    const lanX = w * 0.22;
    const lanY = pondTop + 16;
    ctx.fillStyle = atmo.time === 'night' ? '#2c343a' : '#7b8386';
    ctx.fillRect(lanX - 9, lanY - 26, 18, 36);
    ctx.fillRect(lanX - 18, lanY - 46, 36, 20);
    ctx.beginPath();
    ctx.moveTo(lanX - 28, lanY - 46);
    ctx.lineTo(lanX, lanY - 64);
    ctx.lineTo(lanX + 28, lanY - 46);
    ctx.closePath();
    ctx.fill();
    if (atmo.lanternOn) {
      const fl = 0.75 + 0.25 * Math.sin(nowSec * 9);
      const lg = ctx.createRadialGradient(lanX, lanY - 36, 2, lanX, lanY - 36, 75);
      lg.addColorStop(0, 'rgba(255, 208, 120, ' + (0.62 * fl) + ')');
      lg.addColorStop(1, 'rgba(255, 160, 72, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lanX, lanY - 36, 75, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe599';
      ctx.fillRect(lanX - 8, lanY - 43, 16, 13);
    }

    return [
      { id: 'chime', label: 'Wind Chime · Ring & sway', x: chimeX, y: chimeY + 95, r: 46 },
      { id: 'tree', label: 'Courtyard Tree · Shake seasonal shower', x: treeX - 10, y: treeY + 6, r: 85 },
      { id: 'lantern', label: 'Stone Lantern · Toggle flame', x: lanX, y: lanY - 36, r: 44 },
      { id: 'pond', label: 'Koi Pond · Ripple & call koi', x: w * 0.50, y: h * 0.82, r: Math.min(w * 0.26, 210), subtle: true }
    ];
  }

  /* ========================================================================
     SCENE 4: STARLIT OBSERVATORY
     ======================================================================== */
  function renderObservatoryScene(ctx, w, h, atmo, nowSec, px, py) {
    // Soft nebula cloud washes
    const neb = ctx.createRadialGradient(w * 0.48 + px * 18, h * 0.34 + py * 12, 20, w * 0.48, h * 0.34, w * 0.42);
    neb.addColorStop(0, atmo.season === 'spring' ? 'rgba(218, 136, 206, 0.16)' : (atmo.season === 'autumn' ? 'rgba(230, 148, 92, 0.15)' : 'rgba(116, 164, 255, 0.16)'));
    neb.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, w, h);

    // Sweeping Glass-and-Brass Dome Arches
    ctx.save();
    ctx.strokeStyle = 'rgba(195, 174, 136, 0.28)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.88, Math.min(w, h) * 0.82, Math.PI, 0);
    ctx.stroke();

    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(195, 174, 136, 0.18)';
    [-0.32, 0.32].forEach(function (offset) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5, 0);
      ctx.quadraticCurveTo(w * (0.5 + offset), h * 0.42, w * (0.5 + offset * 1.45), h * 0.86);
      ctx.stroke();
    });
    ctx.restore();

    // Observatory floor gallery ledge
    const ledgeY = h * 0.83;
    const floorGrad = ctx.createLinearGradient(0, ledgeY, 0, h);
    floorGrad.addColorStop(0, '#181c2e');
    floorGrad.addColorStop(1, '#0b0e18');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, ledgeY, w, h - ledgeY);
    ctx.fillStyle = 'rgba(205, 182, 136, 0.28)';
    ctx.fillRect(0, ledgeY, w, 2);

    // ---- PROP: ARTICULATED BRASS TELESCOPE ----
    const telX = w * 0.34;
    const telY = ledgeY + 8;
    ctx.save();
    ctx.translate(telX, telY);
    // Tripod
    ctx.strokeStyle = '#7e6a4b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.lineTo(-26, 18);
    ctx.moveTo(0, -48);
    ctx.lineTo(24, 18);
    ctx.moveTo(0, -48);
    ctx.lineTo(0, 20);
    ctx.stroke();

    // Tube & volumetric stargaze beam
    ctx.translate(0, -48);
    ctx.rotate(propAnim.telescopeAngle);
    if (propAnim.telescopeBeam > 0.02) {
      const bGrad = ctx.createLinearGradient(58, 0, 320, 0);
      bGrad.addColorStop(0, 'rgba(180, 214, 255, ' + (propAnim.telescopeBeam * 0.26) + ')');
      bGrad.addColorStop(1, 'rgba(180, 214, 255, 0)');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(58, -10);
      ctx.lineTo(320, -68);
      ctx.lineTo(320, 68);
      ctx.lineTo(58, 10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#c8a66e';
    ctx.beginPath();
    ctx.roundRect(-26, -8, 86, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#e7cf9d';
    ctx.fillRect(46, -11, 14, 22);
    ctx.restore();

    // ---- PROP: SPINNING CELESTIAL ORRERY ----
    const orrX = w * 0.66;
    const orrY = ledgeY - 26;
    ctx.save();
    ctx.translate(orrX, orrY);
    // Stand
    ctx.fillStyle = '#8b734e';
    ctx.fillRect(-3, 18, 6, 26);
    ctx.beginPath();
    ctx.ellipse(0, 44, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Nested brass rings
    ctx.strokeStyle = 'rgba(224, 194, 134, 0.72)';
    ctx.lineWidth = 1.6;
    [34, 24].forEach(function (rad, idx) {
      ctx.save();
      ctx.rotate(propAnim.orreryPhase * (idx === 0 ? 1 : -1.4));
      ctx.beginPath();
      ctx.ellipse(0, 0, rad, rad * 0.45, idx * 0.6, 0, Math.PI * 2);
      ctx.stroke();
      const pxOrb = Math.cos(propAnim.orreryPhase * (idx === 0 ? 1.8 : -2.5)) * rad;
      const pyOrb = Math.sin(propAnim.orreryPhase * (idx === 0 ? 1.8 : -2.5)) * rad * 0.45;
      ctx.fillStyle = idx === 0 ? '#a8cbff' : '#ffd89a';
      ctx.beginPath();
      ctx.arc(pxOrb, pyOrb, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    // Sun core
    ctx.fillStyle = '#ffe29c';
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    return [
      { id: 'telescope', label: 'Brass Telescope · Slew & scan sky', x: telX + 12, y: telY - 52, r: 52 },
      { id: 'orrery', label: 'Celestial Orrery · Spin planetary rings', x: orrX, y: orrY, r: 44 }
    ];
  }

  function updatePropPhysics(dt) {
    propAnim.catWake = Math.max(0, propAnim.catWake - dt);
    propAnim.plantRustle = Math.max(0, propAnim.plantRustle - dt * 1.4);
    propAnim.treeShake = Math.max(0, propAnim.treeShake - dt * 1.3);
    propAnim.telescopeBeam = Math.max(0, propAnim.telescopeBeam - dt * 0.4);
    propAnim.telescopeAngle += (propAnim.telescopeTarget - propAnim.telescopeAngle) * Math.min(1, dt * 4);

    // Damped pendulum physics for Zen wind chime
    const springK = 14;
    const damping = 0.96;
    propAnim.chimeVel += (-springK * propAnim.chimeAngle) * dt;
    propAnim.chimeVel *= Math.pow(damping, dt * 60);
    propAnim.chimeAngle += propAnim.chimeVel * dt;

    // Orrery angular velocity decays gently back to serene idle spin
    propAnim.orrerySpeed += (0.55 - propAnim.orrerySpeed) * Math.min(1, dt * 1.2);
    propAnim.orreryPhase += propAnim.orrerySpeed * dt;
  }

  function triggerProp(propId, x, y, atmo, particles) {
    const sfx = Solstice.SynthEngine && Solstice.SynthEngine.playPropSound;

    if (propId === 'lamp') {
      const on = Solstice.ThemeEngine.togglePropLight('lampOn');
      particles.spawnClickBurst(x, y, on ? '#ffd285' : '#8da3c2', { count: 12 });
      if (sfx) sfx('lamp');
      return on ? 'Warm desk lamp lit' : 'Desk lamp dimmed';
    }
    if (propId === 'mug') {
      particles.spawnSteam(x, y - 16, 7);
      particles.spawnClickBurst(x, y - 10, '#fff2dc', { count: 8, upward: true });
      if (sfx) sfx('steam');
      return 'Warm coffee steam rises';
    }
    if (propId === 'cat') {
      propAnim.catWake = 4.2;
      particles.spawnClickBurst(x, y - 18, '#ffd485', { count: 10, upward: true });
      if (sfx) sfx('cat');
      return 'Your study cat purrs softly';
    }
    if (propId === 'plant') {
      propAnim.plantRustle = 1.0;
      particles.spawnClickBurst(x, y - 10, '#85d4a0', { count: 10, shape: 'petal' });
      if (sfx) sfx('water');
      return 'Leaves rustle softly';
    }
    if (propId === 'cabin') {
      const lit = Solstice.ThemeEngine.togglePropLight('cabinLit');
      particles.spawnClickBurst(x, y, lit ? '#ffcf80' : '#7b93b0', { count: 12 });
      if (sfx) sfx('lamp');
      return lit ? 'Cabin hearth kindled' : 'Cabin hearth dimmed';
    }
    if (propId === 'pines' || propId === 'tree') {
      propAnim.treeShake = 1.0;
      const col = atmo.season === 'spring' ? '#ffc2d9' : (atmo.season === 'autumn' ? '#ee8d42' : (atmo.season === 'winter' ? '#eef6ff' : '#8fe3ab'));
      particles.spawnClickBurst(x, y, col, { count: 22, shape: 'petal' });
      if (sfx) sfx('water');
      return 'A gentle seasonal shower drifts down';
    }
    if (propId === 'lake') {
      particles.spawnClickBurst(x, y, '#ffe4a3', { count: 10, oval: true, maxR: 110 });
      particles.spawnWaterLantern(x, y);
      if (sfx) sfx('water');
      return 'Floating lantern launched across the lake';
    }
    if (propId === 'chime') {
      propAnim.chimeVel += (Math.random() > 0.5 ? 1 : -1) * 4.4;
      particles.spawnClickBurst(x, y, '#d8f3ff', { count: 14 });
      if (sfx) sfx('chime');
      return 'Wind chime resonates in the breeze';
    }
    if (propId === 'lantern') {
      const lit = Solstice.ThemeEngine.togglePropLight('lanternOn');
      particles.spawnClickBurst(x, y, lit ? '#ffd888' : '#8ea0a8', { count: 12 });
      if (sfx) sfx('lamp');
      return lit ? 'Stone lantern lit' : 'Stone lantern dimmed';
    }
    if (propId === 'pond') {
      particles.spawnClickBurst(x, y, '#bfeaff', { count: 10, oval: true, maxR: 100 });
      const nx = x / (particles.width || 1280);
      const ny = y / (particles.height || 720);
      KOI.forEach(function (k) {
        k.targetX = Math.min(0.84, Math.max(0.16, nx));
        k.targetY = Math.min(0.90, Math.max(0.73, ny));
      });
      if (sfx) sfx('water');
      return 'Koi gather around the ripples';
    }
    if (propId === 'telescope') {
      propAnim.telescopeTarget = -0.35 - Math.random() * 0.65;
      propAnim.telescopeBeam = 1.0;
      particles.spawnMeteor(x + 220, Math.max(40, y - 260));
      if (sfx) sfx('chime');
      return 'Telescope sweeps the night sky';
    }
    if (propId === 'orrery') {
      propAnim.orrerySpeed = 5.2;
      particles.spawnClickBurst(x, y, '#ffe099', { count: 16 });
      if (sfx) sfx('chime');
      return 'Brass orrery spins through the constellations';
    }
    return null;
  }

  function connectNearbyStars(x, y, w, h, particles) {
    const hits = [];
    for (let i = 0; i < STARS.length; i++) {
      const sx = STARS[i].nx * w;
      const sy = STARS[i].ny * h;
      const d = Math.hypot(sx - x, sy - y);
      if (d < 165) hits.push({ x: sx, y: sy, d: d });
    }
    hits.sort(function (a, b) { return a.d - b.d; });
    for (let j = 0; j < Math.min(3, hits.length - 1); j++) {
      particles.addConstellationLink(hits[j].x, hits[j].y, hits[j + 1].x, hits[j + 1].y);
    }
  }

  Solstice.Scenes = {
    drawSkyAndCelestials: drawSkyAndCelestials,
    renderCozyScene: renderCozyScene,
    renderLakesideScene: renderLakesideScene,
    renderZenScene: renderZenScene,
    renderObservatoryScene: renderObservatoryScene,
    updatePropPhysics: updatePropPhysics,
    triggerProp: triggerProp,
    connectNearbyStars: connectNearbyStars
  };
})(window);
