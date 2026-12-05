(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Configuration
     ------------------------------------------------------------------------ */
  const ENCRYPTED_DECKS_URL = '/assets/data/slides.enc.json';
  const STORAGE_KEY = 'carriemah_portfolio_unlocked';
  /* Tab-scoped (sessionStorage) keys: cleared when the tab closes. */
  const SESSION_PASSWORD_KEY = 'carriemah_portfolio_session_password';
  const POSITION_KEY = 'carriemah_portfolio_position_v1';
  const XL_DECK_QUERY = '(min-width: 1440px) and (min-height: 1080px)';

  function isHorizontalDeckMode() {
    return window.matchMedia(XL_DECK_QUERY).matches;
  }

  /* Analytics events that a plain click cannot describe (e.g. unlock result).
     assets/js/analytics.js listens for this and never sees the passphrase. */
  function trackAnalyticsEvent(label, status) {
    document.dispatchEvent(new CustomEvent('cm:analytics', {
      detail: { label, status }
    }));
  }

  /* ------------------------------------------------------------------------
     1b. Shared HTML Partials (header.html & footer.html)
     Single source of truth: header/footer markup lives only in those files.
     Rendered from a per-tab cache first so page-to-page navigation never
     waits on a network round-trip for the chrome, then revalidated.
     ------------------------------------------------------------------------ */
  const PARTIAL_CACHE_PREFIX = 'carriemah_partial_v1:';

  function readPartialCache(src) {
    try {
      return window.sessionStorage.getItem(PARTIAL_CACHE_PREFIX + src);
    } catch (_err) {
      return null;
    }
  }

  function writePartialCache(src, html) {
    try {
      window.sessionStorage.setItem(PARTIAL_CACHE_PREFIX + src, html);
    } catch (_err) {
      /* Storage disabled or full: partials still load over the network. */
    }
  }

  function initPartialBehaviors(src) {
    if (src.indexOf('header.html') === -1) return;
    setActiveNavLink();
    initMobileMenu();
  }

  function mountPartial(placeholder, html, src) {
    const template = document.createElement('template');
    template.innerHTML = html;
    const firstNode = template.content.firstElementChild;
    if (!firstNode) return null;
    firstNode.setAttribute('data-partial-src', src);
    placeholder.replaceWith(template.content);
    initPartialBehaviors(src);
    return firstNode;
  }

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

    const cached = readPartialCache(src);
    if (cached) {
      mountPartial(placeholder, cached, src);
    }

    fetch(src)
      .then((res) => (res.ok ? res.text() : ''))
      .then((html) => {
        const fresh = html.trim();
        if (!fresh) return;
        if (fresh === (cached || '').trim()) return;
        writePartialCache(src, fresh);

        if (!cached) {
          mountPartial(placeholder, fresh, src);
          return;
        }

        /* Cached copy was stale: swap the freshly fetched markup in place. */
        const mounted = document.querySelector(`[data-partial-src="${src}"]`);
        if (!mounted) return;
        const template = document.createElement('template');
        template.innerHTML = fresh;
        const next = template.content.firstElementChild;
        if (!next) return;
        next.setAttribute('data-partial-src', src);
        mounted.replaceWith(template.content);
        initPartialBehaviors(src);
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

  /* ------------------------------------------------------------------------
     2b. Optimized Media Delivery (WebP/AVIF + MP4/WebM derivatives)
     Originals stay untouched: static HTML uses <picture>, and the encrypted
     deck (injected at runtime) is upgraded here from assets/media/opt/.
     ------------------------------------------------------------------------ */
  const OPTIMIZED_MEDIA_URL = '/assets/data/media-optimized.json';
  let optimizedMediaPromise = null;

  function loadOptimizedMediaManifest() {
    if (!optimizedMediaPromise) {
      optimizedMediaPromise = fetch(OPTIMIZED_MEDIA_URL, { cache: 'force-cache' })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null);
    }
    return optimizedMediaPromise;
  }

  function mediaKey(src) {
    const marker = 'assets/media/';
    const idx = (src || '').indexOf(marker);
    return idx === -1 ? '' : src.slice(idx + marker.length);
  }

  function mediaBase(src) {
    const marker = 'assets/media/';
    const idx = (src || '').indexOf(marker);
    return idx === -1 ? '' : src.slice(0, idx + marker.length);
  }

  /* AVIF capability probe.
     `srcset` has no format fallback (unlike <picture>), so the format must be chosen
     once, up front. Probe by decoding a 2x2 AVIF and cache the answer per page. This is
     deliberately NOT done by wrapping images in <picture>: portfolio.css:355 uses
     `.product-media__composite > .product-media__img`, a direct-child selector that a
     wrapper element would break. */
  const AVIF_PROBE_URI =
    'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAAD5bWV0YQAAAAAAAAAvaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAFBpY3R1cmVIYW5kbGVyAAAAAA5waXRtAAAAAAABAAAAHmlsb2MAAAAARAAAAQABAAAAAQAAASEAAAATAAAAKGlpbmYAAAAAAAEAAAAaaW5mZQIAAAAAAQAAYXYwMUNvbG9yAAAAAGppcHJwAAAAS2lwY28AAAAUaXNwZQAAAAAAAAACAAAAAgAAABBwaXhpAAAAAAMICAgAAAAMYXYxQ4EADAAAAAATY29scm5jbHgAAgACAAIAAAAAF2lwbWEAAAAAAAAAAQABBAECgwQAAAAbbWRhdAoFGAA2wCAyChgAAABQAAAAAHg=';
  let avifSupportPromise = null;

  function supportsAvif() {
    if (!avifSupportPromise) {
      avifSupportPromise = new Promise((resolve) => {
        const probe = new Image();
        probe.onload = () => resolve(probe.width === 2 && probe.height === 2);
        probe.onerror = () => resolve(false);
        probe.src = AVIF_PROBE_URI;
      });
    }
    return avifSupportPromise;
  }

  /* Media sizing policy.
     Images: `srcset` + `sizes` on every viewport. AVIF beats WebP by ~30-40%, and both
     beat the PNG/JPG originals by ~96% (index.html 6.90 MB -> 0.28 MB). The originals
     remain as the plain `src` fallback and are normally never fetched.
     Video: always the optimized MP4/WebM. Derivatives are capped at 1280px, which equals
     --deck-max, so there is no quality loss in the deck, while the .mov originals total
     226 MB against 7.4 MB for the MP4s. The original stays as the LAST <source> so
     playback still works if MP4 and WebM are both unsupported. */
  async function initOptimizedMedia(root = document) {
    const manifest = await loadOptimizedMediaManifest();
    if (!manifest) return;

    const preferAvif = await supportsAvif();

    root.querySelectorAll('img[src]').forEach((img) => {
      if (img.dataset.optimized === 'true') return;
      const src = img.getAttribute('src') || '';
      const entry = manifest.images[mediaKey(src)];
      if (!entry || !entry.sources || !entry.sources.length) return;

      const base = mediaBase(src);
      const candidates = entry.sources
        .map((source) => {
          const file = preferAvif && source.avif ? source.avif : source.webp;
          return file ? `${base}${file} ${source.w}w` : '';
        })
        .filter(Boolean);
      if (!candidates.length) return;

      img.setAttribute('srcset', candidates.join(', '));
      if (!img.getAttribute('sizes')) {
        img.setAttribute('sizes', '(max-width: 899px) 92vw, 640px');
      }
      img.dataset.optimized = 'true';
    });

    root.querySelectorAll('video').forEach((video) => {
      if (video.dataset.optimized === 'true') return;

      const firstSource = video.querySelector('source');
      const original = firstSource ? firstSource.getAttribute('src') : video.getAttribute('src');
      const entry = manifest.videos[mediaKey(original)];
      if (!entry) return;

      const base = mediaBase(original);
      const fallbackType = /\.mov$/i.test(original) ? 'video/quicktime' : 'video/mp4';

      video.innerHTML = '';
      video.removeAttribute('src');
      video.setAttribute('preload', 'metadata');

      const addSource = (src, type) => {
        const source = document.createElement('source');
        source.src = src;
        source.type = type;
        video.appendChild(source);
      };

      addSource(`${base}${entry.mp4}`, 'video/mp4');
      addSource(`${base}${entry.webm}`, 'video/webm');
      addSource(original, fallbackType);

      if (entry.poster && !video.getAttribute('poster')) {
        video.setAttribute('poster', `${base}${entry.poster}`);
      }
      video.dataset.optimized = 'true';
      video.load();
    });
  }

  initMediaReveal(document);
  initBeforeAfter(document);
  initOptimizedMedia(document);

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

  /* Deck header menu (portfolio.html unlocked state): Home stays on the top
     row beside the hamburger and the case-study tabs collapse into it below
     768px. Desktop keeps the inline tab row. */
  function closeDeckMenu() {
    const deckNav = document.getElementById('deck-nav');
    if (!deckNav) return;
    deckNav.classList.remove('is-open');
    const deckToggle = document.getElementById('deck-menu-toggle');
    if (deckToggle) deckToggle.setAttribute('aria-expanded', 'false');
  }

  function initDeckMenu() {
    const deckToggle = document.getElementById('deck-menu-toggle');
    const deckNav = document.getElementById('deck-nav');
    if (!deckToggle || !deckNav || deckToggle.dataset.bound === 'true') return;

    deckToggle.dataset.bound = 'true';
    deckToggle.addEventListener('click', () => {
      const isOpen = deckNav.classList.toggle('is-open');
      deckToggle.setAttribute('aria-expanded', String(isOpen));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !deckNav.classList.contains('is-open')) return;
      closeDeckMenu();
      deckToggle.focus();
    });

    document.addEventListener('click', (event) => {
      if (!deckNav.classList.contains('is-open')) return;
      if (event.target.closest('#deck-nav') || event.target.closest('#deck-menu-toggle')) return;
      closeDeckMenu();
    });

    /* Leaving mobile must not leave a stale open panel behind. */
    window.addEventListener('resize', () => {
      if (window.matchMedia('(min-width: 768px)').matches) closeDeckMenu();
    });
  }

  initMobileMenu();
  initDeckMenu();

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
  const gateErrorAnnounce = document.getElementById('gate-error-announce');
  const deckMount = document.getElementById('deck-mount');

  /* Password-gate error messaging.
     The visible sentence carries the mailto link, so it is deliberately NOT a live
     region. A separate sr-only region does the announcing, which is verbose on the
     first failed attempt and shortened on every attempt after that. */
  const GATE_ERROR_FULL = 'Incorrect password. Check your invite or email me for the password.';
  const GATE_ERROR_SHORT = 'Incorrect password.';
  /* Shown instead of the wrong-password text when the failure was NOT a bad
     password - a blocked fetch (file://, offline), a missing/corrupt payload, or
     an enhancement throwing after a successful decrypt. Reporting those as
     "Incorrect password" is what made the gate undiagnosable. */
  const GATE_LOAD_ERROR = 'Could not load the case studies. If you opened this file directly from disk, the browser blocks it \u2014 open the site over http:// instead.';
  const GATE_ERROR_HTML = gateError ? gateError.innerHTML : '';
  let gateFailedAttempts = 0;
  let gateAnnounceTimer = 0;

  function clearGateError() {
    if (gateError) {
      gateError.hidden = true;
      /* Restore the authored sentence (it carries the mailto link) in case a
         load error replaced it. */
      if (GATE_ERROR_HTML) gateError.innerHTML = GATE_ERROR_HTML;
    }
    if (passwordInput) passwordInput.removeAttribute('aria-invalid');
    if (gateErrorAnnounce) {
      window.clearTimeout(gateAnnounceTimer);
      gateErrorAnnounce.textContent = '';
    }
  }

  /* WebCrypto throws OperationError when the AES-GCM auth tag fails, i.e. the
     password did not produce the right key. Anything else (TypeError from a
     blocked fetch, SyntaxError from a bad payload) is a load problem. */
  function isDecryptFailure(err) {
    return Boolean(err) && err.name === 'OperationError';
  }

  function showGateLoadError() {
    if (gateError) {
      gateError.innerHTML = GATE_LOAD_ERROR;
      gateError.hidden = false;
    }
    if (passwordInput) passwordInput.setAttribute('aria-invalid', 'true');
    if (!gateErrorAnnounce) return;
    window.clearTimeout(gateAnnounceTimer);
    gateErrorAnnounce.textContent = '';
    gateAnnounceTimer = window.setTimeout(() => {
      gateErrorAnnounce.textContent = GATE_LOAD_ERROR;
    }, 50);
  }

  function showGateError() {
    gateFailedAttempts += 1;
    if (gateError) gateError.hidden = false;
    if (passwordInput) {
      passwordInput.setAttribute('aria-invalid', 'true');
      passwordInput.focus();
    }
    if (!gateErrorAnnounce) return;
    const message = gateFailedAttempts === 1 ? GATE_ERROR_FULL : GATE_ERROR_SHORT;
    /* Clear, then set on the next tick. Assistive tech only announces a genuine text
       mutation, so repeating the shortened message on attempt 3+ needs the empty
       state in between. */
    window.clearTimeout(gateAnnounceTimer);
    gateErrorAnnounce.textContent = '';
    gateAnnounceTimer = window.setTimeout(() => {
      gateErrorAnnounce.textContent = message;
    }, 0);
  }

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

  /* --- Position persistence: URL hash + sessionStorage ------------------- */
  function deckSlug(index) {
    const tab = deckTabs.find((item) => Number(item.getAttribute('data-deck-jump')) === index);
    const label = tab ? (tab.textContent || '').trim() : '';
    const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return slug || `deck-${index + 1}`;
  }

  function deckIndexFromSlug(slug) {
    for (let i = 0; i < presentations.length; i += 1) {
      if (deckSlug(i) === slug) return i;
    }
    const numbered = /^deck-(\d+)$/.exec(slug);
    return numbered ? Number(numbered[1]) - 1 : -1;
  }

  function parsePositionHash() {
    const raw = window.location.hash.replace(/^#/, '');
    if (!raw) return null;
    const match = /^(.+?)[/:](\d{1,3})$/.exec(raw);
    if (!match) return null;
    const deck = deckIndexFromSlug(match[1]);
    if (deck < 0) return null;
    /* Slide numbers in the hash are 1-based, matching the visible 01, 02, 03. */
    return { deck, slide: Math.max(0, Number(match[2]) - 1) };
  }

  function readSavedPosition() {
    const fromHash = parsePositionHash();
    if (fromHash) return fromHash;
    try {
      const parsed = JSON.parse(sessionStorage.getItem(POSITION_KEY) || 'null');
      if (!parsed || typeof parsed.deck !== 'number' || typeof parsed.slide !== 'number') return null;
      return { deck: parsed.deck, slide: parsed.slide };
    } catch (_err) {
      return null;
    }
  }

  function savePosition() {
    if (!presentations.length) return;

    try {
      sessionStorage.setItem(POSITION_KEY, JSON.stringify({
        deck: activePresentationIndex,
        slide: activeSlideIndex
      }));
    } catch (_err) {
      /* Storage disabled: the URL hash below is still enough to restore. */
    }

    const hash = `#${deckSlug(activePresentationIndex)}/${activeSlideIndex + 1}`;
    if (window.location.hash === hash) return;
    try {
      window.history.replaceState(null, '', hash);
    } catch (_err) {
      /* file:// or sandboxed: keep sessionStorage-only persistence. */
    }
  }

  function setDeckUnlockedState(isUnlocked) {
    gateView.hidden = isUnlocked;
    gatedView.hidden = !isUnlocked;
    document.documentElement.classList.toggle('is-deck-unlocked', isUnlocked);
    document.body.classList.toggle('is-deck-unlocked', isUnlocked);
    closeMobileMenu();
    closeDeckMenu();

    if (isUnlocked) {
      const saved = readSavedPosition();
      showPresentation(saved ? saved.deck : activePresentationIndex, saved ? saved.slide : 0);
      if (mainContent) {
        /* preventScroll so focusing the main landmark cannot undo the restored slide. */
        requestAnimationFrame(() => mainContent.focus({ preventScroll: true }));
      }
    } else if (passwordInput) {
      requestAnimationFrame(() => passwordInput.focus());
    }
  }

  /* Password Verification & Client-Side Decryption */
  const gateSubmitBtn = gateForm ? gateForm.querySelector('button[type="submit"]') : null;
  const gateSubmitBtnText = gateSubmitBtn ? gateSubmitBtn.textContent : '';
  let isUnlocking = false;

  async function unlockPortfolio(password, options) {
    const remember = !options || options.remember !== false;
    if (!password || !deckMount || isUnlocking) return false;

    isUnlocking = true;
    if (gateSubmitBtn) {
      gateSubmitBtn.disabled = true;
      gateSubmitBtn.textContent = 'Unlocking…';
    }

    try {
      const decryptedHtml = await decryptPortfolioDecks(password);
      deckMount.innerHTML = decryptedHtml.replaceAll('assets/images/', 'assets/media/');
      presentations = Array.from(deckMount.querySelectorAll('.gated-presentation'));

      if (!presentations.length) {
        throw new Error('No presentations found in decrypted payload.');
      }

      try {
        await initOptimizedMedia(deckMount);
        initMediaReveal(deckMount);
        initBeforeAfter(deckMount);
        bindPresentationTracks();
      } catch (initErr) {
        /* Decryption succeeded, so the deck is valid: an enhancement failing must
           not be reported as a wrong password, and must not withhold the decks. */
        if (window.console && window.console.warn) {
          window.console.warn('Deck enhancement failed after unlock:', initErr);
        }
      }

      gateFailedAttempts = 0;
      clearGateError();
      try {
        sessionStorage.setItem(STORAGE_KEY, 'true');
        if (remember) {
          /* Tab-scoped only, so a refresh re-opens the same deck/slide. */
          sessionStorage.setItem(SESSION_PASSWORD_KEY, password);
        }
      } catch (_storageErr) {
        /* Storage disabled: unlock still works for this page view. */
      }
      activePresentationIndex = 0;
      setDeckUnlockedState(true);
      trackAnalyticsEvent('portfolio_unlock_attempt', 'success');
      return true;
    } catch (_err) {
      deckMount.innerHTML = '';
      presentations = [];
      try {
        sessionStorage.removeItem(SESSION_PASSWORD_KEY);
      } catch (_e) {
        /* ignore */
      }
      trackAnalyticsEvent('portfolio_unlock_attempt', 'fail');
      if (isDecryptFailure(_err)) {
        showGateError();
      } else {
        showGateLoadError();
      }
      return false;
    } finally {
      isUnlocking = false;
      if (gateSubmitBtn) {
        gateSubmitBtn.disabled = false;
        gateSubmitBtn.textContent = gateSubmitBtnText;
      }
    }
  }

  if (gateForm && passwordInput && deckMount) {
    gateForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const password = passwordInput.value;

      if (!password) {
        deckMount.innerHTML = '';
        trackAnalyticsEvent('portfolio_unlock_attempt', 'fail');
        showGateError();
        return;
      }

      unlockPortfolio(password);
    });

    passwordInput.addEventListener('input', () => {
      if (gateError && !gateError.hidden) {
        clearGateError();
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

    savePosition();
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
    } else {
      /* Vertical mode also honours 'instant' so a refresh can restore the slide. */
      slides[clamped].scrollIntoView({
        behavior: behavior === 'instant' ? 'auto' : behavior,
        block: 'start'
      });
    }
  }

  /* Bottom control-bar numbering is always 1-based: 01, 02, 03… (never 00). */
  function formatSlideNumber(index) {
    return String(index + 1).padStart(2, '0');
  }

  function buildScrubber(activeIndex = activeSlideIndex) {
    if (!deckScrubber) return;
    const slides = getActiveSlides();
    /* Mark the slide we are about to show, not the stale global. Otherwise a
       refresh paints dot 01 as active before goToSlide jumps to the restored
       slide, which reads as a flash of the wrong page. */
    const current = Math.max(0, Math.min(activeIndex, slides.length - 1));
    deckScrubber.innerHTML = '';

    slides.forEach((slide, idx) => {
      const slideNumber = formatSlideNumber(idx);
      const fullLabel = slide.getAttribute('data-slide-label') || `Slide ${slideNumber}`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'scrubber-dot' + (idx === current ? ' is-active' : '');
      btn.setAttribute('data-analytics', 'deck_scrubber_jump');
      btn.setAttribute('data-slide-number', slideNumber);
      btn.textContent = slideNumber;
      btn.title = fullLabel;
      btn.setAttribute('aria-label', `Go to slide ${slideNumber}: ${fullLabel}`);
      btn.setAttribute('aria-current', idx === current ? 'step' : 'false');
      btn.addEventListener('click', () => goToSlide(idx));
      deckScrubber.appendChild(btn);
    });
  }

  function showPresentation(index, slideIndex = 0) {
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

    buildScrubber(slideIndex);
    window.scrollTo({ top: 0, behavior: 'instant' });
    goToSlide(slideIndex, 'instant');
  }

  /* Case Study Switcher Buttons (Top Header + Closing Slide Tertiary Links) */
  document.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-deck-jump]');
    if (!btn) return;
    /* A tab chosen from the mobile header menu should close that menu even if
       the decks are still loading. */
    closeDeckMenu();
    if (!presentations.length) return;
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

  /* Refresh should keep the current view, not drop back to the gate/00.
     The passphrase is remembered in this tab only (sessionStorage); it is
     removed when the tab closes or if it stops working. */
  let savedPassword = null;
  try {
    savedPassword = sessionStorage.getItem(SESSION_PASSWORD_KEY);
  } catch (_err) {
    savedPassword = null;
  }

  if (savedPassword && deckMount) {
    setDeckUnlockedState(false);
    unlockPortfolio(savedPassword, { remember: false }).then((unlocked) => {
      if (!unlocked) {
        try {
          sessionStorage.removeItem(SESSION_PASSWORD_KEY);
        } catch (_err) {
          /* ignore */
        }
      }
    });
  } else {
    setDeckUnlockedState(false);
  }
})();