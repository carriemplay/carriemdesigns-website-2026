(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Configuration
     ------------------------------------------------------------------------ */
  const ENCRYPTED_DECKS_URL = './assets/data/slides.enc.json';
  const STORAGE_KEY = 'carriemah_portfolio_unlocked';
  const XL_DECK_QUERY = '(min-width: 1440px) and (min-height: 1080px)';

  function isHorizontalDeckMode() {
    return window.matchMedia(XL_DECK_QUERY).matches;
  }

  /* ------------------------------------------------------------------------
     1b. Shared HTML Partials (header.html & footer.html)
     ------------------------------------------------------------------------ */
  function setActiveNavLink() {
    const path = window.location.pathname;
    const isProjects = path.includes('/projects/') || path.endsWith('/projects.html');
    const isAbout = path.endsWith('/about.html');
    const isContact = path.endsWith('/contact.html');
    const isPortfolio = path.endsWith('/portfolio.html');

    document.querySelectorAll('#primary-nav .site-nav__link').forEach((link) => {
      const href = link.getAttribute('href') || '';
      const match =
        (isProjects && href.endsWith('/projects.html')) ||
        (isAbout && href.endsWith('/about.html')) ||
        (isContact && href.endsWith('/contact.html')) ||
        (isPortfolio && href.endsWith('/portfolio.html'));

      if (match) {
        link.classList.add('is-active');
        link.setAttribute('aria-current', 'page');
      }
    });
  }

  document.querySelectorAll('[data-include]').forEach((placeholder) => {
    const src = placeholder.dataset.include;
    if (!src) return;

    fetch(src)
      .then((res) => (res.ok ? res.text() : ''))
      .then((html) => {
        if (html) {
          placeholder.outerHTML = html;
          if (src.includes('header.html')) {
            setActiveNavLink();
            initMobileMenu();
          }
        }
      })
      .catch(() => {});
  });

  /* ------------------------------------------------------------------------
     2. Image Placeholder Graceful Reveal (Zero Broken Icons)
     ------------------------------------------------------------------------ */
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function initMediaReveal(root = document) {
    root.querySelectorAll('.media-frame__img').forEach((img) => {
      const frame = img.closest('.media-frame');
      if (!frame) return;

      const markLoaded = () => {
        if (img.naturalWidth > 0) {
          frame.classList.add('is-loaded');
        }
      };

      if (img.complete && img.naturalWidth > 0) {
        markLoaded();
      } else {
        img.addEventListener('load', markLoaded, { once: true });
        img.addEventListener('error', () => {
          frame.classList.remove('is-loaded');
        }, { once: true });
      }
    });

    root.querySelectorAll('.media-frame__video').forEach((video) => {
      const frame = video.closest('.media-frame');
      if (!frame) return;

      const markLoaded = () => {
        frame.classList.add('is-loaded');
        if (prefersReducedMotion) {
          video.pause();
        }
      };

      if (video.readyState >= 2) {
        markLoaded();
      } else {
        video.addEventListener('loadeddata', markLoaded, { once: true });
        video.addEventListener('canplay', markLoaded, { once: true });
        video.addEventListener('error', () => {
          frame.classList.remove('is-loaded');
        }, { once: true });
      }
    });

    if (prefersReducedMotion) {
      root.querySelectorAll('.product-media__video').forEach((video) => {
        video.pause();
      });
    }
  }

  /* Before / After segmented toggle (supports optional beat selector) */
  function initBeforeAfter(root = document) {
    root.querySelectorAll('[data-before-after]').forEach((container) => {
      const beatButtons = container.querySelectorAll('[data-ba-beat-btn]');
      const stateTabs = container.querySelectorAll('[data-ba-target]');
      const panes = container.querySelectorAll('[data-ba-pane]');
      const figure = container.closest('figure');
      const caption = figure ? figure.querySelector('.slide-stage__caption') : null;

      let activeBeat = beatButtons.length ? (container.querySelector('[data-ba-beat-btn].is-active')?.dataset.baBeatBtn || beatButtons[0].dataset.baBeatBtn) : null;
      let activeState = container.querySelector('[data-ba-target].is-active')?.dataset.baTarget || 'after';

      const syncView = () => {
        beatButtons.forEach((btn) => {
          const isCurrent = btn.dataset.baBeatBtn === activeBeat;
          btn.classList.toggle('is-active', isCurrent);
          btn.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
        });
        stateTabs.forEach((tab) => {
          const isCurrent = tab.dataset.baTarget === activeState;
          tab.classList.toggle('is-active', isCurrent);
          tab.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
        });
        panes.forEach((pane) => {
          const beatMatch = !activeBeat || pane.dataset.baBeat === activeBeat;
          const isCurrent = beatMatch && pane.dataset.baPane === activeState;
          pane.classList.toggle('is-active', isCurrent);
          if (isCurrent && caption) {
            const media = pane.querySelector('img[alt], video[aria-label]');
            const label = media ? (media.getAttribute('alt') || media.getAttribute('aria-label')) : '';
            if (label) caption.textContent = label;
          }
        });
      };

      beatButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
          activeBeat = btn.dataset.baBeatBtn;
          syncView();
        });
      });

      stateTabs.forEach((tab) => {
        tab.addEventListener('click', () => {
          activeState = tab.dataset.baTarget;
          syncView();
        });
      });
    });
  }

  initMediaReveal(document);
  initBeforeAfter(document);

  /* ------------------------------------------------------------------------
     3. Mobile Navigation Toggle
     ------------------------------------------------------------------------ */
  function closeMobileMenu() {
    const menuToggle = document.getElementById('menu-toggle') || document.querySelector('.menu-toggle');
    const primaryNav = document.getElementById('primary-nav');
    if (!primaryNav || !menuToggle) return;
    primaryNav.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
  }

  function initMobileMenu() {
    const menuToggle = document.getElementById('menu-toggle') || document.querySelector('.menu-toggle');
    const primaryNav = document.getElementById('primary-nav');
    if (!menuToggle || !primaryNav || menuToggle.dataset.bound === 'true') return;

    menuToggle.dataset.bound = 'true';
    menuToggle.addEventListener('click', () => {
      const isOpen = primaryNav.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  document.addEventListener('keydown', (event) => {
    const primaryNav = document.getElementById('primary-nav');
    const menuToggle = document.getElementById('menu-toggle') || document.querySelector('.menu-toggle');
    if (event.key === 'Escape' && primaryNav && primaryNav.classList.contains('is-open')) {
      closeMobileMenu();
      if (menuToggle) menuToggle.focus();
    }
  });

  initMobileMenu();

  /* ------------------------------------------------------------------------
     4. Obfuscated Email Actions (contact.html & portfolio.html)
     ------------------------------------------------------------------------ */
  function getContactEmail() {
    const user = ['c', 'o', 'n', 't', 'a', 'c', 't'].join('');
    const domain = ['c', 'a', 'r', 'r', 'i', 'e', 'm', 'a', 'h'].join('');
    const tld = ['c', 'o', 'm'].join('');
    return `${user}@${domain}.${tld}`;
  }

  const emailOpenBtn = document.getElementById('email-open-btn');
  const emailCopyBtn = document.getElementById('email-copy-btn');
  const contactFeedback = document.getElementById('contact-feedback');
  const contactFeedbackText = document.getElementById('contact-feedback-text');

  if (emailOpenBtn) {
    emailOpenBtn.addEventListener('click', () => {
      const address = getContactEmail();
      window.location.href = `mailto:${address}?subject=${encodeURIComponent('Hello from carriemdesigns.com')}`;
    });
  }

  if (emailCopyBtn) {
    emailCopyBtn.addEventListener('click', () => {
      const address = getContactEmail();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(address).then(() => {
          if (contactFeedback && contactFeedbackText) {
            contactFeedbackText.textContent = 'Email address copied to clipboard.';
            contactFeedback.hidden = false;
          }
        }).catch(() => {});
      }
    });
  }

  document.querySelectorAll('[data-email-link]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      window.location.href = `mailto:${getContactEmail()}?subject=${encodeURIComponent('Portfolio password request')}`;
    });
  });

  /* ------------------------------------------------------------------------
     5. Portfolio Password Gate & Presentation Deck (portfolio.html)
     ------------------------------------------------------------------------ */
  const gateView = document.getElementById('gate-view');
  const gatedView = document.getElementById('gated-view');
  if (!gateView || !gatedView) return;

  const mainContent = document.getElementById('main-content');
  const gateForm = document.getElementById('password-gate-form');
  const passwordInput = document.getElementById('portfolio-password');
  const gateError = document.getElementById('gate-error');
  const deckMount = document.getElementById('deck-mount');

  let presentations = [];
  const deckTabs = Array.from(document.querySelectorAll('.deck-tab[data-deck-jump]'));
  const deckScrubber = document.getElementById('deck-scrubber');
  const slidePrev = document.getElementById('slide-prev');
  const slideNext = document.getElementById('slide-next');
  const printPdfBtn = document.getElementById('print-pdf-btn');

  let activePresentationIndex = 0;
  let activeSlideIndex = 0;
  let wheelLock = false;

  function base64ToBytes(b64) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function isValidEnvelope(envelope) {
    return (
      envelope &&
      typeof envelope === 'object' &&
      envelope.v === 1 &&
      envelope.kdf === 'PBKDF2-SHA256' &&
      typeof envelope.iter === 'number' &&
      Number.isInteger(envelope.iter) &&
      envelope.iter > 0 &&
      typeof envelope.salt === 'string' &&
      envelope.salt.length > 0 &&
      typeof envelope.iv === 'string' &&
      envelope.iv.length > 0 &&
      typeof envelope.ct === 'string' &&
      envelope.ct.length > 0
    );
  }

  async function decryptPortfolioDecks(password) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('Web Crypto API is unavailable.');
    }

    const res = await fetch(ENCRYPTED_DECKS_URL, { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`Failed to fetch encrypted portfolio (${res.status}).`);
    }

    const envelope = await res.json();
    if (!isValidEnvelope(envelope)) {
      throw new Error('Invalid encrypted portfolio envelope.');
    }

    const saltBytes = base64ToBytes(envelope.salt);
    const ivBytes = base64ToBytes(envelope.iv);
    const ctBytes = base64ToBytes(envelope.ct);

    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveKey']
    );

    const aesKey = await window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: saltBytes,
        iterations: envelope.iter,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );

    const plaintextBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: ivBytes },
      aesKey,
      ctBytes
    );

    return new TextDecoder().decode(plaintextBuffer);
  }

  function bindPresentationTracks() {
    presentations.forEach((article, deckIdx) => {
      const track = article.querySelector('.slide-track');
      if (!track) return;

      let scrollTimer = null;
      track.addEventListener('scroll', () => {
        if (deckIdx !== activePresentationIndex || !isHorizontalDeckMode()) return;
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => {
          const slideWidth = track.clientWidth || window.innerWidth;
          const nearest = Math.round(track.scrollLeft / slideWidth);
          updateSlideUI(nearest);
        }, 80);
      }, { passive: true });
    });
  }

  function setDeckUnlockedState(isUnlocked) {
    gateView.hidden = isUnlocked;
    gatedView.hidden = !isUnlocked;
    document.documentElement.classList.toggle('is-deck-unlocked', isUnlocked);
    document.body.classList.toggle('is-deck-unlocked', isUnlocked);
    closeMobileMenu();

    if (isUnlocked) {
      showPresentation(activePresentationIndex);
      if (mainContent) {
        requestAnimationFrame(() => mainContent.focus());
      }
    } else if (passwordInput) {
      requestAnimationFrame(() => passwordInput.focus());
    }
  }

  /* Password Verification & Client-Side Decryption */
  if (gateForm && passwordInput && deckMount) {
    const submitBtn = gateForm.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn ? submitBtn.textContent : '';

    gateForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const password = passwordInput.value;

      if (!password) {
        deckMount.innerHTML = '';
        if (gateError) gateError.hidden = false;
        passwordInput.setAttribute('aria-invalid', 'true');
        passwordInput.focus();
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Unlocking…';
      }

      try {
        const decryptedHtml = await decryptPortfolioDecks(password);
        deckMount.innerHTML = decryptedHtml.replaceAll('assets/images/', 'assets/media/');
        presentations = Array.from(deckMount.querySelectorAll('.gated-presentation'));

        if (!presentations.length) {
          throw new Error('No presentations found in decrypted payload.');
        }

        initMediaReveal(deckMount);
        initBeforeAfter(deckMount);
        bindPresentationTracks();

        if (gateError) gateError.hidden = true;
        passwordInput.removeAttribute('aria-invalid');
        sessionStorage.setItem(STORAGE_KEY, 'true');
        activePresentationIndex = 0;
        setDeckUnlockedState(true);
      } catch (_err) {
        deckMount.innerHTML = '';
        presentations = [];
        if (gateError) gateError.hidden = false;
        passwordInput.setAttribute('aria-invalid', 'true');
        passwordInput.focus();
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalBtnText;
        }
      }
    });

    passwordInput.addEventListener('input', () => {
      if (gateError && !gateError.hidden) {
        gateError.hidden = true;
        passwordInput.removeAttribute('aria-invalid');
      }
    });
  }

  /* Slide Track Helpers */
  function getActiveTrack() {
    const activeDeck = presentations[activePresentationIndex];
    return activeDeck ? activeDeck.querySelector('.slide-track') : null;
  }

  function getActiveSlides() {
    const track = getActiveTrack();
    return track ? Array.from(track.querySelectorAll('.deck-slide')) : [];
  }

  function updateSlideUI(index) {
    const slides = getActiveSlides();
    const total = slides.length;
    if (!total) return;

    activeSlideIndex = Math.max(0, Math.min(index, total - 1));

    if (deckScrubber) {
      const dots = deckScrubber.querySelectorAll('.scrubber-dot');
      dots.forEach((dot, idx) => {
        dot.classList.toggle('is-active', idx === activeSlideIndex);
        dot.setAttribute('aria-current', idx === activeSlideIndex ? 'step' : 'false');
      });
    }

    if (slidePrev) slidePrev.disabled = activeSlideIndex === 0;
    if (slideNext) slideNext.disabled = activeSlideIndex === total - 1;
  }

  function goToSlide(index, behavior = 'smooth') {
    const track = getActiveTrack();
    const slides = getActiveSlides();
    if (!track || !slides.length) return;

    const clamped = Math.max(0, Math.min(index, slides.length - 1));
    updateSlideUI(clamped);

    if (isHorizontalDeckMode()) {
      track.scrollTo({
        left: slides[clamped].offsetLeft,
        behavior
      });
    } else if (behavior !== 'instant') {
      slides[clamped].scrollIntoView({ behavior, block: 'start' });
    }
  }

  function buildScrubber() {
    if (!deckScrubber) return;
    const slides = getActiveSlides();
    deckScrubber.innerHTML = '';

    slides.forEach((slide, idx) => {
      const slideNumber = String(idx + 1).padStart(2, '0');
      const fullLabel = slide.getAttribute('data-slide-label') || `Slide ${slideNumber}`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'scrubber-dot' + (idx === 0 ? ' is-active' : '');
      btn.textContent = slideNumber;
      btn.title = fullLabel;
      btn.setAttribute('aria-label', `Go to slide ${slideNumber}: ${fullLabel}`);
      btn.setAttribute('aria-current', idx === 0 ? 'step' : 'false');
      btn.addEventListener('click', () => goToSlide(idx));
      deckScrubber.appendChild(btn);
    });
  }

  function showPresentation(index) {
    const total = presentations.length;
    if (!total) return;
    activePresentationIndex = ((index % total) + total) % total;

    presentations.forEach((article, idx) => {
      article.hidden = idx !== activePresentationIndex;
    });

    deckTabs.forEach((tab) => {
      const tabDeckIdx = Number(tab.getAttribute('data-deck-jump'));
      const isCurrent = tabDeckIdx === activePresentationIndex;
      tab.classList.toggle('is-active', isCurrent);
      if (isCurrent) {
        tab.setAttribute('aria-current', 'true');
      } else {
        tab.removeAttribute('aria-current');
      }
    });

    buildScrubber();
    goToSlide(0, 'instant');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  /* Case Study Switcher Buttons (Top Header + Closing Slide Tertiary Links) */
  document.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-deck-jump]');
    if (!btn || !presentations.length) return;
    const targetDeck = Number(btn.getAttribute('data-deck-jump'));
    showPresentation(targetDeck);
  });

  if (slidePrev) {
    slidePrev.addEventListener('click', () => goToSlide(activeSlideIndex - 1));
  }
  if (slideNext) {
    slideNext.addEventListener('click', () => goToSlide(activeSlideIndex + 1));
  }

  /* Re-align Slide Position on Window Resize */
  window.addEventListener('resize', () => {
    if (gatedView.hidden || !isHorizontalDeckMode()) return;
    goToSlide(activeSlideIndex, 'instant');
  });

  /* Vertical Mouse Wheel -> Horizontal Slide Track (XL Desktop only) */
  window.addEventListener('wheel', (event) => {
    if (gatedView.hidden || !isHorizontalDeckMode()) return;

    const scrollableBox = event.target.closest('.slide-card, .slide-narrative, .slide-stage');
    if (scrollableBox && scrollableBox.scrollHeight > scrollableBox.clientHeight) {
      const atTop = scrollableBox.scrollTop <= 0 && event.deltaY < 0;
      const atBottom = Math.ceil(scrollableBox.scrollTop + scrollableBox.clientHeight) >= scrollableBox.scrollHeight && event.deltaY > 0;
      if (!atTop && !atBottom) return;
    }

    event.preventDefault();

    if (Math.abs(event.deltaY) > Math.abs(event.deltaX) && Math.abs(event.deltaY) > 10) {
      if (wheelLock) return;
      wheelLock = true;

      if (event.deltaY > 0) {
        goToSlide(activeSlideIndex + 1);
      } else {
        goToSlide(activeSlideIndex - 1);
      }

      setTimeout(() => {
        wheelLock = false;
      }, 340);
    }
  }, { passive: false });

  /* Keyboard Slide Navigation (XL Desktop only) */
  document.addEventListener('keydown', (event) => {
    if (gatedView.hidden || !isHorizontalDeckMode()) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;

    if (event.key === 'ArrowRight' || event.key === 'PageDown') {
      event.preventDefault();
      goToSlide(activeSlideIndex + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
      event.preventDefault();
      goToSlide(activeSlideIndex - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      goToSlide(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      goToSlide(getActiveSlides().length - 1);
    }
  });

  /* Progressive Disclosure ("More +" / "Less −") */
  gatedView.addEventListener('click', (event) => {
    const toggle = event.target.closest('.more-toggle');
    if (!toggle) return;

    const container = toggle.closest('.more-block');
    const drawer = container ? container.querySelector('.more-drawer') : toggle.nextElementSibling;
    if (!drawer) return;

    const isExpanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!isExpanded));
    toggle.textContent = isExpanded ? 'More +' : 'Less −';
    drawer.hidden = isExpanded;
  });

  /* Print / Save as PDF */
  if (printPdfBtn) {
    printPdfBtn.addEventListener('click', () => window.print());
  }
  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-trigger-print]')) {
      window.print();
    }
  });

  /* On page load, #deck-mount is empty because the password is never stored;
     keep #gate-view visible so the user can enter the password to decrypt. */
  if (sessionStorage.getItem(STORAGE_KEY) === 'true' && deckMount && deckMount.children.length > 0) {
    setDeckUnlockedState(true);
  } else {
    setDeckUnlockedState(false);
  }
})();