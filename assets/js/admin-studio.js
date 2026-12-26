/* ============================================================
   Zixiang Zhou Studio (/admin/)
   SiYuan-style WYSIWYG Markdown CMS + Hierarchical Outline
   ============================================================ */
(function () {
  "use strict";

  var OWNER = "ZixiangZhouSCAU";
  var REPO = "ZixiangZhouSCAU.github.io";
  var BRANCH = "main";
  var TOKEN_KEY = "zz_studio_gh_token";

  var state = {
    token: "",
    user: null,
    folder: "_longmenxia",
    sidebarMode: "tree", // "tree" | "outline"
    editMode: "wysiwyg", // "wysiwyg" | "source"
    files: [],
    titleCache: {},
    collapsedParts: {},
    currentPath: "",
    currentSha: "",
    originalContent: "",
    frontmatter: "",
    currentHeadings: [],
    isNewFile: false,
    isDirty: false,
    vditor: null,
    vditorReady: false,
    pendingBody: null,
    suppressInput: false
  };

  /* ---------- DOM Helpers ---------- */
  function $(id) { return document.getElementById(id); }

  var els = {
    loginView: $("login-view"),
    studioView: $("studio-view"),
    loginForm: $("login-form"),
    tokenInput: $("gh-token"),
    toggleTokenVis: $("toggle-token-vis"),
    rememberToken: $("remember-token"),
    loginError: $("login-error"),
    loginBtn: $("login-btn"),
    loginThemeBtn: $("login-theme-btn"),
    studioThemeBtn: $("studio-theme-btn"),
    logoutBtn: $("logout-btn"),
    sidebarToggleBtn: $("sidebar-toggle-btn"),
    sidebar: $("studio-sidebar"),
    fileList: $("file-list"),
    outlineList: $("outline-list"),
    fileSearch: $("file-search"),
    refreshBtn: $("refresh-btn"),
    newFileBtn: $("new-file-btn"),
    userBadge: $("user-badge"),
    currentFilepath: $("current-filepath"),
    dirtyBadge: $("dirty-badge"),
    commitMsg: $("commit-msg"),
    saveBtn: $("save-btn"),
    deleteFileBtn: $("delete-file-btn"),
    workspace: $("studio-workspace"),
    docMetaBar: $("doc-meta-bar"),
    docTitleInput: $("doc-title-input"),
    wysiwygPane: $("wysiwyg-pane"),
    wysiwygEmpty: $("wysiwyg-empty"),
    vditorHost: $("vditor-editor"),
    sourcePane: $("source-pane"),
    editor: $("md-editor"),
    wordCount: $("word-count"),
    newModal: $("new-modal"),
    newFileForm: $("new-file-form"),
    newFolder: $("new-folder"),
    newTitle: $("new-title"),
    newSlug: $("new-slug"),
    modalClose: $("modal-close"),
    modalCancel: $("modal-cancel"),
    toast: $("toast"),
    editorMain: $("editor-main"),
    analyticsView: $("analytics-view"),
    analyticsRefreshBtn: $("analytics-refresh-btn"),
    analyticsConfigToggle: $("analytics-config-toggle"),
    umamiConfigCard: $("umami-config-card"),
    umamiConfigForm: $("umami-config-form"),
    umamiWebsiteId: $("umami-website-id"),
    umamiShareUrl: $("umami-share-url"),
    umamiSaveBtn: $("umami-save-btn"),
    umamiSetupCta: $("umami-setup-cta"),
    umamiEmbedEmpty: $("umami-embed-empty"),
    umamiIframeWrap: $("umami-iframe-wrap"),
    umamiIframe: $("umami-iframe"),
    umamiOpenExt: $("umami-open-ext"),
    kpiDepth: $("kpi-depth"),
    kpiContent: $("kpi-content"),
    kpiContentSub: $("kpi-content-sub"),
    bookProgressPct: $("book-progress-pct"),
    barDone: $("bar-done"),
    barWip: $("bar-wip"),
    bookProgressLegend: $("book-progress-legend"),
    partProgressList: $("part-progress-list"),
    ghTrafficSummary: $("gh-traffic-summary"),
    ghTrafficChart: $("gh-traffic-chart"),
    commitFeed: $("commit-feed")
  };

  /* ---------- UTF-8 Safe Base64 ---------- */
  function utf8ToBase64(str) {
    var bytes = new TextEncoder().encode(str);
    var binary = "";
    var chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function base64ToUtf8(b64) {
    var binary = atob((b64 || "").replace(/\s/g, ""));
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder("utf-8").decode(bytes);
  }

  function arrayBufferToBase64(buffer) {
    var bytes = new Uint8Array(buffer);
    var binary = "";
    var chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  /* ---------- UI Helpers ---------- */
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

  var toastTimer = null;
  function showToast(msg, isError) {
    els.toast.innerHTML = msg;
    els.toast.classList.toggle("is-error", !!isError);
    showEl(els.toast);
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      hideEl(els.toast);
    }, isError ? 5200 : 3400);
  }

  function isDarkTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  function applyVditorTheme() {
    if (state.vditor && state.vditorReady) {
      var dark = isDarkTheme();
      state.vditor.setTheme(dark ? "dark" : "classic", dark ? "dark" : "light");
    }
  }

  function toggleTheme() {
    var cur = document.documentElement.getAttribute("data-theme") || "light";
    var next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("site-theme", next); } catch (e) {}
    applyVditorTheme();
  }

  function isYamlFile(path) {
    return /\.(yml|yaml)$/i.test(path || "");
  }

  /* ---------- Frontmatter Helpers ---------- */
  function splitFrontmatter(raw) {
    var normalized = (raw || "").replace(/\r\n/g, "\n");
    if (normalized.indexOf("---\n") !== 0) {
      return { frontmatter: "", body: normalized };
    }
    var end = normalized.indexOf("\n---", 4);
    if (end === -1) {
      return { frontmatter: "", body: normalized };
    }
    var fmEnd = end + 4;
    if (normalized.charAt(fmEnd) === "\n") fmEnd += 1;
    var fm = normalized.slice(0, end + 4);
    var body = normalized.slice(fmEnd).replace(/^\n+/, "");
    return { frontmatter: fm, body: body };
  }

  function extractTitleFromMd(text) {
    var m = (text || "").match(/^title:\s*["']?(.+?)["']?\s*$/m);
    if (m && m[1]) return m[1].trim();
    var h = (text || "").match(/^#\s+(.+)$/m);
    return h ? h[1].trim() : "";
  }

  function updateTitleInFrontmatter(fm, newTitle) {
    if (!fm) return fm;
    var clean = (newTitle || "").replace(/"/g, '\\"').trim();
    if (!clean) return fm;
    if (/^title:\s*.*$/m.test(fm)) {
      return fm.replace(/^title:\s*.*$/m, 'title: "' + clean + '"');
    }
    return fm.replace(/^---\n/, '---\ntitle: "' + clean + '"\n');
  }

  function getCurrentBodyMarkdown() {
    if (!state.currentPath) return "";
    if (isYamlFile(state.currentPath)) return els.editor.value || "";
    if (state.editMode === "source") {
      return splitFrontmatter(els.editor.value || "").body;
    }
    if (state.vditor && state.vditorReady) {
      return state.vditor.getValue();
    }
    return state.pendingBody != null ? state.pendingBody : splitFrontmatter(els.editor.value || "").body;
  }

  function getFullDocumentContent() {
    if (!state.currentPath) return "";
    if (isYamlFile(state.currentPath) || state.editMode === "source") {
      return els.editor.value || "";
    }
    var body = (state.vditor && state.vditorReady) ? state.vditor.getValue() : (state.pendingBody || "");
    body = body.replace(/\r\n/g, "\n").replace(/\n+$/, "") + "\n";
    if (state.frontmatter) {
      var fm = updateTitleInFrontmatter(state.frontmatter, els.docTitleInput.value);
      return fm + "\n\n" + body;
    }
    return body;
  }

  /* ---------- GitHub API Wrapper ---------- */
  function ghFetch(path, options) {
    var opts = options || {};
    opts.headers = Object.assign(
      {
        Accept: "application/vnd.github+json",
        Authorization: "Bearer " + state.token,
        "X-GitHub-Api-Version": "2022-11-28"
      },
      opts.headers || {}
    );
    return fetch("https://api.github.com" + path, opts).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) {
          var errMsg = (data && data.message) ? data.message : ("HTTP " + res.status);
          throw new Error(errMsg);
        }
        return data;
      });
    });
  }

  /* ---------- Auth ---------- */
  function getStoredToken() {
    try {
      return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || "";
    } catch (e) {
      return "";
    }
  }

  function storeToken(token, remember) {
    try {
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
      if (remember) localStorage.setItem(TOKEN_KEY, token);
      else sessionStorage.setItem(TOKEN_KEY, token);
    } catch (e) {}
  }

  function clearStoredToken() {
    try {
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
    } catch (e) {}
  }

  function verifyAndLogin(token, remember) {
    state.token = token.trim();
    els.loginBtn.disabled = true;
    els.loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 正在验证权限...';
    hideEl(els.loginError);

    Promise.all([
      ghFetch("/user"),
      ghFetch("/repos/" + OWNER + "/" + REPO)
    ])
      .then(function (results) {
        var user = results[0];
        var repo = results[1];
        if (!user.login || user.login.toLowerCase() !== OWNER.toLowerCase() || !user.id || !repo.owner || repo.owner.id !== user.id) throw new Error("仅限站主本人登录");
        if (!repo.permissions || !repo.permissions.push) {
          throw new Error("该令牌没有 " + OWNER + "/" + REPO + " 的写入权限（Contents: Read and write）。");
        }
        state.user = user;
        storeToken(state.token, remember);
        els.userBadge.innerHTML = '<i class="fab fa-github"></i> ' + user.login;
        hideEl(els.loginView);
        els.tokenInput.value = "";
        showEl(els.studioView);
        document.dispatchEvent(new Event("studio-ready"));
        loadFolder(state.folder);
      })
      .catch(function (err) {
        state.token = "";
        clearStoredToken();
        els.loginError.textContent = "验证失败：" + err.message;
        showEl(els.loginError);
      })
      .finally(function () {
        els.loginBtn.disabled = false;
        els.loginBtn.innerHTML = '<i class="fas fa-lock-open"></i> 验证身份并进入后台';
      });
  }

  /* ---------- Vditor WYSIWYG Initialization ---------- */
  function ensureVditor(initialBody) {
    state.pendingBody = initialBody;
    hideEl(els.wysiwygEmpty);
    showEl(els.vditorHost);

    if (state.vditor && state.vditorReady) {
      state.suppressInput = true;
      state.vditor.setValue(initialBody);
      state.suppressInput = false;
      updateWordCountAndOutline(initialBody);
      return;
    }

    if (state.vditor) {
      return;
    }

    if (typeof window.Vditor !== "function") {
      showToast("所见即所得编辑器加载失败，已自动切换为源码模式。", true);
      setEditMode("source");
      return;
    }

    var dark = isDarkTheme();
    state.vditor = new window.Vditor("vditor-editor", {
      mode: "wysiwyg",
      value: initialBody,
      height: "100%",
      minHeight: 420,
      theme: dark ? "dark" : "classic",
      icon: "ant",
      lang: "zh_CN",
      cache: { enable: false },
      placeholder: "在这里像思源笔记一样直接编辑渲染后的正文（支持直接粘贴截图上传）...",
      toolbarConfig: { pin: true },
      toolbar: [
        "headings", "bold", "italic", "strike", "|",
        "list", "ordered-list", "check", "|",
        "quote", "line", "code", "inline-code", "table", "link", "upload", "|",
        "undo", "redo"
      ],
      preview: {
        theme: { current: dark ? "dark" : "light" },
        markdown: { toc: true, mark: true, autoSpace: false }
      },
      upload: {
        accept: "image/*",
        handler: function (files) {
          if (!files || !files.length) return null;
          Array.prototype.forEach.call(files, function (file) {
            uploadImageFile(file);
          });
          return null;
        }
      },
      after: function () {
        state.vditorReady = true;
        if (state.pendingBody != null) {
          state.suppressInput = true;
          state.vditor.setValue(state.pendingBody);
          state.suppressInput = false;
          updateWordCountAndOutline(state.pendingBody);
        }
      },
      input: function (val) {
        if (state.suppressInput) return;
        setDirty(getFullDocumentContent() !== state.originalContent || state.isNewFile);
        updateWordCountAndOutline(val);
      }
    });
  }

  /* ---------- Heading Outline Extraction & Navigation ---------- */
  function parseHeadingsFromMd(md) {
    var lines = (md || "").replace(/\r\n/g, "\n").split("\n");
    var headings = [];
    var inFence = false;
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (/^\s*(`{3,}|~{3,})/.test(line)) {
        inFence = !inFence;
        continue;
      }
      if (inFence) continue;
      var m = line.match(/^(#{1,4})\s+(.+?)\s*#*\s*$/);
      if (m) {
        var cleanText = m[2]
          .replace(/\*\*(.+?)\*\*/g, "$1")
          .replace(/\*(.+?)\*/g, "$1")
          .replace(/`(.+?)`/g, "$1")
          .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
          .trim();
        headings.push({
          level: m[1].length,
          text: cleanText,
          line: i
        });
      }
    }
    return headings;
  }

  function scrollToHeading(index, heading) {
    if (state.editMode === "wysiwyg" && state.vditor && state.vditorReady) {
      var container = els.vditorHost.querySelector(".vditor-wysiwyg");
      if (container) {
        var nodes = container.querySelectorAll("h1, h2, h3, h4");
        var target = nodes[index];
        if (!target && heading) {
          for (var i = 0; i < nodes.length; i++) {
            if ((nodes[i].textContent || "").trim() === heading.text) {
              target = nodes[i];
              break;
            }
          }
        }
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "center" });
          target.classList.add("studio-heading-flash");
          setTimeout(function () {
            target.classList.remove("studio-heading-flash");
          }, 1200);
          return;
        }
      }
    }

    // Fallback: scroll source textarea to approximate line
    if (els.editor && heading) {
      var text = els.editor.value || "";
      var needle = heading.text;
      var pos = text.indexOf(needle);
      if (pos !== -1) {
        els.editor.focus();
        els.editor.setSelectionRange(pos, pos + needle.length);
        var before = text.slice(0, pos).split("\n").length;
        els.editor.scrollTop = Math.max(0, (before - 4) * 22);
      }
    }
  }

  function getChapterPrefixForPath(path) {
    var book = window.LMX_BOOK_DATA;
    if (!book || !Array.isArray(book.parts) || !path) return "";
    var slug = path.replace(/^_longmenxia\//, "").replace(/\.md$/i, "");
    for (var p = 0; p < book.parts.length; p++) {
      var chs = book.parts[p].chapters || [];
      for (var c = 0; c < chs.length; c++) {
        if (chs[c].slug === slug) {
          return (p + 1) + "." + (c + 1);
        }
      }
    }
    return "";
  }

  function numberHeadings(headings, basePrefix) {
    if (!headings || !headings.length) return [];
    var minLevel = headings.reduce(function (m, h) {
      return Math.min(m, h.level);
    }, 6);
    var counters = [0, 0, 0, 0, 0, 0];
    return headings.map(function (h) {
      var depth = Math.max(0, Math.min(4, h.level - minLevel));
      counters[depth] += 1;
      for (var d = depth + 1; d < counters.length; d++) {
        counters[d] = 0;
      }
      var parts = [];
      if (basePrefix) parts.push(basePrefix);
      for (var k = 0; k <= depth; k++) {
        parts.push(counters[k] || 1);
      }
      var cleanLabel = (h.text || "").replace(/^\d+(?:\.\d+)*\.?\s+/, "").trim() || h.text;
      return {
        level: h.level,
        text: h.text,
        label: cleanLabel,
        num: parts.join("."),
        line: h.line
      };
    });
  }

  function buildHeadingTreeList(headings, basePrefix) {
    var ul = document.createElement("ul");
    ul.className = "tree-headings";
    var numbered = numberHeadings(headings, basePrefix);
    numbered.forEach(function (h, idx) {
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tree-heading tree-heading--h" + h.level;
      btn.textContent = h.num + " " + h.label;
      btn.title = h.num + " " + h.label;
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        scrollToHeading(idx, h);
      });
      li.appendChild(btn);
      ul.appendChild(li);
    });
    return ul;
  }

  function renderOutlinePanel() {
    els.outlineList.innerHTML = "";
    if (!state.currentPath) {
      els.outlineList.innerHTML = '<li class="file-list__empty">打开任意 Markdown 文档后显示标题层级</li>';
      return;
    }
    if (isYamlFile(state.currentPath)) {
      els.outlineList.innerHTML = '<li class="file-list__empty">YAML 配置文件不含 Markdown 标题大纲</li>';
      return;
    }

    var basePrefix = getChapterPrefixForPath(state.currentPath);
    var docTitle = (els.docTitleInput && els.docTitleInput.value.trim()) || state.titleCache[state.currentPath] || state.currentPath;
    var headerLi = document.createElement("li");
    headerLi.className = "outline-doc-title";
    headerLi.innerHTML = '<i class="fas fa-book-open" aria-hidden="true"></i> <span></span>';
    headerLi.querySelector("span").textContent = (basePrefix ? basePrefix + " " : "") + docTitle;
    els.outlineList.appendChild(headerLi);

    if (!state.currentHeadings.length) {
      var emptyLi = document.createElement("li");
      emptyLi.className = "file-list__empty";
      emptyLi.textContent = "本文档暂无二级/三级标题（可使用 H2/H3 添加）";
      els.outlineList.appendChild(emptyLi);
      return;
    }

    var numbered = numberHeadings(state.currentHeadings, basePrefix);
    numbered.forEach(function (h, idx) {
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "outline-item outline-item--h" + h.level;

      var badge = document.createElement("span");
      badge.className = "outline-item__lvl";
      badge.textContent = h.num;

      var txt = document.createElement("span");
      txt.className = "outline-item__text";
      txt.textContent = h.label;

      btn.appendChild(badge);
      btn.appendChild(txt);
      btn.addEventListener("click", function () {
        scrollToHeading(idx, h);
      });
      li.appendChild(btn);
      els.outlineList.appendChild(li);
    });
  }

  function updateWordCountAndOutline(bodyMd) {
    var text = bodyMd || "";
    els.wordCount.textContent = text.replace(/\s+/g, "").length + " 字";
    var nextHeadings = isYamlFile(state.currentPath) ? [] : parseHeadingsFromMd(text);
    var prevSig = JSON.stringify(state.currentHeadings);
    var nextSig = JSON.stringify(nextHeadings);
    state.currentHeadings = nextHeadings;
    if (prevSig !== nextSig) {
      renderOutlinePanel();
      renderFileList();
    }
  }

  /* ---------- File Tree & Book Hierarchy ---------- */
  var DATA_LABELS = {
    "longmenxia.yml": "《龙门下》全书目录",
    "uses.yml": "装备与工具栈 (/uses)",
    "friends.yml": "友情链接 (/friends)",
    "albums.yml": "相册与足迹数据 (/album)",
    "navigation.yml": "顶部导航栏配置"
  };

  function hydrateTitles(files) {
    var pending = files.filter(function (f) {
      return !state.titleCache[f.path];
    });
    if (!pending.length) return;

    Promise.all(
      pending.map(function (f) {
        if (DATA_LABELS[f.name]) {
          state.titleCache[f.path] = DATA_LABELS[f.name];
          return Promise.resolve();
        }
        if (!/\.md$/i.test(f.name)) return Promise.resolve();
        return ghFetch("/repos/" + OWNER + "/" + REPO + "/contents/" + encodeURI(f.path) + "?ref=" + BRANCH)
          .then(function (data) {
            var text = base64ToUtf8(data.content || "");
            var title = extractTitleFromMd(text);
            if (title) state.titleCache[f.path] = title;
          })
          .catch(function () {});
      })
    ).then(function () {
      renderFileList();
    });
  }

  function loadFolder(folder) {
    state.folder = folder;
    els.fileList.innerHTML = '<li class="file-list__empty"><i class="fas fa-spinner fa-spin"></i> 加载中...</li>';

    ghFetch("/repos/" + OWNER + "/" + REPO + "/contents/" + folder + "?ref=" + BRANCH)
      .then(function (items) {
        if (!Array.isArray(items)) items = [];
        state.files = items
          .filter(function (f) {
            return f.type === "file" && /\.(md|yml|yaml)$/i.test(f.name);
          })
          .sort(function (a, b) {
            return folder === "_articles" ? b.name.localeCompare(a.name) : a.name.localeCompare(b.name);
          });
        renderFileList();
        hydrateTitles(state.files);
      })
      .catch(function (err) {
        els.fileList.innerHTML = '<li class="file-list__empty">加载失败：' + err.message + "</li>";
      });
  }

  function createFileItemNode(file, displayTitle, numPrefix) {
    var li = document.createElement("li");
    li.className = "tree-file-node";
    var isActive = file.path === state.currentPath;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "file-item" + (isActive ? " is-active" : "");

    var titleRow = document.createElement("span");
    titleRow.className = "file-item__title";
    if (numPrefix) {
      var numSpan = document.createElement("span");
      numSpan.className = "file-item__num";
      numSpan.textContent = numPrefix + " ";
      titleRow.appendChild(numSpan);
    }
    titleRow.appendChild(document.createTextNode(displayTitle || state.titleCache[file.path] || file.name));

    btn.appendChild(titleRow);
    btn.addEventListener("click", function () {
      openFile(file.path);
    });
    li.appendChild(btn);

    if (isActive && state.currentHeadings.length > 0 && !isYamlFile(file.path)) {
      li.appendChild(buildHeadingTreeList(state.currentHeadings, numPrefix));
    }

    return li;
  }

  function renderLongmenxiaTree(list, q) {
    var book = window.LMX_BOOK_DATA;
    if (!book || !Array.isArray(book.parts) || q) {
      list.forEach(function (file) {
        els.fileList.appendChild(createFileItemNode(file, state.titleCache[file.path] || file.name, ""));
      });
      return;
    }

    var bySlug = {};
    list.forEach(function (f) {
      var slug = f.name.replace(/\.md$/i, "");
      bySlug[slug] = f;
    });

    var used = {};
    book.parts.forEach(function (part, pIdx) {
      var partChapters = [];
      (part.chapters || []).forEach(function (ch, cIdx) {
        if (bySlug[ch.slug]) {
          partChapters.push({
            file: bySlug[ch.slug],
            title: state.titleCache[bySlug[ch.slug].path] || ch.title,
            num: (pIdx + 1) + "." + (cIdx + 1)
          });
          used[ch.slug] = true;
        }
      });
      if (!partChapters.length) return;

      var partLi = document.createElement("li");
      partLi.className = "tree-part";
      var isCollapsed = !!state.collapsedParts[part.id];

      var headBtn = document.createElement("button");
      headBtn.type = "button";
      headBtn.className = "tree-part__head" + (isCollapsed ? " is-collapsed" : "");
      headBtn.innerHTML =
        '<i class="fas fa-chevron-down tree-part__arrow" aria-hidden="true"></i>' +
        '<span class="tree-part__num">' + (pIdx + 1) + '</span>' +
        '<span class="tree-part__title"></span>';
      headBtn.querySelector(".tree-part__title").textContent = part.title;
      headBtn.addEventListener("click", function () {
        state.collapsedParts[part.id] = !state.collapsedParts[part.id];
        renderFileList();
      });
      partLi.appendChild(headBtn);

      if (!isCollapsed) {
        var chUl = document.createElement("ul");
        chUl.className = "tree-part__list";
        partChapters.forEach(function (item) {
          chUl.appendChild(createFileItemNode(item.file, item.title, item.num));
        });
        partLi.appendChild(chUl);
      }

      els.fileList.appendChild(partLi);
    });

    // Any files in _longmenxia/ not yet listed in longmenxia.yml
    var extras = list.filter(function (f) {
      return !used[f.name.replace(/\.md$/i, "")];
    });
    if (extras.length) {
      var extraLi = document.createElement("li");
      extraLi.className = "tree-part";
      var extraHead = document.createElement("div");
      extraHead.className = "tree-part__head tree-part__head--static";
      extraHead.textContent = "未归类草稿";
      extraLi.appendChild(extraHead);
      var extraUl = document.createElement("ul");
      extraUl.className = "tree-part__list";
      extras.forEach(function (f) {
        extraUl.appendChild(createFileItemNode(f, state.titleCache[f.path] || f.name, ""));
      });
      extraLi.appendChild(extraUl);
      els.fileList.appendChild(extraLi);
    }
  }

  function renderFileList() {
    var q = (els.fileSearch.value || "").trim().toLowerCase();
    var list = state.files.filter(function (f) {
      if (!q) return true;
      var t = (state.titleCache[f.path] || "").toLowerCase();
      return f.name.toLowerCase().indexOf(q) !== -1 || t.indexOf(q) !== -1;
    });

    if (!list.length) {
      els.fileList.innerHTML = '<li class="file-list__empty">没有匹配的文件</li>';
      return;
    }

    els.fileList.innerHTML = "";
    if (state.folder === "_longmenxia") {
      renderLongmenxiaTree(list, q);
      return;
    }

    list.forEach(function (file) {
      els.fileList.appendChild(createFileItemNode(file, state.titleCache[file.path] || file.name, ""));
    });
  }

  /* ---------- Edit Mode Switching (WYSIWYG <-> Source) ---------- */
  function syncViewButtons() {
    Array.prototype.forEach.call(document.querySelectorAll(".view-btn"), function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-view") === state.editMode);
    });
    els.workspace.setAttribute("data-mode", state.editMode);
  }

  function setEditMode(mode) {
    if (mode === state.editMode) return;
    if (isYamlFile(state.currentPath) && mode === "wysiwyg") {
      showToast("YAML 配置文件仅支持源码模式编辑。");
      return;
    }

    if (mode === "source") {
      // Sync WYSIWYG -> source textarea
      if (state.currentPath && !isYamlFile(state.currentPath)) {
        els.editor.value = getFullDocumentContent();
      }
      state.editMode = "source";
      hideEl(els.wysiwygPane);
      showEl(els.sourcePane);
    } else {
      // Sync source textarea -> WYSIWYG
      state.editMode = "wysiwyg";
      hideEl(els.sourcePane);
      showEl(els.wysiwygPane);
      if (state.currentPath && !isYamlFile(state.currentPath)) {
        var parts = splitFrontmatter(els.editor.value || "");
        state.frontmatter = parts.frontmatter;
        els.docTitleInput.value = extractTitleFromMd(parts.frontmatter) || state.titleCache[state.currentPath] || "";
        ensureVditor(parts.body);
      }
    }
    syncViewButtons();
  }

  /* ---------- Open File ---------- */
  function openFile(path) {
    if (state.isDirty && !confirm("当前文档有未保存的修改，确定放弃并切换文件吗？")) {
      return;
    }
    els.currentFilepath.textContent = "加载 " + path + "...";

    ghFetch("/repos/" + OWNER + "/" + REPO + "/contents/" + encodeURI(path) + "?ref=" + BRANCH)
      .then(function (data) {
        var text = base64ToUtf8(data.content || "");
        state.currentPath = data.path;
        state.currentSha = data.sha;
        state.originalContent = text;
        state.isNewFile = false;
        setDirty(false);

        els.currentFilepath.textContent = data.path;
        els.editor.value = text;
        els.commitMsg.value = "";
        els.saveBtn.disabled = false;
        els.deleteFileBtn.disabled = false;
        showEl(els.docMetaBar);

        if (isYamlFile(data.path)) {
          state.frontmatter = "";
          els.docTitleInput.value = DATA_LABELS[data.name] || data.name;
          els.docTitleInput.disabled = true;
          state.editMode = "source";
          hideEl(els.wysiwygPane);
          showEl(els.sourcePane);
          syncViewButtons();
          updateWordCountAndOutline(text);
        } else {
          var parts = splitFrontmatter(text);
          state.frontmatter = parts.frontmatter;
          els.docTitleInput.disabled = false;
          els.docTitleInput.value = extractTitleFromMd(parts.frontmatter) || state.titleCache[data.path] || "";
          if (state.editMode === "source") {
            hideEl(els.wysiwygPane);
            showEl(els.sourcePane);
          } else {
            hideEl(els.sourcePane);
            showEl(els.wysiwygPane);
            ensureVditor(parts.body);
          }
          syncViewButtons();
          updateWordCountAndOutline(parts.body);
        }

        renderFileList();
        renderOutlinePanel();
      })
      .catch(function (err) {
        showToast("读取文件失败：" + err.message, true);
      });
  }

  function setDirty(flag) {
    state.isDirty = flag;
    if (flag) showEl(els.dirtyBadge);
    else hideEl(els.dirtyBadge);
  }

  /* ---------- Save & Publish ---------- */
  function saveCurrentFile() {
    if (!state.currentPath) return;
    var content = getFullDocumentContent();
    var msg = (els.commitMsg.value || "").trim() || ((state.isNewFile ? "feat: 新增 " : "docs: 更新 ") + state.currentPath);

    els.saveBtn.disabled = true;
    els.saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>发布中...</span>';

    var payload = {
      message: msg,
      content: utf8ToBase64(content),
      branch: BRANCH
    };
    if (!state.isNewFile && state.currentSha) {
      payload.sha = state.currentSha;
    }

    ghFetch("/repos/" + OWNER + "/" + REPO + "/contents/" + encodeURI(state.currentPath), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (res) {
        state.currentSha = res.content.sha;
        state.originalContent = content;
        state.isNewFile = false;
        els.editor.value = content;
        if (!isYamlFile(state.currentPath)) {
          var parts = splitFrontmatter(content);
          state.frontmatter = parts.frontmatter;
        }
        var updatedTitle = extractTitleFromMd(content);
        if (updatedTitle) state.titleCache[state.currentPath] = updatedTitle;
        setDirty(false);
        els.commitMsg.value = "";
        els.deleteFileBtn.disabled = false;
        var commitUrl = res.commit && res.commit.html_url ? res.commit.html_url : "";
        showToast(
          "已发布到 GitHub！约 1 分钟后全网生效。" +
            (commitUrl ? ' <a href="' + commitUrl + '" target="_blank" rel="noopener">查看提交</a>' : "")
        );
        loadFolder(state.folder);
      })
      .catch(function (err) {
        showToast("发布失败：" + err.message, true);
      })
      .finally(function () {
        els.saveBtn.disabled = false;
        els.saveBtn.innerHTML = '<i class="fas fa-cloud-upload-alt"></i> <span>保存并发布</span>';
      });
  }

  /* ---------- Delete File ---------- */
  function deleteCurrentFile() {
    if (!state.currentPath || state.isNewFile) return;
    if (!confirm("确定永久删除仓库中的 " + state.currentPath + " 吗？此操作会提交一次 Git 删除记录。")) {
      return;
    }

    ghFetch("/repos/" + OWNER + "/" + REPO + "/contents/" + encodeURI(state.currentPath), {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "chore: 删除 " + state.currentPath,
        sha: state.currentSha,
        branch: BRANCH
      })
    })
      .then(function () {
        showToast("已删除 " + state.currentPath);
        state.currentPath = "";
        state.currentSha = "";
        state.originalContent = "";
        state.frontmatter = "";
        state.currentHeadings = [];
        setDirty(false);
        els.currentFilepath.textContent = "未选择文件";
        els.editor.value = "";
        els.saveBtn.disabled = true;
        els.deleteFileBtn.disabled = true;
        hideEl(els.docMetaBar);
        hideEl(els.vditorHost);
        showEl(els.wysiwygEmpty);
        renderOutlinePanel();
        loadFolder(state.folder);
      })
      .catch(function (err) {
        showToast("删除失败：" + err.message, true);
      });
  }

  /* ---------- Image Upload (Vditor Upload Button or Paste) ---------- */
  function uploadImageFile(file) {
    if (!file || !file.type || file.type.indexOf("image/") !== 0) return;
    var now = new Date();
    var stamp =
      now.getFullYear().toString() +
      String(now.getMonth() + 1).padStart(2, "0") +
      String(now.getDate()).padStart(2, "0") +
      "-" +
      String(now.getHours()).padStart(2, "0") +
      String(now.getMinutes()).padStart(2, "0") +
      String(now.getSeconds()).padStart(2, "0");
    var ext = (file.name && file.name.split(".").pop()) || file.type.split("/")[1] || "png";
    ext = ext.replace(/[^a-zA-Z0-9]/g, "").toLowerCase() || "png";
    var safeName = stamp + "." + ext;
    var imgPath = "images/uploads/" + safeName;

    showToast('<i class="fas fa-spinner fa-spin"></i> 正在上传图片到 ' + imgPath + "...");

    file.arrayBuffer().then(function (buf) {
      return ghFetch("/repos/" + OWNER + "/" + REPO + "/contents/" + imgPath, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "assets: 上传图片 " + safeName,
          content: arrayBufferToBase64(buf),
          branch: BRANCH
        })
      });
    })
      .then(function () {
        var mdImg = "\n![图片](/" + imgPath + ")\n";
        if (state.editMode === "wysiwyg" && state.vditor && state.vditorReady) {
          state.vditor.insertValue(mdImg);
        } else {
          var ta = els.editor;
          var start = ta.selectionStart || 0;
          var end = ta.selectionEnd || 0;
          ta.value = ta.value.slice(0, start) + mdImg + ta.value.slice(end);
          ta.selectionStart = ta.selectionEnd = start + mdImg.length;
        }
        setDirty(true);
        showToast("图片上传成功！已自动插入文档。");
      })
      .catch(function (err) {
        showToast("图片上传失败：" + err.message, true);
      });
  }

  /* ---------- New File Modal ---------- */
  function createNewDraft(folder, title, slug) {
    var today = new Date().toISOString().slice(0, 10);
    var filename = folder === "_articles" ? today + "-" + slug + ".md" : slug + ".md";
    var fullPath = folder + "/" + filename;

    var fm =
      folder === "_articles"
        ? '---\ntitle: "' + title + '"\ndate: ' + today + '\nlang: zh\ntags:\n  - 随笔\nexcerpt: "在这里写一句摘要。"\n---'
        : '---\ntitle: "' + title + '"\npart_label: "卷二 · 升学之路"\nstatus: "wip"\nauthor: "周子翔"\nsummary: "在这里写本章导读。"\n---';
    var body = folder === "_articles"
      ? "在这里开始正文写作...\n"
      : "## 小节一\n\n在这里开始撰写章节内容...\n";

    var full = fm + "\n\n" + body;
    state.folder = folder;
    state.currentPath = fullPath;
    state.currentSha = "";
    state.originalContent = "";
    state.frontmatter = fm;
    state.isNewFile = true;
    state.titleCache[fullPath] = title;
    setDirty(true);

    els.currentFilepath.textContent = fullPath + "（新建草稿）";
    els.editor.value = full;
    els.docTitleInput.disabled = false;
    els.docTitleInput.value = title;
    showEl(els.docMetaBar);
    els.commitMsg.value = "feat: 新增 " + title;
    els.saveBtn.disabled = false;
    els.deleteFileBtn.disabled = true;

    state.editMode = "wysiwyg";
    hideEl(els.sourcePane);
    showEl(els.wysiwygPane);
    syncViewButtons();
    ensureVditor(body);
    updateWordCountAndOutline(body);
    renderFileList();
    renderOutlinePanel();
  }

  /* ---------- Visitor Analytics Dashboard ---------- */
  var analyticsLoaded = false;

  function updateDepthFromBusuanzi() {
    var pvEl = $("busuanzi_value_site_pv");
    var uvEl = $("busuanzi_value_site_uv");
    if (!pvEl || !uvEl || !els.kpiDepth) return;
    var pv = parseInt((pvEl.textContent || "").replace(/,/g, ""), 10);
    var uv = parseInt((uvEl.textContent || "").replace(/,/g, ""), 10);
    if (pv > 0 && uv > 0) {
      els.kpiDepth.textContent = (pv / uv).toFixed(2);
    }
  }

  function observeBusuanzi() {
    updateDepthFromBusuanzi();
    ["busuanzi_value_site_pv", "busuanzi_value_site_uv"].forEach(function (id) {
      var node = $(id);
      if (node && typeof MutationObserver === "function") {
        var obs = new MutationObserver(updateDepthFromBusuanzi);
        obs.observe(node, { childList: true, characterData: true, subtree: true });
      }
    });
  }

  function renderBookProgress() {
    var cfg = window.SITE_ANALYTICS_CONFIG || {};
    var artCount = cfg.articleCount || 0;
    var chCount = cfg.chapterCount || 0;
    if (els.kpiContent) els.kpiContent.textContent = (artCount + chCount) + " 篇";
    if (els.kpiContentSub) els.kpiContentSub.textContent = "《龙门下》 " + chCount + " 章 · 博客随笔 " + artCount + " 篇";

    var book = window.LMX_BOOK_DATA;
    if (!book || !Array.isArray(book.parts) || !els.partProgressList) return;

    var total = 0, done = 0, wip = 0, open = 0;
    els.partProgressList.innerHTML = "";

    book.parts.forEach(function (part) {
      var chs = part.chapters || [];
      var pTotal = chs.length;
      var pDone = 0, pWip = 0, pOpen = 0;
      chs.forEach(function (c) {
        if (c.status === "done") pDone++;
        else if (c.status === "wip") pWip++;
        else pOpen++;
      });
      total += pTotal; done += pDone; wip += pWip; open += pOpen;

      var li = document.createElement("li");
      li.className = "part-progress-item";
      var pct = pTotal ? Math.round((pDone / pTotal) * 100) : 0;
      li.innerHTML =
        '<div class="part-progress-item__head">' +
          '<span class="part-progress-item__name"></span>' +
          '<span class="part-progress-item__stat">' + pDone + '/' + pTotal + ' 已定稿</span>' +
        '</div>' +
        '<div class="mini-track"><div class="mini-fill" style="width:' + pct + '%"></div></div>';
      li.querySelector(".part-progress-item__name").textContent = (part.label ? part.label + " · " : "") + part.title;
      els.partProgressList.appendChild(li);
    });

    var donePct = total ? Math.round((done / total) * 100) : 0;
    var wipPct = total ? Math.round((wip / total) * 100) : 0;
    if (els.bookProgressPct) els.bookProgressPct.textContent = donePct + "% 已定稿";
    if (els.barDone) els.barDone.style.width = donePct + "%";
    if (els.barWip) els.barWip.style.width = wipPct + "%";
    if (els.bookProgressLegend) {
      els.bookProgressLegend.innerHTML =
        '<span><i class="legend-dot legend-dot--done"></i> 已定稿 ' + done + '</span>' +
        '<span><i class="legend-dot legend-dot--wip"></i> 持续更新 ' + wip + '</span>' +
        '<span><i class="legend-dot legend-dot--open"></i> 征稿/待写 ' + open + '</span>';
    }
  }

  function renderUmamiSection(umamiCfg) {
    var cfg = umamiCfg || (window.SITE_ANALYTICS_CONFIG && window.SITE_ANALYTICS_CONFIG.umami) || {};
    var websiteId = (cfg.website_id || "").trim();
    var shareUrl = (cfg.share_url || "").trim();

    if (els.umamiWebsiteId && !els.umamiWebsiteId.value) els.umamiWebsiteId.value = websiteId;
    if (els.umamiShareUrl && !els.umamiShareUrl.value) els.umamiShareUrl.value = shareUrl;

    if (shareUrl) {
      hideEl(els.umamiEmbedEmpty);
      showEl(els.umamiIframeWrap);
      if (els.umamiIframe.getAttribute("src") !== shareUrl) {
        els.umamiIframe.setAttribute("src", shareUrl);
      }
      els.umamiOpenExt.setAttribute("href", shareUrl);
      showEl(els.umamiOpenExt);
    } else {
      showEl(els.umamiEmbedEmpty);
      hideEl(els.umamiIframeWrap);
      hideEl(els.umamiOpenExt);
    }
  }

  function renderTrafficChart(viewsData) {
    var views = (viewsData && Array.isArray(viewsData.views)) ? viewsData.views : [];
    var totalCount = viewsData && typeof viewsData.count === "number" ? viewsData.count : 0;
    var totalUniques = viewsData && typeof viewsData.uniques === "number" ? viewsData.uniques : 0;
    els.ghTrafficSummary.textContent = "14 天 " + totalCount + " 次 · " + totalUniques + " 访客";

    if (!views.length) {
      els.ghTrafficChart.innerHTML = '<div class="gh-traffic-note">近 14 天暂无仓库访问记录</div>';
      return;
    }

    var maxVal = views.reduce(function (m, v) { return Math.max(m, v.count || 0); }, 1);
    var w = 420, h = 110, padX = 10, padY = 14;
    var barW = Math.max(8, Math.floor((w - padX * 2) / views.length) - 6);
    var svgParts = ['<svg viewBox="0 0 ' + w + ' ' + h + '" class="traffic-svg" role="img" aria-label="近 14 天访问趋势">'];
    views.forEach(function (v, idx) {
      var x = padX + idx * ((w - padX * 2) / views.length) + 3;
      var barH = Math.max(3, Math.round(((v.count || 0) / maxVal) * (h - padY * 2 - 14)));
      var y = h - 18 - barH;
      var dateStr = (v.timestamp || "").slice(5, 10);
      svgParts.push(
        '<g><title>' + dateStr + ': ' + (v.count || 0) + ' 次浏览 / ' + (v.uniques || 0) + ' 独立访客</title>' +
        '<rect x="' + x.toFixed(1) + '" y="' + y + '" width="' + barW + '" height="' + barH + '" rx="3" class="traffic-bar"/>' +
        (idx === 0 || idx === views.length - 1 || idx === Math.floor(views.length / 2)
          ? '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (h - 4) + '" text-anchor="middle" class="traffic-label">' + dateStr + '</text>'
          : "") +
        '</g>'
      );
    });
    svgParts.push("</svg>");
    els.ghTrafficChart.innerHTML = svgParts.join("");
  }

  function loadAnalyticsDashboard() {
    analyticsLoaded = true;
    observeBusuanzi();
    renderBookProgress();
    renderUmamiSection();

    if (!state.token) return;

    // 1. Recent commits
    els.commitFeed.innerHTML = '<li class="file-list__empty"><i class="fas fa-spinner fa-spin"></i> 加载最近提交...</li>';
    ghFetch("/repos/" + OWNER + "/" + REPO + "/commits?per_page=8")
      .then(function (commits) {
        if (!Array.isArray(commits) || !commits.length) {
          els.commitFeed.innerHTML = '<li class="file-list__empty">暂无提交记录</li>';
          return;
        }
        els.commitFeed.innerHTML = "";
        commits.forEach(function (c) {
          var li = document.createElement("li");
          li.className = "commit-item";
          var msg = (c.commit && c.commit.message ? c.commit.message.split("\n")[0] : "").trim();
          var dt = c.commit && c.commit.author && c.commit.author.date ? c.commit.author.date.slice(0, 10) : "";
          var sha = (c.sha || "").slice(0, 7);
          var url = c.html_url || "#";
          li.innerHTML =
            '<a href="' + url + '" target="_blank" rel="noopener" class="commit-item__msg"></a>' +
            '<span class="commit-item__meta">' + dt + ' · <code>' + sha + '</code></span>';
          li.querySelector(".commit-item__msg").textContent = msg;
          els.commitFeed.appendChild(li);
        });
      })
      .catch(function (err) {
        els.commitFeed.innerHTML = '<li class="file-list__empty">加载提交失败：' + err.message + "</li>";
      });

    // 2. GitHub repo 14-day traffic (requires Administration: Read on Fine-grained PAT)
    els.ghTrafficSummary.textContent = "加载中...";
    ghFetch("/repos/" + OWNER + "/" + REPO + "/traffic/views")
      .then(function (data) {
        renderTrafficChart(data);
      })
      .catch(function () {
        els.ghTrafficSummary.textContent = "需开启令牌读取权限";
        els.ghTrafficChart.innerHTML =
          '<div class="gh-traffic-note">当前 GitHub Token 未授予 <code>Administration: Read</code> 权限，因此无法拉取仓库 14 天流量图（不影响不蒜子与 Umami 访客统计）。</div>';
      });
  }

  function saveUmamiConfig(e) {
    e.preventDefault();
    var websiteId = (els.umamiWebsiteId.value || "").trim();
    var shareUrl = (els.umamiShareUrl.value || "").trim();
    if (!websiteId && !shareUrl) {
      showToast("请至少填写 Website ID 或 Share URL。", true);
      return;
    }

    els.umamiSaveBtn.disabled = true;
    els.umamiSaveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 正在写入 _config.yml...';

    ghFetch("/repos/" + OWNER + "/" + REPO + "/contents/_config.yml?ref=" + BRANCH)
      .then(function (data) {
        var text = base64ToUtf8(data.content || "");
        var updated = text
          .replace(/(website_id\s*:\s*)".*?"/, '$1"' + websiteId.replace(/"/g, "") + '"')
          .replace(/(share_url\s*:\s*)".*?"/, '$1"' + shareUrl.replace(/"/g, "") + '"');

        if (updated === text && text.indexOf("umami:") === -1) {
          updated = text + '\n\numami:\n  website_id             : "' + websiteId + '"\n  script_url             : "https://cloud.umami.is/script.js"\n  share_url              : "' + shareUrl + '"\n';
        }

        return ghFetch("/repos/" + OWNER + "/" + REPO + "/contents/_config.yml", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: "chore: 更新 Umami 访客统计配置",
            content: utf8ToBase64(updated),
            sha: data.sha,
            branch: BRANCH
          })
        });
      })
      .then(function () {
        renderUmamiSection({ website_id: websiteId, share_url: shareUrl });
        hideEl(els.umamiConfigCard);
        showToast("Umami 配置已写入 _config.yml 并推送！约 1 分钟后全站统计探针生效。");
      })
      .catch(function (err) {
        showToast("保存 Umami 配置失败：" + err.message, true);
      })
      .finally(function () {
        els.umamiSaveBtn.disabled = false;
        els.umamiSaveBtn.innerHTML = '<i class="fas fa-save"></i> 一键写入 _config.yml 并发布';
      });
  }

  function switchAppTab(tab) {
    Array.prototype.forEach.call(document.querySelectorAll(".app-nav-btn"), function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-app-tab") === tab);
    });
    var isAnalytics = tab === "analytics";
    var editorControls = [els.sidebarToggleBtn, els.currentFilepath, els.commitMsg, els.saveBtn, document.querySelector(".view-switch")];
    editorControls.forEach(function (el) {
      if (!el) return;
      if (isAnalytics) hideEl(el);
      else showEl(el);
    });
    if (isAnalytics) {
      hideEl(els.dirtyBadge);
      hideEl(els.editorMain);
      showEl(els.analyticsView);
      if (!analyticsLoaded) loadAnalyticsDashboard();
    } else {
      hideEl(els.analyticsView);
      showEl(els.editorMain);
      if (state.isDirty) showEl(els.dirtyBadge);
    }
  }

  /* ---------- Event Bindings ---------- */
  Array.prototype.forEach.call(document.querySelectorAll(".app-nav-btn"), function (btn) {
    btn.addEventListener("click", function () {
      switchAppTab(btn.getAttribute("data-app-tab"));
    });
  });

  if (els.analyticsRefreshBtn) {
    els.analyticsRefreshBtn.addEventListener("click", loadAnalyticsDashboard);
  }
  if (els.analyticsConfigToggle) {
    els.analyticsConfigToggle.addEventListener("click", function () {
      if (els.umamiConfigCard.hidden) showEl(els.umamiConfigCard);
      else hideEl(els.umamiConfigCard);
    });
  }
  if (els.umamiSetupCta) {
    els.umamiSetupCta.addEventListener("click", function () {
      showEl(els.umamiConfigCard);
      els.umamiWebsiteId.focus();
    });
  }
  if (els.umamiConfigForm) {
    els.umamiConfigForm.addEventListener("submit", saveUmamiConfig);
  }
  els.loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var token = els.tokenInput.value.trim();
    if (!token) return;
    verifyAndLogin(token, els.rememberToken.checked);
  });

  els.toggleTokenVis.addEventListener("click", function () {
    var isPwd = els.tokenInput.type === "password";
    els.tokenInput.type = isPwd ? "text" : "password";
    els.toggleTokenVis.innerHTML = isPwd ? '<i class="fas fa-eye-slash"></i>' : '<i class="fas fa-eye"></i>';
  });

  els.loginThemeBtn.addEventListener("click", toggleTheme);
  els.studioThemeBtn.addEventListener("click", toggleTheme);

  els.logoutBtn.addEventListener("click", function () {
    if (state.isDirty && !confirm("当前有未保存修改，确定退出登录吗？")) return;
    clearStoredToken();
    state.token = "";
    state.user = null;
    localStorage.removeItem("lmx_admin_secret");
    location.reload();
    els.tokenInput.value = "";
    hideEl(els.studioView);
    showEl(els.loginView);
  });

  els.sidebarToggleBtn.addEventListener("click", function () {
    els.sidebar.classList.toggle("is-collapsed");
  });

  Array.prototype.forEach.call(document.querySelectorAll(".folder-tab"), function (tab) {
    tab.addEventListener("click", function () {
      Array.prototype.forEach.call(document.querySelectorAll(".folder-tab"), function (t) {
        t.classList.remove("is-active");
      });
      tab.classList.add("is-active");
      loadFolder(tab.getAttribute("data-folder"));
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll(".sidebar-mode-btn"), function (btn) {
    btn.addEventListener("click", function () {
      var mode = btn.getAttribute("data-sidebar-mode");
      state.sidebarMode = mode;
      Array.prototype.forEach.call(document.querySelectorAll(".sidebar-mode-btn"), function (b) {
        b.classList.toggle("is-active", b === btn);
      });
      if (mode === "outline") {
        hideEl(els.fileList);
        showEl(els.outlineList);
        renderOutlinePanel();
      } else {
        hideEl(els.outlineList);
        showEl(els.fileList);
      }
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll(".view-btn"), function (btn) {
    btn.addEventListener("click", function () {
      setEditMode(btn.getAttribute("data-view"));
    });
  });

  els.fileSearch.addEventListener("input", renderFileList);
  els.refreshBtn.addEventListener("click", function () { loadFolder(state.folder); });
  els.saveBtn.addEventListener("click", saveCurrentFile);
  els.deleteFileBtn.addEventListener("click", deleteCurrentFile);

  els.docTitleInput.addEventListener("input", function () {
    if (!state.currentPath || isYamlFile(state.currentPath)) return;
    setDirty(getFullDocumentContent() !== state.originalContent || state.isNewFile);
    if (state.sidebarMode === "outline") renderOutlinePanel();
  });

  els.editor.addEventListener("input", function () {
    setDirty(els.editor.value !== state.originalContent || state.isNewFile);
    var body = isYamlFile(state.currentPath) ? els.editor.value : splitFrontmatter(els.editor.value).body;
    updateWordCountAndOutline(body);
  });

  els.editor.addEventListener("paste", function (e) {
    var items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    for (var i = 0; i < items.length; i++) {
      if (items[i].type.indexOf("image/") === 0) {
        e.preventDefault();
        uploadImageFile(items[i].getAsFile());
        return;
      }
    }
  });

  els.newFileBtn.addEventListener("click", function () {
    els.newFolder.value = state.folder === "_articles" ? "_articles" : "_longmenxia";
    els.newTitle.value = "";
    els.newSlug.value = "";
    showEl(els.newModal);
    els.newTitle.focus();
  });
  els.modalClose.addEventListener("click", function () { hideEl(els.newModal); });
  els.modalCancel.addEventListener("click", function () { hideEl(els.newModal); });
  els.newFileForm.addEventListener("submit", function (e) {
    e.preventDefault();
    hideEl(els.newModal);
    createNewDraft(els.newFolder.value, els.newTitle.value.trim(), els.newSlug.value.trim());
  });

  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      if (!els.studioView.hidden && !els.saveBtn.disabled) {
        e.preventDefault();
        saveCurrentFile();
      }
    }
  });

  window.addEventListener("beforeunload", function (e) {
    if (state.isDirty) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  /* ---------- Auto-restore session if token exists ---------- */
  var savedToken = getStoredToken();
  if (savedToken) {
    verifyAndLogin(savedToken, !!localStorage.getItem(TOKEN_KEY));
  }
})();
