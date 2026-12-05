/* ============================================================
   Theme toggle, Article TOC, Giscus sync, and Copy utilities
   ============================================================ */
(function () {
  "use strict";

  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  /* ---------- Dark / Light Theme Toggle ---------- */
  function getTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark"
      ? "dark"
      : "light";
  }

  function syncGiscusTheme(theme) {
    var iframe = document.querySelector("iframe.giscus-frame");
    if (!iframe || !iframe.contentWindow) return;
    var giscusTheme = theme === "dark" ? "dark_dimmed" : "light";
    iframe.contentWindow.postMessage(
      { giscus: { setConfig: { theme: giscusTheme } } },
      "https://giscus.app"
    );
  }

  function applyTheme(theme, persist) {
    document.documentElement.setAttribute("data-theme", theme);
    if (persist) {
      try {
        localStorage.setItem("site-theme", theme);
      } catch (e) {}
    }
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", theme === "dark" ? "#11161b" : "#ffffff");
    }
    var btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
    }
    syncGiscusTheme(theme);
  }

  function initThemeToggle() {
    var btn = document.getElementById("theme-toggle");
    applyTheme(getTheme(), false);

    if (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        var next = getTheme() === "dark" ? "light" : "dark";
        applyTheme(next, true);
      });
      btn.addEventListener("keydown", function (e) {
        if (e.key === " " || e.key === "Spacebar") {
          e.preventDefault();
          var next = getTheme() === "dark" ? "light" : "dark";
          applyTheme(next, true);
        }
      });
    }

    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      var onChange = function (e) {
        try {
          if (!localStorage.getItem("site-theme")) {
            applyTheme(e.matches ? "dark" : "light", false);
          }
        } catch (err) {}
      };
      if (mq.addEventListener) {
        mq.addEventListener("change", onChange);
      } else if (mq.addListener) {
        mq.addListener(onChange);
      }
    }

    // Also sync Giscus once its iframe finishes loading
    window.addEventListener("message", function (event) {
      if (event.origin === "https://giscus.app") {
        syncGiscusTheme(getTheme());
      }
    });
  }

  /* ---------- Article Table of Contents (TOC) ---------- */
  function initArticleTOC() {
    var tocCard = document.getElementById("ed-toc-card");
    var tocNav = document.getElementById("ed-toc-nav");
    var body = document.querySelector(".ed-article-body");
    if (!tocCard || !tocNav || !body) return;

    var headings = Array.prototype.slice.call(
      body.querySelectorAll("h2, h3")
    );
    if (headings.length < 2) {
      tocCard.style.display = "none";
      return;
    }

    var usedIds = {};
    var list = document.createElement("ul");
    list.className = "ed-toc-list";
    var linkMap = [];

    headings.forEach(function (h, idx) {
      var id = h.getAttribute("id");
      if (!id) {
        id =
          "section-" +
          idx +
          "-" +
          (h.textContent || "")
            .trim()
            .toLowerCase()
            .replace(/[^\w\u4e00-\u9fa5-]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 32);
      }
      if (usedIds[id]) {
        id = id + "-" + idx;
      }
      usedIds[id] = true;
      h.setAttribute("id", id);

      var li = document.createElement("li");
      li.className =
        h.tagName.toLowerCase() === "h3"
          ? "ed-toc-item ed-toc-item--sub"
          : "ed-toc-item";

      var a = document.createElement("a");
      a.href = "#" + id;
      a.textContent = h.textContent.trim();
      a.setAttribute("target", "_self");
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var top = h.getBoundingClientRect().top + window.scrollY - 82;
        window.scrollTo({ top: top, behavior: "smooth" });
        if (history.replaceState) {
          history.replaceState(null, "", "#" + id);
        }
      });

      li.appendChild(a);
      list.appendChild(li);
      linkMap.push({ heading: h, link: a });
    });

    tocNav.innerHTML = "";
    tocNav.appendChild(list);
    tocCard.style.display = "";

    function setActive(activeLink) {
      linkMap.forEach(function (item) {
        item.link.classList.toggle("is-active", item.link === activeLink);
      });
    }

    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              var match = linkMap.find(function (item) {
                return item.heading === entry.target;
              });
              if (match) setActive(match.link);
            }
          });
        },
        { rootMargin: "-80px 0px -65% 0px", threshold: 0 }
      );
      headings.forEach(function (h) {
        observer.observe(h);
      });
    }

    if (linkMap.length) setActive(linkMap[0].link);
  }

  /* ---------- Copy to Clipboard Buttons ---------- */
  function initCopyButtons() {
    var buttons = document.querySelectorAll("[data-copy-text]");
    if (!buttons.length) return;

    Array.prototype.forEach.call(buttons, function (btn) {
      btn.addEventListener("click", function () {
        var text = btn.getAttribute("data-copy-text") || window.location.href;
        var origLabel = btn.getAttribute("data-orig-label") || btn.textContent;
        var doneLabel = btn.getAttribute("data-copied-label") || "Copied!";
        btn.setAttribute("data-orig-label", origLabel);

        function markDone() {
          btn.textContent = doneLabel;
          btn.classList.add("is-copied");
          setTimeout(function () {
            btn.textContent = origLabel;
            btn.classList.remove("is-copied");
          }, 1800);
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(markDone).catch(function () {
            fallbackCopy(text, markDone);
          });
        } else {
          fallbackCopy(text, markDone);
        }
      });
    });
  }

  function fallbackCopy(text, cb) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      cb();
    } catch (e) {}
  }

  /* ---------- Book Layout: Inline Left TOC + Right Dock Controls ---------- */
  function initBookLayout() {
    if (!document.body.classList.contains("lmx-book-page")) return;

    var body = document.querySelector(".lmx-body");
    var inlineToc = document.getElementById("lmx-inline-toc");
    var popoverToc = document.getElementById("lmx-popover-toc");
    var popover = document.getElementById("lmx-toc-popover");
    var dockTocBtn = document.getElementById("lmx-dock-toc");
    var tocCloseBtn = document.getElementById("lmx-toc-close");
    var dockSidebarBtn = document.getElementById("lmx-dock-sidebar");
    var dockThemeBtn = document.getElementById("lmx-dock-theme");
    var dockPrintBtn = document.getElementById("lmx-dock-print");

    // Smooth collapsible toggle for level-2 chapters (showing/hiding level-3 sections)
    var toggles = Array.prototype.slice.call(document.querySelectorAll(".lmx-ch-toggle"));
    toggles.forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        var item = btn.closest(".lmx-ch-item");
        if (!item) return;
        var expanded = item.getAttribute("data-expanded") === "true";
        item.setAttribute("data-expanded", expanded ? "false" : "true");
        btn.setAttribute("aria-expanded", expanded ? "false" : "true");
      });
    });

    if (body) {
      var h2List = Array.prototype.slice.call(body.querySelectorAll("h2"));
      h2List.forEach(function (h, idx) {
        h.setAttribute("id", "sec-" + idx);
      });

      var headings = Array.prototype.slice.call(body.querySelectorAll("h2, h3"));
      if (headings.length) {
        var linkGroups = [];

        // Bind existing static links inside #lmx-inline-toc
        if (inlineToc) {
          var staticLinks = Array.prototype.slice.call(inlineToc.querySelectorAll("a[data-toc-idx]"));
          staticLinks.forEach(function (a) {
            var idx = parseInt(a.getAttribute("data-toc-idx"), 10);
            var h = h2List[idx];
            if (!h) return;
            a.addEventListener("click", function (e) {
              e.preventDefault();
              var top = h.getBoundingClientRect().top + window.scrollY - 76;
              window.scrollTo({ top: top, behavior: "smooth" });
              if (history.replaceState) history.replaceState(null, "", "#sec-" + idx);
            });
            linkGroups.push({ heading: h, link: a });
          });
        }

        // Scroll to hash anchor smoothly if navigated from another chapter
        if (window.location.hash && /^#sec-\d+$/.test(window.location.hash)) {
          var targetEl = document.getElementById(window.location.hash.slice(1));
          if (targetEl) {
            setTimeout(function () {
              var top = targetEl.getBoundingClientRect().top + window.scrollY - 76;
              window.scrollTo({ top: top, behavior: "smooth" });
            }, 60);
          }
        }

        // Populate floating TOC popover
        if (popoverToc) {
          var ul = document.createElement("ul");
          headings.forEach(function (h, idx) {
            var id = h.getAttribute("id");
            if (!id) {
              id = "heading-" + idx;
              h.setAttribute("id", id);
            }
            var li = document.createElement("li");
            if (h.tagName.toLowerCase() === "h3") li.className = "lmx-toc-sub";
            var a = document.createElement("a");
            a.href = "#" + id;
            a.textContent = h.textContent.trim();
            a.setAttribute("target", "_self");
            a.addEventListener("click", function (e) {
              e.preventDefault();
              var top = h.getBoundingClientRect().top + window.scrollY - 76;
              window.scrollTo({ top: top, behavior: "smooth" });
              if (popover) popover.hidden = true;
            });
            li.appendChild(a);
            ul.appendChild(li);
            linkGroups.push({ heading: h, link: a });
          });
          popoverToc.innerHTML = "";
          popoverToc.appendChild(ul);
        }

        if ("IntersectionObserver" in window && linkGroups.length) {
          var io = new IntersectionObserver(
            function (entries) {
              entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                  linkGroups.forEach(function (item) {
                    item.link.classList.toggle("is-active", item.heading === entry.target);
                  });
                }
              });
            },
            { rootMargin: "-76px 0px -65% 0px", threshold: 0 }
          );
          headings.forEach(function (h) { io.observe(h); });
        }
      }
    }

    if (dockTocBtn && popover) {
      dockTocBtn.addEventListener("click", function () {
        popover.hidden = !popover.hidden;
      });
    }
    if (tocCloseBtn && popover) {
      tocCloseBtn.addEventListener("click", function () {
        popover.hidden = true;
      });
    }
    if (dockSidebarBtn) {
      dockSidebarBtn.addEventListener("click", function () {
        if (window.innerWidth <= 960) {
          document.body.classList.toggle("lmx-sidebar-open");
        } else {
          document.body.classList.toggle("lmx-sidebar-collapsed");
        }
      });
    }
    if (dockThemeBtn) {
      dockThemeBtn.addEventListener("click", function () {
        var next = getTheme() === "dark" ? "light" : "dark";
        applyTheme(next, true);
      });
    }
    if (dockPrintBtn) {
      dockPrintBtn.addEventListener("click", function () {
        window.print();
      });
    }
  }

  ready(function () {
    initThemeToggle();
    initArticleTOC();
    initBookLayout();
    initCopyButtons();
  });
})();
