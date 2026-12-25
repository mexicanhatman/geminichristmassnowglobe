(function (ns) {
  'use strict';

  // D Lydian / D Major 9th frequencies (Hz) for warm, luminous winter music-box voicings
  const LYDIAN_SCALE = [
    293.66, // D4
    329.63, // E4
    369.99, // F#4
    415.30, // G#4 (Lydian sparkle)
    440.00, // A4
    493.88, // B4
    554.37, // C#5
    587.33, // D5
    659.25, // E5
    739.99, // F#5
    880.00, // A5
    987.77, // B5
    1108.73, // C#6
    1174.66 // D6
  ];

  const PENTATONIC_SAFE = [
    293.66, 329.63, 369.99, 440.00, 493.88,
    587.33, 659.25, 739.99, 880.00, 987.77, 1174.66
  ];

  // Gently evolving 3/4 nostalgic winter lullaby (MIDI-style scale indices or null rests)
  // Frequencies referenced directly for clarity
  const N = {
    D3: 146.83, E3: 164.81, Fs3: 185.00, G3: 196.00, A3: 220.00, B3: 246.94,
    D4: 293.66, E4: 329.63, Fs4: 369.99, G4: 392.00, Gs4: 415.30, A4: 440.00, B4: 493.88,
    Cs5: 554.37, D5: 587.33, E5: 659.25, Fs5: 739.99, G5: 783.99, A5: 880.00, B5: 987.77
  };

  // 16 bars of 3/4 time (48 beats, each beat has 2 eighth-note subdivisions -> 96 steps)
  const LULLABY_PHRASES = [
    // Phrase A: Starlight Waltz
    [
      [N.A4, N.D3], null, [N.Fs5, null], null, [N.E5, N.A3], null,
      [N.D5, N.G3], null, [N.A4, null], null, [N.B4, N.D3], null,
      [N.Cs5, N.A3], null, [N.E5, null], null, [N.A4, N.E3], null,
      [N.D5, N.D3], null, [null, null], null, [N.Fs4, N.A3], null
    ],
    // Phrase B: Drifting Above the Pines
    [
      [N.Fs5, N.B3], null, [N.E5, null], null, [N.D5, N.Fs3], null,
      [N.E5, N.G3], null, [N.D5, null], null, [N.B4, N.D3], null,
      [N.A4, N.A3], null, [N.Cs5, null], null, [N.E5, N.A3], null,
      [N.Gs4, N.D3], null, [N.A4, null], null, [null, N.D3], null
    ],
    // Phrase C: Candlelit Window
    [
      [N.D5, N.G3], null, [N.Fs5, null], null, [N.A5, N.D3], null,
      [N.G5, N.G3], null, [N.Fs5, null], null, [N.E5, N.E3], null,
      [N.D5, N.Fs3], null, [N.B4, null], null, [N.D5, N.B3], null,
      [N.E5, N.A3], null, [null, null], null, [N.Cs5, N.A3], null
    ],
    // Phrase D: Music Box Resolve
    [
      [N.Fs5, N.D3], null, [N.D5, null], null, [N.A4, N.Fs3], null,
      [N.B4, N.G3], null, [N.D5, null], null, [N.Fs5, N.B3], null,
      [N.E5, N.A3], null, [N.A4, null], null, [N.Cs5, N.E3], null,
      [N.D5, N.D3], null, [N.A4, null], null, [N.Fs4, N.A3], null
    ],
    // Phrase E: Star of Midnight
    [
      [N.A5, N.D3], null, [N.Gs4 * 2, null], null, [N.Fs5, N.Fs3], null,
      [N.E5, N.B3], null, [N.D5, null], null, [N.B4, N.G3], null,
      [N.A4, N.A3], null, [N.Fs5, null], null, [N.E5, N.E3], null,
      [N.D5, N.D3], null, [null, null], null, [N.A4, N.A3], null
    ]
  ];

  class WinterAudioEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.compressor = null;
      this.reverbSend = null;
      this.delaySend = null;
      this.noiseBuffer = null;
      this.ambientSource = null;
      this.ambientGain = null;
      this.ambientLfo = null;

      this.enabled = false;
      this.musicPlaying = false;
      this.musicTimer = null;
      this.phraseIndex = 0;
      this.stepIndex = 0;
      this.tempoScale = 1.0;
      this.windEnergy = 1.0;
      this.lastClinkTime = 0;
      this.lastSpawnTime = 0;
      this.volume = 0.92;
      this.onStateChange = null;
      this.onNote = null;
    }

    setVolume(v) {
      const clamped = Math.max(0, Math.min(1, Number.isFinite(v) ? v : this.volume));
      this.volume = clamped;
      if (this.enabled && this.ctx && this.master) {
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
        this.master.gain.linearRampToValueAtTime(Math.max(0.0001, this.volume), now + 0.05);
      }
      return this.volume;
    }

    ensureContext() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return true;
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      try {
        this.ctx = new AudioCtx();
      } catch (_) {
        return false;
      }

      // Master bus: gain -> compressor -> destination
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.0001;

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 24;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.01;
      this.compressor.release.value = 0.25;

      this.master.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      // Stereo algorithmic reverb impulse response (warm snowy hall)
      const convolver = this.ctx.createConvolver();
      convolver.buffer = this.createImpulseResponse(2.9, 2.7);
      const reverbFilter = this.ctx.createBiquadFilter();
      reverbFilter.type = 'lowpass';
      reverbFilter.frequency.value = 3800;
      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.40;

      this.reverbSend.connect(reverbFilter);
      reverbFilter.connect(convolver);
      convolver.connect(this.master);

      // Soft stereo feedback echo for dreamy sparkle
      const delay = this.ctx.createDelay(1.0);
      delay.delayTime.value = 0.375;
      const delayFeedback = this.ctx.createGain();
      delayFeedback.gain.value = 0.24;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 2800;
      this.delaySend = this.ctx.createGain();
      this.delaySend.gain.value = 0.20;

      this.delaySend.connect(delay);
      delay.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delay);
      delayFilter.connect(this.master);

      // Reusable soft white-noise buffer for wind & snow rush
      this.noiseBuffer = this.createNoiseBuffer(3.0);

      // Subtle breathing winter wind ambience
      this.setupAmbientWind();

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }

      return true;
    }

    createImpulseResponse(duration, decay) {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * duration);
      const impulse = this.ctx.createBuffer(2, length, sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        let smooth = 0;
        for (let i = 0; i < length; i++) {
          const t = i / length;
          const env = Math.pow(1 - t, decay) * (1 - Math.exp(-i / (sampleRate * 0.012)));
          const white = Math.random() * 2 - 1;
          smooth = smooth * 0.45 + white * 0.55;
          data[i] = smooth * env * 0.65;
        }
      }
      return impulse;
    }

    createNoiseBuffer(seconds) {
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * seconds);
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.03 * white) / 1.03;
        data[i] = last * 2.2;
      }
      return buf;
    }

    setupAmbientWind() {
      if (!this.ctx || !this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 0.7;

      const lfo = this.ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.09;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 140;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const gain = this.ctx.createGain();
      gain.gain.value = 0.0001;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);

      src.start();
      lfo.start();
      this.ambientSource = src;
      this.ambientGain = gain;
      this.ambientLfo = lfo;
    }

    setEnabled(next) {
      if (next) {
        if (!this.ensureContext()) return false;
        this.enabled = true;
        const resumePromise = this.ctx.state === 'suspended'
          ? this.ctx.resume().catch(() => {})
          : Promise.resolve();

        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
        this.master.gain.linearRampToValueAtTime(Math.max(0.0001, this.volume), now + 0.08);
        if (this.ambientGain) {
          this.ambientGain.gain.cancelScheduledValues(now);
          this.ambientGain.gain.setValueAtTime(Math.max(0.0001, this.ambientGain.gain.value), now);
          this.ambientGain.gain.linearRampToValueAtTime(0.075, now + 0.5);
        }
        this.startMusic();
        resumePromise.then(() => {
          if (this.enabled && this.ctx) {
            this.playCelestaNote(N.D5, 0.34, 2.2, -0.15, 0);
            this.playCelestaNote(N.A5, 0.28, 2.4, 0.18, 0.09);
          }
        });
      } else {
        this.enabled = false;
        this.stopMusic();
        if (this.ctx && this.master) {
          const now = this.ctx.currentTime;
          this.master.gain.cancelScheduledValues(now);
          this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
          this.master.gain.linearRampToValueAtTime(0.0001, now + 0.14);
          if (this.ambientGain) {
            this.ambientGain.gain.cancelScheduledValues(now);
            this.ambientGain.gain.setValueAtTime(Math.max(0.0001, this.ambientGain.gain.value), now);
            this.ambientGain.gain.linearRampToValueAtTime(0.0001, now + 0.14);
          }
        }
      }
      if (this.onStateChange) this.onStateChange(this.enabled, this.musicPlaying);
      return this.enabled;
    }

    toggleMusic() {
      return this.setEnabled(!this.enabled);
    }

    unlockIfNeeded() {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    startMusic() {
      if (this.musicPlaying) return;
      this.musicPlaying = true;
      this.windEnergy = 1.0;
      const tick = () => {
        if (!this.enabled || !this.musicPlaying) return;
        this.playSequencerStep();
        const baseMs = 268 / this.tempoScale;
        const jitter = (Math.random() - 0.5) * 14;
        this.musicTimer = window.setTimeout(tick, Math.max(150, baseMs + jitter));
      };
      this.musicTimer = window.setTimeout(tick, 60);
    }

    stopMusic() {
      this.musicPlaying = false;
      if (this.musicTimer !== null) {
        window.clearTimeout(this.musicTimer);
        this.musicTimer = null;
      }
    }

    playSequencerStep() {
      if (!this.ctx || !this.enabled) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      const phrase = LULLABY_PHRASES[this.phraseIndex];
      const event = phrase[this.stepIndex];

      if (event) {
        const [melody, bass] = event;
        if (melody) {
          const pan = Math.sin(this.stepIndex * 0.45) * 0.25;
          const vel = (this.stepIndex % 6 === 0 ? 0.44 : 0.34) * (0.88 + Math.random() * 0.22);
          this.playCelestaNote(melody, vel, 2.2, pan);
          if (this.onNote) this.onNote({ freq: melody, pan });
          // Occasional crystalline octave sparkle on bar downbeats
          if (this.stepIndex % 12 === 0 && Math.random() < 0.55) {
            this.playCelestaNote(melody * 2, vel * 0.28, 1.5, -pan);
          }
        }
        if (bass) {
          this.playWarmBass(bass, 0.26, 2.6);
        }
      }

      this.stepIndex++;
      if (this.stepIndex >= phrase.length) {
        this.stepIndex = 0;
        // Occasionally vary phrase order for living feeling
        this.phraseIndex = (this.phraseIndex + 1) % LULLABY_PHRASES.length;
      }

      // Gently settle tempo boost after winding key
      this.tempoScale += (1.0 - this.tempoScale) * 0.04;
    }

    connectPanned(sourceNode, panValue) {
      if (this.ctx.createStereoPanner) {
        const panner = this.ctx.createStereoPanner();
        panner.pan.value = Math.max(-0.85, Math.min(0.85, panValue || 0));
        sourceNode.connect(panner);
        panner.connect(this.master);
        panner.connect(this.reverbSend);
        panner.connect(this.delaySend);
        return panner;
      }
      sourceNode.connect(this.master);
      sourceNode.connect(this.reverbSend);
      return sourceNode;
    }

    playCelestaNote(freq, velocity = 0.2, duration = 2.0, pan = 0, delaySec = 0) {
      if (!this.ctx || !this.enabled) return;
      const start = this.ctx.currentTime + delaySec;

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(velocity, start + 0.008);
      env.gain.exponentialRampToValueAtTime(velocity * 0.42, start + 0.30);
      env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      // Additive music-box / celesta voice (fundamental + gentle 2nd & 4th harmonics)
      const osc1 = this.ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, start);

      const osc2 = this.ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, start);
      const g2 = this.ctx.createGain();
      g2.gain.value = 0.26;

      const osc3 = this.ctx.createOscillator();
      osc3.type = 'triangle';
      osc3.frequency.setValueAtTime(freq * 4, start);
      const g3 = this.ctx.createGain();
      g3.gain.value = 0.08;

      const g3Env = this.ctx.createGain();
      g3Env.gain.setValueAtTime(1.0, start);
      g3Env.gain.exponentialRampToValueAtTime(0.001, start + 0.14);

      osc1.connect(env);
      osc2.connect(g2);
      g2.connect(env);
      osc3.connect(g3);
      g3.connect(g3Env);
      g3Env.connect(env);

      const out = this.connectPanned(env, pan);

      osc1.start(start);
      osc2.start(start);
      osc3.start(start);

      const stopAt = start + duration + 0.05;
      osc1.stop(stopAt);
      osc2.stop(stopAt);
      osc3.stop(stopAt);

      osc1.onended = () => {
        try {
          osc1.disconnect();
          osc2.disconnect();
          osc3.disconnect();
          g2.disconnect();
          g3.disconnect();
          g3Env.disconnect();
          env.disconnect();
          out.disconnect();
        } catch (_) {}
      };
    }

    playWarmBass(freq, velocity = 0.14, duration = 2.4, delaySec = 0) {
      if (!this.ctx || !this.enabled) return;
      const start = this.ctx.currentTime + delaySec;

      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, start);
      filter.frequency.exponentialRampToValueAtTime(190, start + duration);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(velocity, start + 0.045);
      env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.master);
      env.connect(this.reverbSend);

      osc.start(start);
      osc.stop(start + duration + 0.05);
      osc.onended = () => {
        try {
          osc.disconnect();
          filter.disconnect();
          env.disconnect();
        } catch (_) {}
      };
    }

    playSpawnChime(normY = 0, normX = 0) {
      if (!this.ctx || !this.enabled) return;
      const now = performance.now();
      if (now - this.lastSpawnTime < 55) return;
      this.lastSpawnTime = now;

      // Higher inside globe (smaller normY) -> higher musical pitch
      const t = Math.max(0, Math.min(1, (0.65 - normY) / 1.4));
      const idx = Math.floor(t * (PENTATONIC_SAFE.length - 1));
      const freq = PENTATONIC_SAFE[idx];
      this.playCelestaNote(freq, 0.34, 2.0, normX * 0.65);
      if (Math.random() < 0.65) {
        this.playCelestaNote(freq * 1.5, 0.14, 1.4, -normX * 0.35, 0.045);
      }
    }

    playGlassClink(speed = 0.4, normX = 0) {
      if (!this.ctx || !this.enabled) return;
      const now = performance.now();
      if (now - this.lastClinkTime < 110) return;
      this.lastClinkTime = now;

      const intensity = Math.max(0.15, Math.min(1, speed * 1.1));
      const start = this.ctx.currentTime;
      const freq = 1850 + Math.random() * 1450;

      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.10 * intensity, start + 0.003);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.28 + intensity * 0.18);

      osc.connect(env);
      const out = this.connectPanned(env, normX * 0.7);
      osc.start(start);
      osc.stop(start + 0.52);
      osc.onended = () => {
        try {
          osc.disconnect();
          env.disconnect();
          out.disconnect();
        } catch (_) {}
      };
    }

    playModeShift(mode) {
      if (!this.ctx || !this.enabled) return;
      if (mode === 'zerog') {
        // Shimmering upward Lydian harp glissando
        const notes = [N.D4, N.Fs4, N.A4, N.Gs4 + 0.0, N.Cs5, N.E5, N.Fs5, N.A5];
        notes.forEach((f, i) => {
          this.playCelestaNote(f === N.Gs4 ? N.B4 : f, 0.24, 2.4, (i / notes.length) - 0.5, i * 0.055);
        });
      } else if (mode === 'earth') {
        // Soft grounded descending cadence
        [N.A4, N.Fs4, N.D4].forEach((f, i) => {
          this.playCelestaNote(f, 0.26, 1.9, 0.2 - i * 0.2, i * 0.09);
        });
        this.playWarmBass(N.D3, 0.26, 2.2, 0.12);
      } else if (mode === 'invert') {
        // Floating open fifths rising skyward
        [N.A3 * 2, N.E4, N.B4, N.Fs5, N.A5].forEach((f, i) => {
          this.playCelestaNote(f, 0.22, 2.6, (i % 2 === 0 ? -0.35 : 0.35), i * 0.08);
        });
      } else if (mode === 'vortex') {
        // Swirling orbital arpeggio
        const swirl = [N.D4, N.A4, N.Fs5, N.E5, N.B4, N.Cs5, N.A5, N.D5];
        swirl.forEach((f, i) => {
          const pan = Math.sin(i * 1.1) * 0.65;
          this.playCelestaNote(f, 0.22, 1.9, pan, i * 0.06);
        });
      }
    }

    playShakeShimmer() {
      if (!this.ctx || !this.enabled) return;
      // Soft snowy rush
      if (this.noiseBuffer) {
        const start = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(900, start);
        filter.frequency.exponentialRampToValueAtTime(320, start + 0.85);
        filter.Q.value = 1.2;

        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(0.14, start + 0.08);
        env.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);

        src.connect(filter);
        filter.connect(env);
        env.connect(this.master);
        env.connect(this.reverbSend);
        src.start(start);
        src.stop(start + 0.95);
        src.onended = () => {
          try {
            src.disconnect();
            filter.disconnect();
            env.disconnect();
          } catch (_) {}
        };
      }

      // Sparkling cascade of high bell tones
      const count = 8;
      for (let i = 0; i < count; i++) {
        const freq = LYDIAN_SCALE[6 + Math.floor(Math.random() * (LYDIAN_SCALE.length - 6))];
        const delay = i * 0.055 + Math.random() * 0.04;
        this.playCelestaNote(freq * (Math.random() < 0.35 ? 2 : 1), 0.20, 1.6, Math.random() * 1.2 - 0.6, delay);
      }
    }

    playWindUpClick() {
      if (!this.enabled) {
        this.setEnabled(true);
      }
      if (!this.ctx) return;

      const start = this.ctx.currentTime;
      // Mechanical brass ratchet tick
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1180, start);
      osc.frequency.exponentialRampToValueAtTime(420, start + 0.032);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1400;
      filter.Q.value = 2.0;

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.11, start + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.05);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.master);
      osc.start(start);
      osc.stop(start + 0.06);
      osc.onended = () => {
        try {
          osc.disconnect();
          filter.disconnect();
          env.disconnect();
        } catch (_) {}
      };

      // Boost tempo briefly as if freshly wound
      this.tempoScale = Math.min(1.38, this.tempoScale + 0.14);
      const chime = PENTATONIC_SAFE[5 + Math.floor(Math.random() * 5)];
      this.playCelestaNote(chime, 0.20, 1.5, 0.35, 0.04);
    }

    playHearthChord() {
      if (!this.ctx || !this.enabled) return;
      // Cozy D Major 9th warm chord
      this.playWarmBass(N.D3, 0.28, 3.0, 0);
      [N.Fs4, N.A4, N.Cs5, N.E5].forEach((f, i) => {
        this.playCelestaNote(f, 0.24, 2.6, -0.25 + i * 0.16, i * 0.06);
      });
    }

    playLamppostChime() {
      if (!this.ctx || !this.enabled) return;
      this.playCelestaNote(N.E5, 0.24, 1.8, -0.35, 0);
      this.playCelestaNote(N.B4, 0.22, 2.2, -0.35, 0.12);
    }

    playWishLaunch() {
      if (!this.ctx || !this.enabled) return;
      // Ascending luminous Lydian flourish + star chime
      const flourish = [N.D4, N.Fs4, N.A4, N.Cs5, N.E5, N.Gs4 * 2, N.D5 * 2];
      flourish.forEach((f, i) => {
        const pan = -0.35 + (i / (flourish.length - 1)) * 0.7;
        this.playCelestaNote(f, 0.22 + i * 0.01, 2.8, pan, i * 0.085);
      });
      this.playWarmBass(N.D3, 0.26, 3.2, 0.05);
    }

    playSnowmanGiggle() {
      if (!this.ctx || !this.enabled) return;
      [N.A5, N.B5, N.D5 * 2].forEach((f, i) => {
        this.playCelestaNote(f, 0.22 - i * 0.02, 1.4, -0.18 + i * 0.12, i * 0.065);
      });
    }

    playSleighBells() {
      if (!this.ctx || !this.enabled) return;
      const startBase = this.ctx.currentTime;
      for (let i = 0; i < 10; i++) {
        const start = startBase + i * 0.09 + (i % 2 === 0 ? 0 : 0.015);
        const freq = 2600 + ((i * 373) % 1800);
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);

        const osc2 = this.ctx.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(freq * 1.498, start);
        const g2 = this.ctx.createGain();
        g2.gain.value = 0.28;

        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(0.065 * (1 - i * 0.04), start + 0.004);
        env.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);

        osc.connect(env);
        osc2.connect(g2);
        g2.connect(env);
        const out = this.connectPanned(env, -0.65 + (i / 9) * 1.3);

        osc.start(start);
        osc2.start(start);
        osc.stop(start + 0.26);
        osc2.stop(start + 0.26);
        osc.onended = () => {
          try {
            osc.disconnect();
            osc2.disconnect();
            g2.disconnect();
            env.disconnect();
            out.disconnect();
          } catch (_) {}
        };
      }
    }

    playShutterChime() {
      if (!this.ctx || !this.enabled) return;
      this.playCelestaNote(N.Fs5, 0.22, 1.3, 0.1, 0);
      this.playCelestaNote(N.D5 * 2, 0.20, 1.6, -0.1, 0.06);
    }
  }

  ns.WinterAudioEngine = WinterAudioEngine;
})(window.SolsticeGlobe = window.SolsticeGlobe || {});
