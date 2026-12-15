/* ==========================================================================
   ИНКАТиБ — Standby Auto-Carousel + Lenis & GSAP ScrollTrigger Engine
   ========================================================================== */

(() => {
  'use strict';

  const CHAPTERS = [
    { id: 'ch-01', num: '01', title: 'Режим ожидания', chrome: 'dark' },
    { id: 'ch-02', num: '02', title: 'Направления и стек', chrome: 'light' },
    { id: 'ch-03', num: '03', title: 'Практика 20/80', chrome: 'dark' },
    { id: 'ch-04', num: '04', title: '5 успешных проектов', chrome: 'light' },
    { id: 'ch-05', num: '05', title: 'Хакатон и StudEXPO', chrome: 'dark' },
    { id: 'ch-06', num: '06', title: 'English Day', chrome: 'dark' },
    { id: 'ch-07', num: '07', title: 'Будущее колледжа', chrome: 'light' },
    { id: 'ch-08', num: '08', title: 'Контакты', chrome: 'dark' },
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

      if (captionEl) {
        captionEl.textContent = slides[idx].getAttribute('data-caption') || '';
      }

      bars.forEach((b, i) => {
        b.classList.remove('is-running', 'is-done');
        // Force reflow on active bar so CSS keyframe restarts cleanly
        if (i < idx) {
          b.classList.add('is-done');
        } else if (i === idx) {
          void b.offsetWidth;
          b.classList.add('is-running');
        }
      });

      clearTimeout(timer);
      timer = setTimeout(() => showStandby(idx + 1), 4500);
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

  function scrollToChapter(idx) {
    const clamped = Math.max(0, Math.min(CHAPTERS.length - 1, idx));
    const el = document.getElementById(CHAPTERS[clamped].id);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY;
    if (lenis) {
      lenis.scrollTo(y, { duration: 1.15 });
    } else {
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  }

  // ---------------- 3. Magnetic Cursor Follower ----------------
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

  // ---------------- 4. Autoplay All 3 Inline Muted Videos When Visible ----------------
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
      { threshold: 0.2 }
    );
    autoVideos.forEach((v) => obs.observe(v));
  }

  // ---------------- 5. Unified Cinema Lightbox (Videos with Sound & Photos) ----------------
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
    if (lightboxVideo.getAttribute('src') !== src) {
      lightboxVideo.src = src;
    }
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
    const open = () => {
      openVideoLightbox(
        card.getAttribute('data-video-src'),
        card.getAttribute('data-video-poster'),
        card.getAttribute('data-video-cap'),
        card
      );
    };
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
  });

  document.querySelectorAll('[data-zoom-src]').forEach((fig) => {
    fig.addEventListener('click', () => {
      openPhotoLightbox(
        fig.getAttribute('data-zoom-src'),
        fig.getAttribute('data-zoom-cap'),
        fig
      );
    });
  });

  lightboxClose?.addEventListener('click', closeLightbox);
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  // ---------------- 6. Lenis + GSAP ScrollTrigger Choreography ----------------
  function initMotion() {
    const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!hasGSAP || reduced) return;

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

    // Top Progress Bar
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

    // Slide 01 Hero Entrance
    gsap.from('.hero-line', {
      yPercent: 112,
      duration: 1.15,
      stagger: 0.12,
      ease: 'power4.out',
      delay: 0.3,
    });
    gsap.from('.hero-reveal', {
      opacity: 0,
      y: 18,
      duration: 0.9,
      stagger: 0.1,
      ease: 'power3.out',
      delay: 0.2,
    });

    // Slide 02 Stack List Stagger
    gsap.from('.stack-list li', {
      y: 26,
      opacity: 0,
      duration: 0.7,
      stagger: 0.06,
      ease: 'power3.out',
      scrollTrigger: { trigger: '#ch-02', start: 'top 76%' },
    });

    // Slide 03 Animated 20/80 Circular Dial
    const dialPractice = document.getElementById('dialPracticeArc');
    if (dialPractice) {
      dialPractice.style.transform = 'rotate(72deg)';
      dialPractice.style.transformOrigin = '180px 180px';
    }

    const dialTl = gsap.timeline({
      scrollTrigger: {
        trigger: '#ch-03',
        start: 'top 65%',
      },
    });
    dialTl
      .to('#dialTheoryArc', { strokeDashoffset: 955 - 191, duration: 0.8, ease: 'power2.out' }, 0)
      .to('#dialPracticeArc', { strokeDashoffset: 955 - 764, duration: 1.2, ease: 'power3.out' }, 0.35)
      .from('.kpi-cell', { y: 24, opacity: 0, stagger: 0.1, duration: 0.65, ease: 'power3.out' }, 0.2);

    // Slide 04: 5 Successful Projects Stagger
    gsap.from('.proj-item', {
      x: -34,
      opacity: 0,
      duration: 0.75,
      stagger: 0.09,
      ease: 'power3.out',
      scrollTrigger: { trigger: '.projects-list', start: 'top 80%' },
    });

    // Slide 06: Kinetic English Ribbon Scrub
    gsap.fromTo(
      '.ribbon--1',
      { xPercent: 8 },
      {
        xPercent: -24,
        ease: 'none',
        scrollTrigger: {
          trigger: '#ch-06',
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.7,
        },
      }
    );

    // Slide 07: Future Pillars
    gsap.from('.future-card', {
      y: 42,
      opacity: 0,
      duration: 0.8,
      stagger: 0.1,
      ease: 'power3.out',
      scrollTrigger: { trigger: '.future-pillars', start: 'top 82%' },
    });

    // Curtain Reveal on All Real Photos
    gsap.utils.toArray('.curtain-mask').forEach((mask, i) => {
      const img = mask.querySelector('img');
      gsap.fromTo(
        mask,
        { clipPath: 'inset(100% 0% 0% 0%)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 1.05,
          delay: (i % 3) * 0.1,
          ease: 'power4.out',
          scrollTrigger: { trigger: mask, start: 'top 86%' },
        }
      );
      if (img) {
        gsap.fromTo(
          img,
          { scale: 1.16 },
          {
            scale: 1,
            duration: 1.25,
            ease: 'power3.out',
            scrollTrigger: { trigger: mask, start: 'top 86%' },
          }
        );
      }
    });

    // Slide 08: Finale Zoom-Out
    gsap.fromTo(
      '#finaleBgImg',
      { scale: 1.15 },
      {
        scale: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: '#ch-08',
          start: 'top bottom',
          end: 'bottom bottom',
          scrub: 0.7,
        },
      }
    );

    // Track Active Chapter
    CHAPTERS.forEach((ch, idx) => {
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

  // ---------------- 7. Keyboard & Anchor Controls ----------------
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
  initCursor();
  initAutoVideos();
  initMotion();

  const finishPreloader = () => preloader?.classList.add('is-done');
  window.addEventListener('load', () => setTimeout(finishPreloader, 300));
  setTimeout(finishPreloader, 900);
})();
