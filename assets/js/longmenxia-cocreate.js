/* ============================================================
   《龙门下》问题便签墙交互逻辑（含主编就地管理模式）
   - 6 字段结构：当前阶段 / 问题分类 / 核心问题 / 现状与卡点 / 希望得到的帮助 / 署名与便签纸色
   - 公开直读 GitHub Issues（自动过滤 hidden，pinned 置顶）+ 共创网关实时提交 + 本机暂存兜底
   - 自动检测主编登录态（zz_studio_gh_token）：提供置顶、标记已写、撕掉/隐藏等就地管理按钮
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
    var repo = box.getAttribute("data-repo") || "ZixiangZhouSCAU/ZixiangZhouSCAU.github.io";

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
    var ADMIN_TOKEN_KEY = "zz_studio_gh_token";

    var state = {
      stage: "大二",
      category: "专业学习",
      expect: "经验对比",
      theme: "blue",
      filter: "all",
      items: [],
      freshId: null,
      adminToken: ""
    };

    try {
      state.adminToken = localStorage.getItem(ADMIN_TOKEN_KEY) || "";
    } catch (e) {}

    function isAdmin() {
      return !!state.adminToken;
    }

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

    function buildIssueBody(item) {
      return [
        "- **当前阶段**：" + (item.stage || "在校生"),
        "- **问题分类**：" + (item.category || "综合"),
        "- **期待解答**：" + (item.expect || "经验对比"),
        "- **提问者**：" + (item.asker || "匿名同学"),
        "- **便签纸色**：" + (item.theme === "cream" ? "cream" : "blue"),
        "- **关联章节**：`" + chapter + "`",
        "",
        "### 现状与具体卡点",
        item.detail || item.title,
        "",
        "---",
        "_来自《龙门下》便签提问墙_"
      ].join("\n");
    }

    function buildGitHubIssueUrl(item) {
      if (!repo) return "#";
      var issueTitle = item.title;
      return (
        "https://github.com/" + repo + "/issues/new?labels=" +
        encodeURIComponent("reader-question,ch:" + chapter) +
        "&title=" + encodeURIComponent(issueTitle) +
        "&body=" + encodeURIComponent(buildIssueBody(item))
      );
    }

    function parseGitHubIssue(it) {
      var body = it.body || "";
      var labelNames = (it.labels || []).map(function (l) { return typeof l === "string" ? l : (l.name || ""); });
      if (labelNames.indexOf("hidden") >= 0) return null;
      var chLabel = labelNames.find(function (n) { return n.indexOf("ch:") === 0; });
      var askerMatch = body.match(/\*\*提问者\*\*：([^\n\r]+)/);
      var stageMatch = body.match(/\*\*当前阶段\*\*：([^\n\r]+)/);
      var catMatch = body.match(/\*\*问题分类\*\*：([^\n\r]+)/);
      var expectMatch = body.match(/\*\*期待解答\*\*：([^\n\r]+)/);
      var themeMatch = body.match(/\*\*便签纸色\*\*：([^\n\r]+)/);
      var replyMatch = body.match(/### 主编回复\s*\r?\n([\s\S]*?)(?:\r?\n---|\s*$)/);
      var descMatch = body.match(/### 现状与具体卡点\s*\r?\n([\s\S]*?)(?:\r?\n### 主编回复|\r?\n---|\s*$)/)
        || body.match(/### 问题描述\s*\r?\n([\s\S]*?)(?:\r?\n---|\s*$)/);

      return {
        number: it.number,
        title: it.title,
        detail: descMatch ? descMatch[1].trim() : "",
        reply: replyMatch ? replyMatch[1].trim() : "",
        asker: askerMatch ? askerMatch[1].trim() : "匿名同学",
        stage: stageMatch ? stageMatch[1].trim() : "在校生",
        category: catMatch ? catMatch[1].trim() : "综合",
        expect: expectMatch ? expectMatch[1].trim() : "经验对比",
        theme: themeMatch && themeMatch[1].trim() === "cream" ? "cream" : "blue",
        chapter: chLabel ? chLabel.slice(3) : "general",
        pinned: labelNames.indexOf("pinned") >= 0,
        labels: labelNames,
        state: it.state,
        votes: ((it.reactions && it.reactions["+1"]) || 0) + 1,
        url: it.html_url,
        createdAt: it.created_at,
        rawBody: body
      };
    }

    function ghAdminFetch(path, options) {
      var opts = options || {};
      var headers = Object.assign({
        "Accept": "application/vnd.github+json",
        "Authorization": "Bearer " + state.adminToken,
        "X-GitHub-Api-Version": "2022-11-28"
      }, opts.headers || {});
      if (opts.body && !headers["Content-Type"]) {
        headers["Content-Type"] = "application/json; charset=utf-8";
      }
      return fetch("https://api.github.com" + path, Object.assign({}, opts, { headers: headers }))
        .then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (d) {
            if (!r.ok) throw new Error(d.message || ("GitHub HTTP " + r.status));
            return d;
          });
        });
    }

    function removeLocalNote(noteId, cardEl) {
      if (cardEl) cardEl.classList.add("is-tearing");
      setTimeout(function () {
        var locals = loadLocalNotes().filter(function (x) { return String(x.id) !== String(noteId); });
        saveLocalNotes(locals);
        state.items = state.items.filter(function (x) { return String(x.id || x.number) !== String(noteId); });
        renderWall();
      }, 240);
    }

    function publishLocalNoteAsAdmin(item) {
      return ghAdminFetch("/repos/" + repo + "/issues", {
        method: "POST",
        body: JSON.stringify({
          title: item.title,
          body: buildIssueBody(item),
          labels: ["reader-question", "ch:" + chapter]
        })
      }).then(function (created) {
        var locals = loadLocalNotes().filter(function (x) { return String(x.id) !== String(item.id); });
        saveLocalNotes(locals);
        var parsed = parseGitHubIssue(created);
        state.items = state.items.filter(function (x) { return String(x.id || x.number) !== String(item.id); });
        if (parsed) {
          state.items.unshift(parsed);
          state.freshId = parsed.number;
        }
        renderWall();
      });
    }

    function togglePinIssue(item) {
      var nextLabels = (item.labels || ["reader-question", "ch:" + chapter]).filter(function (l) { return l !== "pinned"; });
      if (!item.pinned) nextLabels.push("pinned");
      return ghAdminFetch("/repos/" + repo + "/issues/" + item.number, {
        method: "PATCH",
        body: JSON.stringify({ labels: nextLabels })
      }).then(function () {
        item.pinned = !item.pinned;
        item.labels = nextLabels;
        sortItems();
        renderWall();
      });
    }

    function toggleResolveIssue(item) {
      var nextState = item.state === "closed" ? "open" : "closed";
      return ghAdminFetch("/repos/" + repo + "/issues/" + item.number, {
        method: "PATCH",
        body: JSON.stringify({ state: nextState })
      }).then(function () {
        item.state = nextState;
        renderWall();
      });
    }

    function hideIssue(item, cardEl) {
      if (!window.confirm("确定撕掉并隐藏便签「" + item.title + "」？可在 /admin/ 便签管理中恢复。")) return;
      var nextLabels = (item.labels || ["reader-question"]).filter(function (l) { return l !== "pinned"; });
      if (nextLabels.indexOf("hidden") < 0) nextLabels.push("hidden");
      if (cardEl) cardEl.classList.add("is-tearing");
      ghAdminFetch("/repos/" + repo + "/issues/" + item.number, {
        method: "PATCH",
        body: JSON.stringify({ state: "closed", labels: nextLabels })
      }).then(function () {
        state.items = state.items.filter(function (x) { return x.number !== item.number; });
        renderWall();
      }).catch(function (err) {
        if (cardEl) cardEl.classList.remove("is-tearing");
        window.alert("操作失败：" + err.message);
      });
    }

    function sortItems() {
      state.items.sort(function (a, b) {
        if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
        if ((a.state === "closed") !== (b.state === "closed")) return a.state === "closed" ? 1 : -1;
        return ((b.votes || 0) - (a.votes || 0)) || (new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      });
    }

    /* ---------- Admin Header Entry Link ---------- */
    if (isAdmin()) {
      var headerLeft = box.querySelector(".lmx-note-header__left");
      if (headerLeft && !box.querySelector(".lmx-note-admin-link")) {
        var adminLink = document.createElement("a");
        adminLink.className = "lmx-note-admin-link";
        adminLink.href = "/admin/#notes";
        adminLink.textContent = "管理全部便签";
        headerLeft.appendChild(adminLink);
      }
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
          (isFresh ? " is-fresh" : "") +
          (item.pinned ? " is-pinned" : "");
        card.style.animationDelay = isFresh ? "0ms" : (Math.min(idx, 6) * 45) + "ms";

        var top = document.createElement("div");
        top.className = "lmx-note-card__top";

        var metaLeft = document.createElement("div");
        metaLeft.className = "lmx-note-card__meta";
        var parts = [];
        if (item.pinned) parts.push("置顶");
        parts.push(item.category || "综合");
        parts.push(item.stage || "在校生");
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

        if (item.reply) {
          var replyBox = document.createElement("div");
          replyBox.className = "lmx-note-card__reply";
          replyBox.textContent = "主编回复：" + item.reply;
          card.appendChild(replyBox);
        }

        var foot = document.createElement("div");
        foot.className = "lmx-note-card__foot";

        var who = document.createElement("div");
        who.className = "lmx-note-card__who";
        who.textContent = item.asker || "匿名同学";
        foot.appendChild(who);

        var actions = document.createElement("div");
        actions.className = "lmx-note-card__actions";

        if (item.isLocal) {
          if (isAdmin()) {
            var pubBtn = document.createElement("button");
            pubBtn.type = "button";
            pubBtn.className = "lmx-note-mgr-btn";
            pubBtn.textContent = "公开上墙";
            pubBtn.addEventListener("click", function () {
              pubBtn.disabled = true;
              publishLocalNoteAsAdmin(item).catch(function (err) {
                pubBtn.disabled = false;
                window.alert("发布失败：" + err.message);
              });
            });
            actions.appendChild(pubBtn);
          } else if (repo) {
            var syncLink = document.createElement("a");
            syncLink.className = "lmx-note-sync";
            syncLink.href = buildGitHubIssueUrl(item);
            syncLink.target = "_blank";
            syncLink.rel = "noopener";
            syncLink.textContent = "发给主编";
            actions.appendChild(syncLink);
          }

          var tearLocalBtn = document.createElement("button");
          tearLocalBtn.type = "button";
          tearLocalBtn.className = "lmx-note-mgr-btn lmx-note-mgr-btn--danger";
          tearLocalBtn.textContent = "撕掉";
          tearLocalBtn.addEventListener("click", function () {
            removeLocalNote(item.id, card);
          });
          actions.appendChild(tearLocalBtn);
        } else if (isAdmin() && item.number) {
          var pinBtn = document.createElement("button");
          pinBtn.type = "button";
          pinBtn.className = "lmx-note-mgr-btn";
          pinBtn.textContent = item.pinned ? "取消置顶" : "置顶";
          pinBtn.addEventListener("click", function () {
            pinBtn.disabled = true;
            togglePinIssue(item).catch(function (err) {
              pinBtn.disabled = false;
              window.alert("操作失败：" + err.message);
            });
          });

          var solveBtn = document.createElement("button");
          solveBtn.type = "button";
          solveBtn.className = "lmx-note-mgr-btn";
          solveBtn.textContent = item.state === "closed" ? "重开" : "已写";
          solveBtn.addEventListener("click", function () {
            solveBtn.disabled = true;
            toggleResolveIssue(item).catch(function (err) {
              solveBtn.disabled = false;
              window.alert("操作失败：" + err.message);
            });
          });

          var hideBtn = document.createElement("button");
          hideBtn.type = "button";
          hideBtn.className = "lmx-note-mgr-btn lmx-note-mgr-btn--danger";
          hideBtn.textContent = "撕掉";
          hideBtn.addEventListener("click", function () { hideIssue(item, card); });

          actions.appendChild(pinBtn);
          actions.appendChild(solveBtn);
          actions.appendChild(hideBtn);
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
      if (apiBase) {
        fetch(apiBase + "/api/questions?chapter=" + encodeURIComponent(chapter) + "&state=all")
          .then(function (r) { return r.json(); })
          .then(function (data) {
            var remote = (data && data.ok && Array.isArray(data.items)) ? data.items : [];
            state.items = remote.concat(locals);
            sortItems();
            renderWall();
          })
          .catch(function () {
            state.items = locals;
            renderWall();
          });
        return;
      }

      // 未部署网关时，直接读取公开仓库对应章节的 GitHub Issues
      var headers = { "Accept": "application/vnd.github+json" };
      if (state.adminToken) headers["Authorization"] = "Bearer " + state.adminToken;
      fetch(
        "https://api.github.com/repos/" + repo + "/issues?labels=" +
        encodeURIComponent("reader-question,ch:" + chapter) +
        "&state=all&per_page=30",
        { headers: headers }
      )
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (issues) {
          var remote = (Array.isArray(issues) ? issues : [])
            .filter(function (it) { return !it.pull_request; })
            .map(parseGitHubIssue)
            .filter(Boolean);
          state.items = remote.concat(locals);
          sortItems();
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

        if (apiBase) {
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
                throw new Error((res.data && res.data.error) || "提交失败");
              }
              state.items.unshift(res.data.item);
              state.freshId = res.data.item.number;
              state.filter = "all";
              titleInput.value = "";
              detailInput.value = "";
              if (feedback) feedback.hidden = true;
              setDrawerOpen(false);
              sortItems();
              renderWall();
            })
            .catch(function (err) {
              showFeedback(err.message, true);
            })
            .finally(function () {
              submitBtn.disabled = false;
            });
          return;
        }

        // 若当前是已登录主编，直接发到云端 Issue；普通读者暂存本机并可一键发给主编
        if (isAdmin()) {
          submitBtn.disabled = true;
          ghAdminFetch("/repos/" + repo + "/issues", {
            method: "POST",
            body: JSON.stringify({
              title: title,
              body: buildIssueBody(payload),
              labels: ["reader-question", "ch:" + chapter]
            })
          })
            .then(function (created) {
              var parsed = parseGitHubIssue(created);
              if (parsed) {
                state.items.unshift(parsed);
                state.freshId = parsed.number;
              }
              titleInput.value = "";
              detailInput.value = "";
              if (feedback) feedback.hidden = true;
              setDrawerOpen(false);
              sortItems();
              renderWall();
            })
            .catch(function (err) {
              showFeedback(err.message, true);
            })
            .finally(function () {
              submitBtn.disabled = false;
            });
          return;
        }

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
      });
    }

    loadQuestions();
  });
})();
