/* ==========================================================================
   Focus — Persistence (localStorage + IndexedDB for Local Audio)
   ========================================================================== */
(function (global) {
  'use strict';

  // Polyfill CanvasRenderingContext2D.roundRect for iOS 15 / older Safari
  if (global.CanvasRenderingContext2D && !global.CanvasRenderingContext2D.prototype.roundRect) {
    global.CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, radii) {
      let r = typeof radii === 'number' ? radii : (Array.isArray(radii) ? radii[0] : 0) || 0;
      r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
      this.moveTo(x + r, y);
      this.arcTo(x + w, y, x + w, y + h, r);
      this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r);
      this.arcTo(x, y, x + w, y, r);
      this.closePath();
      return this;
    };
  }

  const Solstice = (global.Solstice = global.Solstice || {});
  const STATE_KEY = 'solstice_study_state_v1';
  const API_KEY_STORAGE = 'solstice_openrouter_key';
  const DB_NAME = 'SolsticeAudioDB';
  const STORE_NAME = 'tracks';

  const DEFAULT_STATE = {
    settings: {
      uiLang: 'en',              // 'en' | 'zh-TW' | 'zh-CN'
      dictLang: 'zh-TW',         // Default: Traditional Chinese (繁體中文)
      aiEnabled: true,           // Master switch to completely enable/disable AI Chat
      achievementsEnabled: true, // Master switch to completely enable/disable Achievements & Relics
      showMainMenuOnStart: true, // Show frosted Main Menu on startup
      startInFullscreen: false,  // Launch PC desktop app in native fullscreen
      smoothness: 'ultra',       // 'ultra' | 'standard' | 'reduced'
      glassBlur: 24,             // px
      grainOpacity: 0.09,        // 0..0.20
      parallax: 1.0,             // 0..1.5
      sfxEnabled: true,          // Prop & Pet sound effects
      bellEnabled: true,         // Timer completion singing bowl
      autoAdvance: false,        // Auto-advance Focus <-> Break
      appIcon: 'portal'          // 'portal' (Warm Window) | 'dial' (Celestial Dial) | 'hourglass' (Frosted Hourglass)
    },
    atmosphere: {
      scene: 'cozy',
      seasonMode: 'auto',
      timeMode: 'auto',
      lampOn: true,
      cabinLit: true,
      lanternOn: true,
      hemisphere: 'north'
    },
    timer: {
      mode: 'pomodoro',
      phase: 'focus',
      pomoMins: 25,
      shortBreakMins: 5,
      longBreakMins: 15,
      deepMins: 50,
      deepBreakMins: 10,
      customFocusMins: 25,
      customBreakMins: 5,
      goal: '',
      tasks: []
    },
    stats: {
      totalFocusMinutes: 0,
      totalSessions: 0,
      currentStreak: 0,
      bestStreak: 0,
      lastStudyDate: null,
      dailyMinutes: {},
      xp: 0,
      seasonsVisited: [],
      scenesVisited: [],
      propClicks: 0,
      skySpawns: 0,
      breezeCount: 0,
      wordsSaved: 0,
      flashcardsReviewed: 0,
      aiMessages: 0,
      maxAmbientLayers: 0,
      studiedTimes: []
    },
    achievements: {
      unlocked: [],
      unlockedRelics: [],
      activeRelics: []
    },
    vocab: {
      saved: [],
      history: []
    },
    audio: {
      masterVolume: 0.8,
      muted: false,
      lofiEnabled: false,
      lofiPreset: 'rhodes',
      autoSync: true,
      channels: {
        rain: 0.18,
        fire: 0.34,
        wind: 0.14,
        night: 0,
        cafe: 0,
        chimes: 0.1
      },
      ytUrl: ''
    },
    ai: {
      model: 'google/gemini-2.5-flash',
      customModel: '',
      shareContext: true,
      messages: []
    },
    workspace: {
      openPanels: ['timer', 'ai'],
      positions: {},
      sizes: {},
      zenMode: false
    },
    pet: {
      enabled: true,
      species: 'dog',
      profiles: {
        dog:    { name: 'Mochi',  weight: 1.0, fullness: 0.42, happiness: 0.82, feeds: 0, pets: 0 },
        cat:    { name: 'Luna',   weight: 1.0, fullness: 0.42, happiness: 0.85, feeds: 0, pets: 0 },
        turtle: { name: 'Pebble', weight: 1.0, fullness: 0.42, happiness: 0.80, feeds: 0, pets: 0 },
        parrot: { name: 'Kiwi',   weight: 1.0, fullness: 0.42, happiness: 0.88, feeds: 0, pets: 0 }
      }
    }
  };

  function deepMerge(base, incoming) {
    if (!incoming || typeof incoming !== 'object') return structuredCloneFallback(base);
    const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    Object.keys(incoming).forEach(function (k) {
      const bVal = out[k];
      const iVal = incoming[k];
      if (iVal && typeof iVal === 'object' && !Array.isArray(iVal) && bVal && typeof bVal === 'object' && !Array.isArray(bVal)) {
        out[k] = deepMerge(bVal, iVal);
      } else if (iVal !== undefined) {
        out[k] = iVal;
      }
    });
    return out;
  }

  function structuredCloneFallback(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  let cache = null;

  function load() {
    if (cache) return cache;
    try {
      const raw = global.localStorage.getItem(STATE_KEY);
      if (raw) {
        cache = deepMerge(DEFAULT_STATE, JSON.parse(raw));
      } else {
        cache = structuredCloneFallback(DEFAULT_STATE);
      }
    } catch (e) {
      cache = structuredCloneFallback(DEFAULT_STATE);
    }
    return cache;
  }

  function save() {
    if (!cache) return;
    try {
      global.localStorage.setItem(STATE_KEY, JSON.stringify(cache));
    } catch (e) {
      // Ignore quota or restricted storage errors gracefully
    }
  }

  function updateSection(section, mutator) {
    const state = load();
    if (typeof mutator === 'function') {
      mutator(state[section]);
    } else if (mutator && typeof mutator === 'object') {
      state[section] = deepMerge(state[section], mutator);
    }
    save();
    return state[section];
  }

  function getApiKey() {
    try {
      return global.localStorage.getItem(API_KEY_STORAGE) || '';
    } catch (e) {
      return '';
    }
  }

  function setApiKey(key) {
    try {
      if (key && key.trim()) {
        global.localStorage.setItem(API_KEY_STORAGE, key.trim());
      } else {
        global.localStorage.removeItem(API_KEY_STORAGE);
      }
    } catch (e) {}
  }

  function clearApiKey() {
    try {
      global.localStorage.removeItem(API_KEY_STORAGE);
    } catch (e) {}
  }

  function openAudioDB() {
    return new Promise(function (resolve, reject) {
      if (!global.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = global.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function (ev) {
        const db = ev.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('IndexedDB error')); };
    });
  }

  const AudioDB = {
    addTrack: function (track) {
      return openAudioDB().then(function (db) {
        return new Promise(function (resolve, reject) {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(track);
          tx.oncomplete = function () { resolve(track); };
          tx.onerror = function () { reject(tx.error); };
        });
      });
    },
    getAllTracks: function () {
      return openAudioDB().then(function (db) {
        return new Promise(function (resolve, reject) {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).getAll();
          req.onsuccess = function () {
            const rows = req.result || [];
            rows.sort(function (a, b) { return (a.addedAt || 0) - (b.addedAt || 0); });
            resolve(rows);
          };
          req.onerror = function () { reject(req.error); };
        });
      }).catch(function () { return []; });
    },
    deleteTrack: function (id) {
      return openAudioDB().then(function (db) {
        return new Promise(function (resolve, reject) {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).delete(id);
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { reject(tx.error); };
        });
      });
    }
  };

  Solstice.Storage = {
    load: load,
    save: save,
    updateSection: updateSection,
    getApiKey: getApiKey,
    setApiKey: setApiKey,
    clearApiKey: clearApiKey,
    AudioDB: AudioDB
  };
})(window);
