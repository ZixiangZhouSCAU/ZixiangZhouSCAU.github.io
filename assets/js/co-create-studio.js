/* ============================================================
   《龙门下》共创者在线工作台逻辑 (/co-create/)
   - 共创 Key 登录（无 GitHub 账号门槛）
   - 创作者公开名片与隐私开关（学校 / 专业 / 自定义标签独立控制）
   - Vditor 所见即所得编辑 + 读者提问引用 + 自动创建审稿 PR
   ============================================================ */
(function () {
  "use strict";

  var KEY_STORAGE = "lmx_cocreate_key";
  var API_STORAGE = "lmx_cocreate_api_base";
  var DRAFT_PREFIX = "lmx_cocreate_draft_";

  var cfg = window.LMX_COCREATE_CONFIG || {};
  var bookData = window.LMX_BOOK_DATA || { parts: [] };

  var state = {
    apiBase: "",
    keyCode: "",
    keyInfo: null,
    profile: {
      name: "",
      school: "",
      show_school: false,
      major: "",
      show_major: false,
      tag: "",
      show_tag: false,
      link: ""
    },
    chapters: [],
    questions: [],
    currentSlug: "",
    frontmatter: "",
    originalBody: "",
    isDirty: false,
    editMode: "wysiwyg",
    vditor: null,
    vditorReady: false,
    pendingBody: null,
    suppressInput: false
  };

  function $(id) { return document.getElementById(id); }

  var els = {
    loginView: $("cc-login-view"),
    workspaceView: $("cc-workspace-view"),
    loginForm: $("cc-login-form"),
    keyInput: $("cc-key-input"),
    rememberKey: $("cc-remember-key"),
    loginError: $("cc-login-error"),
    loginBtn: $("cc-login-btn"),
    copyApplyBtn: $("cc-copy-apply-btn"),
    apiBaseInput: $("cc-api-base-input"),
    loginThemeBtn: $("cc-login-theme-btn"),
    sidebarToggle: $("cc-sidebar-toggle"),
    sidebar: $("cc-sidebar"),
    currentChapter: $("cc-current-chapter"),
    dirtyBadge: $("cc-dirty-badge"),
    profileBtn: $("cc-profile-btn"),
    submitOpenBtn: $("cc-submit-open-btn"),
    themeBtn: $("cc-theme-btn"),
    logoutBtn: $("cc-logout-btn"),
    pillName: $("cc-pill-name"),
    pillBadges: $("cc-pill-badges"),
    pillEditBtn: $("cc-pill-edit-btn"),
    chapterList: $("cc-chapter-list"),
    questionPanel: $("cc-question-panel"),
    questionList: $("cc-question-list"),
    refreshQBtn: $("cc-refresh-q-btn"),
    keyMeta: $("cc-key-meta"),
    editorWorkspace: $("cc-editor-workspace"),
    wysiwygPane: $("cc-wysiwyg-pane"),
    wysiwygEmpty: $("cc-wysiwyg-empty"),
    vditorHost: $("cc-vditor-host"),
    sourcePane: $("cc-source-pane"),
    mdEditor: $("cc-md-editor"),
    wordCount: $("cc-word-count"),
    draftHint: $("cc-draft-hint"),
    profileModal: $("cc-profile-modal"),
    profileClose: $("cc-profile-close"),
    profileCancel: $("cc-profile-cancel"),
    profileForm: $("cc-profile-form"),
    prevName: $("cc-prev-name"),
    prevBadges: $("cc-prev-badges"),
    profName: $("cc-prof-name"),
    profSchool: $("cc-prof-school"),
    profShowSchool: $("cc-prof-show-school"),
    profMajor: $("cc-prof-major"),
    profShowMajor: $("cc-prof-show-major"),
    profTag: $("cc-prof-tag"),
    profShowTag: $("cc-prof-show-tag"),
    profLink: $("cc-prof-link"),
    submitModal: $("cc-submit-modal"),
    submitClose: $("cc-submit-close"),
    submitCancel: $("cc-submit-cancel"),
    submitForm: $("cc-submit-form"),
    submitChapterName: $("cc-submit-chapter-name"),
    submitProfileLine: $("cc-submit-profile-line"),
    submitEditProfile: $("cc-submit-edit-profile"),
    submitSummary: $("cc-submit-summary"),
    submitIssue: $("cc-submit-issue"),
    submitConfirmBtn: $("cc-submit-confirm-btn"),
    successModal: $("cc-success-modal"),
    successClose: $("cc-success-close"),
    successOk: $("cc-success-ok"),
    successMsg: $("cc-success-msg"),
    successPrLink: $("cc-success-pr-link"),
    toast: $("cc-toast")
  };

  function showEl(el) { if (!el) return; el.hidden = false; el.classList.remove("is-hidden"); }
  function hideEl(el) { if (!el) return; el.hidden = true; el.classList.add("is-hidden"); }

  function toast(msg, isError) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.style.background = isError ? "#c92a2a" : "";
    showEl(els.toast);
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { hideEl(els.toast); }, 3200);
  }

  function resolveApiBase() {
    var inputVal = els.apiBaseInput ? els.apiBaseInput.value.trim() : "";
    var saved = "";
    try { saved = localStorage.getItem(API_STORAGE) || ""; } catch (e) {}
    var base = inputVal || cfg.apiBase || saved || "";
    return base.replace(/\/+$/, "");
  }

  function apiFetch(path, options) {
    var base = state.apiBase || resolveApiBase();
    if (!base) {
      return Promise.reject(new Error("尚未配置共创网关地址（请在 _config.yml 设置 longmenxia_api_base，或在下方「网关配置说明」填入网关 URL）"));
    }
    var opts = options || {};
    var headers = Object.assign({ "Accept": "application/json" }, opts.headers || {});
    if (state.keyCode) headers["X-CoCreate-Key"] = state.keyCode;
    if (opts.body && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json; charset=utf-8";
    }
    return fetch(base + path, Object.assign({}, opts, { headers: headers }))
      .then(function (resp) {
        return resp.json().catch(function () { return {}; }).then(function (data) {
          if (!resp.ok || data.ok === false) {
            throw new Error(data.error || ("请求失败（HTTP " + resp.status + "）"));
          }
          return data;
        });
      });
  }

  function splitFrontmatter(raw) {
    var m = (raw || "").match(/^(---\r?\n[\s\S]*?\r?\n---\r?\n?)([\s\S]*)$/);
    if (!m) return { fm: "", body: raw || "" };
    return { fm: m[1], body: m[2] };
  }

  function getChapterTitleBySlug(slug) {
    var parts = bookData.parts || [];
    for (var i = 0; i < parts.length; i++) {
      var chs = parts[i].chapters || [];
      for (var j = 0; j < chs.length; j++) {
        if (chs[j].slug === slug) return chs[j].title;
      }
    }
    return slug;
  }

  /* ---------- Theme ---------- */
  function getTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function toggleTheme() {
    var next = getTheme() === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("site-theme", next); } catch (e) {}
    if (state.vditor && state.vditorReady) {
      state.vditor.setTheme(next === "dark" ? "dark" : "classic", next === "dark" ? "dark" : "light");
    }
  }

  /* ---------- Profile Rendering ---------- */
  function buildBadgeNodes(container, p) {
    container.innerHTML = "";
    var count = 0;
    if (p.show_school && p.school) {
      var s = document.createElement("span");
      s.className = "cc-badge cc-badge--school";
      s.innerHTML = '<i class="fas fa-university"></i> ';
      s.appendChild(document.createTextNode(p.school));
      container.appendChild(s);
      count++;
    }
    if (p.show_major && p.major) {
      var m = document.createElement("span");
      m.className = "cc-badge cc-badge--major";
      m.innerHTML = '<i class="fas fa-compass"></i> ';
      m.appendChild(document.createTextNode(p.major));
      container.appendChild(m);
      count++;
    }
    if (p.show_tag && p.tag) {
      var t = document.createElement("span");
      t.className = "cc-badge cc-badge--tag";
      t.innerHTML = '<i class="fas fa-tag"></i> ';
      t.appendChild(document.createTextNode(p.tag));
      container.appendChild(t);
      count++;
    }
    if (!count) {
      var n = document.createElement("span");
      n.className = "cc-badge";
      n.textContent = "仅公开署名（学校/专业/标签均隐藏）";
      container.appendChild(n);
    }
  }

  function renderProfilePill() {
    els.pillName.textContent = state.profile.name || "共创作者";
    buildBadgeNodes(els.pillBadges, state.profile);
  }

  function readProfileModalDraft() {
    return {
      name: (els.profName.value || "").trim() || "匿名共创者",
      school: (els.profSchool.value || "").trim(),
      show_school: !!els.profShowSchool.checked,
      major: (els.profMajor.value || "").trim(),
      show_major: !!els.profShowMajor.checked,
      tag: (els.profTag.value || "").trim(),
      show_tag: !!els.profShowTag.checked,
      link: (els.profLink.value || "").trim()
    };
  }

  function syncProfilePreview() {
    var draft = readProfileModalDraft();
    els.prevName.textContent = draft.name;
    buildBadgeNodes(els.prevBadges, draft);
  }

  function openProfileModal() {
    var p = state.profile;
    els.profName.value = p.name || "";
    els.profSchool.value = p.school || "";
    els.profShowSchool.checked = !!p.show_school;
    els.profMajor.value = p.major || "";
    els.profShowMajor.checked = !!p.show_major;
    els.profTag.value = p.tag || "";
    els.profShowTag.checked = !!p.show_tag;
    els.profLink.value = p.link || "";
    syncProfilePreview();
    showEl(els.profileModal);
  }

  /* ---------- Editor & Draft ---------- */
  function getCurrentBody() {
    if (state.editMode === "wysiwyg" && state.vditor && state.vditorReady) {
      return state.vditor.getValue();
    }
    return els.mdEditor.value;
  }

  function setCurrentBody(text) {
    state.suppressInput = true;
    els.mdEditor.value = text || "";
    if (state.vditor && state.vditorReady) {
      state.vditor.setValue(text || "");
    } else {
      state.pendingBody = text || "";
    }
    setTimeout(function () { state.suppressInput = false; }, 60);
    updateWordCount(text || "");
  }

  function updateWordCount(text) {
    var clean = (text || "").replace(/\s+/g, "");
    els.wordCount.textContent = clean.length + " 字";
  }

  function markDirty(dirty) {
    state.isDirty = dirty;
    if (dirty) showEl(els.dirtyBadge);
    else hideEl(els.dirtyBadge);
    els.submitOpenBtn.disabled = !state.currentSlug;
  }

  function saveLocalDraft() {
    if (!state.currentSlug) return;
    try {
      localStorage.setItem(DRAFT_PREFIX + state.currentSlug, getCurrentBody());
      els.draftHint.textContent = "本地草稿已自动暂存 · " + new Date().toLocaleTimeString();
    } catch (e) {}
  }

  function initVditor() {
    if (state.vditor || !window.Vditor) return;
    var dark = getTheme() === "dark";
    state.vditor = new window.Vditor("cc-vditor-host", {
      mode: "ir",
      height: "100%",
      lang: "zh_CN",
      theme: dark ? "dark" : "classic",
      preview: { theme: { current: dark ? "dark" : "light" } },
      cache: { enable: false },
      placeholder: "在这里直接像写笔记一样共创《龙门下》...",
      toolbar: [
        "headings", "bold", "italic", "strike", "|",
        "list", "ordered-list", "quote", "table", "code", "link", "|",
        "undo", "redo", "outline"
      ],
      input: function (val) {
        if (state.suppressInput) return;
        els.mdEditor.value = val;
        updateWordCount(val);
        markDirty(val !== state.originalBody);
        saveLocalDraft();
      },
      after: function () {
        state.vditorReady = true;
        if (state.pendingBody !== null) {
          setCurrentBody(state.pendingBody);
          state.pendingBody = null;
        }
      }
    });
  }

  function setEditMode(mode) {
    if (mode === state.editMode) return;
    var body = getCurrentBody();
    state.editMode = mode;
    document.querySelectorAll(".view-btn").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-view") === mode);
    });
    if (mode === "source") {
      hideEl(els.wysiwygPane);
      showEl(els.sourcePane);
      els.mdEditor.value = body;
    } else {
      hideEl(els.sourcePane);
      showEl(els.wysiwygPane);
      setCurrentBody(body);
    }
  }

  /* ---------- Chapters & Questions ---------- */
  function renderChapterTree() {
    els.chapterList.innerHTML = "";
    var bySlug = {};
    state.chapters.forEach(function (c) { bySlug[c.slug] = c; });
    if (!state.chapters.length) {
      els.chapterList.innerHTML = '<li class="file-list__empty">当前共创 Key 暂无可编辑章节</li>';
      return;
    }

    (bookData.parts || []).forEach(function (part) {
      var matched = (part.chapters || []).filter(function (ch) { return !!bySlug[ch.slug]; });
      if (!matched.length) return;

      var partLi = document.createElement("li");
      partLi.className = "tree-part";
      var head = document.createElement("div");
      head.className = "tree-part__head tree-part__head--static";
      head.textContent = part.label + " · " + part.title;
      partLi.appendChild(head);

      var ul = document.createElement("ul");
      ul.className = "tree-part__list";
      matched.forEach(function (ch) {
        var li = document.createElement("li");
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "file-item" + (state.currentSlug === ch.slug ? " is-active" : "");
        btn.innerHTML = '<span class="file-item__name"></span>';
        btn.querySelector(".file-item__name").textContent = ch.title;
        btn.addEventListener("click", function () { openChapter(ch.slug); });
        li.appendChild(btn);
        ul.appendChild(li);
      });
      partLi.appendChild(ul);
      els.chapterList.appendChild(partLi);
    });
  }

  function openChapter(slug) {
    if (state.isDirty && state.currentSlug && state.currentSlug !== slug) {
      if (!window.confirm("当前章节有未提交的修改（已本地暂存），确定切换章节吗？")) return;
    }
    toast("正在加载章节...");
    apiFetch("/api/co-create/file?slug=" + encodeURIComponent(slug))
      .then(function (data) {
        var split = splitFrontmatter(data.content);
        state.currentSlug = slug;
        state.frontmatter = split.fm;
        state.originalBody = split.body;

        var bodyToLoad = split.body;
        try {
          var savedDraft = localStorage.getItem(DRAFT_PREFIX + slug);
          if (savedDraft && savedDraft !== split.body) {
            if (window.confirm("检测到本章节有上次未提交的本地草稿，是否恢复草稿？")) {
              bodyToLoad = savedDraft;
            }
          }
        } catch (e) {}

        hideEl(els.wysiwygEmpty);
        initVditor();
        els.mdEditor.disabled = false;
        setCurrentBody(bodyToLoad);
        els.currentChapter.textContent = getChapterTitleBySlug(slug);
        markDirty(bodyToLoad !== state.originalBody);
        els.submitOpenBtn.disabled = false;
        renderChapterTree();
        loadQuestions(slug);
      })
      .catch(function (err) {
        toast(err.message, true);
      });
  }

  function loadQuestions(chapterSlug) {
    els.questionList.innerHTML = '<li class="file-list__empty">正在加载读者提问...</li>';
    var q = chapterSlug ? ("?chapter=" + encodeURIComponent(chapterSlug)) : "";
    apiFetch("/api/questions" + q)
      .then(function (data) {
        state.questions = data.items || [];
        renderQuestions();
      })
      .catch(function () {
        els.questionList.innerHTML = '<li class="file-list__empty">暂未拉取到读者提问</li>';
      });
  }

  function renderQuestions() {
    els.questionList.innerHTML = "";
    if (!state.questions.length) {
      els.questionList.innerHTML = '<li class="file-list__empty">本章暂无待解答的读者提问</li>';
      return;
    }
    state.questions.forEach(function (item) {
      var li = document.createElement("li");
      li.className = "cc-q-item";

      var title = document.createElement("div");
      title.className = "cc-q-item__title";
      title.textContent = "#" + item.number + " " + item.title;

      var meta = document.createElement("div");
      meta.className = "cc-q-item__meta";
      var info = document.createElement("span");
      info.textContent = item.asker + " · +" + item.votes + " 同问";

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cc-q-insert-btn";
      btn.textContent = "引用到正文";
      btn.addEventListener("click", function () {
        if (!state.currentSlug) {
          toast("请先打开一个授权章节", true);
          return;
        }
        var snippet = "\n\n### Q：" + item.title + "\n\n> 提问者：" + item.asker + "（#" + item.number + "）\n\n在这里写下你的真实解答...\n";
        var next = getCurrentBody() + snippet;
        setCurrentBody(next);
        markDirty(true);
        saveLocalDraft();
        toast("已插入读者问题 #" + item.number);
      });

      meta.appendChild(info);
      meta.appendChild(btn);
      li.appendChild(title);
      li.appendChild(meta);
      els.questionList.appendChild(li);
    });
  }

  /* ---------- Login & Submit ---------- */
  function enterWorkspace(keyCode, remember) {
    state.apiBase = resolveApiBase();
    state.keyCode = keyCode.trim().toUpperCase();
    els.loginBtn.disabled = true;
    hideEl(els.loginError);

    apiFetch("/api/co-create/verify", { method: "POST" })
      .then(function (data) {
        state.keyInfo = data.key;
        state.profile = Object.assign({}, state.profile, data.key.profile || {});
        if (remember) {
          try {
            localStorage.setItem(KEY_STORAGE, state.keyCode);
            if (state.apiBase) localStorage.setItem(API_STORAGE, state.apiBase);
          } catch (e) {}
        }
        renderProfilePill();
        var exp = data.key.expiresAt ? data.key.expiresAt.slice(0, 10) : "长期";
        els.keyMeta.textContent = "Key 有效期至 " + exp;
        hideEl(els.loginView);
        showEl(els.workspaceView);
        return apiFetch("/api/co-create/chapters");
      })
      .then(function (data) {
        state.chapters = data.chapters || [];
        renderChapterTree();
        loadQuestions("");
        if (state.chapters.length === 1) {
          openChapter(state.chapters[0].slug);
        }
      })
      .catch(function (err) {
        els.loginError.textContent = err.message;
        showEl(els.loginError);
      })
      .finally(function () {
        els.loginBtn.disabled = false;
      });
  }

  function openSubmitModal() {
    if (!state.currentSlug) return;
    els.submitChapterName.textContent = getChapterTitleBySlug(state.currentSlug);
    var parts = [state.profile.name || "共创作者"];
    if (state.profile.show_school && state.profile.school) parts.push(state.profile.school);
    if (state.profile.show_major && state.profile.major) parts.push(state.profile.major);
    if (state.profile.show_tag && state.profile.tag) parts.push(state.profile.tag);
    els.submitProfileLine.textContent = parts.join(" · ");

    els.submitIssue.innerHTML = '<option value="">未关联特定读者提问</option>';
    state.questions.forEach(function (q) {
      var opt = document.createElement("option");
      opt.value = String(q.number);
      opt.textContent = "#" + q.number + " " + q.title;
      els.submitIssue.appendChild(opt);
    });
    showEl(els.submitModal);
  }

  /* ---------- Event Bindings ---------- */
  els.loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var code = (els.keyInput.value || "").trim();
    if (!code) return;
    enterWorkspace(code, els.rememberKey.checked);
  });

  els.copyApplyBtn.addEventListener("click", function () {
    var tpl = "你好！我想申请《龙门下》共创 Key：\n- 署名/昵称：\n- 想参与的章节或主题：\n- 个人经历简介（届次/去向/赛道）：";
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(tpl).then(function () {
        toast("已复制申请模板，发给主编微信或邮箱即可");
      });
    } else {
      window.prompt("复制以下申请模板：", tpl);
    }
  });

  els.loginThemeBtn.addEventListener("click", toggleTheme);
  els.themeBtn.addEventListener("click", toggleTheme);

  els.sidebarToggle.addEventListener("click", function () {
    els.sidebar.classList.toggle("is-collapsed");
  });

  document.querySelectorAll(".view-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setEditMode(btn.getAttribute("data-view"));
    });
  });

  document.querySelectorAll("[data-side-tab]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var tab = btn.getAttribute("data-side-tab");
      document.querySelectorAll("[data-side-tab]").forEach(function (b) {
        b.classList.toggle("is-active", b === btn);
      });
      if (tab === "questions") {
        hideEl(els.chapterList);
        showEl(els.questionPanel);
      } else {
        hideEl(els.questionPanel);
        showEl(els.chapterList);
      }
    });
  });

  els.mdEditor.addEventListener("input", function () {
    if (state.suppressInput) return;
    var val = els.mdEditor.value;
    updateWordCount(val);
    markDirty(val !== state.originalBody);
    saveLocalDraft();
  });

  els.profileBtn.addEventListener("click", openProfileModal);
  els.pillEditBtn.addEventListener("click", openProfileModal);
  els.profileClose.addEventListener("click", function () { hideEl(els.profileModal); });
  els.profileCancel.addEventListener("click", function () { hideEl(els.profileModal); });

  [els.profName, els.profSchool, els.profShowSchool, els.profMajor, els.profShowMajor, els.profTag, els.profShowTag].forEach(function (el) {
    el.addEventListener("input", syncProfilePreview);
    el.addEventListener("change", syncProfilePreview);
  });

  els.profileForm.addEventListener("submit", function (e) {
    e.preventDefault();
    state.profile = readProfileModalDraft();
    renderProfilePill();
    hideEl(els.profileModal);
    toast("名片设置已更新，将在你提交审稿时同步生效");
  });

  els.submitOpenBtn.addEventListener("click", openSubmitModal);
  els.submitClose.addEventListener("click", function () { hideEl(els.submitModal); });
  els.submitCancel.addEventListener("click", function () { hideEl(els.submitModal); });
  els.submitEditProfile.addEventListener("click", function () {
    hideEl(els.submitModal);
    openProfileModal();
  });

  els.submitForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var summary = (els.submitSummary.value || "").trim();
    if (!summary) return;

    els.submitConfirmBtn.disabled = true;
    var fullMarkdown = state.frontmatter + getCurrentBody();
    apiFetch("/api/co-create/submit", {
      method: "POST",
      body: JSON.stringify({
        slug: state.currentSlug,
        content: fullMarkdown,
        summary: summary,
        resolvesIssue: els.submitIssue.value ? parseInt(els.submitIssue.value, 10) : 0,
        profile: state.profile
      })
    })
      .then(function (data) {
        hideEl(els.submitModal);
        try { localStorage.removeItem(DRAFT_PREFIX + state.currentSlug); } catch (err) {}
        state.originalBody = getCurrentBody();
        markDirty(false);
        els.submitSummary.value = "";
        els.successMsg.textContent = "已成功生成审稿单 #" + data.pr.number + "！主编审核合并后，你的内容与公开名片将自动上线。";
        els.successPrLink.href = data.pr.url;
        showEl(els.successModal);
      })
      .catch(function (err) {
        toast(err.message, true);
      })
      .finally(function () {
        els.submitConfirmBtn.disabled = false;
      });
  });

  els.successClose.addEventListener("click", function () { hideEl(els.successModal); });
  els.successOk.addEventListener("click", function () { hideEl(els.successModal); });
  els.refreshQBtn.addEventListener("click", function () { loadQuestions(state.currentSlug); });

  els.logoutBtn.addEventListener("click", function () {
    try { localStorage.removeItem(KEY_STORAGE); } catch (e) {}
    state.keyCode = "";
    state.keyInfo = null;
    state.currentSlug = "";
    hideEl(els.workspaceView);
    showEl(els.loginView);
    toast("已退出共创工作台");
  });

  /* ---------- Bootstrap ---------- */
  (function init() {
    var savedApi = "";
    try { savedApi = localStorage.getItem(API_STORAGE) || ""; } catch (e) {}
    if (els.apiBaseInput) {
      els.apiBaseInput.value = cfg.apiBase || savedApi || "";
    }
    var params = new URLSearchParams(window.location.search);
    var urlKey = params.get("key");
    if (urlKey) {
      els.keyInput.value = urlKey.trim().toUpperCase();
      return;
    }
    try {
      var savedKey = localStorage.getItem(KEY_STORAGE);
      if (savedKey) {
        els.keyInput.value = savedKey;
        if (resolveApiBase()) {
          enterWorkspace(savedKey, true);
        }
      }
    } catch (e) {}
  })();
})();
