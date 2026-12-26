/* ==========================================================================
   Solstice Study — Physics-Driven Interactive Website Pet Companion
   Species: Dog, Cat, Turtle, Parrot
   - Real 2D gravity, platform landings, squash-and-stretch & pendulum grab
   - Strict weight physics: can grow chubby/overweight when overfed, NEVER thin
   - Species-accurate fear of heights (Turtle > Dog > Cat > Parrot loves flying!)
   - Direct petting, grabbing, physical food tossing & toy ball fetch anywhere
   ========================================================================== */
(function (global) {
  'use strict';

  const Solstice = (global.Solstice = global.Solstice || {});

  const MIN_WEIGHT = 1.0;
  const MAX_WEIGHT = 2.15;
  const GRAVITY = 1480;

  const SPECIES_CONFIG = {
    dog: {
      label: 'Dog',
      emoji: '🐕',
      baseSpeed: 96,
      fearThreshold: 55,
      fearRate: 1.15,
      fearLabel: 'High fear of heights — paddles paws nervously when lifted!',
      airGravityScale: 1.0,
      jumpVel: -340,
      sfx: 'dog',
      primary: '#e0a056',
      secondary: '#f8e6c8',
      accent: '#422c1d'
    },
    cat: {
      label: 'Cat',
      emoji: '🐱',
      baseSpeed: 84,
      fearThreshold: 175,
      fearRate: 0.42,
      fearLabel: 'Agile with heights — stretches when dangling & always lands on paws!',
      airGravityScale: 0.92,
      jumpVel: -410,
      sfx: 'cat',
      primary: '#353846',
      secondary: '#f4efe6',
      accent: '#f5b867'
    },
    turtle: {
      label: 'Turtle',
      emoji: '🐢',
      baseSpeed: 36,
      fearThreshold: 24,
      fearRate: 1.75,
      fearLabel: 'Extreme fear of heights — tucks straight into shell when lifted!',
      airGravityScale: 1.18,
      jumpVel: -160,
      sfx: 'turtle',
      primary: '#4f8c5c',
      secondary: '#88b972',
      accent: '#365e41'
    },
    parrot: {
      label: 'Parrot',
      emoji: '🦜',
      baseSpeed: 74,
      fearThreshold: 9999,
      fearRate: 0.0,
      fearLabel: 'Zero fear of heights — loves being lifted high and glides gently down!',
      airGravityScale: 0.22,
      jumpVel: -380,
      sfx: 'parrot',
      primary: '#2eb872',
      secondary: '#ffd452',
      accent: '#e85a4f'
    }
  };

  const FOOD_TYPES = {
    light:  { name: 'Light Snack',  emoji: '🥗', fullness: 0.24, baseFat: 0.00, overfeedFat: 0.05, happy: 0.06, color: '#78d483' },
    meal:   { name: 'Hearty Meal',  emoji: '🐟', fullness: 0.44, baseFat: 0.03, overfeedFat: 0.14, happy: 0.11, color: '#f2a463' },
    cake:   { name: 'Cream Cake',   emoji: '🍰', fullness: 0.38, baseFat: 0.15, overfeedFat: 0.24, happy: 0.18, color: '#f7a1c4' }
  };

  let canvas, ctx;
  let width = 1280;
  let height = 720;
  let dpr = 1;
  let lastFrame = performance.now();

  // Live physics entity for the active pet
  const pet = {
    x: 620,
    y: 660,
    vx: 0,
    vy: 0,
    dir: 1,
    visualDir: 1,
    grabTargetX: 620,
    grabTargetY: 660,
    grounded: true,
    onPlatformId: null,
    state: 'idle', // 'idle' | 'walk' | 'grabbed' | 'falling' | 'eat' | 'petted'
    stateTimer: 1.8,
    walkPhase: 0,
    squashX: 1,
    squashY: 1,
    pendulumAngle: 0,
    pendulumVel: 0,
    fearLevel: 0,
    shellTuck: 0,
    pettingGlow: 0,
    eatTimer: 0,
    speech: '',
    speechTimer: 0,
    blinkTimer: 2.5,
    isBlinking: false,
    fearSfxCooldown: 0
  };

  // Interactive physical objects on screen (food items, bouncy toy ball, floating fx particles)
  const foods = [];
  const toys = [];
  const fx = [];

  // Pointer drag/pet state
  let pointerDownOnPet = false;
  let isGrabbing = false;
  let activePointerId = null;
  let downX = 0;
  let downY = 0;
  let prevPtrX = 0;
  let prevPtrY = 0;
  let throwVx = 0;
  let throwVy = 0;
  let rubDistance = 0;
  let lastPetHeartTime = 0;
  let uiSyncTimer = 0;

  function getPetState() {
    const st = Solstice.Storage.load().pet;
    const sp = SPECIES_CONFIG[st.species] ? st.species : 'dog';
    const prof = st.profiles[sp];
    // Guarantee strict invariant: NEVER thin (< 1.0)
    if (prof.weight < MIN_WEIGHT) prof.weight = MIN_WEIGHT;
    return { root: st, species: sp, cfg: SPECIES_CONFIG[sp], profile: prof };
  }

  function getPhysiqueLabel(w) {
    if (w < 1.16) return 'Normal';
    if (w < 1.38) return 'Soft & Cozy';
    if (w < 1.66) return 'Chubby';
    if (w < 1.92) return 'Plump';
    return 'Overweight Unit';
  }

  function clientToCanvas(clientX, clientY) {
    if (!canvas) return { x: clientX, y: clientY };
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: clientX, y: clientY };
    return {
      x: ((clientX - rect.left) / rect.width) * width,
      y: ((clientY - rect.top) / rect.height) * height
    };
  }

  function getFloorY() {
    if (document.body.classList.contains('is-zen')) {
      return height - 18;
    }
    const dock = document.getElementById('bottom-dock');
    if (dock && !document.body.classList.contains('is-keyboard-open')) {
      const r = dock.getBoundingClientRect();
      if (r.height > 0) {
        const pt = clientToCanvas(r.left, r.top);
        if (pt.y > 120 && pt.y < height) {
          return Math.round(pt.y - 4);
        }
      }
    }
    return height - 84;
  }

  function getHitRadius() {
    const w = getPetState().profile.weight;
    return 36 + (w - 1) * 18;
  }

  function say(text, duration) {
    pet.speech = text;
    pet.speechTimer = duration || 2.1;
  }

  function spawnFx(x, y, kind, color) {
    fx.push({
      x: x + (Math.random() - 0.5) * 18,
      y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 44,
      vy: kind === 'sweat' ? (25 + Math.random() * 45) : (-38 - Math.random() * 42),
      kind: kind, // 'heart' | 'sweat' | 'note' | 'crumb' | 'spark'
      color: color || '#ff8fa8',
      life: 1.0,
      size: 6 + Math.random() * 5
    });
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nextW = Math.max(1, Math.round(rect.width || document.documentElement.clientWidth || global.innerWidth));
    const nextH = Math.max(1, Math.round(rect.height || document.documentElement.clientHeight || global.innerHeight));

    const sameWidth = Math.abs(nextW - width) < 40;
    const kbOpen = document.body.classList.contains('is-keyboard-open');
    if (kbOpen && sameWidth && nextH < height && height > 200) {
      return;
    }

    const nextDpr = Math.min(global.devicePixelRatio || 1, 2);
    if (nextW === width && nextH === height && nextDpr === dpr && canvas.width === Math.floor(nextW * nextDpr) && canvas.height === Math.floor(nextH * nextDpr)) {
      return;
    }

    dpr = nextDpr;
    width = nextW;
    height = nextH;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pet.x = Math.max(48, Math.min(width - 48, pet.x));
    const floor = getFloorY();
    if (pet.y > floor || (pet.grounded && !pet.onPlatformId)) pet.y = floor;
  }

  /* ---- FEEDING & TOY INTERACTIONS ---- */
  function dropFood(foodKey) {
    const info = FOOD_TYPES[foodKey] || FOOD_TYPES.meal;
    const st = getPetState();
    if (!st.root.enabled) {
      setEnabled(true);
    }
    const dropX = Math.max(80, Math.min(width - 80, pet.x + (Math.random() > 0.5 ? 1 : -1) * (95 + Math.random() * 130)));
    foods.push({
      key: foodKey,
      info: info,
      x: dropX,
      y: Math.max(110, pet.y - 210),
      vx: (Math.random() - 0.5) * 90,
      vy: -60,
      r: 13,
      grounded: false
    });
    say(info.emoji + ' Ooh, treat!', 1.6);
  }

  function tossToyBall() {
    const st = getPetState();
    if (!st.root.enabled) setEnabled(true);
    if (toys.length >= 2) toys.shift();
    toys.push({
      x: Math.max(90, Math.min(width - 90, width * 0.5 + (Math.random() - 0.5) * 260)),
      y: Math.max(120, height * 0.35),
      vx: (Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 140),
      vy: -140,
      r: 12,
      life: 16,
      rot: 0
    });
    say('🎾 Catch!', 1.5);
  }

  function consumeFood(food) {
    const info = food.info;
    const st = getPetState();
    const prof = st.profile;

    const alreadyFull = prof.fullness >= 0.65;
    const fatGain = alreadyFull ? info.overfeedFat : info.baseFat;

    Solstice.Storage.updateSection('pet', function (p) {
      const target = p.profiles[st.species];
      target.fullness = Math.min(1.0, target.fullness + info.fullness);
      target.happiness = Math.min(1.0, target.happiness + info.happy);
      // Weight can increase up to MAX_WEIGHT, NEVER drops below MIN_WEIGHT
      target.weight = Math.max(MIN_WEIGHT, Math.min(MAX_WEIGHT, +(target.weight + fatGain).toFixed(3)));
      target.feeds = (target.feeds || 0) + 1;
    });

    pet.eatTimer = 0.7;
    pet.squashX = 1.18;
    pet.squashY = 0.86;

    for (let i = 0; i < 8; i++) {
      spawnFx(pet.x + pet.dir * 16, pet.y - 20, 'crumb', info.color);
    }
    spawnFx(pet.x, pet.y - 46, 'heart', '#ff8fb1');

    if (Solstice.SynthEngine && Solstice.SynthEngine.playPropSound) {
      Solstice.SynthEngine.playPropSound('eat');
    }

    const newW = getPetState().profile.weight;
    if (fatGain > 0 && newW >= 1.65) {
      say('So stuffed... getting chonky! 🍰', 2.4);
    } else if (alreadyFull && fatGain > 0) {
      say('Full belly! Getting rounder~', 2.2);
    } else {
      say('Yum! Nom nom~', 1.8);
    }
    renderPetPanelUI();
  }

  function applyPetting() {
    const st = getPetState();
    pet.pettingGlow = 1.0;
    pet.squashX = 1.12;
    pet.squashY = 0.90;

    const now = performance.now();
    if (now - lastPetHeartTime > 260) {
      lastPetHeartTime = now;
      spawnFx(pet.x, pet.y - 48, 'heart', '#ff82a9');
      if (Solstice.SynthEngine && Solstice.SynthEngine.playPropSound) {
        Solstice.SynthEngine.playPropSound(st.cfg.sfx);
      }
      Solstice.Storage.updateSection('pet', function (p) {
        const target = p.profiles[st.species];
        target.happiness = Math.min(1.0, target.happiness + 0.04);
        target.pets = (target.pets || 0) + 1;
      });
      const msgs = {
        dog: 'Woof! ♥ Happy tail wags!',
        cat: 'Purrrr... ♥',
        turtle: 'Happy shell wiggle ♥',
        parrot: 'Chirp! ♪ Good scratches!'
      };
      say(msgs[st.species] || '♥', 1.7);
      renderPetPanelUI();
    }
  }

  /* ---- REAL 2D PHYSICS & AI BEHAVIOR LOOP ---- */
  function findSupportSurface(x, prevY, nextY) {
    const floor = getFloorY();
    // Check top edges of open widgets as walkable platforms (except when dragged below them)
    if (Solstice.Workspace && Solstice.Workspace.getOpenPanelRects && !(Solstice.Workspace.isMobileViewport && Solstice.Workspace.isMobileViewport())) {
      const rects = Solstice.Workspace.getOpenPanelRects();
      let bestTop = null;
      let bestId = null;
      for (let i = 0; i < rects.length; i++) {
        const r = rects[i];
        if (r.top < 110) continue;
        if (x >= r.left + 16 && x <= r.right - 16) {
          if (prevY <= r.top + 10 && nextY >= r.top) {
            if (bestTop === null || r.top < bestTop) {
              bestTop = r.top;
              bestId = r.id;
            }
          }
        }
      }
      if (bestTop !== null) {
        return { y: bestTop, platformId: bestId };
      }
    }
    if (nextY >= floor) {
      return { y: floor, platformId: null };
    }
    return null;
  }

  function updatePhysics(dt) {
    const st = getPetState();
    if (!st.root.enabled) return;

    const cfg = st.cfg;
    const prof = st.profile;
    const weight = Math.max(MIN_WEIGHT, prof.weight);
    const floor = getFloorY();

    // Gentle blinking & cooldowns
    pet.blinkTimer -= dt;
    if (pet.blinkTimer <= 0) {
      pet.isBlinking = !pet.isBlinking;
      pet.blinkTimer = pet.isBlinking ? 0.14 : (2.2 + Math.random() * 3.0);
    }
    pet.pettingGlow = Math.max(0, pet.pettingGlow - dt * 1.4);
    pet.eatTimer = Math.max(0, pet.eatTimer - dt);
    pet.speechTimer = Math.max(0, pet.speechTimer - dt);
    pet.fearSfxCooldown = Math.max(0, pet.fearSfxCooldown - dt);

    // Elastic squash-and-stretch + silky horizontal facing turn interpolation
    const smoothRate = 1 - Math.exp(-13 * dt);
    pet.squashX += (1 - pet.squashX) * smoothRate;
    pet.squashY += (1 - pet.squashY) * smoothRate;
    pet.visualDir += (pet.dir - pet.visualDir) * (1 - Math.exp(-14 * dt));
    if (Math.abs(pet.visualDir) < 0.08) pet.visualDir = pet.dir >= 0 ? 0.08 : -0.08;

    // Gentle passive digestion (fullness slowly decreases; weight NEVER goes below 1.0!)
    uiSyncTimer += dt;
    if (uiSyncTimer >= 2.0) {
      uiSyncTimer = 0;
      Solstice.Storage.updateSection('pet', function (p) {
        const target = p.profiles[st.species];
        target.fullness = Math.max(0.12, +(target.fullness - 0.008).toFixed(4));
        // Only excess weight above 1.0 burns off very slowly when walking/playing; NEVER below 1.0!
        if (target.weight > MIN_WEIGHT && pet.state === 'walk') {
          target.weight = Math.max(MIN_WEIGHT, +(target.weight - 0.004).toFixed(4));
        }
      });
      renderPetPanelUI();
    }

    // Update physical Food items
    for (let i = foods.length - 1; i >= 0; i--) {
      const f = foods[i];
      if (!f.grounded) {
        f.vy += GRAVITY * 0.85 * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        if (f.x < 24 || f.x > width - 24) {
          f.vx *= -0.6;
          f.x = Math.max(24, Math.min(width - 24, f.x));
        }
        if (f.y >= floor - f.r * 0.5) {
          f.y = floor - f.r * 0.5;
          if (Math.abs(f.vy) > 90) {
            f.vy *= -0.35;
            f.vx *= 0.65;
          } else {
            f.vy = 0;
            f.vx = 0;
            f.grounded = true;
          }
        }
      }
    }

    // Update physical Toy Balls
    for (let i = toys.length - 1; i >= 0; i--) {
      const b = toys[i];
      b.life -= dt;
      if (b.life <= 0) {
        toys.splice(i, 1);
        continue;
      }
      b.vy += GRAVITY * 0.78 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.vx * dt * 0.06;

      if (b.x < 20 || b.x > width - 20) {
        b.vx *= -0.78;
        b.x = Math.max(20, Math.min(width - 20, b.x));
      }
      if (b.y >= floor - b.r) {
        b.y = floor - b.r;
        b.vy *= -0.64;
        b.vx *= 0.92;
        if (Math.abs(b.vy) < 35) b.vy = 0;
      }
    }

    // Altitude above floor drives species-accurate fear of heights
    const altitude = Math.max(0, floor - pet.y);

    if (isGrabbing) {
      pet.state = 'grabbed';
      pet.grounded = false;
      pet.onPlatformId = null;

      // Spring-damped cursor follow for buttery-smooth grab feel
      const follow = 1 - Math.exp(-24 * dt);
      pet.x += (pet.grabTargetX - pet.x) * follow;
      pet.y += (pet.grabTargetY - pet.y) * follow;

      // Damped spring pendulum angle from horizontal hand swing
      const spring = -22 * pet.pendulumAngle - 4.8 * pet.pendulumVel;
      pet.pendulumVel += spring * dt;
      pet.pendulumAngle = Math.max(-0.65, Math.min(0.65, pet.pendulumAngle + pet.pendulumVel * dt));

      // Compute species-specific height fear!
      if (cfg.fearRate === 0) {
        pet.fearLevel = 0;
        pet.shellTuck = 0;
        pet.walkPhase += dt * 16; // Happy parrot wing flaps!
        if (altitude > 85 && Math.random() < dt * 2.2) {
          spawnFx(pet.x, pet.y - 34, 'note', '#ffe17d');
        }
        if (altitude > 110 && pet.fearSfxCooldown <= 0) {
          pet.fearSfxCooldown = 2.6;
          say('Wheee! Love the view! ♪', 1.8);
          if (Solstice.SynthEngine) Solstice.SynthEngine.playPropSound('parrot');
        }
      } else {
        const excessH = Math.max(0, altitude - cfg.fearThreshold);
        const targetFear = Math.min(1.0, (excessH / 180) * cfg.fearRate);
        pet.fearLevel += (targetFear - pet.fearLevel) * Math.min(1, dt * 8);

        if (st.species === 'turtle') {
          const targetTuck = altitude > 22 ? 1.0 : 0.0;
          pet.shellTuck += (targetTuck - pet.shellTuck) * Math.min(1, dt * 12);
        } else {
          pet.shellTuck = 0;
        }

        if (pet.fearLevel > 0.25) {
          pet.walkPhase += dt * (18 + pet.fearLevel * 12); // Dog frantic paw paddling!
          if (Math.random() < dt * (2 + pet.fearLevel * 4)) {
            spawnFx(pet.x, pet.y - 26, 'sweat', '#8ed4ff');
          }
          if (pet.fearSfxCooldown <= 0) {
            pet.fearSfxCooldown = 2.4;
            if (st.species === 'turtle') {
              say('Too high! Hiding in shell! 💦', 1.9);
            } else if (st.species === 'dog') {
              say('Whoa! Put me down! 💦', 1.9);
            } else if (st.species === 'cat') {
              say('Hmm... high perch.', 1.6);
            }
            if (Solstice.SynthEngine && st.species !== 'cat') {
              Solstice.SynthEngine.playPropSound('fear');
            }
          }
        }
      }
      return;
    }

    // Not grabbed -> pendulum settles smoothly
    pet.pendulumAngle *= Math.pow(0.06, dt);

    // Check if still supported when standing on a widget platform
    if (pet.grounded && pet.onPlatformId) {
      const rects = Solstice.Workspace ? Solstice.Workspace.getOpenPanelRects() : [];
      const plat = rects.find(function (r) { return r.id === pet.onPlatformId; });
      if (!plat || pet.x < plat.left + 12 || pet.x > plat.right - 12 || Math.abs(pet.y - plat.top) > 16) {
        pet.grounded = false;
        pet.onPlatformId = null;
      } else {
        pet.y = plat.top;
      }
    }

    // Airborne gravity & aerodynamics!
    if (!pet.grounded) {
      pet.state = 'falling';
      const prevY = pet.y;
      const massWeightFactor = 1 + (weight - 1) * 0.28;

      if (st.species === 'parrot') {
        // Parrot spreads wings and glides gently (chubbier parrots flap faster & glide slightly heavier!)
        const glideGravity = GRAVITY * cfg.airGravityScale * massWeightFactor;
        const maxDescend = 115 + (weight - 1) * 145;
        pet.vy = Math.min(maxDescend, pet.vy + glideGravity * dt);
        pet.vx *= Math.pow(0.45, dt);
        pet.walkPhase += dt * (18 + (weight - 1) * 10);
        pet.fearLevel = 0;
      } else {
        pet.vy += GRAVITY * cfg.airGravityScale * massWeightFactor * dt;
        pet.vx *= Math.pow(0.85, dt);

        if (st.species === 'cat') {
          // Cat physically rights itself mid-air!
          pet.pendulumAngle *= Math.pow(0.02, dt);
          pet.fearLevel = Math.max(0, pet.fearLevel - dt * 1.5);
        } else if (st.species === 'turtle') {
          pet.shellTuck = Math.min(1, pet.shellTuck + dt * 8);
          pet.fearLevel = Math.min(1, pet.fearLevel + dt * 2);
        } else if (st.species === 'dog') {
          pet.walkPhase += dt * 22;
        }
      }

      pet.x += pet.vx * dt;
      pet.y += pet.vy * dt;

      // Side viewport walls
      if (pet.x < 36) {
        pet.x = 36;
        pet.vx = Math.abs(pet.vx) * 0.55;
        pet.dir = 1;
      } else if (pet.x > width - 36) {
        pet.x = width - 36;
        pet.vx = -Math.abs(pet.vx) * 0.55;
        pet.dir = -1;
      }

      // Support collision (open panel tops OR floor)
      if (pet.vy >= 0) {
        const hit = findSupportSurface(pet.x, prevY, pet.y);
        if (hit) {
          const impact = Math.min(1.0, Math.abs(pet.vy) / 900);
          pet.y = hit.y;
          pet.onPlatformId = hit.platformId;
          pet.grounded = true;
          pet.vy = 0;
          pet.vx *= 0.3;

          // Realistic mass-weighted landing squash
          const squashAmt = impact * (0.22 + (weight - 1) * 0.14);
          pet.squashX = 1 + squashAmt;
          pet.squashY = Math.max(0.62, 1 - squashAmt * 0.85);

          if (impact > 0.28 && st.species !== 'parrot' && Solstice.SynthEngine) {
            Solstice.SynthEngine.playPropSound(st.species === 'cat' ? 'water' : 'thud');
          }
          if (pet.fearLevel > 0.45 && st.species === 'dog') {
            say('Phew! Safe ground!', 1.8);
          } else if (st.species === 'cat' && impact > 0.25) {
            say('Landed on my paws.', 1.5);
          }
          pet.state = 'idle';
          pet.stateTimer = st.species === 'turtle' ? 1.4 : 0.75;
        }
      }
      return;
    }

    // Grounded recovery
    pet.fearLevel = Math.max(0, pet.fearLevel - dt * 2.5);
    pet.shellTuck = Math.max(0, pet.shellTuck - dt * 1.4);

    // Ground AI: Priority 1 -> Chase Food! Priority 2 -> Chase Toy Ball! Priority 3 -> Free Roam!
    const speedScale = 1 / (1 + (weight - 1) * 0.56); // Chubbier pets visibly waddle slower!
    const moveSpeed = cfg.baseSpeed * speedScale;

    let targetFood = null;
    if (foods.length && !pet.onPlatformId) {
      let bestDist = Infinity;
      for (let i = 0; i < foods.length; i++) {
        const d = Math.abs(foods[i].x - pet.x);
        if (d < bestDist) {
          bestDist = d;
          targetFood = foods[i];
        }
      }
    }

    const velEase = 1 - Math.exp(-9.5 * dt);
    if (targetFood) {
      const dx = targetFood.x - pet.x;
      if (Math.abs(dx) < 28 && targetFood.grounded) {
        const idx = foods.indexOf(targetFood);
        if (idx !== -1) foods.splice(idx, 1);
        consumeFood(targetFood);
      } else {
        pet.state = 'walk';
        pet.dir = dx >= 0 ? 1 : -1;
        const targetVx = pet.dir * moveSpeed * 1.25;
        pet.vx += (targetVx - pet.vx) * velEase;
        pet.x += pet.vx * dt;
        pet.walkPhase += dt * (8 + speedScale * 5);
      }
    } else if (toys.length && !pet.onPlatformId) {
      const ball = toys[0];
      const dx = ball.x - pet.x;
      if (Math.abs(dx) < 30 && Math.abs(ball.y - (pet.y - 12)) < 42) {
        // Bat the toy ball playfully!
        ball.vx = pet.dir * (240 + Math.random() * 140);
        ball.vy = -210 - Math.random() * 110;
        pet.squashX = 0.9;
        pet.squashY = 1.14;
        spawnFx(pet.x, pet.y - 40, 'spark', '#ffe285');
        if (Solstice.SynthEngine) Solstice.SynthEngine.playPropSound(cfg.sfx);
        // Active play gently trims excess weight (strictly stopping at 1.0!)
        Solstice.Storage.updateSection('pet', function (p) {
          const t = p.profiles[st.species];
          t.happiness = Math.min(1.0, t.happiness + 0.03);
          if (t.weight > MIN_WEIGHT) {
            t.weight = Math.max(MIN_WEIGHT, +(t.weight - 0.025).toFixed(3));
          }
        });
        renderPetPanelUI();
      } else {
        pet.state = 'walk';
        pet.dir = dx >= 0 ? 1 : -1;
        const targetVx = pet.dir * moveSpeed * 1.3;
        pet.vx += (targetVx - pet.vx) * velEase;
        pet.x += pet.vx * dt;
        pet.walkPhase += dt * (9 + speedScale * 5);
      }
    } else if (pet.eatTimer <= 0 && pet.shellTuck < 0.2) {
      pet.stateTimer -= dt;
      if (pet.stateTimer <= 0) {
        if (pet.state === 'walk') {
          pet.state = 'idle';
          pet.stateTimer = 1.6 + Math.random() * 2.8;
        } else {
          pet.state = 'walk';
          pet.dir = Math.random() > 0.5 ? 1 : -1;
          pet.stateTimer = 1.8 + Math.random() * 3.4;
        }
      }
      const targetVx = pet.state === 'walk' ? (pet.dir * moveSpeed) : 0;
      pet.vx += (targetVx - pet.vx) * velEase;
      pet.x += pet.vx * dt;
      if (Math.abs(pet.vx) > 6) {
        pet.walkPhase += dt * (4 + (Math.abs(pet.vx) / Math.max(20, moveSpeed)) * 6);
      }
    } else {
      pet.vx *= Math.pow(0.08, dt);
      pet.x += pet.vx * dt;
    }

    // Clamp to viewport floor edges (or gently walk along widget platform top)
    if (pet.grounded && !pet.onPlatformId && Math.abs(pet.y - floor) > 1) {
      pet.y = floor;
    }
    if (pet.x < 44) {
      pet.x = 44;
      pet.dir = 1;
    } else if (pet.x > width - 44) {
      pet.x = width - 44;
      pet.dir = -1;
    }
  }

  /* ---- BESPOKE ILLUSTRATED PET RENDERER (Scales Physically with Weight & Emotion!) ---- */
  function drawPet(nowSec) {
    const st = getPetState();
    if (!st.root.enabled) return;

    const sp = st.species;
    const cfg = st.cfg;
    const weight = Math.max(MIN_WEIGHT, st.profile.weight);
    const fatness = weight - 1.0; // 0.0 (normal) -> 1.15 (super chonk)

    const bodyW = 24 + fatness * 19;
    const bodyH = 16 + fatness * 14;
    const waddleBob = pet.state === 'walk' ? Math.abs(Math.sin(pet.walkPhase)) * (4 - fatness * 1.1) : Math.sin(nowSec * 2.4) * 1.1;
    const fearShakeX = pet.fearLevel > 0.2 ? Math.sin(nowSec * 52) * pet.fearLevel * 3.5 : 0;

    // Grounded or projected contact shadow
    const floor = getFloorY();
    const shadowY = pet.onPlatformId ? pet.y : floor;
    const heightAboveShadow = Math.max(0, shadowY - pet.y);
    const shadowScale = Math.max(0.28, 1 - heightAboveShadow / 520);
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, ' + (0.28 * shadowScale) + ')';
    ctx.beginPath();
    ctx.ellipse(pet.x, shadowY + 2, (bodyW + 6) * shadowScale, 5.5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(pet.x + fearShakeX, pet.y - waddleBob);
    ctx.rotate(pet.pendulumAngle);
    ctx.scale(pet.visualDir * pet.squashX, pet.squashY);

    // Subtle warm glow while being petted
    if (pet.pettingGlow > 0.05) {
      const gg = ctx.createRadialGradient(0, -bodyH, 4, 0, -bodyH, bodyW * 2.0);
      gg.addColorStop(0, 'rgba(255, 175, 200, ' + (pet.pettingGlow * 0.35) + ')');
      gg.addColorStop(1, 'rgba(255, 175, 200, 0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(0, -bodyH, bodyW * 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    const legSwing = (pet.state === 'walk' || (isGrabbing && sp === 'dog' && pet.fearLevel > 0.25))
      ? Math.sin(pet.walkPhase) * 9
      : 0;
    const isHappyEye = pet.pettingGlow > 0.15 || pet.eatTimer > 0;
    const isScaredEye = pet.fearLevel > 0.3;

    if (sp === 'dog') {
      // Wagging tail
      const tailWag = Math.sin(nowSec * (isScaredEye ? 4 : 13)) * (isScaredEye ? 0.15 : 0.45);
      ctx.save();
      ctx.translate(-bodyW + 2, -bodyH - 4);
      ctx.rotate(-0.6 + tailWag);
      ctx.strokeStyle = cfg.primary;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-8, -12, 2, -18);
      ctx.stroke();
      ctx.restore();

      // 4 Paws
      ctx.strokeStyle = '#c4833e';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      [[-bodyW * 0.55, legSwing], [-bodyW * 0.3, -legSwing], [bodyW * 0.32, -legSwing], [bodyW * 0.56, legSwing]].forEach(function (l) {
        ctx.beginPath();
        ctx.moveTo(l[0], -11);
        ctx.lineTo(l[0] + l[1] * 0.65, -2);
        ctx.stroke();
      });

      // Chubby-scalable Torso + Cream Belly
      ctx.fillStyle = cfg.primary;
      ctx.beginPath();
      ctx.ellipse(0, -bodyH - 4, bodyW, bodyH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cfg.secondary;
      ctx.beginPath();
      ctx.ellipse(3, -bodyH + 2, bodyW * 0.72, bodyH * 0.64, 0, 0, Math.PI * 2);
      ctx.fill();

      // Head + Chubby Cheeks
      const hx = bodyW * 0.72;
      const hy = -bodyH - 13;
      ctx.fillStyle = cfg.primary;
      ctx.beginPath();
      ctx.arc(hx, hy, 14 + fatness * 3.2, 0, Math.PI * 2);
      ctx.fill();
      // Cream muzzle
      ctx.fillStyle = cfg.secondary;
      ctx.beginPath();
      ctx.ellipse(hx + 7, hy + 4, 8 + fatness * 1.8, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ears (flatten back when afraid of height!)
      ctx.fillStyle = '#c4833e';
      ctx.save();
      ctx.translate(hx - 4, hy - 10);
      ctx.rotate(isScaredEye ? -0.95 : -0.15);
      ctx.beginPath();
      ctx.moveTo(-6, 4);
      ctx.lineTo(-1, -11);
      ctx.lineTo(6, 3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Eyes & Nose
      drawFaceEyes(hx + 4, hy - 2, isHappyEye, isScaredEye, pet.isBlinking, '#1e1612');
      ctx.fillStyle = '#241812';
      ctx.beginPath();
      ctx.ellipse(hx + 13, hy + 2, 3, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      // Cute collar
      ctx.strokeStyle = '#d95757';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(hx - 11, hy + 10);
      ctx.lineTo(hx + 1, hy + 13);
      ctx.stroke();

    } else if (sp === 'cat') {
      // Loooong cat dangle stretch when lifted!
      const dangleStretch = isGrabbing ? 1.24 : 1.0;
      ctx.save();
      ctx.scale(1, dangleStretch);

      // Expressive curving tail
      ctx.strokeStyle = cfg.primary;
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-bodyW + 3, -bodyH);
      ctx.bezierCurveTo(-bodyW - 14, -bodyH - 18, -bodyW - 4, -bodyH - 32, -bodyW + 4 + Math.sin(nowSec * 4) * 6, -bodyH - 28);
      ctx.stroke();

      // Paws
      ctx.strokeStyle = cfg.secondary;
      ctx.lineWidth = 4.8;
      ctx.lineCap = 'round';
      [[-bodyW * 0.5, legSwing], [bodyW * 0.45, -legSwing]].forEach(function (l) {
        ctx.beginPath();
        ctx.moveTo(l[0], -10);
        ctx.lineTo(l[0] + l[1] * 0.55, -2);
        ctx.stroke();
      });

      // Plump cat body + tuxedo chest
      ctx.fillStyle = cfg.primary;
      ctx.beginPath();
      ctx.ellipse(0, -bodyH - 3, bodyW * 0.96, bodyH * 0.98, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cfg.secondary;
      ctx.beginPath();
      ctx.ellipse(bodyW * 0.32, -bodyH + 1, bodyW * 0.44, bodyH * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();

      // Head & pointed ears
      const hx = bodyW * 0.66;
      const hy = -bodyH - 14;
      ctx.fillStyle = cfg.primary;
      ctx.beginPath();
      ctx.arc(hx, hy, 13.5 + fatness * 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hx - 10, hy - 8);
      ctx.lineTo(hx - 6, hy - 22);
      ctx.lineTo(hx + 1, hy - 11);
      ctx.moveTo(hx + 1, hy - 11);
      ctx.lineTo(hx + 9, hy - 21);
      ctx.lineTo(hx + 11, hy - 7);
      ctx.fill();
      // Pink inner ear
      ctx.fillStyle = '#e79fb0';
      ctx.beginPath();
      ctx.moveTo(hx - 7, hy - 10);
      ctx.lineTo(hx - 5, hy - 17);
      ctx.lineTo(hx - 1, hy - 11);
      ctx.fill();

      drawFaceEyes(hx + 5, hy - 2, isHappyEye, isScaredEye, pet.isBlinking, '#f7c968');
      // Whiskers
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx + 10, hy + 2); ctx.lineTo(hx + 20, hy + 0);
      ctx.moveTo(hx + 10, hy + 4); ctx.lineTo(hx + 20, hy + 5);
      ctx.stroke();
      ctx.restore();

    } else if (sp === 'turtle') {
      // Shell tuck hides head & feet when lifted!
      const emerge = 1 - pet.shellTuck;

      // Stubby legs (retract smoothly when shellTuck -> 1)
      if (emerge > 0.12) {
        ctx.fillStyle = cfg.secondary;
        const lx1 = -bodyW * 0.48 + legSwing * 0.45 * emerge;
        const lx2 = bodyW * 0.44 - legSwing * 0.45 * emerge;
        ctx.beginPath();
        ctx.ellipse(lx1, -5 * emerge, 6.5 * emerge, 5 * emerge, 0, 0, Math.PI * 2);
        ctx.ellipse(lx2, -5 * emerge, 6.5 * emerge, 5 * emerge, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Chubby belly peeking slightly beneath shell if overweight
      if (fatness > 0.08) {
        ctx.fillStyle = '#c8dba4';
        ctx.beginPath();
        ctx.ellipse(0, -7, bodyW * 0.94, 5 + fatness * 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Head (retracts smoothly into shell when afraid of heights!)
      if (emerge > 0.1) {
        const hx = bodyW * 0.85 + emerge * 10;
        const hy = -13 - fatness * 3;
        ctx.fillStyle = cfg.secondary;
        ctx.beginPath();
        ctx.ellipse(hx - 6, hy + 2, 10 * emerge, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(hx, hy, (9.5 + fatness * 2.2) * emerge, 0, Math.PI * 2);
        ctx.fill();
        drawFaceEyes(hx + 3, hy - 1, isHappyEye, isScaredEye, pet.isBlinking, '#182419');
      }

      // Domed Shell with hexagonal pattern (scales wider & taller slightly as turtle grows chubby!)
      const shellW = bodyW * 1.02;
      const shellH = bodyH * 1.18;
      ctx.fillStyle = cfg.primary;
      ctx.beginPath();
      ctx.ellipse(0, -10, shellW, shellH, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      // Shell rim
      ctx.fillStyle = '#d7c488';
      ctx.beginPath();
      ctx.roundRect(-shellW - 2, -13, (shellW + 2) * 2, 5.5, 3);
      ctx.fill();
      // Decorative shell scutes
      ctx.strokeStyle = cfg.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -10 - shellH * 0.45, shellW * 0.36, 0, Math.PI * 2);
      ctx.stroke();

    } else if (sp === 'parrot') {
      // Vibrant tropical macaw / parakeet!
      const isFlapping = !pet.grounded || isGrabbing;
      const wingFlap = isFlapping ? Math.sin(pet.walkPhase * 1.3) * 0.85 : Math.sin(nowSec * 2) * 0.06;

      // Tail feathers
      ctx.fillStyle = '#2274a5';
      ctx.beginPath();
      ctx.moveTo(-bodyW * 0.55, -14);
      ctx.lineTo(-bodyW - 18, -3);
      ctx.lineTo(-bodyW - 10, -15);
      ctx.closePath();
      ctx.fill();

      // Little feet
      ctx.strokeStyle = '#d69c49';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-5, -9); ctx.lineTo(-5 + legSwing * 0.35, -1);
      ctx.moveTo(5, -9); ctx.lineTo(5 - legSwing * 0.35, -1);
      ctx.stroke();

      // Round plump bird body
      ctx.fillStyle = cfg.primary;
      ctx.beginPath();
      ctx.ellipse(0, -bodyH - 5, bodyW * 0.78, bodyH * 1.08, -0.18, 0, Math.PI * 2);
      ctx.fill();
      // Golden chest
      ctx.fillStyle = cfg.secondary;
      ctx.beginPath();
      ctx.ellipse(bodyW * 0.25, -bodyH - 3, bodyW * 0.42, bodyH * 0.75, -0.15, 0, Math.PI * 2);
      ctx.fill();

      // Flapping Wing!
      ctx.save();
      ctx.translate(-3, -bodyH - 8);
      ctx.rotate(wingFlap - (isFlapping ? 0.55 : 0));
      ctx.fillStyle = '#1f9d5d';
      ctx.beginPath();
      ctx.ellipse(-6, 4, 17 + fatness * 4, 8.5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4098e6';
      ctx.beginPath();
      ctx.ellipse(-12, 6, 10, 4.5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Head, crest & curved beak
      const hx = bodyW * 0.44;
      const hy = -bodyH - 18 - fatness * 4;
      ctx.fillStyle = cfg.primary;
      ctx.beginPath();
      ctx.arc(hx, hy, 12 + fatness * 2.5, 0, Math.PI * 2);
      ctx.fill();
      // Red-gold crest tuft
      ctx.fillStyle = cfg.accent;
      ctx.beginPath();
      ctx.moveTo(hx - 2, hy - 10);
      ctx.quadraticCurveTo(hx - 8, hy - 22, hx + 4, hy - 16);
      ctx.closePath();
      ctx.fill();
      // Curved beak
      ctx.fillStyle = '#f2b84b';
      ctx.beginPath();
      ctx.moveTo(hx + 9, hy - 4);
      ctx.quadraticCurveTo(hx + 21, hy - 2, hx + 15, hy + 7);
      ctx.lineTo(hx + 8, hy + 4);
      ctx.closePath();
      ctx.fill();
      // White cheek patch + eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(hx + 4, hy - 2, 5.5, 0, Math.PI * 2);
      ctx.fill();
      drawFaceEyes(hx + 5, hy - 2, isHappyEye, false, pet.isBlinking, '#151920');
    }

    ctx.restore();

    // Cute speech bubble above pet
    if (pet.speechTimer > 0 && pet.speech) {
      ctx.save();
      ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
      const padX = 11;
      const tw = ctx.measureText(pet.speech).width;
      const bw = tw + padX * 2;
      const bh = 25;
      const bx = Math.max(10, Math.min(width - bw - 10, pet.x - bw / 2));
      const by = Math.max(70, pet.y - bodyH * 2 - 44);
      const alpha = Math.min(1, pet.speechTimer * 1.6);

      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(18, 22, 34, 0.84)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f7f4ee';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pet.speech, bx + bw / 2, by + bh / 2 + 0.5);
      ctx.restore();
    }
  }

  function drawFaceEyes(x, y, happy, scared, blinking, color) {
    ctx.save();
    if (happy || blinking) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(x, y + 1, 3.2, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (scared) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#151518';
      ctx.beginPath();
      ctx.arc(x + 0.5, y, 2.0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x + 0.9, y - 0.9, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawObjectsAndFx(dt) {
    // Draw physical foods
    for (let i = 0; i < foods.length; i++) {
      const f = foods[i];
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(f.x, getFloorY() + 1, 10, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f.info.emoji, f.x, f.y);
      ctx.restore();
    }

    // Draw physical toy balls
    for (let i = 0; i < toys.length; i++) {
      const b = toys[i];
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.fillStyle = '#d4f55b';
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-b.r * 0.65, 0, b.r * 0.65, -0.9, 0.9);
      ctx.stroke();
      ctx.restore();
    }

    // Floating hearts, sweat drops, musical notes, crumbs
    for (let i = fx.length - 1; i >= 0; i--) {
      const p = fx[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * 1.15;
      if (p.life <= 0) {
        fx.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (p.kind === 'heart') {
        ctx.font = '14px sans-serif';
        ctx.fillText('♥', p.x, p.y);
      } else if (p.kind === 'sweat') {
        ctx.font = '13px sans-serif';
        ctx.fillText('💧', p.x, p.y);
      } else if (p.kind === 'note') {
        ctx.font = '15px sans-serif';
        ctx.fillText('♪', p.x, p.y);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.45 * p.life, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (ctx) {
      ctx.clearRect(0, 0, width, height);
      updatePhysics(dt);
      drawObjectsAndFx(dt);
      drawPet(now / 1000);
    }
    global.requestAnimationFrame(frame);
  }

  /* ---- DIRECT POINTER PETTING & GRABBING ANYWHERE ON SCREEN ---- */
  function isPointOnPet(x, y) {
    const st = getPetState();
    if (!st.root.enabled) return false;
    const hitR = getHitRadius();
    return Math.hypot(x - pet.x, y - (pet.y - 22)) <= hitR;
  }

  function bindGlobalPetPointer() {
    document.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      if (document.body.classList.contains('is-menu-open')) return;
      // Never hijack clicks inside form inputs or active buttons
      if (e.target.closest('button, input, textarea, select, a, .resize-handle')) return;
      resize();
      const pt = clientToCanvas(e.clientX, e.clientY);
      if (!isPointOnPet(pt.x, pt.y)) return;

      e.preventDefault();
      e.stopPropagation();
      pointerDownOnPet = true;
      isGrabbing = false;
      activePointerId = e.pointerId;
      downX = prevPtrX = pt.x;
      downY = prevPtrY = pt.y;
      throwVx = 0;
      throwVy = 0;
      rubDistance = 0;
    }, true);

    document.addEventListener('pointermove', function (e) {
      const pt = clientToCanvas(e.clientX, e.clientY);
      if (!pointerDownOnPet || e.pointerId !== activePointerId) {
        if (document.body.classList.contains('is-menu-open')) {
          if (document.body.style.cursor === 'grab') document.body.style.cursor = '';
          return;
        }
        // Gentle hover cursor cue when hovering directly over pet
        if (!e.target.closest('button, input, textarea, select, .resize-handle') && isPointOnPet(pt.x, pt.y)) {
          document.body.style.cursor = 'grab';
        } else if (document.body.style.cursor === 'grab' || document.body.style.cursor === 'grabbing') {
          if (!isGrabbing) document.body.style.cursor = '';
        }
        return;
      }

      const dx = pt.x - prevPtrX;
      const dy = pt.y - prevPtrY;
      const totalDist = Math.hypot(pt.x - downX, pt.y - downY);
      const liftDelta = downY - pt.y;

      // Lifting upward or dragging away starts Grabbing; gentle side-to-side rubbing on pet is Petting!
      if (!isGrabbing && (liftDelta > 16 || totalDist > 34)) {
        isGrabbing = true;
        pet.grabTargetX = pet.x;
        pet.grabTargetY = pet.y;
        document.body.style.cursor = 'grabbing';
        pet.grounded = false;
        pet.onPlatformId = null;
      }

      if (isGrabbing) {
        pet.grabTargetX = Math.max(30, Math.min(width - 30, pt.x));
        pet.grabTargetY = Math.max(76, Math.min(getFloorY(), pt.y + 18));
        if (Math.abs(dx) > 1.5) pet.dir = dx > 0 ? 1 : -1;
        pet.pendulumVel += -dx * 0.12;
        throwVx = throwVx * 0.58 + (dx * 40) * 0.42;
        throwVy = throwVy * 0.58 + (dy * 40) * 0.42;
      } else {
        rubDistance += Math.hypot(dx, dy);
        if (rubDistance > 14) {
          applyPetting();
          rubDistance = 0;
        }
      }

      prevPtrX = pt.x;
      prevPtrY = pt.y;
    }, { passive: false });

    function releasePet(e) {
      if (!pointerDownOnPet || (e.pointerId !== undefined && e.pointerId !== activePointerId)) return;
      if (isGrabbing) {
        isGrabbing = false;
        pet.vx = Math.max(-680, Math.min(680, throwVx));
        pet.vy = Math.max(-520, Math.min(520, throwVy));
        pet.grounded = false;
      } else {
        // Quick tap on pet = gentle petting!
        applyPetting();
      }
      pointerDownOnPet = false;
      activePointerId = null;
      document.body.style.cursor = '';
    }

    document.addEventListener('pointerup', releasePet);
    document.addEventListener('pointercancel', releasePet);

    // Prevent iOS Safari scroll/rubber-band from firing pointercancel while petting or lifting pet
    document.addEventListener('touchmove', function (e) {
      if (pointerDownOnPet && e.cancelable) {
        e.preventDefault();
      }
    }, { passive: false });
  }

  /* ---- PET PANEL UI CONTROLS ---- */
  function setSpecies(species) {
    if (!SPECIES_CONFIG[species]) return;
    Solstice.Storage.updateSection('pet', function (p) {
      p.species = species;
      p.enabled = true;
    });
    pet.fearLevel = 0;
    pet.shellTuck = 0;
    pet.squashX = 0.86;
    pet.squashY = 1.18;
    const st = getPetState();
    say('Hi! I’m ' + st.profile.name + ' ' + st.cfg.emoji, 2.2);
    if (Solstice.SynthEngine) Solstice.SynthEngine.playPropSound(st.cfg.sfx);
    renderPetPanelUI();
  }

  function setEnabled(enabled) {
    Solstice.Storage.updateSection('pet', function (p) { p.enabled = !!enabled; });
    renderPetPanelUI();
  }

  function renderPetPanelUI() {
    const st = getPetState();
    const prof = st.profile;
    const cfg = st.cfg;

    document.querySelectorAll('#pet-species-grid [data-species]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.species === st.species);
    });

    const nameInp = document.getElementById('pet-name-input');
    if (nameInp && document.activeElement !== nameInp) nameInp.value = prof.name;

    const physBadge = document.getElementById('pet-physique-badge');
    if (physBadge) physBadge.textContent = getPhysiqueLabel(prof.weight) + ' · ' + prof.weight.toFixed(2) + '×';

    const wFill = document.getElementById('pet-weight-fill');
    const wVal = document.getElementById('pet-weight-val');
    const wPct = Math.round(((prof.weight - MIN_WEIGHT) / (MAX_WEIGHT - MIN_WEIGHT)) * 100);
    if (wFill) wFill.style.width = Math.max(8, wPct) + '%';
    if (wVal) wVal.textContent = prof.weight.toFixed(2) + '×';

    const fFill = document.getElementById('pet-fullness-fill');
    const fVal = document.getElementById('pet-fullness-val');
    if (fFill) fFill.style.width = Math.round(prof.fullness * 100) + '%';
    if (fVal) fVal.textContent = Math.round(prof.fullness * 100) + '%';

    const hFill = document.getElementById('pet-happy-fill');
    const hVal = document.getElementById('pet-happy-val');
    if (hFill) hFill.style.width = Math.round(prof.happiness * 100) + '%';
    if (hVal) hVal.textContent = Math.round(prof.happiness * 100) + '%';

    const traitEl = document.getElementById('pet-trait-note');
    if (traitEl) traitEl.textContent = cfg.emoji + ' ' + cfg.fearLabel;

    const visToggle = document.getElementById('pet-visible-toggle');
    if (visToggle) visToggle.checked = !!st.root.enabled;
  }

  function init() {
    canvas = document.getElementById('pet-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resize();
    pet.x = Math.round(width * 0.5);
    pet.y = getFloorY();

    global.addEventListener('resize', resize);
    global.addEventListener('orientationchange', function () {
      resize();
      setTimeout(resize, 160);
    });
    global.addEventListener('pageshow', resize);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) resize();
    });
    if (global.visualViewport) {
      global.visualViewport.addEventListener('resize', resize);
    }
    if (typeof global.ResizeObserver === 'function') {
      const ro = new global.ResizeObserver(resize);
      ro.observe(canvas);
    }
    bindGlobalPetPointer();

    // Bind Pet Sanctuary panel buttons
    const spGrid = document.getElementById('pet-species-grid');
    if (spGrid) {
      spGrid.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-species]');
        if (btn) setSpecies(btn.dataset.species);
      });
    }

    const nameInp = document.getElementById('pet-name-input');
    if (nameInp) {
      nameInp.addEventListener('input', function () {
        const sp = getPetState().species;
        Solstice.Storage.updateSection('pet', function (p) {
          p.profiles[sp].name = nameInp.value.trim() || SPECIES_CONFIG[sp].label;
        });
      });
    }

    document.querySelectorAll('[data-feed]').forEach(function (btn) {
      btn.addEventListener('click', function () { dropFood(btn.dataset.feed); });
    });

    const ballBtn = document.getElementById('btn-pet-ball');
    if (ballBtn) ballBtn.addEventListener('click', tossToyBall);

    const petBtn = document.getElementById('btn-pet-pat');
    if (petBtn) petBtn.addEventListener('click', applyPetting);

    const visToggle = document.getElementById('pet-visible-toggle');
    if (visToggle) {
      visToggle.addEventListener('change', function () { setEnabled(visToggle.checked); });
    }

    renderPetPanelUI();
    lastFrame = performance.now();
    global.requestAnimationFrame(frame);
  }

  Solstice.Pet = {
    init: init,
    setSpecies: setSpecies,
    dropFood: dropFood,
    tossToyBall: tossToyBall,
    applyPetting: applyPetting,
    getLiveDebug: function () {
      const st = getPetState();
      return {
        species: st.species,
        x: Math.round(pet.x),
        y: Math.round(pet.y),
        weight: st.profile.weight,
        fullness: st.profile.fullness,
        fearLevel: +pet.fearLevel.toFixed(2),
        shellTuck: +pet.shellTuck.toFixed(2),
        state: pet.state,
        grounded: pet.grounded
      };
    }
  };
})(window);
