(function (ns) {
  'use strict';

  const THEMES = {
    aurora: {
      name: 'Aurora',
      skyTop: '#040814',
      skyMid: '#0b1830',
      skyBottom: '#13283d',
      horizonGlow: 'rgba(62, 184, 168, 0.14)',
      aurora: [
        'rgba(62, 232, 182, 0.30)',
        'rgba(78, 178, 255, 0.24)',
        'rgba(164, 118, 255, 0.18)'
      ],
      globeTop: '#08182d',
      globeMid: '#122f4d',
      globeBottom: '#214764',
      ridgeFar: '#16314a',
      ridgeMid: '#1e405b',
      snowTop: '#eef6ff',
      snowMid: '#c6dff2',
      snowDeep: '#7da3c4',
      pineDark: '#123836',
      pineMid: '#1a4f46',
      pineLight: '#286a5b',
      starTint: '#d8f4ff'
    },
    solstice: {
      name: 'Solstice',
      skyTop: '#0c0612',
      skyMid: '#241129',
      skyBottom: '#3c1e34',
      horizonGlow: 'rgba(240, 146, 120, 0.15)',
      aurora: [
        'rgba(255, 142, 132, 0.28)',
        'rgba(245, 198, 118, 0.22)',
        'rgba(182, 108, 212, 0.20)'
      ],
      globeTop: '#1c0f26',
      globeMid: '#371d3a',
      globeBottom: '#573049',
      ridgeFar: '#2e1d36',
      ridgeMid: '#432b45',
      snowTop: '#fff3ee',
      snowMid: '#e8ced2',
      snowDeep: '#a68294',
      pineDark: '#1d2d2c',
      pineMid: '#2b423c',
      pineLight: '#3c5b4f',
      starTint: '#ffe8d4'
    },
    frost: {
      name: 'Frost',
      skyTop: '#060c18',
      skyMid: '#102138',
      skyBottom: '#1c3a57',
      horizonGlow: 'rgba(156, 216, 255, 0.17)',
      aurora: [
        'rgba(148, 224, 255, 0.30)',
        'rgba(218, 238, 255, 0.20)',
        'rgba(120, 168, 245, 0.22)'
      ],
      globeTop: '#0d2038',
      globeMid: '#1d3e60',
      globeBottom: '#335d82',
      ridgeFar: '#203d5c',
      ridgeMid: '#2f5375',
      snowTop: '#f6fbff',
      snowMid: '#d5e7f7',
      snowDeep: '#8fb1cf',
      pineDark: '#14333d',
      pineMid: '#1d4956',
      pineLight: '#2e6474',
      starTint: '#e6f5ff'
    }
  };

  const THEME_ORDER = ['aurora', 'solstice', 'frost'];

  const LAMP_PALETTES = [
    { core: '#fff4cf', glow: 'rgba(255, 198, 102, 0.42)', cone: 'rgba(255, 206, 114, 0.18)' },
    { core: '#ffe0ec', glow: 'rgba(255, 138, 180, 0.40)', cone: 'rgba(255, 152, 192, 0.17)' },
    { core: '#dcfff9', glow: 'rgba(116, 236, 222, 0.40)', cone: 'rgba(124, 238, 224, 0.16)' }
  ];

  const MODE_JEWEL_COLORS = {
    earth: '#e5a955',
    zerog: '#6ce8ff',
    invert: '#d698ff',
    vortex: '#72ffc4'
  };

  // Curated alpine spruce trees inside the snowglobe (normalized coordinates)
  const PINE_TREES = [
    { x: -0.62, baseScale: 0.72, tiers: 4, lights: true },
    { x: -0.45, baseScale: 0.96, tiers: 5, lights: true },
    { x: -0.14, baseScale: 0.74, tiers: 4, lights: false },
    { x: 0.39, baseScale: 0.92, tiers: 5, lights: true },
    { x: 0.56, baseScale: 0.78, tiers: 4, lights: true },
    { x: 0.70, baseScale: 0.62, tiers: 3, lights: false }
  ];

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  class GlobeRenderer {
    constructor(canvas, sim) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.sim = sim;
      this.themeKey = 'aurora';
      this.width = 1280;
      this.height = 720;
      this.dpr = 1;
      this.layout = { cx: 640, cy: 320, r: 220, baseTop: 500, baseBottom: 600, keyX: 800, keyY: 550, keyR: 26 };

      this.hoveredWishId = null;
      this.shootingStar = null;
      this.nextShootingStar = 6 + Math.random() * 6;

      this.bgStars = this.createBackgroundStars(135);
      this.roomMotes = this.createRoomMotes(28);
      this.frostAngles = this.createFrostMotifs(26);
    }

    createBackgroundStars(count) {
      const stars = [];
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random(),
          y: Math.random() * 0.86,
          r: 0.6 + Math.random() * 1.5,
          phase: Math.random() * Math.PI * 2,
          speed: 0.8 + Math.random() * 1.9,
          bright: 0.35 + Math.random() * 0.65
        });
      }
      return stars;
    }

    createRoomMotes(count) {
      const motes = [];
      for (let i = 0; i < count; i++) {
        motes.push({
          x: Math.random(),
          y: Math.random(),
          r: 1.0 + Math.random() * 1.8,
          phase: Math.random() * Math.PI * 2,
          speed: 0.008 + Math.random() * 0.015,
          alpha: 0.14 + Math.random() * 0.24
        });
      }
      return motes;
    }

    createFrostMotifs(count) {
      const items = [];
      for (let i = 0; i < count; i++) {
        const isLower = i % 2 === 0;
        const a = isLower
          ? Math.PI * 0.25 + Math.random() * Math.PI * 0.5
          : -Math.PI * 0.82 + Math.random() * Math.PI * 0.64;
        items.push({ angle: a, len: 0.03 + Math.random() * 0.045, spread: 0.18 + Math.random() * 0.25 });
      }
      return items;
    }

    setTheme(key) {
      if (THEMES[key]) this.themeKey = key;
      return this.themeKey;
    }

    cycleTheme() {
      const idx = THEME_ORDER.indexOf(this.themeKey);
      this.themeKey = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
      return this.themeKey;
    }

    getTheme() {
      return THEMES[this.themeKey] || THEMES.aurora;
    }

    resize(cssWidth, cssHeight, dpr) {
      this.width = Math.max(320, cssWidth);
      this.height = Math.max(320, cssHeight);
      this.dpr = Math.min(2, Math.max(1, dpr || 1));

      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      this.computeLayout();
    }

    computeLayout() {
      const w = this.width;
      const h = this.height;
      // Reserve breathing room above for sky constellations and below for pedestal + floating dock
      const topReserve = Math.max(66, h * 0.11);
      const bottomReserve = Math.max(96, h * 0.145);
      const usableH = Math.max(220, h - topReserve - bottomReserve);

      // Radius fits both vertically (globe + pedestal = ~2.45 * r) and horizontally
      const maxRByH = usableH / 2.42;
      const maxRByW = Math.min(w * 0.36, 310);
      const r = Math.max(108, Math.min(maxRByH, maxRByW));

      const cx = w * 0.5;
      // Position globe center harmoniously so base clears bottom dock comfortably
      const totalObjH = r * 2.38;
      const topY = topReserve + (usableH - totalObjH) * 0.54;
      const cy = topY + r;

      const baseTop = cy + r * 0.72;
      const baseBottom = cy + r * 1.34;
      const baseMidY = (baseTop + baseBottom) * 0.54;
      const keyX = cx + r * 0.87;
      const keyY = baseMidY;
      const keyR = Math.max(22, r * 0.13);

      this.layout = { cx, cy, r, baseTop, baseBottom, keyX, keyY, keyR };
    }

    screenToGlobe(px, py) {
      const { cx, cy, r } = this.layout;
      return {
        x: (px - cx) / r,
        y: (py - cy) / r
      };
    }

    globeToScreen(nx, ny) {
      const { cx, cy, r } = this.layout;
      return {
        x: cx + nx * r,
        y: cy + ny * r
      };
    }

    isInsideGlobe(px, py) {
      const { cx, cy, r } = this.layout;
      return Math.hypot(px - cx, py - cy) <= r * 0.98;
    }

    hitTestCabin(nx, ny) {
      return nx >= -0.05 && nx <= 0.25 && ny >= 0.12 && ny <= 0.48;
    }

    hitTestLamppost(nx, ny) {
      return Math.hypot(nx - (-0.29), ny - 0.30) < 0.12;
    }

    hitTestSnowman(nx, ny) {
      return Math.hypot(nx - (-0.16), ny - (ns.getGroundY(-0.16) - 0.065)) < 0.085;
    }

    hitTestWindKey(px, py) {
      const { keyX, keyY, keyR } = this.layout;
      return Math.hypot(px - keyX, py - keyY) <= keyR * 1.35;
    }

    hitTestBase(px, py) {
      const { cx, r, baseTop, baseBottom } = this.layout;
      return Math.abs(px - cx) <= r * 0.78 && py >= baseTop && py <= baseBottom;
    }

    hitTestWishStar(px, py) {
      const hitDist = 22;
      let best = null;
      let bestD = hitDist;
      for (const w of this.sim.wishes) {
        const sx = w.x * this.width;
        const sy = w.y * this.height;
        const d = Math.hypot(px - sx, py - sy);
        if (d < bestD) {
          bestD = d;
          best = { wish: w, x: sx, y: sy };
        }
      }
      return best;
    }

    updateShootingStar(dt) {
      this.nextShootingStar -= dt;
      if (!this.shootingStar && this.nextShootingStar <= 0) {
        this.shootingStar = {
          x: Math.random() * this.width * 0.72 + this.width * 0.08,
          y: Math.random() * this.height * 0.22 + 24,
          vx: 260 + Math.random() * 140,
          vy: 95 + Math.random() * 65,
          life: 1.0
        };
        this.nextShootingStar = 9 + Math.random() * 11;
      }
      if (this.shootingStar) {
        this.shootingStar.x += this.shootingStar.vx * dt;
        this.shootingStar.y += this.shootingStar.vy * dt;
        this.shootingStar.life -= dt * 1.05;
        if (this.shootingStar.life <= 0) this.shootingStar = null;
      }
    }

    render(dt) {
      const ctx = this.ctx;
      const theme = this.getTheme();
      const t = this.sim.time;
      this.updateShootingStar(dt);

      ctx.save();
      this.drawSky(ctx, theme, t);
      this.drawAurora(ctx, theme, t);
      this.drawBackgroundStars(ctx, theme, t);
      this.drawCrescentMoon(ctx, theme, t);
      this.drawShootingStar(ctx);
      this.drawSleigh(ctx, t);
      this.drawWishConstellations(ctx, theme, t);
      this.drawAmbientHalo(ctx, theme);
      this.drawRoomMotes(ctx, t);

      // Pedestal shadow + brass base
      const shakePx = this.sim.shakeX * this.layout.r * 0.14;
      const shakeRot = this.sim.shakeRot * 0.09;

      ctx.save();
      ctx.translate(this.layout.cx + shakePx * 0.65, this.layout.cy);
      ctx.rotate(shakeRot * 0.55);
      ctx.translate(-this.layout.cx, -this.layout.cy);
      this.drawPedestal(ctx, theme, t);
      ctx.restore();

      // Crystal Snowglobe (slightly more responsive shake than pedestal)
      ctx.save();
      ctx.translate(this.layout.cx + shakePx, this.layout.cy);
      ctx.rotate(shakeRot);
      this.drawGlobeInterior(ctx, theme, t);
      this.drawGlassShell(ctx, theme, t);
      ctx.restore();

      // In-flight wish lanterns soaring from inside globe to sky constellation
      this.drawLaunchingWishes(ctx, t);

      // Golden musical notes drifting upward from the brass wind-up key
      this.drawNoteMotes(ctx);

      ctx.restore();
    }

    drawSky(ctx, theme) {
      const { width: w, height: h } = this;
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, theme.skyTop);
      grad.addColorStop(0.56, theme.skyMid);
      grad.addColorStop(1, theme.skyBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle horizon glow behind the observatory table
      const hGlow = ctx.createRadialGradient(w * 0.5, h * 0.88, 10, w * 0.5, h * 0.88, Math.max(w, h) * 0.58);
      hGlow.addColorStop(0, theme.horizonGlow);
      hGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hGlow;
      ctx.fillRect(0, 0, w, h);

      // Dark wooden observatory tabletop horizon
      const tableY = this.layout.baseBottom - this.layout.r * 0.08;
      const tGrad = ctx.createLinearGradient(0, tableY, 0, h);
      tGrad.addColorStop(0, 'rgba(10, 12, 22, 0.0)');
      tGrad.addColorStop(0.28, 'rgba(8, 9, 17, 0.52)');
      tGrad.addColorStop(1, 'rgba(4, 5, 10, 0.86)');
      ctx.fillStyle = tGrad;
      ctx.fillRect(0, tableY, w, h - tableY);
    }

    drawAurora(ctx, theme, t) {
      const { width: w, height: h } = this;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let b = 0; b < theme.aurora.length; b++) {
        const baseY = h * (0.16 + b * 0.085);
        const amp = h * (0.045 + b * 0.012);
        const ribbonH = h * (0.15 + b * 0.035);
        const speed = 0.22 + b * 0.07;

        ctx.beginPath();
        const steps = 28;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = u * w;
          const wave = Math.sin(u * 5.2 + t * speed + b * 1.9) * amp
            + Math.cos(u * 9.1 - t * speed * 0.7 + b) * (amp * 0.35);
          const y = baseY + wave;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        for (let i = steps; i >= 0; i--) {
          const u = i / steps;
          const x = u * w;
          const wave = Math.sin(u * 4.7 + t * speed * 0.85 + b * 1.3) * (amp * 0.8);
          ctx.lineTo(x, baseY + ribbonH + wave);
        }
        ctx.closePath();

        const g = ctx.createLinearGradient(0, baseY - amp, 0, baseY + ribbonH + amp);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.45, theme.aurora[b]);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fill();
      }
      ctx.restore();
    }

    drawBackgroundStars(ctx, theme, t) {
      const { width: w, height: h } = this;
      ctx.save();
      for (const s of this.bgStars) {
        const twinkle = 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
        const alpha = s.bright * twinkle;
        ctx.fillStyle = theme.starTint;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawShootingStar(ctx) {
      const ss = this.shootingStar;
      if (!ss) return;
      ctx.save();
      const tailLen = 95;
      const dx = ss.vx / Math.hypot(ss.vx, ss.vy);
      const dy = ss.vy / Math.hypot(ss.vx, ss.vy);
      const g = ctx.createLinearGradient(ss.x, ss.y, ss.x - dx * tailLen, ss.y - dy * tailLen);
      g.addColorStop(0, `rgba(255, 248, 224, ${ss.life * 0.9})`);
      g.addColorStop(1, 'rgba(255, 248, 224, 0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ss.x, ss.y);
      ctx.lineTo(ss.x - dx * tailLen, ss.y - dy * tailLen);
      ctx.stroke();
      ctx.restore();
    }

    drawWishConstellations(ctx, theme, t) {
      const wishes = this.sim.wishes;
      if (!wishes || wishes.length === 0) return;

      const { width: w, height: h } = this;
      // Draw delicate gossamer constellation lines connecting nearby wish stars
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 226, 162, 0.16)';
      ctx.lineWidth = 1;
      for (let i = 0; i < wishes.length; i++) {
        for (let j = i + 1; j < wishes.length; j++) {
          const a = wishes[i];
          const b = wishes[j];
          const ax = a.x * w;
          const ay = a.y * h;
          const bx = b.x * w;
          const by = b.y * h;
          const dist = Math.hypot(bx - ax, by - ay);
          if (dist < Math.min(w, h) * 0.42) {
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
      }

      // Draw each wish star flare
      for (let i = 0; i < wishes.length; i++) {
        const star = wishes[i];
        const x = star.x * w;
        const y = star.y * h;
        const isHover = this.hoveredWishId === star.id;
        const pulse = 0.84 + 0.16 * Math.sin(t * 2.1 + i * 1.7);
        const radius = (isHover ? 11.5 : 7.5) * (star.size || 1) * pulse;

        // Soft outer golden halo
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.8);
        glow.addColorStop(0, isHover ? 'rgba(255, 244, 200, 0.72)' : 'rgba(255, 226, 152, 0.42)');
        glow.addColorStop(0.5, 'rgba(255, 208, 128, 0.12)');
        glow.addColorStop(1, 'rgba(255, 208, 128, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, radius * 2.8, 0, Math.PI * 2);
        ctx.fill();

        // 4-point celestial diamond flare
        ctx.fillStyle = isHover ? '#ffffff' : '#fff3ce';
        ctx.beginPath();
        ctx.moveTo(x, y - radius);
        ctx.quadraticCurveTo(x + radius * 0.14, y - radius * 0.14, x + radius, y);
        ctx.quadraticCurveTo(x + radius * 0.14, y + radius * 0.14, x, y + radius);
        ctx.quadraticCurveTo(x - radius * 0.14, y + radius * 0.14, x - radius, y);
        ctx.quadraticCurveTo(x - radius * 0.14, y - radius * 0.14, x, y - radius);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    drawAmbientHalo(ctx, theme) {
      const { cx, cy, r } = this.layout;
      const halo = ctx.createRadialGradient(cx, cy, r * 0.65, cx, cy, r * 1.65);
      halo.addColorStop(0, this.sim.mode === 'zerog' ? 'rgba(104, 220, 255, 0.13)' : 'rgba(245, 206, 134, 0.12)');
      halo.addColorStop(0.55, 'rgba(60, 120, 160, 0.05)');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.65, 0, Math.PI * 2);
      ctx.fill();
    }

    drawRoomMotes(ctx, t) {
      const { width: w, height: h } = this;
      ctx.save();
      for (const m of this.roomMotes) {
        const y = ((m.y - t * m.speed) % 1 + 1) % 1;
        const x = m.x + Math.sin(t * 0.45 + m.phase) * 0.015;
        ctx.fillStyle = `rgba(255, 232, 186, ${m.alpha * (0.6 + 0.4 * Math.sin(t * 1.4 + m.phase))})`;
        ctx.beginPath();
        ctx.arc(x * w, y * h, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawPedestal(ctx, theme, t) {
      const { cx, cy, r, keyX, keyY } = this.layout;
      const baseTop = cy + r * 0.78;
      const baseH = r * 0.50;

      // Grounded table contact shadow
      const sh = ctx.createRadialGradient(cx, baseTop + baseH * 1.06, r * 0.1, cx, baseTop + baseH * 1.06, r * 1.05);
      sh.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
      sh.addColorStop(0.65, 'rgba(0, 0, 0, 0.30)');
      sh.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.ellipse(cx, baseTop + baseH * 1.06, r * 1.05, r * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Interactive brass wind-up key on right flank of pedestal
      ctx.save();
      ctx.translate(keyX, keyY);
      // Key stem
      const stemGrad = ctx.createLinearGradient(0, -5, 0, 5);
      stemGrad.addColorStop(0, '#f3d48e');
      stemGrad.addColorStop(0.5, '#b88635');
      stemGrad.addColorStop(1, '#6f4b18');
      ctx.fillStyle = stemGrad;
      ctx.fillRect(-r * 0.24, -r * 0.025, r * 0.24, r * 0.05);

      // Rotating wing bow (3D foreshortened illusion around horizontal axis)
      const squash = Math.cos(this.sim.windKeyAngle);
      const wingH = Math.max(0.18, Math.abs(squash)) * r * 0.11;
      const bowGrad = ctx.createLinearGradient(0, -wingH, 0, wingH);
      bowGrad.addColorStop(0, '#ffe9b5');
      bowGrad.addColorStop(0.45, '#d4a14c');
      bowGrad.addColorStop(1, '#7a5219');
      ctx.strokeStyle = bowGrad;
      ctx.lineWidth = Math.max(3, r * 0.024);

      ctx.beginPath();
      ctx.ellipse(r * 0.03, -wingH * 0.72, r * 0.065, wingH * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(r * 0.03, wingH * 0.72, r * 0.065, wingH * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Center brass pin
      ctx.fillStyle = '#f8dc98';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.032, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Stepped walnut pedestal body
      const bodyTopW = r * 1.18;
      const bodyBotW = r * 1.48;
      const walnutGrad = ctx.createLinearGradient(cx - bodyBotW * 0.5, baseTop, cx + bodyBotW * 0.5, baseTop);
      walnutGrad.addColorStop(0, '#190f0a');
      walnutGrad.addColorStop(0.24, '#472c1c');
      walnutGrad.addColorStop(0.5, '#5b3923');
      walnutGrad.addColorStop(0.78, '#362014');
      walnutGrad.addColorStop(1, '#140c08');

      ctx.beginPath();
      ctx.moveTo(cx - bodyTopW * 0.5, baseTop);
      ctx.bezierCurveTo(
        cx - bodyTopW * 0.54, baseTop + baseH * 0.48,
        cx - bodyBotW * 0.5, baseTop + baseH * 0.65,
        cx - bodyBotW * 0.5, baseTop + baseH
      );
      ctx.quadraticCurveTo(cx, baseTop + baseH * 1.14, cx + bodyBotW * 0.5, baseTop + baseH);
      ctx.bezierCurveTo(
        cx + bodyBotW * 0.5, baseTop + baseH * 0.65,
        cx + bodyTopW * 0.54, baseTop + baseH * 0.48,
        cx + bodyTopW * 0.5, baseTop
      );
      ctx.closePath();
      ctx.fillStyle = walnutGrad;
      ctx.fill();

      // Antique brass top collar ring
      const collarGrad = ctx.createLinearGradient(cx - bodyTopW * 0.52, baseTop, cx + bodyTopW * 0.52, baseTop);
      collarGrad.addColorStop(0, '#6e4c19');
      collarGrad.addColorStop(0.25, '#f1cf82');
      collarGrad.addColorStop(0.52, '#c8953e');
      collarGrad.addColorStop(0.78, '#f6db9c');
      collarGrad.addColorStop(1, '#5e3f14');

      ctx.fillStyle = collarGrad;
      ctx.beginPath();
      ctx.ellipse(cx, baseTop + r * 0.02, bodyTopW * 0.52, r * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle inner brass bezel lip
      ctx.fillStyle = 'rgba(22, 14, 10, 0.55)';
      ctx.beginPath();
      ctx.ellipse(cx, baseTop + r * 0.005, bodyTopW * 0.47, r * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();

      // Lower brass trim band
      ctx.strokeStyle = collarGrad;
      ctx.lineWidth = Math.max(2, r * 0.022);
      ctx.beginPath();
      ctx.moveTo(cx - bodyBotW * 0.47, baseTop + baseH * 0.89);
      ctx.quadraticCurveTo(cx, baseTop + baseH * 1.01, cx + bodyBotW * 0.47, baseTop + baseH * 0.89);
      ctx.stroke();

      // Engraved brass nameplate
      const pw = r * 0.72;
      const ph = r * 0.145;
      const px = cx - pw * 0.5;
      const py = baseTop + baseH * 0.42;
      const plateGrad = ctx.createLinearGradient(px, py, px + pw, py + ph);
      plateGrad.addColorStop(0, '#c69340');
      plateGrad.addColorStop(0.42, '#f5db9c');
      plateGrad.addColorStop(0.68, '#d4a34f');
      plateGrad.addColorStop(1, '#9b6e26');

      drawRoundedRect(ctx, px, py, pw, ph, Math.max(4, r * 0.02));
      ctx.fillStyle = plateGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(54, 34, 12, 0.65)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Plate rivets
      ctx.fillStyle = '#5c3c13';
      ctx.beginPath();
      ctx.arc(px + ph * 0.36, py + ph * 0.5, Math.max(1.2, r * 0.009), 0, Math.PI * 2);
      ctx.arc(px + pw - ph * 0.36, py + ph * 0.5, Math.max(1.2, r * 0.009), 0, Math.PI * 2);
      ctx.fill();

      // Plate text
      ctx.fillStyle = '#2d1c08';
      ctx.font = `600 ${Math.max(8, Math.round(r * 0.05))}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ANTIGRAVITY · XMAS 2026', cx, py + ph * 0.52);

      // Glowing gravity-mode jewel cleanly below the engraved brass plate
      const jColor = MODE_JEWEL_COLORS[this.sim.mode] || '#6ce8ff';
      const jx = cx;
      const jy = baseTop + baseH * 0.72;
      const jr = Math.max(3.8, r * 0.025);
      const jPulse = 0.8 + 0.2 * Math.sin(t * 3.0);

      // Inset dark-brass bezel ring
      ctx.fillStyle = '#33200f';
      ctx.beginPath();
      ctx.arc(jx, jy, jr * 1.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d4a34f';
      ctx.lineWidth = Math.max(1.2, r * 0.008);
      ctx.stroke();

      const jGlow = ctx.createRadialGradient(jx, jy, 0, jx, jy, jr * 4.4);
      jGlow.addColorStop(0, jColor);
      jGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.globalAlpha = 0.58 * jPulse;
      ctx.fillStyle = jGlow;
      ctx.beginPath();
      ctx.arc(jx, jy, jr * 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = jColor;
      ctx.beginPath();
      ctx.arc(jx, jy, jr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.arc(jx - jr * 0.3, jy - jr * 0.3, jr * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    drawGlobeInterior(ctx, theme, t) {
      const r = this.layout.r;

      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.965, 0, Math.PI * 2);
      ctx.clip();

      // Inner globe atmospheric backdrop
      const bg = ctx.createRadialGradient(-r * 0.18, -r * 0.32, r * 0.08, 0, 0, r * 1.05);
      bg.addColorStop(0, theme.globeBottom);
      bg.addColorStop(0.55, theme.globeMid);
      bg.addColorStop(1, theme.globeTop);
      ctx.fillStyle = bg;
      ctx.fillRect(-r, -r, r * 2, r * 2);

      // Soft inner aurora dome reflection
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const innerAur = ctx.createRadialGradient(0, -r * 0.55, r * 0.05, 0, -r * 0.45, r * 0.72);
      innerAur.addColorStop(0, theme.aurora[0]);
      innerAur.addColorStop(0.55, theme.aurora[1]);
      innerAur.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = innerAur;
      ctx.beginPath();
      ctx.arc(0, -r * 0.45, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Subtle inner twinkling stars in upper half of globe
      ctx.fillStyle = 'rgba(255, 250, 232, 0.75)';
      for (let i = 0; i < 22; i++) {
        const a = (i * 2.39996) % (Math.PI * 2);
        const dist = 0.28 + (i % 7) * 0.09;
        const sx = Math.cos(a) * dist * r;
        const sy = Math.sin(a) * dist * r * 0.65 - r * 0.25;
        if (sy > r * 0.18) continue;
        const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.2 + i));
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.8, r * 0.0055), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Distant misty mountain ridges
      this.drawDistantRidges(ctx, theme, r);

      // Back-layer snowflakes (z < 0)
      this.drawFlakes(ctx, r, true);

      // Background spruce silhouettes
      for (const tree of PINE_TREES) {
        this.drawPineTree(ctx, theme, tree, r, t);
      }

      // Chimney smoke wisps
      this.drawSmoke(ctx, r);

      // Cozy A-frame winter cabin, lamppost & miniature snowman
      this.drawCabin(ctx, r, t);
      this.drawLamppost(ctx, r, t);
      this.drawSnowman(ctx, r, t);

      // Curved snow-draped foreground hill
      this.drawForegroundSnow(ctx, theme, r);

      // Ornaments (baubles, stars, lanterns, gifts, ice crystals)
      this.drawOrnaments(ctx, r, t);

      // Foreground snowflakes (z >= 0)
      this.drawFlakes(ctx, r, false);

      // Ripples, sparks, and levitation well beam
      this.drawRipples(ctx, r);
      this.drawSparks(ctx, r);
      this.drawLevitationWell(ctx, r, t);

      ctx.restore();
    }

    drawDistantRidges(ctx, theme, r) {
      // Far mountain ridge
      ctx.fillStyle = theme.ridgeFar;
      ctx.beginPath();
      ctx.moveTo(-r, r * 0.45);
      ctx.lineTo(-r * 0.72, r * 0.08);
      ctx.lineTo(-r * 0.42, r * 0.26);
      ctx.lineTo(-r * 0.08, -r * 0.02);
      ctx.lineTo(r * 0.26, r * 0.24);
      ctx.lineTo(r * 0.56, r * 0.04);
      ctx.lineTo(r, r * 0.42);
      ctx.lineTo(r, r);
      ctx.lineTo(-r, r);
      ctx.closePath();
      ctx.fill();

      // Subtle snow highlights on far peaks
      ctx.fillStyle = 'rgba(235, 246, 255, 0.16)';
      ctx.beginPath();
      ctx.moveTo(-r * 0.08, -r * 0.02);
      ctx.lineTo(r * 0.06, r * 0.12);
      ctx.lineTo(-r * 0.06, r * 0.10);
      ctx.lineTo(-r * 0.22, r * 0.16);
      ctx.closePath();
      ctx.fill();

      // Midground snow bank
      ctx.fillStyle = theme.ridgeMid;
      ctx.beginPath();
      ctx.moveTo(-r, r * 0.42);
      ctx.quadraticCurveTo(-r * 0.35, r * 0.28, 0, r * 0.37);
      ctx.quadraticCurveTo(r * 0.42, r * 0.24, r, r * 0.44);
      ctx.lineTo(r, r);
      ctx.lineTo(-r, r);
      ctx.closePath();
      ctx.fill();
    }

    drawPineTree(ctx, theme, tree, r, t) {
      const groundY = ns.getGroundY(tree.x);
      const bx = tree.x * r;
      const by = (groundY + 0.03) * r;
      const scale = tree.baseScale * r * 0.22;
      const sway = this.sim.treeSway * 0.09 * tree.baseScale;

      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(sway);

      // Trunk
      ctx.fillStyle = '#3b2416';
      ctx.fillRect(-scale * 0.1, -scale * 0.18, scale * 0.2, scale * 0.28);

      // Tiered snowy spruce boughs
      for (let i = 0; i < tree.tiers; i++) {
        const tierRatio = i / Math.max(1, tree.tiers - 1);
        const tierY = -scale * (0.28 + i * 0.38);
        const tierW = scale * (0.95 - tierRatio * 0.42);
        const tierH = scale * (0.68 - tierRatio * 0.1);

        ctx.fillStyle = i % 2 === 0 ? theme.pineDark : theme.pineMid;
        ctx.beginPath();
        ctx.moveTo(0, tierY - tierH);
        ctx.lineTo(-tierW, tierY);
        ctx.quadraticCurveTo(0, tierY + tierH * 0.14, tierW, tierY);
        ctx.closePath();
        ctx.fill();

        // Crisp moonlit snow cap on bough edge
        ctx.fillStyle = theme.snowTop;
        ctx.globalAlpha = 0.82;
        ctx.beginPath();
        ctx.moveTo(0, tierY - tierH);
        ctx.lineTo(-tierW * 0.62, tierY - tierH * 0.36);
        ctx.quadraticCurveTo(0, tierY - tierH * 0.22, tierW * 0.62, tierY - tierH * 0.36);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;

        // Soft twinkling fairy lights
        if (tree.lights && i < tree.tiers - 1) {
          const lightColors = ['#ffd978', '#ff8e8e', '#94f2ff', '#ffeec2'];
          const lx = Math.sin(i * 2.1 + tree.x * 10) * tierW * 0.48;
          const ly = tierY - tierH * 0.18;
          const pulse = 0.55 + 0.45 * Math.sin(t * 2.6 + i * 1.4 + tree.x * 8);
          ctx.fillStyle = lightColors[(i + Math.abs(Math.round(tree.x * 10))) % lightColors.length];
          ctx.globalAlpha = pulse;
          ctx.beginPath();
          ctx.arc(lx, ly, Math.max(1.5, scale * 0.055), 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
      ctx.restore();
    }

    drawCabin(ctx, r, t) {
      const cx = 0.09 * r;
      const baseY = ns.getGroundY(0.09) * r + r * 0.025;
      const w = r * 0.26;
      const h = r * 0.185;
      const hearth = 1 + this.sim.hearthBoost * 0.9;
      const flicker = 0.92 + 0.08 * Math.sin(t * 8.5) * Math.cos(t * 3.1);

      ctx.save();
      ctx.translate(cx, baseY);

      // Warm ambient spill onto the snow around cabin
      const spill = ctx.createRadialGradient(0, -h * 0.3, r * 0.02, 0, -h * 0.1, r * 0.28 * hearth);
      spill.addColorStop(0, `rgba(255, 192, 92, ${Math.min(0.45, 0.26 * hearth * flicker)})`);
      spill.addColorStop(1, 'rgba(255, 160, 60, 0)');
      ctx.fillStyle = spill;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.28 * hearth, r * 0.13 * hearth, 0, 0, Math.PI * 2);
      ctx.fill();

      // Stone chimney
      ctx.fillStyle = '#5e5b63';
      ctx.fillRect(w * 0.18, -h * 1.62, w * 0.2, h * 0.72);
      ctx.fillStyle = '#eef6ff';
      ctx.beginPath();
      ctx.ellipse(w * 0.28, -h * 1.62, w * 0.125, h * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();

      // Timber cabin body
      ctx.fillStyle = '#5d3924';
      ctx.fillRect(-w * 0.5, -h, w, h);

      // Subtle horizontal log shading
      ctx.strokeStyle = 'rgba(28, 15, 8, 0.35)';
      ctx.lineWidth = Math.max(1, r * 0.004);
      for (let i = 1; i <= 5; i++) {
        const ly = -h + (h / 6) * i;
        ctx.beginPath();
        ctx.moveTo(-w * 0.5, ly);
        ctx.lineTo(w * 0.5, ly);
        ctx.stroke();
      }

      // Cozy timber door + tiny festive wreath
      ctx.fillStyle = '#381e12';
      drawRoundedRect(ctx, -w * 0.1, -h * 0.62, w * 0.2, h * 0.62, r * 0.01);
      ctx.fill();
      // Wreath
      ctx.strokeStyle = '#2d8259';
      ctx.lineWidth = Math.max(1.8, r * 0.01);
      ctx.beginPath();
      ctx.arc(0, -h * 0.40, w * 0.055, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#e04f4f';
      ctx.beginPath();
      ctx.arc(0, -h * 0.455, Math.max(1.2, r * 0.007), 0, Math.PI * 2);
      ctx.fill();

      // Glowing multi-pane cabin windows
      const winColor = this.sim.hearthBoost > 0.15 ? '#ffe79e' : '#ffcf78';
      const windows = [
        { x: -w * 0.38, y: -h * 0.62, ww: w * 0.2, wh: h * 0.32 },
        { x: w * 0.18, y: -h * 0.62, ww: w * 0.2, wh: h * 0.32 }
      ];
      for (const win of windows) {
        ctx.fillStyle = winColor;
        ctx.globalAlpha = Math.min(1, 0.9 * flicker + this.sim.hearthBoost * 0.2);
        ctx.fillRect(win.x, win.y, win.ww, win.wh);
        ctx.globalAlpha = 1;

        ctx.strokeStyle = '#3c2112';
        ctx.lineWidth = Math.max(1.2, r * 0.006);
        ctx.strokeRect(win.x, win.y, win.ww, win.wh);
        ctx.beginPath();
        ctx.moveTo(win.x + win.ww * 0.5, win.y);
        ctx.lineTo(win.x + win.ww * 0.5, win.y + win.wh);
        ctx.moveTo(win.x, win.y + win.wh * 0.5);
        ctx.lineTo(win.x + win.ww, win.y + win.wh * 0.5);
        ctx.stroke();
      }

      // Steep A-frame roof
      ctx.fillStyle = '#3a2217';
      ctx.beginPath();
      ctx.moveTo(-w * 0.68, -h * 0.92);
      ctx.lineTo(0, -h * 1.72);
      ctx.lineTo(w * 0.68, -h * 0.92);
      ctx.closePath();
      ctx.fill();

      // Thick snowy roof blanket
      ctx.fillStyle = '#f2f8ff';
      ctx.beginPath();
      ctx.moveTo(-w * 0.72, -h * 0.92);
      ctx.quadraticCurveTo(-w * 0.34, -h * 1.38, 0, -h * 1.78);
      ctx.quadraticCurveTo(w * 0.34, -h * 1.38, w * 0.72, -h * 0.92);
      ctx.quadraticCurveTo(w * 0.48, -h * 0.80, w * 0.32, -h * 0.96);
      ctx.lineTo(0, -h * 1.48);
      ctx.lineTo(-w * 0.32, -h * 0.96);
      ctx.quadraticCurveTo(-w * 0.48, -h * 0.80, -w * 0.72, -h * 0.92);
      ctx.closePath();
      ctx.fill();

      // Tiny golden attic window
      ctx.fillStyle = winColor;
      ctx.beginPath();
      ctx.arc(0, -h * 1.24, w * 0.075, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#381e12';
      ctx.lineWidth = Math.max(1, r * 0.005);
      ctx.stroke();

      // Tiny glowing star above gable
      const starR = r * 0.022;
      ctx.fillStyle = '#ffe59c';
      ctx.beginPath();
      ctx.arc(0, -h * 1.88, starR * (0.85 + 0.15 * Math.sin(t * 3.1)), 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    drawLamppost(ctx, r, t) {
      const lx = -0.29 * r;
      const baseY = ns.getGroundY(-0.29) * r + r * 0.02;
      const topY = baseY - r * 0.22;
      const pal = LAMP_PALETTES[this.sim.lampMode % LAMP_PALETTES.length];
      const pulse = 0.92 + 0.08 * Math.sin(t * 3.2);

      ctx.save();
      // Volumetric translucent light cone onto the snowdrift
      const cone = ctx.createLinearGradient(lx, topY, lx, baseY + r * 0.04);
      cone.addColorStop(0, pal.cone);
      cone.addColorStop(1, 'rgba(255, 220, 140, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(lx - r * 0.015, topY + r * 0.01);
      ctx.lineTo(lx - r * 0.125, baseY + r * 0.03);
      ctx.lineTo(lx + r * 0.125, baseY + r * 0.03);
      ctx.lineTo(lx + r * 0.015, topY + r * 0.01);
      ctx.closePath();
      ctx.fill();

      // Iron post
      ctx.strokeStyle = '#252834';
      ctx.lineWidth = Math.max(2.5, r * 0.014);
      ctx.beginPath();
      ctx.moveTo(lx, baseY);
      ctx.lineTo(lx, topY);
      ctx.stroke();

      // Lantern halo
      const halo = ctx.createRadialGradient(lx, topY, 0, lx, topY, r * 0.11 * pulse);
      halo.addColorStop(0, pal.glow);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lx, topY, r * 0.11 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Lantern glass bulb & cap
      ctx.fillStyle = pal.core;
      ctx.beginPath();
      ctx.arc(lx, topY, r * 0.022, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1f222d';
      ctx.beginPath();
      ctx.moveTo(lx - r * 0.03, topY - r * 0.014);
      ctx.lineTo(lx, topY - r * 0.045);
      ctx.lineTo(lx + r * 0.03, topY - r * 0.014);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    drawForegroundSnow(ctx, theme, r) {
      const snowGrad = ctx.createLinearGradient(0, r * 0.36, 0, r * 1.0);
      snowGrad.addColorStop(0, theme.snowTop);
      snowGrad.addColorStop(0.42, theme.snowMid);
      snowGrad.addColorStop(1, theme.snowDeep);

      ctx.fillStyle = snowGrad;
      ctx.beginPath();
      const steps = 40;
      for (let i = 0; i <= steps; i++) {
        const nx = -1 + (i / steps) * 2;
        const ny = ns.getGroundY(nx);
        if (i === 0) ctx.moveTo(nx * r, ny * r);
        else ctx.lineTo(nx * r, ny * r);
      }
      ctx.lineTo(r, r);
      ctx.lineTo(-r, r);
      ctx.closePath();
      ctx.fill();

      // Crisp moonlit rim line along the snow crest
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = Math.max(1.5, r * 0.008);
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const nx = -1 + (i / steps) * 2;
        const ny = ns.getGroundY(nx);
        if (i === 0) ctx.moveTo(nx * r, ny * r);
        else ctx.lineTo(nx * r, ny * r);
      }
      ctx.stroke();
    }

    drawSmoke(ctx, r) {
      ctx.save();
      for (const s of this.sim.smoke) {
        const sx = s.x * r;
        const sy = s.y * r;
        const sr = s.r * r;
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
        g.addColorStop(0, `rgba(235, 240, 250, ${s.life * 0.34})`);
        g.addColorStop(1, 'rgba(235, 240, 250, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawOrnaments(ctx, r, t) {
      for (const o of this.sim.ornaments) {
        const x = o.x * r;
        const y = o.y * r;
        const sz = o.r * r * Math.min(1, o.age * 4.5 + 0.35);

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(o.rot);

        if (o.type === 'bauble') {
          // Tiny soft glow halo
          const halo = ctx.createRadialGradient(0, 0, sz * 0.2, 0, 0, sz * 1.9);
          halo.addColorStop(0, 'rgba(255, 240, 200, 0.18)');
          halo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, 0, sz * 1.9, 0, Math.PI * 2);
          ctx.fill();

          // Glossy glass sphere
          const g = ctx.createRadialGradient(-sz * 0.32, -sz * 0.32, sz * 0.12, 0, 0, sz);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.28, o.color);
          g.addColorStop(1, '#191423');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, sz, 0, Math.PI * 2);
          ctx.fill();

          // Decorative accent ribbon band
          ctx.strokeStyle = o.accent;
          ctx.globalAlpha = 0.65;
          ctx.lineWidth = Math.max(1, sz * 0.14);
          ctx.beginPath();
          ctx.arc(0, 0, sz * 0.92, 0.2, Math.PI - 0.2);
          ctx.stroke();
          ctx.globalAlpha = 1;

          // Gold ornament cap & hook loop
          ctx.fillStyle = '#efd086';
          ctx.fillRect(-sz * 0.28, -sz * 1.18, sz * 0.56, sz * 0.28);
          ctx.strokeStyle = '#ffe9b2';
          ctx.lineWidth = Math.max(1, sz * 0.1);
          ctx.beginPath();
          ctx.arc(0, -sz * 1.32, sz * 0.18, 0, Math.PI * 2);
          ctx.stroke();
        } else if (o.type === 'star') {
          const pulse = 0.9 + 0.14 * Math.sin(t * 3.0 + o.pulsePhase);
          const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, sz * 2.2 * pulse);
          halo.addColorStop(0, 'rgba(255, 224, 128, 0.45)');
          halo.addColorStop(1, 'rgba(255, 224, 128, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, 0, sz * 2.2 * pulse, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = o.color;
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const ang = (k * Math.PI) / 5 - Math.PI / 2;
            const rad = k % 2 === 0 ? sz * 1.12 : sz * 0.46;
            if (k === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
            else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          }
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = o.accent;
          ctx.lineWidth = Math.max(1, sz * 0.1);
          ctx.stroke();
        } else if (o.type === 'gift') {
          const s = sz * 1.55;
          drawRoundedRect(ctx, -s * 0.5, -s * 0.46, s, s * 0.92, s * 0.12);
          ctx.fillStyle = o.color;
          ctx.fill();
          // Ribbon cross
          ctx.fillStyle = o.accent;
          ctx.fillRect(-s * 0.11, -s * 0.46, s * 0.22, s * 0.92);
          ctx.fillRect(-s * 0.5, -s * 0.1, s, s * 0.2);
          // Bow loops
          ctx.strokeStyle = o.accent;
          ctx.lineWidth = Math.max(1.5, s * 0.11);
          ctx.beginPath();
          ctx.ellipse(-s * 0.18, -s * 0.55, s * 0.16, s * 0.1, -0.35, 0, Math.PI * 2);
          ctx.ellipse(s * 0.18, -s * 0.55, s * 0.16, s * 0.1, 0.35, 0, Math.PI * 2);
          ctx.stroke();
        } else if (o.type === 'lantern') {
          const pulse = 0.88 + 0.12 * Math.sin(t * 4.2 + o.pulsePhase);
          const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, sz * 2.4 * pulse);
          halo.addColorStop(0, 'rgba(255, 198, 108, 0.52)');
          halo.addColorStop(1, 'rgba(255, 170, 70, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, 0, sz * 2.4 * pulse, 0, Math.PI * 2);
          ctx.fill();

          drawRoundedRect(ctx, -sz * 0.56, -sz * 0.72, sz * 1.12, sz * 1.44, sz * 0.35);
          ctx.fillStyle = '#ffe6a6';
          ctx.fill();
          ctx.fillStyle = '#6c441e';
          ctx.fillRect(-sz * 0.42, -sz * 0.88, sz * 0.84, sz * 0.2);
          ctx.fillRect(-sz * 0.38, sz * 0.68, sz * 0.76, sz * 0.18);
        } else if (o.type === 'crystal') {
          ctx.fillStyle = o.color;
          ctx.globalAlpha = 0.88;
          ctx.beginPath();
          ctx.moveTo(0, -sz * 1.25);
          ctx.lineTo(sz * 0.72, 0);
          ctx.lineTo(0, sz * 1.25);
          ctx.lineTo(-sz * 0.72, 0);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = o.accent;
          ctx.lineWidth = Math.max(1.1, sz * 0.12);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        ctx.restore();
      }
    }

    drawFlakes(ctx, r, isBack) {
      ctx.save();
      for (const f of this.sim.flakes) {
        if (isBack ? f.z >= 0 : f.z < 0) continue;
        const x = f.x * r;
        const y = f.y * r;
        const s = f.size * r;
        ctx.globalAlpha = f.alpha * (isBack ? 0.68 : 0.96);

        if (f.kind === 'crystal' && s >= 2.8) {
          // Drawn 6-point crystal geometry (zero shadowBlur for crisp 60 FPS)
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(f.spin);
          ctx.strokeStyle = '#eef8ff';
          ctx.lineWidth = Math.max(0.85, s * 0.18);
          ctx.beginPath();
          for (let a = 0; a < 3; a++) {
            const ang = (a * Math.PI) / 3;
            const cx = Math.cos(ang) * s;
            const cy = Math.sin(ang) * s;
            ctx.moveTo(-cx, -cy);
            ctx.lineTo(cx, cy);
          }
          ctx.stroke();
          ctx.restore();
        } else if (f.kind === 'sparkle') {
          ctx.fillStyle = '#fff5d4';
          ctx.beginPath();
          ctx.arc(x, y, Math.max(1.1, s * 0.65), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#f2f9ff';
          ctx.beginPath();
          ctx.arc(x, y, Math.max(1.2, s * 0.68), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    drawRipples(ctx, r) {
      ctx.save();
      for (const rp of this.sim.ripples) {
        ctx.strokeStyle = rp.color;
        ctx.globalAlpha = Math.max(0, rp.alpha);
        ctx.lineWidth = Math.max(1.2, r * 0.008);
        ctx.beginPath();
        ctx.arc(rp.x * r, rp.y * r, rp.r * r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawSparks(ctx, r) {
      ctx.save();
      for (const sp of this.sim.sparks) {
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = Math.max(0, sp.life);
        ctx.beginPath();
        ctx.arc(sp.x * r, sp.y * r, Math.max(1.2, sp.size * r), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawLevitationWell(ctx, r, t) {
      const p = this.sim.pointer;
      if (!p.well || !p.active) return;

      const wx = p.x * r;
      const wy = p.y * r;
      const wr = r * 0.24;

      ctx.save();
      const glow = ctx.createRadialGradient(wx, wy, 0, wx, wy, wr * 1.4);
      glow.addColorStop(0, 'rgba(156, 238, 255, 0.36)');
      glow.addColorStop(0.55, 'rgba(255, 224, 152, 0.14)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(wx, wy, wr * 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Rotating orbital guide arcs
      ctx.strokeStyle = 'rgba(218, 248, 255, 0.55)';
      ctx.lineWidth = Math.max(1.2, r * 0.007);
      ctx.beginPath();
      ctx.arc(wx, wy, wr * 0.55, t * 2.5, t * 2.5 + Math.PI * 1.2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 232, 168, 0.45)';
      ctx.beginPath();
      ctx.arc(wx, wy, wr * 0.86, -t * 1.9, -t * 1.9 + Math.PI * 0.9);
      ctx.stroke();
      ctx.restore();
    }

    drawGlassShell(ctx, theme, t) {
      const r = this.layout.r;

      // Delicate inner frost filigree near the glass edge
      ctx.save();
      ctx.strokeStyle = 'rgba(232, 248, 255, 0.14)';
      ctx.lineWidth = Math.max(1, r * 0.005);
      for (const fm of this.frostAngles) {
        const x1 = Math.cos(fm.angle) * r * 0.955;
        const y1 = Math.sin(fm.angle) * r * 0.955;
        const x2 = Math.cos(fm.angle) * r * (0.955 - fm.len);
        const y2 = Math.sin(fm.angle) * r * (0.955 - fm.len);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();

      // Subtle inner vignette rim to suggest thick blown crystal
      const rimGrad = ctx.createRadialGradient(0, 0, r * 0.78, 0, 0, r);
      rimGrad.addColorStop(0, 'rgba(255,255,255,0)');
      rimGrad.addColorStop(0.75, 'rgba(186, 224, 255, 0.07)');
      rimGrad.addColorStop(0.95, 'rgba(235, 248, 255, 0.28)');
      rimGrad.addColorStop(1, 'rgba(255, 255, 255, 0.46)');
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Upper-left crisp curved specular crescent highlight
      ctx.save();
      ctx.rotate(-0.62);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = Math.max(3.5, r * 0.042);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.855, -Math.PI * 0.72, -Math.PI * 0.28);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = Math.max(1.8, r * 0.015);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.80, -Math.PI * 0.65, -Math.PI * 0.48);
      ctx.stroke();
      ctx.restore();

      // Lower-right warm brass bounce highlight
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 212, 138, 0.26)';
      ctx.lineWidth = Math.max(2, r * 0.022);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.90, Math.PI * 0.14, Math.PI * 0.36);
      ctx.stroke();
      ctx.restore();

      // Fine crisp outer glass contour
      ctx.strokeStyle = 'rgba(232, 245, 255, 0.36)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawLaunchingWishes(ctx, t) {
      for (const lw of this.sim.launchingWishes) {
        const u = Math.min(1, lw.progress);
        // Smooth ease-in-out curve
        const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;

        const start = this.globeToScreen(lw.startGlobeX, lw.startGlobeY);
        const endX = lw.wish.x * this.width;
        const endY = lw.wish.y * this.height;
        const ctrlX = (start.x + endX) * 0.5 + lw.arcSide * Math.min(180, this.width * 0.14);
        const ctrlY = Math.min(start.y, endY) - 110;

        // Quadratic Bezier position
        const inv = 1 - ease;
        const x = inv * inv * start.x + 2 * inv * ease * ctrlX + ease * ease * endX;
        const y = inv * inv * start.y + 2 * inv * ease * ctrlY + ease * ease * endY;

        lw.trail.push({ x, y });
        if (lw.trail.length > 26) lw.trail.shift();

        ctx.save();
        // Glowing stardust ribbon trail
        for (let i = 1; i < lw.trail.length; i++) {
          const frac = i / lw.trail.length;
          ctx.strokeStyle = `rgba(255, 228, 158, ${frac * 0.65})`;
          ctx.lineWidth = 1 + frac * 3.5;
          ctx.beginPath();
          ctx.moveTo(lw.trail[i - 1].x, lw.trail[i - 1].y);
          ctx.lineTo(lw.trail[i].x, lw.trail[i].y);
          ctx.stroke();
        }

        // Wish lantern core flare
        const r = 11 + Math.sin(t * 10) * 2;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.8);
        g.addColorStop(0, 'rgba(255, 252, 232, 0.98)');
        g.addColorStop(0.4, 'rgba(255, 212, 120, 0.55)');
        g.addColorStop(1, 'rgba(255, 190, 90, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r * 2.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fff9e6';
        ctx.beginPath();
        ctx.arc(x, y, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawCrescentMoon(ctx, theme, t) {
      const mx = this.width * 0.87;
      const my = this.height * 0.16;
      const mr = Math.max(18, Math.min(30, this.width * 0.022));
      const pulse = 0.94 + 0.06 * Math.sin(t * 0.8);

      ctx.save();
      // Soft atmospheric lunar halo
      const halo = ctx.createRadialGradient(mx, my, mr * 0.3, mx, my, mr * 4.4 * pulse);
      halo.addColorStop(0, theme.starTint === '#ffe8d4' ? 'rgba(255, 226, 192, 0.24)' : 'rgba(218, 240, 255, 0.22)');
      halo.addColorStop(0.5, 'rgba(180, 212, 242, 0.06)');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(mx, my, mr * 4.4 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Flawless transparent backlit crescent using an offscreen cutout canvas
      const cSize = Math.ceil(mr * 3);
      if (!this._moonCanvas || this._moonCanvas.width !== cSize) {
        const mc = document.createElement('canvas');
        mc.width = cSize;
        mc.height = cSize;
        this._moonCanvas = mc;
      }
      const mc = this._moonCanvas;
      const mctx = mc.getContext('2d');
      mctx.clearRect(0, 0, cSize, cSize);
      const mid = cSize * 0.5;
      mctx.globalCompositeOperation = 'source-over';
      mctx.fillStyle = theme.starTint === '#ffe8d4' ? '#fff0da' : '#f4f8ff';
      mctx.beginPath();
      mctx.arc(mid, mid, mr, 0, Math.PI * 2);
      mctx.fill();
      mctx.globalCompositeOperation = 'destination-out';
      mctx.beginPath();
      mctx.arc(mid - mr * 0.38, mid - mr * 0.18, mr * 0.88, 0, Math.PI * 2);
      mctx.fill();
      mctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(mc, mx - mid, my - mid);
      ctx.restore();
    }

    drawSleigh(ctx, t) {
      const sl = this.sim.sleigh;
      if (!sl || !sl.active) return;

      const u = Math.max(0, Math.min(1, sl.progress));
      const pad = 110;
      const x = sl.dir > 0
        ? -pad + u * (this.width + pad * 2)
        : this.width + pad - u * (this.width + pad * 2);
      const y = sl.y * this.height + Math.sin(u * Math.PI * 2.2) * 18;

      sl.trail.push({ x, y });
      if (sl.trail.length > 34) sl.trail.shift();

      ctx.save();
      // Shimmering golden stardust ribbon trail
      for (let i = 1; i < sl.trail.length; i++) {
        const frac = i / sl.trail.length;
        ctx.strokeStyle = `rgba(255, 224, 152, ${frac * 0.42})`;
        ctx.lineWidth = 0.8 + frac * 2.2;
        ctx.beginPath();
        ctx.moveTo(sl.trail[i - 1].x, sl.trail[i - 1].y);
        ctx.lineTo(sl.trail[i].x, sl.trail[i].y);
        ctx.stroke();
      }

      ctx.translate(x, y);
      if (sl.dir < 0) ctx.scale(-1, 1);

      // Reins connecting sleigh to reindeer
      ctx.strokeStyle = 'rgba(255, 226, 158, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(8, -2);
      ctx.lineTo(54, -5);
      ctx.stroke();

      // Silhouette color with subtle warm rim
      ctx.fillStyle = '#ffe9b8';
      ctx.strokeStyle = '#ffe9b8';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';

      // Sleigh runners & body
      ctx.beginPath();
      ctx.moveTo(-18, 6);
      ctx.lineTo(8, 6);
      ctx.quadraticCurveTo(14, 6, 15, 1);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-14, 3);
      ctx.lineTo(-14, -4);
      ctx.lineTo(-6, -4);
      ctx.lineTo(-4, 0);
      ctx.lineTo(8, 0);
      ctx.quadraticCurveTo(11, -3, 12, -5);
      ctx.lineTo(10, 3);
      ctx.closePath();
      ctx.fill();

      // Tiny Santa hat silhouette
      ctx.beginPath();
      ctx.arc(-6, -7, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // 3 leaping reindeer silhouettes
      for (let i = 0; i < 3; i++) {
        const rx = 24 + i * 16;
        const bob = Math.sin(t * 7.2 + i * 1.4) * 2.4;
        ctx.save();
        ctx.translate(rx, bob - 2);
        // Body
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.2, 2.3, -0.18, 0, Math.PI * 2);
        ctx.fill();
        // Neck & head
        ctx.beginPath();
        ctx.moveTo(3, -1);
        ctx.lineTo(6.2, -5);
        ctx.lineTo(8.4, -4.4);
        ctx.stroke();
        // Leaping legs
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-3, 2);
        ctx.lineTo(-5.5, 5.2);
        ctx.moveTo(3, 1.5);
        ctx.lineTo(6, 4.5);
        ctx.stroke();
        ctx.restore();
      }

      // Tiny Rudolph glowing nose on lead reindeer
      const noseY = Math.sin(t * 7.2 + 2 * 1.4) * 2.4 - 6.3;
      const nGlow = ctx.createRadialGradient(64.5, noseY, 0, 64.5, noseY, 6);
      nGlow.addColorStop(0, 'rgba(255, 110, 100, 0.95)');
      nGlow.addColorStop(1, 'rgba(255, 80, 80, 0)');
      ctx.fillStyle = nGlow;
      ctx.beginPath();
      ctx.arc(64.5, noseY, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    drawSnowman(ctx, r, t) {
      const sx = -0.16 * r;
      const groundY = ns.getGroundY(-0.16) * r + r * 0.015;
      const hop = this.sim.snowmanBounce * r * 0.095;
      const s = r * 0.036;
      const flutter = Math.sin(t * 3.8) * 0.22 + this.sim.treeSway * 0.35;

      ctx.save();
      ctx.translate(sx, groundY - hop);

      // Soft contact shadow on snow
      ctx.fillStyle = 'rgba(40, 72, 108, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, hop + s * 0.1, s * 1.15 * Math.max(0.5, 1 - this.sim.snowmanBounce * 0.5), s * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();

      // Twig arms
      ctx.strokeStyle = '#5c3b21';
      ctx.lineWidth = Math.max(1.2, s * 0.14);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-s * 0.65, -s * 1.75);
      ctx.lineTo(-s * 1.45, -s * 2.35);
      ctx.moveTo(s * 0.65, -s * 1.75);
      ctx.lineTo(s * 1.45, -s * 2.25);
      ctx.stroke();

      // 3 stacked softly-shaded snowballs
      const balls = [
        { y: -s * 0.72, rad: s * 0.96 },
        { y: -s * 1.78, rad: s * 0.72 },
        { y: -s * 2.68, rad: s * 0.52 }
      ];
      for (const b of balls) {
        const g = ctx.createRadialGradient(-b.rad * 0.3, b.y - b.rad * 0.3, b.rad * 0.1, 0, b.y, b.rad);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.7, '#e2f0fc');
        g.addColorStop(1, '#9ab8d4');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, b.y, b.rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // Coal buttons
      ctx.fillStyle = '#1b2029';
      ctx.beginPath();
      ctx.arc(0, -s * 1.62, s * 0.09, 0, Math.PI * 2);
      ctx.arc(0, -s * 1.94, s * 0.09, 0, Math.PI * 2);
      ctx.arc(0, -s * 0.85, s * 0.09, 0, Math.PI * 2);
      ctx.fill();

      // Crimson scarf & fluttering tail
      ctx.strokeStyle = '#cf3b3e';
      ctx.lineWidth = Math.max(2.2, s * 0.28);
      ctx.beginPath();
      ctx.moveTo(-s * 0.48, -s * 2.26);
      ctx.quadraticCurveTo(0, -s * 2.12, s * 0.48, -s * 2.26);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(s * 0.3, -s * 2.24);
      ctx.quadraticCurveTo(s * 0.75 + flutter * s * 0.4, -s * 2.02, s * 0.92 + flutter * s * 0.9, -s * 1.65);
      ctx.stroke();

      // Eyes & carrot nose
      ctx.fillStyle = '#141820';
      ctx.beginPath();
      ctx.arc(-s * 0.17, -s * 2.77, s * 0.075, 0, Math.PI * 2);
      ctx.arc(s * 0.17, -s * 2.77, s * 0.075, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f2822e';
      ctx.beginPath();
      ctx.moveTo(0, -s * 2.66);
      ctx.lineTo(s * 0.56, -s * 2.58);
      ctx.lineTo(0, -s * 2.52);
      ctx.closePath();
      ctx.fill();

      // Miniature black top hat with gold band
      ctx.fillStyle = '#1b1d24';
      ctx.fillRect(-s * 0.58, -s * 3.16, s * 1.16, s * 0.14);
      ctx.fillRect(-s * 0.36, -s * 3.72, s * 0.72, s * 0.58);
      ctx.fillStyle = '#e7c27a';
      ctx.fillRect(-s * 0.36, -s * 3.28, s * 0.72, s * 0.12);

      ctx.restore();
    }

    drawNoteMotes(ctx) {
      const notes = this.sim.noteMotes;
      if (!notes || notes.length === 0) return;

      const { keyX, keyY } = this.layout;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const n of notes) {
        const size = n.glyph === '✦' ? 12 : 16;
        ctx.font = `600 ${size}px Georgia, serif`;
        ctx.fillStyle = `rgba(255, 228, 158, ${Math.max(0, n.life * 0.9)})`;
        ctx.fillText(n.glyph, keyX + n.x, keyY - 10 + n.y);
      }
      ctx.restore();
    }
  }

  ns.GlobeRenderer = GlobeRenderer;
  ns.THEMES = THEMES;
  ns.THEME_ORDER = THEME_ORDER;
})(window.SolsticeGlobe = window.SolsticeGlobe || {});
