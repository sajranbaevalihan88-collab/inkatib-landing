/* ==========================================================================
   ИНКАТиБ — Restored V3 GSAP/Lenis Engine + Standby Auto-Carousel
   ========================================================================== */

(() => {
  'use strict';

  const CHAPTERS = [
    { id: 'ch-01', num: '01', title: 'Режим ожидания', chrome: 'dark' },
    { id: 'ch-02', num: '02', title: 'Направления и 20/80', chrome: 'dark' },
    { id: 'ch-03', num: '03', title: '5 успешных проектов', chrome: 'light' },
    { id: 'ch-04', num: '04', title: 'Хакатон и StudEXPO', chrome: 'dark', hIndex: 0 },
    { id: 'ch-05', num: '05', title: 'English Day', chrome: 'dark', hIndex: 1 },
    { id: 'ch-06', num: '06', title: 'Будущее колледжа', chrome: 'light', hIndex: 2 },
    { id: 'ch-07', num: '07', title: 'Благодарим за внимание', chrome: 'dark' },
  ];

  const preloader = document.getElementById('preloader');
  const progressBar = document.getElementById('scrollProgressBar');
  const folioNum = document.getElementById('folioNum');
  const chapterRail = document.getElementById('chapterRail');
  const cursorFollower = document.getElementById('cursorFollower');
  const cursorLabel = document.getElementById('cursorLabel');

  const lightbox = document.getElementById('lightbox');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxVideo = document.getElementById('lightboxVideo');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCap = document.getElementById('lightboxCap');

  let currentChapterIdx = 0;
  let lenis = null;
  let horizontalST = null;

  // ---------------- 1. Slide 01 Standby Auto-Carousel ----------------
  function initStandbyCarousel() {
    const slides = Array.from(document.querySelectorAll('.standby-slide'));
    const barsWrap = document.getElementById('standbyBars');
    const captionEl = document.getElementById('standbyCaption');
    if (!slides.length) return;

    const bars = [];
    if (barsWrap) {
      barsWrap.innerHTML = '';
      slides.forEach((_, i) => {
        const bar = document.createElement('div');
        bar.className = 'standby-bar';
        bar.innerHTML = '<i></i>';
        bar.addEventListener('click', () => showStandby(i));
        barsWrap.appendChild(bar);
        bars.push(bar);
      });
    }

    let idx = 0;
    let timer = null;

    function showStandby(nextIdx) {
      idx = (nextIdx + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('is-active', i === idx));
      if (captionEl) captionEl.textContent = slides[idx].getAttribute('data-caption') || '';

      bars.forEach((b, i) => {
        b.classList.remove('is-running', 'is-done');
        if (i < idx) {
          b.classList.add('is-done');
        } else if (i === idx) {
          void b.offsetWidth;
          b.classList.add('is-running');
        }
      });

      clearTimeout(timer);
      timer = setTimeout(() => showStandby(idx + 1), 4200);
    }

    showStandby(0);
  }

  // ---------------- 2. Right-Edge Chapter Rail ----------------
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

    if (typeof ch.hIndex === 'number' && horizontalST && window.innerWidth > 960) {
      const start = horizontalST.start;
      const end = horizontalST.end;
      return start + (end - start) * (ch.hIndex / 2);
    }

    const el = document.getElementById(ch.id);
    if (!el) return 0;
    return el.getBoundingClientRect().top + window.scrollY;
  }

  function scrollToChapter(idx) {
    const clamped = Math.max(0, Math.min(CHAPTERS.length - 1, idx));
    const y = getChapterScrollTarget(clamped);
    if (lenis) lenis.scrollTo(y, { duration: 1.2 });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  }

  // ---------------- 3. Split Scrub Words ----------------
  document.querySelectorAll('[data-scrub-words]').forEach((el) => {
    const text = el.textContent.trim().replace(/\s+/g, ' ');
    el.innerHTML = text
      .split(' ')
      .map((w) => `<span class="scrub-word">${w}</span>`)
      .join(' ');
  });

  // ---------------- 4. 3D Rotating Spiral Globe Canvas (Restored V3!) ----------------
  function initGlobeCanvas() {
    const canvas = document.getElementById('globeCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
      const cy = height * 0.44;
      const radius = Math.min(width, height) * 0.38;
      const tiltX = 0.32 + mouseTiltY;
      const cosX = Math.cos(tiltX);
      const sinX = Math.sin(tiltX);

      ctx.lineWidth = 1.15;
      const turns = 7.5;
      const steps = 360;

      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const phi = (t - 0.5) * Math.PI * 0.92;
        const theta = t * Math.PI * 2 * turns + rotY + mouseTiltX;
        const rLat = Math.cos(phi) * radius;
        const x3 = Math.cos(theta) * rLat;
        const y3 = Math.sin(phi) * radius;
        const z3 = Math.sin(theta) * rLat;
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

      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.03, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(246, 242, 233, 0.07)';
      ctx.stroke();
    }
    requestAnimationFrame(draw);
  }

  // ---------------- 5. Magnetic Cursor ----------------
  function initCursor() {
    if (!cursorFollower || window.matchMedia('(hover: none)').matches) return;
    let cx = window.innerWidth / 2;
    let cy = window.innerHeight / 2;
    let tx = cx;
    let ty = cy;
    let visible = false;

    window.addEventListener(
      'mousemove',
      (e) => {
        tx = e.clientX;
        ty = e.clientY;
        if (!visible) {
          visible = true;
          cx = tx;
          cy = ty;
          cursorFollower.classList.add('is-visible');
        }
      },
      { passive: true }
    );

    const loop = () => {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      cursorFollower.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);

    document.querySelectorAll('[data-cursor]').forEach((el) => {
      el.addEventListener('mouseenter', () => {
        if (cursorLabel) cursorLabel.textContent = el.getAttribute('data-cursor') || '';
        cursorFollower.classList.add('is-expanded');
      });
      el.addEventListener('mouseleave', () => {
        cursorFollower.classList.remove('is-expanded');
      });
    });
  }

  // ---------------- 6. Autoplay Inline Muted Videos ----------------
  const autoVideos = Array.from(document.querySelectorAll('.auto-video'));
  function initAutoVideos() {
    if (!autoVideos.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const vid = entry.target;
          if (entry.isIntersecting && (lightbox?.hidden ?? true)) {
            vid.play().catch(() => {});
          } else if (!vid.paused) {
            vid.pause();
          }
        });
      },
      { threshold: 0.15 }
    );
    autoVideos.forEach((v) => obs.observe(v));
  }

  // ---------------- 7. Lightbox ----------------
  let lastTrigger = null;

  function openVideoLightbox(src, poster, caption, triggerEl) {
    if (!lightbox || !lightboxVideo || !lightboxImg) return;
    lastTrigger = triggerEl || (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    autoVideos.forEach((v) => {
      if (!v.paused) v.pause();
    });

    lightboxImg.hidden = true;
    lightboxVideo.hidden = false;
    lightboxVideo.poster = poster || '';
    if (lightboxVideo.getAttribute('src') !== src) lightboxVideo.src = src;
    lightboxVideo.currentTime = 0;
    if (lightboxCap) lightboxCap.textContent = caption || '';

    lightbox.hidden = false;
    lightbox.setAttribute('aria-hidden', 'false');
    lightboxClose?.focus();
    lightboxVideo.play().catch(() => {});
  }

  function openPhotoLightbox(src, caption, triggerEl) {
    if (!lightbox || !lightboxVideo || !lightboxImg) return;
    lastTrigger = triggerEl || (document.activeElement instanceof HTMLElement ? document.activeElement : null);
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
    if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus();
    lightbox.hidden = true;
    lightbox.setAttribute('aria-hidden', 'true');
  }

  document.querySelectorAll('[data-video-src]').forEach((card) => {
    const open = () =>
      openVideoLightbox(
        card.getAttribute('data-video-src'),
        card.getAttribute('data-video-poster'),
        card.getAttribute('data-video-cap'),
        card
      );
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
  });

  document.querySelectorAll('[data-zoom-src]').forEach((fig) => {
    fig.addEventListener('click', () =>
      openPhotoLightbox(fig.getAttribute('data-zoom-src'), fig.getAttribute('data-zoom-cap'), fig)
    );
  });

  lightboxClose?.addEventListener('click', closeLightbox);
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  // ---------------- 8. Restored V3 Lenis + GSAP ScrollTrigger Choreography ----------------
  function initMotion() {
    const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!hasGSAP || reduced) {
      document.querySelectorAll('.scrub-word').forEach((w) => (w.style.opacity = '1'));
      return;
    }

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    if (typeof window.Lenis !== 'undefined') {
      lenis = new window.Lenis({
        lerp: 0.095,
        smoothWheel: true,
        wheelMultiplier: 1,
      });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    // Global Progress Bar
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

    // Hero Entrance
    gsap.from('.hero-line', {
      yPercent: 115,
      duration: 1.2,
      stagger: 0.12,
      ease: 'power4.out',
      delay: 0.3,
    });
    gsap.from('.hero-reveal', {
      opacity: 0,
      y: 18,
      duration: 0.9,
      ease: 'power3.out',
      delay: 0.2,
    });

    // V3 SHOWPIECE 1: Pinned Portal Expansion (Chapter 01)
    const heroTl = gsap.timeline({
      scrollTrigger: {
        trigger: '#ch-01',
        start: 'top top',
        end: '+=130%',
        pin: true,
        scrub: 0.75,
        onEnter: () => setActiveChapter(0),
        onEnterBack: () => setActiveChapter(0),
      },
    });

    heroTl
      .to('#heroPortal', { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power2.inOut' }, 0)
      .to('.ch01-split-left', { xPercent: -22, opacity: 0, ease: 'power2.in' }, 0)
      .to('.ch01-split-right', { xPercent: 22, opacity: 0, ease: 'power2.in' }, 0)
      .to(['.hero-reveal', '#heroWhisper'], { opacity: 0, y: -16, ease: 'power1.out' }, 0);

    // V3 SHOWPIECE 2: Pinned 20/80 Clockwork Dial (Chapter 02)
    const dialPractice = document.getElementById('dialPracticeArc');
    if (dialPractice) {
      dialPractice.style.transform = 'rotate(72deg)';
      dialPractice.style.transformOrigin = '180px 180px';
    }

    const ch02Tl = gsap.timeline({
      scrollTrigger: {
        trigger: '#ch-02',
        start: 'top top',
        end: '+=120%',
        pin: true,
        scrub: 0.8,
        onEnter: () => setActiveChapter(1),
        onEnterBack: () => setActiveChapter(1),
      },
    });

    ch02Tl
      .to('#dialTheoryArc', { strokeDashoffset: 955 - 191, ease: 'power1.inOut', duration: 0.35 }, 0)
      .to('#dialPracticeArc', { strokeDashoffset: 955 - 764, ease: 'power2.out', duration: 0.65 }, 0.28)
      .from('.track-row', { y: 36, opacity: 0, stagger: 0.16, duration: 0.5, ease: 'power3.out' }, 0.1);

    // V3 SHOWPIECE 3: Word-by-Word Scrub + Sticky Stacking Project Cards (Chapter 03)
    document.querySelectorAll('[data-scrub-words]').forEach((block) => {
      gsap.to(block.querySelectorAll('.scrub-word'), {
        opacity: 1,
        stagger: 0.06,
        ease: 'none',
        scrollTrigger: { trigger: block, start: 'top 82%', end: 'bottom 48%', scrub: 0.4 },
      });
    });

    const stackCards = gsap.utils.toArray('.stack-card');
    stackCards.forEach((card, i) => {
      if (i < stackCards.length - 1) {
        gsap.to(card, {
          scale: 0.94 + i * 0.01,
          ease: 'none',
          scrollTrigger: {
            trigger: stackCards[i + 1],
            start: 'top 84%',
            end: 'top 22%',
            scrub: true,
          },
        });
      }
    });

    // V3 SHOWPIECE 4: Pinned Horizontal Panorama (Chapters 04 -> 05 -> 06 on Desktop)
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
            if (p < 0.33) setActiveChapter(3);
            else if (p < 0.67) setActiveChapter(4);
            else setActiveChapter(5);
          },
        },
      });

      horizontalST = hTween.scrollTrigger;

      gsap.fromTo(
        '.ribbon--1',
        { xPercent: 10 },
        {
          xPercent: -24,
          ease: 'none',
          scrollTrigger: { trigger: '#ch-05', containerAnimation: hTween, start: 'left right', end: 'right left', scrub: true },
        }
      );

      gsap.fromTo(
        '.ribbon--2',
        { xPercent: -20 },
        {
          xPercent: 14,
          ease: 'none',
          scrollTrigger: { trigger: '#ch-05', containerAnimation: hTween, start: 'left right', end: 'right left', scrub: true },
        }
      );

      return () => {
        horizontalST = null;
      };
    });

    // Finale Zoom-Out (Chapter 07)
    gsap.fromTo(
      '#finaleBgImg',
      { scale: 1.15 },
      {
        scale: 1,
        ease: 'none',
        scrollTrigger: { trigger: '#ch-07', start: 'top bottom', end: 'bottom bottom', scrub: 0.8 },
      }
    );

    // Chapter Tracking Triggers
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

    window.addEventListener('load', () => ScrollTrigger.refresh());
  }

  // ---------------- 9. Keyboard & Anchor Navigation ----------------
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
  initStandbyCarousel();
  initGlobeCanvas();
  initCursor();
  initAutoVideos();
  initMotion();

  const finishPreloader = () => preloader?.classList.add('is-done');
  window.addEventListener('load', () => setTimeout(finishPreloader, 320));
  setTimeout(finishPreloader, 920);
})();
