/*!
 * Privacy-first analytics bridge for carriemdesigns.com
 * ---------------------------------------------------------------------------
 * Transport is Umami Cloud (https://cloud.umami.is/script.js). This file owns
 * no network code of its own: it gates the Umami loader behind the privacy
 * checks below and maps the site's existing tagging onto window.umami.track().
 *
 * What is sent per event (and nothing else):
 *   label           the [data-analytics] value, or the cm:analytics label
 *   path            location.pathname only (no query string, no hash)
 *   referrerHost    first external referrer hostname of the session, or "direct"
 *   activeMs        cumulative visible time, each idle gap capped at 30s
 *   scrollPercent   maximum scroll depth reached, 0-100
 *   status          optional [data-analytics-status] (e.g. unlock success/fail)
 *
 * Events:
 *   <label>           one per tagged click / cm:analytics dispatch
 *   scroll_depth      { path, percent } at 50 / 100 (drop-off checkpoints)
 *   page_engagement   { path, referrerHost, activeMs, scrollPercent } once, on the
 *                     first hide/unload of the page
 *
 * Never read or sent: typed text, passwords, form input values, cookies, raw
 * IPs, user agents, query strings or URL hashes. Umami owns transport-level
 * (cookie-less) identity; the 30-minute session below only rotates the
 * first-referrer attribution window and lives in sessionStorage.
 *
 * Umami loader: each page head carries an inert tag
 *   <script defer type="text/plain" src="https://cloud.umami.is/script.js"
 *           data-website-id="..." data-do-not-track="true" data-umami-gated>
 * A "text/plain" script is a data block, so the browser never downloads it.
 * It is promoted to a real script here, and only after the guards pass, so an
 * opted-out visitor never loads Umami at all.
 *
 * Programmatic events (used for outcomes a click cannot know, e.g. unlock result):
 *   document.dispatchEvent(new CustomEvent('cm:analytics', {
 *     detail: { label: 'portfolio_unlock_attempt', status: 'success' }
 *   }));
 *
 * Opt-out: navigator.doNotTrack, navigator.globalPrivacyControl, or a
 * data-analytics-opt-out attribute on <html> disables the loader and every event.
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Configuration (measurement only — transport belongs to Umami)
     ------------------------------------------------------------------------ */
  const IDLE_CAP_MS = 30000;
  const SESSION_TTL_MS = 30 * 60 * 1000;
  const STORAGE_KEY = 'cm.analytics.session';
  const SCROLL_MILESTONES = [50, 100];
  const PENDING_LIMIT = 10;

  /* ------------------------------------------------------------------------
     2. Opt-out & environment guards
     ------------------------------------------------------------------------ */
  function trackingDisabled() {
    if (navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.msDoNotTrack === '1') {
      return true;
    }
    if (navigator.globalPrivacyControl === true) {
      return true;
    }
    return document.documentElement.hasAttribute('data-analytics-opt-out');
  }

  function originIsSupported() {
    return location.protocol === 'http:' || location.protocol === 'https:';
  }

  if (trackingDisabled()) return;
  if (!originIsSupported()) return;

  /* ------------------------------------------------------------------------
     3. Umami Cloud loader & track bridge
     ------------------------------------------------------------------------ */
  function loadUmami() {
    const inert = document.querySelector('script[data-umami-gated]');
    if (!inert || inert.getAttribute('data-umami-loaded') === 'true') return;
    const src = inert.getAttribute('src');
    if (!src) return;

    const active = document.createElement('script');
    active.src = src;
    active.defer = true;
    active.setAttribute('data-umami-loaded', 'true');
    /* Carry the data-* configuration (website id, do-not-track, host) across. */
    Array.prototype.forEach.call(inert.attributes, (attr) => {
      if (attr.name.indexOf('data-') !== 0) return;
      if (attr.name === 'data-umami-gated' || attr.name === 'data-umami-loaded') return;
      active.setAttribute(attr.name, attr.value);
    });

    inert.setAttribute('data-umami-loaded', 'true');
    if (inert.parentNode) inert.parentNode.insertBefore(active, inert.nextSibling);
  }

  /* Umami may be absent (blocked by an extension, still loading, or the script
     failed), and a blocked stub can throw. Never let that escape. */
  function dispatchToUmami(name, data) {
    const umami = window.umami;
    try {
      if (umami && typeof umami.track === 'function') {
        umami.track(name, data);
        return true;
      }
      /* Older/self-hosted builds expose umami as the tracker function itself. */
      if (typeof umami === 'function') {
        umami(name, data);
        return true;
      }
    } catch (_err) {
      return false;
    }
    return false;
  }

  /* Bounded hold-over for events raised before Umami finishes loading. This is
     not a network queue: entries are only replayed into umami.track(). */
  const pending = [];

  function flushPending() {
    while (pending.length) {
      const next = pending[0];
      if (!dispatchToUmami(next[0], next[1])) return;
      pending.shift();
    }
  }

  function track(name, data) {
    if (!name) return;
    /* Re-checked on every event so a runtime opt-out takes effect immediately. */
    if (trackingDisabled() || !originIsSupported()) return;

    if (dispatchToUmami(name, data)) {
      flushPending();
      return;
    }
    if (pending.length < PENDING_LIMIT) pending.push([name, data]);
  }

  /* ------------------------------------------------------------------------
     4. Random ids & session storage (never cookies)
     ------------------------------------------------------------------------ */
  const memory = { session: null };

  function randomHexId(byteLength) {
    const bytes = new Uint8Array(byteLength);
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    }
    let out = '';
    for (let i = 0; i < bytes.length; i += 1) out += bytes[i].toString(16).padStart(2, '0');
    return out;
  }

  function readSession() {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (_err) {
      return memory.session;
    }
  }

  function writeSession(value) {
    memory.session = value;
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    } catch (_err) {
      /* storage blocked (private mode): keep the session in memory only */
    }
  }

  /* ------------------------------------------------------------------------
     5. Path & referrer (pathname only, hostname only)
     ------------------------------------------------------------------------ */
  function currentPath() {
    /* location.pathname already excludes query strings and hashes; strip
       defensively so no URL parameters can ever ride along. */
    const raw = location.pathname || '/';
    const clean = raw.split('?')[0].split('#')[0].trim().slice(0, 200);
    return clean || '/';
  }

  function externalReferrerHost() {
    const referrer = document.referrer;
    if (!referrer) return '';
    try {
      const url = new URL(referrer);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
      if (url.hostname === location.hostname) return '';
      return url.hostname.toLowerCase().slice(0, 253);
    } catch (_err) {
      return '';
    }
  }

  const startedAt = Date.now();
  let session = readSession();
  const sessionIsStale = !session ||
    typeof session.id !== 'string' || !session.id ||
    typeof session.lastActive !== 'number' ||
    startedAt - session.lastActive > SESSION_TTL_MS;

  if (sessionIsStale) {
    session = { id: randomHexId(16), lastActive: startedAt, ref: externalReferrerHost() || 'direct' };
  } else {
    session.lastActive = startedAt;
    /* Keep the first external referrer of the session, but upgrade a
       "direct" session if an external referrer shows up later. */
    if (typeof session.ref !== 'string' || !session.ref || session.ref === 'direct') {
      session.ref = externalReferrerHost() || 'direct';
    }
  }

  let lastPersistedAt = startedAt;
  writeSession(session);

  function touchSession() {
    const now = Date.now();
    if (now - session.lastActive > SESSION_TTL_MS) {
      /* Idle longer than the session TTL: start a new tab-session, so a later
         event is not attributed to the earlier referrer window. */
      session = { id: randomHexId(16), lastActive: now, ref: 'direct' };
      writeSession(session);
      lastPersistedAt = now;
      return;
    }
    session.lastActive = now;
    if (now - lastPersistedAt > 30000) {
      writeSession(session);
      lastPersistedAt = now;
    }
  }

  /* ------------------------------------------------------------------------
     6. Active time & scroll depth
     ------------------------------------------------------------------------ */
  let pageVisible = document.visibilityState === 'visible';
  let activeMs = 0;
  let lastTickAt = startedAt;
  let lastInteractionAt = startedAt;

  function accumulate() {
    const now = Date.now();
    if (pageVisible) {
      /* Time since the previous tick counts only up to the idle cap after the
         last real interaction, so a forgotten tab cannot inflate activeMs. */
      const end = Math.min(now, lastInteractionAt + IDLE_CAP_MS);
      if (end > lastTickAt) activeMs += end - lastTickAt;
    }
    lastTickAt = now;
  }

  let maxScrollPercent = 0;
  let scrollFrame = 0;
  const sentMilestones = {};

  function sendScrollMilestones(scrollable) {
    /* A document that fits in one viewport is not "scrolled to 100%": emitting
       all four milestones at load would just be noise (and 4x the event cost). */
    if (!scrollable) return;
    for (let i = 0; i < SCROLL_MILESTONES.length; i += 1) {
      const milestone = SCROLL_MILESTONES[i];
      if (sentMilestones[milestone] || maxScrollPercent < milestone) continue;
      sentMilestones[milestone] = true;
      track('scroll_depth', { path: currentPath(), percent: milestone });
    }
  }

  function measureScroll() {
    const doc = document.documentElement;
    if (!doc) return;
    const scrollTop = window.pageYOffset || doc.scrollTop || 0;
    const viewport = window.innerHeight || doc.clientHeight || 0;
    const scrollHeight = Math.max(doc.scrollHeight, document.body ? document.body.scrollHeight : 0);
    if (!scrollHeight || !viewport) return;
    const percent = ((scrollTop + viewport) / scrollHeight) * 100;
    if (percent > maxScrollPercent) {
      maxScrollPercent = Math.min(100, Math.round(percent));
      sendScrollMilestones(scrollHeight > viewport + 1);
    }
  }

  function queueScrollMeasure() {
    if (scrollFrame) return;
    if (typeof window.requestAnimationFrame === 'function') {
      scrollFrame = window.requestAnimationFrame(() => {
        scrollFrame = 0;
        measureScroll();
      });
    } else {
      scrollFrame = window.setTimeout(() => {
        scrollFrame = 0;
        measureScroll();
      }, 200);
    }
  }

  /* ------------------------------------------------------------------------
     7. Event payloads
     ------------------------------------------------------------------------ */
  function sanitizeText(value, maxLength) {
    if (typeof value !== 'string') return '';
    return value.trim().replace(/\s+/g, ' ').slice(0, maxLength);
  }

  /* Labels become Umami event names, so restrict them to a safe slug. This also
     guarantees no free-form text (typed input, pasted CSV, a passphrase) can
     ever reach the tracker through an attribute. */
  function sanitizeName(value, maxLength) {
    return sanitizeText(value, maxLength)
      .toLowerCase()
      .replace(/[^a-z0-9_.:-]+/g, '_')
      .replace(/^[_.:-]+|[_.:-]+$/g, '')
      .slice(0, 64);
  }

  function recordEvent(label, status) {
    const eventName = sanitizeName(label, 64);
    if (!eventName) return;

    accumulate();
    measureScroll();

    const properties = {
      label: eventName,
      path: currentPath(),
      referrerHost: session.ref,
      activeMs: Math.round(activeMs),
      scrollPercent: maxScrollPercent
    };

    const cleanStatus = sanitizeName(status, 24);
    if (cleanStatus) properties.status = cleanStatus;

    track(eventName, properties);
  }

  /* One cumulative snapshot per page load: this is the only place activeMs and
     the final scrollPercent are reported, so nothing is double counted. */
  let engagementSent = false;

  function sendEngagement() {
    if (engagementSent) return;
    accumulate();
    measureScroll();
    engagementSent = true;
    track('page_engagement', {
      path: currentPath(),
      referrerHost: session.ref,
      activeMs: Math.round(activeMs),
      scrollPercent: maxScrollPercent
    });
  }

  /* ------------------------------------------------------------------------
     8. Listeners
     ------------------------------------------------------------------------ */
  /* One delegated listener so dynamically injected header.html / footer.html
     links, and later-created controls, are captured without rebinding. */
  document.addEventListener('click', (event) => {
    if (typeof event.button === 'number' && event.button !== 0) return;
    const target = event.target;
    if (!target || typeof target.closest !== 'function') return;
    /* Form controls are never inspected: the dropzone calls input.click()
       programmatically, and a tagged wrapper would otherwise log twice. */
    if (target.closest('input, textarea, select')) return;
    const el = target.closest('[data-analytics]');
    if (!el) return;
    recordEvent(el.getAttribute('data-analytics'), el.getAttribute('data-analytics-status'));
  }, true);

  document.addEventListener('cm:analytics', (event) => {
    const detail = (event && event.detail) || {};
    recordEvent(detail.label, detail.status);
  }, true);

  function onActivity() {
    const now = Date.now();
    if (now - lastInteractionAt < 200) return;
    lastInteractionAt = now;
    touchSession();
  }

  function onScroll() {
    onActivity();
    queueScrollMeasure();
  }

  ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'wheel'].forEach((type) => {
    window.addEventListener(type, onActivity, { passive: true });
  });
  window.addEventListener('scroll', onScroll, { passive: true });

  document.addEventListener('visibilitychange', () => {
    const nowVisible = document.visibilityState === 'visible';
    accumulate(); /* count the time the page was still visible */
    pageVisible = nowVisible;
    if (!pageVisible) {
      writeSession(session);
      lastPersistedAt = Date.now();
      sendEngagement();
    } else {
      lastTickAt = Date.now();
    }
  });

  window.addEventListener('pagehide', () => {
    accumulate();
    writeSession(session);
    lastPersistedAt = Date.now();
    sendEngagement();
  });

  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    pageVisible = document.visibilityState === 'visible';
    lastTickAt = Date.now();
    lastInteractionAt = Date.now();
  });

  window.addEventListener('load', flushPending);

  /* Guards have passed: load Umami and measure the first view. */
  loadUmami();
  measureScroll();
})();
