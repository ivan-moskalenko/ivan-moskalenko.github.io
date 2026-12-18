(() => {
  document.documentElement.classList.add('js');

  const coolButton = document.querySelector('.behance-showcase__cool[data-cool-state]');
  if (coolButton) {
    coolButton.addEventListener('click', () => {
      const isAlt = coolButton.dataset.coolState !== 'alt';
      coolButton.dataset.coolState = isAlt ? 'alt' : 'default';
      coolButton.setAttribute('aria-pressed', String(isAlt));
    });
  }

  const cortisolTeaser = document.querySelector('.consultations-teaser__inner[data-cortisol]');
  const cortisolToggle = cortisolTeaser?.querySelector('.cortisol-toggle');
  if (cortisolToggle) {
    const photo = cortisolTeaser.querySelector('.consultations-teaser__photo');
    cortisolToggle.hidden = false;
    cortisolToggle.addEventListener('click', () => {
      const isLow = cortisolToggle.getAttribute('aria-checked') !== 'true';
      cortisolToggle.setAttribute('aria-checked', String(isLow));
      cortisolTeaser.dataset.cortisol = isLow ? 'low' : 'high';
      if (photo) {
        photo.setAttribute(
          'aria-label',
          isLow ? 'Состояние 2' : 'Состояние 1'
        );
      }
    });
  }

  const siteChrome = document.querySelector('.site-chrome');
  const menuToggle = siteChrome?.querySelector('.hero__menu-toggle');
  const navigation = siteChrome?.querySelector('.hero__side-nav');
  const menuBackdrop = siteChrome?.querySelector('.hero__menu-backdrop');
  if (menuToggle && navigation && menuBackdrop) {
    const closeMenu = () => {
      navigation.classList.remove('is-open');
      siteChrome.classList.remove('is-menu-open');
      document.body.classList.remove('mobile-menu-open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Открыть меню');
    };

    menuToggle.addEventListener('click', () => {
      const isOpen = navigation.classList.toggle('is-open');
      siteChrome.classList.toggle('is-menu-open', isOpen);
      document.body.classList.toggle('mobile-menu-open', isOpen);
      menuToggle.setAttribute('aria-expanded', String(isOpen));
      menuToggle.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
    });
    menuBackdrop.addEventListener('click', closeMenu);
    navigation.addEventListener('click', (event) => {
      if (event.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMenu();
    });
  }

  const hero = document.querySelector('.home--rebuild .hero--figma');
  if (hero) {
    const heroActions = document.querySelector('.site-chrome .hero__actions');
    const portfolioFooter = document.querySelector('#contacts.portfolio-footer');
    const updateHeroChrome = () => {
      const heroBottom = hero.getBoundingClientRect().bottom;
      const headerTop = heroActions ? heroActions.getBoundingClientRect().top : 32;
      const footerRect = portfolioFooter?.getBoundingClientRect();
      if (portfolioFooter && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
        portfolioFooter.classList.add('is-filled');
      }
      document.body.classList.toggle('about-intro-visible', heroBottom <= 32);
      document.body.classList.toggle('hero-menu-on-white', heroBottom <= 68);
      document.body.classList.toggle('footer-in-view', !!footerRect && footerRect.top <= headerTop && footerRect.bottom > headerTop);
      document.body.classList.toggle('footer-is-filled', !!portfolioFooter?.classList.contains('is-filled'));
    };
    updateHeroChrome();
    window.addEventListener('scroll', updateHeroChrome, { passive: true });
    window.addEventListener('resize', updateHeroChrome);

    const slideshow = hero.querySelector('.hero__slideshow');
    const slides = Array.from(slideshow?.querySelectorAll('.hero__slide') || []);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let activeSlide = slides.findIndex((slide) => slide.classList.contains('is-active'));
    if (activeSlide < 0) activeSlide = 0;
    let slideshowTimer = 0;
    let heroVisible = true;
    let slidesReady = false;
    let introComplete = reducedMotion.matches || !document.documentElement.classList.contains('hero-entrance');

    const advanceSlide = () => {
      const nextIndex = (activeSlide + 1) % slides.length;
      const nextSlide = slides[nextIndex];
      if (!nextSlide.complete || !nextSlide.naturalWidth) return;
      slides[activeSlide].classList.remove('is-active');
      slides[activeSlide].setAttribute('aria-hidden', 'true');
      nextSlide.classList.add('is-active');
      nextSlide.removeAttribute('aria-hidden');
      activeSlide = nextIndex;
    };

    const updateSlideshow = (switchNow = false) => {
      window.clearInterval(slideshowTimer);
      slideshowTimer = 0;
      if (
        !introComplete ||
        !slidesReady ||
        slides.length < 2 ||
        !heroVisible ||
        document.hidden ||
        reducedMotion.matches
      ) {
        return;
      }

      if (switchNow) {
        advanceSlide();
      }

      slideshowTimer = window.setInterval(advanceSlide, 1000);
    };

    if (slides.length) {
      Promise.all(slides.map((slide) => slide.decode().catch(() => {}))).then(() => {
        slidesReady = true;
        updateSlideshow();
      });

      if (!introComplete) {
        window.setTimeout(() => {
          introComplete = true;
          updateSlideshow(true);
        }, 1680);
      }
      new IntersectionObserver(([entry]) => {
        heroVisible = entry.isIntersecting;
        updateSlideshow();
      }).observe(hero);
      new MutationObserver(updateSlideshow).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class']
      });
      document.addEventListener('visibilitychange', updateSlideshow);
      reducedMotion.addEventListener('change', updateSlideshow);
      window.addEventListener('pagehide', () => window.clearInterval(slideshowTimer));
      window.addEventListener('pageshow', updateSlideshow);
    }
  }

  const storage = {
    get(key) {
      try {
        return window.sessionStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        window.sessionStorage.setItem(key, value);
      } catch {
        // Ignore storage errors in file:// or restricted contexts.
      }
    },
    remove(key) {
      try {
        window.sessionStorage.removeItem(key);
      } catch {
        // Ignore storage errors in file:// or restricted contexts.
      }
    }
  };

  const HOME_SCROLL_KEY = 'portfolioHomeScrollY';
  const RESTORE_HOME_SCROLL_KEY = 'portfolioRestoreHomeScroll';

  if (document.body.classList.contains('home')) {
    const shouldRestore = storage.get(RESTORE_HOME_SCROLL_KEY) === '1';
    const savedScroll = Number.parseFloat(storage.get(HOME_SCROLL_KEY) || '0');

    if (shouldRestore && !window.location.hash) {
      if (Number.isFinite(savedScroll) && savedScroll >= 0) {
        const prevScrollBehavior = document.documentElement.style.scrollBehavior;
        document.documentElement.style.scrollBehavior = 'auto';
        window.scrollTo(0, savedScroll);
        document.documentElement.style.scrollBehavior = prevScrollBehavior;
      }
      storage.remove(RESTORE_HOME_SCROLL_KEY);
    }

    document.querySelectorAll('[data-case-link]').forEach((link) => {
      link.addEventListener('click', () => {
        storage.set(HOME_SCROLL_KEY, String(window.scrollY));
      });
    });
  }

  document.querySelectorAll('[data-back-to-home]').forEach((link) => {
    link.addEventListener('click', () => {
      const href = link.getAttribute('href') || '';
      if (!href.includes('#') && storage.get(HOME_SCROLL_KEY) !== null) {
        storage.set(RESTORE_HOME_SCROLL_KEY, '1');
      } else {
        storage.remove(RESTORE_HOME_SCROLL_KEY);
      }
    });
  });

  if (document.body.classList.contains('case-page')) {
    const heroActions = document.querySelector('.site-chrome .hero__actions');
    const portfolioFooter = document.querySelector('#contacts.portfolio-footer');
    const updateCaseChrome = () => {
      const headerTop = heroActions ? heroActions.getBoundingClientRect().top : 32;
      const footerRect = portfolioFooter?.getBoundingClientRect();
      if (portfolioFooter && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
        portfolioFooter.classList.add('is-filled');
      }
      document.body.classList.toggle('about-intro-visible', window.scrollY > 32);
      document.body.classList.add('hero-menu-on-white');
      document.body.classList.toggle('footer-in-view', !!footerRect && footerRect.top <= headerTop && footerRect.bottom > headerTop);
      document.body.classList.toggle('footer-is-filled', !!portfolioFooter?.classList.contains('is-filled'));
    };
    updateCaseChrome();
    window.addEventListener('scroll', updateCaseChrome, { passive: true });
    window.addEventListener('resize', updateCaseChrome);
  }

  if (document.body.classList.contains('home--rebuild') && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const motionSelectors = [
      '.about-intro__copy',
      '.concepts-grid__card',
      '.behance-showcase__center',
      '.behance-showcase__card',
      '.behance-showcase__cool',
      '.case-page__figure',
      '.case-page__section',
      '.case-page__concept-pair',
      '.case-page__sheet',
      '.case-page__next-case'
    ];
    document.querySelectorAll(motionSelectors.join(', ')).forEach((node) => node.classList.add('motion-reveal'));
  }

  const aboutTools = document.querySelector('.about-tools');
  if (aboutTools) {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      aboutTools.classList.add('is-visible');
    } else {
      const toolsObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.15 }
      );
      toolsObserver.observe(aboutTools);
    }
  }

  const revealItems = Array.from(document.querySelectorAll('.reveal, .motion-reveal'));
  if (revealItems.length) {
    if (!('IntersectionObserver' in window)) {
      revealItems.forEach((node) => node.classList.add('is-visible'));
    } else {
      const observer = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              obs.unobserve(entry.target);
            }
          });
        },
        {
          threshold: 0.05,
          rootMargin: '150px 0px'
        }
      );

      revealItems.forEach((item) => observer.observe(item));
    }
    const footerRevealTarget = document.querySelector('#contacts.portfolio-footer');
    if (footerRevealTarget && 'IntersectionObserver' in window) {
      const footerObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-filled');
              document.body.classList.add('footer-is-filled');
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.15 }
      );
      footerObserver.observe(footerRevealTarget);
    } else if (footerRevealTarget) {
      footerRevealTarget.classList.add('is-filled');
      document.body.classList.add('footer-is-filled');
    }
  }

  // Scale 706x706 animated logo iframes to fit their responsive .project-showcase__media container
  const showcaseFrames = document.querySelectorAll('.project-showcase__frame');
  if (showcaseFrames.length > 0 && 'ResizeObserver' in window) {
    const frameObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const media = entry.target;
        const frame = media.querySelector('.project-showcase__frame');
        if (!frame) continue;
        const scale = media.clientWidth / 706;
        frame.style.transform = `scale(${scale})`;
      }
    });

    showcaseFrames.forEach((frame) => {
      if (frame.parentElement) {
        frameObserver.observe(frame.parentElement);
      }
    });
  }
})();
