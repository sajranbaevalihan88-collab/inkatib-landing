/* ==========================================================================
   ИНКАТиБ — 60/120fps Spring-Lerp Curtain & Multi-Depth Parallax Engine
   ========================================================================== */

(() => {
  'use strict';

  const slideEls = Array.from(document.querySelectorAll('.slide'));
  const total = slideEls.length;

  const curtainIntro = document.getElementById('curtainIntro');
  const folioCurrent = document.getElementById('folioCurrent');
  const chapterSpine = document.getElementById('chapterSpine');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const homeBrandBtn = document.getElementById('homeBrandBtn');
  const startScrollCue = document.getElementById('startScrollCue');
  const replayBtn = document.getElementById('replayBtn');

  const ambientVideo = document.getElementById('ambientDefenseVideo');
  const openCinemaBtn = document.getElementById('openCinemaBtn');
  const cinemaModal = document.getElementById('cinemaModal');
  const cinemaCloseBtn = document.getElementById('cinemaCloseBtn');
  const cinemaVideo = document.getElementById('cinemaVideo');
  const cinemaImage = document.getElementById('cinemaImage');
  const cinemaCaption = document.getElementById('cinemaCaption');

  // Pre-cache all animated nodes per slide (zero DOM queries during rAF)
  const slides = slideEls.map((el, index) => ({
    index,
    el,
    tone: el.dataset.tone || 'dark',
    title: el.dataset.title || '',
    veil: el.querySelector('.slide-veil'),
    medias: Array.from(el.querySelectorAll('.p-media')).map((node) => ({
      node,
      depth: Number(node.dataset.depth || 0.14),
    })),
    titles: Array.from(el.querySelectorAll('.p-title')).map((node) => ({
      node,
      lag: Number(node.dataset.lag || 0.08),
    })),
    copies: Array.from(el.querySelectorAll('.p-copy')).map((node) => ({
      node,
      lag: Number(node.dataset.lag || 0.18),
    })),
    watermarks: Array.from(el.querySelectorAll('.p-watermark')),
    visible: false,
  }));

  // Viewport cache
  let vw = window.innerWidth;
  let vh = window.innerHeight;
  window.addEventListener(
    'resize',
    () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      requestTick();
    },
    { passive: true }
  );

  // Camera & Direct-Warp State
  let pos = 0; // continuous position [0 .. total-1]
  let target = 0;
  let activeIndex = 0;

  // Direct warp state for non-adjacent jumps (e.g. clicking chapter spine 01 -> 10)
  let warpActive = false;
  let warpFrom = 0;
  let warpTo = 0;
  let warpProgress = 0;

  // Ambient Mouse Parallax State
  let targetMX = 0;
  let targetMY = 0;
  let smoothMX = 0;
  let smoothMY = 0;

  let rafId = null;
  let lastTime = 0;

  // ---------------- Build Minimal Chapter Spine ----------------
  const spineButtons = [];
  if (chapterSpine) {
    slides.forEach((s, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'spine-item' + (idx === 0 ? ' is-current' : '');
      btn.setAttribute('aria-label', `${idx + 1}. ${s.title}`);
      btn.innerHTML = `
        <span class="spine-label">${s.title}</span>
        <span class="spine-tick"></span>
      `;
      btn.addEventListener('click', () => jumpToSlide(idx));
      chapterSpine.appendChild(btn);
      spineButtons.push(btn);
    });
  }

  // ---------------- Sync Minimal Chrome ----------------
  function syncChrome(idx) {
    if (idx === activeIndex && folioCurrent?.dataset.synced === '1') return;
    activeIndex = idx;
    if (folioCurrent) {
      folioCurrent.textContent = String(idx + 1).padStart(2, '0');
      folioCurrent.dataset.synced = '1';
    }
    const tone = slides[idx]?.tone || 'dark';
    document.body.setAttribute('data-tone', tone);
    document.body.setAttribute('data-at-start', idx === 0 ? 'true' : 'false');

    if (prevBtn) prevBtn.disabled = idx === 0;
    if (nextBtn) nextBtn.disabled = idx === total - 1;

    spineButtons.forEach((b, i) => b.classList.toggle('is-current', i === idx));

    // Ambient muted video on Slide 04 (index 3)
    if (ambientVideo) {
      if (idx === 3 && (cinemaModal?.hidden ?? true)) {
        ambientVideo.play().catch(() => {});
      } else if (!ambientVideo.paused) {
        ambientVideo.pause();
      }
    }
  }

  // ---------------- Apply Parallax Transforms to a Single Slide ----------------
  function renderSlidePlane(slide, yPercent, scale, veilOpacity, zIndex, rel) {
    if (!slide.visible) {
      slide.el.style.visibility = 'visible';
      slide.visible = true;
    }
    slide.el.style.zIndex = String(zIndex);
    slide.el.style.transform = `translate3d(0, ${yPercent.toFixed(3)}%, 0) scale(${scale.toFixed(4)})`;

    if (slide.veil) {
      slide.veil.style.opacity = veilOpacity.toFixed(3);
    }

    const absRel = Math.abs(rel);

    for (let i = 0; i < slide.medias.length; i++) {
      const m = slide.medias[i];
      const ty = rel * vh * -m.depth + smoothMY * -11;
      const tx = smoothMX * -11;
      const sc = 1.07 + absRel * 0.07;
      m.node.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
    }

    for (let i = 0; i < slide.titles.length; i++) {
      const t = slide.titles[i];
      const ty = rel * vh * t.lag + smoothMY * 4;
      const op = Math.max(0, Math.min(1, 1.06 - absRel * 1.1));
      t.node.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0)`;
      t.node.style.opacity = op.toFixed(3);
    }

    for (let i = 0; i < slide.copies.length; i++) {
      const c = slide.copies[i];
      const ty = rel * vh * c.lag + smoothMY * 2;
      const op = Math.max(0, Math.min(1, 1.05 - absRel * 1.22));
      c.node.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0)`;
      c.node.style.opacity = op.toFixed(3);
    }

    for (let i = 0; i < slide.watermarks.length; i++) {
      const w = slide.watermarks[i];
      const tx = rel * 165 + smoothMX * 24;
      const ty = smoothMY * 12;
      w.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
    }
  }

  function hideUnusedSlides(keepA, keepB) {
    for (let i = 0; i < total; i++) {
      if (i !== keepA && i !== keepB && slides[i].visible) {
        slides[i].el.style.visibility = 'hidden';
        slides[i].visible = false;
      }
    }
  }

  // ---------------- Main 60/120fps Render Loop ----------------
  function tick(now) {
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;

    // Smooth mouse inertia
    const mouseAlpha = 1 - Math.exp(-6.5 * dt);
    smoothMX += (targetMX - smoothMX) * mouseAlpha;
    smoothMY += (targetMY - smoothMY) * mouseAlpha;

    const slideAlpha = 1 - Math.exp(-8.6 * dt);

    if (warpActive) {
      warpProgress += (1 - warpProgress) * slideAlpha;
      const forward = warpTo > warpFrom;
      const p = warpProgress;

      if (forward) {
        // warpFrom recedes below, warpTo rises from bottom
        renderSlidePlane(slides[warpFrom], -p * 24, 1 - p * 0.075, p * 0.7, 10, -p);
        renderSlidePlane(slides[warpTo], (1 - p) * 100, 1, 0, 20, 1 - p);
      } else {
        // warpFrom slides down, revealing warpTo emerging from depth
        renderSlidePlane(slides[warpTo], -(1 - p) * 24, 1 - (1 - p) * 0.075, (1 - p) * 0.7, 10, -(1 - p));
        renderSlidePlane(slides[warpFrom], p * 100, 1, 0, 20, p);
      }
      hideUnusedSlides(warpFrom, warpTo);
      syncChrome(p > 0.45 ? warpTo : warpFrom);

      if (1 - warpProgress < 0.0012) {
        warpActive = false;
        pos = warpTo;
        target = warpTo;
        renderSlidePlane(slides[warpTo], 0, 1, 0, 20, 0);
        hideUnusedSlides(warpTo, -1);
        syncChrome(warpTo);
      }
    } else {
      pos += (target - pos) * slideAlpha;
      if (Math.abs(target - pos) < 0.0006) {
        pos = target;
      }

      const clamped = Math.max(0, Math.min(total - 1, pos));
      const lowerIdx = Math.min(total - 1, Math.floor(clamped));
      const frac = clamped - lowerIdx;

      if (frac <= 0.0008 || lowerIdx === total - 1) {
        renderSlidePlane(slides[lowerIdx], 0, 1, 0, 20, 0);
        hideUnusedSlides(lowerIdx, -1);
      } else {
        const upperIdx = lowerIdx + 1;
        renderSlidePlane(
          slides[lowerIdx],
          -frac * 24,
          1 - frac * 0.075,
          frac * 0.7,
          10,
          -frac
        );
        renderSlidePlane(slides[upperIdx], (1 - frac) * 100, 1, 0, 20, 1 - frac);
        hideUnusedSlides(lowerIdx, upperIdx);
      }

      syncChrome(Math.round(clamped));
    }

    const stillMoving =
      warpActive ||
      Math.abs(target - pos) > 0.0006 ||
      Math.abs(targetMX - smoothMX) > 0.002 ||
      Math.abs(targetMY - smoothMY) > 0.002;

    if (stillMoving) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
      lastTime = 0;
    }
  }

  function requestTick() {
    if (rafId === null) {
      lastTime = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  // ---------------- Navigation Actions ----------------
  function stepToSlide(nextTarget) {
    const clamped = Math.max(0, Math.min(total - 1, nextTarget));
    if (warpActive) {
      pos = warpProgress > 0.5 ? warpTo : warpFrom;
      warpActive = false;
    }
    target = clamped;
    if (slides[clamped]) slides[clamped].el.scrollTop = 0;
    requestTick();
  }

  function jumpToSlide(destIdx) {
    const clamped = Math.max(0, Math.min(total - 1, destIdx));
    const currentRounded = warpActive ? warpTo : Math.round(pos);
    if (clamped === currentRounded && !warpActive) return;

    if (Math.abs(clamped - currentRounded) > 1 && Math.abs(pos - currentRounded) < 0.15) {
      warpFrom = currentRounded;
      warpTo = clamped;
      warpProgress = 0;
      warpActive = true;
      target = clamped;
      if (slides[clamped]) slides[clamped].el.scrollTop = 0;
      requestTick();
    } else {
      stepToSlide(clamped);
    }
  }

  // ---------------- Wheel / Trackpad Gesture Engine ----------------
  let prevAbsDelta = 0;
  let wheelLocked = false;
  let lastStepAt = 0;
  let wheelDecayTimer = null;

  window.addEventListener(
    'wheel',
    (e) => {
      if (cinemaModal && !cinemaModal.hidden) return;

      const curSlide = slides[activeIndex]?.el;
      if (curSlide && curSlide.scrollHeight > curSlide.clientHeight + 6) {
        const atTop = curSlide.scrollTop <= 2;
        const atBottom = curSlide.scrollTop + curSlide.clientHeight >= curSlide.scrollHeight - 2;
        if ((e.deltaY > 0 && !atBottom) || (e.deltaY < 0 && !atTop)) {
          return;
        }
      }

      const dy = e.deltaY;
      const abs = Math.abs(dy);
      if (abs < 6) return;

      const now = performance.now();
      clearTimeout(wheelDecayTimer);
      wheelDecayTimer = setTimeout(() => {
        wheelLocked = false;
        prevAbsDelta = 0;
      }, 160);

      // Re-arm immediately if user starts a fresh stronger flick or enough time elapsed
      const isFreshAcceleration = abs > prevAbsDelta * 1.28 && now - lastStepAt > 210;
      const isCooldownOver = now - lastStepAt > 520;

      if (!wheelLocked || isFreshAcceleration || isCooldownOver) {
        if (abs >= 16) {
          wheelLocked = true;
          lastStepAt = now;
          const base = warpActive ? warpTo : Math.round(target);
          stepToSlide(dy > 0 ? base + 1 : base - 1);
        }
      }

      prevAbsDelta = abs;
    },
    { passive: true }
  );

  // ---------------- Touch 1:1 Drag & Velocity Snap ----------------
  let touchStartY = 0;
  let touchStartPos = 0;
  let touchLastY = 0;
  let touchLastT = 0;
  let touchVelocity = 0;
  let isDraggingSlide = false;

  window.addEventListener(
    'touchstart',
    (e) => {
      if (cinemaModal && !cinemaModal.hidden) return;
      if (e.touches.length !== 1) return;
      touchStartY = e.touches[0].clientY;
      touchLastY = touchStartY;
      touchLastT = performance.now();
      touchVelocity = 0;
      if (warpActive) {
        pos = warpProgress > 0.5 ? warpTo : warpFrom;
        warpActive = false;
      }
      touchStartPos = pos;
      isDraggingSlide = false;
    },
    { passive: true }
  );

  window.addEventListener(
    'touchmove',
    (e) => {
      if (cinemaModal && !cinemaModal.hidden) return;
      if (e.touches.length !== 1) return;

      const y = e.touches[0].clientY;
      const totalDy = touchStartY - y;
      const curSlide = slides[activeIndex]?.el;

      if (!isDraggingSlide) {
        if (Math.abs(totalDy) < 10) return;
        if (curSlide && curSlide.scrollHeight > curSlide.clientHeight + 6) {
          const atTop = curSlide.scrollTop <= 2;
          const atBottom = curSlide.scrollTop + curSlide.clientHeight >= curSlide.scrollHeight - 2;
          if ((totalDy > 0 && !atBottom) || (totalDy < 0 && !atTop)) {
            return;
          }
        }
        isDraggingSlide = true;
      }

      const now = performance.now();
      const dt = Math.max(1, now - touchLastT);
      touchVelocity = (touchLastY - y) / dt; // px/ms (+ = swipe up / next)
      touchLastY = y;
      touchLastT = now;

      const nextPos = Math.max(0, Math.min(total - 1, touchStartPos + (totalDy / vh) * 1.15));
      pos = nextPos;
      target = nextPos;
      requestTick();
    },
    { passive: true }
  );

  window.addEventListener(
    'touchend',
    () => {
      if (!isDraggingSlide) return;
      isDraggingSlide = false;
      let snapIdx = Math.round(pos);
      if (Math.abs(touchVelocity) > 0.32) {
        snapIdx = touchVelocity > 0 ? Math.ceil(pos) : Math.floor(pos);
      }
      stepToSlide(snapIdx);
    },
    { passive: true }
  );

  // ---------------- Ambient Cursor Parallax ----------------
  window.addEventListener(
    'mousemove',
    (e) => {
      if (vw < 960) return;
      targetMX = (e.clientX / vw - 0.5) * 2;
      targetMY = (e.clientY / vh - 0.5) * 2;
      requestTick();
    },
    { passive: true }
  );

  // ---------------- Editorial Hover Interactions ----------------
  // Slide 02 manifesto active memory
  const manifestoRows = document.querySelectorAll('.manifesto-row');
  manifestoRows.forEach((row) => {
    row.addEventListener('mouseenter', () => {
      manifestoRows.forEach((r) => r.classList.toggle('is-active', r === row));
    });
  });

  // Slide 05 architectural shutters active memory
  const shutters = document.querySelectorAll('.shutter');
  shutters.forEach((sh) => {
    sh.addEventListener('mouseenter', () => {
      shutters.forEach((s) => s.classList.toggle('is-expanded', s === sh));
    });
    sh.addEventListener('click', () => {
      shutters.forEach((s) => s.classList.toggle('is-expanded', s === sh));
    });
  });

  // ---------------- Cinema Lightbox (Video + Photo Zoom) ----------------
  let lastTrigger = null;

  function openCinemaWithVideo() {
    if (!cinemaModal || !cinemaVideo || !cinemaImage) return;
    lastTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : openCinemaBtn;
    if (ambientVideo && !ambientVideo.paused) ambientVideo.pause();

    cinemaImage.hidden = true;
    cinemaVideo.hidden = false;
    if (cinemaCaption) {
      cinemaCaption.textContent = 'Живая защита студенческого проекта · ИНКАТиБ';
    }
    cinemaModal.hidden = false;
    cinemaModal.setAttribute('aria-hidden', 'false');
    cinemaCloseBtn?.focus();
    cinemaVideo.currentTime = 0;
    cinemaVideo.play().catch(() => {});
  }

  function openCinemaWithImage(src, caption) {
    if (!cinemaModal || !cinemaVideo || !cinemaImage) return;
    lastTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (cinemaVideo && !cinemaVideo.paused) cinemaVideo.pause();

    cinemaVideo.hidden = true;
    cinemaImage.src = src;
    cinemaImage.alt = caption || '';
    cinemaImage.hidden = false;
    if (cinemaCaption) cinemaCaption.textContent = caption || '';

    cinemaModal.hidden = false;
    cinemaModal.setAttribute('aria-hidden', 'false');
    cinemaCloseBtn?.focus();
  }

  function closeCinema() {
    if (!cinemaModal || cinemaModal.hidden) return;
    if (cinemaVideo && !cinemaVideo.paused) cinemaVideo.pause();
    if (lastTrigger && document.contains(lastTrigger)) {
      lastTrigger.focus();
    } else {
      homeBrandBtn?.focus();
    }
    cinemaModal.hidden = true;
    cinemaModal.setAttribute('aria-hidden', 'true');

    if (activeIndex === 3 && ambientVideo) {
      ambientVideo.play().catch(() => {});
    }
  }

  openCinemaBtn?.addEventListener('click', openCinemaWithVideo);
  openCinemaBtn?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openCinemaWithVideo();
    }
  });

  document.querySelectorAll('[data-lightbox]').forEach((fig) => {
    fig.addEventListener('click', () => {
      const src = fig.getAttribute('data-lightbox');
      const cap = fig.getAttribute('data-caption') || '';
      if (src) openCinemaWithImage(src, cap);
    });
  });

  cinemaCloseBtn?.addEventListener('click', closeCinema);
  cinemaModal?.addEventListener('click', (e) => {
    if (e.target === cinemaModal) closeCinema();
  });

  // ---------------- Buttons & Keyboard ----------------
  prevBtn?.addEventListener('click', () => stepToSlide((warpActive ? warpTo : Math.round(target)) - 1));
  nextBtn?.addEventListener('click', () => stepToSlide((warpActive ? warpTo : Math.round(target)) + 1));
  startScrollCue?.addEventListener('click', () => stepToSlide(1));
  homeBrandBtn?.addEventListener('click', () => jumpToSlide(0));
  replayBtn?.addEventListener('click', () => jumpToSlide(0));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeCinema();
      return;
    }
    if (cinemaModal && !cinemaModal.hidden) return;

    const base = warpActive ? warpTo : Math.round(target);
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
      e.preventDefault();
      stepToSlide(base + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      stepToSlide(base - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      jumpToSlide(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      jumpToSlide(total - 1);
    }
  });

  // ---------------- Boot ----------------
  syncChrome(0);
  renderSlidePlane(slides[0], 0, 1, 0, 20, 0);
  hideUnusedSlides(0, -1);

  window.addEventListener('load', () => {
    setTimeout(() => {
      curtainIntro?.classList.add('is-lifted');
    }, 320);
  });
  // Fallback safety so curtain always lifts promptly
  setTimeout(() => {
    curtainIntro?.classList.add('is-lifted');
  }, 900);
})();
