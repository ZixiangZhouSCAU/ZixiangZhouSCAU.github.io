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
    var lmxThemeBtn = document.getElementById("lmx-theme-toggle-btn");
    if (lmxThemeBtn) {
      lmxThemeBtn.textContent =
        theme === "dark" ? "浅色模式" : "深色模式";
      lmxThemeBtn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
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

  /* ---------- Book Layout: Docsify / Hello-Agents Interactions ---------- */
  function initBookLayout() {
    if (!document.body.classList.contains("lmx-book-page")) return;

    var body = document.querySelector(".lmx-body");
    var inlineToc = document.getElementById("lmx-inline-toc");
    var sidebarToggleBtn = document.getElementById("lmx-sidebar-toggle");
    var sidebarBackdrop = document.getElementById("lmx-sidebar-backdrop");
    var themeToggleBtn = document.getElementById("lmx-theme-toggle-btn");
    var printBtn = document.getElementById("lmx-print-btn");
    var giscusToggle = document.getElementById("lmx-giscus-toggle");
    var giscusContent = document.getElementById("lmx-giscus-content");
    var giscusIcon = document.getElementById("lmx-giscus-icon");

    // Sidebar dark/light mode switch (synced with masthead & Giscus)
    if (themeToggleBtn) {
      themeToggleBtn.textContent =
        getTheme() === "dark" ? "浅色模式" : "深色模式";
      themeToggleBtn.addEventListener("click", function () {
        var next = getTheme() === "dark" ? "light" : "dark";
        applyTheme(next, true);
      });
    }

    // Docsify bottom-left hamburger toggle
    if (sidebarToggleBtn) {
      sidebarToggleBtn.addEventListener("click", function () {
        if (window.innerWidth <= 768) {
          document.body.classList.toggle("lmx-sidebar-open");
        } else {
          document.body.classList.toggle("lmx-sidebar-collapsed");
        }
      });
    }

    if (sidebarBackdrop) {
      sidebarBackdrop.addEventListener("click", function () {
        document.body.classList.remove("lmx-sidebar-open");
      });
    }

    // Resizable sidebar drag handle (220px - 480px, persisted in localStorage)
    var resizer = document.getElementById("lmx-sidebar-resizer");
    var SIDEBAR_W_KEY = "lmx-sidebar-width";
    function applySidebarWidth(px) {
      var clamped = Math.max(220, Math.min(480, Math.round(px)));
      document.documentElement.style.setProperty("--lmx-sidebar-width", clamped + "px");
      return clamped;
    }
    try {
      var savedW = parseInt(localStorage.getItem(SIDEBAR_W_KEY), 10);
      if (savedW >= 220 && savedW <= 480) applySidebarWidth(savedW);
    } catch (e) {}

    if (resizer) {
      var dragging = false;
      resizer.addEventListener("mousedown", function (e) {
        if (window.innerWidth <= 768) return;
        dragging = true;
        document.body.classList.add("lmx-sidebar-resizing");
        e.preventDefault();
      });
      window.addEventListener("mousemove", function (e) {
        if (!dragging) return;
        applySidebarWidth(e.clientX);
      });
      window.addEventListener("mouseup", function () {
        if (!dragging) return;
        dragging = false;
        document.body.classList.remove("lmx-sidebar-resizing");
        var current = parseInt(
          getComputedStyle(document.documentElement).getPropertyValue("--lmx-sidebar-width"),
          10
        );
        if (current >= 220 && current <= 480) {
          try { localStorage.setItem(SIDEBAR_W_KEY, String(current)); } catch (err) {}
        }
      });
      resizer.addEventListener("dblclick", function () {
        applySidebarWidth(280);
        try { localStorage.removeItem(SIDEBAR_W_KEY); } catch (err) {}
      });
    }

    if (printBtn) {
      printBtn.addEventListener("click", function () {
        window.print();
      });
    }

    // Hello-Agents collapsible Giscus discussion panel
    if (giscusToggle && giscusContent) {
      function toggleGiscus() {
        var expanded = giscusContent.classList.toggle("expanded");
        if (giscusIcon) giscusIcon.classList.toggle("expanded", expanded);
        giscusToggle.setAttribute("aria-expanded", expanded ? "true" : "false");
      }
      giscusToggle.addEventListener("click", toggleGiscus);
      giscusToggle.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
          e.preventDefault();
          toggleGiscus();
        }
      });
    }

    // Smooth collapsible toggle for chapters (showing/hiding sub-sections)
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
              if (window.innerWidth <= 768) {
                document.body.classList.remove("lmx-sidebar-open");
              }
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

      // Docsify-copy-code style copy button for code blocks
      var preBlocks = Array.prototype.slice.call(body.querySelectorAll("pre"));
      preBlocks.forEach(function (pre) {
        if (pre.querySelector(".lmx-copy-code-btn")) return;
        var copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "lmx-copy-code-btn";
        copyBtn.textContent = "Copy";
        copyBtn.addEventListener("click", function () {
          var codeEl = pre.querySelector("code");
          var text = codeEl ? codeEl.textContent : pre.textContent;
          function markCopied() {
            copyBtn.textContent = "Copied";
            copyBtn.classList.add("is-copied");
            setTimeout(function () {
              copyBtn.textContent = "Copy";
              copyBtn.classList.remove("is-copied");
            }, 1500);
          }
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(markCopied).catch(function () {
              fallbackCopy(text, markCopied);
            });
          } else {
            fallbackCopy(text, markCopied);
          }
        });
        pre.appendChild(copyBtn);
      });

      // Docsify zoom-image style click-to-zoom lightbox
      var imgs = Array.prototype.slice.call(body.querySelectorAll("img"));
      imgs.forEach(function (img) {
        img.addEventListener("click", function () {
          var overlay = document.createElement("div");
          overlay.className = "lmx-img-lightbox";
          overlay.setAttribute("role", "dialog");
          overlay.setAttribute("aria-label", "放大预览图片");
          var zoomImg = document.createElement("img");
          zoomImg.src = img.currentSrc || img.src;
          zoomImg.alt = img.alt || "";
          overlay.appendChild(zoomImg);
          function closeOverlay() {
            if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
            document.removeEventListener("keydown", onEsc);
          }
          function onEsc(e) {
            if (e.key === "Escape") closeOverlay();
          }
          overlay.addEventListener("click", closeOverlay);
          document.addEventListener("keydown", onEsc);
          document.body.appendChild(overlay);
        });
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
