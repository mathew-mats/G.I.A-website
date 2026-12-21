/* ==========================================================
   GADHAFI INTEGRATED ACADEMY — Main JavaScript
   ========================================================== */

document.addEventListener('DOMContentLoaded', function () {

  /* =========================================================
     1. MOBILE MENU TOGGLE
     ========================================================= */
  const menuToggle = document.getElementById('menu-toggle');
  const navLinks   = document.getElementById('nav-links');

  if (menuToggle && navLinks) {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.addEventListener('click', function () {
      navLinks.classList.toggle('active');
      menuToggle.setAttribute('aria-expanded', navLinks.classList.contains('active'));
    });
    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('active');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* =========================================================
     2. AUTO-HIGHLIGHT ACTIVE NAV LINK
     ========================================================= */
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPage) link.classList.add('active');
  });

  /* =========================================================
     3. GALLERY LIGHTBOX
     ========================================================= */
  const galleryItems = document.querySelectorAll('.gallery-item');
  const lightbox     = document.getElementById('lightbox');

  if (galleryItems.length && lightbox) {

    const lightboxImg      = lightbox.querySelector('.lightbox-image-wrap img');
    const captionText      = lightbox.querySelector('.caption-text');
    const captionCounter   = lightbox.querySelector('.caption-counter');
    const btnPrev          = lightbox.querySelector('.lightbox-nav.prev');
    const btnNext          = lightbox.querySelector('.lightbox-nav.next');
    const btnClose         = lightbox.querySelector('.lightbox-close');

    let currentIndex = 0;
    let visibleItems = [];

    /* Build the list of visible items (respects filters) */
    function refreshVisibleItems() {
      visibleItems = Array.from(galleryItems).filter(
        item => !item.classList.contains('hidden')
      );
    }

    /* Open lightbox at a specific gallery-item index */
    function openLightbox(index) {
      refreshVisibleItems();
      if (!visibleItems.length) return;

      currentIndex = Math.max(0, Math.min(index, visibleItems.length - 1));
      updateLightbox();
      lightbox.classList.add('open');
      document.body.classList.add('lightbox-open');
    }

    /* Close lightbox */
    function closeLightbox() {
      lightbox.classList.remove('open');
      document.body.classList.remove('lightbox-open');
      // Clear image src after fade-out so no flash on next open
      setTimeout(() => { lightboxImg.src = ''; }, 300);
    }

    /* Move to previous / next */
    function showPrev() {
      if (!visibleItems.length) return;
      currentIndex = (currentIndex - 1 + visibleItems.length) % visibleItems.length;
      updateLightbox();
    }
    function showNext() {
      if (!visibleItems.length) return;
      currentIndex = (currentIndex + 1) % visibleItems.length;
      updateLightbox();
    }

    /* Render current image + caption + counter */
    function updateLightbox() {
      const item  = visibleItems[currentIndex];
      const img   = item.querySelector('img');
      const cap   = item.dataset.caption || img.getAttribute('alt') || '';
      const label = item.dataset.label || '';

      // Fade out, swap, fade in
      lightboxImg.classList.remove('loaded');
      const newSrc = img.getAttribute('src');
      const preload = new Image();
      preload.onload = function () {
        lightboxImg.src = newSrc;
        lightboxImg.alt = img.getAttribute('alt') || '';
        requestAnimationFrame(() => lightboxImg.classList.add('loaded'));
      };
      preload.src = newSrc;

      // Caption
      if (label) {
        captionText.innerHTML = '<strong>' + label + '</strong>' + cap;
      } else {
        captionText.innerHTML = '<strong>' + cap + '</strong>';
      }
      // Counter
      captionCounter.textContent = (currentIndex + 1) + ' / ' + visibleItems.length;
    }

    /* Attach click handlers to gallery items */
    galleryItems.forEach((item, i) => {
      item.addEventListener('click', () => {
        refreshVisibleItems();
        const visibleIndex = visibleItems.indexOf(item);
        openLightbox(visibleIndex);
      });
    });

    /* Controls */
    btnPrev.addEventListener('click', (e) => { e.stopPropagation(); showPrev(); });
    btnNext.addEventListener('click', (e) => { e.stopPropagation(); showNext(); });
    btnClose.addEventListener('click', closeLightbox);

    /* Click backdrop to close (but not when clicking the image) */
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    /* Keyboard navigation */
    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('open')) return;
      if (e.key === 'Escape')     closeLightbox();
      if (e.key === 'ArrowLeft')  showPrev();
      if (e.key === 'ArrowRight') showNext();
    });

    /* =========================================================
       GALLERY FILTERS (optional — only runs if filters exist)
       ========================================================= */
    const filterButtons = document.querySelectorAll('.gallery-filter');
    if (filterButtons.length) {
      filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
          filterButtons.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');

          const filter = btn.dataset.filter;
          galleryItems.forEach(item => {
            if (filter === 'all' || item.dataset.category === filter) {
              item.classList.remove('hidden');
            } else {
              item.classList.add('hidden');
            }
          });
          refreshVisibleItems();
        });
      });
    }

    /* Light swipe support (touch) */
    let touchStartX = 0;
    let touchEndX = 0;
    lightbox.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    lightbox.addEventListener('touchend', (e) => {
      touchEndX = e.changedTouches[0].screenX;
      const diff = touchEndX - touchStartX;
      if (Math.abs(diff) > 60) {
        if (diff > 0) showPrev();
        else showNext();
      }
    }, { passive: true });
  }

});

