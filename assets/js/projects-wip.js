/* ==========================================================================
   projects.html only - entry point into the shared feedback widget.

   The widget itself is assets/js/feedback.js, the same one used across the
   site. This file does one thing: the "Try feedback status" button in the
   Work in Progress card puts that widget into inspect mode, so the button is
   a second door into the real form rather than a fake preview of it.

   No widget internals are called. It clicks the widget's own trigger, which
   is the same code path a visitor takes, so behaviour cannot drift.

   Load order: feedback.js is deferred and builds its trigger on
   DOMContentLoaded, so the trigger may not exist yet when this file runs.
   The click handler covers that with a one-shot DOMContentLoaded listener.
   ========================================================================== */
(function () {
  'use strict';

  var button = document.querySelector('[data-wip-feedback-open]');
  if (!button) return;

  var TRIGGER = '.cm-feedback__trigger';

  function widgetTrigger() {
    return document.querySelector(TRIGGER);
  }

  /* Returns true when inspect mode was actually entered. */
  function openFeedback() {
    var trigger = widgetTrigger();
    if (!trigger) return false;

    /* Already inspecting: leave it on rather than toggling the visitor out. */
    if (trigger.getAttribute('aria-pressed') === 'true') {
      trigger.focus();
      return true;
    }

    trigger.click();
    return true;
  }

  button.addEventListener('click', function (event) {
    event.preventDefault();

    if (openFeedback()) return;

    /* Widget had not finished building. Wait for it once, then open. */
    document.addEventListener('DOMContentLoaded', function () {
      if (openFeedback()) return;
      var retry = window.setInterval(function () {
        if (openFeedback()) window.clearInterval(retry);
      }, 100);
      window.setTimeout(function () {
        window.clearInterval(retry);
      }, 4000);
    }, { once: true });
  });
})();
