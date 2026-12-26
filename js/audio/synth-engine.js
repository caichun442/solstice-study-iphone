/* ==========================================================================
   Solstice Study — Procedural Web Audio Lo-Fi Synth, Ambient Mixer & Micro-SFX
   Master dynamics compressor, reliable async resume, lush audible soundscapes
   ========================================================================== */
(function (global) {
  'use strict';

  const Solstice = (global.Solstice = global.Solstice || {});

  let ctx = null;
  let masterGain = null;
  let compressor = null;
  let analyser = null;
  let isInitialized = false;
  let muted = false;
  let masterVol = 0.8;
  let ambienceActive = false;

  const channelNodes = {};
  const channelLevels = { rain: 0.25, fire: 0.35, wind: 0.15, night: 0, cafe: 0, chimes: 0.12 };

  let lofiPlaying = false;
  let lofiPreset = 'rhodes';
  let lofiTimer = null;
  let lofiStep = 0;
  let chimeInterval = null;
  let cricketInterval = null;
  let popInterval = null;

  // Lush musical progressions (Hz) for generative Lo-Fi moods
  const LOFI_PRESETS = {
    rhodes: {
      tempoMs: 2200,
      wave: 'triangle',
      chords: [
        [261.63, 329.63, 392.00, 493.88], // Cmaj7
        [220.00, 261.63, 329.63, 392.00], // Am7
        [174.61, 220.00, 261.63, 329.63], // Fmaj7
        [196.00, 246.94, 293.66, 349.23]  // G7
      ],
      melody: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 493.88, 523.25]
    },
    jazz: {
      tempoMs: 2000,
      wave: 'triangle',
      chords: [
        [293.66, 349.23, 440.00, 523.25], // Dm7
        [196.00, 246.94, 329.63, 349.23], // G13
        [261.63, 329.63, 392.00, 493.88], // Cmaj7
        [220.00, 277.18, 329.63, 392.00]  // A7
      ],
      melody: [659.25, 587.33, 523.25, 440.00, 493.88, 587.33, 659.25, 783.99]
    },
    sakura: {
      tempoMs: 2400,
      wave: 'sine',
      chords: [
        [261.63, 293.66, 392.00, 440.00],
        [220.00, 261.63, 329.63, 392.00],
        [196.00, 261.63, 293.66, 392.00],
        [174.61, 220.00, 261.63, 392.00]
      ],
      melody: [523.25, 587.33, 659.25, 783.99, 880.00, 783.99, 659.25, 587.33]
    },
    pad: {
      tempoMs: 3200,
      wave: 'sine',
      chords: [
        [130.81, 196.00, 246.94, 329.63],
        [146.83, 220.00, 261.63, 329.63],
        [110.00, 164.81, 196.00, 246.94],
        [174.61, 220.00, 261.63, 329.63]
      ],
      melody: [392.00, 493.88, 523.25, 659.25]
    }
  };

  function createNoiseBuffer(audioCtx, type) {
    const seconds = 4;
    const len = audioCtx.sampleRate * seconds;
    const buf = audioCtx.createBuffer(2, len, audioCtx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, lastOut = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        if (type === 'pink') {
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          // Properly normalized pink noise (~0.24 RMS)
          const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.16;
          data[i] = Math.max(-0.95, Math.min(0.95, pink));
          b6 = white * 0.115926;
        } else if (type === 'snare') {
          data[i] = white * 0.65;
        } else {
          lastOut = (lastOut + 0.028 * white) / 1.028;
          let sample = lastOut * 4.2;
          if (type === 'fire' && Math.random() < 0.0014) {
            sample += (Math.random() - 0.5) * 0.85;
          }
          data[i] = Math.max(-0.95, Math.min(0.95, sample));
        }
      }
    }
    return buf;
  }

  let snareNoiseBuf = null;

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent || '') ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function enableIOSAudioSession() {
    if (navigator.audioSession && navigator.audioSession.type !== 'playback') {
      try { navigator.audioSession.type = 'playback'; } catch (e) {}
    }
  }

  function ensureContext(callback) {
    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return false;

    enableIOSAudioSession();

    if (!ctx) {
      ctx = new AudioCtx();
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.006;
      compressor.release.value = 0.18;

      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : masterVol;

      analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.72;

      masterGain.connect(compressor);
      compressor.connect(analyser);
      analyser.connect(ctx.destination);

      snareNoiseBuf = createNoiseBuffer(ctx, 'snare');
      buildAmbientGraph();
      isInitialized = true;
    }

    // iOS Safari uses both 'suspended' and 'interrupted' (after lock screen / app switch)
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      ctx.resume().then(function () {
        if (typeof callback === 'function') callback();
      }).catch(function () {
        if (typeof callback === 'function') callback();
      });
    } else if (typeof callback === 'function') {
      callback();
    }
    return true;
  }

  // Resume iOS Web Audio seamlessly when returning from background or on next tap
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && ctx && (lofiPlaying || ambienceActive)) {
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
        enableIOSAudioSession();
        ctx.resume().catch(function () {});
      }
    }
  });

  ['touchend', 'pointerup'].forEach(function (evName) {
    document.addEventListener(evName, function () {
      if (ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted') && (lofiPlaying || ambienceActive)) {
        enableIOSAudioSession();
        ctx.resume().catch(function () {});
      }
    }, { passive: true });
  });

  function applyAllChannelGains() {
    if (!ctx || !isInitialized) return;
    Object.keys(channelNodes).forEach(function (name) {
      const node = channelNodes[name];
      const level = ambienceActive ? (channelLevels[name] || 0) : 0;
      node.gain.gain.setTargetAtTime(level * node.scale, ctx.currentTime, 0.09);
    });
  }

  function buildAmbientGraph() {
    const pinkBuf = createNoiseBuffer(ctx, 'pink');
    const fireBuf = createNoiseBuffer(ctx, 'fire');
    const brownBuf = createNoiseBuffer(ctx, 'brown');

    function makeLoopChannel(name, buffer, filterType, freq, q, gainScale) {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = freq;
      filter.Q.value = q;

      const gain = ctx.createGain();
      gain.gain.value = ambienceActive ? (channelLevels[name] || 0) * gainScale : 0;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      src.start();
      channelNodes[name] = { gain: gain, filter: filter, scale: gainScale };
    }

    // Properly calibrated audible ambient layers
    makeLoopChannel('rain', pinkBuf, 'bandpass', 1450, 0.45, 0.55);
    makeLoopChannel('fire', fireBuf, 'lowpass', 780, 0.7, 0.72);
    makeLoopChannel('wind', brownBuf, 'bandpass', 460, 1.4, 0.65);
    makeLoopChannel('cafe', pinkBuf, 'bandpass', 580, 0.9, 0.46);

    // Gentle LFO breathing on breeze
    const windLfo = ctx.createOscillator();
    const windLfoGain = ctx.createGain();
    windLfo.frequency.value = 0.16;
    windLfoGain.gain.value = 210;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(channelNodes.wind.filter.frequency);
    windLfo.start();

    const nightGain = ctx.createGain();
    nightGain.gain.value = ambienceActive ? (channelLevels.night || 0) * 0.55 : 0;
    nightGain.connect(masterGain);
    channelNodes.night = { gain: nightGain, scale: 0.55 };

    const chimesGain = ctx.createGain();
    chimesGain.gain.value = ambienceActive ? (channelLevels.chimes || 0) * 0.65 : 0;
    chimesGain.connect(masterGain);
    channelNodes.chimes = { gain: chimesGain, scale: 0.65 };

    // Periodic pentatonic chimes
    chimeInterval = setInterval(function () {
      if (!ctx || ctx.state !== 'running' || !ambienceActive || channelLevels.chimes < 0.03) return;
      if (Math.random() < 0.68) {
        const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
        triggerBellTone(channelNodes.chimes.gain, notes[Math.floor(Math.random() * notes.length)], 2.4, 0.24);
      }
    }, 2600);

    // Periodic night cricket chorus
    cricketInterval = setInterval(function () {
      if (!ctx || ctx.state !== 'running' || !ambienceActive || channelLevels.night < 0.03) return;
      triggerCricket(channelNodes.night.gain);
    }, 1800);

    // Extra hearth ember pops when fireplace is raised
    popInterval = setInterval(function () {
      if (!ctx || ctx.state !== 'running' || !ambienceActive || channelLevels.fire < 0.08) return;
      if (Math.random() < 0.6) triggerFirePop(channelNodes.fire.gain);
    }, 900);
  }

  function triggerFirePop(dest) {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = snareNoiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800 + Math.random() * 1400;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.28, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    src.connect(bp);
    bp.connect(env);
    env.connect(dest);
    src.start(now);
    src.stop(now + 0.05);
  }

  function triggerBellTone(dest, freq, duration, peak) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(freq * 2.005, now);

    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.24;

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    harm.connect(harmGain);
    harmGain.connect(env);
    env.connect(dest);

    osc.start(now);
    harm.start(now);
    osc.stop(now + duration + 0.05);
    harm.stop(now + duration + 0.05);
  }

  function triggerCricket(dest) {
    const now = ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.11;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(3600 + Math.random() * 280, t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.09, t + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      osc.connect(env);
      env.connect(dest);
      osc.start(t);
      osc.stop(t + 0.08);
    }
  }

  function triggerBrushPerc(offset, isSnare) {
    if (!snareNoiseBuf || !ctx) return;
    const now = ctx.currentTime + offset;
    const src = ctx.createBufferSource();
    src.buffer = snareNoiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = isSnare ? 'bandpass' : 'highpass';
    filter.frequency.value = isSnare ? 1900 : 5400;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(isSnare ? 0.13 : 0.055, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + (isSnare ? 0.14 : 0.065));
    src.connect(filter);
    filter.connect(env);
    env.connect(masterGain);
    src.start(now);
    src.stop(now + 0.16);
  }

  function playLofiBar() {
    if (!ctx || !lofiPlaying || ctx.state !== 'running') return;
    const preset = LOFI_PRESETS[lofiPreset] || LOFI_PRESETS.rhodes;
    const chord = preset.chords[lofiStep % preset.chords.length];
    const now = ctx.currentTime;
    const dur = preset.tempoMs / 1000;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lofiPreset === 'pad' ? 1250 : 2100;
    filter.connect(masterGain);

    // Rich electric piano / pad chords
    chord.forEach(function (freq, idx) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = preset.wave;
      osc.frequency.setValueAtTime(freq, now + idx * 0.032);
      osc.detune.value = (Math.random() - 0.5) * 8;

      const peak = lofiPreset === 'pad' ? 0.14 : 0.16;
      env.gain.setValueAtTime(0.0001, now + idx * 0.032);
      env.gain.linearRampToValueAtTime(peak, now + idx * 0.032 + (lofiPreset === 'pad' ? 0.55 : 0.045));
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur * 1.18);

      osc.connect(env);
      env.connect(filter);
      osc.start(now + idx * 0.032);
      osc.stop(now + dur * 1.22);
    });

    // Warm resonant sub-bass
    const bassOsc = ctx.createOscillator();
    const bassEnv = ctx.createGain();
    bassOsc.type = 'sine';
    bassOsc.frequency.setValueAtTime(chord[0] / 2, now);
    bassEnv.gain.setValueAtTime(0.0001, now);
    bassEnv.gain.linearRampToValueAtTime(0.24, now + 0.05);
    bassEnv.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.96);
    bassOsc.connect(bassEnv);
    bassEnv.connect(filter);
    bassOsc.start(now);
    bassOsc.stop(now + dur);

    // Gentle melodic notes on beat 1 & 2.5
    if (lofiPreset !== 'pad') {
      const melA = preset.melody[lofiStep % preset.melody.length];
      triggerBellTone(filter, melA, dur * 0.55, 0.13);
      if (Math.random() < 0.72) {
        const melB = preset.melody[(lofiStep + 2) % preset.melody.length];
        setTimeout(function () {
          if (ctx && lofiPlaying && ctx.state === 'running') {
            triggerBellTone(filter, melB, dur * 0.45, 0.10);
          }
        }, Math.round(preset.tempoMs * 0.5));
      }
    }

    // Soft swung lo-fi drum groove (kick + brushed snare + hi-hat)
    if (lofiPreset === 'rhodes' || lofiPreset === 'jazz') {
      [0, dur * 0.52].forEach(function (offset) {
        const kick = ctx.createOscillator();
        const kEnv = ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(125, now + offset);
        kick.frequency.exponentialRampToValueAtTime(42, now + offset + 0.13);
        kEnv.gain.setValueAtTime(0.0001, now + offset);
        kEnv.gain.linearRampToValueAtTime(0.28, now + offset + 0.008);
        kEnv.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.22);
        kick.connect(kEnv);
        kEnv.connect(masterGain);
        kick.start(now + offset);
        kick.stop(now + offset + 0.24);
      });
      triggerBrushPerc(dur * 0.25, true);
      triggerBrushPerc(dur * 0.75, true);
      triggerBrushPerc(dur * 0.125, false);
      triggerBrushPerc(dur * 0.375, false);
      triggerBrushPerc(dur * 0.625, false);
      triggerBrushPerc(dur * 0.875, false);
    }

    lofiStep += 1;
  }

  function startLofi() {
    lofiPlaying = true;
    ambienceActive = true;
    ensureContext(function () {
      applyAllChannelGains();
      if (lofiTimer) clearInterval(lofiTimer);
      playLofiBar();
      const preset = LOFI_PRESETS[lofiPreset] || LOFI_PRESETS.rhodes;
      lofiTimer = setInterval(playLofiBar, preset.tempoMs);
    });
  }

  function stopLofi() {
    lofiPlaying = false;
    if (lofiTimer) {
      clearInterval(lofiTimer);
      lofiTimer = null;
    }
  }

  function startAmbience() {
    ambienceActive = true;
    ensureContext(function () {
      applyAllChannelGains();
      if (channelLevels.chimes >= 0.05 && channelNodes.chimes) {
        triggerBellTone(channelNodes.chimes.gain, 659.25, 2.0, 0.22);
      }
    });
  }

  function stopAmbience() {
    ambienceActive = false;
    applyAllChannelGains();
  }

  function setLofiPreset(preset) {
    if (!LOFI_PRESETS[preset]) return;
    lofiPreset = preset;
    if (lofiPlaying) startLofi();
  }

  function setChannelLevel(name, level, activateAudio) {
    channelLevels[name] = Math.max(0, Math.min(1, Number(level) || 0));
    if (activateAudio !== false && channelLevels[name] > 0) {
      ambienceActive = true;
      ensureContext(function () {
        applyAllChannelGains();
        if (name === 'chimes' && channelLevels.chimes > 0.05 && channelNodes.chimes) {
          triggerBellTone(channelNodes.chimes.gain, 783.99, 1.8, 0.22);
        }
      });
    } else if (ctx && isInitialized) {
      applyAllChannelGains();
    }
  }

  function setMasterVolume(vol) {
    masterVol = Math.max(0, Math.min(1, Number(vol) || 0));
    if (ctx && masterGain) {
      masterGain.gain.setTargetAtTime(muted ? 0 : masterVol, ctx.currentTime, 0.06);
    }
  }

  function setMuted(isMuted) {
    muted = !!isMuted;
    if (ctx && masterGain) {
      masterGain.gain.setTargetAtTime(muted ? 0 : masterVol, ctx.currentTime, 0.05);
    }
  }

  // Crisp, charming SFX for World Props, Timer & Interactive Pets
  function playPropSound(type) {
    if (muted) return;
    const settings = (Solstice.Storage && Solstice.Storage.load().settings) || {};
    if (type === 'bell' && settings.bellEnabled === false) return;
    if (type !== 'bell' && type !== 'unlock' && settings.sfxEnabled === false) return;
    ensureContext(function () {
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;

      if (type === 'chime') {
        const notes = [659.25, 783.99, 880, 1046.5, 1174.66];
        triggerBellTone(masterGain, notes[Math.floor(Math.random() * notes.length)], 2.1, 0.24);
      } else if (type === 'lamp') {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(200, now + 0.05);
        env.gain.setValueAtTime(0.22, now);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
        osc.connect(env);
        env.connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.065);
      } else if (type === 'cat' || type === 'pet') {
        triggerBellTone(masterGain, 523.25, 0.38, 0.16);
        setTimeout(function () {
          if (ctx) triggerBellTone(masterGain, 659.25, 0.55, 0.16);
        }, 105);
      } else if (type === 'dog') {
        // Cheerful double playful bark/yip
        [0, 0.14].forEach(function (off, i) {
          const osc = ctx.createOscillator();
          const env = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(i === 0 ? 340 : 410, now + off);
          osc.frequency.exponentialRampToValueAtTime(210, now + off + 0.09);
          env.gain.setValueAtTime(0.001, now + off);
          env.gain.linearRampToValueAtTime(0.24, now + off + 0.015);
          env.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.11);
          osc.connect(env);
          env.connect(masterGain);
          osc.start(now + off);
          osc.stop(now + off + 0.12);
        });
      } else if (type === 'parrot') {
        // Bright melodic chirp!
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1180, now);
        osc.frequency.exponentialRampToValueAtTime(1880, now + 0.09);
        osc.frequency.exponentialRampToValueAtTime(1420, now + 0.18);
        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(0.2, now + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
        osc.connect(env);
        env.connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.22);
      } else if (type === 'turtle' || type === 'thud') {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(65, now + 0.12);
        env.gain.setValueAtTime(0.26, now);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        osc.connect(env);
        env.connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === 'eat') {
        // Cute crunchy nom-nom
        [0, 0.11, 0.22].forEach(function (off) {
          triggerBrushPerc(off, true);
        });
      } else if (type === 'fear') {
        // Nervous little squeak/whimper
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.linearRampToValueAtTime(790, now + 0.07);
        osc.frequency.linearRampToValueAtTime(560, now + 0.16);
        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(0.14, now + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        osc.connect(env);
        env.connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.19);
      } else if (type === 'water' || type === 'steam') {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(type === 'water' ? 620 : 340, now);
        osc.frequency.exponentialRampToValueAtTime(type === 'water' ? 980 : 580, now + 0.14);
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.16, now + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
        osc.connect(env);
        env.connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.2);
      } else if (type === 'bell' || type === 'unlock') {
        const seq = type === 'unlock' ? [523.25, 659.25, 783.99, 1046.5] : [440, 659.25, 880];
        seq.forEach(function (f, i) {
          setTimeout(function () {
            if (ctx) triggerBellTone(masterGain, f, 2.2, 0.22);
          }, i * 115);
        });
      }
    });
  }

  function getScenePresetMix(scene, season, time) {
    const mix = { rain: 0, fire: 0, wind: 0.16, night: 0, cafe: 0, chimes: 0 };
    if (scene === 'cozy') {
      mix.fire = season === 'winter' || time === 'night' ? 0.42 : 0.18;
      mix.rain = season === 'spring' || season === 'autumn' ? 0.34 : 0.16;
      mix.cafe = time === 'day' ? 0.18 : 0;
    } else if (scene === 'lakeside') {
      mix.wind = 0.32;
      mix.night = time === 'night' ? 0.30 : 0.06;
      mix.fire = time === 'night' ? 0.22 : 0;
    } else if (scene === 'zen') {
      mix.chimes = 0.36;
      mix.rain = season === 'spring' ? 0.26 : 0.10;
      mix.wind = 0.20;
    } else if (scene === 'observatory') {
      mix.wind = 0.26;
      mix.chimes = 0.22;
      mix.night = 0.16;
    }
    return mix;
  }

  function getFrequencyData(targetArr) {
    if (!analyser || !ctx || ctx.state !== 'running') return false;
    analyser.getByteFrequencyData(targetArr);
    return true;
  }

  function connectMediaElement(audioEl) {
    if (!audioEl || audioEl._solsticeConnected) return;
    // On iOS Safari, routing <audio> through createMediaElementSource can mute playback
    if (isIOS) {
      audioEl.muted = muted;
      return;
    }
    ensureContext(function () {
      if (!ctx || audioEl._solsticeConnected) return;
      try {
        const src = ctx.createMediaElementSource(audioEl);
        src.connect(masterGain);
        audioEl._solsticeConnected = true;
      } catch (e) {
        audioEl.volume = masterVol;
      }
    });
  }

  Solstice.SynthEngine = {
    ensureContext: ensureContext,
    startLofi: startLofi,
    stopLofi: stopLofi,
    isLofiPlaying: function () { return lofiPlaying; },
    startAmbience: startAmbience,
    stopAmbience: stopAmbience,
    isAmbienceActive: function () { return ambienceActive; },
    setLofiPreset: setLofiPreset,
    setChannelLevel: setChannelLevel,
    setMasterVolume: setMasterVolume,
    setMuted: setMuted,
    isMuted: function () { return muted; },
    playPropSound: playPropSound,
    getScenePresetMix: getScenePresetMix,
    getFrequencyData: getFrequencyData,
    connectMediaElement: connectMediaElement,
    getAudioState: function () { return ctx ? ctx.state : 'uninitialized'; }
  };
})(window);
