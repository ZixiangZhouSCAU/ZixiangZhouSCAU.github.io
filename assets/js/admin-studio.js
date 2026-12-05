/* ============================================================
   Zixiang Zhou Studio (/admin/)
   Zero-backend GitHub API Markdown CMS (Owner-only PAT Auth)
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
    files: [],
    titleCache: {},
    currentPath: "",
    currentSha: "",
    originalContent: "",
    isNewFile: false,
    isDirty: false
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
    editor: $("md-editor"),
    preview: $("md-preview"),
    wordCount: $("word-count"),
    uploadImgBtn: $("upload-img-btn"),
    imgFileInput: $("img-file-input"),
    newModal: $("new-modal"),
    newFileForm: $("new-file-form"),
    newFolder: $("new-folder"),
    newTitle: $("new-title"),
    newSlug: $("new-slug"),
    modalClose: $("modal-close"),
    modalCancel: $("modal-cancel"),
    toast: $("toast")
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
    var binary = atob(b64.replace(/\s/g, ""));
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

  /* ---------- Toast & Theme ---------- */
  var toastTimer = null;
  function showToast(html, isError) {
    els.toast.innerHTML = html;
    els.toast.className = "studio-toast" + (isError ? " studio-toast--error" : "");
    showEl(els.toast);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      hideEl(els.toast);
    }, isError ? 5000 : 3800);
  }

  function toggleTheme() {
    var curr = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    var next = curr === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("site-theme", next); } catch (e) {}
  }

  /* ---------- GitHub REST API ---------- */
  function ghFetch(endpoint, options) {
    options = options || {};
    var headers = Object.assign(
      {
        Accept: "application/vnd.github+json",
        Authorization: "Bearer " + state.token,
        "X-GitHub-Api-Version": "2022-11-28"
      },
      options.headers || {}
    );
    return fetch("https://api.github.com" + endpoint, Object.assign({}, options, { headers: headers }))
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) {
            var msg = (data && data.message) ? data.message : ("HTTP " + res.status);
            throw new Error(msg);
          }
          return data;
        });
      });
  }

  /* ---------- Auth Flow ---------- */
  function getStoredToken() {
    try {
      return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || "";
    } catch (e) {
      return "";
    }
  }

  function clearStoredToken() {
    try {
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
    } catch (e) {}
  }

  function verifyAndLogin(token, persist) {
    state.token = token.trim();
    hideEl(els.loginError);
    els.loginBtn.disabled = true;
    els.loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 正在验证 GitHub 身份...';

    return Promise.all([
      ghFetch("/repos/" + OWNER + "/" + REPO),
      ghFetch("/user").catch(function () { return null; })
    ])
      .then(function (results) {
        var repo = results[0];
        var user = results[1];
        if (user && user.login && user.login.toLowerCase() !== OWNER.toLowerCase()) {
          throw new Error("身份校验未通过：仅允许仓库主人 " + OWNER + " 登录。");
        }
        if (!repo || !repo.permissions || repo.permissions.push !== true) {
          throw new Error("该令牌缺少仓库写入权限，请确保 Contents 权限为 Read and write。");
        }

        state.user = user || { login: OWNER };
        clearStoredToken();
        try {
          if (persist) {
            localStorage.setItem(TOKEN_KEY, state.token);
          } else {
            sessionStorage.setItem(TOKEN_KEY, state.token);
          }
        } catch (e) {}

        els.userBadge.innerHTML = '<i class="fab fa-github"></i> ' + state.user.login;
        hideEl(els.loginView);
        showEl(els.studioView);
        loadFolder(state.folder);
      })
      .catch(function (err) {
        state.token = "";
        clearStoredToken();
        els.loginError.textContent = "登录失败：" + err.message;
        showEl(els.loginError);
        showEl(els.loginView);
        hideEl(els.studioView);
      })
      .finally(function () {
        els.loginBtn.disabled = false;
        els.loginBtn.innerHTML = '<i class="fas fa-lock-open"></i> 验证身份并进入后台';
      });
  }

  var DATA_LABELS = {
    "longmenxia.yml": "《龙门下》全书目录",
    "uses.yml": "装备与工具栈 (/uses)",
    "friends.yml": "友情链接 (/friends)",
    "navigation.yml": "顶部导航栏",
    "albums.yml": "相册与足迹数据",
    "experience.yml": "经历数据 (EN)",
    "experience_zh.yml": "经历数据 (中文)",
    "music.yml": "主页音乐列表"
  };

  function extractTitleFromMd(text) {
    var m = text.match(/^---[\s\S]*?\r?\ntitle\s*:\s*["']?([^"'\r\n]+)["']?/);
    return m ? m[1].trim() : "";
  }

  function hydrateTitles(files) {
    var targets = files.filter(function (f) {
      if (state.titleCache[f.path]) return false;
      if (DATA_LABELS[f.name]) {
        state.titleCache[f.path] = DATA_LABELS[f.name];
        return false;
      }
      return /\.md$/i.test(f.name);
    });
    if (!targets.length) return;

    Promise.all(
      targets.map(function (f) {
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

  /* ---------- File Tree & File Loading ---------- */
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
    list.forEach(function (file) {
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "file-item" + (file.path === state.currentPath ? " is-active" : "");

      var titleSpan = document.createElement("span");
      titleSpan.className = "file-item__title";
      titleSpan.textContent = state.titleCache[file.path] || file.name;

      var nameSpan = document.createElement("span");
      nameSpan.className = "file-item__name";
      nameSpan.textContent = file.name;

      btn.appendChild(titleSpan);
      btn.appendChild(nameSpan);
      btn.addEventListener("click", function () {
        openFile(file.path);
      });
      li.appendChild(btn);
      els.fileList.appendChild(li);
    });
  }

  function openFile(path) {
    if (state.isDirty && !confirm("当前文档有未保存的修改，确定放弃并切换文件吗？")) {
      return;
    }
    els.currentFilepath.textContent = "加载 " + path + "...";
    els.editor.disabled = true;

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
        els.editor.disabled = false;
        els.commitMsg.value = "";
        els.saveBtn.disabled = false;
        els.deleteFileBtn.disabled = false;
        renderFileList();
        renderPreview();
      })
      .catch(function (err) {
        els.editor.disabled = false;
        showToast("读取文件失败：" + err.message, true);
      });
  }

  function setDirty(flag) {
    state.isDirty = flag;
    if (flag) showEl(els.dirtyBadge);
    else hideEl(els.dirtyBadge);
  }

  /* ---------- Preview ---------- */
  function stripFrontmatter(md) {
    if (md.indexOf("---") !== 0) return md;
    var end = md.indexOf("\n---", 3);
    if (end === -1) return md;
    return md.slice(end + 4).trim();
  }

  function renderPreview() {
    var raw = els.editor.value || "";
    var isYaml = /\.(yml|yaml)$/i.test(state.currentPath);
    var bodyText = isYaml ? raw : stripFrontmatter(raw);
    els.wordCount.textContent = bodyText.replace(/\s+/g, "").length + " 字";

    if (isYaml) {
      els.preview.innerHTML = "<pre><code>" + raw.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</code></pre>";
      return;
    }

    if (window.marked && typeof window.marked.parse === "function") {
      var html = window.marked.parse(bodyText);
      // Rewrite relative /images/ paths to live GitHub raw fallback if needed
      els.preview.innerHTML = html;
    } else {
      els.preview.textContent = bodyText;
    }
  }

  /* ---------- Save & Publish ---------- */
  function saveCurrentFile() {
    if (!state.currentPath) return;
    var content = els.editor.value;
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
        setDirty(false);
        els.currentFilepath.textContent = "未选择文件";
        els.editor.value = "";
        els.saveBtn.disabled = true;
        els.deleteFileBtn.disabled = true;
        renderPreview();
        loadFolder(state.folder);
      })
      .catch(function (err) {
        showToast("删除失败：" + err.message, true);
      });
  }

  /* ---------- Image Upload (Button or Clipboard Paste) ---------- */
  function insertAtCursor(text) {
    var ta = els.editor;
    var start = ta.selectionStart || 0;
    var end = ta.selectionEnd || 0;
    ta.value = ta.value.slice(0, start) + text + ta.value.slice(end);
    ta.selectionStart = ta.selectionEnd = start + text.length;
    ta.focus();
    setDirty(true);
    renderPreview();
  }

  function uploadImageFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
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
        insertAtCursor("\n![图片](/" + imgPath + ")\n");
        showToast("图片上传成功！已自动插入 Markdown 链接。");
      })
      .catch(function (err) {
        showToast("图片上传失败：" + err.message, true);
      });
  }

  /* ---------- Markdown Toolbar Shortcuts ---------- */
  function applyMdShortcut(action) {
    var ta = els.editor;
    var start = ta.selectionStart || 0;
    var end = ta.selectionEnd || 0;
    var sel = ta.value.slice(start, end) || "文字";
    var snippet = "";

    switch (action) {
      case "h2": snippet = "\n## " + sel + "\n"; break;
      case "h3": snippet = "\n### " + sel + "\n"; break;
      case "bold": snippet = "**" + sel + "**"; break;
      case "italic": snippet = "*" + sel + "*"; break;
      case "quote": snippet = "\n> " + sel + "\n"; break;
      case "code": snippet = "\n```\n" + sel + "\n```\n"; break;
      case "link": snippet = "[" + sel + "](https://)"; break;
      case "table":
        snippet = "\n| 列 1 | 列 2 | 列 3 |\n| --- | --- | --- |\n| 内容 | 内容 | 内容 |\n";
        break;
    }
    insertAtCursor(snippet);
  }

  /* ---------- New File Modal ---------- */
  function createNewDraft(folder, title, slug) {
    var today = new Date().toISOString().slice(0, 10);
    var filename = folder === "_articles" ? today + "-" + slug + ".md" : slug + ".md";
    var fullPath = folder + "/" + filename;

    var template =
      folder === "_articles"
        ? '---\ntitle: "' + title + '"\ndate: ' + today + '\nlang: zh\ntags:\n  - 随笔\nexcerpt: "在这里写一句摘要。"\n---\n\n在这里开始正文写作...\n'
        : '---\ntitle: "' + title + '"\npart_label: "卷二 · 升学之路"\nstatus: "wip"\nauthor: "周子翔"\nsummary: "在这里写本章导读。"\n---\n\n## 小节一\n\n在这里开始撰写章节内容...\n';

    state.folder = folder;
    state.currentPath = fullPath;
    state.currentSha = "";
    state.originalContent = "";
    state.isNewFile = true;
    setDirty(true);

    els.currentFilepath.textContent = fullPath + "（新建）";
    els.editor.value = template;
    els.editor.disabled = false;
    els.saveBtn.disabled = false;
    els.deleteFileBtn.disabled = true;
    renderPreview();
    els.editor.focus();
  }

  /* ---------- Event Wiring ---------- */
  els.toggleTokenVis.addEventListener("click", function () {
    var isPwd = els.tokenInput.type === "password";
    els.tokenInput.type = isPwd ? "text" : "password";
    els.toggleTokenVis.innerHTML = isPwd ? '<i class="fas fa-eye-slash"></i>' : '<i class="fas fa-eye"></i>';
  });

  els.loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var tok = els.tokenInput.value.trim();
    if (!tok) return;
    verifyAndLogin(tok, els.rememberToken.checked);
  });

  els.loginThemeBtn.addEventListener("click", toggleTheme);
  els.studioThemeBtn.addEventListener("click", toggleTheme);

  els.logoutBtn.addEventListener("click", function () {
    if (state.isDirty && !confirm("当前有未保存修改，确定退出登录吗？")) return;
    clearStoredToken();
    state.token = "";
    state.user = null;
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

  Array.prototype.forEach.call(document.querySelectorAll(".view-btn"), function (btn) {
    btn.addEventListener("click", function () {
      Array.prototype.forEach.call(document.querySelectorAll(".view-btn"), function (b) {
        b.classList.remove("is-active");
      });
      btn.classList.add("is-active");
      els.workspace.setAttribute("data-mode", btn.getAttribute("data-view"));
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll("[data-md]"), function (btn) {
    btn.addEventListener("click", function () {
      applyMdShortcut(btn.getAttribute("data-md"));
    });
  });

  els.fileSearch.addEventListener("input", renderFileList);
  els.refreshBtn.addEventListener("click", function () { loadFolder(state.folder); });
  els.saveBtn.addEventListener("click", saveCurrentFile);
  els.deleteFileBtn.addEventListener("click", deleteCurrentFile);

  els.editor.addEventListener("input", function () {
    setDirty(els.editor.value !== state.originalContent || state.isNewFile);
    renderPreview();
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

  els.uploadImgBtn.addEventListener("click", function () {
    els.imgFileInput.click();
  });
  els.imgFileInput.addEventListener("change", function () {
    if (els.imgFileInput.files && els.imgFileInput.files[0]) {
      uploadImageFile(els.imgFileInput.files[0]);
      els.imgFileInput.value = "";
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
