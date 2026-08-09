(function () {
  "use strict";

  function normalizePath(pathname) {
    var path = (pathname || "").toLowerCase();
    path = path.replace(/index\.html$/, "");
    path = path.replace(/\/+$/, "");
    return path || "/";
  }

  function isChineseAboutPage() {
    var path = normalizePath(window.location.pathname);
    return path === "/" || path === "/about" || path === "/about.html";
  }

  function collectRevealBlocks() {
    var content = document.querySelector("#main .page__content");
    if (!content) {
      return [];
    }

    var blocks = Array.prototype.slice.call(
      content.querySelectorAll(
        ".pub-card, .award-item, .exp-item, .flat-section, .home-hero, .contact-card"
      )
    );

    return blocks;
  }

  function revealElement(element) {
    element.classList.add("is-visible");
  }

  function hideElement(element) {
    element.classList.remove("is-visible");
  }

  function initScrollReveal() {
    if (!isChineseAboutPage()) {
      return;
    }

    var targets = collectRevealBlocks();
    if (!targets.length) {
      return;
    }

    var reduceMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    targets.forEach(function (element, index) {
      element.classList.add("scroll-reveal");
      element.style.transitionDelay = String((index % 3) * 70) + "ms";
    });

    if (reduceMotion || !("IntersectionObserver" in window)) {
      targets.forEach(revealElement);
      return;
    }

    var viewHeight =
      window.innerHeight || document.documentElement.clientHeight || 0;

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            revealElement(entry.target);
            return;
          }
          hideElement(entry.target);
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -8% 0px",
      }
    );

    targets.forEach(function (element) {
      var rect = element.getBoundingClientRect();
      if (rect.top <= viewHeight * 0.92) {
        revealElement(element);
      }
      observer.observe(element);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initScrollReveal);
  } else {
    initScrollReveal();
  }
})();
