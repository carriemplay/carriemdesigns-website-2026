/* Extracted from portfolio.html (was an inline <script> block at :94-310).
   Must load synchronously, parser-blocking, with NO defer/async: it restores the
   saved deck/slide before first paint so a refresh never flashes case study 1 /
   slide '01'. See the comment block above its tag in portfolio.html. */
  (function () {
    'use strict';

    var POSITION_KEY = 'carriemah_portfolio_position_v1';
    var SESSION_PASSWORD_KEY = 'carriemah_portfolio_session_password';
    var XL_DECK_QUERY = '(min-width: 1440px) and (min-height: 1080px)';
    /* Eyebrow text: "<slide no> · <label> · <duration>". The duration is the
       trailing segment; only that shape is split out into its own pill. */
    var TRAILING_SEGMENT = /^(.*?)\s*[\u00b7\u2022|]\s*([^\u00b7\u2022|]+?)\s*$/;
    var DURATION_VALUE = /^(?:about\s+|~)?(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+(?:[.,]\d+)?)(?:\s*(?:-|\u2013|\u2014|to)\s*\d+(?:[.,]\d+)?)?\s+(?:day|week|month|quarter|year|sprint)s?$/i;

    /* --- Saved position (same contract as script.js) --------------------- */
    function deckTabs() {
      return document.querySelectorAll('.deck-tab[data-deck-jump]');
    }

    function deckSlug(tab) {
      var label = (tab.textContent || '').trim().toLowerCase();
      return label.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    }

    function deckIndexFromSlug(slug) {
      var tabs = deckTabs();
      for (var i = 0; i < tabs.length; i += 1) {
        if (deckSlug(tabs[i]) === slug) return Number(tabs[i].getAttribute('data-deck-jump'));
      }
      var numbered = /^deck-(\d+)$/.exec(slug);
      return numbered ? Number(numbered[1]) - 1 : -1;
    }

    function readSavedPosition() {
      var raw = (window.location.hash || '').replace(/^#/, '');
      var match = raw ? /^(.+?)[/:](\d{1,3})$/.exec(raw) : null;
      if (match) {
        var deck = deckIndexFromSlug(match[1]);
        /* Hash slide numbers are 1-based, matching the visible 01, 02, 03. */
        if (deck >= 0) return { deck: deck, slide: Math.max(0, Number(match[2]) - 1) };
      }
      try {
        var parsed = JSON.parse(window.sessionStorage.getItem(POSITION_KEY) || 'null');
        if (parsed && typeof parsed.deck === 'number' && typeof parsed.slide === 'number') {
          return { deck: parsed.deck, slide: parsed.slide };
        }
      } catch (_err) {
        /* Storage disabled: nothing to restore beyond the URL hash. */
      }
      return null;
    }

    var willAutoUnlock = false;
    try {
      willAutoUnlock = Boolean(window.sessionStorage.getItem(SESSION_PASSWORD_KEY));
    } catch (_err) {
      willAutoUnlock = false;
    }

    /* Only a refresh of an already-unlocked tab restores a position; a manual
       unlock starts where the reader left the gate. */
    var savedPosition = willAutoUnlock ? readSavedPosition() : null;

    /* --- Restored chrome state, applied before first paint --------------- */
    function markDeckTab(deckIndex) {
      var tabs = deckTabs();
      for (var i = 0; i < tabs.length; i += 1) {
        var isCurrent = Number(tabs[i].getAttribute('data-deck-jump')) === deckIndex;
        tabs[i].classList.toggle('is-active', isCurrent);
        if (isCurrent) tabs[i].setAttribute('aria-current', 'true');
        else tabs[i].removeAttribute('aria-current');
      }
    }

    if (savedPosition) markDeckTab(savedPosition.deck);

    /* --- Timeline pill: split the duration out of the eyebrow ------------ */
    function splitTimelinePills(root) {
      var eyebrows = root.querySelectorAll('.slide-eyebrow');
      for (var i = 0; i < eyebrows.length; i += 1) {
        var eyebrow = eyebrows[i];
        if (eyebrow.parentElement && eyebrow.parentElement.classList.contains('slide-meta-row')) continue;

        var text = (eyebrow.textContent || '').replace(/\s+/g, ' ').trim();
        var match = TRAILING_SEGMENT.exec(text);
        if (!match) continue;

        var label = match[1].trim();
        var duration = match[2].trim();
        if (!label || !DURATION_VALUE.test(duration)) continue;

        /* <span class="slide-meta-row">
             <span class="slide-eyebrow">02 · Team Leadership</span>
             <span class="slide-timeline">7 months</span>
           </span> */
        var row = document.createElement('span');
        row.className = 'slide-meta-row';

        var labelEl = document.createElement('span');
        for (var a = 0; a < eyebrow.attributes.length; a += 1) {
          labelEl.setAttribute(eyebrow.attributes[a].name, eyebrow.attributes[a].value);
        }
        labelEl.textContent = label;

        var pill = document.createElement('span');
        pill.className = 'slide-timeline';
        pill.textContent = duration;

        row.appendChild(labelEl);
        row.appendChild(pill);
        eyebrow.replaceWith(row);
      }
    }

    /* --- Apply the saved deck/slide to the injected deck markup ---------- */
    function applySavedDeck(decks) {
      if (!savedPosition || !decks.length) return;

      var deckIndex = Math.min(Math.max(savedPosition.deck, 0), decks.length - 1);
      for (var i = 0; i < decks.length; i += 1) {
        decks[i].hidden = i !== deckIndex;
      }
      markDeckTab(deckIndex);

      var track = decks[deckIndex].querySelector('.slide-track');
      var slides = track ? track.querySelectorAll('.deck-slide') : [];
      if (!slides.length) return;

      var slideIndex = Math.min(Math.max(savedPosition.slide, 0), slides.length - 1);
      if (window.matchMedia(XL_DECK_QUERY).matches) {
        track.scrollTo({ left: slides[slideIndex].offsetLeft, behavior: 'instant' });
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' });
        slides[slideIndex].scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    }

    function syncScrubberActive() {
      var scrubber = document.getElementById('deck-scrubber');
      if (!scrubber) return false;
      var dots = scrubber.querySelectorAll('.scrubber-dot');
      if (!dots.length) return false;

      var active = savedPosition ? savedPosition.slide : 0;
      active = Math.min(Math.max(active, 0), dots.length - 1);
      for (var i = 0; i < dots.length; i += 1) {
        var isActive = i === active;
        dots[i].classList.toggle('is-active', isActive);
        dots[i].setAttribute('aria-current', isActive ? 'step' : 'false');
      }
      return true;
    }

    var settled = false;
    var mountObserver = null;
    var revealObserver = null;
    var deckMount = null;
    var gatedView = null;
    var scrubber = null;

    /* The guard is released once the restored state is the state on screen. */
    function releaseGuard() {
      if (settled) return;
      settled = true;
      document.documentElement.classList.add('deck-position-restored');
      if (revealObserver) revealObserver.disconnect();
      revealObserver = null;
    }

    /* MutationObserver callbacks run as microtasks: they finish before the
       browser paints the task that revealed the deck, so the restored state is
       always the first state that is ever rendered. */
    function restoreDeckState() {
      if (settled || !deckMount || !gatedView) return;

      var decks = deckMount.querySelectorAll('.gated-presentation');
      if (!decks.length || gatedView.hidden) return;

      applySavedDeck(decks);
      if (!syncScrubberActive()) return;

      releaseGuard();
    }

    /* The deck markup is re-injected on every unlock attempt, so this pass
       stays alive for the life of the page. */
    function splitDeckTimelines() {
      if (deckMount) splitTimelinePills(deckMount);
    }

    function start() {
      deckMount = document.getElementById('deck-mount');
      gatedView = document.getElementById('gated-view');
      scrubber = document.getElementById('deck-scrubber');
      if (!deckMount || !gatedView) return;

      splitDeckTimelines();
      restoreDeckState();

      if ('MutationObserver' in window) {
        mountObserver = new MutationObserver(splitDeckTimelines);
        mountObserver.observe(deckMount, { childList: true });

        revealObserver = new MutationObserver(restoreDeckState);
        revealObserver.observe(gatedView, { attributes: true, attributeFilter: ['hidden'] });
        if (scrubber) revealObserver.observe(scrubber, { childList: true });
      }

      /* Safety net: the active-slide indicator is never left suppressed. */
      window.setTimeout(releaseGuard, 8000);
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', start);
    } else {
      start();
    }
  })();
