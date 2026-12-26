/* ==========================================================================
   Solstice Study — Achievements, Scholar XP Ranks & Unlockable Scene Relics
   ========================================================================== */
(function (global) {
  'use strict';

  const Solstice = (global.Solstice = global.Solstice || {});

  const RANKS = [
    { name: 'Initiate', minXp: 0 },
    { name: 'Page', minXp: 120 },
    { name: 'Scribe', minXp: 320 },
    { name: 'Archivist', minXp: 650 },
    { name: 'Stargazer', minXp: 1200 },
    { name: 'Chronomancer', minXp: 2200 },
    { name: 'Solstice Master', minXp: 4000 }
  ];

  // Collectible living effects that render directly inside the interactive scenes!
  const RELICS = [
    { id: 'fireflies', name: 'Spirit Fireflies', icon: '✧', reqMins: 5, desc: 'Bioluminescent fireflies drift peacefully across every scene.' },
    { id: 'lanterns', name: 'Floating Lanterns', icon: '🏮', reqMins: 15, desc: 'Warm glowing paper sky lanterns ascend gently in the background.' },
    { id: 'meteors', name: 'Meteor Shower', icon: '☄', reqMins: 30, desc: 'Periodic luminous shooting stars streak across the upper sky.' },
    { id: 'golden_koi', name: 'Golden Koi Shimmer', icon: '✨', reqMins: 60, desc: 'Awakens the golden koi & gilded water reflections.' },
    { id: 'aurora', name: 'Aurora Borealis', icon: '🌌', reqMins: 120, desc: 'Paints undulating northern lights ribbons across the sky.' },
    { id: 'celestial_chime', name: 'Prismatic Halos', icon: '◎', reqMins: 180, desc: 'Doubles every click ripple with ethereal starlight rings.' }
  ];

  // 22 Achievements spanning Focus, Streaks, Exploration & Craft
  const ACHIEVEMENTS = [
    // Focus Milestones
    { id: 'first_spark', cat: 'focus', icon: '🕯', name: 'First Spark', desc: 'Log your very first focus minute.', xp: 40, target: 1, get: function (s) { return s.totalFocusMinutes; } },
    { id: 'pomodoro_init', cat: 'focus', icon: '⏳', name: 'Pomodoro Initiate', desc: 'Accumulate 25 minutes of deep focus.', xp: 80, target: 25, get: function (s) { return s.totalFocusMinutes; } },
    { id: 'deep_flow', cat: 'focus', icon: '🌊', name: 'Deep Flow State', desc: 'Reach 60 total minutes of study time.', xp: 140, target: 60, get: function (s) { return s.totalFocusMinutes; } },
    { id: 'endurance', cat: 'focus', icon: '⛰', name: 'Scholar’s Endurance', desc: 'Accumulate 3 hours (180m) of focus.', xp: 240, target: 180, get: function (s) { return s.totalFocusMinutes; } },
    { id: 'archivist_10h', cat: 'focus', icon: '📜', name: 'Grand Archivist', desc: 'Accumulate 10 hours (600m) of focus.', xp: 450, target: 600, get: function (s) { return s.totalFocusMinutes; } },
    { id: 'master_25h', cat: 'focus', icon: '👑', name: 'Keeper of Solstice', desc: 'Accumulate 25 hours (1500m) of focus.', xp: 900, target: 1500, get: function (s) { return s.totalFocusMinutes; } },
    { id: 'session_5', cat: 'focus', icon: '🎯', name: 'Steady Cadence', desc: 'Complete 5 study sessions.', xp: 100, target: 5, get: function (s) { return s.totalSessions; } },
    { id: 'streak_3', cat: 'focus', icon: '🔥', name: 'Daily Rhythm', desc: 'Maintain a 3-day study streak.', xp: 120, target: 3, get: function (s) { return s.bestStreak; } },
    { id: 'streak_7', cat: 'focus', icon: '☀', name: 'Unbroken Flame', desc: 'Maintain a 7-day study streak.', xp: 260, target: 7, get: function (s) { return s.bestStreak; } },
    { id: 'dawn_scholar', cat: 'focus', icon: '🌅', name: 'Daylight Scholar', desc: 'Focus during a Daytime atmosphere.', xp: 50, target: 1, get: function (s) { return s.studiedTimes.indexOf('day') !== -1 ? 1 : 0; } },
    { id: 'dusk_dreamer', cat: 'focus', icon: '🌇', name: 'Golden Hour Flow', desc: 'Focus during a Dusk atmosphere.', xp: 50, target: 1, get: function (s) { return s.studiedTimes.indexOf('dusk') !== -1 ? 1 : 0; } },
    { id: 'night_owl', cat: 'focus', icon: '🌙', name: 'Night Owl', desc: 'Focus during a Nighttime atmosphere.', xp: 50, target: 1, get: function (s) { return s.studiedTimes.indexOf('night') !== -1 ? 1 : 0; } },

    // World & Exploration
    { id: 'four_seasons', cat: 'world', icon: '🍁', name: 'Four Seasons Wanderer', desc: 'Experience Spring, Summer, Autumn & Winter.', xp: 90, target: 4, get: function (s) { return s.seasonsVisited.length; } },
    { id: 'world_traveler', cat: 'world', icon: '🧭', name: 'Sanctuary Explorer', desc: 'Visit all 4 living study environments.', xp: 90, target: 4, get: function (s) { return s.scenesVisited.length; } },
    { id: 'cozy_keeper', cat: 'world', icon: '🐾', name: 'Tactile Keeper', desc: 'Interact with 5 props in the living worlds.', xp: 70, target: 5, get: function (s) { return s.propClicks; } },
    { id: 'stargazer', cat: 'world', icon: '✦', name: 'Sky Weaver', desc: 'Click the open sky or water 12 times.', xp: 80, target: 12, get: function (s) { return s.skySpawns; } },
    { id: 'wind_whisperer', cat: 'world', icon: '🍃', name: 'Wind Whisperer', desc: 'Drag across the scene to stir 5 breezes.', xp: 75, target: 5, get: function (s) { return s.breezeCount; } },

    // Craft: Dictionary, Music, AI
    { id: 'lexicographer', cat: 'knowledge', icon: '📖', name: 'Lexicographer', desc: 'Save 5 words to your personal Vocab Vault.', xp: 95, target: 5, get: function (s) { return s.wordsSaved; } },
    { id: 'flashcard_ace', cat: 'knowledge', icon: '🃏', name: 'Memory Weaver', desc: 'Review 5 flashcards inside the Lexicon.', xp: 95, target: 5, get: function (s) { return s.flashcardsReviewed; } },
    { id: 'sound_sculptor', cat: 'knowledge', icon: '♫', name: 'Sound Sculptor', desc: 'Layer 3 or more ambient soundscapes at once.', xp: 70, target: 3, get: function (s) { return s.maxAmbientLayers; } },
    { id: 'ai_dialogue', cat: 'knowledge', icon: '💬', name: 'Socratic Partner', desc: 'Have 5 exchanges with your Solstice AI companion.', xp: 100, target: 5, get: function (s) { return s.aiMessages; } },
    { id: 'relic_collector', cat: 'knowledge', icon: '✧', name: 'Relic Bearer', desc: 'Unlock at least 2 Living Scene Relics.', xp: 140, target: 2, get: function () { return Solstice.Storage.load().achievements.unlockedRelics.length; } }
  ];

  let activeFilter = 'all';

  function todayStr() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function yesterdayStr() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function getRankInfo(xp) {
    let cur = RANKS[0];
    let next = RANKS[1];
    for (let i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].minXp) {
        cur = RANKS[i];
        next = RANKS[i + 1] || null;
      }
    }
    const pct = next ? Math.min(100, ((xp - cur.minXp) / (next.minXp - cur.minXp)) * 100) : 100;
    return { name: cur.name, xp: xp, nextXp: next ? next.minXp : cur.minXp, pct: pct };
  }

  function evaluateAll() {
    const state = Solstice.Storage.load();
    if (state.settings && state.settings.achievementsEnabled === false) return;
    const s = state.stats;
    const ach = state.achievements;
    let newlyUnlocked = [];

    // 1. Check Living Relics unlocked via accumulated study time
    RELICS.forEach(function (relic) {
      if (s.totalFocusMinutes >= relic.reqMins && ach.unlockedRelics.indexOf(relic.id) === -1) {
        ach.unlockedRelics.push(relic.id);
        ach.activeRelics.push(relic.id);
        newlyUnlocked.push({ icon: relic.icon, title: 'Relic Unlocked: ' + relic.name, subtitle: 'Now active in your living scenes!' });
      }
    });

    // 2. Check 22 Achievements
    ACHIEVEMENTS.forEach(function (item) {
      if (ach.unlocked.indexOf(item.id) !== -1) return;
      const val = item.get(s);
      if (val >= item.target) {
        ach.unlocked.push(item.id);
        s.xp += item.xp;
        newlyUnlocked.push({ icon: item.icon, title: 'Achievement: ' + item.name, subtitle: '+' + item.xp + ' XP · ' + item.desc });
      }
    });

    if (newlyUnlocked.length) {
      Solstice.Storage.save();
      if (Solstice.SynthEngine && Solstice.SynthEngine.playPropSound) {
        Solstice.SynthEngine.playPropSound('unlock');
      }
      if (Solstice.WorldEngine && Solstice.WorldEngine.celebrateUnlock) {
        Solstice.WorldEngine.celebrateUnlock();
      }
      newlyUnlocked.forEach(function (n, idx) {
        setTimeout(function () {
          Solstice.Workspace.showToast(n.icon, n.title, n.subtitle);
        }, idx * 550);
      });
    }

    renderUI();
  }

  function recordStudyMinute(detail) {
    const today = todayStr();
    const yest = yesterdayStr();
    Solstice.Storage.updateSection('stats', function (s) {
      const mins = detail.minutes || 1;
      s.totalFocusMinutes += mins;
      s.xp += mins * 4;
      s.dailyMinutes[today] = (s.dailyMinutes[today] || 0) + mins;

      if (s.lastStudyDate !== today) {
        if (s.lastStudyDate === yest) s.currentStreak += 1;
        else s.currentStreak = 1;
        s.lastStudyDate = today;
        s.bestStreak = Math.max(s.bestStreak, s.currentStreak);
      }
      if (detail.time && s.studiedTimes.indexOf(detail.time) === -1) {
        s.studiedTimes.push(detail.time);
      }
    });
    evaluateAll();
  }

  function recordAtmosphereVisit(atmo) {
    if (!atmo) return;
    let changed = false;
    Solstice.Storage.updateSection('stats', function (s) {
      if (s.seasonsVisited.indexOf(atmo.season) === -1) {
        s.seasonsVisited.push(atmo.season);
        changed = true;
      }
      if (s.scenesVisited.indexOf(atmo.scene) === -1) {
        s.scenesVisited.push(atmo.scene);
        changed = true;
      }
    });
    if (changed) evaluateAll();
  }

  function toggleRelic(relicId) {
    const state = Solstice.Storage.load().achievements;
    if (state.unlockedRelics.indexOf(relicId) === -1) return;
    Solstice.Storage.updateSection('achievements', function (a) {
      const idx = a.activeRelics.indexOf(relicId);
      if (idx === -1) a.activeRelics.push(relicId);
      else a.activeRelics.splice(idx, 1);
    });
    renderUI();
  }

  function renderUI() {
    const state = Solstice.Storage.load();
    const s = state.stats;
    const ach = state.achievements;
    const rank = getRankInfo(s.xp);
    const todayMins = (s.dailyMinutes && s.dailyMinutes[todayStr()]) || 0;

    // Update Timer card footers
    const todayEl = document.getElementById('timer-today-summary');
    if (todayEl) todayEl.textContent = todayMins + ' min focused today';
    const rankEl = document.getElementById('timer-rank-summary');
    if (rankEl) rankEl.textContent = rank.name + ' · ' + s.xp + ' XP';
    const streakPill = document.getElementById('timer-streak-pill');
    if (streakPill) streakPill.textContent = s.currentStreak + 'd streak';

    // Update Chronicle panel header
    const rName = document.getElementById('achieve-rank-name');
    if (rName) rName.textContent = rank.name;
    const xpRead = document.getElementById('achieve-xp-readout');
    if (xpRead) xpRead.textContent = s.xp + ' XP';
    const xpFill = document.getElementById('achieve-xp-fill');
    if (xpFill) xpFill.style.width = rank.pct.toFixed(1) + '%';

    const totalM = document.getElementById('stat-total-mins');
    if (totalM) totalM.textContent = s.totalFocusMinutes >= 60 ? (Math.floor(s.totalFocusMinutes / 60) + 'h ' + (s.totalFocusMinutes % 60) + 'm') : (s.totalFocusMinutes + 'm');
    const sessEl = document.getElementById('stat-sessions');
    if (sessEl) sessEl.textContent = String(s.totalSessions);
    const strEl = document.getElementById('stat-streak');
    if (strEl) strEl.textContent = s.currentStreak + 'd';
    const unlEl = document.getElementById('stat-unlocked-count');
    if (unlEl) unlEl.textContent = ach.unlocked.length + '/' + ACHIEVEMENTS.length;

    // Render Relics Grid
    const relicsGrid = document.getElementById('relics-grid');
    if (relicsGrid) {
      relicsGrid.innerHTML = RELICS.map(function (r) {
        const unlocked = ach.unlockedRelics.indexOf(r.id) !== -1;
        const active = ach.activeRelics.indexOf(r.id) !== -1;
        const statusText = unlocked ? (active ? 'Active in scene' : 'Click to enable') : (s.totalFocusMinutes + '/' + r.reqMins + ' min');
        return '<button class="relic-card ' + (unlocked ? 'is-unlocked' : 'is-locked') + (active ? ' is-active' : '') + '" data-relic-id="' + r.id + '">' +
          '<div class="relic-top"><span>' + r.icon + ' ' + r.name + '</span></div>' +
          '<div class="relic-desc">' + r.desc + '</div>' +
          '<div class="relic-req">' + statusText + '</div>' +
        '</button>';
      }).join('');
    }

    // Render Achievements List
    const grid = document.getElementById('achievements-grid');
    if (grid) {
      const list = ACHIEVEMENTS.filter(function (a) {
        return activeFilter === 'all' || a.cat === activeFilter;
      });
      grid.innerHTML = list.map(function (item) {
        const unlocked = ach.unlocked.indexOf(item.id) !== -1;
        const current = Math.min(item.target, item.get(s));
        const pct = Math.min(100, Math.round((current / item.target) * 100));
        return '<div class="achieve-item' + (unlocked ? ' is-unlocked' : '') + '">' +
          '<div class="achieve-icon">' + item.icon + '</div>' +
          '<div class="achieve-info">' +
            '<div class="achieve-name"><span>' + item.name + '</span><span class="achieve-xp">' + (unlocked ? 'Unlocked' : '+' + item.xp + ' XP') + '</span></div>' +
            '<div class="achieve-desc">' + item.desc + '</div>' +
            '<div class="achieve-prog-bar"><div class="achieve-prog-fill" style="width:' + pct + '%"></div></div>' +
          '</div>' +
        '</div>';
      }).join('');
    }
  }

  function init() {
    const atmo = Solstice.ThemeEngine.getAtmosphere();
    recordAtmosphereVisit(atmo);

    global.addEventListener('solstice:atmosphere-change', function (e) {
      recordAtmosphereVisit(e.detail);
    });

    global.addEventListener('solstice:focus-minute', function (e) {
      recordStudyMinute(e.detail || { minutes: 1 });
    });

    global.addEventListener('solstice:session-complete', function () {
      Solstice.Storage.updateSection('stats', function (s) {
        s.totalSessions += 1;
        s.xp += 25;
      });
      evaluateAll();
    });

    global.addEventListener('solstice:world-interact', function (e) {
      const d = e.detail || {};
      Solstice.Storage.updateSection('stats', function (s) {
        if (d.kind === 'prop') s.propClicks += 1;
        else if (d.kind === 'sky') s.skySpawns += 1;
        else if (d.kind === 'breeze') s.breezeCount += 1;
      });
      evaluateAll();
    });

    global.addEventListener('solstice:ambient-change', function (e) {
      const layers = (e.detail && e.detail.activeLayers) || 0;
      const cur = Solstice.Storage.load().stats.maxAmbientLayers || 0;
      if (layers > cur) {
        Solstice.Storage.updateSection('stats', function (s) { s.maxAmbientLayers = layers; });
        evaluateAll();
      }
    });

    global.addEventListener('solstice:vocab-saved', function (e) {
      const count = (e.detail && e.detail.count) || 0;
      Solstice.Storage.updateSection('stats', function (s) {
        s.wordsSaved = Math.max(s.wordsSaved, count);
      });
      evaluateAll();
    });

    global.addEventListener('solstice:flashcard-reviewed', function () {
      Solstice.Storage.updateSection('stats', function (s) {
        s.flashcardsReviewed += 1;
        s.xp += 10;
      });
      evaluateAll();
    });

    global.addEventListener('solstice:ai-message', function () {
      Solstice.Storage.updateSection('stats', function (s) {
        s.aiMessages += 1;
        s.xp += 6;
      });
      evaluateAll();
    });

    // Click bindings
    const relicsGrid = document.getElementById('relics-grid');
    if (relicsGrid) {
      relicsGrid.addEventListener('click', function (e) {
        const card = e.target.closest('[data-relic-id]');
        if (card) toggleRelic(card.dataset.relicId);
      });
    }

    const filterRow = document.getElementById('achieve-filter-pills');
    if (filterRow) {
      filterRow.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-filter]');
        if (!btn) return;
        activeFilter = btn.dataset.filter;
        filterRow.querySelectorAll('.chip-btn').forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        renderUI();
      });
    }

    renderUI();
  }

  Solstice.Achievements = {
    init: init,
    renderUI: renderUI,
    RELICS: RELICS
  };
})(window);