/* ==========================================================
   PROGRAMS SLIDER — Arrows + Dots + Autoplay
   ========================================================== */
document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('.programs-slider-wrap').forEach(function (wrap) {
    const slider = wrap.querySelector('.programs-slider');
    const prevBtn = wrap.querySelector('.slider-arrow.prev');
    const nextBtn = wrap.querySelector('.slider-arrow.next');
    const dotsWrap = wrap.querySelector('.slider-dots');
    if (!slider) return;

    const cards = slider.querySelectorAll('.program-card');
    if (!cards.length) return;

    const AUTOPLAY_DELAY = 4000;    // ms between slides
    const PAUSE_ON_HOVER = true;    // pause when user hovers

    let autoplayTimer = null;
    let isPaused = false;

    /* Build dots */
    const dots = [];
    if (dotsWrap) {
      cards.forEach(function (_, i) {
        const b = document.createElement('button');
        b.setAttribute('aria-label', 'Go to card ' + (i + 1));
        b.addEventListener('click', function () {
          scrollToCard(i, true);
        });
        dotsWrap.appendChild(b);
        dots.push(b);
      });
    }

    function cardStep() {
      const first = cards[0];
      const style = window.getComputedStyle(slider);
      const gap = parseInt(style.gap) || 0;
      return first.offsetWidth + gap;
    }

    function currentIndex() {
      const step = cardStep();
      return Math.round(slider.scrollLeft / step);
    }

    function maxIndex() {
      // How many steps can we scroll to before hitting the end
      const step = cardStep();
      const maxScroll = slider.scrollWidth - slider.clientWidth;
      return Math.ceil(maxScroll / step);
    }

    function scrollToCard(i, userAction) {
      const max = maxIndex();
      const target = Math.max(0, Math.min(i, max));
      slider.scrollTo({ left: target * cardStep(), behavior: 'smooth' });

      // If user clicked a dot, restart autoplay timer
      if (userAction) restartAutoplay();
    }

    function updateUI() {
      if (prevBtn) prevBtn.disabled = slider.scrollLeft <= 4;
      if (nextBtn) nextBtn.disabled =
        slider.scrollLeft + slider.clientWidth >= slider.scrollWidth - 4;

      const idx = currentIndex();
      dots.forEach(function (d, i) {
        d.classList.toggle('active', i === Math.min(idx, dots.length - 1));
      });
    }

    /* ---- Autoplay ---- */
    function nextSlide() {
      if (isPaused) return;
      const idx = currentIndex();
      const max = maxIndex();
      // If at end, go back to start
      if (idx >= max) {
        slider.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        scrollToCard(idx + 1);
      }
    }

    function startAutoplay() {
      stopAutoplay();
      autoplayTimer = setInterval(nextSlide, AUTOPLAY_DELAY);
    }

    function stopAutoplay() {
      if (autoplayTimer) { clearInterval(autoplayTimer); autoplayTimer = null; }
    }

    function restartAutoplay() {
      stopAutoplay();
      startAutoplay();
    }

    /* Pause when user interacts */
    if (PAUSE_ON_HOVER) {
      wrap.addEventListener('mouseenter', function () { isPaused = true; });
      wrap.addEventListener('mouseleave', function () { isPaused = false; });
      wrap.addEventListener('touchstart', function () {
        isPaused = true;
        // Resume 6s after touch ends
        setTimeout(function () { isPaused = false; }, 6000);
      }, { passive: true });
    }

    /* Pause when tab not focused (saves battery) */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopAutoplay();
      else startAutoplay();
    });

    /* Arrows */
    if (prevBtn) prevBtn.addEventListener('click', function () {
      scrollToCard(Math.max(0, currentIndex() - 1), true);
    });
    if (nextBtn) nextBtn.addEventListener('click', function () {
      scrollToCard(Math.min(maxIndex(), currentIndex() + 1), true);
    });

    slider.addEventListener('scroll', updateUI, { passive: true });
    window.addEventListener('resize', updateUI);

    updateUI();
    startAutoplay();
  });
});

