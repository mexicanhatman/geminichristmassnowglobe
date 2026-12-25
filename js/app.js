(function (ns) {
  'use strict';

  function boot() {
    const canvas = document.getElementById('scene');
    if (!canvas) return;

    const statusMode = document.getElementById('status-mode');
    const statusCount = document.getElementById('status-count');
    const themeBtn = document.getElementById('btn-theme');
    const themeLabel = document.getElementById('theme-label');
    const audioControl = document.getElementById('audio-control');
    const audioBtn = document.getElementById('btn-audio');
    const audioLabel = document.getElementById('audio-label');
    const audioIcon = document.getElementById('audio-icon');
    const volumeSlider = document.getElementById('volume-slider');
    const snapshotBtn = document.getElementById('btn-snapshot');
    const snapshotFlash = document.getElementById('snapshot-flash');
    const wishBtn = document.getElementById('btn-wish');
    const zenBtn = document.getElementById('btn-zen');
    const zenRestoreBtn = document.getElementById('btn-zen-restore');
    const guideBtn = document.getElementById('btn-guide');
    const shakeBtn = document.getElementById('btn-shake');
    const modeButtons = Array.from(document.querySelectorAll('.mode-btn'));

    const wishTooltip = document.getElementById('wish-tooltip');
    const wishTooltipText = document.getElementById('wish-tooltip-text');
    const wishTooltipMeta = document.getElementById('wish-tooltip-meta');

    const wishModal = document.getElementById('wish-modal');
    const wishForm = document.getElementById('wish-form');
    const wishInput = document.getElementById('wish-input');
    const wishCharCount = document.getElementById('wish-char-count');
    const wishChips = Array.from(document.querySelectorAll('.wish-chip'));

    const guideModal = document.getElementById('guide-modal');

    const audio = new ns.WinterAudioEngine();
    ns.audio = audio;
    const sim = new ns.GlobeSimulation({
      onGlassClink: (speed, nx) => audio.playGlassClink(speed, nx),
      onWishArrived: () => {
        audio.playCelestaNote(1174.66, 0.16, 2.4, 0);
        audio.playCelestaNote(880.0, 0.12, 2.0, 0.2, 0.08);
      }
    });
    const renderer = new ns.GlobeRenderer(canvas, sim);

    // Sync HUD helpers
    function updateStatus() {
      if (statusMode) statusMode.textContent = sim.getModeLabel();
      if (statusCount) {
        const c = sim.ornaments.length;
        statusCount.textContent = c === 1 ? '1 ornament' : `${c} ornaments`;
      }
      for (const btn of modeButtons) {
        const active = btn.dataset.mode === sim.mode;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-checked', String(active));
      }
    }

    audio.onNote = () => sim.emitNoteMote();

    function updateAudioUI(enabled) {
      if (!audioBtn) return;
      audioBtn.classList.toggle('is-on', enabled);
      audioBtn.setAttribute('aria-pressed', String(enabled));
      if (audioControl) audioControl.classList.toggle('is-audio-on', enabled);
      if (audioLabel) audioLabel.textContent = enabled ? 'Music On' : 'Music Off';
      if (audioIcon) audioIcon.textContent = enabled ? '♫' : '♪';
    }

    function capturePostcard() {
      audio.unlockIfNeeded();
      renderer.render(0.016);
      if (snapshotFlash) {
        snapshotFlash.classList.remove('is-flashing');
        void snapshotFlash.offsetWidth;
        snapshotFlash.classList.add('is-flashing');
      }
      audio.playShutterChime();
      try {
        const dataUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.download = 'solstice-zerog-xmas-2026.png';
        a.href = dataUrl;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } catch (_) {}
    }

    audio.onStateChange = (enabled) => updateAudioUI(enabled);

    function setMode(mode) {
      audio.unlockIfNeeded();
      if (sim.setMode(mode)) {
        audio.playModeShift(mode);
        updateStatus();
      }
    }

    function triggerShake(intensity = 1.0) {
      audio.unlockIfNeeded();
      sim.shake(intensity);
      audio.playShakeShimmer();
      if (shakeBtn) {
        shakeBtn.classList.remove('is-shaking');
        void shakeBtn.offsetWidth;
        shakeBtn.classList.add('is-shaking');
      }
    }

    function cycleTheme() {
      const next = renderer.cycleTheme();
      const theme = ns.THEMES[next];
      if (themeLabel && theme) themeLabel.textContent = theme.name;
    }

    function toggleZen() {
      document.body.classList.toggle('zen-mode');
    }

    function openModal(modal) {
      if (!modal) return;
      modal.hidden = false;
      hideTooltip();
      if (modal === wishModal && wishInput) {
        window.setTimeout(() => wishInput.focus(), 40);
      }
    }

    function closeModal(modal) {
      if (!modal) return;
      modal.hidden = true;
    }

    function closeAllModals() {
      closeModal(wishModal);
      closeModal(guideModal);
    }

    function anyModalOpen() {
      return (wishModal && !wishModal.hidden) || (guideModal && !guideModal.hidden);
    }

    function showTooltip(hit) {
      if (!wishTooltip || !wishTooltipText || !wishTooltipMeta) return;
      wishTooltipText.textContent = hit.wish.text;
      wishTooltipMeta.textContent = hit.wish.createdAt || 'Solstice · 2026';
      wishTooltip.hidden = false;
      const pad = 140;
      const left = Math.max(pad, Math.min(window.innerWidth - pad, hit.x));
      const top = Math.max(92, hit.y);
      wishTooltip.style.left = left + 'px';
      wishTooltip.style.top = top + 'px';
    }

    function hideTooltip() {
      if (wishTooltip) wishTooltip.hidden = true;
      renderer.hoveredWishId = null;
    }

    // Resize handling
    function handleResize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.resize(window.innerWidth, window.innerHeight, dpr);
    }
    window.addEventListener('resize', handleResize);
    handleResize();

    // Wire UI buttons
    for (const btn of modeButtons) {
      btn.addEventListener('click', () => setMode(btn.dataset.mode));
    }

    if (shakeBtn) {
      shakeBtn.addEventListener('click', () => triggerShake(1.05));
    }

    if (themeBtn) {
      themeBtn.addEventListener('click', cycleTheme);
    }

    if (audioBtn) {
      audioBtn.addEventListener('click', () => {
        const enabled = audio.toggleMusic();
        updateAudioUI(enabled);
      });
    }

    if (volumeSlider) {
      volumeSlider.addEventListener('input', () => {
        audio.setVolume(Number(volumeSlider.value) / 100);
      });
    }

    if (snapshotBtn) {
      snapshotBtn.addEventListener('click', capturePostcard);
    }

    if (wishBtn) {
      wishBtn.addEventListener('click', () => openModal(wishModal));
    }

    if (zenBtn) {
      zenBtn.addEventListener('click', toggleZen);
    }

    if (zenRestoreBtn) {
      zenRestoreBtn.addEventListener('click', toggleZen);
    }

    if (guideBtn) {
      guideBtn.addEventListener('click', () => openModal(guideModal));
    }

    // Modal close buttons & backdrop click
    document.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.close);
        closeModal(target);
      });
    });

    [wishModal, guideModal].forEach(modal => {
      if (!modal) return;
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(modal);
      });
    });

    // Wish input & inspiration chips
    if (wishInput && wishCharCount) {
      wishInput.addEventListener('input', () => {
        wishCharCount.textContent = `${wishInput.value.length}/90`;
      });
    }

    for (const chip of wishChips) {
      chip.addEventListener('click', () => {
        if (!wishInput) return;
        wishInput.value = chip.dataset.wish || '';
        if (wishCharCount) wishCharCount.textContent = `${wishInput.value.length}/90`;
        wishInput.focus();
      });
    }

    if (wishForm && wishInput) {
      wishForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = wishInput.value.trim();
        if (!text) return;
        audio.unlockIfNeeded();
        if (!audio.enabled) {
          audio.setEnabled(true);
        }
        const launched = sim.launchWish(text);
        if (launched) {
          audio.playWishLaunch();
        }
        wishInput.value = '';
        if (wishCharCount) wishCharCount.textContent = '0/90';
        closeModal(wishModal);
      });
    }

    // Canvas pointer & touch interactions
    let pointerDown = false;
    let pointerDownTime = 0;
    let downX = 0;
    let downY = 0;
    let prevNx = 0;
    let prevNy = 0;
    let prevTime = performance.now();
    let wellTimer = null;
    let lastBaseClick = 0;
    let downInsideGlobe = false;

    function getCanvasPoint(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        px: e.clientX - rect.left,
        py: e.clientY - rect.top
      };
    }

    function clearWellTimer() {
      if (wellTimer !== null) {
        window.clearTimeout(wellTimer);
        wellTimer = null;
      }
    }

    canvas.addEventListener('pointermove', (e) => {
      if (anyModalOpen()) {
        hideTooltip();
        return;
      }
      const { px, py } = getCanvasPoint(e);
      const g = renderer.screenToGlobe(px, py);
      const now = performance.now();
      const dt = Math.max(0.008, (now - prevTime) / 1000);
      const vx = (g.x - prevNx) / dt;
      const vy = (g.y - prevNy) / dt;

      prevNx = g.x;
      prevNy = g.y;
      prevTime = now;

      const inside = renderer.isInsideGlobe(px, py);
      sim.setPointer(g.x, g.y, inside || pointerDown, vx, vy);

      // Hover state & wish star tooltip
      if (!pointerDown && !inside) {
        const starHit = renderer.hitTestWishStar(px, py);
        if (starHit) {
          renderer.hoveredWishId = starHit.wish.id;
          showTooltip(starHit);
          canvas.style.cursor = 'pointer';
          return;
        }
      }

      hideTooltip();
      if (renderer.hitTestWindKey(px, py)) {
        canvas.style.cursor = 'pointer';
      } else if (inside) {
        if (sim.pointer.well) {
          canvas.style.cursor = 'grabbing';
        } else if (
          renderer.hitTestCabin(g.x, g.y) ||
          renderer.hitTestLamppost(g.x, g.y) ||
          renderer.hitTestSnowman(g.x, g.y)
        ) {
          canvas.style.cursor = 'pointer';
        } else {
          canvas.style.cursor = 'crosshair';
        }
      } else if (renderer.hitTestBase(px, py)) {
        canvas.style.cursor = 'grab';
      } else {
        canvas.style.cursor = 'default';
      }
    });

    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || anyModalOpen()) return;
      audio.unlockIfNeeded();
      const { px, py } = getCanvasPoint(e);
      const g = renderer.screenToGlobe(px, py);

      // Brass wind-up key click
      if (renderer.hitTestWindKey(px, py)) {
        sim.windKey();
        audio.playWindUpClick();
        return;
      }

      // Base double-click shakes the snowglobe
      if (renderer.hitTestBase(px, py)) {
        const now = performance.now();
        if (now - lastBaseClick < 380) {
          triggerShake(1.1);
        } else {
          sim.shakeVx += (Math.random() < 0.5 ? -0.35 : 0.35);
        }
        lastBaseClick = now;
        return;
      }

      pointerDown = true;
      pointerDownTime = performance.now();
      downX = px;
      downY = py;
      prevNx = g.x;
      prevNy = g.y;
      prevTime = pointerDownTime;
      downInsideGlobe = renderer.isInsideGlobe(px, py);

      if (downInsideGlobe) {
        if (canvas.setPointerCapture) {
          try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        }
        sim.setPointer(g.x, g.y, true, 0, 0);
        clearWellTimer();
        wellTimer = window.setTimeout(() => {
          if (pointerDown && downInsideGlobe) {
            sim.setWell(true);
            canvas.style.cursor = 'grabbing';
          }
        }, 160);
      }
    });

    function endPointer(e) {
      clearWellTimer();
      if (!pointerDown) return;
      const wasWell = sim.pointer.well;
      sim.setWell(false);
      pointerDown = false;

      if (e && downInsideGlobe) {
        const { px, py } = getCanvasPoint(e);
        const moved = Math.hypot(px - downX, py - downY);
        const elapsed = performance.now() - pointerDownTime;

        // Quick tap inside globe -> hotspot or spawn ornament
        if (!wasWell && moved < 14 && elapsed < 260) {
          const g = renderer.screenToGlobe(px, py);
          if (renderer.hitTestCabin(g.x, g.y)) {
            sim.triggerHearth();
            audio.playHearthChord();
          } else if (renderer.hitTestLamppost(g.x, g.y)) {
            sim.cycleLamp();
            audio.playLamppostChime();
          } else if (renderer.hitTestSnowman(g.x, g.y)) {
            sim.boopSnowman();
            audio.playSnowmanGiggle();
          } else {
            sim.spawnOrnament(g.x, g.y);
            audio.playSpawnChime(g.y, g.x);
            updateStatus();
          }
        }
      }

      downInsideGlobe = false;
      canvas.style.cursor = 'default';
    }

    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);
    canvas.addEventListener('pointerleave', () => {
      if (!pointerDown) {
        sim.setPointer(0, 0, false, 0, 0);
        hideTooltip();
      }
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      const typing = tag === 'input' || tag === 'textarea';

      if (e.key === 'Escape') {
        closeAllModals();
        return;
      }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;

      const k = e.key.toLowerCase();
      if (k === '1') setMode('earth');
      else if (k === '2') setMode('zerog');
      else if (k === '3') setMode('invert');
      else if (k === '4') setMode('vortex');
      else if (e.code === 'Space') {
        e.preventDefault();
        setMode(sim.mode === 'earth' ? 'zerog' : 'earth');
      } else if (k === 's') {
        triggerShake(1.05);
      } else if (k === 'w') {
        openModal(wishModal);
      } else if (k === 'm') {
        const enabled = audio.toggleMusic();
        updateAudioUI(enabled);
      } else if (k === 't') {
        cycleTheme();
      } else if (k === 'p') {
        capturePostcard();
      } else if (k === 'c') {
        audio.unlockIfNeeded();
        if (sim.summonSleigh()) {
          audio.playSleighBells();
        }
      } else if (k === 'h') {
        toggleZen();
      } else if (k === '?' || (e.shiftKey && k === '/')) {
        if (guideModal && guideModal.hidden) openModal(guideModal);
        else closeModal(guideModal);
      }
    });

    // Initial HUD sync & gentle welcome puff
    updateStatus();
    updateAudioUI(false);

    let lastFrame = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
      lastFrame = now;

      sim.step(dt);
      renderer.render(dt);
      window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window.SolsticeGlobe = window.SolsticeGlobe || {});
