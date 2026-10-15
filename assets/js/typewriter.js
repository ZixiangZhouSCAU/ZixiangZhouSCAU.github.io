(function () {
  "use strict";

  /* Typewriter effect for the home greeting (.home-greeting).
     Plain text characters are wrapped in spans and typed one by one.
     Element children (the gradient name span) are treated as a single
     typing unit — background-clip:text keeps the glyphs visible even
     when child spans are transparent, so per-char hiding can't work.
     Loop: type all → hold → fade out → type again. */
  function initTypewriter() {
    var greeting = document.querySelector(".home-greeting");
    if (!greeting || greeting.dataset.typewriterBound) {
      return;
    }
    greeting.dataset.typewriterBound = "true";

    var reduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      return;
    }

    var TYPE_DELAY = 85;    // ms between characters
    var HOLD_DELAY = 10000;  // pause after the full line is typed
    var FADE_MS = 1200;     // matches the CSS transition on --fading
    var RESTART_DELAY = 400;

    var chars = [];
    function wrapChars(node) {
      if (node.nodeType === 3) {
        var frag = document.createDocumentFragment();
        Array.prototype.forEach.call(node.textContent, function (ch) {
          if (/\s/.test(ch)) {
            frag.appendChild(document.createTextNode(ch));
            return;
          }
          var span = document.createElement("span");
          span.className = "type-char";
          span.textContent = ch;
          frag.appendChild(span);
          chars.push(span);
        });
        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === 1) {
        /* Whole element (e.g. the gradient name) = one typing unit */
        node.classList.add("type-char", "type-char--unit");
        chars.push(node);
      }
    }
    Array.prototype.slice.call(greeting.childNodes).forEach(wrapChars);

    var caret = document.createElement("span");
    caret.className = "type-caret";
    caret.setAttribute("aria-hidden", "true");
    greeting.appendChild(caret);

    chars.forEach(function (span) {
      span.classList.add("type-char--hidden");
    });

    var i = 0;
    function step() {
      if (i < chars.length) {
        chars[i].classList.remove("type-char--hidden");
        i += 1;
        window.setTimeout(step, TYPE_DELAY);
      } else {
        window.setTimeout(erase, HOLD_DELAY);
      }
    }

    function erase() {
      chars.forEach(function (span) {
        span.classList.add("type-char--fading");
      });
      window.setTimeout(function () {
        chars.forEach(function (span) {
          span.classList.remove("type-char--fading");
          span.classList.add("type-char--hidden");
        });
        i = 0;
        window.setTimeout(step, RESTART_DELAY);
      }, FADE_MS + 100);
    }

    window.setTimeout(step, 500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTypewriter);
  } else {
    initTypewriter();
  }
})();
