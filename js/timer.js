/* ==========================================================================
   Solstice Study — Drift-Resistant Study Timer & Session Intention Checklist
   ========================================================================== */
(function (global) {
  'use strict';

  const Solstice = (global.Solstice = global.Solstice || {});

  const RING_CIRCUMFERENCE = 2 * Math.PI * 96; // 603.185789
  const MODE_PRESETS = {
    pomodoro: { focus: 25, short: 5, long: 15 },
    deep:     { focus: 50, short: 10, long: 20 }
  };

  let mode = 'pomodoro';
  let phase = 'focus';
  let isRunning = false;
  let totalSeconds = 25 * 60;
  let remainingSeconds = 25 * 60;
  let elapsedStopwatch = 0;
  let focusedSecondsInSession = 0;
  let minuteBucketSec = 0;
  let lastTickMs = 0;
  let intervalId = null;

  function getPhaseDurationSec(m, p) {
    const tState = Solstice.Storage.load().timer;
    if (m === 'custom') {
      if (p === 'focus') return Math.max(1, tState.customFocusMins || 25) * 60;
      if (p === 'short') return Math.max(1, tState.customBreakMins || 5) * 60;
      return Math.max(1, (tState.customBreakMins || 5) * 3) * 60;
    }
    if (m === 'deep') {
      if (p === 'focus') return Math.max(5, tState.deepMins || 50) * 60;
      if (p === 'short') return Math.max(1, tState.deepBreakMins || 10) * 60;
      return Math.max(5, (tState.deepBreakMins || 10) * 2) * 60;
    }
    // Pomodoro defaults customizable in Configure Menu
    if (p === 'focus') return Math.max(1, tState.pomoMins || 25) * 60;
    if (p === 'short') return Math.max(1, tState.shortBreakMins || 5) * 60;
    return Math.max(1, tState.longBreakMins || 15) * 60;
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    const mm = (mins < 10 ? '0' : '') + mins;
    const ss = (rem < 10 ? '0' : '') + rem;
    return hrs > 0 ? (hrs + ':' + mm + ':' + ss) : (mm + ':' + ss);
  }

  function updateDisplay() {
    const displayEl = document.getElementById('timer-display');
    const subEl = document.getElementById('timer-phase-label');
    const ringEl = document.getElementById('timer-ring-progress');
    const toggleLbl = document.getElementById('timer-toggle-label');

    const shownSec = mode === 'stopwatch' ? elapsedStopwatch : remainingSeconds;
    const text = formatMMSS(shownSec);
    if (displayEl) displayEl.textContent = text;

    if (subEl) {
      if (mode === 'stopwatch') {
        subEl.textContent = isRunning ? 'Flowing freely' : (elapsedStopwatch > 0 ? 'Flow paused' : 'Open flow session');
      } else {
        const phaseName = phase === 'focus' ? 'Focus session' : (phase === 'short' ? 'Short break' : 'Long break');
        subEl.textContent = isRunning ? (phaseName + ' · active') : (phaseName + ' · ready');
      }
    }

    if (toggleLbl) {
      if (isRunning) toggleLbl.textContent = 'Pause';
      else if (mode === 'stopwatch') toggleLbl.textContent = elapsedStopwatch > 0 ? 'Resume Flow' : 'Begin Flow';
      else toggleLbl.textContent = remainingSeconds < totalSeconds ? 'Resume' : (phase === 'focus' ? 'Begin Focus' : 'Start Break');
    }

    if (ringEl) {
      let progress = 0;
      if (mode === 'stopwatch') {
        // Gentle repeating 60-minute dial
        progress = (elapsedStopwatch % 3600) / 3600;
      } else {
        progress = totalSeconds > 0 ? 1 - (remainingSeconds / totalSeconds) : 0;
      }
      const offset = RING_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, progress)));
      ringEl.style.strokeDasharray = String(RING_CIRCUMFERENCE);
      ringEl.style.strokeDashoffset = String(offset);
    }

    const baseTitle = Solstice.I18n ? Solstice.I18n.t('appTitle') : 'Focus — Study Timer';
    document.title = isRunning ? (text + ' · Focus') : baseTitle;
  }

  function tick() {
    if (!isRunning) return;
    const now = Date.now();
    const deltaSec = (now - lastTickMs) / 1000;
    lastTickMs = now;
    if (deltaSec <= 0) return;

    const isFocusActive = mode === 'stopwatch' || phase === 'focus';
    if (isFocusActive) {
      focusedSecondsInSession += deltaSec;
      minuteBucketSec += deltaSec;
      while (minuteBucketSec >= 60) {
        minuteBucketSec -= 60;
        const atmo = Solstice.ThemeEngine.getAtmosphere();
        global.dispatchEvent(new CustomEvent('solstice:focus-minute', {
          detail: { minutes: 1, time: atmo.time, season: atmo.season, scene: atmo.scene }
        }));
      }
    }

    if (mode === 'stopwatch') {
      elapsedStopwatch += deltaSec;
    } else {
      remainingSeconds -= deltaSec;
      if (remainingSeconds <= 0) {
        remainingSeconds = 0;
        finishCurrentSession(true);
        return;
      }
    }
    updateDisplay();
  }

  let wakeLockSentinel = null;

  function acquireWakeLock() {
    if (!navigator.wakeLock || !navigator.wakeLock.request || wakeLockSentinel) return;
    navigator.wakeLock.request('screen').then(function (sentinel) {
      wakeLockSentinel = sentinel;
      sentinel.addEventListener('release', function () {
        wakeLockSentinel = null;
      });
    }).catch(function () {});
  }

  function releaseWakeLock() {
    if (!wakeLockSentinel) return;
    const s = wakeLockSentinel;
    wakeLockSentinel = null;
    s.release().catch(function () {});
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && isRunning) {
      tick();
      acquireWakeLock();
    }
  });

  function start() {
    if (isRunning) return;
    isRunning = true;
    lastTickMs = Date.now();
    if (!intervalId) {
      intervalId = setInterval(tick, 250);
    }
    acquireWakeLock();
    updateDisplay();
  }

  function pause() {
    if (!isRunning) return;
    tick();
    isRunning = false;
    releaseWakeLock();
    updateDisplay();
  }

  function toggle() {
    if (isRunning) pause();
    else start();
  }

  function reset() {
    pause();
    focusedSecondsInSession = 0;
    minuteBucketSec = 0;
    elapsedStopwatch = 0;
    totalSeconds = getPhaseDurationSec(mode, phase);
    remainingSeconds = totalSeconds;
    updateDisplay();
  }

  function finishCurrentSession(completedNaturally) {
    pause();
    const atmo = Solstice.ThemeEngine.getAtmosphere();
    const isFocus = mode === 'stopwatch' || phase === 'focus';

    if (isFocus) {
      // Credit any remaining partial minute if user completed or focused >= 15s
      const unloggedMins = minuteBucketSec >= 15 ? 1 : 0;
      const loggedTotalMins = Math.max(
        completedNaturally ? Math.round(totalSeconds / 60) : Math.floor(focusedSecondsInSession / 60) + unloggedMins,
        unloggedMins
      );

      if (unloggedMins > 0) {
        global.dispatchEvent(new CustomEvent('solstice:focus-minute', {
          detail: { minutes: unloggedMins, time: atmo.time, season: atmo.season, scene: atmo.scene }
        }));
      }

      if (loggedTotalMins > 0 || completedNaturally) {
        global.dispatchEvent(new CustomEvent('solstice:session-complete', {
          detail: {
            minutes: Math.max(1, loggedTotalMins),
            mode: mode,
            time: atmo.time,
            season: atmo.season,
            scene: atmo.scene
          }
        }));
        if (Solstice.SynthEngine && Solstice.SynthEngine.playPropSound) {
          Solstice.SynthEngine.playPropSound('bell');
        }
        Solstice.Workspace.showToast('✦', 'Focus Session Logged', Math.max(1, loggedTotalMins) + ' min added to your Solstice chronicle.');
      } else {
        Solstice.Workspace.showToast('⏱', 'Session Reset', 'Focus for at least 15 seconds to log a session.');
      }
    } else {
      if (Solstice.SynthEngine && Solstice.SynthEngine.playPropSound) {
        Solstice.SynthEngine.playPropSound('bell');
      }
      Solstice.Workspace.showToast('☀', 'Break Complete', 'Ready for your next focus sprint.');
    }

    focusedSecondsInSession = 0;
    minuteBucketSec = 0;
    elapsedStopwatch = 0;

    if (mode !== 'stopwatch') {
      if (phase === 'focus') setPhase('short');
      else setPhase('focus');
      const settings = Solstice.Storage.load().settings || {};
      if (completedNaturally && settings.autoAdvance) {
        start();
      }
    } else {
      updateDisplay();
    }
  }

  function setMode(nextMode) {
    mode = nextMode;
    Solstice.Storage.updateSection('timer', function (t) { t.mode = nextMode; });

    document.querySelectorAll('#timer-mode-tabs .mode-pill').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.mode === mode);
    });
    const customRow = document.getElementById('custom-duration-row');
    if (customRow) customRow.classList.toggle('hidden', mode !== 'custom');

    const phaseRow = document.getElementById('timer-phase-row');
    if (phaseRow) phaseRow.classList.toggle('hidden', mode === 'stopwatch');

    reset();
  }

  function setPhase(nextPhase) {
    phase = nextPhase;
    Solstice.Storage.updateSection('timer', function (t) { t.phase = nextPhase; });
    document.querySelectorAll('#timer-phase-row .phase-chip').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.phase === phase);
    });
    reset();
  }

  /* ---- SESSION INTENTION & MINI CHECKLIST ---- */
  function renderTasks() {
    const list = document.getElementById('study-task-list');
    if (!list) return;
    const tasks = Solstice.Storage.load().timer.tasks || [];
    if (!tasks.length) {
      list.innerHTML = '';
      return;
    }
    list.innerHTML = tasks.map(function (t) {
      return '<li class="task-item' + (t.done ? ' is-done' : '') + '" data-task-id="' + t.id + '">' +
        '<input type="checkbox"' + (t.done ? ' checked' : '') + ' />' +
        '<span>' + Solstice.Workspace.escapeHtml(t.text) + '</span>' +
        '<button class="task-del-btn" title="Remove">&times;</button>' +
      '</li>';
    }).join('');
  }

  function addTask(text) {
    const clean = (text || '').trim();
    if (!clean) return;
    Solstice.Storage.updateSection('timer', function (t) {
      t.tasks.push({ id: 'tsk_' + Date.now(), text: clean, done: false });
    });
    renderTasks();
  }

  function getContext() {
    const tState = Solstice.Storage.load().timer;
    return {
      mode: mode,
      phase: phase,
      isRunning: isRunning,
      timeDisplay: formatMMSS(mode === 'stopwatch' ? elapsedStopwatch : remainingSeconds),
      goal: tState.goal || '',
      openTasks: (tState.tasks || []).filter(function (x) { return !x.done; }).map(function (x) { return x.text; })
    };
  }

  function init() {
    const tState = Solstice.Storage.load().timer;
    mode = tState.mode || 'pomodoro';
    phase = tState.phase || 'focus';

    const customFocus = document.getElementById('custom-focus-mins');
    const customBreak = document.getElementById('custom-break-mins');
    if (customFocus) customFocus.value = String(tState.customFocusMins || 25);
    if (customBreak) customBreak.value = String(tState.customBreakMins || 5);

    const applyCustom = document.getElementById('btn-apply-custom');
    if (applyCustom) {
      applyCustom.addEventListener('click', function () {
        const f = Math.max(1, Math.min(180, parseInt(customFocus.value, 10) || 25));
        const b = Math.max(1, Math.min(60, parseInt(customBreak.value, 10) || 5));
        customFocus.value = String(f);
        customBreak.value = String(b);
        Solstice.Storage.updateSection('timer', function (t) {
          t.customFocusMins = f;
          t.customBreakMins = b;
        });
        reset();
      });
    }

    const modeTabs = document.getElementById('timer-mode-tabs');
    if (modeTabs) {
      modeTabs.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-mode]');
        if (btn) setMode(btn.dataset.mode);
      });
    }

    const phaseRow = document.getElementById('timer-phase-row');
    if (phaseRow) {
      phaseRow.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-phase]');
        if (btn) setPhase(btn.dataset.phase);
      });
    }

    const toggleBtn = document.getElementById('btn-timer-toggle');
    if (toggleBtn) toggleBtn.addEventListener('click', toggle);

    const resetBtn = document.getElementById('btn-timer-reset');
    if (resetBtn) resetBtn.addEventListener('click', reset);

    const completeBtn = document.getElementById('btn-timer-complete');
    if (completeBtn) {
      completeBtn.addEventListener('click', function () {
        finishCurrentSession(false);
      });
    }

    // Study intention & tasks
    const goalInput = document.getElementById('study-goal-input');
    const addBtn = document.getElementById('btn-add-task');
    if (goalInput) {
      goalInput.value = tState.goal || '';
      goalInput.addEventListener('input', function () {
        Solstice.Storage.updateSection('timer', function (t) { t.goal = goalInput.value; });
      });
      goalInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && goalInput.value.trim()) {
          e.preventDefault();
          addTask(goalInput.value);
          goalInput.value = '';
        }
      });
    }
    if (addBtn && goalInput) {
      addBtn.addEventListener('click', function () {
        if (!goalInput.value.trim()) return;
        addTask(goalInput.value);
        goalInput.value = '';
      });
    }

    const taskList = document.getElementById('study-task-list');
    if (taskList) {
      taskList.addEventListener('click', function (e) {
        const item = e.target.closest('.task-item');
        if (!item) return;
        const id = item.dataset.taskId;
        if (e.target.closest('.task-del-btn')) {
          Solstice.Storage.updateSection('timer', function (t) {
            t.tasks = t.tasks.filter(function (x) { return x.id !== id; });
          });
          renderTasks();
        } else if (e.target.type === 'checkbox') {
          Solstice.Storage.updateSection('timer', function (t) {
            const found = t.tasks.find(function (x) { return x.id === id; });
            if (found) found.done = e.target.checked;
          });
          renderTasks();
        }
      });
    }

    setMode(mode);
    setPhase(phase);
    renderTasks();
  }

  Solstice.Timer = {
    init: init,
    toggle: toggle,
    start: start,
    pause: pause,
    reset: reset,
    getContext: getContext
  };
})(window);
