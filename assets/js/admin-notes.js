/* ============================================================
   主编后台「便签管理」总控台 (/admin/#notes)
   - 直接复用 /admin/ 已登录的 GitHub Token（zz_studio_gh_token），无需外部网关立即可用
   - 统一管理全书 17 章所有云端便签（GitHub Issues: reader-question）+ 本机暂存便签
   - 支持：按状态/章节/关键词筛选、置顶、标记已写/重开、修改所属章节、写主编回复、隐藏/恢复、删除本机便签
   ============================================================ */
(function () {
  "use strict";

  var OWNER = "ZixiangZhouSCAU";
  var REPO = "ZixiangZhouSCAU.github.io";
  var TOKEN_KEY = "zz_studio_gh_token";

  function $(id) { return document.getElementById(id); }

  var notesView = $("notes-view");
  if (!notesView) return;

  var editorMain = $("editor-main");
  var analyticsView = $("analytics-view");
  var keysView = $("keys-view");

  var refreshBtn = $("notes-refresh-btn");
  var statusFilter = $("notes-filter-status");
  var chapterFilter = $("notes-filter-chapter");
  var searchInput = $("notes-search");
  var statsEl = $("notes-stats");
  var listEl = $("notes-manage-list");
  var badgeEl = $("notes-count-badge");

  var bookData = window.LMX_BOOK_DATA || { parts: [] };
  var allChapters = [];
  (bookData.parts || []).forEach(function (part) {
    (part.chapters || []).forEach(function (ch) {
      allChapters.push({ slug: ch.slug, title: ch.title });
    });
  });

  var state = {
    items: [],
    loaded: false
  };

  function show(el) { if (el) { el.hidden = false; el.classList.remove("is-hidden"); } }
  function hide(el) { if (el) { el.hidden = true; el.classList.add("is-hidden"); } }

  function toast(msg) {
    var t = $("toast");
    if (!t) return;
    t.textContent = msg;
    show(t);
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { hide(t); }, 3000);
  }

  function getToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch (e) { return ""; }
  }

  function getChapterTitle(slug) {
    for (var i = 0; i < allChapters.length; i++) {
      if (allChapters[i].slug === slug) return allChapters[i].title;
    }
    return slug === "general" ? "全书综合" : slug;
  }

  function ghFetch(path, options) {
    var token = getToken();
    if (!token) return Promise.reject(new Error("未检测到 GitHub 登录令牌"));
    var opts = options || {};
    var headers = Object.assign({
      "Accept": "application/vnd.github+json",
      "Authorization": "Bearer " + token,
      "X-GitHub-Api-Version": "2022-11-28"
    }, opts.headers || {});
    if (opts.body && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json; charset=utf-8";
    }
    return fetch("https://api.github.com" + path, Object.assign({}, opts, { headers: headers }))
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (!r.ok) throw new Error(d.message || ("HTTP " + r.status));
          return d;
        });
      });
  }

  function parseIssue(it) {
    var body = it.body || "";
    var labels = (it.labels || []).map(function (l) { return typeof l === "string" ? l : (l.name || ""); });
    var chLabel = labels.find(function (n) { return n.indexOf("ch:") === 0; });
    var askerMatch = body.match(/\*\*提问者\*\*：([^\n\r]+)/);
    var stageMatch = body.match(/\*\*当前阶段\*\*：([^\n\r]+)/);
    var catMatch = body.match(/\*\*问题分类\*\*：([^\n\r]+)/);
    var expectMatch = body.match(/\*\*期待解答\*\*：([^\n\r]+)/);
    var themeMatch = body.match(/\*\*便签纸色\*\*：([^\n\r]+)/);
    var replyMatch = body.match(/### 主编回复\s*\r?\n([\s\S]*?)(?:\r?\n---|\s*$)/);
    var descMatch = body.match(/### 现状与具体卡点\s*\r?\n([\s\S]*?)(?:\r?\n### 主编回复|\r?\n---|\s*$)/)
      || body.match(/### 问题描述\s*\r?\n([\s\S]*?)(?:\r?\n---|\s*$)/);

    return {
      source: "github",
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
      pinned: labels.indexOf("pinned") >= 0,
      hidden: labels.indexOf("hidden") >= 0,
      labels: labels,
      state: it.state,
      votes: ((it.reactions && it.reactions["+1"]) || 0) + 1,
      url: it.html_url,
      createdAt: it.created_at,
      rawBody: body
    };
  }

  function buildBodyWithReply(item, newReply) {
    var base = [
      "- **当前阶段**：" + (item.stage || "在校生"),
      "- **问题分类**：" + (item.category || "综合"),
      "- **期待解答**：" + (item.expect || "经验对比"),
      "- **提问者**：" + (item.asker || "匿名同学"),
      "- **便签纸色**：" + (item.theme === "cream" ? "cream" : "blue"),
      "- **关联章节**：`" + (item.chapter || "general") + "`",
      "",
      "### 现状与具体卡点",
      item.detail || item.title
    ];
    if (newReply && newReply.trim()) {
      base.push("", "### 主编回复", newReply.trim());
    }
    base.push("", "---", "_来自《龙门下》便签提问墙_");
    return base.join("\n");
  }

  function scanAllLocalNotes() {
    var result = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i);
        if (!key || key.indexOf("lmx_sticky_notes_") !== 0) continue;
        var chSlug = key.slice("lmx_sticky_notes_".length);
        var arr = JSON.parse(localStorage.getItem(key) || "[]");
        if (!Array.isArray(arr)) continue;
        arr.forEach(function (n) {
          result.push(Object.assign({}, n, {
            source: "local",
            localKey: key,
            chapter: n.chapter || chSlug,
            pinned: false,
            hidden: false,
            state: "open"
          }));
        });
      }
    } catch (e) {}
    return result;
  }

  function deleteLocalNote(item) {
    try {
      var arr = JSON.parse(localStorage.getItem(item.localKey) || "[]");
      arr = arr.filter(function (x) { return String(x.id) !== String(item.id); });
      localStorage.setItem(item.localKey, JSON.stringify(arr));
    } catch (e) {}
    state.items = state.items.filter(function (x) { return !(x.source === "local" && String(x.id) === String(item.id)); });
    toast("已删除本机便签");
    render();
  }

  function publishLocalNote(item) {
    var labels = ["reader-question"];
    if (item.chapter && item.chapter !== "general") labels.push("ch:" + item.chapter);
    return ghFetch("/repos/" + OWNER + "/" + REPO + "/issues", {
      method: "POST",
      body: JSON.stringify({
        title: item.title,
        body: buildBodyWithReply(item, ""),
        labels: labels
      })
    }).then(function () {
      deleteLocalNote(item);
      toast("已公开上墙到云端便签");
      loadNotes();
    });
  }

  function patchIssue(item, patchObj, okMsg) {
    return ghFetch("/repos/" + OWNER + "/" + REPO + "/issues/" + item.number, {
      method: "PATCH",
      body: JSON.stringify(patchObj)
    }).then(function (updated) {
      var parsed = parseIssue(updated);
      var idx = state.items.findIndex(function (x) { return x.source === "github" && x.number === item.number; });
      if (idx >= 0) state.items[idx] = parsed;
      toast(okMsg);
      render();
    });
  }

  function renderChapterOptions() {
    if (!chapterFilter) return;
    chapterFilter.innerHTML = '<option value="all">全部章节</option>';
    allChapters.forEach(function (ch) {
      var opt = document.createElement("option");
      opt.value = ch.slug;
      opt.textContent = ch.slug.slice(0, 2) + " " + ch.title;
      chapterFilter.appendChild(opt);
    });
  }

  function render() {
    if (!listEl) return;

    var openCnt = 0, closedCnt = 0, hiddenCnt = 0, localCnt = 0;
    state.items.forEach(function (it) {
      if (it.source === "local") localCnt++;
      else if (it.hidden) hiddenCnt++;
      else if (it.state === "closed") closedCnt++;
      else openCnt++;
    });

    if (statsEl) {
      statsEl.textContent = "待解答 " + openCnt + " · 已写入 " + closedCnt + " · 本机暂存 " + localCnt + " · 已隐藏 " + hiddenCnt;
    }
    if (badgeEl) {
      badgeEl.textContent = "共 " + state.items.length + " 张";
    }

    var stVal = statusFilter ? statusFilter.value : "active";
    var chVal = chapterFilter ? chapterFilter.value : "all";
    var q = (searchInput ? searchInput.value : "").trim().toLowerCase();

    var filtered = state.items.filter(function (it) {
      if (stVal === "active" && it.hidden) return false;
      if (stVal === "open" && (it.hidden || it.state !== "open" || it.source === "local")) return false;
      if (stVal === "closed" && (it.hidden || it.state !== "closed")) return false;
      if (stVal === "hidden" && !it.hidden) return false;
      if (stVal === "local" && it.source !== "local") return false;
      if (chVal !== "all" && it.chapter !== chVal) return false;
      if (q) {
        var hay = (it.title + " " + it.detail + " " + it.asker + " " + it.category + " " + it.stage).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });

    listEl.innerHTML = "";
    if (!filtered.length) {
      listEl.innerHTML = '<div style="text-align:center;opacity:0.7;padding:24px;">当前筛选条件下暂无便签</div>';
      return;
    }

    filtered.forEach(function (item) {
      var card = document.createElement("div");
      card.style.cssText = "padding:16px;border-radius:8px;border:1px solid var(--studio-border,#e2e8f0);margin-bottom:12px;background:var(--studio-surface,#fff);";

      var head = document.createElement("div");
      head.style.cssText = "display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;font-size:0.8rem;opacity:0.82;";

      var metaText = [
        item.source === "local" ? "本机暂存" : ("#" + item.number),
        item.pinned ? "置顶" : null,
        item.hidden ? "已隐藏" : (item.state === "closed" ? "已写进正文" : "待解答"),
        getChapterTitle(item.chapter),
        item.category,
        item.stage,
        item.expect,
        "提问者：" + item.asker,
        "同问 " + (item.votes || 1)
      ].filter(Boolean).join(" · ");
      head.textContent = metaText;
      card.appendChild(head);

      var title = document.createElement("div");
      title.style.cssText = "font-size:0.98rem;font-weight:700;margin-bottom:6px;";
      title.textContent = item.title;
      card.appendChild(title);

      if (item.detail && item.detail !== item.title) {
        var detail = document.createElement("div");
        detail.style.cssText = "font-size:0.86rem;line-height:1.65;margin-bottom:8px;white-space:pre-wrap;opacity:0.9;";
        detail.textContent = item.detail;
        card.appendChild(detail);
      }

      if (item.reply) {
        var rep = document.createElement("div");
        rep.style.cssText = "padding:8px 12px;border-radius:4px;background:rgba(30,64,175,0.08);font-size:0.84rem;margin-bottom:10px;white-space:pre-wrap;";
        rep.textContent = "主编回复：" + item.reply;
        card.appendChild(rep);
      }

      var bar = document.createElement("div");
      bar.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding-top:8px;border-top:1px solid var(--studio-border,#e2e8f0);";

      if (item.source === "local") {
        var pubBtn = document.createElement("button");
        pubBtn.type = "button";
        pubBtn.className = "btn-primary";
        pubBtn.style.cssText = "padding:4px 12px;font-size:0.8rem;";
        pubBtn.textContent = "公开上墙";
        pubBtn.addEventListener("click", function () {
          pubBtn.disabled = true;
          publishLocalNote(item).catch(function (err) {
            pubBtn.disabled = false;
            toast("发布失败：" + err.message);
          });
        });

        var delLocalBtn = document.createElement("button");
        delLocalBtn.type = "button";
        delLocalBtn.className = "btn-ghost";
        delLocalBtn.style.cssText = "padding:4px 12px;font-size:0.8rem;color:#b91c1c;border-color:#fca5a5;";
        delLocalBtn.textContent = "删除";
        delLocalBtn.addEventListener("click", function () { deleteLocalNote(item); });

        bar.appendChild(pubBtn);
        bar.appendChild(delLocalBtn);
      } else {
        // 置顶切换
        var pinBtn = document.createElement("button");
        pinBtn.type = "button";
        pinBtn.className = "btn-ghost";
        pinBtn.style.cssText = "padding:4px 10px;font-size:0.8rem;";
        pinBtn.textContent = item.pinned ? "取消置顶" : "置顶";
        pinBtn.addEventListener("click", function () {
          var nextLabels = item.labels.filter(function (l) { return l !== "pinned"; });
          if (!item.pinned) nextLabels.push("pinned");
          patchIssue(item, { labels: nextLabels }, item.pinned ? "已取消置顶" : "已置顶").catch(function (e) { toast(e.message); });
        });

        // 标记已写 / 重开
        var solveBtn = document.createElement("button");
        solveBtn.type = "button";
        solveBtn.className = "btn-ghost";
        solveBtn.style.cssText = "padding:4px 10px;font-size:0.8rem;";
        solveBtn.textContent = item.state === "closed" ? "重开待答" : "标记已写入";
        solveBtn.addEventListener("click", function () {
          var nextState = item.state === "closed" ? "open" : "closed";
          patchIssue(item, { state: nextState }, nextState === "closed" ? "已标记为写入正文" : "已重新打开").catch(function (e) { toast(e.message); });
        });

        // 写主编回复
        var replyBtn = document.createElement("button");
        replyBtn.type = "button";
        replyBtn.className = "btn-ghost";
        replyBtn.style.cssText = "padding:4px 10px;font-size:0.8rem;";
        replyBtn.textContent = item.reply ? "修改回复" : "写主编回复";
        replyBtn.addEventListener("click", function () {
          var txt = window.prompt("输入展示在这张便签下方的主编回复（留空可清空回复）：", item.reply || "");
          if (txt === null) return;
          patchIssue(item, { body: buildBodyWithReply(item, txt) }, "已更新主编回复").catch(function (e) { toast(e.message); });
        });

        // 修改所属章节
        var chSel = document.createElement("select");
        chSel.style.cssText = "padding:4px 8px;font-size:0.8rem;border-radius:4px;border:1px solid var(--studio-border,#cbd5e1);background:transparent;color:inherit;";
        allChapters.forEach(function (ch) {
          var opt = document.createElement("option");
          opt.value = ch.slug;
          opt.textContent = "移至：" + ch.slug.slice(0, 2) + " " + ch.title;
          if (ch.slug === item.chapter) opt.selected = true;
          chSel.appendChild(opt);
        });
        chSel.addEventListener("change", function () {
          var newSlug = chSel.value;
          var nextLabels = item.labels.filter(function (l) { return l.indexOf("ch:") !== 0; });
          nextLabels.push("ch:" + newSlug);
          item.chapter = newSlug;
          patchIssue(item, { labels: nextLabels, body: buildBodyWithReply(item, item.reply) }, "已移动到 " + getChapterTitle(newSlug))
            .catch(function (e) { toast(e.message); });
        });

        // 隐藏 / 恢复
        var hideBtn = document.createElement("button");
        hideBtn.type = "button";
        hideBtn.className = "btn-ghost";
        hideBtn.style.cssText = item.hidden
          ? "padding:4px 10px;font-size:0.8rem;color:#1e40af;"
          : "padding:4px 10px;font-size:0.8rem;color:#b91c1c;border-color:#fca5a5;";
        hideBtn.textContent = item.hidden ? "恢复显示" : "撕掉隐藏";
        hideBtn.addEventListener("click", function () {
          var nextLabels = item.labels.filter(function (l) { return l !== "hidden" && l !== "pinned"; });
          var patch = item.hidden
            ? { state: "open", labels: nextLabels }
            : { state: "closed", labels: nextLabels.concat(["hidden"]) };
          patchIssue(item, patch, item.hidden ? "已恢复显示" : "已撕掉并隐藏").catch(function (e) { toast(e.message); });
        });

        // 在 GitHub 打开
        var ghLink = document.createElement("a");
        ghLink.href = item.url;
        ghLink.target = "_blank";
        ghLink.rel = "noopener";
        ghLink.style.cssText = "margin-left:auto;font-size:0.78rem;opacity:0.75;";
        ghLink.textContent = "查看原单";

        bar.appendChild(pinBtn);
        bar.appendChild(solveBtn);
        bar.appendChild(replyBtn);
        bar.appendChild(chSel);
        bar.appendChild(hideBtn);
        bar.appendChild(ghLink);
      }

      card.appendChild(bar);
      listEl.appendChild(card);
    });
  }

  function loadNotes() {
    if (listEl) listEl.innerHTML = '<div style="text-align:center;opacity:0.7;padding:24px;">正在加载全部便签...</div>';
    var locals = scanAllLocalNotes();
    ghFetch("/repos/" + OWNER + "/" + REPO + "/issues?labels=reader-question&state=all&per_page=100")
      .then(function (issues) {
        var remote = (Array.isArray(issues) ? issues : [])
          .filter(function (it) { return !it.pull_request; })
          .map(parseIssue);
        state.items = locals.concat(remote);
        state.loaded = true;
        render();
      })
      .catch(function (err) {
        state.items = locals;
        render();
        toast("云端便签加载失败：" + err.message);
      });
  }

  function activateNotesTab() {
    document.querySelectorAll(".app-nav-btn").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-app-tab") === "notes");
    });
    hide(editorMain);
    hide(analyticsView);
    hide(keysView);
    show(notesView);
    [
      $("sidebar-toggle-btn"),
      $("current-filepath"),
      $("commit-msg"),
      $("save-btn"),
      $("dirty-badge"),
      document.querySelector(".view-switch")
    ].forEach(function (el) { if (el) hide(el); });
    loadNotes();
  }

  document.querySelectorAll(".app-nav-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var tab = btn.getAttribute("data-app-tab");
      if (tab === "notes") {
        activateNotesTab();
      } else {
        hide(notesView);
      }
    });
  });

  if (refreshBtn) refreshBtn.addEventListener("click", loadNotes);
  if (statusFilter) statusFilter.addEventListener("change", render);
  if (chapterFilter) chapterFilter.addEventListener("change", render);
  if (searchInput) searchInput.addEventListener("input", render);

  renderChapterOptions();

  // 支持从文章页直接点击 /admin/#notes 跳转进入便签管理
  if (window.location.hash === "#notes") {
    setTimeout(function () {
      if (getToken()) activateNotesTab();
    }, 350);
  }
})();
