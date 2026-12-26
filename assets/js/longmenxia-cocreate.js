/* ============================================================
   《龙门下》问题便签墙交互逻辑
   - 6 字段结构：当前阶段 / 问题分类 / 核心问题 / 现状与卡点 / 希望得到的帮助 / 署名与便签纸色
   - 丝滑展开、纸色即时切换、贴上墙物理弹落动画、同问微弹跳
   - 支持共创网关实时持久化 + 纯静态模式本机暂存与一键同步 GitHub Issue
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

  ready(function () {
    var box = document.getElementById("lmx-qa-box");
    if (!box) return;

    var apiBase = (box.getAttribute("data-api-base") || "").replace(/\/+$/, "");
    var chapter = box.getAttribute("data-chapter") || "00-preface";
    var chapterTitle = box.getAttribute("data-chapter-title") || chapter;
    var repo = box.getAttribute("data-repo") || "";

    var toggleBtn = document.getElementById("lmx-qa-toggle-form");
    var drawer = document.getElementById("lmx-composer-drawer");
    var form = document.getElementById("lmx-qa-form");
    var titleInput = document.getElementById("lmx-qa-title");
    var detailInput = document.getElementById("lmx-qa-detail");
    var askerInput = document.getElementById("lmx-qa-asker");
    var submitBtn = document.getElementById("lmx-qa-submit");
    var feedback = document.getElementById("lmx-qa-feedback");
    var wallEl = document.getElementById("lmx-qa-list");
    var countEl = document.getElementById("lmx-qa-count");
    var filterBar = document.getElementById("lmx-note-filters");

    var LOCAL_KEY = "lmx_sticky_notes_" + chapter;
    var VOTED_KEY = "lmx_sticky_voted";

    var state = {
      stage: "大二",
      category: "专业学习",
      expect: "经验对比",
      theme: "blue",
      filter: "all",
      items: [],
      freshId: null
    };

    function getVotedMap() {
      try { return JSON.parse(localStorage.getItem(VOTED_KEY) || "{}"); } catch (e) { return {}; }
    }
    function setVoted(id) {
      try {
        var m = getVotedMap();
        m[String(id)] = true;
        localStorage.setItem(VOTED_KEY, JSON.stringify(m));
      } catch (e) {}
    }

    function loadLocalNotes() {
      try {
        var raw = localStorage.getItem(LOCAL_KEY);
        var arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
      } catch (e) {
        return [];
      }
    }
    function saveLocalNotes(arr) {
      try { localStorage.setItem(LOCAL_KEY, JSON.stringify(arr)); } catch (e) {}
    }

    function showFeedback(msg, isErr) {
      if (!feedback) return;
      feedback.textContent = msg;
      feedback.className = "lmx-qa-feedback " + (isErr ? "is-error" : "is-ok");
      feedback.hidden = false;
    }

    function setDrawerOpen(open) {
      if (!drawer || !toggleBtn) return;
      drawer.setAttribute("data-open", open ? "true" : "false");
      toggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
      toggleBtn.classList.toggle("is-open", open);
      if (open && titleInput) {
        setTimeout(function () { titleInput.focus(); }, 220);
      }
    }

    function buildGitHubIssueUrl(item) {
      if (!repo) return "#";
      var issueTitle = "[" + item.category + "] " + item.title;
      var issueBody = [
        "- **关联章节**：" + chapterTitle + "（`" + chapter + "`）",
        "- **当前阶段**：" + item.stage,
        "- **问题分类**：" + item.category,
        "- **希望得到的帮助**：" + item.expect,
        "- **提问者**：" + item.asker,
        "",
        "### 现状与具体卡点",
        item.detail || item.title
      ].join("\n");
      return (
        "https://github.com/" + repo + "/issues/new?labels=reader-question&title=" +
        encodeURIComponent(issueTitle) +
        "&body=" +
        encodeURIComponent(issueBody)
      );
    }

    /* ---------- Pill & Paper Swatch Interactions ---------- */
    if (form) {
      form.querySelectorAll(".lmx-pill-group").forEach(function (group) {
        var field = group.getAttribute("data-field");
        group.querySelectorAll(".lmx-pill").forEach(function (btn) {
          btn.addEventListener("click", function () {
            group.querySelectorAll(".lmx-pill").forEach(function (b) { b.classList.remove("is-selected"); });
            btn.classList.add("is-selected");
            state[field] = btn.getAttribute("data-value") || "";
          });
        });
      });

      form.querySelectorAll(".lmx-paper-swatch").forEach(function (sw) {
        sw.addEventListener("click", function () {
          form.querySelectorAll(".lmx-paper-swatch").forEach(function (s) { s.classList.remove("is-selected"); });
          sw.classList.add("is-selected");
          state.theme = sw.getAttribute("data-paper") || "blue";
          form.setAttribute("data-theme-paper", state.theme);
        });
      });
    }

    if (toggleBtn) {
      toggleBtn.addEventListener("click", function () {
        var isOpen = drawer && drawer.getAttribute("data-open") === "true";
        setDrawerOpen(!isOpen);
      });
    }

    if (filterBar) {
      filterBar.querySelectorAll(".lmx-filter-chip").forEach(function (chip) {
        chip.addEventListener("click", function () {
          filterBar.querySelectorAll(".lmx-filter-chip").forEach(function (c) { c.classList.remove("is-active"); });
          chip.classList.add("is-active");
          state.filter = chip.getAttribute("data-filter") || "all";
          renderWall();
        });
      });
    }

    /* ---------- Render Sticky Notes Wall ---------- */
    function renderWall() {
      if (!wallEl) return;
      wallEl.innerHTML = "";

      var visible = state.items.filter(function (it) {
        return state.filter === "all" || it.category === state.filter;
      });

      if (countEl) {
        countEl.textContent = state.items.length ? (state.items.length + " 张便签") : "";
      }

      if (!visible.length) {
        var emptyCard = document.createElement("div");
        emptyCard.className = "lmx-note-empty-card";
        emptyCard.innerHTML =
          "<p>" + (state.filter === "all" ? "这面墙还是空的，写下你在本章最想弄明白的一个问题吧。" : "当前分类下还没有便签。") + "</p>" +
          '<button type="button" class="lmx-note-empty-btn">贴上第一张便签</button>';
        emptyCard.querySelector("button").addEventListener("click", function () {
          setDrawerOpen(true);
        });
        wallEl.appendChild(emptyCard);
        return;
      }

      var votedMap = getVotedMap();

      visible.forEach(function (item, idx) {
        var card = document.createElement("article");
        var paperClass = item.theme === "cream" ? "lmx-note-card--cream" : "lmx-note-card--blue";
        var isFresh = state.freshId && String(item.id || item.number) === String(state.freshId);
        card.className =
          "lmx-note-card " +
          paperClass +
          (idx % 2 === 0 ? " is-tilt-left" : " is-tilt-right") +
          (isFresh ? " is-fresh" : "");
        card.style.animationDelay = isFresh ? "0ms" : (Math.min(idx, 6) * 45) + "ms";

        var top = document.createElement("div");
        top.className = "lmx-note-card__top";

        var metaLeft = document.createElement("div");
        metaLeft.className = "lmx-note-card__meta";
        var parts = [item.category || "综合", item.stage || "在校生"];
        if (item.expect) parts.push(item.expect);
        metaLeft.textContent = parts.join(" · ");
        top.appendChild(metaLeft);

        if (item.state === "closed") {
          var solved = document.createElement("span");
          solved.className = "lmx-note-card__solved";
          solved.textContent = "已写入正文";
          top.appendChild(solved);
        }

        var h3 = document.createElement("h3");
        h3.className = "lmx-note-card__title";
        h3.textContent = item.title;

        card.appendChild(top);
        card.appendChild(h3);

        if (item.detail && item.detail !== item.title) {
          var body = document.createElement("p");
          body.className = "lmx-note-card__detail";
          body.textContent = item.detail;
          card.appendChild(body);
        }

        var foot = document.createElement("div");
        foot.className = "lmx-note-card__foot";

        var who = document.createElement("div");
        who.className = "lmx-note-card__who";
        who.textContent = item.asker || "匿名同学";
        foot.appendChild(who);

        var actions = document.createElement("div");
        actions.className = "lmx-note-card__actions";

        if (item.isLocal && repo) {
          var syncLink = document.createElement("a");
          syncLink.className = "lmx-note-sync";
          syncLink.href = buildGitHubIssueUrl(item);
          syncLink.target = "_blank";
          syncLink.rel = "noopener";
          syncLink.textContent = "发给主编";
          actions.appendChild(syncLink);
        }

        var voteId = item.number || item.id;
        var upvoteBtn = document.createElement("button");
        upvoteBtn.type = "button";
        upvoteBtn.className = "lmx-note-upvote" + (votedMap[String(voteId)] ? " is-voted" : "");
        upvoteBtn.innerHTML = '<span>同问</span><strong>' + (item.votes || 1) + '</strong>';
        upvoteBtn.addEventListener("click", function () {
          if (votedMap[String(voteId)]) return;
          votedMap[String(voteId)] = true;
          setVoted(voteId);
          upvoteBtn.classList.add("is-voted", "is-pop");
          setTimeout(function () { upvoteBtn.classList.remove("is-pop"); }, 360);

          if (apiBase && item.number) {
            fetch(apiBase + "/api/questions/" + item.number + "/upvote", { method: "POST" })
              .then(function (r) { return r.json(); })
              .then(function (data) {
                if (data && data.ok) {
                  item.votes = data.votes;
                  upvoteBtn.querySelector("strong").textContent = String(data.votes);
                }
              })
              .catch(function () {});
          } else {
            item.votes = (item.votes || 1) + 1;
            upvoteBtn.querySelector("strong").textContent = String(item.votes);
            saveLocalNotes(state.items.filter(function (x) { return x.isLocal; }));
          }
        });

        actions.appendChild(upvoteBtn);
        foot.appendChild(actions);
        card.appendChild(foot);
        wallEl.appendChild(card);
      });

      state.freshId = null;
    }

    function loadQuestions() {
      var locals = loadLocalNotes();
      if (!apiBase) {
        state.items = locals;
        renderWall();
        return;
      }
      fetch(apiBase + "/api/questions?chapter=" + encodeURIComponent(chapter) + "&state=all")
        .then(function (r) { return r.json(); })
        .then(function (data) {
          var remote = (data && data.ok && Array.isArray(data.items)) ? data.items : [];
          state.items = remote.concat(locals);
          renderWall();
        })
        .catch(function () {
          state.items = locals;
          renderWall();
        });
    }

    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var title = (titleInput.value || "").trim();
        var detail = (detailInput.value || "").trim();
        var asker = (askerInput.value || "").trim() || "匿名同学";
        if (title.length < 4) {
          showFeedback("核心问题请至少输入 4 个字。", true);
          return;
        }

        var payload = {
          chapter: chapter,
          stage: state.stage,
          category: state.category,
          title: title,
          detail: detail,
          expect: state.expect,
          asker: asker,
          theme: state.theme
        };

        if (!apiBase) {
          var localNote = Object.assign({}, payload, {
            id: "local-" + Date.now(),
            state: "open",
            votes: 1,
            isLocal: true,
            createdAt: new Date().toISOString()
          });
          var locals = loadLocalNotes();
          locals.unshift(localNote);
          saveLocalNotes(locals);
          state.items.unshift(localNote);
          state.freshId = localNote.id;
          state.filter = "all";
          if (filterBar) {
            filterBar.querySelectorAll(".lmx-filter-chip").forEach(function (c) {
              c.classList.toggle("is-active", c.getAttribute("data-filter") === "all");
            });
          }
          titleInput.value = "";
          detailInput.value = "";
          if (feedback) feedback.hidden = true;
          setDrawerOpen(false);
          renderWall();
          return;
        }

        submitBtn.disabled = true;
        fetch(apiBase + "/api/questions", {
          method: "POST",
          headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify(payload)
        })
          .then(function (r) {
            return r.json().then(function (d) { return { ok: r.ok, data: d }; });
          })
          .then(function (res) {
            if (!res.ok || !res.data.ok) {
              throw new Error((res.data && res.data.error) || "提交失败，请稍后重试");
            }
            state.items.unshift(res.data.item);
            state.freshId = res.data.item.number;
            state.filter = "all";
            titleInput.value = "";
            detailInput.value = "";
            if (feedback) feedback.hidden = true;
            setDrawerOpen(false);
            renderWall();
          })
          .catch(function (err) {
            showFeedback(err.message, true);
          })
          .finally(function () {
            submitBtn.disabled = false;
          });
      });
    }

    loadQuestions();
  });
})();
