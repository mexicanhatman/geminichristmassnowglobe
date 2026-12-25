(function (ns) {
  'use strict';

  const STORAGE_KEY = 'solstice_zerog_wishes_2026';

  const MODE_LABELS = {
    earth: 'Earth 1G',
    zerog: 'Zero-G',
    invert: 'Invert',
    vortex: 'Vortex'
  };

  const ORNAMENT_PALETTES = [
    { type: 'bauble', color: '#e0534f', accent: '#f7d58b' }, // crimson & gold
    { type: 'bauble', color: '#2f9d8c', accent: '#e9f7f2' }, // pine emerald
    { type: 'bauble', color: '#e8b654', accent: '#fff2cc' }, // antique gold
    { type: 'bauble', color: '#5c8ee6', accent: '#dce9ff' }, // midnight sapphire
    { type: 'bauble', color: '#cf7ba8', accent: '#ffe1f0' }, // solstice rose
    { type: 'star', color: '#ffd978', accent: '#fff6d6' },
    { type: 'lantern', color: '#ffad5a', accent: '#fff0c2' },
    { type: 'gift', color: '#c8424a', accent: '#f5d27b' },
    { type: 'gift', color: '#2e7d6f', accent: '#f2c973' },
    { type: 'crystal', color: '#a8e8ff', accent: '#f2fcff' }
  ];

  const SEED_WISHES = [
    {
      id: 'seed-1',
      text: 'May quiet wonder find you on every cold December night.',
      x: 0.19,
      y: 0.21,
      size: 1.05,
      createdAt: 'Solstice · 2026'
    },
    {
      id: 'seed-2',
      text: 'Keep chasing light across gravity and beyond.',
      x: 0.81,
      y: 0.20,
      size: 1.1,
      createdAt: 'Solstice · 2026'
    },
    {
      id: 'seed-3',
      text: 'A year of warm hearths, kind friends, and bold creations.',
      x: 0.72,
      y: 0.34,
      size: 0.92,
      createdAt: 'Solstice · 2026'
    }
  ];

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function safeReadWishes() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter(w => w && typeof w.text === 'string' && isFinite(w.x) && isFinite(w.y));
      }
    } catch (_) {}
    return null;
  }

  function safeWriteWishes(wishes) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(wishes));
    } catch (_) {}
  }

  // Smooth alpine snow-hill profile inside normalized globe space (x in [-1, 1])
  function getGroundY(x) {
    const cx = clamp(x, -1, 1);
    return 0.43 + 0.18 * cx * cx - 0.032 * Math.sin(cx * 3.1 + 0.35);
  }

  class GlobeSimulation {
    constructor(callbacks = {}) {
      this.onGlassClink = callbacks.onGlassClink || null;
      this.onWishArrived = callbacks.onWishArrived || null;

      this.mode = 'zerog';
      this.time = 0;

      // Physical springs for shake, trees, cabin hearth, lamp, brass wind-up key
      this.shakeX = 0;
      this.shakeVx = 0;
      this.shakeRot = 0;
      this.shakeVrot = 0;

      this.treeSway = 0;
      this.treeSwayV = 0;

      this.hearthBoost = 0;
      this.lampMode = 0; // 0: warm amber, 1: solstice rose, 2: aurora cyan
      this.windKeyAngle = 0;
      this.windKeyVel = 0;
      this.snowmanBounce = 0;
      this.snowmanBounceV = 0;

      // Distant Santa's sleigh flyby across upper aurora sky
      this.sleigh = {
        active: false,
        progress: 0,
        duration: 9.5,
        dir: 1,
        y: 0.16,
        trail: []
      };
      this.nextSleighTimer = 38 + Math.random() * 20;

      // Cursor wake & levitation gravity well (normalized globe coords)
      this.pointer = {
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        well: false
      };

      this.flakes = [];
      this.ornaments = [];
      this.smoke = [];
      this.sparks = [];
      this.ripples = [];
      this.launchingWishes = [];
      this.wishes = [];
      this.noteMotes = [];

      this.maxOrnaments = 48;
      this.smokeTimer = 0;
      this.sparkleSpawnTimer = 0;

      this.initFlakes(240);
      this.initOrnaments(14);
      this.initWishes();
    }

    initFlakes(count) {
      this.flakes = [];
      for (let i = 0; i < count; i++) {
        this.flakes.push(this.createFlake(true));
      }
    }

    createFlake(randomPos = false) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.sqrt(Math.random()) * 0.94;
      const z = Math.random() * 2 - 1; // -1 back .. +1 front
      const roll = Math.random();
      const kind = roll < 0.24 ? 'crystal' : (roll < 0.40 ? 'sparkle' : 'soft');
      const baseSize = kind === 'crystal'
        ? 0.015 + Math.random() * 0.014
        : (kind === 'sparkle' ? 0.008 + Math.random() * 0.008 : 0.007 + Math.random() * 0.011);

      return {
        x: randomPos ? Math.cos(angle) * dist : (Math.random() * 1.5 - 0.75),
        y: randomPos ? Math.sin(angle) * dist : (this.mode === 'invert' ? 0.65 + Math.random() * 0.2 : -0.82 - Math.random() * 0.1),
        z,
        vx: (Math.random() - 0.5) * 0.08,
        vy: (Math.random() - 0.5) * 0.08,
        size: baseSize,
        spin: Math.random() * Math.PI * 2,
        spinSpeed: (Math.random() - 0.5) * 1.8,
        kind,
        alpha: 0.45 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        settled: false,
        settleLife: 0
      };
    }

    initOrnaments(count) {
      this.ornaments = [];
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.35;
        const dist = 0.26 + Math.random() * 0.52;
        const x = Math.cos(angle) * dist * 0.92;
        const y = clamp(Math.sin(angle) * dist * 0.68 - 0.08, -0.68, getGroundY(x) - 0.09);
        const palette = ORNAMENT_PALETTES[i % ORNAMENT_PALETTES.length];
        this.ornaments.push(this.makeOrnament(x, y, palette, (Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.1));
      }
    }

    makeOrnament(x, y, palette, vx = 0, vy = 0) {
      const r = palette.type === 'star'
        ? 0.048
        : palette.type === 'gift'
          ? 0.050
          : palette.type === 'lantern'
            ? 0.046
            : palette.type === 'crystal'
              ? 0.044
              : 0.040 + Math.random() * 0.016;

      return {
        x: clamp(x, -0.84, 0.84),
        y: clamp(y, -0.84, 0.60),
        z: Math.random() * 0.6 - 0.1,
        vx,
        vy,
        r,
        rot: (Math.random() - 0.5) * 0.5,
        vrot: (Math.random() - 0.5) * 0.9,
        type: palette.type,
        color: palette.color,
        accent: palette.accent,
        pulsePhase: Math.random() * Math.PI * 2,
        age: 0
      };
    }

    initWishes() {
      const stored = safeReadWishes();
      this.wishes = stored || SEED_WISHES.map(w => Object.assign({}, w));
    }

    getModeLabel() {
      return MODE_LABELS[this.mode] || 'Zero-G';
    }

    setMode(nextMode) {
      if (!MODE_LABELS[nextMode] || nextMode === this.mode) return false;
      const prev = this.mode;
      this.mode = nextMode;

      // Impart expressive physical transition impulses
      if (nextMode === 'zerog') {
        for (const f of this.flakes) {
          f.settled = false;
          f.vy -= 0.12 + Math.random() * 0.18;
          f.vx += (Math.random() - 0.5) * 0.14;
        }
        for (const o of this.ornaments) {
          o.vy -= 0.18 + Math.random() * 0.16;
          o.vx += (Math.random() - 0.5) * 0.12;
          o.vrot += (Math.random() - 0.5) * 1.4;
        }
        this.treeSwayV += 0.9;
      } else if (nextMode === 'invert') {
        for (const f of this.flakes) {
          f.settled = false;
          f.vy -= 0.22 + Math.random() * 0.15;
        }
        for (const o of this.ornaments) {
          o.vy -= 0.22;
        }
      } else if (nextMode === 'vortex') {
        for (const f of this.flakes) {
          f.settled = false;
          const r = Math.hypot(f.x, f.y) || 0.1;
          f.vx += (-f.y / r) * 0.3;
          f.vy += (f.x / r) * 0.3;
        }
        for (const o of this.ornaments) {
          const r = Math.hypot(o.x, o.y) || 0.1;
          o.vx += (-o.y / r) * 0.26;
          o.vy += (o.x / r) * 0.26;
        }
        this.treeSwayV += 1.6;
      } else if (nextMode === 'earth' && prev !== 'earth') {
        for (const f of this.flakes) {
          f.settled = false;
        }
      }

      // Subtle mode-shift frost ripple
      this.ripples.push({
        x: 0,
        y: 0,
        r: 0.08,
        maxR: 0.95,
        alpha: 0.45,
        color: nextMode === 'zerog' ? '#9be8ff' : (nextMode === 'invert' ? '#e6a8ff' : '#ffd889')
      });

      return true;
    }

    shake(intensity = 1.0) {
      const s = clamp(intensity, 0.35, 1.8);
      this.shakeVx += (Math.random() < 0.5 ? -1 : 1) * 1.45 * s;
      this.shakeVrot += (Math.random() < 0.5 ? -1 : 1) * 0.95 * s;
      this.treeSwayV += (Math.random() < 0.5 ? -1 : 1) * 3.8 * s;

      for (const f of this.flakes) {
        f.settled = false;
        const a = Math.random() * Math.PI * 2;
        const mag = (0.35 + Math.random() * 0.75) * s;
        f.vx += Math.cos(a) * mag;
        f.vy += Math.sin(a) * mag - 0.15 * s;
        f.spinSpeed += (Math.random() - 0.5) * 4.5 * s;
      }

      for (const o of this.ornaments) {
        const a = Math.random() * Math.PI * 2;
        const mag = (0.28 + Math.random() * 0.48) * s;
        o.vx += Math.cos(a) * mag;
        o.vy += Math.sin(a) * mag - 0.12 * s;
        o.vrot += (Math.random() - 0.5) * 4.0 * s;
      }

      // Burst of golden-white snow sparks from the pines
      for (let i = 0; i < 18; i++) {
        const px = -0.58 + Math.random() * 1.16;
        const py = getGroundY(px) - 0.12 - Math.random() * 0.25;
        this.sparks.push({
          x: px,
          y: py,
          vx: (Math.random() - 0.5) * 0.55 * s,
          vy: -0.15 - Math.random() * 0.45 * s,
          life: 1.0,
          decay: 1.0 + Math.random() * 0.6,
          size: 0.011 + Math.random() * 0.01,
          color: i % 3 === 0 ? '#ffe5a3' : '#e8f7ff'
        });
      }
    }

    spawnOrnament(nx, ny) {
      const len = Math.hypot(nx, ny);
      let x = nx;
      let y = ny;
      if (len > 0.85) {
        x = (nx / len) * 0.85;
        y = (ny / len) * 0.85;
      }

      const palette = ORNAMENT_PALETTES[Math.floor(Math.random() * ORNAMENT_PALETTES.length)];
      const vx = (Math.random() - 0.5) * 0.22;
      const vy = this.mode === 'earth' ? -0.18 : (Math.random() - 0.5) * 0.18;
      const ornament = this.makeOrnament(x, y, palette, vx, vy);
      this.ornaments.push(ornament);

      if (this.ornaments.length > this.maxOrnaments) {
        this.ornaments.shift();
      }

      // Ripple ring + stardust pop
      this.ripples.push({
        x,
        y,
        r: 0.02,
        maxR: 0.24,
        alpha: 0.85,
        color: palette.accent
      });

      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + Math.random() * 0.3;
        const spd = 0.16 + Math.random() * 0.24;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 1.0,
          decay: 1.3 + Math.random() * 0.8,
          size: 0.008 + Math.random() * 0.009,
          color: i % 2 === 0 ? palette.accent : '#fff4d1'
        });
      }

      return ornament;
    }

    triggerHearth() {
      this.hearthBoost = 1.0;
      this.treeSwayV += (Math.random() < 0.5 ? -1 : 1) * 0.45;
      // Cozy burst of warm hearth embers from chimney
      for (let i = 0; i < 16; i++) {
        this.sparks.push({
          x: 0.16 + (Math.random() - 0.5) * 0.04,
          y: 0.14 + (Math.random() - 0.5) * 0.03,
          vx: (Math.random() - 0.5) * 0.18,
          vy: -0.22 - Math.random() * 0.32,
          life: 1.0,
          decay: 0.75 + Math.random() * 0.5,
          size: 0.009 + Math.random() * 0.009,
          color: i % 2 === 0 ? '#ffbc5e' : '#ffe8a8'
        });
      }
      this.ripples.push({
        x: 0.09,
        y: 0.29,
        r: 0.03,
        maxR: 0.34,
        alpha: 0.65,
        color: '#ffcf7d'
      });
    }

    cycleLamp() {
      this.lampMode = (this.lampMode + 1) % 3;
      const colors = ['#ffd17a', '#ff9ec4', '#86f0e4'];
      this.ripples.push({
        x: -0.29,
        y: 0.28,
        r: 0.02,
        maxR: 0.25,
        alpha: 0.75,
        color: colors[this.lampMode]
      });
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2;
        this.sparks.push({
          x: -0.29,
          y: 0.28,
          vx: Math.cos(a) * (0.1 + Math.random() * 0.18),
          vy: Math.sin(a) * (0.1 + Math.random() * 0.18),
          life: 1.0,
          decay: 1.4,
          size: 0.008 + Math.random() * 0.006,
          color: colors[this.lampMode]
        });
      }
      return this.lampMode;
    }

    windKey() {
      this.windKeyVel += 9.5;
      this.shakeVx += 0.06;
      this.treeSwayV += 0.3;
    }

    boopSnowman() {
      this.snowmanBounceV = 2.6;
      this.treeSwayV += (Math.random() < 0.5 ? -1 : 1) * 0.4;
      const sy = getGroundY(-0.16) - 0.10;
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2;
        this.sparks.push({
          x: -0.16 + (Math.random() - 0.5) * 0.04,
          y: sy,
          vx: Math.cos(a) * (0.1 + Math.random() * 0.16),
          vy: -0.18 - Math.random() * 0.22,
          life: 1.0,
          decay: 1.2 + Math.random() * 0.5,
          size: 0.008 + Math.random() * 0.007,
          color: i % 3 === 0 ? '#ffe5a3' : '#f2fbff'
        });
      }
    }

    emitNoteMote() {
      if (this.noteMotes.length > 14) this.noteMotes.shift();
      const glyphs = ['♪', '♫', '✦'];
      this.noteMotes.push({
        x: (Math.random() - 0.5) * 14,
        y: (Math.random() - 0.5) * 8,
        vx: 10 + Math.random() * 14,
        vy: -34 - Math.random() * 20,
        life: 1.0,
        decay: 0.38 + Math.random() * 0.16,
        glyph: glyphs[Math.floor(Math.random() * glyphs.length)],
        phase: Math.random() * Math.PI * 2
      });
    }

    summonSleigh() {
      const dir = Math.random() < 0.5 ? 1 : -1;
      this.sleigh = {
        active: true,
        progress: 0,
        duration: 9.5,
        dir,
        y: 0.13 + Math.random() * 0.08,
        trail: []
      };
      this.nextSleighTimer = 46 + Math.random() * 22;
      return true;
    }

    pickWishCoordinates() {
      // Distribute stars harmoniously across left/right upper sky bands away from the top HUD
      for (let attempt = 0; attempt < 24; attempt++) {
        const leftSide = attempt % 2 === 0 ? Math.random() < 0.5 : (this.wishes.length % 2 === 0);
        const x = leftSide ? (0.09 + Math.random() * 0.22) : (0.69 + Math.random() * 0.22);
        const y = 0.14 + Math.random() * 0.30;
        const tooClose = this.wishes.some(w => Math.hypot(w.x - x, w.y - y) < 0.075);
        if (!tooClose) return { x, y };
      }
      return {
        x: 0.12 + Math.random() * 0.76,
        y: 0.13 + Math.random() * 0.20
      };
    }

    launchWish(rawText) {
      const text = String(rawText || '').trim().slice(0, 90);
      if (!text) return null;

      const target = this.pickWishCoordinates();
      const wish = {
        id: 'wish-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        text,
        x: target.x,
        y: target.y,
        size: 0.96 + Math.random() * 0.24,
        createdAt: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
      };

      const launching = {
        wish,
        progress: 0,
        duration: 2.15,
        startGlobeX: 0,
        startGlobeY: 0.14,
        arcSide: target.x < 0.5 ? -1 : 1,
        trail: []
      };

      this.launchingWishes.push(launching);

      // Golden launch burst inside globe
      this.ripples.push({
        x: 0,
        y: 0.14,
        r: 0.04,
        maxR: 0.45,
        alpha: 0.9,
        color: '#ffe49e'
      });
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * Math.PI * 2;
        this.sparks.push({
          x: 0,
          y: 0.14,
          vx: Math.cos(a) * (0.14 + Math.random() * 0.25),
          vy: -0.18 - Math.random() * 0.35,
          life: 1.0,
          decay: 1.0 + Math.random() * 0.6,
          size: 0.009 + Math.random() * 0.009,
          color: i % 2 === 0 ? '#ffe7a6' : '#ffffff'
        });
      }

      return wish;
    }

    setPointer(nx, ny, active, vx = 0, vy = 0) {
      this.pointer.x = nx;
      this.pointer.y = ny;
      this.pointer.active = active;
      this.pointer.vx = clamp(vx, -3.5, 3.5);
      this.pointer.vy = clamp(vy, -3.5, 3.5);

      if (active && Math.hypot(nx, ny) < 0.96 && Math.hypot(vx, vy) > 0.35) {
        if (Math.random() < 0.55) {
          this.sparks.push({
            x: nx + (Math.random() - 0.5) * 0.04,
            y: ny + (Math.random() - 0.5) * 0.04,
            vx: vx * 0.12 + (Math.random() - 0.5) * 0.08,
            vy: vy * 0.12 + (Math.random() - 0.5) * 0.08,
            life: 0.85,
            decay: 1.8,
            size: 0.007 + Math.random() * 0.006,
            color: this.mode === 'zerog' ? '#c8f2ff' : '#ffe39d'
          });
        }
      }
    }

    setWell(engaged) {
      if (this.pointer.well && !engaged) {
        // Release impulse: gently fling nearby ornaments tangentially into orbit
        for (const o of this.ornaments) {
          const dx = o.x - this.pointer.x;
          const dy = o.y - this.pointer.y;
          const d = Math.hypot(dx, dy);
          if (d < 0.55 && d > 0.001) {
            const strength = (1 - d / 0.55) * 0.42;
            o.vx += (-dy / d) * strength + this.pointer.vx * 0.12;
            o.vy += (dx / d) * strength + this.pointer.vy * 0.12;
          }
        }
      }
      this.pointer.well = engaged;
    }

    step(rawDt) {
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      this.time += dt;

      // Update damped physical springs
      const shakeK = 54;
      const shakeD = 5.4;
      this.shakeVx += (-shakeK * this.shakeX - shakeD * this.shakeVx) * dt;
      this.shakeX += this.shakeVx * dt;

      this.shakeVrot += (-46 * this.shakeRot - 5.2 * this.shakeVrot) * dt;
      this.shakeRot += this.shakeVrot * dt;

      this.treeSwayV += (-18 * this.treeSway - 2.9 * this.treeSwayV) * dt;
      this.treeSway += this.treeSwayV * dt;
      if (this.mode === 'vortex') {
        this.treeSwayV += Math.sin(this.time * 2.2) * 0.35 * dt;
      }

      // Wind-up key gentle spin down
      this.windKeyAngle += this.windKeyVel * dt;
      this.windKeyVel *= Math.pow(0.28, dt);

      // Snowman cheerful hop spring
      if (this.snowmanBounce > 0 || Math.abs(this.snowmanBounceV) > 0.001) {
        this.snowmanBounceV += (-65 * this.snowmanBounce - 7.2 * this.snowmanBounceV) * dt;
        this.snowmanBounce += this.snowmanBounceV * dt;
        if (this.snowmanBounce < 0) {
          this.snowmanBounce = 0;
          this.snowmanBounceV = Math.abs(this.snowmanBounceV) * 0.32;
          if (this.snowmanBounceV < 0.08) this.snowmanBounceV = 0;
        }
      }

      // Hearth glow decays smoothly
      this.hearthBoost = Math.max(0, this.hearthBoost - dt * 0.35);

      // Emit cozy chimney smoke wisps
      this.smokeTimer -= dt;
      if (this.smokeTimer <= 0) {
        this.smokeTimer = this.hearthBoost > 0.2 ? 0.11 : 0.22;
        this.smoke.push({
          x: 0.158 + (Math.random() - 0.5) * 0.015,
          y: 0.138,
          vx: (Math.random() - 0.5) * 0.025,
          vy: -0.075 - this.hearthBoost * 0.045,
          r: 0.02 + Math.random() * 0.012,
          life: 1.0,
          decay: 0.24 + Math.random() * 0.08,
          phase: Math.random() * Math.PI * 2
        });
      }

      this.stepFlakes(dt);
      this.stepOrnaments(dt);
      this.stepSmoke(dt);
      this.stepSparks(dt);
      this.stepRipples(dt);
      this.stepWishes(dt);
      this.stepNoteMotes(dt);
      this.stepSleigh(dt);

      // Decay pointer velocity so stopped pointer doesn't keep blowing
      this.pointer.vx *= Math.pow(0.08, dt);
      this.pointer.vy *= Math.pow(0.08, dt);
    }

    stepFlakes(dt) {
      const mode = this.mode;
      const p = this.pointer;
      const rBound = 0.94;

      for (let i = 0; i < this.flakes.length; i++) {
        const f = this.flakes[i];
        f.phase += dt * (1.2 + f.kind.length * 0.05);
        f.spin += f.spinSpeed * dt;

        if (f.settled && mode === 'earth') {
          f.settleLife -= dt;
          if (f.settleLife <= 0) {
            const nf = this.createFlake(false);
            this.flakes[i] = nf;
          }
          continue;
        }

        // Mode-specific force field
        if (mode === 'earth') {
          const depthSpeed = 0.72 + (f.z + 1) * 0.28;
          f.vy += 0.24 * depthSpeed * dt;
          f.vx += Math.sin(this.time * 0.9 + f.phase) * 0.09 * dt;
          f.vx *= Math.pow(0.32, dt);
          f.vy *= Math.pow(0.45, dt);
        } else if (mode === 'zerog') {
          // Gentle weightless swirling eddy currents
          const swayX = Math.sin(this.time * 0.55 + f.y * 2.8 + f.phase) * 0.07;
          const swayY = Math.cos(this.time * 0.48 + f.x * 2.6 + f.phase) * 0.065;
          f.vx += swayX * dt;
          f.vy += swayY * dt;
          f.vx *= Math.pow(0.62, dt);
          f.vy *= Math.pow(0.62, dt);
        } else if (mode === 'invert') {
          f.vy -= 0.26 * dt;
          f.vx += Math.sin(this.time * 1.1 + f.phase) * 0.1 * dt;
          f.vx *= Math.pow(0.38, dt);
          f.vy *= Math.pow(0.48, dt);
        } else if (mode === 'vortex') {
          const dist = Math.hypot(f.x, f.y) || 0.001;
          const tx = -f.y / dist;
          const ty = f.x / dist;
          const swirlStrength = 0.65 * (0.45 + 0.55 * (1 - clamp(dist, 0, 1)));
          f.vx += tx * swirlStrength * dt;
          f.vy += ty * swirlStrength * dt;
          // Radial spring toward an aesthetic shell band
          const desiredR = 0.34 + (i % 7) * 0.075;
          const radialErr = desiredR - dist;
          f.vx += (f.x / dist) * radialErr * 0.9 * dt;
          f.vy += (f.y / dist) * radialErr * 0.9 * dt;
          f.vx *= Math.pow(0.42, dt);
          f.vy *= Math.pow(0.42, dt);
        }

        // Cursor wake
        if (p.active) {
          const dx = f.x - p.x;
          const dy = f.y - p.y;
          const d = Math.hypot(dx, dy);
          if (p.well && d < 0.72 && d > 0.001) {
            const pull = (1 - d / 0.72);
            // Pull inward + gentle swirling orbit
            f.vx += (-dx / d) * pull * 1.4 * dt + (-dy / d) * pull * 0.95 * dt;
            f.vy += (-dy / d) * pull * 1.4 * dt + (dx / d) * pull * 0.95 * dt;
          } else if (d < 0.24 && d > 0.001) {
            const wake = (1 - d / 0.24) * 0.9;
            f.vx += (p.vx * 0.45 + (dx / d) * 0.25) * wake * dt;
            f.vy += (p.vy * 0.45 + (dy / d) * 0.25) * wake * dt;
          }
        }

        f.x += f.vx * dt;
        f.y += f.vy * dt;

        // Ground settling in Earth mode
        if (mode === 'earth') {
          const gy = getGroundY(f.x);
          if (f.y > gy && f.vy > 0) {
            f.y = gy - Math.random() * 0.015;
            f.vx = 0;
            f.vy = 0;
            f.settled = true;
            f.settleLife = 2.0 + Math.random() * 2.5;
            continue;
          }
        }

        // Soft circular glass shell boundary
        const len = Math.hypot(f.x, f.y);
        if (len > rBound) {
          if (mode === 'earth' && f.y > 0.45) {
            this.flakes[i] = this.createFlake(false);
            continue;
          }
          if (mode === 'invert' && f.y < -0.78) {
            this.flakes[i] = this.createFlake(false);
            continue;
          }
          const nx = f.x / len;
          const ny = f.y / len;
          f.x = nx * rBound;
          f.y = ny * rBound;
          const dot = f.vx * nx + f.vy * ny;
          if (dot > 0) {
            f.vx -= 1.55 * dot * nx;
            f.vy -= 1.55 * dot * ny;
          }
        }
      }
    }

    stepOrnaments(dt) {
      const mode = this.mode;
      const p = this.pointer;
      const shellR = 0.92;

      for (let i = 0; i < this.ornaments.length; i++) {
        const o = this.ornaments[i];
        o.age += dt;
        o.pulsePhase += dt * 2.2;

        if (mode === 'earth') {
          o.vy += 0.48 * dt;
          o.vx *= Math.pow(0.75, dt);
          o.vy *= Math.pow(0.92, dt);
        } else if (mode === 'zerog') {
          o.vx += Math.sin(this.time * 0.65 + o.pulsePhase) * 0.045 * dt;
          o.vy += Math.cos(this.time * 0.58 + o.pulsePhase * 1.1) * 0.04 * dt;
          o.vx *= Math.pow(0.72, dt);
          o.vy *= Math.pow(0.72, dt);
          o.vrot *= Math.pow(0.78, dt);
        } else if (mode === 'invert') {
          o.vy -= 0.28 * dt;
          o.vx += Math.sin(this.time * 0.8 + o.pulsePhase) * 0.05 * dt;
          o.vx *= Math.pow(0.68, dt);
          o.vy *= Math.pow(0.78, dt);
        } else if (mode === 'vortex') {
          const dist = Math.hypot(o.x, o.y) || 0.001;
          const tx = -o.y / dist;
          const ty = o.x / dist;
          o.vx += tx * 0.58 * dt;
          o.vy += ty * 0.58 * dt;
          const targetR = 0.42 + (i % 5) * 0.08;
          o.vx += (o.x / dist) * (targetR - dist) * 1.1 * dt;
          o.vy += (o.y / dist) * (targetR - dist) * 1.1 * dt;
          o.vx *= Math.pow(0.55, dt);
          o.vy *= Math.pow(0.55, dt);
        }

        // Cursor wake / levitation beam
        if (p.active) {
          const dx = o.x - p.x;
          const dy = o.y - p.y;
          const d = Math.hypot(dx, dy);
          if (p.well && d < 0.78 && d > 0.001) {
            const pull = 1 - d / 0.78;
            o.vx += (-dx / d) * pull * 1.55 * dt + (-dy / d) * pull * 0.85 * dt;
            o.vy += (-dy / d) * pull * 1.55 * dt + (dx / d) * pull * 0.85 * dt;
            o.vrot += pull * 1.2 * dt;
          } else if (d < 0.22 && d > 0.001) {
            const push = (1 - d / 0.22) * 0.85;
            o.vx += (p.vx * 0.35 + (dx / d) * 0.2) * push * dt;
            o.vy += (p.vy * 0.35 + (dy / d) * 0.2) * push * dt;
          }
        }

        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.rot += o.vrot * dt;

        // Ground collision in Earth mode
        if (mode === 'earth') {
          const gy = getGroundY(o.x) - o.r * 0.85;
          if (o.y > gy) {
            o.y = gy;
            if (o.vy > 0.14 && this.onGlassClink) {
              this.onGlassClink(o.vy * 0.45, o.x);
            }
            o.vy = -o.vy * 0.36;
            // Subtle hill slope roll
            const slope = 0.36 * o.x;
            o.vx += slope * 0.22 * dt;
            o.vx *= Math.pow(0.28, dt);
            o.vrot = o.vx * 6;
          }
        }

        // Clamp inside crystal glass sphere with musical glass clink
        const limit = shellR - o.r;
        const len = Math.hypot(o.x, o.y);
        if (len > limit) {
          const nx = o.x / len;
          const ny = o.y / len;
          o.x = nx * limit;
          o.y = ny * limit;
          const vn = o.vx * nx + o.vy * ny;
          if (vn > 0) {
            const impact = vn;
            o.vx -= 1.62 * vn * nx;
            o.vy -= 1.62 * vn * ny;
            o.vrot += (Math.random() - 0.5) * impact * 2.4;
            if (impact > 0.18 && this.onGlassClink) {
              this.onGlassClink(impact, o.x);
            }
          }
        }
      }

      // Soft pairwise separation so baubles gently bounce off each other
      for (let i = 0; i < this.ornaments.length; i++) {
        for (let j = i + 1; j < this.ornaments.length; j++) {
          const a = this.ornaments[i];
          const b = this.ornaments[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          const minDist = (a.r + b.r) * 0.96;
          if (d < minDist && d > 0.0001) {
            const nx = dx / d;
            const ny = dy / d;
            const overlap = (minDist - d) * 0.5;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const rel = rvx * nx + rvy * ny;
            if (rel < 0) {
              const imp = -rel * 0.65;
              a.vx -= imp * nx;
              a.vy -= imp * ny;
              b.vx += imp * nx;
              b.vy += imp * ny;
            }
          }
        }
      }
    }

    stepSmoke(dt) {
      for (let i = this.smoke.length - 1; i >= 0; i--) {
        const s = this.smoke[i];
        s.phase += dt * 2.0;
        s.life -= s.decay * dt;
        if (s.life <= 0) {
          this.smoke.splice(i, 1);
          continue;
        }

        if (this.mode === 'vortex') {
          const dist = Math.hypot(s.x, s.y) || 0.1;
          s.vx += (-s.y / dist) * 0.35 * dt;
          s.vy += (s.x / dist) * 0.25 * dt;
        } else if (this.mode === 'invert') {
          s.vy -= 0.12 * dt;
        } else {
          s.vx += Math.sin(this.time * 1.3 + s.phase) * 0.06 * dt;
          s.vx += (0.04 - s.vx) * 0.4 * dt;
        }

        if (this.pointer.active && Math.hypot(s.x - this.pointer.x, s.y - this.pointer.y) < 0.25) {
          s.vx += this.pointer.vx * 0.18 * dt;
          s.vy += this.pointer.vy * 0.18 * dt;
        }

        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.r += 0.028 * dt;

        // Keep wisps politely inside the upper dome
        if (Math.hypot(s.x, s.y) > 0.9) {
          s.life -= dt * 0.9;
        }
      }
    }

    stepSparks(dt) {
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.life -= sp.decay * dt;
        if (sp.life <= 0) {
          this.sparks.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= Math.pow(0.28, dt);
        sp.vy *= Math.pow(0.28, dt);
        if (this.mode === 'earth') sp.vy += 0.08 * dt;
      }
    }

    stepRipples(dt) {
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.r += (r.maxR - r.r) * Math.min(1, dt * 4.8);
        r.alpha -= dt * 1.1;
        if (r.alpha <= 0.01) {
          this.ripples.splice(i, 1);
        }
      }
    }

    stepWishes(dt) {
      for (let i = this.launchingWishes.length - 1; i >= 0; i--) {
        const lw = this.launchingWishes[i];
        lw.progress += dt / lw.duration;
        if (lw.progress >= 1) {
          this.wishes.push(lw.wish);
          safeWriteWishes(this.wishes);
          this.launchingWishes.splice(i, 1);
          if (this.onWishArrived) this.onWishArrived(lw.wish);
        }
      }
    }

    stepNoteMotes(dt) {
      for (let i = this.noteMotes.length - 1; i >= 0; i--) {
        const n = this.noteMotes[i];
        n.phase += dt * 3.1;
        n.life -= n.decay * dt;
        if (n.life <= 0) {
          this.noteMotes.splice(i, 1);
          continue;
        }
        n.x += (n.vx + Math.sin(n.phase) * 14) * dt;
        n.y += n.vy * dt;
      }
    }

    stepSleigh(dt) {
      if (this.sleigh.active) {
        this.sleigh.progress += dt / this.sleigh.duration;
        if (this.sleigh.progress >= 1) {
          this.sleigh.active = false;
          this.sleigh.progress = 0;
          this.sleigh.trail = [];
          this.nextSleighTimer = 46 + Math.random() * 22;
        }
      } else {
        this.nextSleighTimer -= dt;
        if (this.nextSleighTimer <= 0) {
          this.summonSleigh();
        }
      }
    }
  }

  ns.GlobeSimulation = GlobeSimulation;
  ns.getGroundY = getGroundY;
  ns.MODE_LABELS = MODE_LABELS;
})(window.SolsticeGlobe = window.SolsticeGlobe || {});
