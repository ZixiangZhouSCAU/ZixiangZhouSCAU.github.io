/* ============================================================
   Zixiang Zhou Owner Console — Shared Runtime & Overview Panel
   ============================================================ */
(function () {
  "use strict";

  var OWNER = "ZixiangZhouSCAU";
  var REPO = "ZixiangZhouSCAU.github.io";
  var BRANCH = "main";
  var TOKEN_KEY = "zz_studio_gh_token";
  var OWNER_ERROR_MSG = "仅限站长 ZixiangZhouSCAU 本人登录";

  var ALL_VIEW_IDS = [
    "panel-overview",
    "editor-main",
    "analytics-view",
    "panel-site",
    "notes-view",
    "panel-cocreate",
    "panel-data",
    "panel-media",
    "keys-view"
  ];

  var TAB_VIEW_MAP = {
    overview: "panel-overview",
    editor: "editor-main",
    site: "panel-site",
    notes: "notes-view",
    cocreate: "panel-cocreate",
    data: "panel-data",
    media: "panel-media",
    keys: "keys-view"
  };

  var VALID_TABS = ["overview", "editor", "site", "notes", "cocreate", "data", "media", "keys"];

  var tabListeners = {};
  var activeTab = "";
  var editorDirtyWasVisible = false;
  var verifiedTokenCache = "";
  var toastTimer = null;

  var overviewState = {
    loading: false,
    loaded: false,
    commits: [],
    prs: [],
    questions: [],
    pendingSubtab: "prs",
    error: ""
  };

  function $(id) {
    return document.getElementById(id);
  }

  function showEl(el) {
    if (!el) return;
    el.hidden = false;
    el.classList.remove("is-hidden");
  }

  function hideEl(el) {
    if (!el) return;
    el.hidden = true;
    el.classList.add("is-hidden");
  }

  function isVisible(el) {
    return !!(el && !el.hidden && !el.classList.contains("is-hidden"));
  }

  /* ---------- Token & Base64 Helpers ---------- */
  function getToken() {
    try {
      return (localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || "").trim();
    } catch (e) {
      return "";
    }
  }

  function clearToken() {
    verifiedTokenCache = "";
    try {
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
    } catch (e) {}
  }

  function b64EncodeUtf8(str) {
    var bytes = new TextEncoder().encode(String(str == null ? "" : str));
    var binary = "";
    var chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function b64DecodeUtf8(b64) {
    var clean = String(b64 || "").replace(/\s+/g, "");
    if (!clean) return "";
    var binary = atob(clean);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder("utf-8").decode(bytes);
  }

  function encodeRepoPath(path) {
    return String(path || "")
      .replace(/^\/+/, "")
      .split("/")
      .map(function (seg) {
        return encodeURIComponent(seg);
      })
      .join("/");
  }

  /* ---------- HTML Escaping & Toast ---------- */
  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function toast(msg, isError) {
    var el = $("toast");
    if (!el) return;
    el.textContent = String(msg == null ? "" : msg);
    el.classList.toggle("is-error", !!isError);
    el.classList.toggle("studio-toast--error", !!isError);
    showEl(el);
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      hideEl(el);
    }, isError ? 4800 : 3200);
  }

  /* ---------- GitHub API Wrapper ---------- */
  function formatGhError(status, data, res) {
    var rawMsg = data && data.message ? String(data.message) : "";
    if (status === 401) {
      return "GitHub 令牌无效或已过期，请重新登录";
    }
    if (status === 403) {
      var remaining = res && res.headers ? res.headers.get("X-RateLimit-Remaining") : null;
      if (remaining === "0" || /rate limit/i.test(rawMsg)) {
        return "GitHub API 请求频率超限，请稍后再试";
      }
      return "权限不足，请检查令牌是否拥有目标仓库读写权限";
    }
    if (status === 404) {
      return "目标文件或接口不存在，或当前令牌无权访问";
    }
    if (status === 409) {
      return "文件版本已变更产生冲突，请刷新后重试";
    }
    if (status === 422) {
      return "请求参数校验失败" + (rawMsg ? "：" + rawMsg : "");
    }
    return "GitHub 请求失败 " + status + (rawMsg ? "：" + rawMsg : "");
  }

  function ghFetch(path, options) {
    var opts = options ? Object.assign({}, options) : {};
    var token = (opts.token || getToken() || "").trim();
    delete opts.token;

    if (!token) {
      return Promise.reject(new Error("未检测到 GitHub 登录令牌，请先登录"));
    }

    var headers = Object.assign(
      {
        Accept: "application/vnd.github+json",
        Authorization: "Bearer " + token,
        "X-GitHub-Api-Version": "2022-11-28"
      },
      opts.headers || {}
    );

    if (opts.body && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json; charset=utf-8";
    }

    opts.headers = headers;

    var url = /^https?:\/\//i.test(path)
      ? path
      : "https://api.github.com" + (path.charAt(0) === "/" ? path : "/" + path);

    return fetch(url, opts)
      .catch(function () {
        throw new Error("网络连接失败，请检查网络后重试");
      })
      .then(function (res) {
        if (res.status === 204) {
          return {};
        }
        return res
          .json()
          .catch(function () {
            return {};
          })
          .then(function (data) {
            if (!res.ok) {
              throw new Error(formatGhError(res.status, data, res));
            }
            return data;
          });
      });
  }

  function getFile(path) {
    var cleanPath = String(path || "").replace(/^\/+/, "");
    return ghFetch(
      "/repos/" + OWNER + "/" + REPO + "/contents/" + encodeRepoPath(cleanPath) + "?ref=" + encodeURIComponent(BRANCH)
    ).then(function (data) {
      return {
        content: b64DecodeUtf8(data.content || ""),
        sha: data.sha || "",
        path: data.path || cleanPath
      };
    });
  }

  function putFile(path, content, message, sha) {
    var cleanPath = String(path || "").replace(/^\/+/, "");
    var payload = {
      message: message || "docs: 更新 " + cleanPath,
      content: b64EncodeUtf8(content),
      branch: BRANCH
    };
    if (sha) {
      payload.sha = sha;
    }
    return ghFetch("/repos/" + OWNER + "/" + REPO + "/contents/" + encodeRepoPath(cleanPath), {
      method: "PUT",
      body: JSON.stringify(payload)
    }).then(function (res) {
      return {
        sha: (res && res.content && res.content.sha) || ""
      };
    });
  }

  function putBinaryFile(path, base64Content, message, sha) {
    var cleanPath = String(path || "").replace(/^\/+/, "");
    var cleanBase64 = String(base64Content || "")
      .replace(/^data:[^;]+;base64,/i, "")
      .replace(/\s+/g, "");
    var payload = {
      message: message || "assets: 上传 " + cleanPath,
      content: cleanBase64,
      branch: BRANCH
    };
    if (sha) {
      payload.sha = sha;
    }
    return ghFetch("/repos/" + OWNER + "/" + REPO + "/contents/" + encodeRepoPath(cleanPath), {
      method: "PUT",
      body: JSON.stringify(payload)
    }).then(function (res) {
      return {
        sha: (res && res.content && res.content.sha) || ""
      };
    });
  }

  function deleteFile(path, message, sha) {
    var cleanPath = String(path || "").replace(/^\/+/, "");
    var payload = {
      message: message || "chore: 删除 " + cleanPath,
      sha: sha,
      branch: BRANCH
    };
    return ghFetch("/repos/" + OWNER + "/" + REPO + "/contents/" + encodeRepoPath(cleanPath), {
      method: "DELETE",
      body: JSON.stringify(payload)
    }).then(function () {
      return undefined;
    });
  }

  /* ---------- Strict Owner-Only Auth ---------- */
  function verifyOwnerOnly(token) {
    var tk = String(token != null ? token : getToken()).trim();
    if (!tk) {
      return Promise.reject(new Error(OWNER_ERROR_MSG));
    }

    return Promise.all([
      ghFetch("/user", { token: tk }),
      ghFetch("/repos/" + OWNER + "/" + REPO, { token: tk })
    ]).then(function (results) {
      var user = results[0];
      var repo = results[1];
      var login = user && user.login ? String(user.login).toLowerCase() : "";
      var canPush = !!(repo && repo.permissions && repo.permissions.push === true);

      if (login !== OWNER.toLowerCase() || !canPush) {
        throw new Error(OWNER_ERROR_MSG);
      }

      verifiedTokenCache = tk;
      return { user: user, repo: repo };
    });
  }

  /* ---------- Tab Manager ---------- */
  function normalizeTabName(tabName) {
    var t = String(tabName || "").trim().toLowerCase();
    if (t === "analytics") return "overview";
    if (VALID_TABS.indexOf(t) >= 0) return t;
    return "overview";
  }

  function onTab(tabName, fn) {
    if (typeof fn !== "function") return;
    var key = normalizeTabName(tabName);
    if (!tabListeners[key]) tabListeners[key] = [];
    tabListeners[key].push(fn);
  }

  function toggleEditorControls(isEditor) {
    var dirtyEl = $("dirty-badge");
    var controls = [
      $("sidebar-toggle-btn"),
      $("current-filepath"),
      $("commit-msg"),
      $("save-btn"),
      document.querySelector(".view-switch")
    ];

    if (isEditor) {
      controls.forEach(function (el) {
        if (el) showEl(el);
      });
      if (dirtyEl && editorDirtyWasVisible) {
        showEl(dirtyEl);
      }
    } else {
      if (dirtyEl && isVisible(dirtyEl)) {
        editorDirtyWasVisible = true;
      }
      controls.forEach(function (el) {
        if (el) hideEl(el);
      });
      if (dirtyEl) hideEl(dirtyEl);
    }
  }

  function switchTab(tabName) {
    if (!isVisible($("studio-view"))) return;
    var targetTab = normalizeTabName(tabName);

    if (activeTab === "editor" && targetTab !== "editor") {
      editorDirtyWasVisible = isVisible($("dirty-badge"));
    }

    activeTab = targetTab;

    var navBtns = document.querySelectorAll(".app-nav-btn[data-app-tab]");
    Array.prototype.forEach.call(navBtns, function (btn) {
      var btnTab = btn.getAttribute("data-app-tab");
      var matched = normalizeTabName(btnTab) === targetTab;
      btn.classList.toggle("is-active", matched);
    });

    ALL_VIEW_IDS.forEach(function (id) {
      hideEl($(id));
    });

    var targetViewId = TAB_VIEW_MAP[targetTab];
    var targetEl = $(targetViewId);
    if (!targetEl && targetTab === "overview") {
      targetEl = $("analytics-view");
    }
    showEl(targetEl);

    toggleEditorControls(targetTab === "editor");

    var fns = tabListeners[targetTab] || [];
    fns.forEach(function (fn) {
      try {
        fn(targetTab);
      } catch (err) {
        if (window.console && console.error) {
          console.error("[ADMIN_CONSOLE] onTab error:", err);
        }
      }
    });
  }

  /* ---------- Overview Dashboard Renderer ---------- */
  function readSiteMetrics() {
    var counts = window.CONSOLE_SITE_COUNTS || {};
    var analyticsCfg = window.SITE_ANALYTICS_CONFIG || {};
    var book = window.LMX_BOOK_DATA || {};

    var articleCount = typeof counts.articleCount === "number"
      ? counts.articleCount
      : (typeof counts.articles === "number"
        ? counts.articles
        : (typeof analyticsCfg.articleCount === "number" ? analyticsCfg.articleCount : 0));

    var chapters = [];
    if (Array.isArray(book.parts)) {
      book.parts.forEach(function (part) {
        if (Array.isArray(part.chapters)) {
          part.chapters.forEach(function (ch) {
            chapters.push(ch);
          });
        }
      });
    }

    var totalChapters = chapters.length ||
      (typeof counts.chapterCount === "number" ? counts.chapterCount : (analyticsCfg.chapterCount || 0));
    var doneChapters = chapters.filter(function (ch) {
      return ch.status === "done";
    }).length;
    var completionRate = totalChapters > 0 ? Math.round((doneChapters / totalChapters) * 100) : 0;

    var friendsCount = typeof counts.friendsCount === "number"
      ? counts.friendsCount
      : (typeof counts.friends === "number" ? counts.friends : 0);
    var stackCount = typeof counts.stackCount === "number"
      ? counts.stackCount
      : (typeof counts.usesCount === "number"
        ? counts.usesCount
        : (typeof counts.uses === "number" ? counts.uses : (typeof counts.stack === "number" ? counts.stack : 0)));
    var albumsCount = typeof counts.albumsCount === "number"
      ? counts.albumsCount
      : (typeof counts.albums === "number" ? counts.albums : 0);
    var dataTotal = friendsCount + stackCount + albumsCount;

    var longmenxiaLocked = Boolean(counts.longmenxiaLocked);

    return {
      articleCount: articleCount,
      totalChapters: totalChapters,
      doneChapters: doneChapters,
      completionRate: completionRate,
      friendsCount: friendsCount,
      stackCount: stackCount,
      albumsCount: albumsCount,
      dataTotal: dataTotal,
      longmenxiaLocked: longmenxiaLocked
    };
  }

  function formatShortDate(iso) {
    if (!iso) return "";
    return String(iso).slice(0, 10);
  }

  function openAnalyticsFromOverview() {
    var analyticsEl = $("analytics-view");
    var overviewEl = $("panel-overview");
    if (!analyticsEl) {
      toast("当前页面未挂载访客统计面板", true);
      return;
    }

    if (isVisible(analyticsEl)) {
      hideEl(analyticsEl);
      showEl(overviewEl);
      return;
    }

    hideEl(overviewEl);
    showEl(analyticsEl);

    var actionsWrap = analyticsEl.querySelector(".analytics-head-actions");
    if (actionsWrap && !$("con-back-overview-btn")) {
      var backBtn = document.createElement("button");
      backBtn.type = "button";
      backBtn.id = "con-back-overview-btn";
      backBtn.className = "con-btn";
      backBtn.textContent = "返回总览";
      backBtn.addEventListener("click", function () {
        switchTab("overview");
      });
      actionsWrap.insertBefore(backBtn, actionsWrap.firstChild);
    }

    var refreshBtn = $("analytics-refresh-btn");
    if (refreshBtn && !analyticsEl.getAttribute("data-con-refreshed")) {
      analyticsEl.setAttribute("data-con-refreshed", "1");
      refreshBtn.click();
    }
  }

  function renderOverviewPanel() {
    var host = $("panel-overview");
    if (!host) return;

    var m = readSiteMetrics();
    var prVal = overviewState.loading && !overviewState.loaded ? "--" : String(overviewState.prs.length);
    var qVal = overviewState.loading && !overviewState.loaded ? "--" : String(overviewState.questions.length);

    var lockBadge = m.longmenxiaLocked
      ? '<span class="con-badge con-badge--amber">已锁定</span>'
      : '<span class="con-badge con-badge--green">已公开</span>';

    var commitsHtml = "";
    if (overviewState.loading && !overviewState.commits.length) {
      commitsHtml = '<div class="con-empty">正在加载最近提交记录...</div>';
    } else if (!overviewState.commits.length) {
      commitsHtml = '<div class="con-empty">' + escapeHtml(overviewState.error || "暂无提交记录") + "</div>";
    } else {
      commitsHtml = '<ul class="con-feed">' +
        overviewState.commits.map(function (c) {
          var rawMsg = (c.commit && c.commit.message) ? c.commit.message.split("\n")[0].trim() : "未命名提交";
          var dateStr = formatShortDate(c.commit && c.commit.author && c.commit.author.date);
          var sha = String(c.sha || "").slice(0, 7);
          var href = c.html_url || "#";
          return (
            '<li class="con-feed-item">' +
              '<div class="con-feed-item__main">' +
                '<a class="con-feed-item__title" href="' + escapeHtml(href) + '" target="_blank" rel="noopener">' + escapeHtml(rawMsg) + "</a>" +
              "</div>" +
              '<span class="con-feed-item__meta">' + escapeHtml(dateStr) + ' · <code class="con-mono">' + escapeHtml(sha) + "</code></span>" +
            "</li>"
          );
        }).join("") +
        "</ul>";
    }

    var pendingHtml = "";
    if (overviewState.pendingSubtab === "prs") {
      if (overviewState.loading && !overviewState.loaded) {
        pendingHtml = '<div class="con-empty">正在拉取待审共创 PR...</div>';
      } else if (!overviewState.prs.length) {
        pendingHtml = '<div class="con-empty">当前没有待审核的共创 PR</div>';
      } else {
        pendingHtml = '<ul class="con-feed">' +
          overviewState.prs.slice(0, 6).map(function (pr) {
            var author = pr.user && pr.user.login ? pr.user.login : "贡献者";
            var dateStr = formatShortDate(pr.created_at);
            return (
              '<li class="con-feed-item">' +
                '<div class="con-feed-item__main">' +
                  '<a class="con-feed-item__title" href="' + escapeHtml(pr.html_url || "#") + '" target="_blank" rel="noopener">#' +
                    escapeHtml(pr.number) + " " + escapeHtml(pr.title || "") +
                  "</a>" +
                "</div>" +
                '<span class="con-feed-item__meta">' + escapeHtml(author) + " · " + escapeHtml(dateStr) + "</span>" +
              "</li>"
            );
          }).join("") +
          "</ul>";
      }
    } else {
      if (overviewState.loading && !overviewState.loaded) {
        pendingHtml = '<div class="con-empty">正在拉取待解答便签...</div>';
      } else if (!overviewState.questions.length) {
        pendingHtml = '<div class="con-empty">当前没有待解答的读者便签</div>';
      } else {
        pendingHtml = '<ul class="con-feed">' +
          overviewState.questions.slice(0, 6).map(function (it) {
            var dateStr = formatShortDate(it.created_at);
            return (
              '<li class="con-feed-item">' +
                '<div class="con-feed-item__main">' +
                  '<a class="con-feed-item__title" href="' + escapeHtml(it.html_url || "#") + '" target="_blank" rel="noopener">#' +
                    escapeHtml(it.number) + " " + escapeHtml(it.title || "") +
                  "</a>" +
                "</div>" +
                '<span class="con-feed-item__meta">' + escapeHtml(dateStr) + "</span>" +
              "</li>"
            );
          }).join("") +
          "</ul>";
      }
    }

    host.innerHTML =
      '<div class="con-stack">' +
        '<div class="con-head">' +
          "<div>" +
            '<h2 class="con-head__title">站点总览</h2>' +
            '<p class="con-head__sub">统一查看全站内容规模、待处理共创与便签以及近期仓库动态</p>' +
          "</div>" +
          '<div class="con-head__actions">' +
            '<button type="button" class="con-btn" id="con-overview-refresh-btn">' +
              (overviewState.loading ? "刷新中..." : "刷新数据") +
            "</button>" +
          "</div>" +
        "</div>" +

        '<section class="con-kpi-grid" aria-label="核心指标">' +
          '<button type="button" class="con-kpi-card con-kpi-card--clickable" data-con-jump="editor">' +
            '<div class="con-kpi-label"><span>博客文章数</span></div>' +
            '<div class="con-kpi-value">' + escapeHtml(m.articleCount) + "</div>" +
            '<div class="con-kpi-meta">点击进入写作编辑</div>' +
          "</button>" +

          '<button type="button" class="con-kpi-card con-kpi-card--clickable" data-con-jump="editor">' +
            '<div class="con-kpi-label"><span>《龙门下》章节</span><span class="con-badge con-badge--blue">' + escapeHtml(m.completionRate) + '%</span></div>' +
            '<div class="con-kpi-value">' + escapeHtml(m.totalChapters) + "</div>" +
            '<div class="con-kpi-meta">已定稿 ' + escapeHtml(m.doneChapters) + " 章 · 完成率 " + escapeHtml(m.completionRate) + "%</div>" +
          "</button>" +

          '<button type="button" class="con-kpi-card con-kpi-card--clickable" data-con-jump="cocreate">' +
            '<div class="con-kpi-label"><span>待审共创 PR 数</span></div>' +
            '<div class="con-kpi-value">' + escapeHtml(prVal) + "</div>" +
            '<div class="con-kpi-meta">来自仓库开放合并请求</div>' +
          "</button>" +

          '<button type="button" class="con-kpi-card con-kpi-card--clickable" data-con-jump="notes">' +
            '<div class="con-kpi-label"><span>待解答便签数</span></div>' +
            '<div class="con-kpi-value">' + escapeHtml(qVal) + "</div>" +
            '<div class="con-kpi-meta">读者提问墙未关闭议题</div>' +
          "</button>" +

          '<button type="button" class="con-kpi-card con-kpi-card--clickable" data-con-jump="data">' +
            '<div class="con-kpi-label"><span>全站数据条目数</span></div>' +
            '<div class="con-kpi-value">' + escapeHtml(m.dataTotal) + "</div>" +
            '<div class="con-kpi-meta">友链 ' + escapeHtml(m.friendsCount) + " · 技术栈 " + escapeHtml(m.stackCount) + " · 相册 " + escapeHtml(m.albumsCount) + "</div>" +
          "</button>" +

          '<button type="button" class="con-kpi-card con-kpi-card--clickable" data-con-jump="site">' +
            '<div class="con-kpi-label"><span>《龙门下》公开状态</span>' + lockBadge + "</div>" +
            '<div class="con-kpi-value">' + (m.longmenxiaLocked ? "未公开" : "公开访问") + "</div>" +
            '<div class="con-kpi-meta">点击前往站点开关调整</div>' +
          "</button>" +
        "</section>" +

        '<section class="con-card">' +
          '<div class="con-card__head">' +
            '<h3 class="con-card__title">快捷操作</h3>' +
          "</div>" +
          '<div class="con-actions-row">' +
            '<button type="button" class="con-btn con-btn--primary" id="con-qa-new">新建文章或章节</button>' +
            '<button type="button" class="con-btn" data-con-jump="cocreate">去审共创 PR</button>' +
            '<button type="button" class="con-btn" data-con-jump="notes">管理便签</button>' +
            '<button type="button" class="con-btn" data-con-jump="site">站点开关</button>' +
            '<button type="button" class="con-btn" data-con-jump="media">上传图片</button>' +
            '<button type="button" class="con-btn" id="con-qa-analytics">查看访客统计</button>' +
          "</div>" +
        "</section>" +

        '<div class="con-grid-2">' +
          '<section class="con-card">' +
            '<div class="con-card__head">' +
              '<h3 class="con-card__title">最近 8 次提交</h3>' +
              '<a class="con-link" href="https://github.com/' + OWNER + "/" + REPO + '/commits/' + BRANCH + '" target="_blank" rel="noopener">查看全部</a>' +
            "</div>" +
            commitsHtml +
          "</section>" +

          '<section class="con-card">' +
            '<div class="con-card__head">' +
              '<div class="con-subtabs" role="tablist">' +
                '<button type="button" class="con-subtab' + (overviewState.pendingSubtab === "prs" ? " is-active" : "") + '" data-con-ov-tab="prs">待审 PR <span class="con-badge">' + escapeHtml(prVal) + "</span></button>" +
                '<button type="button" class="con-subtab' + (overviewState.pendingSubtab === "questions" ? " is-active" : "") + '" data-con-ov-tab="questions">待解答便签 <span class="con-badge">' + escapeHtml(qVal) + "</span></button>" +
              "</div>" +
              '<button type="button" class="con-btn con-btn--sm" data-con-jump="' + (overviewState.pendingSubtab === "prs" ? "cocreate" : "notes") + '">' +
                (overviewState.pendingSubtab === "prs" ? "前往审核" : "前往管理") +
              "</button>" +
            "</div>" +
            pendingHtml +
          "</section>" +
        "</div>" +
      "</div>";

    bindOverviewEvents(host);
  }

  function bindOverviewEvents(host) {
    var refreshBtn = $("con-overview-refresh-btn");
    if (refreshBtn) {
      refreshBtn.disabled = overviewState.loading;
      refreshBtn.addEventListener("click", function () {
        loadOverviewData();
      });
    }

    var qaNew = $("con-qa-new");
    if (qaNew) {
      qaNew.addEventListener("click", function () {
        switchTab("editor");
        var newBtn = $("new-file-btn");
        if (newBtn) newBtn.click();
      });
    }

    var qaAnalytics = $("con-qa-analytics");
    if (qaAnalytics) {
      qaAnalytics.addEventListener("click", openAnalyticsFromOverview);
    }

    Array.prototype.forEach.call(host.querySelectorAll("[data-con-jump]"), function (el) {
      el.addEventListener("click", function () {
        var target = el.getAttribute("data-con-jump");
        if (target) switchTab(target);
      });
    });

    Array.prototype.forEach.call(host.querySelectorAll("[data-con-ov-tab]"), function (el) {
      el.addEventListener("click", function () {
        overviewState.pendingSubtab = el.getAttribute("data-con-ov-tab") || "prs";
        renderOverviewPanel();
      });
    });
  }

  function loadOverviewData() {
    var host = $("panel-overview");
    if (!host) return;
    if (!getToken()) {
      renderOverviewPanel();
      return;
    }

    overviewState.loading = true;
    overviewState.error = "";
    renderOverviewPanel();

    var repoPrefix = "/repos/" + OWNER + "/" + REPO;
    Promise.all([
      ghFetch(repoPrefix + "/commits?per_page=8"),
      ghFetch(repoPrefix + "/pulls?state=open&per_page=30"),
      ghFetch(repoPrefix + "/issues?labels=reader-question&state=open&per_page=100")
    ])
      .then(function (results) {
        overviewState.commits = Array.isArray(results[0]) ? results[0] : [];
        overviewState.prs = Array.isArray(results[1]) ? results[1] : [];
        overviewState.questions = (Array.isArray(results[2]) ? results[2] : []).filter(function (it) {
          if (it.pull_request) return false;
          var labels = Array.isArray(it.labels) ? it.labels : [];
          return !labels.some(function (l) {
            return (typeof l === "string" ? l : l.name) === "hidden";
          });
        });
        overviewState.loaded = true;
      })
      .catch(function (err) {
        overviewState.error = err && err.message ? err.message : "加载数据失败";
        toast(overviewState.error, true);
      })
      .finally(function () {
        overviewState.loading = false;
        renderOverviewPanel();
      });
  }

  /* ---------- Global Navigation & Lifecycle Hooks ---------- */
  onTab("overview", function () {
    renderOverviewPanel();
    if (getToken() && !overviewState.loading) {
      loadOverviewData();
    }
  });

  // Bubble-phase delegation runs after legacy element-level listeners on .app-nav-btn
  document.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest(".app-nav-btn[data-app-tab]") : null;
    if (!btn) return;
    var tab = btn.getAttribute("data-app-tab");
    if (tab) {
      switchTab(tab);
    }
  });

  function initConsole() {
    document.addEventListener("studio-ready", function () {
      switchTab(location.hash.slice(1));
    });
  }

  /* ---------- Public API Export ---------- */
  window.ADMIN_CONSOLE = {
    OWNER: OWNER,
    REPO: REPO,
    BRANCH: BRANCH,
    TOKEN_KEY: TOKEN_KEY,
    getToken: getToken,
    b64EncodeUtf8: b64EncodeUtf8,
    b64DecodeUtf8: b64DecodeUtf8,
    ghFetch: ghFetch,
    getFile: getFile,
    putFile: putFile,
    putBinaryFile: putBinaryFile,
    deleteFile: deleteFile,
    verifyOwnerOnly: verifyOwnerOnly,
    toast: toast,
    escapeHtml: escapeHtml,
    onTab: onTab,
    switchTab: switchTab,
    refreshOverview: loadOverviewData,
    currentTab: function () {
      return activeTab;
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initConsole);
  } else {
    initConsole();
  }
})();
