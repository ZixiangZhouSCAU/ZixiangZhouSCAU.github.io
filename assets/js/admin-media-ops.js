/* ============================================================
   Media Library & Deploy Ops Module (/admin/ -> #panel-media)
   Mounts when window.ADMIN_CONSOLE.onTab("media", ...) fires.
   ============================================================ */
(function () {
  "use strict";

  var DIRECTORIES = [
    { path: "images", label: "images" },
    { path: "images/longmenxia", label: "images/longmenxia" },
    { path: "images/friends", label: "images/friends" },
    { path: "images/uses", label: "images/uses" }
  ];

  var ALLOWED_EXTS = ["png", "jpg", "jpeg", "webp", "gif", "svg"];
  var MIME_TO_EXT = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/svg+xml": "svg"
  };
  var MAX_FILE_BYTES = 10 * 1024 * 1024;

  var state = {
    mounted: false,
    activeSubtab: "media",
    currentDir: "images",
    searchQuery: "",
    files: [],
    mediaLoading: false,
    mediaLoaded: false,
    mediaError: "",
    selectedFile: null,
    previewUrl: "",
    uploading: false,
    opsLoading: false,
    opsLoaded: false,
    pagesData: null,
    pagesError: null,
    runsData: [],
    runsError: null
  };

  var refs = {};

  function getConsole() {
    return window.ADMIN_CONSOLE || null;
  }

  function esc(str) {
    var C = getConsole();
    if (C && typeof C.escapeHtml === "function") {
      return C.escapeHtml(String(str == null ? "" : str));
    }
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function notify(msg, isError) {
    var C = getConsole();
    if (C && typeof C.toast === "function") {
      C.toast(msg, !!isError);
    }
  }

  function encodeRepoPath(p) {
    return String(p || "")
      .split("/")
      .filter(Boolean)
      .map(encodeURIComponent)
      .join("/");
  }

  function safeHttpUrl(url) {
    var u = String(url || "").trim();
    return /^https?:\/\//i.test(u) ? u : "";
  }

  function formatKB(bytes) {
    var num = Number(bytes) || 0;
    if (num <= 0) return "0.0 KB";
    var kb = num / 1024;
    return (kb < 0.1 ? "0.1" : kb.toFixed(1)) + " KB";
  }

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function formatFullTime(iso) {
    if (!iso) return "-";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return (
      d.getFullYear() + "-" +
      pad2(d.getMonth() + 1) + "-" +
      pad2(d.getDate()) + " " +
      pad2(d.getHours()) + ":" +
      pad2(d.getMinutes())
    );
  }

  function formatRelativeTime(iso) {
    if (!iso) return "-";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    var diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diffSec < 0) return formatFullTime(iso);
    if (diffSec < 60) return "刚刚";
    var diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return diffMin + " 分钟前";
    var diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return diffHour + " 小时前";
    var diffDay = Math.floor(diffHour / 24);
    if (diffDay < 7) return diffDay + " 天前";
    return formatFullTime(iso);
  }

  function classifyGhError(err) {
    var status = err && (err.status || err.statusCode);
    var msg = (err && err.message) ? String(err.message) : "请求失败";
    if (status === 403 || /403|forbidden|not accessible|permission|resource not accessible/i.test(msg)) {
      return { code: 403, message: "当前令牌缺少对应读取权限" };
    }
    if (status === 404 || /404|not found/i.test(msg)) {
      return { code: 404, message: "未找到对应资源或尚未启用" };
    }
    return { code: status || 0, message: msg };
  }

  function isImageFileName(name) {
    return /\.(png|jpe?g|webp|gif|svg)$/i.test(String(name || ""));
  }

  function extractExt(filename, mimeType) {
    var m = String(filename || "").match(/\.([a-zA-Z0-9]+)$/);
    var ext = m ? m[1].toLowerCase() : "";
    if (ALLOWED_EXTS.indexOf(ext) !== -1) return ext;
    if (mimeType && MIME_TO_EXT[mimeType.toLowerCase()]) {
      return MIME_TO_EXT[mimeType.toLowerCase()];
    }
    return "";
  }

  function makeTimestampName() {
    var now = new Date();
    return (
      "img-" +
      now.getFullYear() +
      pad2(now.getMonth() + 1) +
      pad2(now.getDate()) +
      "-" +
      pad2(now.getHours()) +
      pad2(now.getMinutes()) +
      pad2(now.getSeconds())
    );
  }

  function sanitizeFilename(rawName, fallbackExt) {
    var trimmed = String(rawName || "").trim();
    // Strip any path segments
    trimmed = trimmed.replace(/^.*[\\/]/, "");

    var extMatch = trimmed.match(/\.([a-zA-Z0-9]+)$/);
    var ext = extMatch ? extMatch[1].toLowerCase() : "";
    var base = extMatch ? trimmed.slice(0, -extMatch[0].length) : trimmed;

    if (ALLOWED_EXTS.indexOf(ext) === -1) {
      ext = fallbackExt || "";
    }

    // Replace unsafe characters and whitespace with dashes
    base = base
      .replace(/[^\w.-]+/g, "-")
      .replace(/\.+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^[-_.]+|[-_.]+$/g, "");

    if (!base) {
      base = makeTimestampName();
    }

    return ext ? (base + "." + ext) : base;
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(text).then(
        function () { notify(successMsg); },
        function () { fallbackCopy(text, successMsg); }
      );
      return;
    }
    fallbackCopy(text, successMsg);
  }

  function fallbackCopy(text, successMsg) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      notify(successMsg);
    } catch (e) {
      notify("复制失败，请手动复制：" + text, true);
    } finally {
      document.body.removeChild(ta);
    }
  }

  function readFileAsBase64(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var result = typeof reader.result === "string" ? reader.result : "";
        var idx = result.indexOf(",");
        if (idx === -1) {
          reject(new Error("无法解析文件编码"));
          return;
        }
        resolve(result.slice(idx + 1));
      };
      reader.onerror = function () {
        reject(new Error("读取本地文件失败"));
      };
      reader.readAsDataURL(file);
    });
  }

  /* ---------- Scoped Module Styles (non-conflicting .mo-* helpers) ---------- */
  function injectStyles() {
    if (document.getElementById("admin-media-ops-style")) return;
    var style = document.createElement("style");
    style.id = "admin-media-ops-style";
    style.textContent = [
      ".mo-section[hidden]{display:none !important;}",
      ".mo-dir-group{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}",
      ".mo-dir-btn.is-active{background:var(--st-accent,#1f4e5f);color:#fff;border-color:var(--st-accent,#1f4e5f);}",
      ".mo-toolbar-spacer{flex:1;min-width:12px;}",
      ".mo-search{min-width:180px;max-width:260px;flex:0 1 220px;padding:7px 10px;border:1px solid var(--st-border,#dfe5ec);border-radius:8px;background:var(--st-bg,#f6f8fa);color:var(--st-ink,#161b22);font-size:0.82rem;}",
      ".mo-search:focus{outline:none;border-color:var(--st-accent,#1f4e5f);}",
      ".mo-count{font-size:0.78rem;color:var(--st-muted,#656d76);white-space:nowrap;}",
      ".mo-dropzone-inner{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;cursor:pointer;padding:6px 0;}",
      ".mo-dropzone-title{font-size:0.9rem;font-weight:600;color:var(--st-ink,#161b22);}",
      ".mo-dropzone-hint{font-size:0.78rem;color:var(--st-muted,#656d76);}",
      ".con-dropzone.is-dragover{border-color:var(--st-accent,#1f4e5f);background:var(--st-accent-soft,#eaf1f2);}",
      ".mo-upload-panel{margin-top:14px;padding-top:14px;border-top:1px solid var(--st-border,#dfe5ec);display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end;}",
      ".mo-upload-preview{width:76px;height:76px;border-radius:8px;border:1px solid var(--st-border,#dfe5ec);background:var(--st-bg,#f6f8fa);display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0;}",
      ".mo-upload-preview img{max-width:100%;max-height:100%;object-fit:contain;display:block;}",
      ".mo-upload-fields{flex:1;min-width:220px;display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;}",
      ".mo-field{display:flex;flex-direction:column;gap:4px;font-size:0.78rem;color:var(--st-muted,#656d76);}",
      ".mo-field select,.mo-field input{padding:7px 10px;border:1px solid var(--st-border,#dfe5ec);border-radius:7px;background:var(--st-bg,#f6f8fa);color:var(--st-ink,#161b22);font-size:0.82rem;}",
      ".mo-field select:focus,.mo-field input:focus{outline:none;border-color:var(--st-accent,#1f4e5f);}",
      ".mo-upload-meta{width:100%;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;font-size:0.78rem;color:var(--st-muted,#656d76);}",
      ".mo-upload-path{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--st-body,#363e49);word-break:break-all;}",
      ".mo-upload-actions{display:flex;gap:8px;align-items:center;}",
      ".mo-thumb-wrap{display:block;width:100%;aspect-ratio:16/10;background:var(--st-bg,#f6f8fa);border-radius:8px;overflow:hidden;border:1px solid var(--st-border,#dfe5ec);margin-bottom:8px;}",
      ".mo-thumb{width:100%;height:100%;object-fit:contain;display:block;}",
      ".mo-item-info{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:8px;}",
      ".mo-item-name{font-size:0.82rem;font-weight:600;color:var(--st-ink,#161b22);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1;}",
      ".mo-item-size{font-size:0.74rem;color:var(--st-muted,#656d76);white-space:nowrap;font-variant-numeric:tabular-nums;}",
      ".mo-item-actions{display:flex;flex-wrap:wrap;gap:6px;}",
      ".mo-item-actions .con-btn{padding:4px 8px;font-size:0.75rem;}",
      ".mo-pages-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-top:12px;}",
      ".mo-pages-stat{padding:10px 12px;border-radius:8px;background:var(--st-bg,#f6f8fa);border:1px solid var(--st-border,#dfe5ec);display:flex;flex-direction:column;gap:4px;}",
      ".mo-pages-label{font-size:0.75rem;color:var(--st-muted,#656d76);}",
      ".mo-pages-val{font-size:0.86rem;font-weight:600;color:var(--st-ink,#161b22);word-break:break-all;}",
      ".mo-pages-val a{color:var(--st-accent,#1f4e5f);text-decoration:none;}",
      ".mo-pages-val a:hover{text-decoration:underline;}",
      ".mo-card-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;}",
      ".mo-card-title{margin:0;font-size:0.96rem;font-weight:700;color:var(--st-ink,#161b22);}",
      ".mo-quick-links{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}",
      ".mo-table-wrap{width:100%;overflow-x:auto;}",
      ".mo-commit-msg{max-width:360px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:inline-block;vertical-align:bottom;}",
      ".mo-badge-ok{background:rgba(31,122,76,0.14);color:#1f7a4c;}",
      ".mo-badge-err{background:rgba(201,59,59,0.14);color:#c93b3b;}",
      ".mo-badge-run{background:rgba(217,119,6,0.15);color:#b45309;}",
      ".mo-badge-muted{background:var(--st-surface-2,#f1f4f8);color:var(--st-muted,#656d76);}",
      "html[data-theme='dark'] .mo-badge-ok{color:#52c48c;}",
      "html[data-theme='dark'] .mo-badge-err{color:#f07c85;}",
      "html[data-theme='dark'] .mo-badge-run{color:#f2b650;}",
      ".mo-link{color:var(--st-accent,#1f4e5f);text-decoration:none;font-weight:600;white-space:nowrap;}",
      ".mo-link:hover{text-decoration:underline;}",
      ".mo-notice{margin-top:10px;padding:10px 12px;border-radius:8px;background:var(--st-bg,#f6f8fa);border:1px solid var(--st-border,#dfe5ec);font-size:0.8rem;color:var(--st-muted,#656d76);}"
    ].join("\n");
    document.head.appendChild(style);
  }

  /* ---------- Build Static Panel Shell ---------- */
  function buildShell(panel) {
    injectStyles();

    var dirButtonsHtml = DIRECTORIES.map(function (d) {
      var active = d.path === state.currentDir ? " is-active" : "";
      return (
        '<button type="button" class="con-btn mo-dir-btn' + active + '" data-mo-dir="' + esc(d.path) + '">' +
        esc(d.label) +
        "</button>"
      );
    }).join("");

    var dirOptionsHtml = DIRECTORIES.map(function (d) {
      return '<option value="' + esc(d.path) + '">' + esc(d.label) + "</option>";
    }).join("");

    panel.innerHTML =
      '<div class="con-head">' +
        '<div>' +
          '<h2>素材与运维</h2>' +
          '<p>管理站点图片素材并查看构建与部署状态</p>' +
        '</div>' +
      '</div>' +

      '<div class="con-subtabs" role="tablist" aria-label="素材与运维功能切换">' +
        '<button type="button" class="con-subtab is-active" role="tab" aria-selected="true" data-mo-subtab="media">图片素材库</button>' +
        '<button type="button" class="con-subtab" role="tab" aria-selected="false" data-mo-subtab="ops">构建与部署</button>' +
      '</div>' +

      /* Sub-panel 1: Media Library */
      '<div id="mo-panel-media" class="mo-section">' +
        '<div class="con-card">' +
          '<div id="mo-dropzone" class="con-dropzone" tabindex="0" role="button" aria-label="上传图片">' +
            '<input type="file" id="mo-file-input" accept=".png,.jpg,.jpeg,.webp,.gif,.svg,image/png,image/jpeg,image/webp,image/gif,image/svg+xml" hidden>' +
            '<div class="mo-dropzone-inner">' +
              '<div class="mo-dropzone-title">拖拽图片到此处，或点击选择文件</div>' +
              '<div class="mo-dropzone-hint">支持 PNG、JPG、JPEG、WEBP、GIF、SVG，单张不超过 10 MB</div>' +
            '</div>' +
          '</div>' +

          '<div id="mo-upload-panel" class="mo-upload-panel" hidden>' +
            '<div class="mo-upload-preview"><img id="mo-upload-thumb" alt="待上传图片预览"></div>' +
            '<div class="mo-upload-fields">' +
              '<label class="mo-field">' +
                '<span>目标目录</span>' +
                '<select id="mo-upload-dir">' + dirOptionsHtml + '</select>' +
              '</label>' +
              '<label class="mo-field">' +
                '<span>文件名</span>' +
                '<input type="text" id="mo-upload-name" placeholder="输入保存文件名" spellcheck="false">' +
              '</label>' +
            '</div>' +
            '<div class="mo-upload-meta">' +
              '<div>目标路径：<span id="mo-upload-target" class="mo-upload-path"></span> · <span id="mo-upload-size"></span></div>' +
              '<div class="mo-upload-actions">' +
                '<button type="button" id="mo-upload-cancel" class="con-btn">取消</button>' +
                '<button type="button" id="mo-upload-submit" class="con-btn con-btn--primary">上传图片</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="con-card">' +
          '<div class="con-toolbar">' +
            '<div class="mo-dir-group" id="mo-dir-group">' + dirButtonsHtml + '</div>' +
            '<div class="mo-toolbar-spacer"></div>' +
            '<input type="search" id="mo-search-input" class="mo-search" placeholder="按文件名筛选...">' +
            '<span id="mo-media-count" class="mo-count"></span>' +
            '<button type="button" id="mo-media-refresh" class="con-btn">刷新</button>' +
          '</div>' +
          '<div id="mo-media-body"></div>' +
        '</div>' +
      '</div>' +

      /* Sub-panel 2: Deploy Ops */
      '<div id="mo-panel-ops" class="mo-section" hidden>' +
        '<div class="con-card">' +
          '<div class="con-toolbar">' +
            '<div class="mo-quick-links" id="mo-quick-links"></div>' +
            '<div class="mo-toolbar-spacer"></div>' +
            '<button type="button" id="mo-ops-refresh" class="con-btn con-btn--primary">刷新状态</button>' +
          '</div>' +
        '</div>' +

        '<div class="con-card">' +
          '<div class="mo-card-head">' +
            '<h3 class="mo-card-title">GitHub Pages 状态</h3>' +
            '<span id="mo-pages-badge" class="con-badge mo-badge-muted">未加载</span>' +
          '</div>' +
          '<div id="mo-pages-body"></div>' +
        '</div>' +

        '<div class="con-card">' +
          '<div class="mo-card-head">' +
            '<h3 class="mo-card-title">最近 10 次构建记录</h3>' +
            '<span id="mo-runs-count" class="mo-count"></span>' +
          '</div>' +
          '<div id="mo-runs-body"></div>' +
        '</div>' +
      '</div>';

    refs.panel = panel;
    refs.subtabs = panel.querySelectorAll("[data-mo-subtab]");
    refs.mediaSection = panel.querySelector("#mo-panel-media");
    refs.opsSection = panel.querySelector("#mo-panel-ops");
    refs.dropzone = panel.querySelector("#mo-dropzone");
    refs.fileInput = panel.querySelector("#mo-file-input");
    refs.uploadPanel = panel.querySelector("#mo-upload-panel");
    refs.uploadThumb = panel.querySelector("#mo-upload-thumb");
    refs.uploadDir = panel.querySelector("#mo-upload-dir");
    refs.uploadName = panel.querySelector("#mo-upload-name");
    refs.uploadTarget = panel.querySelector("#mo-upload-target");
    refs.uploadSize = panel.querySelector("#mo-upload-size");
    refs.uploadCancel = panel.querySelector("#mo-upload-cancel");
    refs.uploadSubmit = panel.querySelector("#mo-upload-submit");
    refs.dirGroup = panel.querySelector("#mo-dir-group");
    refs.searchInput = panel.querySelector("#mo-search-input");
    refs.mediaCount = panel.querySelector("#mo-media-count");
    refs.mediaRefresh = panel.querySelector("#mo-media-refresh");
    refs.mediaBody = panel.querySelector("#mo-media-body");
    refs.quickLinks = panel.querySelector("#mo-quick-links");
    refs.opsRefresh = panel.querySelector("#mo-ops-refresh");
    refs.pagesBadge = panel.querySelector("#mo-pages-badge");
    refs.pagesBody = panel.querySelector("#mo-pages-body");
    refs.runsCount = panel.querySelector("#mo-runs-count");
    refs.runsBody = panel.querySelector("#mo-runs-body");

    renderQuickLinks();
    bindEvents();
  }

  /* ---------- Sub-tab Switching ---------- */
  function switchSubtab(name) {
    state.activeSubtab = name;
    Array.prototype.forEach.call(refs.subtabs, function (btn) {
      var active = btn.getAttribute("data-mo-subtab") === name;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    if (name === "media") {
      refs.mediaSection.hidden = false;
      refs.opsSection.hidden = true;
      if (!state.mediaLoaded && !state.mediaLoading) {
        loadMediaDirectory(state.currentDir);
      }
    } else {
      refs.mediaSection.hidden = true;
      refs.opsSection.hidden = false;
      if (!state.opsLoaded && !state.opsLoading) {
        loadDeployOps();
      }
    }
  }

  /* ---------- Upload Flow ---------- */
  function clearSelectedFile() {
    state.selectedFile = null;
    if (state.previewUrl) {
      try { URL.revokeObjectURL(state.previewUrl); } catch (e) {}
      state.previewUrl = "";
    }
    if (refs.fileInput) refs.fileInput.value = "";
    if (refs.uploadThumb) refs.uploadThumb.removeAttribute("src");
    if (refs.uploadPanel) refs.uploadPanel.hidden = true;
  }

  function updateTargetPathPreview() {
    if (!state.selectedFile) return;
    var dir = refs.uploadDir.value || "images";
    var fallbackExt = extractExt(state.selectedFile.name, state.selectedFile.type);
    var safeName = sanitizeFilename(refs.uploadName.value, fallbackExt);
    refs.uploadTarget.textContent = "/" + dir + "/" + safeName;
  }

  function handlePickedFile(file) {
    if (!file) return;
    var ext = extractExt(file.name, file.type);
    if (!ext) {
      notify("仅支持 PNG、JPG、JPEG、WEBP、GIF、SVG 格式的图片", true);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      notify("图片体积超过 10 MB 限制，请压缩后再上传", true);
      return;
    }

    clearSelectedFile();
    state.selectedFile = file;
    try {
      state.previewUrl = URL.createObjectURL(file);
      refs.uploadThumb.src = state.previewUrl;
    } catch (e) {}

    refs.uploadDir.value = state.currentDir;
    refs.uploadName.value = sanitizeFilename(file.name, ext);
    refs.uploadSize.textContent = formatKB(file.size);
    updateTargetPathPreview();
    refs.uploadPanel.hidden = false;
  }

  function performUpload() {
    var C = getConsole();
    if (!C || typeof C.putBinaryFile !== "function") {
      notify("后台上传接口尚未就绪", true);
      return;
    }
    if (!state.selectedFile || state.uploading) return;

    var dir = refs.uploadDir.value || "images";
    var fallbackExt = extractExt(state.selectedFile.name, state.selectedFile.type);
    var cleanName = sanitizeFilename(refs.uploadName.value, fallbackExt);
    refs.uploadName.value = cleanName;
    updateTargetPathPreview();

    if (!isImageFileName(cleanName)) {
      notify("文件名必须包含有效图片扩展名", true);
      return;
    }

    var targetPath = dir + "/" + cleanName;
    var existing = state.currentDir === dir && state.files.some(function (f) {
      return f.path === targetPath;
    });
    if (existing && !window.confirm("目录中已存在同名文件 /" + targetPath + "，确定继续上传吗？")) {
      return;
    }

    state.uploading = true;
    refs.uploadSubmit.disabled = true;
    refs.uploadCancel.disabled = true;
    refs.uploadSubmit.textContent = "上传中...";

    readFileAsBase64(state.selectedFile)
      .then(function (base64) {
        return C.putBinaryFile(targetPath, base64, "chore(media): 上传图片 " + targetPath);
      })
      .then(function () {
        notify("图片已上传至 /" + targetPath);
        clearSelectedFile();
        setActiveDirButton(dir);
        loadMediaDirectory(dir);
      })
      .catch(function (err) {
        notify("上传失败：" + (err && err.message ? err.message : "未知错误"), true);
      })
      .finally(function () {
        state.uploading = false;
        refs.uploadSubmit.disabled = false;
        refs.uploadCancel.disabled = false;
        refs.uploadSubmit.textContent = "上传图片";
      });
  }

  /* ---------- Media Library Fetch & Render ---------- */
  function setActiveDirButton(dir) {
    state.currentDir = dir;
    var btns = refs.dirGroup.querySelectorAll("[data-mo-dir]");
    Array.prototype.forEach.call(btns, function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-mo-dir") === dir);
    });
    if (!state.selectedFile && refs.uploadDir) {
      refs.uploadDir.value = dir;
    }
  }

  function loadMediaDirectory(dir) {
    var C = getConsole();
    if (!C || typeof C.ghFetch !== "function") return;

    state.currentDir = dir;
    state.mediaLoading = true;
    state.mediaError = "";
    refs.mediaRefresh.disabled = true;
    refs.mediaCount.textContent = "";
    refs.mediaBody.innerHTML = '<div class="con-empty">正在加载目录图片...</div>';

    var apiPath =
      "/repos/" + encodeURIComponent(C.OWNER) + "/" + encodeURIComponent(C.REPO) +
      "/contents/" + encodeRepoPath(dir) + "?ref=" + encodeURIComponent(C.BRANCH);

    C.ghFetch(apiPath, { cache: "no-store" })
      .then(function (items) {
        var list = Array.isArray(items) ? items : [];
        state.files = list
          .filter(function (item) {
            return item && item.type === "file" && isImageFileName(item.name);
          })
          .sort(function (a, b) {
            return String(a.name).localeCompare(String(b.name), undefined, { sensitivity: "base" });
          });
        state.mediaLoaded = true;
        renderMediaGrid();
      })
      .catch(function (err) {
        var info = classifyGhError(err);
        state.files = [];
        if (info.code === 404) {
          state.mediaLoaded = true;
          state.mediaError = "";
          renderMediaGrid();
        } else {
          state.mediaLoaded = false;
          state.mediaError = info.message;
          refs.mediaBody.innerHTML = '<div class="con-empty">加载失败：' + esc(info.message) + "</div>";
        }
      })
      .finally(function () {
        state.mediaLoading = false;
        refs.mediaRefresh.disabled = false;
      });
  }

  function renderMediaGrid() {
    if (state.mediaError) {
      refs.mediaBody.innerHTML = '<div class="con-empty">加载失败：' + esc(state.mediaError) + "</div>";
      refs.mediaCount.textContent = "";
      return;
    }

    var q = (state.searchQuery || "").trim().toLowerCase();
    var filtered = state.files.filter(function (item) {
      if (!q) return true;
      return String(item.name || "").toLowerCase().indexOf(q) !== -1;
    });

    refs.mediaCount.textContent = q
      ? ("匹配 " + filtered.length + " / " + state.files.length + " 张")
      : ("共 " + state.files.length + " 张");

    if (!filtered.length) {
      refs.mediaBody.innerHTML =
        '<div class="con-empty">' +
        (q ? "未找到匹配该关键词的图片" : "当前目录下暂无图片") +
        "</div>";
      return;
    }

    var grid = document.createElement("div");
    grid.className = "con-media-grid";

    filtered.forEach(function (item) {
      var relPath = "/" + item.path;
      var imgSrc = safeHttpUrl(item.download_url) || ("/" + encodeRepoPath(item.path));

      var card = document.createElement("div");
      card.className = "con-media-item";

      var thumbLink = document.createElement("a");
      thumbLink.className = "mo-thumb-wrap";
      thumbLink.href = imgSrc;
      thumbLink.target = "_blank";
      thumbLink.rel = "noopener";
      thumbLink.title = "点击查看原图";

      var img = document.createElement("img");
      img.className = "mo-thumb";
      img.src = imgSrc;
      img.alt = item.name;
      img.loading = "lazy";
      img.addEventListener("error", function () {
        var fallback = "/" + encodeRepoPath(item.path);
        if (img.getAttribute("data-fallback-tried")) return;
        img.setAttribute("data-fallback-tried", "1");
        if (img.src !== fallback) img.src = fallback;
      });
      thumbLink.appendChild(img);

      var info = document.createElement("div");
      info.className = "mo-item-info";

      var nameEl = document.createElement("span");
      nameEl.className = "mo-item-name";
      nameEl.textContent = item.name;
      nameEl.title = relPath;

      var sizeEl = document.createElement("span");
      sizeEl.className = "mo-item-size";
      sizeEl.textContent = formatKB(item.size);

      info.appendChild(nameEl);
      info.appendChild(sizeEl);

      var actions = document.createElement("div");
      actions.className = "mo-item-actions";

      var copyPathBtn = document.createElement("button");
      copyPathBtn.type = "button";
      copyPathBtn.className = "con-btn";
      copyPathBtn.textContent = "复制路径";
      copyPathBtn.addEventListener("click", function () {
        copyText(relPath, "已复制路径：" + relPath);
      });

      var copyMdBtn = document.createElement("button");
      copyMdBtn.type = "button";
      copyMdBtn.className = "con-btn";
      copyMdBtn.textContent = "复制 Markdown";
      copyMdBtn.addEventListener("click", function () {
        var md = "![](" + relPath + ")";
        copyText(md, "已复制 Markdown：" + md);
      });

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "con-btn con-btn--danger";
      delBtn.textContent = "删除";
      delBtn.addEventListener("click", function () {
        handleDeleteMedia(item, delBtn);
      });

      actions.appendChild(copyPathBtn);
      actions.appendChild(copyMdBtn);
      actions.appendChild(delBtn);

      card.appendChild(thumbLink);
      card.appendChild(info);
      card.appendChild(actions);
      grid.appendChild(card);
    });

    refs.mediaBody.innerHTML = "";
    refs.mediaBody.appendChild(grid);
  }

  function handleDeleteMedia(item, btn) {
    var C = getConsole();
    if (!C || typeof C.deleteFile !== "function") {
      notify("后台删除接口尚未就绪", true);
      return;
    }
    if (!window.confirm("确定永久删除图片 /" + item.path + " 吗？此操作将直接提交到仓库。")) {
      return;
    }

    btn.disabled = true;
    btn.textContent = "删除中...";

    C.deleteFile(item.path, "chore(media): 删除图片 " + item.path, item.sha)
      .then(function () {
        notify("已删除图片 /" + item.path);
        state.files = state.files.filter(function (f) { return f.path !== item.path; });
        renderMediaGrid();
      })
      .catch(function (err) {
        btn.disabled = false;
        btn.textContent = "删除";
        notify("删除失败：" + (err && err.message ? err.message : "未知错误"), true);
      });
  }

  /* ---------- Deploy Ops Fetch & Render ---------- */
  function renderQuickLinks() {
    var C = getConsole();
    if (!C || !refs.quickLinks) return;
    var repoBase = "https://github.com/" + encodeURIComponent(C.OWNER) + "/" + encodeURIComponent(C.REPO);
    refs.quickLinks.innerHTML =
      '<a class="con-btn" href="' + esc(repoBase + "/actions") + '" target="_blank" rel="noopener">GitHub Actions</a>' +
      '<a class="con-btn" href="' + esc(repoBase + "/issues") + '" target="_blank" rel="noopener">Issues</a>' +
      '<a class="con-btn" href="' + esc(repoBase + "/pulls") + '" target="_blank" rel="noopener">Pull Requests</a>';
  }

  function loadDeployOps() {
    var C = getConsole();
    if (!C || typeof C.ghFetch !== "function") return;

    state.opsLoading = true;
    refs.opsRefresh.disabled = true;
    refs.opsRefresh.textContent = "刷新中...";
    refs.pagesBadge.className = "con-badge mo-badge-muted";
    refs.pagesBadge.textContent = "加载中";
    refs.pagesBody.innerHTML = '<div class="con-empty">正在查询 GitHub Pages 状态...</div>';
    refs.runsBody.innerHTML = '<div class="con-empty">正在加载工作流运行记录...</div>';

    var repoApi = "/repos/" + encodeURIComponent(C.OWNER) + "/" + encodeURIComponent(C.REPO);

    var pagesPromise = C.ghFetch(repoApi + "/pages", { cache: "no-store" })
      .then(function (data) {
        state.pagesData = data;
        state.pagesError = null;
      })
      .catch(function (err) {
        state.pagesData = null;
        state.pagesError = classifyGhError(err);
      });

    var runsPromise = C.ghFetch(repoApi + "/actions/runs?per_page=10", { cache: "no-store" })
      .then(function (data) {
        state.runsData = (data && Array.isArray(data.workflow_runs)) ? data.workflow_runs : [];
        state.runsError = null;
      })
      .catch(function (err) {
        state.runsData = [];
        state.runsError = classifyGhError(err);
      });

    Promise.all([pagesPromise, runsPromise])
      .then(function () {
        state.opsLoaded = true;
        renderPagesCard();
        renderRunsTable();
      })
      .finally(function () {
        state.opsLoading = false;
        refs.opsRefresh.disabled = false;
        refs.opsRefresh.textContent = "刷新状态";
      });
  }

  function getPagesBadgeInfo(status) {
    if (status === "built") return { label: "已构建", cls: "mo-badge-ok" };
    if (status === "building") return { label: "构建中", cls: "mo-badge-run" };
    if (status === "errored") return { label: "构建失败", cls: "mo-badge-err" };
    return { label: "状态未知", cls: "mo-badge-muted" };
  }

  function renderPagesCard() {
    var C = getConsole();
    var defaultSiteUrl = C ? ("https://" + C.OWNER.toLowerCase() + ".github.io/") : window.location.origin;

    if (state.pagesError) {
      var badgeText = state.pagesError.code === 403 ? "权限受限" : (state.pagesError.code === 404 ? "未启用" : "查询异常");
      refs.pagesBadge.className = "con-badge mo-badge-muted";
      refs.pagesBadge.textContent = badgeText;
      refs.pagesBody.innerHTML =
        '<div class="mo-pages-grid">' +
          '<div class="mo-pages-stat">' +
            '<span class="mo-pages-label">站点地址</span>' +
            '<span class="mo-pages-val"><a href="' + esc(defaultSiteUrl) + '" target="_blank" rel="noopener">' + esc(defaultSiteUrl) + '</a></span>' +
          '</div>' +
          '<div class="mo-pages-stat">' +
            '<span class="mo-pages-label">接口状态</span>' +
            '<span class="mo-pages-val">' + esc(state.pagesError.message) + '</span>' +
          '</div>' +
        '</div>' +
        (state.pagesError.code === 403
          ? '<div class="mo-notice">如需查看完整 GitHub Pages 构建配置，请在 GitHub 令牌中授予 Pages 只读权限。</div>'
          : "");
      return;
    }

    var p = state.pagesData || {};
    var badge = getPagesBadgeInfo(p.status);
    refs.pagesBadge.className = "con-badge " + badge.cls;
    refs.pagesBadge.textContent = badge.label;

    var siteUrl = safeHttpUrl(p.html_url) || defaultSiteUrl;
    var buildType = p.build_type === "workflow" ? "GitHub Actions" : (p.build_type === "legacy" ? "分支自动构建" : "默认构建");
    var sourceDesc = p.source && p.source.branch
      ? (p.source.branch + (p.source.path ? " " + p.source.path : ""))
      : (C ? C.BRANCH : "main");
    var httpsText = p.https_enforced === true ? "已启用" : (p.https_enforced === false ? "未启用" : "-");

    refs.pagesBody.innerHTML =
      '<div class="mo-pages-grid">' +
        '<div class="mo-pages-stat">' +
          '<span class="mo-pages-label">站点地址</span>' +
          '<span class="mo-pages-val"><a href="' + esc(siteUrl) + '" target="_blank" rel="noopener">' + esc(siteUrl) + '</a></span>' +
        '</div>' +
        '<div class="mo-pages-stat">' +
          '<span class="mo-pages-label">构建方式</span>' +
          '<span class="mo-pages-val">' + esc(buildType) + '</span>' +
        '</div>' +
        '<div class="mo-pages-stat">' +
          '<span class="mo-pages-label">发布源</span>' +
          '<span class="mo-pages-val">' + esc(sourceDesc) + '</span>' +
        '</div>' +
        '<div class="mo-pages-stat">' +
          '<span class="mo-pages-label">强制 HTTPS</span>' +
          '<span class="mo-pages-val">' + esc(httpsText) + '</span>' +
        '</div>' +
      '</div>';
  }

  function getRunStatusBadge(run) {
    var st = String(run.status || "").toLowerCase();
    var conc = String(run.conclusion || "").toLowerCase();

    if (st && st !== "completed") {
      return { label: "运行中", cls: "mo-badge-run" };
    }
    if (conc === "success") {
      return { label: "成功", cls: "mo-badge-ok" };
    }
    if (conc === "failure" || conc === "timed_out" || conc === "startup_failure" || conc === "action_required") {
      return { label: "失败", cls: "mo-badge-err" };
    }
    if (conc === "cancelled") {
      return { label: "已取消", cls: "mo-badge-muted" };
    }
    if (conc === "skipped") {
      return { label: "已跳过", cls: "mo-badge-muted" };
    }
    return { label: "运行中", cls: "mo-badge-run" };
  }

  function renderRunsTable() {
    if (state.runsError) {
      refs.runsCount.textContent = "";
      refs.runsBody.innerHTML =
        '<div class="con-empty">' +
          esc(state.runsError.message) +
          (state.runsError.code === 403 ? "，请确认 GitHub 令牌包含 Actions 只读权限" : "") +
        "</div>";
      return;
    }

    var runs = state.runsData || [];
    refs.runsCount.textContent = "共 " + runs.length + " 条";

    if (!runs.length) {
      refs.runsBody.innerHTML = '<div class="con-empty">暂无最近工作流运行记录</div>';
      return;
    }

    var rowsHtml = runs.map(function (run) {
      var wfName = run.name || "工作流";
      var rawMsg = (run.head_commit && run.head_commit.message) || run.display_title || "-";
      var firstLine = String(rawMsg).split(/\r?\n/)[0].trim() || "-";
      var badge = getRunStatusBadge(run);
      var timeIso = run.updated_at || run.created_at || "";
      var relTime = formatRelativeTime(timeIso);
      var fullTime = formatFullTime(timeIso);
      var logUrl = safeHttpUrl(run.html_url);

      return (
        "<tr>" +
          "<td>" + esc(wfName) + "</td>" +
          '<td><span class="mo-commit-msg" title="' + esc(firstLine) + '">' + esc(firstLine) + "</span></td>" +
          '<td><span class="con-badge ' + badge.cls + '">' + esc(badge.label) + "</span></td>" +
          '<td title="' + esc(fullTime) + '">' + esc(relTime) + "</td>" +
          "<td>" +
            (logUrl
              ? '<a class="mo-link" href="' + esc(logUrl) + '" target="_blank" rel="noopener">查看日志</a>'
              : "-") +
          "</td>" +
        "</tr>"
      );
    }).join("");

    refs.runsBody.innerHTML =
      '<div class="mo-table-wrap">' +
        '<table class="con-table">' +
          "<thead>" +
            "<tr>" +
              "<th>工作流</th>" +
              "<th>提交信息</th>" +
              "<th>状态</th>" +
              "<th>时间</th>" +
              "<th>日志</th>" +
            "</tr>" +
          "</thead>" +
          "<tbody>" + rowsHtml + "</tbody>" +
        "</table>" +
      "</div>";
  }

  /* ---------- Event Binding ---------- */
  function bindEvents() {
    Array.prototype.forEach.call(refs.subtabs, function (btn) {
      btn.addEventListener("click", function () {
        switchSubtab(btn.getAttribute("data-mo-subtab"));
      });
    });

    // Directory switcher
    refs.dirGroup.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-mo-dir]");
      if (!btn) return;
      var dir = btn.getAttribute("data-mo-dir");
      if (!dir) return;
      setActiveDirButton(dir);
      loadMediaDirectory(dir);
    });

    // Filename filter
    refs.searchInput.addEventListener("input", function () {
      state.searchQuery = refs.searchInput.value || "";
      renderMediaGrid();
    });

    refs.mediaRefresh.addEventListener("click", function () {
      loadMediaDirectory(state.currentDir);
    });

    // Dropzone click & keyboard
    refs.dropzone.addEventListener("click", function () {
      if (state.uploading) return;
      refs.fileInput.click();
    });
    refs.dropzone.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (!state.uploading) refs.fileInput.click();
      }
    });

    // File input change
    refs.fileInput.addEventListener("change", function () {
      var file = refs.fileInput.files && refs.fileInput.files[0];
      if (file) handlePickedFile(file);
    });

    // Drag and drop events
    ["dragenter", "dragover"].forEach(function (evName) {
      refs.dropzone.addEventListener(evName, function (e) {
        e.preventDefault();
        e.stopPropagation();
        refs.dropzone.classList.add("is-dragover");
      });
    });
    ["dragleave", "dragend"].forEach(function (evName) {
      refs.dropzone.addEventListener(evName, function (e) {
        e.preventDefault();
        e.stopPropagation();
        refs.dropzone.classList.remove("is-dragover");
      });
    });
    refs.dropzone.addEventListener("drop", function (e) {
      e.preventDefault();
      e.stopPropagation();
      refs.dropzone.classList.remove("is-dragover");
      if (state.uploading) return;
      var dt = e.dataTransfer;
      var file = dt && dt.files && dt.files[0];
      if (file) handlePickedFile(file);
    });

    // Upload form inputs & actions
    refs.uploadDir.addEventListener("change", updateTargetPathPreview);
    refs.uploadName.addEventListener("input", updateTargetPathPreview);
    refs.uploadName.addEventListener("blur", function () {
      if (!state.selectedFile) return;
      var ext = extractExt(state.selectedFile.name, state.selectedFile.type);
      refs.uploadName.value = sanitizeFilename(refs.uploadName.value, ext);
      updateTargetPathPreview();
    });
    refs.uploadCancel.addEventListener("click", clearSelectedFile);
    refs.uploadSubmit.addEventListener("click", performUpload);

    // Ops refresh
    refs.opsRefresh.addEventListener("click", loadDeployOps);
  }

  /* ---------- Mount & Registration ---------- */
  function mount(panelArg) {
    var panel = (panelArg && panelArg.nodeType === 1)
      ? panelArg
      : document.getElementById("panel-media");
    if (!panel) return;

    if (!state.mounted) {
      state.mounted = true;
      buildShell(panel);
    }

    if (state.activeSubtab === "media") {
      if (!state.mediaLoaded && !state.mediaLoading) {
        loadMediaDirectory(state.currentDir);
      }
    } else if (!state.opsLoaded && !state.opsLoading) {
      loadDeployOps();
    }
  }

  function register() {
    var C = getConsole();
    if (C && typeof C.onTab === "function") {
      C.onTab("media", mount);
      return true;
    }
    return false;
  }

  if (!register()) {
    document.addEventListener("DOMContentLoaded", register);
  }
})();
