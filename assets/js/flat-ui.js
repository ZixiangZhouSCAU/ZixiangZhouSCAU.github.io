/* ============================================================
   Flat academic — micro-interactions
   Scroll reveal · reading progress · back-to-top
   ============================================================ */
(function () {
  "use strict";

  var REDUCED =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  /* ---------- Scroll reveal ---------- */
  function initReveal() {
    var content = document.querySelector("#main .page__content");
    if (!content) return;

    var targets = Array.prototype.slice.call(
      content.querySelectorAll(
        ".home-hero, .flat-section, .pub-card, .proj-mini, .award-mini, " +
          ".award-item, .exp-item, .contact-card, .skill-tag, .honor-list li"
      )
    );
    if (!targets.length) return;

    targets.forEach(function (el, i) {
      el.classList.add("scroll-reveal");
      el.style.transitionDelay = (i % 4) * 60 + "ms";
    });

    if (REDUCED || !("IntersectionObserver" in window)) {
      targets.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -6% 0px" }
    );

    targets.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Reading progress ---------- */
  function initProgress() {
    var bar = document.querySelector(".reading-progress");
    if (!bar) return;
    var ticking = false;

    function update() {
      var doc = document.documentElement;
      var total = doc.scrollHeight - window.innerHeight;
      var ratio = total > 0 ? window.scrollY / total : 0;
      bar.style.width = (ratio * 100).toFixed(2) + "%";
      ticking = false;
    }

    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---------- Back to top ---------- */
  function initBackToTop() {
    var btn = document.querySelector(".back-to-top");
    if (!btn) return;

    function onScroll() {
      btn.classList.toggle("is-visible", window.scrollY > 480);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: REDUCED ? "auto" : "smooth" });
    });
    onScroll();
  }

  ready(function () {
    initReveal();
    initProgress();
    initBackToTop();
  });
})();
