/* ==========================================================================
   ИНКАТиБ — Awwwards-Grade Scroll Storytelling & Presentation Engine
   Lenis + GSAP + ScrollTrigger + Interactive 3D Spiral Globe Canvas
   ========================================================================== */

(() => {
  'use strict';

  const CHAPTERS = [
    { id: 'ch-01', num: '01', title: 'Открытие', chrome: 'dark' },
    { id: 'ch-02', num: '02', title: 'Почему «Инновационный»?', chrome: 'light' },
    { id: 'ch-03', num: '03', title: 'Преподаватели-практики', chrome: 'dark' },
    { id: 'ch-04', num: '04', title: 'Проекты — наше лицо', chrome: 'dark' },
    { id: 'ch-05', num: '05', title: 'Бизнес-навыки с 1 курса', chrome: 'light', hIndex: 0 },
    { id: 'ch-06', num: '06', title: 'Направления и сроки', chrome: 'dark', hIndex: 1 },
    { id: 'ch-07', num: '07', title: 'Английский для IT', chrome: 'dark', hIndex: 2 },
    { id: 'ch-08', num: '08', title: 'Путь в вузы за границей', chrome: 'light' },
    { id: 'ch-09', num: '09', title: 'Партнёры и практика', chrome: 'dark' },
    { id: 'ch-10', num: '10', title: 'Хотите учиться бесплатно?', chrome: 'light' },
    { id: 'ch-11', num: '11', title: 'Условия поступления', chrome: 'light' },
    { id: 'ch-12', num: '12', title: 'Жизнь вне учёбы', chrome: 'dark' },
    { id: 'ch-13', num: '13', title: 'Приходи в ИНКАТиБ', chrome: 'dark' },
  ];

  const preloader = document.getElementById('preloader');
  const progressBar = document.getElementById('scrollProgressBar');
  const folioNum = document.getElementById('folioNum');
  const chapterRail = document.getElementById('chapterRail');
  const cursorFollower = document.getElementById('cursorFollower');
  const cursorLabel = document.getElementById('cursorLabel');

  const inlineVideo = document.getElementById('inlineDefenseVideo');
  const defenseVideoCard = document.getElementById('defenseVideoCard');
  const lightbox = document.getElementById('lightbox');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxVideo = document.getElementById('lightboxVideo');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCap = document.getElementById('lightboxCap');

  let currentChapterIdx = 0;
  let lenis = null;
  let horizontalST = null;

  // ---------------- 1. Build Minimal Right-Edge Chapter Rail ----------------
  const railButtons = [];
  if (chapterRail) {
    CHAPTERS.forEach((ch, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rail-dot' + (idx === 0 ? ' is-active' : '');
      btn.setAttribute('aria-label', `${ch.num}. ${ch.title}`);
      btn.innerHTML = `
        <span class="rail-name">${ch.num} · ${ch.title}</span>
        <span class="rail-line"></span>
      `;
      btn.addEventListener('click', () => scrollToChapter(idx));
      chapterRail.appendChild(btn);
      railButtons.push(btn);
    });
  }

  function setActiveChapter(idx) {
    if (idx < 0 || idx >= CHAPTERS.length || idx === currentChapterIdx) return;
    currentChapterIdx = idx;
    const ch = CHAPTERS[idx];
    if (folioNum) folioNum.textContent = ch.num;
    document.body.setAttribute('data-chrome', ch.chrome);
    railButtons.forEach((b, i) => b.classList.toggle('is-active', i === idx));
  }

  function getChapterScrollTarget(idx) {
    const ch = CHAPTERS[idx];
    if (!ch) return 0;

    // Inside desktop horizontal pinned section (Chapters 05, 06, 07)
    if (typeof ch.hIndex === 'number' && horizontalST && horizontalST.isActive !== undefined && window.innerWidth > 960) {
      const start = horizontalST.start;
      const end = horizontalST.end;
      const ratio = ch.hIndex / 2; // 0, 0.5, 1
      return start + (end - start) * ratio;
    }

    const el = document.getElementById(ch.id);
    if (!el) return 0;
    return el.getBoundingClientRect().top + window.scrollY;
  }

  function scrollToChapter(idx) {
    const clamped = Math.max(0, Math.min(CHAPTERS.length - 1, idx));
    const y = getChapterScrollTarget(clamped);
    if (lenis) {
      lenis.scrollTo(y, { duration: 1.25 });
    } else {
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  }

  // ---------------- 2. Split Scrub Words ----------------
  document.querySelectorAll('[data-scrub-words]').forEach((el) => {
    const text = el.textContent.trim().replace(/\s+/g, ' ');
    el.innerHTML = text
      .split(' ')
      .map((w) => `<span class="scrub-word">${w}</span>`)
      .join(' ');
  });

  // ---------------- 3. Interactive 3D Spiral Latitude Globe Canvas ----------------
  function initGlobeCanvas() {
    const canvas = document.getElementById('globeCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let heroVisible = true;
    let rotY = 0;
    let mouseTiltX = 0;
    let mouseTiltY = 0;

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    window.addEventListener(
      'mousemove',
      (e) => {
        mouseTiltX = (e.clientX / window.innerWidth - 0.5) * 0.45;
        mouseTiltY = (e.clientY / window.innerHeight - 0.5) * 0.35;
      },
      { passive: true }
    );

    const obs = new IntersectionObserver(
      (entries) => {
        heroVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    obs.observe(canvas);

    function draw() {
      requestAnimationFrame(draw);
      if (!heroVisible || !width || !height) return;

      ctx.clearRect(0, 0, width, height);
      rotY += 0.0045;

      const cx = width * 0.5;
      const cy = height * 0.46;
      const radius = Math.min(width, height) * 0.38;
      const tiltX = 0.32 + mouseTiltY;
      const cosX = Math.cos(tiltX);
      const sinX = Math.sin(tiltX);

      // Draw continuous 3D spiral ribbon echoing the INKATiB globe emblem
      ctx.lineWidth = 1.15;
      const turns = 7.5;
      const steps = 360;

      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const phi = (t - 0.5) * Math.PI * 0.92; // latitude
        const theta = t * Math.PI * 2 * turns + rotY + mouseTiltX;

        const rLat = Math.cos(phi) * radius;
        const x3 = Math.cos(theta) * rLat;
        const y3 = Math.sin(phi) * radius;
        const z3 = Math.sin(theta) * rLat;

        // Rotate around X axis
        const yRot = y3 * cosX - z3 * sinX;
        const zRot = y3 * sinX + z3 * cosX;

        const perspective = 900 / (900 + zRot);
        const sx = cx + x3 * perspective;
        const sy = cy + yRot * perspective;

        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = 'rgba(220, 160, 46, 0.24)';
      ctx.stroke();

      // Subtle outer meridian ring
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.03, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(246, 242, 233, 0.07)';
      ctx.stroke();
    }
    requestAnimationFrame(draw);
  }

  // ---------------- 4. Custom Magnetic Cursor Follower ----------------
  function initCursorFollower() {
    if (!cursorFollower || window.matchMedia('(hover: none)').matches) return;

    let cx = window.innerWidth / 2;
    let cy = window.innerHeight / 2;
    let tx = cx;
    let ty = cy;
    let shown = false;

    window.addEventListener(
      'mousemove',
      (e) => {
        tx = e.clientX;
        ty = e.clientY;
        if (!shown) {
          shown = true;
          cx = tx;
          cy = ty;
          cursorFollower.classList.add('is-visible');
        }
      },
      { passive: true }
    );

    const renderCursor = () => {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      cursorFollower.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      requestAnimationFrame(renderCursor);
    };
    requestAnimationFrame(renderCursor);

    document.querySelectorAll('[data-cursor]').forEach((el) => {
      el.addEventListener('mouseenter', () => {
        const text = el.getAttribute('data-cursor') || '';
        if (cursorLabel) cursorLabel.textContent = text;
        cursorFollower.classList.add('is-expanded');
      });
      el.addEventListener('mouseleave', () => {
        cursorFollower.classList.remove('is-expanded');
      });
    });
  }

  // ---------------- 5. Autoplay Real Inline Video When In View ----------------
  function initVideoObserver() {
    if (!inlineVideo) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting;
        if (visible && (lightbox?.hidden ?? true)) {
          inlineVideo.play().catch(() => {});
        } else if (!inlineVideo.paused) {
          inlineVideo.pause();
        }
      },
      { threshold: 0.25 }
    );
    obs.observe(inlineVideo);
  }

  // ---------------- 6. Lightbox (Real Video with Sound & Real Photos) ----------------
  let lastFocused = null;

  function openVideoLightbox() {
    if (!lightbox || !lightboxVideo || !lightboxImg) return;
    lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : defenseVideoCard;
    if (inlineVideo && !inlineVideo.paused) inlineVideo.pause();

    lightboxImg.hidden = true;
    lightboxVideo.hidden = false;
    if (lightboxCap) lightboxCap.textContent = 'Живая защита студенческого проекта · ИНКАТиБ';

    lightbox.hidden = false;
    lightbox.setAttribute('aria-hidden', 'false');
    lightboxClose?.focus();
    lightboxVideo.currentTime = 0;
    lightboxVideo.play().catch(() => {});
  }

  function openPhotoLightbox(src, caption) {
    if (!lightbox || !lightboxVideo || !lightboxImg) return;
    lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!lightboxVideo.paused) lightboxVideo.pause();

    lightboxVideo.hidden = true;
    lightboxImg.src = src;
    lightboxImg.alt = caption || '';
    lightboxImg.hidden = false;
    if (lightboxCap) lightboxCap.textContent = caption || '';

    lightbox.hidden = false;
    lightbox.setAttribute('aria-hidden', 'false');
    lightboxClose?.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    if (lightboxVideo && !lightboxVideo.paused) lightboxVideo.pause();
    if (lastFocused && document.contains(lastFocused)) lastFocused.focus();
    lightbox.hidden = true;
    lightbox.setAttribute('aria-hidden', 'true');
  }

  defenseVideoCard?.addEventListener('click', openVideoLightbox);
  defenseVideoCard?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openVideoLightbox();
    }
  });

  document.querySelectorAll('[data-zoom-src]').forEach((el) => {
    el.addEventListener('click', () => {
      const src = el.getAttribute('data-zoom-src');
      const cap = el.getAttribute('data-zoom-cap') || '';
      if (src) openPhotoLightbox(src, cap);
    });
  });

  lightboxClose?.addEventListener('click', closeLightbox);
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  // ---------------- 7. Lenis + GSAP ScrollTrigger Choreography ----------------
  function initMotionChoreography() {
    const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!hasGSAP || reducedMotion) {
      // Graceful fallback if offline without CDN or reduced motion enabled
      document.querySelectorAll('.scrub-word').forEach((w) => (w.style.opacity = '1'));
      const portal = document.getElementById('heroPortal');
      if (portal) portal.style.clipPath = 'inset(42% 10% 6% 10% round 12px)';
      return;
    }

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    // Sync Lenis smooth inertia directly with GSAP's frame ticker
    if (typeof window.Lenis !== 'undefined') {
      lenis = new window.Lenis({
        lerp: 0.095,
        smoothWheel: true,
        wheelMultiplier: 1,
      });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    }

    // Global top progress bar
    gsap.to(progressBar, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: document.documentElement,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.2,
      },
    });

    // Opening Hero Entrance Timeline
    gsap.from('.hero-line', {
      yPercent: 115,
      duration: 1.25,
      stagger: 0.12,
      ease: 'power4.out',
      delay: 0.35,
    });
    gsap.from('.hero-reveal', {
      opacity: 0,
      y: 18,
      duration: 0.9,
      ease: 'power3.out',
      delay: 0.25,
    });

    // SHOWPIECE 1: Hero Architectural Portal Expansion (Chapter 01)
    const heroTl = gsap.timeline({
      scrollTrigger: {
        trigger: '#ch-01',
        start: 'top top',
        end: '+=135%',
        pin: true,
        scrub: 0.75,
        onEnter: () => setActiveChapter(0),
        onEnterBack: () => setActiveChapter(0),
      },
    });

    heroTl
      .to(
        '#heroPortal',
        {
          clipPath: 'inset(0% 0% 0% 0% round 0px)',
          ease: 'power2.inOut',
        },
        0
      )
      .to(
        '#heroPortalImg',
        {
          scale: 1,
          ease: 'power2.out',
        },
        0
      )
      .to(
        '.ch01-split-left',
        {
          xPercent: -22,
          opacity: 0,
          ease: 'power2.in',
        },
        0
      )
      .to(
        '.ch01-split-right',
        {
          xPercent: 22,
          opacity: 0,
          ease: 'power2.in',
        },
        0
      )
      .to(
        ['.hero-reveal', '#heroWhisper'],
        {
          opacity: 0,
          y: -16,
          ease: 'power1.out',
        },
        0
      )
      .to(
        '#heroPortalCaption',
        {
          opacity: 1,
          y: 0,
          ease: 'power3.out',
        },
        0.42
      );

    // SHOWPIECE 2: Word-by-Word Scrub Lighting (Chapters 02 & 12)
    document.querySelectorAll('[data-scrub-words]').forEach((block) => {
      const words = block.querySelectorAll('.scrub-word');
      gsap.to(words, {
        opacity: 1,
        stagger: 0.06,
        ease: 'none',
        scrollTrigger: {
          trigger: block,
          start: 'top 82%',
          end: 'bottom 48%',
          scrub: 0.4,
        },
      });
    });

    // Stacking Cards Depth Scale (Chapter 02)
    const stackCards = gsap.utils.toArray('.stack-card');
    stackCards.forEach((card, i) => {
      if (i < stackCards.length - 1) {
        gsap.to(card, {
          scale: 0.94 + i * 0.01,
          ease: 'none',
          scrollTrigger: {
            trigger: stackCards[i + 1],
            start: 'top 85%',
            end: 'top 22%',
            scrub: true,
          },
        });
      }
    });

    // SHOWPIECE 3: Pinned 20:80 Clockwork Dial (Chapter 03)
    const dialPractice = document.getElementById('dialPracticeArc');
    if (dialPractice) {
      dialPractice.style.transform = 'rotate(72deg)';
      dialPractice.style.transformOrigin = '180px 180px';
    }

    const ch03Tl = gsap.timeline({
      scrollTrigger: {
        trigger: '#ch-03',
        start: 'top top',
        end: '+=130%',
        pin: true,
        scrub: 0.8,
        onEnter: () => setActiveChapter(2),
        onEnterBack: () => setActiveChapter(2),
      },
    });

    ch03Tl
      .to(
        '#dialTheoryArc',
        {
          strokeDashoffset: 955 - 191, // 20% of 955 circumference
          ease: 'power1.inOut',
          duration: 0.35,
        },
        0
      )
      .to(
        '#dialPracticeArc',
        {
          strokeDashoffset: 955 - 764, // remaining 80% of 955 circumference
          ease: 'power2.out',
          duration: 0.65,
        },
        0.28
      )
      .from(
        '.ch03-pillar',
        {
          y: 44,
          opacity: 0,
          stagger: 0.18,
          duration: 0.5,
          ease: 'power3.out',
        },
        0.12
      );

    // SHOWPIECE 4: Cinema Defense Video Expand & Photo Counter-Parallax (Chapter 04)
    gsap.from('.metric-block', {
      y: 48,
      opacity: 0,
      duration: 0.9,
      stagger: 0.14,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: '.ch04-metrics',
        start: 'top 82%',
      },
    });

    gsap.fromTo(
      '#defenseVideoCard',
      { scale: 0.9, clipPath: 'inset(6% 5% 6% 5%)' },
      {
        scale: 1,
        clipPath: 'inset(0% 0% 0% 0%)',
        ease: 'none',
        scrollTrigger: {
          trigger: '.ch04-showcase',
          start: 'top 85%',
          end: 'center 55%',
          scrub: 0.6,
        },
      }
    );

    gsap.fromTo(
      '.ch04-photo-card',
      { y: 60 },
      {
        y: -48,
        ease: 'none',
        scrollTrigger: {
          trigger: '.ch04-showcase',
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.7,
        },
      }
    );

    // SHOWPIECE 5: Pinned Horizontal Panorama (Chapters 05 -> 06 -> 07 on Desktop)
    const mm = gsap.matchMedia();
    mm.add('(min-width: 961px)', () => {
      const track = document.getElementById('horizontalTrack');
      const wrap = document.getElementById('horizontalWrap');
      if (!track || !wrap) return;

      const hTween = gsap.to(track, {
        xPercent: -66.6667,
        ease: 'none',
        scrollTrigger: {
          trigger: wrap,
          pin: true,
          scrub: 0.9,
          end: () => '+=' + window.innerWidth * 2.3,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            if (p < 0.33) setActiveChapter(4);
            else if (p < 0.67) setActiveChapter(5);
            else setActiveChapter(6);
          },
        },
      });

      horizontalST = hTween.scrollTrigger;

      // Counter-drifting kinetic English ribbons inside Panel 07
      gsap.fromTo(
        '.ribbon--1',
        { xPercent: 12 },
        {
          xPercent: -24,
          ease: 'none',
          scrollTrigger: {
            trigger: '#ch-07',
            containerAnimation: hTween,
            start: 'left right',
            end: 'right left',
            scrub: true,
          },
        }
      );

      gsap.fromTo(
        '.ribbon--2',
        { xPercent: -22 },
        {
          xPercent: 14,
          ease: 'none',
          scrollTrigger: {
            trigger: '#ch-07',
            containerAnimation: hTween,
            start: 'left right',
            end: 'right left',
            scrub: true,
          },
        }
      );

      return () => {
        horizontalST = null;
      };
    });

    // SHOWPIECE 6: Real International Photos Curtain Wipe (Chapter 08)
    gsap.utils.toArray('.curtain-mask').forEach((mask, i) => {
      const img = mask.querySelector('img');
      gsap.fromTo(
        mask,
        { clipPath: 'inset(100% 0% 0% 0%)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 1.15,
          delay: i * 0.12,
          ease: 'power4.out',
          scrollTrigger: {
            trigger: mask,
            start: 'top 86%',
          },
        }
      );
      if (img) {
        gsap.fromTo(
          img,
          { scale: 1.2 },
          {
            scale: 1,
            duration: 1.35,
            delay: i * 0.12,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: mask,
              start: 'top 86%',
            },
          }
        );
      }
    });

    // Chapter 09: Alternating Partner Rows Entrance
    gsap.utils.toArray('.kp-row').forEach((row, i) => {
      gsap.from(row, {
        x: i % 2 === 0 ? -48 : 48,
        opacity: 0,
        duration: 0.85,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: row,
          start: 'top 88%',
        },
      });
    });

    // SHOWPIECE 7: Scrubbed SVG Grant Trajectory Curve (Chapter 10)
    const grantPath = document.getElementById('grantTrajectoryPath');
    if (grantPath && grantPath.getTotalLength) {
      const len = grantPath.getTotalLength();
      grantPath.style.strokeDasharray = String(len);
      grantPath.style.strokeDashoffset = String(len);

      gsap.to(grantPath, {
        strokeDashoffset: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: '.trajectory-stage',
          start: 'top 80%',
          end: 'bottom 45%',
          scrub: 0.6,
        },
      });
    }

    // Chapter 11: 3D Perspective Admission Cards
    gsap.from('.adm-card', {
      y: 64,
      rotationX: 22,
      opacity: 0,
      duration: 0.95,
      stagger: 0.12,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: '.admission-grid',
        start: 'top 84%',
      },
    });

    // Chapter 13: Grand Community Finale Zoom-Out
    gsap.fromTo(
      '#finaleBgImg',
      { scale: 1.18 },
      {
        scale: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: '#ch-13',
          start: 'top bottom',
          end: 'bottom bottom',
          scrub: 0.8,
        },
      }
    );

    // Chapter Tracking Triggers for Non-Horizontal Chapters
    CHAPTERS.forEach((ch, idx) => {
      if (typeof ch.hIndex === 'number' && window.innerWidth > 960) return;
      const el = document.getElementById(ch.id);
      if (!el) return;
      ScrollTrigger.create({
        trigger: el,
        start: 'top 52%',
        end: 'bottom 52%',
        onEnter: () => setActiveChapter(idx),
        onEnterBack: () => setActiveChapter(idx),
      });
    });

    window.addEventListener('load', () => {
      ScrollTrigger.refresh();
    });
  }

  // ---------------- 8. Smooth Anchor & Presentation Keyboard Controls ----------------
  document.getElementById('cornerBrand')?.addEventListener('click', (e) => {
    e.preventDefault();
    scrollToChapter(0);
  });

  document.getElementById('backToTopLink')?.addEventListener('click', (e) => {
    e.preventDefault();
    scrollToChapter(0);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeLightbox();
      return;
    }
    if (lightbox && !lightbox.hidden) return;

    if (e.key === 'ArrowRight' || e.key === 'PageDown') {
      e.preventDefault();
      scrollToChapter(currentChapterIdx + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      scrollToChapter(currentChapterIdx - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      scrollToChapter(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      scrollToChapter(CHAPTERS.length - 1);
    }
  });

  // ---------------- Boot ----------------
  initGlobeCanvas();
  initCursorFollower();
  initVideoObserver();
  initMotionChoreography();

  const finishPreloader = () => {
    preloader?.classList.add('is-done');
  };
  window.addEventListener('load', () => setTimeout(finishPreloader, 350));
  setTimeout(finishPreloader, 950);
})();
