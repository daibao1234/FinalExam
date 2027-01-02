(function () {
  const prefersReduced =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer =
    window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  const nav = document.getElementById('landing-nav');
  const progressBar = document.getElementById('scroll-progress');
  const heroBg = document.getElementById('hero-parallax');
  const pageTransition = document.getElementById('page-transition');

  // 1. Mobile Drawer
  const menuBtn = document.getElementById('l-menu-btn');
  const drawer = document.getElementById('l-drawer');
  const drawerClose = document.getElementById('l-drawer-close');
  const drawerBackdrop = document.getElementById('l-drawer-backdrop');

  function setDrawer(open) {
    if (!drawer || !drawerBackdrop || !menuBtn) return;
    drawer.classList.toggle('open', open);
    drawerBackdrop.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (menuBtn) menuBtn.addEventListener('click', () => setDrawer(true));
  if (drawerClose) drawerClose.addEventListener('click', () => setDrawer(false));
  if (drawerBackdrop) {
    drawerBackdrop.addEventListener('click', () => setDrawer(false));
  }
  document.querySelectorAll('[data-drawer-close]').forEach((el) => {
    el.addEventListener('click', () => setDrawer(false));
  });

  // 2. Smooth Scroll & Active Nav + Scroll Progress + Hero Parallax
  const navLinks = Array.from(document.querySelectorAll('[data-nav-section]'));
  const sections = navLinks
    .map((link) => {
      const id = link.getAttribute('data-nav-section');
      const el = document.getElementById(id);
      return el ? { id, el, link } : null;
    })
    .filter(Boolean);

  let ticking = false;

  function onScrollUpdate() {
    const y = window.scrollY || window.pageYOffset || 0;
    const docHeight =
      document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, Math.max(0, (y / docHeight) * 100)) : 0;

    if (progressBar) {
      progressBar.style.width = `${pct.toFixed(2)}%`;
    }

    if (nav) {
      nav.classList.toggle('is-scrolled', y > 36);
    }

    if (heroBg && !prefersReduced && y < window.innerHeight * 1.4) {
      heroBg.style.transform = `translate3d(0, ${(y * 0.18).toFixed(1)}px, 0) scale(${(
        1.03 +
        y * 0.0001
      ).toFixed(4)})`;
    }

    // Active section highlight
    const probe = y + 180;
    let activeId = sections[0]?.id || '';
    sections.forEach(({ id, el }) => {
      if (el.offsetTop <= probe) {
        activeId = id;
      }
    });
    navLinks.forEach((link) => {
      link.classList.toggle(
        'is-active',
        link.getAttribute('data-nav-section') === activeId
      );
    });

    ticking = false;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        window.requestAnimationFrame(onScrollUpdate);
        ticking = true;
      }
    },
    { passive: true }
  );
  onScrollUpdate();

  // 3. Smooth transition when navigating to /login
  document.querySelectorAll('[data-page-link]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (
        !href ||
        prefersReduced ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.button !== 0
      ) {
        return;
      }
      e.preventDefault();
      if (pageTransition) {
        pageTransition.classList.add('is-leaving');
      }
      window.setTimeout(() => {
        window.location.href = href;
      }, 260);
    });
  });

  // Reset transition overlay if user navigates back (bfcache)
  window.addEventListener('pageshow', () => {
    if (pageTransition) pageTransition.classList.remove('is-leaving');
  });

  // 4. Scroll Reveal Observer
  const revealEls = document.querySelectorAll(
    '.reveal-up, .reveal-clip, .reveal-scale'
  );
  if ('IntersectionObserver' in window && !prefersReduced) {
    const revealObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach((el) => revealObs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // 5. Workflow Timeline Line Fill
  const timeline = document.getElementById('workflow-timeline');
  if (timeline) {
    if ('IntersectionObserver' in window && !prefersReduced) {
      const tlObs = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              timeline.classList.add('is-drawn');
              obs.unobserve(timeline);
            }
          });
        },
        { threshold: 0.25 }
      );
      tlObs.observe(timeline);
    } else {
      timeline.classList.add('is-drawn');
    }
  }

  // 6. Animated KPI Counters
  const counters = document.querySelectorAll('.l-counter[data-count-to]');
  function animateCounter(el) {
    const target = Number(el.getAttribute('data-count-to')) || 0;
    if (prefersReduced) {
      el.textContent = String(target);
      return;
    }
    const duration = 1200;
    const start = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(target * eased));
      if (progress < 1) {
        window.requestAnimationFrame(tick);
      } else {
        el.textContent = String(target);
      }
    }
    window.requestAnimationFrame(tick);
  }

  if (counters.length > 0) {
    if ('IntersectionObserver' in window && !prefersReduced) {
      const counterObs = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              animateCounter(entry.target);
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.45 }
      );
      counters.forEach((el) => counterObs.observe(el));
    } else {
      counters.forEach((el) => {
        el.textContent = el.getAttribute('data-count-to') || '0';
      });
    }
  }

  // 7. Seedcom-style Filter Tabs with Sliding Active Underline
  const tabs = Array.from(document.querySelectorAll('.l-tab[data-filter]'));
  const indicator = document.getElementById('l-tab-indicator');
  const cards = Array.from(document.querySelectorAll('#showcase-grid .l-card'));

  function moveIndicator(activeTab) {
    if (!indicator || !activeTab) return;
    const parentRect = activeTab.parentElement.getBoundingClientRect();
    const tabRect = activeTab.getBoundingClientRect();
    const left = tabRect.left - parentRect.left + activeTab.parentElement.scrollLeft;
    indicator.style.width = `${tabRect.width}px`;
    indicator.style.transform = `translateX(${left}px)`;
  }

  function applyFilter(filter) {
    cards.forEach((card) => {
      const cats = (card.getAttribute('data-category') || '').split(/\s+/);
      const matches = filter === 'all' || cats.includes(filter);

      if (matches) {
        card.classList.remove('is-hidden');
        // Force reflow for smooth fade/scale back in
        void card.offsetWidth;
        card.classList.remove('is-filtered-out');
        card.classList.add('is-visible');
      } else {
        card.classList.add('is-filtered-out');
        window.setTimeout(() => {
          if (card.classList.contains('is-filtered-out')) {
            card.classList.add('is-hidden');
          }
        }, 280);
      }
    });
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => {
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('is-active');
      tab.setAttribute('aria-selected', 'true');
      moveIndicator(tab);
      applyFilter(tab.getAttribute('data-filter') || 'all');
    });
  });

  window.addEventListener('resize', () => {
    const current = document.querySelector('.l-tab.is-active');
    if (current) moveIndicator(current);
  });

  // Initial underline placement after font load
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      const current = document.querySelector('.l-tab.is-active');
      if (current) moveIndicator(current);
    });
  } else {
    const current = document.querySelector('.l-tab.is-active');
    if (current) moveIndicator(current);
  }

  // 8. Interactive 3D Tilt & Cursor Spotlight Glow on Cards (Desktop only)
  if (finePointer && !prefersReduced) {
    cards.forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const px = x / rect.width;
        const py = y / rect.height;
        const rotX = (0.5 - py) * 7;
        const rotY = (px - 0.5) * 7;

        card.style.setProperty('--mx', `${x}px`);
        card.style.setProperty('--my', `${y}px`);
        card.style.transform = `perspective(900px) rotateX(${rotX.toFixed(
          2
        )}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-6px)`;
      });

      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });

    // 9. Magnetic Button Hover
    document.querySelectorAll('.l-magnetic').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.14;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(
          1
        )}px, 0)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }
})();