/* ==========================================================


/* ==========================================================
   SCROLL REVEAL ENGINE
   Auto-applies animations to known sections.
   Also honours any manual data-animate / data-stagger attributes.
   ========================================================== */
document.addEventListener('DOMContentLoaded', function () {

  if (!('IntersectionObserver' in window)) {
    /* Old browser: just show everything */
    document.querySelectorAll('[data-animate], [data-stagger]')
      .forEach(el => el.classList.add('in-view'));
    return;
  }

  /* ---- 1. Auto-tag sections (no HTML edit needed) ---- */

  // Headings → fade-up + divider grow
  document.querySelectorAll('.section-heading')
    .forEach(el => el.setAttribute('data-animate', 'fade-up'));

  // Stagger grids
  document.querySelectorAll(
    '.programs-slider, .news-grid, .news-page-grid, ' +
    '.mvv-grid, .process-grid, .highlights-grid, .info-strip-grid, ' +
    '.gallery-grid, .subjects-grid, .leadership-grid, .skills-list, ' +
    '.counters-grid'
  ).forEach(el => el.setAttribute('data-stagger', ''));

  // Individual section blocks → fade-up
  document.querySelectorAll(
    '.welcome-text, .why-us-text, .news-header, ' +
    '.about-text, .academic-text, .admissions-text, ' +
    '.faq-list, .contact-info, .contact-form, ' +
    '.cta-strip .container, .map-split'
  ).forEach(el => el.setAttribute('data-animate', 'fade-up'));

  // Images → clip + zoom reveal
  document.querySelectorAll(
    '.welcome-image, .about-image, .academic-image, .admissions-image'
  ).forEach(el => el.setAttribute('data-animate', 'image-reveal'));

  // Counter cards → pop
  document.querySelectorAll('.counter-card')
    .forEach(el => el.setAttribute('data-animate', 'fade-up'));

  // Featured article (news page) → zoom-out
  document.querySelectorAll('.featured-card')
    .forEach(el => el.setAttribute('data-animate', 'zoom-in'));

  // Events items → slide from right
  document.querySelectorAll('.event-item')
    .forEach(el => el.setAttribute('data-animate', 'fade-right'));

  // Leadership cards → fade-up (also inside stagger grid)
  document.querySelectorAll('.leader-card')
    .forEach(el => el.setAttribute('data-animate', 'fade-up'));

  /* ---- 2. Observe everything ---- */
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -60px 0px'
  });

  document.querySelectorAll('[data-animate], [data-stagger]')
    .forEach(el => observer.observe(el));

  /* ---- 3. Reset animations when element leaves viewport (optional) ---- */
  // Uncomment the block below if you want animations to replay every scroll.
  /*
  const replayObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) entry.target.classList.remove('in-view');
    });
  }, { threshold: 0.05 });
  document.querySelectorAll('[data-animate], [data-stagger]')
    .forEach(el => replayObserver.observe(el));
  */

  /* ---- 4. Hero parallax (subtle) ---- */
  const hero = document.querySelector('.hero');
  if (hero && window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      if (y < 800) {
        hero.style.backgroundPosition = `center ${y * 0.3}px`;
      }
    }, { passive: true });
  }

  /* ---- 5. Number count-up for counters (if you want real numbers) ---- */
  // Works only on numeric .count values. Non-numeric ("O & A", "DIT", "Kampala")
  // are skipped automatically.
  const countObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target.querySelector('.count');
      if (!el) return;
      const raw = el.textContent.trim();
      const match = raw.match(/^(\d+)(%?)$/);
      if (!match) return; // skip non-numeric
      const target = parseInt(match[1], 10);
      const suffix = match[2] || '';
      const dur = 1400;
      const start = performance.now();
      function tick(now) {
        const t = Math.min((now - start) / dur, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (t < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
      countObserver.unobserve(entry.target);
    });
  }, { threshold: 0.4 });

  document.querySelectorAll('.counter-card').forEach(card => {
    countObserver.observe(card);
  });

  /* ---- 6. Smooth re-trigger on hash navigation ---- */
  window.addEventListener('hashchange', () => {
    const target = document.querySelector(location.hash);
    if (target && target.hasAttribute('data-animate')) {
      target.classList.add('in-view');
    }
  });

});