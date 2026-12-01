/* Home page scripts: transparent-to-solid masthead transition.
   100% offline-safe — no external API calls. */
(function () {
  "use strict";

  if (!document.body.classList.contains("home-dash")) return;
  var bar = document.querySelector(".masthead");
  if (!bar) return;

  function onScroll() {
    if (window.scrollY > 36) {
      bar.classList.add("is-solid");
    } else {
      bar.classList.remove("is-solid");
    }
  }

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
})();
