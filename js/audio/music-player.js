/* ==========================================================================
   Solstice Study — All-in-One Music Player UI
   Generative Lo-Fi + 6 Ambient Channels + IndexedDB Local Files + YouTube
   ========================================================================== */
(function (global) {
  'use strict';

  const Solstice = (global.Solstice = global.Solstice || {});

  let localAudio = null;
  let localTracks = [];
  let currentTrackIdx = -1;
  let currentObjectUrl = null;
  let loopTrack = false;
  let vizCanvas = null;
  let vizCtx = null;
  let vizData = new Uint8Array(32);

  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function updateAmbientStats() {
    let activeCount = 0;
    document.querySelectorAll('.ambient-slider').forEach(function (sl) {
      if (parseFloat(sl.value) >= 0.05) activeCount += 1;
    });
    global.dispatchEvent(new CustomEvent('solstice:ambient-change', {
      detail: { activeLayers: activeCount }
    }));
  }

  function applyChannelUI(channels, activateAudio) {
    Object.keys(channels).forEach(function (ch) {
      const val = channels[ch];
      const slider = document.querySelector('.ambient-slider[data-channel="' + ch + '"]');
      const label = document.querySelector('.mixer-val[data-val="' + ch + '"]');
      if (slider) slider.value = String(val);
      if (label) label.textContent = Math.round(val * 100) + '%';
      Solstice.SynthEngine.setChannelLevel(ch, val, !!activateAudio);
    });
  }

  function syncMuteUI() {
    const isMuted = Solstice.SynthEngine.isMuted();
    const btn = document.getElementById('btn-quick-mute');
    if (btn) {
      btn.classList.toggle('is-active', isMuted);
      btn.title = isMuted ? 'Unmute Audio' : 'Mute Audio';
    }
  }

  function syncAudioButtons() {
    const lofiBtn = document.getElementById('btn-lofi-toggle');
    if (lofiBtn) {
      lofiBtn.textContent = Solstice.SynthEngine.isLofiPlaying() ? 'Pause Lo-Fi' : 'Play Lo-Fi';
    }
    const ambBtn = document.getElementById('btn-ambience-toggle');
    if (ambBtn) {
      const on = Solstice.SynthEngine.isAmbienceActive();
      ambBtn.textContent = on ? 'Ambience: On' : 'Play Ambience';
      ambBtn.classList.toggle('is-active', on);
    }
  }

  /* ---- LOCAL AUDIO FILES (IndexedDB Persisted) ---- */
  function loadSavedTracks() {
    Solstice.Storage.AudioDB.getAllTracks().then(function (tracks) {
      localTracks = tracks || [];
      renderPlaylist();
    });
  }

  function addFiles(fileList) {
    const files = Array.from(fileList || []).filter(function (f) {
      return f.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac|aac)$/i.test(f.name);
    });
    if (!files.length) return;

    Promise.all(files.map(function (file) {
      const track = {
        id: 'trk_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        name: file.name.replace(/\.[^.]+$/, ''),
        type: file.type || 'audio/mpeg',
        size: file.size,
        blob: file,
        addedAt: Date.now()
      };
      return Solstice.Storage.AudioDB.addTrack(track).catch(function () { return track; });
    })).then(function (added) {
      localTracks = localTracks.concat(added);
      renderPlaylist();
      if (currentTrackIdx === -1 && localTracks.length > 0) {
        selectTrack(localTracks.length - added.length, true);
      }
      Solstice.Workspace.showToast('♫', 'Audio Added', added.length + ' track(s) ready in My Audio.');
    });
  }

  function selectTrack(idx, autoPlay) {
    if (idx < 0 || idx >= localTracks.length) return;
    currentTrackIdx = idx;
    const track = localTracks[idx];
    if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = URL.createObjectURL(track.blob);

    if (!localAudio) {
      localAudio = new Audio();
      localAudio.playsInline = true;
      localAudio.setAttribute('playsinline', '');
      localAudio.addEventListener('timeupdate', updateLocalSeek);
      localAudio.addEventListener('loadedmetadata', updateLocalSeek);
      localAudio.addEventListener('ended', function () {
        if (loopTrack) {
          localAudio.currentTime = 0;
          localAudio.play().catch(function () {});
        } else if (localTracks.length > 1) {
          selectTrack((currentTrackIdx + 1) % localTracks.length, true);
        } else {
          updateLocalPlayBtn();
        }
      });
    }

    localAudio.src = currentObjectUrl;
    localAudio.volume = Solstice.Storage.load().audio.masterVolume || 0.8;
    Solstice.SynthEngine.connectMediaElement(localAudio);

    const box = document.getElementById('local-now-playing');
    const title = document.getElementById('local-track-title');
    if (box) box.classList.remove('hidden');
    if (title) title.textContent = track.name;

    if (autoPlay) {
      localAudio.play().then(updateLocalPlayBtn).catch(function () { updateLocalPlayBtn(); });
    }
    updateLocalPlayBtn();
    renderPlaylist();
  }

  function updateLocalSeek() {
    if (!localAudio) return;
    const cur = document.getElementById('local-time-cur');
    const dur = document.getElementById('local-time-dur');
    const seek = document.getElementById('local-seek');
    if (cur) cur.textContent = fmtTime(localAudio.currentTime);
    if (dur) dur.textContent = fmtTime(localAudio.duration);
    if (seek && localAudio.duration) {
      seek.value = String((localAudio.currentTime / localAudio.duration) * 100);
    }
  }

  function updateLocalPlayBtn() {
    const btn = document.getElementById('btn-local-play');
    if (!btn || !localAudio) return;
    btn.textContent = localAudio.paused ? 'Play' : 'Pause';
  }

  function renderPlaylist() {
    const list = document.getElementById('local-playlist');
    if (!list) return;
    if (!localTracks.length) {
      list.innerHTML = '<li class="empty-note">Your local tracks appear here and persist across refreshes.</li>';
      return;
    }
    list.innerHTML = localTracks.map(function (t, i) {
      const playing = i === currentTrackIdx;
      return '<li class="playlist-item' + (playing ? ' is-playing' : '') + '" data-idx="' + i + '">' +
        '<span class="track-title">' + Solstice.Workspace.escapeHtml(t.name) + '</span>' +
        '<button class="task-del-btn" data-del-track="' + t.id + '" title="Remove track">&times;</button>' +
      '</li>';
    }).join('');
  }

  /* ---- YOUTUBE / STREAM EMBED ---- */
  function parseYouTubeUrl(url) {
    if (!url) return null;
    try {
      const u = new URL(url.trim());
      const listId = u.searchParams.get('list');
      let videoId = u.searchParams.get('v');
      if (!videoId && u.hostname.indexOf('youtu.be') !== -1) {
        videoId = u.pathname.replace(/^\//, '').split('/')[0];
      }
      if (!videoId && u.pathname.indexOf('/live/') !== -1) {
        videoId = u.pathname.split('/live/')[1].split('/')[0];
      }
      if (!videoId && u.pathname.indexOf('/embed/') !== -1) {
        videoId = u.pathname.split('/embed/')[1].split('/')[0];
      }
      if (videoId) {
        return 'https://www.youtube.com/embed/' + encodeURIComponent(videoId) + '?rel=0&modestbranding=1' + (listId ? '&list=' + encodeURIComponent(listId) : '');
      }
      if (listId) {
        return 'https://www.youtube.com/embed/videoseries?list=' + encodeURIComponent(listId);
      }
    } catch (e) {
      return null;
    }
    return null;
  }

  function loadYouTube(url) {
    const slot = document.getElementById('yt-player-slot');
    if (!slot) return;
    const embedSrc = parseYouTubeUrl(url);
    if (!embedSrc) {
      slot.innerHTML = '<p class="empty-note">Please enter a valid YouTube video, live stream, or playlist link.</p>';
      return;
    }
    Solstice.Storage.updateSection('audio', function (a) { a.ytUrl = url; });

    const isFileProtocol = global.location && global.location.protocol === 'file:';
    slot.innerHTML =
      '<div style="width:100%">' +
        '<iframe src="' + embedSrc + '" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>' +
        (isFileProtocol ? '<p class="empty-note" style="padding:8px 10px;">Tip: Run <code>launch.bat</code> if YouTube restricts embeds on local file:// pages.</p>' : '') +
      '</div>';
  }

  /* ---- LIVE THEME-MATCHED AUDIO VISUALIZER ---- */
  function drawVisualizer() {
    if (vizCanvas && vizCtx) {
      const w = vizCanvas.width;
      const h = vizCanvas.height;
      vizCtx.clearRect(0, 0, w, h);

      const atmo = Solstice.ThemeEngine.getAtmosphere();
      const hasData = Solstice.SynthEngine.getFrequencyData(vizData);
      const bars = 12;
      const gap = 3;
      const barW = (w - gap * (bars - 1)) / bars;

      for (let i = 0; i < bars; i++) {
        let mag = 0.14;
        if (hasData) {
          mag = Math.max(0.12, vizData[i * 2] / 255);
        }
        const bh = Math.max(3, mag * h);
        vizCtx.fillStyle = atmo.accentHex;
        vizCtx.globalAlpha = 0.5 + mag * 0.5;
        vizCtx.beginPath();
        vizCtx.roundRect(i * (barW + gap), h - bh, barW, bh, 2);
        vizCtx.fill();
      }
      vizCtx.globalAlpha = 1;
    }
    global.requestAnimationFrame(drawVisualizer);
  }

  function init() {
    const state = Solstice.Storage.load().audio;
    vizCanvas = document.getElementById('audio-visualizer');
    vizCtx = vizCanvas ? vizCanvas.getContext('2d') : null;

    // Master volume & quick mute
    const masterSlider = document.getElementById('master-volume');
    if (masterSlider) {
      masterSlider.value = String(state.masterVolume || 0.8);
      Solstice.SynthEngine.setMasterVolume(state.masterVolume || 0.8);
      masterSlider.addEventListener('input', function () {
        const v = parseFloat(masterSlider.value);
        Solstice.SynthEngine.setMasterVolume(v);
        if (localAudio) localAudio.volume = v;
        Solstice.Storage.updateSection('audio', function (a) { a.masterVolume = v; });
      });
    }

    const muteBtn = document.getElementById('btn-quick-mute');
    if (muteBtn) {
      muteBtn.addEventListener('click', function () {
        const next = !Solstice.SynthEngine.isMuted();
        Solstice.SynthEngine.setMuted(next);
        if (localAudio) localAudio.muted = next;
        syncMuteUI();
      });
    }

    // Generative Lo-Fi toggle
    const lofiBtn = document.getElementById('btn-lofi-toggle');
    if (lofiBtn) {
      lofiBtn.addEventListener('click', function () {
        if (Solstice.SynthEngine.isLofiPlaying()) {
          Solstice.SynthEngine.stopLofi();
        } else {
          applyChannelUI(Solstice.Storage.load().audio.channels, false);
          Solstice.SynthEngine.setLofiPreset(Solstice.Storage.load().audio.lofiPreset || 'rhodes');
          Solstice.SynthEngine.startLofi();
        }
        syncAudioButtons();
      });
    }

    // Dedicated Ambience On/Off button
    const ambBtn = document.getElementById('btn-ambience-toggle');
    if (ambBtn) {
      ambBtn.addEventListener('click', function () {
        if (Solstice.SynthEngine.isAmbienceActive()) {
          Solstice.SynthEngine.stopAmbience();
        } else {
          applyChannelUI(Solstice.Storage.load().audio.channels, false);
          Solstice.SynthEngine.startAmbience();
        }
        syncAudioButtons();
      });
    }

    // Lo-Fi mood presets
    const moodPills = document.getElementById('lofi-mood-pills');
    if (moodPills) {
      moodPills.querySelectorAll('[data-preset]').forEach(function (b) {
        b.classList.toggle('is-active', b.dataset.preset === state.lofiPreset);
      });
      moodPills.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-preset]');
        if (!btn) return;
        moodPills.querySelectorAll('[data-preset]').forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        Solstice.SynthEngine.setLofiPreset(btn.dataset.preset);
        Solstice.Storage.updateSection('audio', function (a) { a.lofiPreset = btn.dataset.preset; });
      });
    }

    // Ambient mixer sliders (moving ANY slider starts ambience cleanly!)
    applyChannelUI(state.channels, false);
    document.querySelectorAll('.ambient-slider').forEach(function (sl) {
      sl.addEventListener('input', function () {
        const ch = sl.dataset.channel;
        const val = parseFloat(sl.value);
        const lbl = document.querySelector('.mixer-val[data-val="' + ch + '"]');
        if (lbl) lbl.textContent = Math.round(val * 100) + '%';
        Solstice.SynthEngine.setChannelLevel(ch, val, true);
        Solstice.Storage.updateSection('audio', function (a) { a.channels[ch] = val; });
        syncAudioButtons();
        updateAmbientStats();
      });
    });

    // Scene Auto-Sync toggle
    const autoSync = document.getElementById('audio-autosync');
    if (autoSync) {
      autoSync.checked = !!state.autoSync;
      autoSync.addEventListener('change', function () {
        Solstice.Storage.updateSection('audio', function (a) { a.autoSync = autoSync.checked; });
      });
    }

    global.addEventListener('solstice:atmosphere-change', function (e) {
      const audioState = Solstice.Storage.load().audio;
      if (!audioState.autoSync || !e.detail) return;
      const mix = Solstice.SynthEngine.getScenePresetMix(e.detail.scene, e.detail.season, e.detail.time);
      Solstice.Storage.updateSection('audio', function (a) { a.channels = mix; });
      applyChannelUI(mix, Solstice.SynthEngine.isAmbienceActive());
    });

    // Music tabs
    const tabs = document.getElementById('music-tabs');
    if (tabs) {
      tabs.addEventListener('click', function (e) {
        const tab = e.target.closest('[data-tab]');
        if (!tab) return;
        tabs.querySelectorAll('.sub-tab').forEach(function (t) { t.classList.remove('is-active'); });
        tab.classList.add('is-active');
        document.querySelectorAll('.music-tab-pane').forEach(function (p) {
          p.classList.toggle('is-active', p.dataset.pane === tab.dataset.tab);
        });
      });
    }

    // Local audio upload & drag-drop
    const fileInput = document.getElementById('local-file-input');
    const browseBtn = document.getElementById('btn-browse-audio');
    const dropzone = document.getElementById('local-dropzone');
    if (browseBtn && fileInput) {
      browseBtn.addEventListener('click', function () { fileInput.click(); });
      fileInput.addEventListener('change', function () {
        addFiles(fileInput.files);
        fileInput.value = '';
      });
    }
    if (dropzone) {
      dropzone.addEventListener('dragover', function (e) {
        e.preventDefault();
        dropzone.classList.add('is-dragover');
      });
      dropzone.addEventListener('dragleave', function () {
        dropzone.classList.remove('is-dragover');
      });
      dropzone.addEventListener('drop', function (e) {
        e.preventDefault();
        dropzone.classList.remove('is-dragover');
        if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
      });
    }

    // Local transport controls
    const playBtn = document.getElementById('btn-local-play');
    if (playBtn) {
      playBtn.addEventListener('click', function () {
        if (!localAudio && localTracks.length) {
          selectTrack(0, true);
          return;
        }
        if (!localAudio) return;
        if (localAudio.paused) localAudio.play().catch(function () {});
        else localAudio.pause();
        updateLocalPlayBtn();
      });
    }
    const prevBtn = document.getElementById('btn-local-prev');
    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        if (!localTracks.length) return;
        selectTrack((currentTrackIdx - 1 + localTracks.length) % localTracks.length, true);
      });
    }
    const nextBtn = document.getElementById('btn-local-next');
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        if (!localTracks.length) return;
        selectTrack((currentTrackIdx + 1) % localTracks.length, true);
      });
    }
    const loopBtn = document.getElementById('btn-local-loop');
    if (loopBtn) {
      loopBtn.addEventListener('click', function () {
        loopTrack = !loopTrack;
        loopBtn.textContent = loopTrack ? 'Loop: On' : 'Loop: Off';
      });
    }
    const seek = document.getElementById('local-seek');
    if (seek) {
      seek.addEventListener('input', function () {
        if (localAudio && localAudio.duration) {
          localAudio.currentTime = (parseFloat(seek.value) / 100) * localAudio.duration;
        }
      });
    }

    const playlistEl = document.getElementById('local-playlist');
    if (playlistEl) {
      playlistEl.addEventListener('click', function (e) {
        const delBtn = e.target.closest('[data-del-track]');
        if (delBtn) {
          const delId = delBtn.dataset.delTrack;
          Solstice.Storage.AudioDB.deleteTrack(delId).catch(function () {});
          localTracks = localTracks.filter(function (t) { return t.id !== delId; });
          if (currentTrackIdx >= localTracks.length) currentTrackIdx = -1;
          renderPlaylist();
          return;
        }
        const item = e.target.closest('.playlist-item[data-idx]');
        if (item) selectTrack(parseInt(item.dataset.idx, 10), true);
      });
    }

    // YouTube embed tab
    const ytInput = document.getElementById('yt-url-input');
    const ytBtn = document.getElementById('btn-yt-load');
    if (ytInput && state.ytUrl) ytInput.value = state.ytUrl;
    if (ytBtn && ytInput) {
      ytBtn.addEventListener('click', function () { loadYouTube(ytInput.value); });
      ytInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          loadYouTube(ytInput.value);
        }
      });
    }
    document.querySelectorAll('[data-yt]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        if (ytInput) ytInput.value = chip.dataset.yt;
        loadYouTube(chip.dataset.yt);
      });
    });

    syncAudioButtons();
    loadSavedTracks();
    drawVisualizer();
  }

  Solstice.MusicPlayer = {
    init: init
  };
})(window);
