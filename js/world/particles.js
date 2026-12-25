/* ==========================================================================
   Solstice Study — Seasonal Particle Physics, Interactive Bursts & Relics
   ========================================================================== */
(function (global) {
  'use strict';

  const Solstice = (global.Solstice = global.Solstice || {});

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function ParticleSystem() {
    this.ambient = [];
    this.bursts = [];
    this.ripples = [];
    this.meteors = [];
    this.lanterns = [];
    this.spiritFireflies = [];
    this.constellationLinks = [];
    this.breezeTrail = [];
    this.steamPuffs = [];
    this.width = 1280;
    this.height = 720;
    this.season = 'winter';
    this.time = 'night';
    this.windForceX = 0;
    this.windForceY = 0;
    this.meteorTimer = 0;
  }

  ParticleSystem.prototype.resize = function (w, h) {
    this.width = w;
    this.height = h;
    if (!this.ambient.length) {
      this.seedAmbient();
    }
    if (!this.spiritFireflies.length) {
      this.seedRelics();
    }
  };

  ParticleSystem.prototype.setAtmosphere = function (season, time) {
    const changed = this.season !== season || this.time !== time;
    this.season = season;
    this.time = time;
    if (changed) {
      this.seedAmbient();
    }
  };

  ParticleSystem.prototype.seedAmbient = function () {
    const count = this.season === 'winter' ? 95 : (this.season === 'spring' ? 56 : (this.season === 'autumn' ? 46 : 48));
    this.ambient = [];
    for (let i = 0; i < count; i++) {
      this.ambient.push(this.createAmbientParticle(true));
    }
  };

  ParticleSystem.prototype.seedRelics = function () {
    this.spiritFireflies = [];
    for (let i = 0; i < 24; i++) {
      this.spiritFireflies.push({
        x: rand(0, this.width),
        y: rand(this.height * 0.18, this.height * 0.9),
        vx: rand(-14, 14),
        vy: rand(-10, 10),
        phase: rand(0, Math.PI * 2),
        size: rand(1.8, 3.6)
      });
    }
    this.lanterns = [];
    for (let j = 0; j < 7; j++) {
      this.lanterns.push(this.createLantern(true));
    }
  };

  ParticleSystem.prototype.createLantern = function (randomY) {
    return {
      x: rand(this.width * 0.08, this.width * 0.92),
      y: randomY ? rand(this.height * 0.15, this.height * 0.95) : this.height + rand(20, 70),
      vy: rand(-14, -24),
      swayPhase: rand(0, Math.PI * 2),
      scale: rand(0.62, 1.15),
      alpha: rand(0.65, 0.96)
    };
  };

  ParticleSystem.prototype.createAmbientParticle = function (randomY) {
    const s = this.season;
    const p = {
      x: rand(-40, this.width + 40),
      y: randomY ? rand(-20, this.height) : rand(-60, -10),
      vx: rand(-12, 18),
      vy: rand(18, 45),
      size: rand(2, 6),
      rot: rand(0, Math.PI * 2),
      vrot: rand(-1.8, 1.8),
      phase: rand(0, Math.PI * 2),
      alpha: rand(0.35, 0.88),
      color: '#ffffff',
      kind: s
    };

    if (s === 'spring') {
      const tones = ['#ffd0df', '#ffb3cc', '#ffe6ef', '#f69cbb'];
      p.color = tones[Math.floor(Math.random() * tones.length)];
      p.size = rand(3.5, 7.5);
      p.vx = rand(10, 32);
      p.vy = rand(18, 40);
    } else if (s === 'summer') {
      p.y = randomY ? rand(this.height * 0.1, this.height * 0.95) : rand(this.height * 0.15, this.height * 0.9);
      p.vx = rand(-12, 12);
      p.vy = rand(-10, 10);
      p.size = this.time === 'night' ? rand(1.6, 3.4) : rand(2.2, 5.5);
      p.color = this.time === 'night' ? '#c8ff8c' : '#fff6d6';
    } else if (s === 'autumn') {
      const leaves = ['#d95d39', '#e8903c', '#c83e3b', '#efb954', '#b45a3c'];
      p.color = leaves[Math.floor(Math.random() * leaves.length)];
      p.size = rand(5, 10);
      p.vx = rand(16, 44);
      p.vy = rand(26, 56);
    } else {
      // Winter snow
      p.color = '#eef6ff';
      p.size = rand(1.4, 4.4);
      p.vx = rand(-10, 16);
      p.vy = rand(22, 58);
    }
    return p;
  };

  ParticleSystem.prototype.injectBreeze = function (x, y, dx, dy) {
    this.windForceX = Math.max(-180, Math.min(180, this.windForceX + dx * 1.4));
    this.windForceY = Math.max(-120, Math.min(120, this.windForceY + dy * 1.1));
    this.breezeTrail.push({ x: x, y: y, vx: dx * 0.4, vy: dy * 0.4, life: 1.0, size: rand(2, 4.5) });
    if (this.breezeTrail.length > 48) this.breezeTrail.shift();

    for (let i = 0; i < this.ambient.length; i++) {
      const p = this.ambient[i];
      const dist = Math.hypot(p.x - x, p.y - y);
      if (dist < 170) {
        const pull = (1 - dist / 170) * 5.2;
        p.vx += dx * pull * 0.18;
        p.vy += dy * pull * 0.18;
      }
    }
  };

  ParticleSystem.prototype.spawnClickBurst = function (x, y, accentHex, options) {
    const opts = options || {};
    const count = opts.count || 14;
    const color = opts.color || accentHex || '#f4c078';

    this.ripples.push({
      x: x,
      y: y,
      r: 4,
      maxR: opts.maxR || 78,
      alpha: 0.72,
      color: color,
      oval: !!opts.oval
    });

    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + rand(-0.25, 0.25);
      const speed = rand(36, 130);
      this.bursts.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - (opts.upward ? 45 : 10),
        size: rand(2.2, 5.4),
        life: 1.0,
        decay: rand(0.85, 1.45),
        color: color,
        shape: opts.shape || (this.season === 'spring' ? 'petal' : (this.season === 'autumn' ? 'leaf' : 'spark'))
      });
    }
  };

  ParticleSystem.prototype.spawnMeteor = function (startX, startY) {
    this.meteors.push({
      x: startX !== undefined ? startX : rand(this.width * 0.15, this.width * 0.9),
      y: startY !== undefined ? startY : rand(this.height * 0.04, this.height * 0.34),
      vx: rand(-340, -520),
      vy: rand(140, 240),
      life: 1.0,
      length: rand(70, 130)
    });
  };

  ParticleSystem.prototype.spawnWaterLantern = function (x, y) {
    this.lanterns.push({
      x: x,
      y: y,
      vy: rand(-10, -18),
      swayPhase: rand(0, Math.PI * 2),
      scale: rand(0.75, 1.05),
      alpha: 0.95,
      ephemeral: true
    });
    if (this.lanterns.length > 22) {
      this.lanterns.shift();
    }
  };

  ParticleSystem.prototype.spawnSteam = function (x, y, count) {
    const n = count || 1;
    for (let i = 0; i < n; i++) {
      this.steamPuffs.push({
        x: x + rand(-8, 8),
        y: y + rand(-3, 3),
        vx: rand(-8, 8),
        vy: rand(-22, -40),
        r: rand(5, 11),
        life: 1.0
      });
    }
  };

  ParticleSystem.prototype.addConstellationLink = function (x1, y1, x2, y2) {
    this.constellationLinks.push({ x1: x1, y1: y1, x2: x2, y2: y2, life: 1.0 });
    if (this.constellationLinks.length > 18) this.constellationLinks.shift();
  };

  ParticleSystem.prototype.update = function (dt, activeRelics) {
    const relics = activeRelics || [];
    this.windForceX *= Math.pow(0.18, dt);
    this.windForceY *= Math.pow(0.18, dt);

    // Ambient seasonal particles
    for (let i = 0; i < this.ambient.length; i++) {
      const p = this.ambient[i];
      p.phase += dt * 1.9;
      p.rot += p.vrot * dt;

      if (this.season === 'summer') {
        p.x += (p.vx + Math.sin(p.phase) * 14 + this.windForceX * 0.25) * dt;
        p.y += (p.vy + Math.cos(p.phase * 0.8) * 10 + this.windForceY * 0.25) * dt;
        if (p.x < -30) p.x = this.width + 25;
        if (p.x > this.width + 30) p.x = -25;
        if (p.y < -20) p.y = this.height + 15;
        if (p.y > this.height + 20) p.y = -15;
      } else {
        const sway = Math.sin(p.phase) * (this.season === 'winter' ? 14 : 26);
        p.x += (p.vx + sway + this.windForceX * 0.45) * dt;
        p.y += (p.vy + this.windForceY * 0.25) * dt;
        p.vx *= Math.pow(0.65, dt);
        if (this.season === 'spring' || this.season === 'autumn') {
          p.vx += 10 * dt;
        }
        if (p.y > this.height + 30 || p.x > this.width + 60 || p.x < -60) {
          this.ambient[i] = this.createAmbientParticle(false);
        }
      }
    }

    // Burst particles
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= Math.pow(0.28, dt);
      b.vy += 42 * dt;
      b.life -= b.decay * dt;
      if (b.life <= 0) this.bursts.splice(i, 1);
    }

    // Ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.r += (r.maxR - r.r) * Math.min(1, dt * 4.5) + 18 * dt;
      r.alpha -= dt * 0.85;
      if (r.alpha <= 0) this.ripples.splice(i, 1);
    }

    // Shooting stars (always active on click; periodic when Meteor Shower relic active)
    if (relics.indexOf('meteors') !== -1) {
      this.meteorTimer += dt;
      if (this.meteorTimer > 3.2) {
        this.meteorTimer = rand(-1.5, 0.5);
        this.spawnMeteor();
      }
    }
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.life -= dt * 1.15;
      if (m.life <= 0) this.meteors.splice(i, 1);
    }

    // Lanterns (floating relic OR clicked water lanterns)
    const lanternsOn = relics.indexOf('lanterns') !== -1;
    for (let i = this.lanterns.length - 1; i >= 0; i--) {
      const l = this.lanterns[i];
      if (!lanternsOn && !l.ephemeral) continue;
      l.swayPhase += dt * 1.1;
      l.x += (Math.sin(l.swayPhase) * 12 + this.windForceX * 0.12) * dt;
      l.y += l.vy * dt;
      if (l.y < -40) {
        if (l.ephemeral) {
          this.lanterns.splice(i, 1);
        } else {
          this.lanterns[i] = this.createLantern(false);
        }
      }
    }

    // Spirit fireflies relic
    if (relics.indexOf('fireflies') !== -1) {
      for (let i = 0; i < this.spiritFireflies.length; i++) {
        const f = this.spiritFireflies[i];
        f.phase += dt * 2.4;
        f.x += (f.vx + Math.sin(f.phase * 0.7) * 18) * dt;
        f.y += (f.vy + Math.cos(f.phase * 0.6) * 14) * dt;
        if (f.x < 0) f.x = this.width;
        if (f.x > this.width) f.x = 0;
        if (f.y < this.height * 0.1) f.y = this.height * 0.9;
        if (f.y > this.height * 0.95) f.y = this.height * 0.15;
      }
    }

    // Steam puffs
    for (let i = this.steamPuffs.length - 1; i >= 0; i--) {
      const st = this.steamPuffs[i];
      st.x += (st.vx + Math.sin(st.life * 6) * 8) * dt;
      st.y += st.vy * dt;
      st.r += dt * 7;
      st.life -= dt * 0.58;
      if (st.life <= 0) this.steamPuffs.splice(i, 1);
    }

    // Breeze trail
    for (let i = this.breezeTrail.length - 1; i >= 0; i--) {
      const bt = this.breezeTrail[i];
      bt.x += bt.vx * dt;
      bt.y += bt.vy * dt;
      bt.life -= dt * 1.8;
      if (bt.life <= 0) this.breezeTrail.splice(i, 1);
    }

    // Constellation links
    for (let i = this.constellationLinks.length - 1; i >= 0; i--) {
      this.constellationLinks[i].life -= dt * 0.12;
      if (this.constellationLinks[i].life <= 0) this.constellationLinks.splice(i, 1);
    }
  };

  ParticleSystem.prototype.drawRelicAurora = function (ctx, nowSec) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const bands = [
      { yBase: this.height * 0.18, colorA: 'rgba(90, 240, 195, 0.22)', colorB: 'rgba(130, 160, 255, 0.0)' },
      { yBase: this.height * 0.25, colorA: 'rgba(165, 128, 255, 0.18)', colorB: 'rgba(90, 240, 195, 0.0)' }
    ];
    bands.forEach(function (band, idx) {
      ctx.beginPath();
      const steps = 16;
      const w = this.width;
      ctx.moveTo(0, band.yBase);
      for (let i = 0; i <= steps; i++) {
        const x = (w / steps) * i;
        const wave = Math.sin(nowSec * 0.6 + i * 0.65 + idx * 2) * 32 + Math.cos(nowSec * 0.35 + i * 0.3) * 18;
        ctx.lineTo(x, band.yBase + wave);
      }
      ctx.lineTo(w, band.yBase - 140);
      ctx.lineTo(0, band.yBase - 140);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, band.yBase - 130, 0, band.yBase + 45);
      grad.addColorStop(0, band.colorB);
      grad.addColorStop(0.55, band.colorA);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fill();
    }, this);
    ctx.restore();
  };

  ParticleSystem.prototype.render = function (ctx, nowSec, activeRelics, accentHex) {
    const relics = activeRelics || [];

    // Aurora Borealis Relic
    if (relics.indexOf('aurora') !== -1) {
      this.drawRelicAurora(ctx, nowSec);
    }

    // Constellation links
    if (this.constellationLinks.length) {
      ctx.save();
      this.constellationLinks.forEach(function (c) {
        ctx.strokeStyle = 'rgba(205, 224, 255, ' + (c.life * 0.62) + ')';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(c.x1, c.y1);
        ctx.lineTo(c.x2, c.y2);
        ctx.stroke();
      });
      ctx.restore();
    }

    // Shooting stars
    for (let i = 0; i < this.meteors.length; i++) {
      const m = this.meteors[i];
      const mag = Math.hypot(m.vx, m.vy) || 1;
      const tx = m.x - (m.vx / mag) * m.length;
      const ty = m.y - (m.vy / mag) * m.length;
      const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
      grad.addColorStop(0, 'rgba(255, 252, 240, ' + m.life + ')');
      grad.addColorStop(1, 'rgba(255, 252, 240, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }

    // Floating Paper Lanterns
    const showRelicLanterns = relics.indexOf('lanterns') !== -1;
    for (let i = 0; i < this.lanterns.length; i++) {
      const l = this.lanterns[i];
      if (!showRelicLanterns && !l.ephemeral) continue;
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.scale(l.scale, l.scale);
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
      glow.addColorStop(0, 'rgba(255, 198, 112, ' + (l.alpha * 0.72) + ')');
      glow.addColorStop(1, 'rgba(255, 150, 70, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 210, 132, ' + l.alpha + ')';
      ctx.beginPath();
      ctx.roundRect(-7, -10, 14, 18, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 248, 224, 0.9)';
      ctx.beginPath();
      ctx.arc(0, 2, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Seasonal ambient particles
    for (let i = 0; i < this.ambient.length; i++) {
      const p = this.ambient[i];
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (this.season === 'spring') {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.54, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.season === 'autumn') {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.quadraticCurveTo(p.size * 0.85, -p.size * 0.2, 0, p.size);
        ctx.quadraticCurveTo(-p.size * 0.85, -p.size * 0.2, 0, -p.size);
        ctx.fill();
      } else if (this.season === 'summer') {
        const pulse = 0.45 + 0.55 * Math.sin(p.phase * 1.4);
        ctx.globalAlpha = p.alpha * pulse;
        const g = ctx.createRadialGradient(0, 0, 0.5, 0, 0, p.size * 3.2);
        g.addColorStop(0, p.color);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Spirit Fireflies Relic
    if (relics.indexOf('fireflies') !== -1) {
      for (let i = 0; i < this.spiritFireflies.length; i++) {
        const f = this.spiritFireflies[i];
        const glowAmt = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(f.phase));
        const g = ctx.createRadialGradient(f.x, f.y, 0.5, f.x, f.y, f.size * 5);
        g.addColorStop(0, 'rgba(215, 255, 185, ' + glowAmt + ')');
        g.addColorStop(0.4, 'rgba(138, 232, 210, ' + (glowAmt * 0.45) + ')');
        g.addColorStop(1, 'rgba(138, 232, 210, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.size * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Steam puffs
    for (let i = 0; i < this.steamPuffs.length; i++) {
      const st = this.steamPuffs[i];
      ctx.fillStyle = 'rgba(255, 250, 242, ' + (st.life * 0.24) + ')';
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Silky breeze ribbon trail
    if (this.breezeTrail.length > 2) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < this.breezeTrail.length; i++) {
        const prev = this.breezeTrail[i - 1];
        const cur = this.breezeTrail[i];
        if (Math.hypot(cur.x - prev.x, cur.y - prev.y) > 95) continue;
        ctx.strokeStyle = 'rgba(255, 255, 255, ' + (cur.life * 0.32) + ')';
        ctx.lineWidth = cur.size * cur.life;
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(cur.x, cur.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Click ripples
    for (let i = 0; i < this.ripples.length; i++) {
      const r = this.ripples[i];
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (r.oval) {
        ctx.ellipse(r.x, r.y, r.r, r.r * 0.34, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      }
      ctx.stroke();
      if (relics.indexOf('celestial_chime') !== -1) {
        ctx.globalAlpha = Math.max(0, r.alpha * 0.55);
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r * 1.35, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Click bursts
    for (let i = 0; i < this.bursts.length; i++) {
      const b = this.bursts[i];
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.globalAlpha = Math.max(0, b.life);
      ctx.fillStyle = b.color || accentHex;
      if (b.shape === 'petal') {
        ctx.beginPath();
        ctx.ellipse(0, 0, b.size * 1.2, b.size * 0.6, b.vx * 0.05, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, b.size * b.life, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  };

  Solstice.ParticleSystem = ParticleSystem;
})(window);
