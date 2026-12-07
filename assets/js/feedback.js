/*!
 * Interactive feedback widget for carriemdesigns.com
 * ---------------------------------------------------------------------------
 * A lightweight, Figma-style review layer: click the floating button, hover a
 * section to inspect it, click it, leave a comment tagged with how strongly you
 * feel about it, and hand the whole thing off as a pre-filled GitHub issue.
 *
 * Self-hosted by design. This file makes NO network requests and injects no
 * external script, style, font or image. That is required because
 * portfolio.html ships a strict meta CSP:
 *
 *   default-src 'self';
 *   script-src 'self' 'sha256-NesTXyXF0sPObmoT+z2hXyswQwOaj3QOFex7kU+k+Sw=';
 *   style-src  'self' 'unsafe-inline' https://fonts.googleapis.com;
 *   connect-src 'self';
 *
 * Consequences you must keep true when editing this file:
 *   - no inline <script>, no on* attributes, no eval/new Function
 *     (script-src has no 'unsafe-inline');
 *   - no fetch/XHR/beacon (connect-src is 'self' only);
 *   - all styles come from assets/css/feedback.css.
 *
 * >>> If a Cloudflare Worker (or any other host) is ever added as the feedback
 * >>> transport, its origin MUST be appended to connect-src in the CSP meta tag
 * >>> at portfolio.html:7, or the request is blocked on that page only.
 *
 * Submitting opens a draft confirmation modal that shows the exact title,
 * body and labels, plus the final URL. Nothing leaves the page until the
 * visitor presses "Open GitHub Issue" (which opens
 * https://github.com/carriemplay/carriemdesigns-website-2026/issues/new
 * with the issue pre-filled) or "Copy Markdown". A pin is dropped only after
 * one of those two actually happens. GitHub issues are public and indexable,
 * which is why the popover leads with a privacy notice.
 */
