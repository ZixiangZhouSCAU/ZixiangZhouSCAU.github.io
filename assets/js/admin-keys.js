/* ============================================================
   主编后台「共创 Key 管理」独立面板 (/admin/)
   - 连接 co-create-gateway 网关
   - 一键签发共创 Key（支持全书授权或指定单章授权）
   - 一键复制带 Key 的专属邀请链接与话术
   - 查看所有 Key 的名片设置、提交次数与有效期，支持一键吊销
   ============================================================ */
(function () {
  "use strict";

  var API_STORE = "lmx_admin_api_base";
  var SECRET_STORE = "lmx_admin_secret";

  function $(id) { return document.getElementById(id); }

  var keysView = $("keys-view");
  if (!keysView) return;

  var editorMain = $("editor-main");
  var analyticsView = $("analytics-view");
  var apiInput = $("keys-api-base");
  var secretInput = $("keys-admin-secret");
  var connectBtn = $("keys-connect-btn");
  var refreshBtn = $("keys-refresh-btn");
  var createForm = $("keys-create-form");
  var labelInput = $("keys-new-label");
  var daysInput = $("keys-new-days");
  var scopeMode = $("keys-scope-mode");
  var chapterCheckboxesWrap = $("keys-chapter-checks");
  var createBtn = $("keys-create-btn");
  var inviteBox = $("keys-invite-result");
  var inviteText = $("keys-invite-text");
  var inviteCopyBtn = $("keys-invite-copy-btn");
  var listBody = $("keys-table-body");
  var statusBadge = $("keys-status-badge");

  var bookData = window.LMX_BOOK_DATA || { parts: [] };
  var defaultApi = (window.LMX_ADMIN_API_BASE || "").replace(/\/+$/, "");

  function show(el) { if (el) { el.hidden = false; el.classList.remove("is-hidden"); } }
  function hide(el) { if (el) { el.hidden = true; el.classList.add("is-hidden"); } }

  function showToast(msg) {
    var toastEl = $("toast");
    if (!toastEl) return;
    toastEl.textContent = msg;
    show(toastEl);
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { hide(toastEl); }, 3000);
  }

  function getApiBase() {
    return ((apiInput && apiInput.value) || defaultApi || "").trim().replace(/\/+$/, "");
  }

  function getSecret() {
    return ((secretInput && secretInput.value) || "").trim();
  }

  function adminFetch(path, options) {
    var base = getApiBase();
    var secret = getSecret();
    if (!base) return Promise.reject(new Error("请先填写共创网关地址"));
    if (!secret) return Promise.reject(new Error("请先填写 Admin Secret"));
    var opts = options || {};
    var headers = Object.assign(
      { "Accept": "application/json", "X-Admin-Secret": secret },
      opts.headers || {}
    );
    if (opts.body && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json; charset=utf-8";
    }
    return fetch(base + path, Object.assign({}, opts, { headers: headers }))
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (!r.ok || d.ok === false) {
            throw new Error(d.error || ("请求失败 HTTP " + r.status));
          }
          return d;
        });
      });
  }

  /* ---------- Tab Switching Hook ---------- */
  document.querySelectorAll(".app-nav-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var tab = btn.getAttribute("data-app-tab");
      if (tab === "keys") {
        hide(editorMain);
        hide(analyticsView);
        hide($("notes-view"));
        show(keysView);
        var editorControls = [
          $("sidebar-toggle-btn"),
          $("current-filepath"),
          $("commit-msg"),
          $("save-btn"),
          $("dirty-badge"),
          document.querySelector(".view-switch")
        ];
        editorControls.forEach(function (el) { if (el) hide(el); });
        if (getApiBase() && getSecret()) {
          loadKeys();
        }
      } else {
        hide(keysView);
      }
    });
  });

  /* ---------- Build Chapter Selector ---------- */
  function renderChapterCheckboxes() {
    if (!chapterCheckboxesWrap) return;
    chapterCheckboxesWrap.innerHTML = "";
    (bookData.parts || []).forEach(function (part) {
      (part.chapters || []).forEach(function (ch) {
        var lbl = document.createElement("label");
        lbl.style.cssText = "display:inline-flex;align-items:center;gap:6px;padding:4px 8px;border-radius:6px;border:1px solid var(--studio-border,#d0d7de);font-size:0.8rem;cursor:pointer;";
        var cb = document.createElement("input");
        cb.type = "checkbox";
        cb.value = ch.slug;
        cb.style.width = "auto";
        lbl.appendChild(cb);
        lbl.appendChild(document.createTextNode(ch.slug.slice(0, 2) + " " + ch.title));
        chapterCheckboxesWrap.appendChild(lbl);
      });
    });
  }

  if (scopeMode) {
    scopeMode.addEventListener("change", function () {
      if (scopeMode.value === "custom") show(chapterCheckboxesWrap);
      else hide(chapterCheckboxesWrap);
    });
  }

  function buildInviteMessage(keyObj) {
    var origin = window.location.origin;
    var url = origin + "/co-create/?key=" + encodeURIComponent(keyObj.code);
    var scopeDesc = (keyObj.scope || []).indexOf("*") >= 0
      ? "《龙门下》全书章节"
      : ("指定章节：" + (keyObj.scope || []).join(", "));
    return [
      "你好 " + (keyObj.label || "") + "！欢迎加入《龙门下》开源共创：",
      "1. 打开共创工作台：" + url,
      "2. 你的专属共创 Key：" + keyObj.code + "（有效期至 " + (keyObj.expiresAt || "").slice(0, 10) + "）",
      "3. 授权范围：" + scopeDesc,
      "进入后可在「我的名片」中自由勾选是否公开学校、专业与自定义标签，写完直接点「提交主编审核」即可！"
    ].join("\n");
  }

  function renderKeysTable(keys) {
    if (!listBody) return;
    listBody.innerHTML = "";
    if (!keys.length) {
      listBody.innerHTML = '<tr><td colspan="6" style="text-align:center;opacity:0.7;padding:18px;">暂无已签发的共创 Key</td></tr>';
      return;
    }

    keys.forEach(function (k) {
      var tr = document.createElement("tr");
      var expired = k.expiresAt && new Date(k.expiresAt).getTime() < Date.now();
      var stateText = k.revoked ? "已吊销" : (expired ? "已过期" : "有效");
      var scopeText = (k.scope || []).indexOf("*") >= 0 ? "全书章节" : (k.scope || []).join(", ");
      var prof = k.profile || {};
      var profSummary = [
        prof.name || k.label,
        prof.show_school && prof.school ? ("校:" + prof.school) : null,
        prof.show_major && prof.major ? ("专:" + prof.major) : null,
        prof.show_tag && prof.tag ? ("签:" + prof.tag) : null
      ].filter(Boolean).join(" / ");

      tr.innerHTML =
        "<td><code></code></td>" +
        "<td></td>" +
        "<td></td>" +
        "<td></td>" +
        "<td></td>" +
        '<td style="white-space:nowrap;"></td>';

      tr.children[0].querySelector("code").textContent = k.code;
      tr.children[1].textContent = profSummary;
      tr.children[2].textContent = scopeText;
      tr.children[3].textContent = (k.submissions || 0) + " 次 · 止于 " + (k.expiresAt || "").slice(0, 10);
      tr.children[4].textContent = stateText;

      var copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "btn-ghost";
      copyBtn.style.cssText = "padding:4px 8px;font-size:0.76rem;margin-right:6px;";
      copyBtn.textContent = "复制邀请";
      copyBtn.addEventListener("click", function () {
        var msg = buildInviteMessage(k);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(msg).then(function () { showToast("已复制邀请链接与共创 Key"); });
        } else {
          window.prompt("复制邀请信息：", msg);
        }
      });
      tr.children[5].appendChild(copyBtn);

      if (!k.revoked) {
        var revokeBtn = document.createElement("button");
        revokeBtn.type = "button";
        revokeBtn.className = "btn-ghost";
        revokeBtn.style.cssText = "padding:4px 8px;font-size:0.76rem;color:#c92a2a;border-color:#fca5a5;";
        revokeBtn.textContent = "吊销";
        revokeBtn.addEventListener("click", function () {
          if (!window.confirm("确定立即吊销共创 Key " + k.code + "？吊销后对方将无法再提交修改。")) return;
          adminFetch("/api/admin/keys/" + encodeURIComponent(k.code), { method: "DELETE" })
            .then(function () {
              showToast("已吊销 " + k.code);
              loadKeys();
            })
            .catch(function (err) { showToast(err.message); });
        });
        tr.children[5].appendChild(revokeBtn);
      }

      listBody.appendChild(tr);
    });
  }

  function loadKeys() {
    if (statusBadge) statusBadge.textContent = "连接中...";
    adminFetch("/api/admin/keys")
      .then(function (data) {
        if (statusBadge) statusBadge.textContent = "已连接 · 共 " + (data.keys || []).length + " 个 Key";
        renderKeysTable(data.keys || []);
      })
      .catch(function (err) {
        if (statusBadge) statusBadge.textContent = "未连接：" + err.message;
      });
  }

  if (connectBtn) {
    connectBtn.addEventListener("click", function () {
      try {
        localStorage.setItem(API_STORE, getApiBase());
        localStorage.setItem(SECRET_STORE, getSecret());
      } catch (e) {}
      loadKeys();
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener("click", loadKeys);
  }

  if (createForm) {
    createForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var scope = ["*"];
      if (scopeMode && scopeMode.value === "custom") {
        scope = Array.prototype.slice.call(chapterCheckboxesWrap.querySelectorAll("input:checked"))
          .map(function (cb) { return cb.value; });
        if (!scope.length) {
          showToast("请至少勾选一个允许编辑的章节");
          return;
        }
      }
      createBtn.disabled = true;
      adminFetch("/api/admin/keys", {
        method: "POST",
        body: JSON.stringify({
          label: (labelInput.value || "").trim() || "共创同学",
          days: parseInt(daysInput.value, 10) || 30,
          scope: scope
        })
      })
        .then(function (data) {
          labelInput.value = "";
          var msg = buildInviteMessage(data.key);
          if (inviteText) inviteText.value = msg;
          show(inviteBox);
          showToast("已生成共创 Key：" + data.key.code);
          loadKeys();
        })
        .catch(function (err) {
          showToast(err.message);
        })
        .finally(function () {
          createBtn.disabled = false;
        });
    });
  }

  if (inviteCopyBtn && inviteText) {
    inviteCopyBtn.addEventListener("click", function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(inviteText.value).then(function () {
          showToast("已复制邀请文案，直接发给同学即可");
        });
      }
    });
  }

  /* ---------- Init ---------- */
  renderChapterCheckboxes();
  try {
    if (apiInput) apiInput.value = localStorage.getItem(API_STORE) || defaultApi || "";
    if (secretInput) secretInput.value = localStorage.getItem(SECRET_STORE) || "";
  } catch (e) {}
})();