(function () {
  'use strict';

  if (window.__cmFeedbackLoaded) return;

  /* The flag is set at the END of build() (not here): if build() throws
   * partway, a re-executed script must be allowed to retry rather than the
   * widget silently dying for the rest of the session. A bfcache restore
   * never re-executes scripts, so this guard only ever matters for a
   * duplicate <script> tag. */

  /* ---------------------------------------------------------------- config */

  var ISSUE_BASE = 'https://github.com/carriemplay/carriemdesigns-website-2026/issues/new';
  var STORAGE_KEY = 'cm_feedback_pins:' + location.pathname;
  /* Matches the CSS breakpoint (was 600, widened to 640 in the HIG rewrite). */
  var MOBILE_MAX = 640;

  /* Comment length cap. 2000 chars of ASCII encodes to ~2.4k in the issue
   * URL, and the boilerplate around it is ~700 chars, so the URL stays far
   * below the 7000-char guard kept in the submit path. The guard stays as
   * the backstop for pathological input (2000 chars of %-escaped punctuation
   * can reach ~6k). No maxlength attribute: the over-limit state must be
   * reachable so the form can explain it instead of silently truncating. */
  var MAX_COMMENT = 2000;
  var WARN_COMMENT = 1800;

  /* Overlay geometry. 8px outward pad is asserted by the verify harness. */
  var OVERLAY_PAD = 8;

  /* Pickability floor. 16px is what excludes the decoder's 1x1 .sr-only file
   * input (styles.css:212-218) and its ~13px data-focus radios. */
  var MIN_TARGET_HEIGHT = 16;
  var MIN_TARGET_WIDTH = 16;

  /* Cap on borrowed tabindex nodes: fine-grained discovery is much larger
   * than the old section list and 200 tab stops is worse than 100. */
  var MAX_BORROWED = 100;
  /* GitHub's own username grammar; anything else is a broken mention. */
  var USERNAME_RE = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;

  var DISCLAIMER =
    "Note: This will generate a GitHub issue, which is public and indexable. " +
    "Only provide information you're comfortable sharing.";

  /* `label` is the prompt's wording verbatim and is still what buildIssue()
   * writes into the issue body ("**Priority:** `#tag` — label"); `title` is
   * the new grouped-inset row heading shown next to the chip. */
  var TAGS = [
    { id: 'fyi', title: 'FYI', label: 'No hill to die on.' },
    { id: 'suggestion', title: 'Suggestion', label: 'Seen the hill, take it or leave it.' },
    { id: 'recommendation', title: 'Recommendation', label: 'Climbed the hill, walked back down.' },
    { id: 'plea', title: 'Plea', label: 'Ready to die on this hill (prioritize!).' }
  ];

  /* Any element matching this is a reviewable target. Innermost match wins:
   * targetFrom() walks up from the event node, so a wrapper can never swallow
   * the element inside it. Position in this list carries no priority — it is
   * one selector set, evaluated by Element.matches — it is ordered
   * explicit -> structural -> coarse for readability only. */
  var TARGET_SELECTOR = [
    '[data-fb-target]',
    'main h1', 'main h2', 'main h3', 'main h4',
    '[class*="card"]',
    '[class*="callout"]',
    '[class*="dropzone"]',
    '[class*="media-frame"]',
    'main a',
    'main button',
    'main input',
    'main textarea',
    'main select',
    '.site-nav__link',
    'nav a',
    'main section',
    'main [id]',
    '[aria-labelledby]',
    'body > header',
    'body > footer',
    'header',
    'footer'
  ].join(', ');

  /* ----------------------------------------------------------------- state */

  var root = null;
  var trigger = null;
  var bar = null;
  var popover = null;
  var pinLayer = null;
  var overlay = null;   // #fb-selection-overlay, positioned per hover
  var tagEl = null;     // #fb-selection-tag, the name pill
  var modal = null;     // .cm-feedback__modal, built lazily on first submit
  var modalBackdrop = null; // scrim behind the aria-modal draft dialog
  var borrowedTabindex = []; // exactly the nodes we set tabindex on

  var inspecting = false;
  var hovered = null;      // element currently outlined
  var activeTarget = null; // element the open popover is commenting on
  var anchorPoint = { x: 0, y: 0 };
  var anchorFrac = { fx: 0.5, fy: 0.5 }; // click position as a fraction of the target box, captured at click time
  var pins = [];           // { n, el, fx, fy, tag, section, sectionId, comment }
  var pinCounter = 0;
  var restored = {};       // pin numbers already rehydrated from sessionStorage
  var pendingRestore = 0;  // saved pins whose target is not in the DOM yet
  var lastFocus = null;
  var frameQueued = false;
  var uid = 0;

  /* --------------------------------------------------------------- helpers */

  /* A text "×" renders high in most UI fonts: the glyph's ink box is not
     centred in the line box, so a flex-centred 18px character reads off-centre
     even when the box maths is right. An SVG with integer coords centres
     exactly, and matches the site rule for icon geometry (1:1 viewBox, even
     stroke, integer endpoints). */
  function closeIcon() {
    var span = el('span', 'cm-feedback__glyph', { 'aria-hidden': 'true' });
    span.innerHTML =
      '<svg viewBox="0 0 14 14" width="14" height="14" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" focusable="false">' +
      '<path d="M4 4l6 6M10 4l-6 6"/>' +
      '</svg>';
    return span;
  }

  function el(tag, className, attrs) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (attrs) {
      for (var k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
        if (k === 'text') node.textContent = attrs[k];
        else node.setAttribute(k, attrs[k]);
      }
    }
    return node;
  }

  function clamp(n, min, max) {
    return n < min ? min : n > max ? max : n;
  }

  function isOurs(node) {
    return !!(root && node && root.contains(node));
  }

  function isVisible(node) {
    if (!node || !node.getBoundingClientRect) return false;
    var r = node.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  /* Stable, human-readable name for a target: aria-labelledby text, then
   * data-feedback-name, then a de-slugged id, then tag + ordinal. */
  function targetName(node) {
    if (!node) return 'Page';
    var by = node.getAttribute && node.getAttribute('aria-labelledby');
    if (by) {
      var parts = by.split(/\s+/);
      var words = [];
      for (var i = 0; i < parts.length; i++) {
        var ref = document.getElementById(parts[i]);
        if (ref && ref.textContent) words.push(ref.textContent.trim());
      }
      if (words.length) return words.join(' · ');
    }
    var named = node.getAttribute && node.getAttribute('data-feedback-name');
    if (named) return named;
    if (node.id) {
      return node.id
        .replace(/[-_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/^\s+|\s+$/g, '')
        .replace(/^./, function (c) { return c.toUpperCase(); });
    }
    var tag = node.tagName.toLowerCase();
    if (tag === 'header') return 'Header';
    if (tag === 'footer') return 'Footer';
    return tag + ' ' + (node.className ? String(node.className).split(/\s+/)[0] : '');
  }

  function targetId(node) {
    if (!node) return '';
    if (node.id) return node.id;
    if (!node.getAttribute('data-cm-feedback-id')) {
      uid += 1;
      node.setAttribute('data-cm-feedback-id', 'cm-fb-' + uid);
    }
    return node.getAttribute('data-cm-feedback-id');
  }

  function pageUrl() {
    return location.origin + location.pathname + location.search + location.hash;
  }

  /* trim -> strip leading @ -> trim. The other order leaves " @foo" as "@foo"
   * and then emits "@@foo", which mentions nobody. */
  function cleanUsername(raw) {
    return String(raw || '').trim().replace(/^@+/, '').trim();
  }

  function slug(text) {
    return String(text || '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  }

  /* Stable selector for an element, so a pin can be restored after a reload
   * even when the target has no id of its own. */
  function cssPath(node) {
    if (!node || node.nodeType !== 1) return '';
    var parts = [];
    var topChildOfBody = true;
    var current = node;
    while (current && current.nodeType === 1 && current !== document.body) {
      var tag = current.tagName.toLowerCase();
      if (current.id) {
        var id = (window.CSS && CSS.escape) ? CSS.escape(current.id) : current.id;
        parts.unshift(tag + '#' + id);
        topChildOfBody = current.parentElement === document.body;
        break;
      }
      var index = 1;
      for (var sib = current.previousElementSibling; sib; sib = sib.previousElementSibling) {
        if (sib.tagName === current.tagName) index += 1;
      }
      parts.unshift(tag + ':nth-of-type(' + index + ')');
      current = current.parentElement;
    }
    /* The 'body > ' prefix is only valid while the chain's top is a direct
     * child of body; after an id break the true parent chain is unknown. */
    return parts.length ? (topChildOfBody ? 'body > ' : '') + parts.join(' > ') : '';
  }

  function pageFile() {
    var parts = location.pathname.split('/');
    return parts[parts.length - 1] || 'index.html';
  }

  /* ------------------------------------------------------ target discovery */

  /* Decoration inside a card or frame. Hovering div.case-card__visual
   * (projects.html:116) or div.media-frame__placeholder (about.html:57) must
   * resolve to the card, otherwise every card whose body is a picture is
   * pickable only by its text. */
  var DECOR_RE = /__(?:visual|placeholder|img|icon|overlay|badge|thumb)(?:__|--|$)/;

  function isDecor(node) {
    var cls = node.className;
    if (!cls || typeof cls !== 'string') return false;
    var tokens = cls.split(/\s+/);
    for (var i = 0; i < tokens.length; i++) {
      if (DECOR_RE.test(tokens[i])) return true;
    }
    return false;
  }

  function matchesTarget(node) {
    if (!node || node.nodeType !== 1) return false;
    var fn = node.matches || node.msMatchesSelector || node.webkitMatchesSelector;
    if (!fn) return false;
    return fn.call(node, TARGET_SELECTOR);
  }

  function isNativelyFocusable(node) {
    var tag = node.tagName;
    if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return true;
    return tag === 'A' && node.hasAttribute('href');
  }

  /* A target must be big enough to aim at. Two exclusions beyond the size
   * floor, both measured, not guessed:
   *  - aria-hidden decoration (about.html:57 media-frame__placeholder);
   *  - a link inside <p>: its box is line-height tall, so it would pass the
   *    16px floor and turn every sentence in body copy into a hair-trigger.
   *    Nav/CTA links are never inside <p> (portfolio.html:60-64, index.html:64). */
  function isPickable(node) {
    if (!node || node.nodeType !== 1) return false;
    if (isOurs(node)) return false;
    if (node.getAttribute('aria-hidden') === 'true') return false;
    if (node.tagName === 'A' && node.closest && node.closest('p')) return false;
    if (isDecor(node)) return false;
    var r = node.getBoundingClientRect();
    return r.width >= MIN_TARGET_WIDTH && r.height >= MIN_TARGET_HEIGHT;
  }

  function collectTargets() {
    var found = [];
    var nodes = document.querySelectorAll(TARGET_SELECTOR);
    for (var i = 0; i < nodes.length; i++) {
      if (isPickable(nodes[i])) found.push(nodes[i]);
    }
    return found;
  }

  /* Genuinely interactive elements. These stay their own unit even inside an
   * opted-in block, so a CTA in a card is still clickable as a CTA. */
  var CONTROL_SELECTOR = 'a, button, input, textarea, select, [role="button"]';

  function isControl(node) {
    var fn = node.matches || node.msMatchesSelector || node.webkitMatchesSelector;
    return !!(fn && fn.call(node, CONTROL_SELECTOR));
  }

  /* Innermost wins, with one refinement for this design system: an explicit
   * [data-fb-target] acts as a CEILING over structural matches. The site is
   * BEM, so every child of a card embeds the block name —
   * .case-card__content and .capability-card__list both match
   * [class*="card"], and an innermost-only walk would return them instead of
   * the card the author opted into (and name all six capability cards
   * "ul capability-card__list"). A control pierces the ceiling, a heading
   * does not: the opt-in is the author's chosen unit, so its own <h3> belongs
   * to it. */
  function targetFrom(node) {
    if (!node || node.nodeType !== 1) return null;
    var current = node;
    var innermost = null;
    var optIn = null;
    var control = null;
    while (current && current.nodeType === 1 && current !== document.documentElement) {
      if (matchesTarget(current) && isPickable(current)) {
        if (!innermost) innermost = current;
        if (!optIn && current.hasAttribute('data-fb-target')) optIn = current;
        if (!control && isControl(current)) control = current;
      }
      current = current.parentElement;
    }
    if (!optIn) return innermost;
    if (control && control !== optIn && optIn.contains(control)) return control;
    return optIn;
  }

  /* ------------------------------------------------------------ inspection */

  function setHover(node) {
    if (hovered === node) {
      if (node) placeOverlay(node);
      return;
    }
    hovered = node;
    if (!node) {
      if (overlay) overlay.hidden = true;
      if (tagEl) tagEl.hidden = true;
      return;
    }
    if (overlay) overlay.hidden = false;
    if (tagEl) {
      tagEl.textContent = targetName(node);
      /* While the form is open the pill would be painted under the popover;
       * the overlay alone still shows what is being commented on. */
      tagEl.hidden = !!(popover && !popover.hidden);
    }
    placeOverlay(node);
  }

  /* Zero-layout-shift highlight. The target element is NEVER touched — no
   * class, no style, no attribute (the borrowed tabindex in
   * makeTargetsFocusable is the only exception and it is keyboard-only).
   * Both layers are position:fixed children of .cm-feedback, and .cm-feedback
   * itself declares no position/transform/filter, so getBoundingClientRect()
   * viewport coordinates map 1:1 onto left/top with no scroll maths.
   * Rounding is applied to the target box BEFORE the pad is added, so the
   * overlay is the target expanded by exactly OVERLAY_PAD on all four sides. */
  function placeOverlay(node) {
    if (!overlay) return;
    var r = node.getBoundingClientRect();
    overlay.style.left = (Math.round(r.left) - OVERLAY_PAD) + 'px';
    overlay.style.top = (Math.round(r.top) - OVERLAY_PAD) + 'px';
    overlay.style.width = Math.max(0, Math.round(r.width) + OVERLAY_PAD * 2) + 'px';
    overlay.style.height = Math.max(0, Math.round(r.height) + OVERLAY_PAD * 2) + 'px';
    if (tagEl && !tagEl.hidden) placeTag(r);
  }

  /* Pill placement: above the overlay, flipped below when that would clip the
   * top of the viewport, then clamped into [8, innerWidth - width - 8] and
   * [8, innerHeight - height - 8]. Order matters — measure after unhiding,
   * because offsetWidth/offsetHeight are 0 on a [hidden] element. */
  function placeTag(r) {
    var tw = tagEl.offsetWidth;
    var th = tagEl.offsetHeight;
    var top = Math.round(r.top) - OVERLAY_PAD - th - 6;
    if (top < 8) top = Math.round(r.bottom) + OVERLAY_PAD + 6;
    if (top + th > window.innerHeight - 8) top = Math.max(8, window.innerHeight - th - 8);
    var left = clamp(Math.round(r.left) - OVERLAY_PAD, 8, Math.max(8, window.innerWidth - tw - 8));
    tagEl.style.top = top + 'px';
    tagEl.style.left = left + 'px';
  }

  function onPointerOver(e) {
    if (!inspecting || isOurs(e.target)) return;
    setHover(targetFrom(e.target));
  }

  function onInspectClick(e) {
    if (!inspecting) return;
    if (isOurs(e.target)) return;          // let the widget's own UI work
    var node = targetFrom(e.target);
    if (!node) return;
    e.preventDefault();
    e.stopPropagation();
    anchorPoint = { x: e.clientX, y: e.clientY };
    anchorFrac = fractionOf(node, anchorPoint);
    openPopover(node);
  }

  /* Position of a viewport point as a fraction of a node's box. Captured when
   * the popover opens, so a scroll while the form is open cannot move the pin. */
  function fractionOf(node, point) {
    var r = node.getBoundingClientRect();
    return {
      fx: r.width ? clamp((point.x - r.left) / r.width, 0.02, 0.98) : 0.5,
      fy: r.height ? clamp((point.y - r.top) / r.height, 0.02, 0.98) : 0.5
    };
  }

  /* Sections are not focusable by default, so a keyboard user could enter
   * inspect mode and then have no way to pick a target. Borrow tabindex for
   * the duration of inspect mode and put every original value back on exit. */
  function makeTargetsFocusable(on) {
    var i;
    if (on) {
      var nodes = collectTargets();
      var borrowed = 0;
      for (i = 0; i < nodes.length; i++) {
        var node = nodes[i];
        /* Links, buttons and fields are already tab stops. */
        if (isNativelyFocusable(node)) continue;
        if (borrowed >= MAX_BORROWED) break;
        borrowed += 1;
        var prev = node.getAttribute('tabindex');
        node.setAttribute('data-cm-fb-tabindex', prev === null ? '\u0000none' : prev);
        node.setAttribute('tabindex', '0');
        borrowedTabindex.push(node);
      }
      return;
    }
    /* Restore from the recorded list, not from a fresh collectTargets(): the
     * deck unlocks and the header/footer partials land while inspect mode is
     * on, so re-deriving the set leaks tabindex="0" onto anything the DOM
     * removed or re-created in the meantime. */
    for (i = 0; i < borrowedTabindex.length; i++) {
      var owned = borrowedTabindex[i];
      var saved = owned.getAttribute('data-cm-fb-tabindex');
      if (saved === null) continue;
      if (saved === '\u0000none') owned.removeAttribute('tabindex');
      else owned.setAttribute('tabindex', saved);
      owned.removeAttribute('data-cm-fb-tabindex');
    }
    borrowedTabindex = [];
  }

  function onFocusIn(e) {
    if (!inspecting || isOurs(e.target)) return;
    var node = targetFrom(e.target);
    if (!node) return;
    setHover(node);
  }

  function enterInspect() {
    if (inspecting) return;
    inspecting = true;
    collectTargets(); // re-scan: header.html / footer.html are injected async
    makeTargetsFocusable(true);
    document.documentElement.classList.add('cm-fb-inspecting');
    root.classList.add('cm-feedback--inspecting');
    trigger.setAttribute('aria-pressed', 'true');
    if (bar) bar.hidden = false;
    document.addEventListener('mouseover', onPointerOver, true);
    document.addEventListener('click', onInspectClick, true);
    /* No keydown registration here: the one installed in build() is
     * persistent. exitInspect must not remove it, so it is not (re)added
     * and removed per cycle. The handler no-ops when not inspecting. */
    document.addEventListener('focusin', onFocusIn, true);
  }

  function exitInspect() {
    if (!inspecting) return;
    inspecting = false;
    setHover(null);
    /* Order matters: restore focus FIRST, while the borrowed tabindex is
     * still present, then strip it. Reversed, focus lands on <body>. */
    closePopover();
    makeTargetsFocusable(false);
    document.documentElement.classList.remove('cm-fb-inspecting');
    root.classList.remove('cm-feedback--inspecting');
    trigger.setAttribute('aria-pressed', 'false');
    if (bar) bar.hidden = true;
    document.removeEventListener('mouseover', onPointerOver, true);
    document.removeEventListener('click', onInspectClick, true);
    document.removeEventListener('focusin', onFocusIn, true);
    /* Hiding the bar or removing a focused target collapses focus to
     * <body>; hand it to the trigger instead. */
    var a = document.activeElement;
    if (a === document.body || a === document) trigger.focus();
  }

  function toggleInspect() {
    if (inspecting) exitInspect();
    else enterInspect();
  }

  /* ---------------------------------------------------------------- popover */

  function buildPopover() {
    popover = el('div', 'cm-feedback__popover', {
      role: 'dialog',
      'aria-modal': 'false',
      'aria-labelledby': 'cm-fb-popover-title',
      hidden: ''
    });

    var head = el('div', 'cm-feedback__popover-head');
    var heading = el('h2', 'cm-feedback__popover-title', {
      id: 'cm-fb-popover-title',
      text: 'Feedback on this section'
    });
    var context = el('p', 'cm-feedback__context');
    var close = el('button', 'cm-feedback__close', {
      type: 'button',
      'aria-label': 'Close feedback form'
    });
    close.appendChild(closeIcon());
    close.addEventListener('click', closePopover);
    head.appendChild(heading);
    head.appendChild(close);

    var note = el('p', 'cm-feedback__note', { text: DISCLAIMER });

    var form = el('form', 'cm-feedback__form', { novalidate: 'novalidate' });

    /* Grouped-inset rows: radio, chip, title, description. DOM order matters
     * twice over — the real radio stays visible (HIG) and the CSS
     * `:checked ~ .cm-feedback__chip` fallback needs the chip AFTER the input
     * for browsers without :has(). */
    var tagsField = el('fieldset', 'cm-feedback__tags');
    tagsField.appendChild(el('legend', 'cm-feedback__legend', { text: 'How strongly do you feel?' }));
    /* The rows live in an inner group, not on the fieldset itself: a
     * <legend> is notched into its own fieldset's top border by every engine,
     * so the grouped-inset chrome has to sit on a plain div below the legend. */
    var tagsGroup = el('div', 'cm-feedback__inset-group');
    for (var i = 0; i < TAGS.length; i++) {
      var tag = TAGS[i];
      var wrap = el('label', 'cm-feedback__tag');
      var input = el('input', 'cm-feedback__tag-input', {
        type: 'radio',
        name: 'cm-fb-tag',
        value: tag.id,
        required: 'required'
      });
      wrap.appendChild(input);
      wrap.appendChild(el('span', 'cm-feedback__chip', { text: '#' + tag.id }));
      wrap.appendChild(el('span', 'cm-feedback__tag-title', { text: tag.title }));
      wrap.appendChild(el('span', 'cm-feedback__tag-desc', { text: tag.label }));
      tagsGroup.appendChild(wrap);
    }
    tagsField.appendChild(tagsGroup);

    /* Comment: label -> static helper ABOVE -> textarea -> live counter BELOW. */
    var commentWrap = el('div', 'cm-feedback__field');
    var commentId = 'cm-fb-comment';
    commentWrap.appendChild(el('label', 'cm-feedback__label', {
      for: commentId,
      text: 'Comment'
    }));
    commentWrap.appendChild(el('p', 'cm-feedback__helper', {
      text: 'Be specific about copy, layout, or interactions.'
    }));
    var comment = el('textarea', 'cm-feedback__textarea', {
      id: commentId,
      name: 'cm-fb-comment',
      rows: '4',
      required: 'required',
      placeholder: 'What are you seeing, and what would you change?'
    });
    commentWrap.appendChild(comment);
    var counter = el('p', 'cm-feedback__counter', { text: '0 / ' + MAX_COMMENT });
    commentWrap.appendChild(counter);

    var reporter = el('fieldset', 'cm-feedback__reporter');
    reporter.appendChild(el('legend', 'cm-feedback__legend', {
      text: 'Reporter info (optional)'
    }));
    var reporterGroup = el('div', 'cm-feedback__inset-group');

    var nameWrap = el('div', 'cm-feedback__row');
    var nameId = 'cm-fb-name';
    nameWrap.appendChild(el('label', 'cm-feedback__label', { for: nameId, text: 'Name / Nickname' }));
    nameWrap.appendChild(el('p', 'cm-feedback__helper', {
      text: 'Shown in the public issue\u2019s reporter notes.'
    }));
    var nameInput = el('input', 'cm-feedback__input', {
      id: nameId, name: 'cm-fb-name', type: 'text', autocomplete: 'nickname'
    });
    nameWrap.appendChild(nameInput);

    /* Username: label -> helper -> input -> live hint -> subscribe. The hint
     * is the aria-describedby target so the error text is announced when the
     * field takes focus, not only when it changes. */
    var ghWrap = el('div', 'cm-feedback__row');
    var ghId = 'cm-fb-username';
    ghWrap.appendChild(el('label', 'cm-feedback__label', { for: ghId, text: 'GitHub @username' }));
    ghWrap.appendChild(el('p', 'cm-feedback__helper', {
      text: 'Only appears in the issue if you submit.'
    }));
    var ghInput = el('input', 'cm-feedback__input', {
      id: ghId, name: 'cm-fb-username', type: 'text',
      autocomplete: 'off', spellcheck: 'false', placeholder: 'username',
      'aria-describedby': 'cm-fb-username-hint'
    });
    ghWrap.appendChild(ghInput);
    var hint = el('p', 'cm-feedback__hint', {
      id: 'cm-fb-username-hint',
      text: 'Optional. Letters, digits and hyphens.'
    });
    ghWrap.appendChild(hint);

    var subWrap = el('label', 'cm-feedback__subscribe');
    var subInput = el('input', 'cm-feedback__checkbox', {
      id: 'cm-fb-subscribe', name: 'cm-fb-subscribe', type: 'checkbox', disabled: 'disabled'
    });
    subWrap.appendChild(subInput);
    subWrap.appendChild(el('span', '', { text: 'Subscribe to GitHub updates' }));
    ghWrap.appendChild(subWrap);

    reporterGroup.appendChild(nameWrap);
    reporterGroup.appendChild(ghWrap);
    reporter.appendChild(reporterGroup);

    var error = el('p', 'cm-feedback__error', { role: 'alert', hidden: '' });

    var actions = el('div', 'cm-feedback__actions');
    var submit = el('button', 'cm-feedback__submit', {
      type: 'submit',
      text: 'Review issue draft'
    });
    var cancel = el('button', 'cm-feedback__cancel', { type: 'button', text: 'Cancel' });
    actions.appendChild(submit);
    actions.appendChild(cancel);

    form.appendChild(tagsField);
    form.appendChild(commentWrap);
    form.appendChild(reporter);
    form.appendChild(error);
    form.appendChild(actions);

    popover.appendChild(head);
    popover.appendChild(context);
    popover.appendChild(note);
    popover.appendChild(form);

    /* Live state ---------------------------------------------------------- */

    function updateCounter() {
      var n = comment.value.length;
      var cls = 'cm-feedback__counter';
      if (n > MAX_COMMENT) cls += ' cm-feedback__counter--over';
      else if (n >= WARN_COMMENT) cls += ' cm-feedback__counter--warn';
      counter.className = cls;
      counter.textContent = n + ' / ' + MAX_COMMENT;
    }
    comment.addEventListener('input', updateCounter);

    /* Subscribe is gated on a VALID handle, not merely a non-empty one. HEAD
     * (:496-500) only checked length > 0, so "@@" or "a b" enabled a checkbox
     * that readForm() then rejected at submit time. */
    function updateUsernameHint() {
      var raw = cleanUsername(ghInput.value);
      var valid = raw.length > 0 && USERNAME_RE.test(raw);
      subInput.disabled = !valid;
      if (!valid) subInput.checked = false;
      var cls = 'cm-feedback__hint';
      var msg;
      if (!raw) {
        msg = 'Optional. Letters, digits and hyphens.';
      } else if (!valid) {
        cls += ' cm-feedback__hint--error';
        msg = 'Enter a valid GitHub username (letters, digits and hyphens; no @).';
      } else if (subInput.checked) {
        cls += ' cm-feedback__hint--ok';
        msg = 'cc @' + raw + ' will appear in the issue.';
      } else {
        msg = '@' + raw + ' shown in reporter notes only.';
      }
      hint.className = cls;
      hint.textContent = msg;
    }
    ghInput.addEventListener('input', updateUsernameHint);
    subInput.addEventListener('change', updateUsernameHint);

    cancel.addEventListener('click', closePopover);

    /* Submit NO LONGER opens GitHub. It validates, builds the issue and opens
     * the draft confirmation modal; window.open happens only from the modal's
     * "Open GitHub Issue" button, and addPin only after that call returns a
     * window (or after the markdown is actually copied). */
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!activeTarget || !document.contains(activeTarget)) {
        showError('That section has changed \u2014 please reopen the form.');
        return;
      }
      var data = readForm();
      if (!data) return;
      if (!data.tag) { showError('Pick a priority tag so the issue can be triaged.'); return; }
      if (!data.comment) { showError('Add a comment before reviewing the issue.'); return; }
      if (data.comment.length > MAX_COMMENT) {
        showError('That comment is ' + (data.comment.length - MAX_COMMENT) +
          ' characters over the ' + MAX_COMMENT + '-character limit \u2014 please trim it.');
        comment.focus();
        return;
      }
      var issue;
      try { issue = buildIssue(data); }
      catch (err) { showError('Could not build the issue link \u2014 try removing unusual characters.'); return; }
      if (issue.url.length > 7000) {
        showError('That comment is too long for a GitHub issue link \u2014 please trim it.');
        return;
      }
      showError('');
      openModal(issue, data);
    });

    popover.__fields = {
      context: context,
      comment: comment,
      counter: counter,
      name: nameInput,
      gh: ghInput,
      hint: hint,
      subscribe: subInput,
      error: error,
      submit: submit,
      form: form,
      clearDraft: clearDraft
    };

    function readForm() {
      var checked = form.querySelector('input[name="cm-fb-tag"]:checked');
      var username = cleanUsername(ghInput.value);
      if (username && !USERNAME_RE.test(username)) {
        showError('Enter a valid GitHub username (letters, digits and hyphens; no @).');
        return null;
      }
      return {
        tag: checked ? checked.value : '',
        comment: comment.value.trim(),
        name: nameInput.value.replace(/[\r\n]+/g, ' ').trim(),
        username: username,
        subscribe: subInput.checked && !subInput.disabled
      };
    }

    function showError(msg) {
      error.textContent = msg || '';
      error.hidden = !msg;
    }

    /* form.reset() fires no input event, so the derived UI is rebuilt by hand. */
    function clearDraft() {
      form.reset();
      subInput.disabled = true;
      showError('');
      updateCounter();
      updateUsernameHint();
      removeModalFallback();
    }

    updateCounter();
    updateUsernameHint();

    return popover;
  }

  function openPopover(node) {
    if (!popover) buildPopover();
    /* Capture the page's focus only when we own the transition: a retarget
     * while the popover is open would otherwise capture the form's own
     * textarea, which closePopover could never focus back. */
    if (popover.hidden) lastFocus = document.activeElement;
    activeTarget = node;
    var f = popover.__fields;
    f.context.textContent = targetName(node) + ' \u00b7 ' + pageFile();
    popover.hidden = false;
    if (tagEl) tagEl.hidden = true;
    positionPopover();
    f.comment.focus();
  }

  function closePopover(keepTarget) {
    if (!popover || popover.hidden) return;
    /* The modal is a child of the same transition: closing the form must not
     * leave a modal floating over a hidden popover. */
    closeModal();
    popover.hidden = true;
    if (!keepTarget) activeTarget = null;
    if (inspecting && hovered && tagEl) {
      tagEl.hidden = false;
      placeOverlay(hovered);
    }
    /* document.body always satisfies document.contains() but focus() is a
     * no-op on it — treat it as "no meaningful previous focus". */
    if (lastFocus && lastFocus !== document.body && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
    else if (trigger) trigger.focus();
  }

  function positionPopover() {
    if (!popover || popover.hidden) return;
    var mobile = window.innerWidth <= MOBILE_MAX;
    if (mobile) {
      popover.style.left = '';
      popover.style.top = '';
      popover.classList.add('cm-feedback__popover--centered');
      return;
    }
    popover.classList.remove('cm-feedback__popover--centered');
    var w = popover.offsetWidth || 380;
    var h = popover.offsetHeight || 460;
    var left = anchorPoint.x + 16;
    var top = anchorPoint.y + 16;
    if (left + w > window.innerWidth - 12) left = anchorPoint.x - w - 16;
    if (left < 12) left = 12;
    if (top + h > window.innerHeight - 12) top = Math.max(12, window.innerHeight - h - 12);
    /* The keyboard path anchors on the focused target's own box (see
     * onKeydown), and a section taller than the viewport can have a negative
     * top once the browser has scrolled it into view. Without this clamp the
     * panel renders above the viewport and the whole form is unreachable —
     * the old code only clamped the right and bottom edges. */
    if (top < 12) top = 12;
    popover.style.left = Math.round(left) + 'px';
    popover.style.top = Math.round(top) + 'px';
  }

  /* ------------------------------------------------------------ issue build */

  function tagMeta(id) {
    for (var i = 0; i < TAGS.length; i++) if (TAGS[i].id === id) return TAGS[i];
    return { id: id, label: '' };
  }

  function buildIssue(data) {
    var section = targetName(activeTarget);
    var sectionId = targetId(activeTarget);
    var meta = tagMeta(data.tag);
    var shortSection = section.length > 80 ? section.slice(0, 77) + '\u2026' : section;
    var title = '[feedback] ' + shortSection + ' on ' + pageFile() + ' (#' + data.tag + ')';

    var lines = [];
    lines.push('**Page:** ' + pageUrl());
    lines.push(sectionId
      ? '**Section:** `' + sectionId + '` \u2014 ' + section
      : '**Section:** ' + section);
    lines.push('**Priority:** `#' + data.tag + '` \u2014 ' + meta.label);
    lines.push('');
    lines.push('### Comment');
    lines.push('');
    lines.push(data.comment);
    lines.push('');
    if (data.name || data.username) {
      lines.push('### Reporter');
      lines.push('');
      /* Inline code neutralises @mentions and markdown in a visitor-supplied
       * name: the only permitted mention is the gated cc below. */
      if (data.name) lines.push('- Name / Nickname: `' + data.name.replace(/`/g, "'") + '`');
      if (data.username) lines.push('- GitHub: @' + data.username);
      lines.push('');
    }
    if (data.username && data.subscribe) {
      lines.push('cc @' + data.username);
      lines.push('');
    }
    lines.push('---');
    lines.push('_Submitted with the on-page feedback widget._');
    var body = lines.join('\n');

    var labels = ['feedback', data.tag].join(',');
    var url = ISSUE_BASE +
      '?title=' + encodeURIComponent(title) +
      '&body=' + encodeURIComponent(body) +
      '&labels=' + labels.split(',').map(encodeURIComponent).join(',');

    /* body and labels are returned so the draft modal can show the exact
     * text and label set that will be created, not a re-derived guess. */
    return {
      url: url,
      markdown: '# ' + title + '\n\n' + body,
      title: title,
      body: body,
      labels: labels
    };
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; },
        function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    var prev = document.activeElement;
    /* tabindex -1, not aria-hidden: an element that takes focus must never be
     * hidden from assistive tech. */
    var ta = el('textarea', 'cm-feedback__offscreen', { tabindex: '-1', readonly: '' });
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.body.removeChild(ta);
    if (prev && prev.focus && document.contains(prev)) prev.focus();
    return ok;
  }

  /* -------------------------------------------------------- draft modal --- */

  function focusables(container) {
    var list = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (n.disabled || n.hidden) continue;
      if (!n.getClientRects || !n.getClientRects().length) continue;
      out.push(n);
    }
    return out;
  }

  function buildModal() {
    modal = el('div', 'cm-feedback__modal', {
      id: 'cm-fb-draft-modal',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'cm-fb-modal-title',
      hidden: ''
    });

    var card = el('div', 'cm-feedback__modal-card');
    card.appendChild(el('h2', 'cm-feedback__modal-title', {
      id: 'cm-fb-modal-title',
      text: 'Review your issue draft'
    }));
    card.appendChild(el('p', 'cm-feedback__helper', {
      text: 'Nothing is sent until you open the issue or copy the markdown.'
    }));

    /* Page-scoped status note, moved here from the form: the note is about the
     * state of the whole workflow, so it belongs with the review, not with the
     * fields. Only built when the host page opts in with
     * <body data-fb-status-note="...">, so another page never inherits it. */
    var statusNoteText = document.body.getAttribute('data-fb-status-note');
    if (statusNoteText) {
      card.appendChild(el('p', 'cm-feedback__note cm-feedback__note--status', {
        text: statusNoteText
      }));
    }

    var draft = el('div', 'cm-feedback__draft');
    draft.appendChild(el('p', 'cm-feedback__draft-label', { text: 'Title' }));
    var draftTitle = el('p', 'cm-feedback__draft-title');
    draft.appendChild(draftTitle);
    draft.appendChild(el('p', 'cm-feedback__draft-label', { text: 'Labels' }));
    var draftLabels = el('p', 'cm-feedback__draft-labels');
    draft.appendChild(draftLabels);
    draft.appendChild(el('p', 'cm-feedback__draft-label', { text: 'Body' }));
    var draftBody = el('pre', 'cm-feedback__pre cm-feedback__draft-body');
    draft.appendChild(draftBody);
    draft.appendChild(el('p', 'cm-feedback__draft-label', { text: 'Issue URL' }));
    var draftUrl = el('p', 'cm-feedback__draft-url');
    draft.appendChild(draftUrl);
    card.appendChild(draft);

    var actions = el('div', 'cm-feedback__actions');
    var openBtn = el('button', 'cm-feedback__submit', { type: 'button', text: 'Open GitHub Issue' });
    var copyBtn = el('button', 'cm-feedback__copy', { type: 'button', text: 'Copy Markdown' });
    var backBtn = el('button', 'cm-feedback__cancel', { type: 'button', text: 'Back' });
    actions.appendChild(openBtn);
    actions.appendChild(copyBtn);
    actions.appendChild(backBtn);
    card.appendChild(actions);

    modal.appendChild(card);
    /* The draft dialog is aria-modal="true", so it gets a scrim: everything
     * behind it is inert while it is open. Built alongside the modal and
     * toggled in openModal/closeModal so the two can never disagree. */
    modalBackdrop = el('div', 'cm-feedback__modal-backdrop', { hidden: '' });
    root.appendChild(modalBackdrop);
    root.appendChild(modal);

    openBtn.addEventListener('click', function () {
      var d = modal.__draft;
      if (!d) return;
      if (!activeTarget || !document.contains(activeTarget)) { backFromModal(); return; }
      /* A popup blocker must not eat the report: fall back to the copy panel
       * with the modal still open, and add no pin. */
      var win = null;
      try { win = window.open(d.issue.url, '_blank'); } catch (err) { win = null; }
      if (!win) { showModalFallback(d.issue.markdown); return; }
      try { win.opener = null; } catch (err) { /* cross-origin: already isolated */ }
      addPin(activeTarget, anchorFrac, d.data);
      closeModal();
      if (popover && popover.__fields && popover.__fields.clearDraft) popover.__fields.clearDraft();
      closePopover(true);
    });

    copyBtn.addEventListener('click', function () {
      var d = modal.__draft;
      if (!d) return;
      copyBtn.disabled = true;
      var done = function (ok) {
        copyBtn.disabled = false;
        if (!ok) { showModalFallback(d.issue.markdown); return; }
        copyBtn.textContent = 'Copied \u2713';
        window.setTimeout(function () { copyBtn.textContent = 'Copy Markdown'; }, 1800);
        if (activeTarget && document.contains(activeTarget)) {
          addPin(activeTarget, anchorFrac, d.data);
        }
        closeModal();
        if (popover && popover.__fields && popover.__fields.clearDraft) popover.__fields.clearDraft();
        closePopover(true);
      };
      copyText(d.issue.markdown).then(done, function () { done(false); });
    });

    backBtn.addEventListener('click', backFromModal);

    modal.__fields = {
      card: card,
      title: draftTitle,
      labels: draftLabels,
      body: draftBody,
      url: draftUrl,
      open: openBtn,
      copy: copyBtn,
      back: backBtn
    };
  }

  function openModal(issue, data) {
    if (!modal) buildModal();
    var f = modal.__fields;
    f.title.textContent = issue.title;
    f.labels.textContent = issue.labels;
    f.body.textContent = issue.body;
    f.url.textContent = issue.url;
    modal.__draft = { issue: issue, data: data };
    removeModalFallback();
    f.copy.textContent = 'Copy Markdown';
    f.copy.disabled = false;
    modal.hidden = false;
    if (modalBackdrop) modalBackdrop.hidden = false;
    if (tagEl) tagEl.hidden = true;
    f.open.focus();
  }

  function closeModal() {
    if (modalBackdrop) modalBackdrop.hidden = true;
    if (!modal || modal.hidden) return;
    modal.hidden = true;
  }

  /* Back and Esc are the same action: the draft is untouched, focus goes to
   * the form's submit button (never document.body). */
  function backFromModal() {
    closeModal();
    if (popover && !popover.hidden && popover.__fields && popover.__fields.submit) {
      popover.__fields.submit.focus();
    } else if (trigger) {
      trigger.focus();
    }
  }

  function showModalFallback(text) {
    if (!modal) return;
    var card = modal.__fields.card;
    var box = card.querySelector('.cm-feedback__modal-fallback');
    if (!box) {
      box = el('div', 'cm-feedback__fallback cm-feedback__modal-fallback');
      box.appendChild(el('p', 'cm-feedback__draft-label', {
        text: 'Clipboard blocked \u2014 select and copy this:'
      }));
      box.appendChild(el('pre', 'cm-feedback__pre cm-feedback__fallback-pre'));
      card.insertBefore(box, card.querySelector('.cm-feedback__actions'));
    }
    box.querySelector('.cm-feedback__fallback-pre').textContent = text;
  }

  function removeModalFallback() {
    if (!modal) return;
    var box = modal.querySelector('.cm-feedback__modal-fallback');
    if (box && box.parentNode) box.parentNode.removeChild(box);
  }

  /* ------------------------------------------------------------------ pins */

  function addPin(node, frac, data) {
    if (!node) return;
    var position = frac || fractionOf(node, anchorPoint);
    pinCounter += 1;
    var pin = {
      n: pinCounter,
      el: node,
      section: targetName(node),
      sectionId: targetId(node),
      path: cssPath(node),
      fx: position.fx,
      fy: position.fy,
      tag: data.tag,
      comment: data.comment
    };
    pins.push(pin);
    renderPin(pin);
    savePins();
  }

  function renderPin(pin) {
    if (!pinLayer) return;
    var btn = el('button', 'cm-feedback__pin', {
      type: 'button',
      'data-tag': pin.tag,
      'aria-label': 'Feedback pin ' + pin.n + ' on ' + pin.section + ' (#' + pin.tag + ')',
      text: String(pin.n)
    });
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var tip = btn.querySelector('.cm-feedback__pin-tip');
      if (tip) { tip.parentNode.removeChild(tip); return; }
      var t = el('span', 'cm-feedback__pin-tip', {
        text: '#' + pin.tag + ' \u2014 ' + pin.comment
      });
      btn.appendChild(t);
    });
    pin.node = btn;
    pinLayer.appendChild(btn);
    layoutPins();
  }

  function layoutPins() {
    if (!pinLayer) return;
    for (var i = 0; i < pins.length; i++) {
      var pin = pins[i];
      if (!pin.node) continue;
      if (!document.contains(pin.el) || !isVisible(pin.el)) {
        pin.node.hidden = true;
        continue;
      }
      pin.node.hidden = false;
      var r = pin.el.getBoundingClientRect();
      pin.node.style.left = Math.round(r.left + r.width * pin.fx) + 'px';
      pin.node.style.top = Math.round(r.top + r.height * pin.fy) + 'px';
    }
  }

  function onScrollOrResize() {
    if (frameQueued) return;
    frameQueued = true;
    window.requestAnimationFrame(function () {
      frameQueued = false;
      layoutPins();
      if (popover && !popover.hidden) positionPopover();
      /* Same single rAF queue as pins and the popover — no second listener. */
      if (hovered) placeOverlay(hovered);
    });
  }

  function queueLayout() {
    if (frameQueued) return;
    frameQueued = true;
    window.requestAnimationFrame(function () {
      frameQueued = false;
      layoutPins();
    });
  }

  /* ------------------------------------------------------- announcements --- */
  /* One polite live region for state changes a sighted user sees but a screen
     reader would otherwise miss: clear armed, cleared, nothing to clear.
     Repeating the same string is not a DOM mutation, so clear first and set on
     the next tick, and never put a control inside it. */
  var live = null;
  function announce(message) {
    if (!live) {
      live = el('p', 'cm-feedback__sr', { role: 'status', 'aria-live': 'polite' });
      root.appendChild(live);
    }
    live.textContent = '';
    window.setTimeout(function () { live.textContent = message; }, 0);
  }

  /* Full reset for the current page. Pins are the only state the widget keeps
     (the form itself is transient), so removing them, the counter, the
     restored map and the saved payload is the whole job. */
  function clearFeedback() {
    for (var i = 0; i < pins.length; i++) {
      var pin = pins[i];
      if (pin.node && pin.node.parentNode) pin.node.parentNode.removeChild(pin.node);
    }
    pins.length = 0;
    pinCounter = 0;
    restored = {};
    try { window.sessionStorage.removeItem(STORAGE_KEY); } catch (err) { /* storage disabled */ }
    closePopover();
    announce('Feedback cleared from this page.');
  }

  function savePins() {
    try {
      var payload = [];
      for (var i = 0; i < pins.length; i++) {
        payload.push({
          n: pins[i].n,
          sectionId: pins[i].sectionId,
          path: pins[i].path,
          section: pins[i].section,
          fx: pins[i].fx,
          fy: pins[i].fy,
          tag: pins[i].tag,
          comment: pins[i].comment
        });
      }
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) { /* storage disabled: pins stay in memory only */ }
  }

  /* Resolve a saved pin's target: id first, then the stored structural path.
   * Ids are only stamped on discovery, and the header/footer partials are
   * injected asynchronously, so an id-less target has to survive both. */
  function resolveTarget(saved) {
    if (saved.sectionId) {
      var byId = document.getElementById(saved.sectionId);
      if (byId) return byId;
    }
    if (saved.path) {
      try {
        var byPath = document.querySelector(saved.path);
        if (byPath) return byPath;
      } catch (err) { /* malformed stored selector: fall through */ }
    }
    if (saved.sectionId) {
      try {
        var byAttr = document.querySelector('[data-cm-feedback-id="' + saved.sectionId + '"]');
        if (byAttr) return byAttr;
      } catch (err) { /* hostile stored value: discard this pin */ }
    }
    return null;
  }

  function restorePins() {
    var raw = null;
    try { raw = window.sessionStorage.getItem(STORAGE_KEY); } catch (err) { raw = null; }
    if (!raw) { pendingRestore = 0; return 0; }
    var payload;
    try { payload = JSON.parse(raw); } catch (err) { pendingRestore = 0; return 0; }
    if (!payload || !payload.length) { pendingRestore = 0; return 0; }
    var unresolved = 0;
    for (var i = 0; i < payload.length; i++) {
      var saved = payload[i];
      if (restored[saved.n]) continue;
      var node = resolveTarget(saved);
      if (!node) { unresolved += 1; continue; }
      var pin = {
        n: saved.n,
        el: node,
        section: saved.section,
        sectionId: saved.sectionId,
        path: saved.path,
        fx: saved.fx,
        fy: saved.fy,
        tag: saved.tag,
        comment: saved.comment
      };
      restored[saved.n] = true;
      pins.push(pin);
      if (saved.n > pinCounter) pinCounter = saved.n;
      renderPin(pin);
    }
    pendingRestore = unresolved;
    return unresolved;
  }

  /* --------------------------------------------------------------- keyboard */

  function onKeydown(e) {
    /* The draft modal is aria-modal="true": it owns Esc and Tab, and it must
     * swallow the inspect-mode Enter/Space shortcut, otherwise pressing Enter
     * on a focused modal button would be re-read as "pick this target". This
     * is one listener with an ordered branch, not a second keydown listener. */
    if (modal && !modal.hidden) {
      if (e.key === 'Escape' || e.key === 'Esc') {
        e.preventDefault();
        e.stopPropagation();
        backFromModal();
        return;
      }
      if (e.key === 'Tab') {
        var list = focusables(modal.__fields.card);
        if (list.length) {
          var first = list[0];
          var last = list[list.length - 1];
          var active = document.activeElement;
          if (e.shiftKey && (active === first || !modal.contains(active))) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && (active === last || !modal.contains(active))) {
            e.preventDefault();
            first.focus();
          }
        }
        return;
      }
      return;
    }
    if (inspecting && (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar')) {
      var focused = document.activeElement;
      if (focused && focused !== trigger && targetFrom(focused) === focused) {
        e.preventDefault();
        e.stopPropagation();
        var r = focused.getBoundingClientRect();
        anchorPoint = { x: Math.round(r.left + Math.min(r.width / 2, 320)), y: Math.round(r.top + 40) };
        anchorFrac = { fx: 0.5, fy: 0.15 };
        openPopover(focused);
        return;
      }
    }
    if (e.key !== 'Escape' && e.key !== 'Esc') return;
    if (popover && !popover.hidden) {
      e.stopPropagation();
      closePopover();
      return;
    }
    if (inspecting) {
      e.stopPropagation();
      exitInspect();
    }
  }

  /* ------------------------------------------------------------------ build */

  /* Mirror <html data-theme> onto the widget root. Only 'dark' activates the
   * dark token block; anything else (absent, 'light', junk) resolves to light,
   * which is the shipped default. */
  function syncTheme() {
    if (!root) return;
    var theme = document.documentElement.getAttribute('data-theme');
    root.setAttribute('data-fb-theme', theme === 'dark' ? 'dark' : 'light');
  }

  function build() {
    root = el('div', 'cm-feedback', { 'data-cm-feedback': 'root' });

    trigger = el('button', 'cm-feedback__trigger', {
      type: 'button',
      'aria-pressed': 'false',
      'aria-label': 'Share feedback on this page'
    });
    var icon = el('span', 'cm-feedback__icon', { 'aria-hidden': 'true' });
    icon.innerHTML =
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false">' +
      '<path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5 8.9 8.9 0 0 1-3.8-.9L3 21l1.9-5.6A8.4 8.4 0 0 1 4 11.5 8.5 8.5 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5z"/>' +
      '</svg>';
    var label = el('span', 'cm-feedback__trigger-label', { text: 'Share feedback' });
    trigger.appendChild(icon);
    trigger.appendChild(label);
    trigger.addEventListener('click', function (e) {
      e.preventDefault();
      toggleInspect();
    });

    bar = el('div', 'cm-feedback__bar', { hidden: '' });
    bar.appendChild(el('p', 'cm-feedback__bar-text', {
      text: 'Inspect mode \u2014 click a section, or Tab to one and press Enter. Esc to exit.'
    }));
    var barClose = el('button', 'cm-feedback__close', {
      type: 'button',
      'aria-label': 'Exit inspect mode'
    });
    barClose.appendChild(closeIcon());
    barClose.addEventListener('click', exitInspect);

    /* Clear: removes every pin placed on this page and the saved copy, so a
       mis-click or a fresh attempt does not leave clutter behind. Two-step,
       because there is no undo and the pins carry real comments. */
    var barClear = el('button', 'cm-feedback__action', {
      type: 'button',
      'aria-label': 'Clear feedback pins on this page',
      text: 'Clear'
    });
    var clearTimer = null;

    function disarmClear() {
      if (clearTimer) { window.clearTimeout(clearTimer); clearTimer = null; }
      barClear.textContent = 'Clear';
      barClear.removeAttribute('data-armed');
    }

    barClear.addEventListener('click', function () {
      if (barClear.getAttribute('data-armed') === 'true') {
        disarmClear();
        clearFeedback();
        return;
      }

      if (!pins.length) {
        announce('No feedback pins on this page yet.');
        return;
      }

      barClear.textContent = 'Clear ' + pins.length + '?';
      barClear.setAttribute('data-armed', 'true');
      announce('Press Clear again to remove ' + pins.length + ' feedback pin' +
        (pins.length === 1 ? '' : 's') + ' from this page.');
      clearTimer = window.setTimeout(disarmClear, 5000);
    });

    bar.appendChild(barClear);
    bar.appendChild(barClose);

    /* The two inspect layers. pointer-events is also set inline as a belt to
     * the CSS brace: if the stylesheet fails to load, an overlay that eats
     * clicks would make the whole page unusable in inspect mode. */
    overlay = el('div', 'cm-feedback__overlay', { id: 'fb-selection-overlay', hidden: '' });
    overlay.style.pointerEvents = 'none';
    tagEl = el('div', 'cm-feedback__tag-label', { id: 'fb-selection-tag', hidden: '' });
    tagEl.style.pointerEvents = 'none';
    pinLayer = el('div', 'cm-feedback__pins');

    root.appendChild(trigger);
    root.appendChild(bar);
    root.appendChild(overlay);
    root.appendChild(tagEl);
    root.appendChild(pinLayer);
    root.appendChild(buildPopover());

    document.body.appendChild(root);

    /* Theme. The widget follows the PAGE's own theme: any page that sets
     * <html data-theme="dark"> (today only the decoder) gets the dark token
     * set; every other page has no data-theme, so the widget stays light.
     * The observer makes the decoder's own toggle update the widget live
     * rather than only on reload. */
    syncTheme();
    if (window.MutationObserver) {
      new MutationObserver(syncTheme).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme']
      });
    }

    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('load', queueLayout);
    document.addEventListener('keydown', onKeydown, true);
    /* A bfcache freeze can drop a queued rAF with frameQueued still set, and
     * a restored page may have a different viewport: reset and re-project. */
    window.addEventListener('pageshow', function () {
      frameQueued = false;
      queueLayout();
      if (popover && !popover.hidden) positionPopover();
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(queueLayout, function () {});
    }

    /* header.html / footer.html arrive after this file runs, and the deck
     * unlocks by toggling a class on <body>. Re-project pins on either kind of
     * change, coalesced through one rAF. Two exclusions keep the widget from
     * feeding its own observer: records inside our subtree, and attribute
     * changes on the node currently under the overlay. The overlay itself
     * needs no exclusion — it is inside the subtree, so isOurs() drops it. */
    var restoreAttempts = 0;
    if (window.MutationObserver) {
      var mo = new MutationObserver(function (records) {
        var foreign = false;
        var nodesAdded = false;
        for (var i = 0; i < records.length; i++) {
          var rec = records[i];
          if (isOurs(rec.target)) continue;
          if (rec.type === 'attributes' && rec.attributeName === 'class' &&
              (rec.target === hovered || rec.target === activeTarget)) continue;
          if (rec.addedNodes.length) nodesAdded = true;
          foreign = true;
          break;
        }
        if (!foreign) return;
        /* Retrying restorePins is unbounded work (storage read + parse +
         * lookups per pin) — only when new nodes actually appeared, and
         * give up after a handful of failed attempts for the session. */
        if (pendingRestore > 0 && nodesAdded && restoreAttempts < 8) {
          restoreAttempts += 1;
          restorePins();
        }
        queueLayout();
      });
      mo.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'style', 'hidden', 'open']
      });
    }

    restorePins();
    layoutPins();
    /* Only claim the slot once the widget is actually live. */
    window.__cmFeedbackLoaded = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
