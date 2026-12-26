/* ============================================================
   总控台模块：开源共创中心 (#panel-cocreate)
   - 子页签一：待审投稿队列（查看改动、合并上线、关闭退回）
   - 子页签二：创作者名片管理（读写 _data/longmenxia_contributors.json）
   - 子页签三：共创 Key 管理（无缝托管既有 #keys-view-slot）
   ============================================================ */
(function () {
  "use strict";

  var CONTRIBUTORS_PATH = "_data/longmenxia_contributors.json";
  var CONTRIBUTORS_COMMIT_MSG = "chore(contributors): 通过总控台更新创作者名单";

  function decodeBase64Utf8(b64) {
    var binary = atob((b64 || "").replace(/\s/g, ""));
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder("utf-8").decode(bytes);
  }

  function unwrapFile(res) {
    if (typeof res === "string") return { text: res, sha: "" };
    var sha = (res && res.sha) || "";
    if (res && typeof res.text === "string") return { text: res.text, sha: sha };
    if (res && typeof res.content === "string") {
      var text = res.encoding === "base64" ? decodeBase64Utf8(res.content) : res.content;
      return { text: text, sha: sha };
    }
    return { text: "", sha: sha };
  }

  function formatDateTime(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    var hh = String(d.getHours()).padStart(2, "0");
    var mm = String(d.getMinutes()).padStart(2, "0");
    return y + "-" + m + "-" + day + " " + hh + ":" + mm;
  }

  function parseChaptersInput(str) {
    var parts = String(str == null ? "" : str)
      .split(/[,，\s]+/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
    return parts.length ? parts : ["all"];
  }

  function normalizeContributor(item) {
    var raw = item || {};
    var chapters = Array.isArray(raw.chapters)
      ? raw.chapters.map(function (s) { return String(s).trim(); }).filter(Boolean)
      : parseChaptersInput(raw.chapters);
    return {
      id: String(raw.id || "").trim(),
      name: String(raw.name || "").trim(),
      role: String(raw.role || "").trim(),
      school: String(raw.school || "").trim(),
      show_school: Boolean(raw.show_school),
      major: String(raw.major || "").trim(),
      show_major: Boolean(raw.show_major),
      tag: String(raw.tag || "").trim(),
      show_tag: Boolean(raw.show_tag),
      link: String(raw.link || "").trim(),
      chapters: chapters.length ? chapters : ["all"]
    };
  }

  function translateFileStatus(status) {
    var map = {
      added: "新增",
      modified: "修改",
      removed: "删除",
      renamed: "重命名",
      copied: "复制",
      changed: "变更"
    };
    return map[status] || status || "修改";
  }

  function initCoCreateHub(C) {
    var panel = document.getElementById("panel-cocreate");
    if (!panel) return;

    var state = {
      mounted: false,
      activeSubTab: "prs",
      prs: [],
      prsLoaded: false,
      prsLoading: false,
      prFilesCache: {},
      expandedPrs: {},
      contributors: [],
      contribSha: "",
      contribLoaded: false,
      contribLoading: false,
      contribSaving: false,
      contribDirty: false,
      editingIndex: -1
    };

    var refs = {};

    function esc(str) {
      if (C && typeof C.escapeHtml === "function") return C.escapeHtml(str);
      return String(str == null ? "" : str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function notify(msg, isError) {
      if (C && typeof C.toast === "function") {
        C.toast(msg, !!isError);
      }
    }

    function repoPrefix() {
      return "/repos/" + C.OWNER + "/" + C.REPO;
    }

    function renderPrBodySummary(body) {
      var text = String(body || "").replace(/\r\n/g, "\n").trim();
      if (!text) return '<div style="opacity:0.65;font-size:0.84rem;">无投稿说明</div>';
      var clipped = text.length > 600 ? (text.slice(0, 600) + "\n...") : text;
      var safe = esc(clipped)
        .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
        .replace(/`([^`\n]+)`/g, "<code>$1</code>")
        .replace(/\n/g, "<br>");
      return '<div style="font-size:0.85rem;line-height:1.65;word-break:break-word;">' + safe + "</div>";
    }

    function renderPatchLines(patch) {
      if (!patch) {
        return '<div style="padding:10px 12px;font-size:0.82rem;opacity:0.75;">该文件无文本差异或改动过大，请前往原页查看</div>';
      }
      var lines = String(patch).replace(/\r\n/g, "\n").split("\n");
      var html = [];
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i];
        var style = "padding:1px 10px;white-space:pre-wrap;word-break:break-all;border-left:3px solid transparent;";
        if (line.indexOf("@@") === 0) {
          style = "padding:2px 10px;white-space:pre-wrap;word-break:break-all;background:rgba(90,169,190,0.12);color:var(--st-muted,#656d76);border-left:3px solid rgba(90,169,190,0.5);";
        } else if (line.charAt(0) === "+" && line.indexOf("+++") !== 0) {
          style = "padding:1px 10px;white-space:pre-wrap;word-break:break-all;background:rgba(31,122,76,0.14);border-left:3px solid #2b8a3e;";
        } else if (line.charAt(0) === "-" && line.indexOf("---") !== 0) {
          style = "padding:1px 10px;white-space:pre-wrap;word-break:break-all;background:rgba(201,59,59,0.14);border-left:3px solid #c93b3b;";
        }
        html.push('<div style="' + style + '">' + esc(line || " ") + "</div>");
      }
      return html.join("");
    }

    /* ---------- Sub-tab 1: PR Review Queue ---------- */

    function updatePrCountBadge() {
      if (!refs.prTabCount) return;
      refs.prTabCount.textContent = state.prsLoaded ? String(state.prs.length) : "0";
    }

    function renderPrList() {
      updatePrCountBadge();
      if (!refs.prList) return;

      if (state.prsLoading && !state.prsLoaded) {
        refs.prList.innerHTML = '<div class="con-empty">正在拉取待审投稿队列...</div>';
        return;
      }

      if (!state.prs.length) {
        refs.prList.innerHTML = '<div class="con-empty">当前没有待审投稿</div>';
        return;
      }

      refs.prList.innerHTML = "";

      state.prs.forEach(function (pr) {
        var card = document.createElement("section");
        card.className = "con-card";
        card.setAttribute("data-pr-number", String(pr.number));

        var branchName = (pr.head && pr.head.ref) ? pr.head.ref : "未知分支";
        var authorName = (pr.user && pr.user.login) ? pr.user.login : "未知作者";
        var createdText = formatDateTime(pr.created_at);
        var isExpanded = !!state.expandedPrs[pr.number];

        card.innerHTML =
          '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:8px;">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;">' +
              '<span class="con-badge">#' + esc(pr.number) + '</span>' +
              (pr.draft ? '<span class="con-badge">草稿</span>' : "") +
              '<a href="' + esc(pr.html_url || "#") + '" target="_blank" rel="noopener" style="font-size:1rem;font-weight:700;color:inherit;text-decoration:none;">' + esc(pr.title || "未命名投稿") + '</a>' +
            '</div>' +
            '<div style="font-size:0.8rem;color:var(--st-muted,#656d76);display:flex;gap:10px;flex-wrap:wrap;">' +
              '<span>分支 ' + esc(branchName) + '</span>' +
              '<span>作者 ' + esc(authorName) + '</span>' +
              '<span>提交于 ' + esc(createdText) + '</span>' +
            '</div>' +
          '</div>' +
          '<div style="padding:10px 12px;border-radius:8px;background:var(--st-bg,#f6f8fa);border:1px solid var(--st-border,#dfe5ec);margin-bottom:12px;">' +
            renderPrBodySummary(pr.body) +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="con-btn" data-action="diff">' + (isExpanded ? "收起改动" : "查看改动") + '</button>' +
            '<button type="button" class="con-btn con-btn--primary" data-action="merge">合并上线</button>' +
            '<button type="button" class="con-btn con-btn--danger" data-action="close">关闭退回</button>' +
            '<a class="con-btn" href="' + esc(pr.html_url || "#") + '" target="_blank" rel="noopener" style="margin-left:auto;text-decoration:none;">打开原页</a>' +
          '</div>' +
          '<div class="con-diff-box" data-role="diff-wrap"' + (isExpanded ? "" : " hidden") + ' style="margin-top:12px;"></div>';

        var diffBtn = card.querySelector('[data-action="diff"]');
        var mergeBtn = card.querySelector('[data-action="merge"]');
        var closeBtn = card.querySelector('[data-action="close"]');
        var diffWrap = card.querySelector('[data-role="diff-wrap"]');

        if (isExpanded && state.prFilesCache[pr.number]) {
          renderDiffFiles(diffWrap, state.prFilesCache[pr.number]);
        }

        diffBtn.addEventListener("click", function () {
          togglePrDiff(pr.number, diffBtn, diffWrap);
        });
        mergeBtn.addEventListener("click", function () {
          mergePr(pr, mergeBtn);
        });
        closeBtn.addEventListener("click", function () {
          closePr(pr, closeBtn);
        });

        refs.prList.appendChild(card);
      });
    }

    function renderDiffFiles(container, files) {
      if (!Array.isArray(files) || !files.length) {
        container.innerHTML = '<div class="con-empty">本次投稿暂无文件变更</div>';
        return;
      }

      var chunks = files.map(function (f) {
        var adds = typeof f.additions === "number" ? f.additions : 0;
        var dels = typeof f.deletions === "number" ? f.deletions : 0;
        return (
          '<div style="border:1px solid var(--st-border,#dfe5ec);border-radius:8px;overflow:hidden;margin-bottom:10px;">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 12px;background:var(--st-surface-2,#f1f4f8);border-bottom:1px solid var(--st-border,#dfe5ec);font-size:0.8rem;flex-wrap:wrap;">' +
              '<code style="font-weight:700;word-break:break-all;">' + esc(f.filename) + '</code>' +
              '<div style="display:flex;align-items:center;gap:8px;white-space:nowrap;">' +
                '<span class="con-badge">' + esc(translateFileStatus(f.status)) + '</span>' +
                '<span style="color:#2b8a3e;font-weight:700;">+' + adds + '</span>' +
                '<span style="color:#c93b3b;font-weight:700;">-' + dels + '</span>' +
              '</div>' +
            '</div>' +
            '<div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:0.78rem;line-height:1.55;overflow-x:auto;padding:4px 0;">' +
              renderPatchLines(f.patch) +
            '</div>' +
          '</div>'
        );
      });

      container.innerHTML = chunks.join("");
    }

    function togglePrDiff(prNumber, btn, diffWrap) {
      if (state.expandedPrs[prNumber]) {
        delete state.expandedPrs[prNumber];
        diffWrap.hidden = true;
        btn.textContent = "查看改动";
        return;
      }

      state.expandedPrs[prNumber] = true;
      diffWrap.hidden = false;
      btn.textContent = "收起改动";

      if (state.prFilesCache[prNumber]) {
        renderDiffFiles(diffWrap, state.prFilesCache[prNumber]);
        return;
      }

      diffWrap.innerHTML = '<div class="con-empty">正在拉取文件差异...</div>';
      C.ghFetch(repoPrefix() + "/pulls/" + prNumber + "/files?per_page=100")
        .then(function (files) {
          state.prFilesCache[prNumber] = Array.isArray(files) ? files : [];
          if (state.expandedPrs[prNumber]) {
            renderDiffFiles(diffWrap, state.prFilesCache[prNumber]);
          }
        })
        .catch(function (err) {
          diffWrap.innerHTML = '<div class="con-empty">拉取改动失败：' + esc(err && err.message ? err.message : String(err)) + '</div>';
          notify("拉取投稿差异失败：" + (err && err.message ? err.message : String(err)), true);
        });
    }

    function mergePr(pr, btn) {
      if (!window.confirm("确认将投稿 #" + pr.number + "「" + pr.title + "」压缩合并并上线？")) {
        return;
      }
      btn.disabled = true;
      btn.textContent = "合并中...";

      C.ghFetch(repoPrefix() + "/pulls/" + pr.number + "/merge", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merge_method: "squash",
          commit_title: pr.title + " (#" + pr.number + ")"
        })
      })
        .then(function () {
          state.prs = state.prs.filter(function (item) { return item.number !== pr.number; });
          delete state.prFilesCache[pr.number];
          delete state.expandedPrs[pr.number];
          renderPrList();
          notify("投稿 #" + pr.number + " 已合并上线，站点即将自动重建");
        })
        .catch(function (err) {
          btn.disabled = false;
          btn.textContent = "合并上线";
          notify("合并失败：" + (err && err.message ? err.message : String(err)), true);
        });
    }

    function closePr(pr, btn) {
      var reason = window.prompt("请输入退回说明，留空将直接关闭投稿 #" + pr.number + "：", "");
      if (reason === null) return;

      btn.disabled = true;
      btn.textContent = "处理中...";

      var trimmed = reason.trim();
      var step = trimmed
        ? C.ghFetch(repoPrefix() + "/issues/" + pr.number + "/comments", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ body: trimmed })
          })
        : Promise.resolve();

      step
        .then(function () {
          return C.ghFetch(repoPrefix() + "/pulls/" + pr.number, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ state: "closed" })
          });
        })
        .then(function () {
          delete state.prFilesCache[pr.number];
          delete state.expandedPrs[pr.number];
          notify("已关闭并退回投稿 #" + pr.number);
          loadPullRequests();
        })
        .catch(function (err) {
          btn.disabled = false;
          btn.textContent = "关闭退回";
          notify("关闭投稿失败：" + (err && err.message ? err.message : String(err)), true);
        });
    }

    function loadPullRequests() {
      if (state.prsLoading) return;
      state.prsLoading = true;
      if (refs.prRefreshBtn) refs.prRefreshBtn.disabled = true;
      if (!state.prsLoaded) renderPrList();

      C.ghFetch(repoPrefix() + "/pulls?state=open&per_page=30")
        .then(function (list) {
          state.prs = Array.isArray(list) ? list : [];
          state.prsLoaded = true;
          state.prFilesCache = {};
          state.expandedPrs = {};
          renderPrList();
        })
        .catch(function (err) {
          state.prsLoaded = true;
          if (refs.prList) {
            refs.prList.innerHTML = '<div class="con-empty">加载待审投稿失败：' + esc(err && err.message ? err.message : String(err)) + '</div>';
          }
          notify("加载待审投稿失败：" + (err && err.message ? err.message : String(err)), true);
        })
        .finally(function () {
          state.prsLoading = false;
          if (refs.prRefreshBtn) refs.prRefreshBtn.disabled = false;
        });
    }

    /* ---------- Sub-tab 2: Contributors Manager ---------- */

    function updateContribStatusUi() {
      if (!refs.contribStatus) return;
      var count = state.contributors.length;
      if (state.contribLoading) {
        refs.contribStatus.textContent = "正在加载名单";
      } else if (state.contribSaving) {
        refs.contribStatus.textContent = "正在保存名单";
      } else if (state.contribDirty) {
        refs.contribStatus.textContent = "共 " + count + " 位 · 有未保存修改";
      } else {
        refs.contribStatus.textContent = "共 " + count + " 位";
      }

      if (refs.contribSaveBtn) {
        refs.contribSaveBtn.disabled = state.contribLoading || state.contribSaving || !state.contribLoaded;
        refs.contribSaveBtn.textContent = state.contribSaving ? "保存中..." : "保存创作者名单";
      }
      if (refs.contribReloadBtn) {
        refs.contribReloadBtn.disabled = state.contribLoading || state.contribSaving;
      }
    }

    function buildInlineEditorHtml(c, idx) {
      return (
        '<div style="padding:14px;background:var(--st-bg,#f6f8fa);border:1px solid var(--st-border,#dfe5ec);border-radius:8px;">' +
          '<div class="con-form-grid">' +
            '<label class="con-field">' +
              '<span>唯一标识</span>' +
              '<input type="text" data-edit-field="id" value="' + esc(c.id) + '" placeholder="如 contributor-lin">' +
            '</label>' +
            '<label class="con-field">' +
              '<span>署名</span>' +
              '<input type="text" data-edit-field="name" value="' + esc(c.name) + '" placeholder="显示名称">' +
            '</label>' +
            '<label class="con-field">' +
              '<span>角色</span>' +
              '<input type="text" data-edit-field="role" value="' + esc(c.role) + '" placeholder="如 共创作者">' +
            '</label>' +
            '<label class="con-field">' +
              '<span>个人链接</span>' +
              '<input type="url" data-edit-field="link" value="' + esc(c.link) + '" placeholder="https://github.com/...">' +
            '</label>' +
            '<label class="con-field">' +
              '<span>学校</span>' +
              '<input type="text" data-edit-field="school" value="' + esc(c.school) + '">' +
              '<label style="display:inline-flex;align-items:center;gap:6px;margin-top:4px;font-size:0.78rem;font-weight:400;">' +
                '<input type="checkbox" data-edit-field="show_school"' + (c.show_school ? " checked" : "") + '> 公开展示学校' +
              '</label>' +
            '</label>' +
            '<label class="con-field">' +
              '<span>专业</span>' +
              '<input type="text" data-edit-field="major" value="' + esc(c.major) + '">' +
              '<label style="display:inline-flex;align-items:center;gap:6px;margin-top:4px;font-size:0.78rem;font-weight:400;">' +
                '<input type="checkbox" data-edit-field="show_major"' + (c.show_major ? " checked" : "") + '> 公开展示专业' +
              '</label>' +
            '</label>' +
            '<label class="con-field">' +
              '<span>个人标签</span>' +
              '<input type="text" data-edit-field="tag" value="' + esc(c.tag) + '">' +
              '<label style="display:inline-flex;align-items:center;gap:6px;margin-top:4px;font-size:0.78rem;font-weight:400;">' +
                '<input type="checkbox" data-edit-field="show_tag"' + (c.show_tag ? " checked" : "") + '> 公开展示标签' +
              '</label>' +
            '</label>' +
            '<label class="con-field">' +
              '<span>参与章节</span>' +
              '<input type="text" data-edit-field="chapters" value="' + esc((c.chapters || []).join(", ")) + '" placeholder="逗号分隔，如 all 或 10-kaoyan-and-abroad">' +
            '</label>' +
          '</div>' +
          '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;">' +
            '<button type="button" class="con-btn con-btn--primary" data-edit-done="' + idx + '">收起编辑</button>' +
          '</div>' +
        '</div>'
      );
    }

    function renderContributorsTable() {
      updateContribStatusUi();
      if (!refs.contribTableWrap) return;

      if (state.contribLoading && !state.contribLoaded) {
        refs.contribTableWrap.innerHTML = '<div class="con-empty">正在读取创作者名单...</div>';
        return;
      }

      if (!state.contributors.length) {
        refs.contribTableWrap.innerHTML = '<div class="con-empty">当前暂无创作者记录，请在下方新增</div>';
        return;
      }

      var table = document.createElement("table");
      table.className = "con-table";
      table.innerHTML =
        '<thead>' +
          '<tr>' +
            '<th>署名与标识</th>' +
            '<th>角色</th>' +
            '<th>名片展示项</th>' +
            '<th>参与章节</th>' +
            '<th>操作</th>' +
          '</tr>' +
        '</thead>' +
        '<tbody></tbody>';

      var tbody = table.querySelector("tbody");

      state.contributors.forEach(function (c, idx) {
        var tr = document.createElement("tr");
        var visibleInfo = [
          c.show_school && c.school ? ("校：" + c.school) : null,
          c.show_major && c.major ? ("专：" + c.major) : null,
          c.show_tag && c.tag ? ("签：" + c.tag) : null
        ].filter(Boolean);

        var isEditing = state.editingIndex === idx;

        tr.innerHTML =
          '<td>' +
            '<div style="font-weight:700;">' + esc(c.name || "未署名") + '</div>' +
            '<div style="font-size:0.75rem;color:var(--st-muted,#656d76);">' + esc(c.id || "无标识") + '</div>' +
          '</td>' +
          '<td>' + esc(c.role || "-") + '</td>' +
          '<td style="font-size:0.82rem;">' + (visibleInfo.length ? esc(visibleInfo.join(" / ")) : '<span style="opacity:0.6;">仅展示署名</span>') + '</td>' +
          '<td><code>' + esc((c.chapters || []).join(", ")) + '</code></td>' +
          '<td style="white-space:nowrap;">' +
            '<button type="button" class="con-btn" data-action="edit" style="margin-right:6px;">' + (isEditing ? "收起" : "编辑") + '</button>' +
            '<button type="button" class="con-btn con-btn--danger" data-action="delete">删除</button>' +
          '</td>';

        tr.querySelector('[data-action="edit"]').addEventListener("click", function () {
          state.editingIndex = isEditing ? -1 : idx;
          renderContributorsTable();
        });

        tr.querySelector('[data-action="delete"]').addEventListener("click", function () {
          if (!window.confirm("确认从名单中删除创作者「" + (c.name || c.id) + "」？")) return;
          state.contributors.splice(idx, 1);
          if (state.editingIndex === idx) state.editingIndex = -1;
          else if (state.editingIndex > idx) state.editingIndex -= 1;
          state.contribDirty = true;
          renderContributorsTable();
          notify("已删除，点击保存创作者名单后生效");
        });

        tbody.appendChild(tr);

        if (isEditing) {
          var editTr = document.createElement("tr");
          var editTd = document.createElement("td");
          editTd.colSpan = 5;
          editTd.innerHTML = buildInlineEditorHtml(c, idx);

          var syncInlineFields = function () {
            var target = state.contributors[idx];
            if (!target) return;
            target.id = editTd.querySelector('[data-edit-field="id"]').value.trim();
            target.name = editTd.querySelector('[data-edit-field="name"]').value.trim();
            target.role = editTd.querySelector('[data-edit-field="role"]').value.trim();
            target.link = editTd.querySelector('[data-edit-field="link"]').value.trim();
            target.school = editTd.querySelector('[data-edit-field="school"]').value.trim();
            target.show_school = editTd.querySelector('[data-edit-field="show_school"]').checked;
            target.major = editTd.querySelector('[data-edit-field="major"]').value.trim();
            target.show_major = editTd.querySelector('[data-edit-field="show_major"]').checked;
            target.tag = editTd.querySelector('[data-edit-field="tag"]').value.trim();
            target.show_tag = editTd.querySelector('[data-edit-field="show_tag"]').checked;
            target.chapters = parseChaptersInput(editTd.querySelector('[data-edit-field="chapters"]').value);
            state.contribDirty = true;
            updateContribStatusUi();
          };

          editTd.addEventListener("input", syncInlineFields);
          editTd.addEventListener("change", syncInlineFields);
          editTd.querySelector("[data-edit-done]").addEventListener("click", function () {
            syncInlineFields();
            state.editingIndex = -1;
            renderContributorsTable();
          });

          editTr.appendChild(editTd);
          tbody.appendChild(editTr);
        }
      });

      refs.contribTableWrap.innerHTML = "";
      refs.contribTableWrap.appendChild(table);
    }

    function loadContributors() {
      if (state.contribLoading) return;
      state.contribLoading = true;
      updateContribStatusUi();
      if (!state.contribLoaded) renderContributorsTable();

      C.getFile(CONTRIBUTORS_PATH)
        .then(function (res) {
          var file = unwrapFile(res);
          var parsed = JSON.parse(file.text || "[]");
          state.contributors = Array.isArray(parsed) ? parsed.map(normalizeContributor) : [];
          state.contribSha = file.sha;
          state.contribLoaded = true;
          state.contribDirty = false;
          state.editingIndex = -1;
          renderContributorsTable();
        })
        .catch(function (err) {
          state.contribLoaded = true;
          if (refs.contribTableWrap) {
            refs.contribTableWrap.innerHTML = '<div class="con-empty">读取创作者名单失败：' + esc(err && err.message ? err.message : String(err)) + '</div>';
          }
          notify("读取创作者名单失败：" + (err && err.message ? err.message : String(err)), true);
        })
        .finally(function () {
          state.contribLoading = false;
          updateContribStatusUi();
        });
    }

    function saveContributors() {
      if (!state.contribLoaded || state.contribSaving) return;

      var normalized = state.contributors.map(normalizeContributor);
      var seenIds = {};
      for (var i = 0; i < normalized.length; i++) {
        var item = normalized[i];
        if (!item.name) {
          notify("第 " + (i + 1) + " 位创作者缺少署名，请补全后再保存", true);
          return;
        }
        if (!item.id) {
          item.id = "contributor-" + (i + 1);
        }
        if (seenIds[item.id]) {
          notify("创作者标识重复：" + item.id + "，请修改后再保存", true);
          return;
        }
        seenIds[item.id] = true;
      }

      var content = JSON.stringify(normalized, null, 2) + "\n";
      state.contribSaving = true;
      updateContribStatusUi();

      C.putFile(CONTRIBUTORS_PATH, content, CONTRIBUTORS_COMMIT_MSG, state.contribSha)
        .then(function (res) {
          var nextSha = (res && res.content && res.content.sha) || (res && res.sha) || state.contribSha;
          state.contributors = normalized;
          state.contribSha = nextSha;
          state.contribDirty = false;
          state.editingIndex = -1;
          renderContributorsTable();
          notify("创作者名单已保存并发布");
        })
        .catch(function (err) {
          notify("保存创作者名单失败：" + (err && err.message ? err.message : String(err)), true);
        })
        .finally(function () {
          state.contribSaving = false;
          updateContribStatusUi();
        });
    }

    function handleAddContributor(e) {
      e.preventDefault();
      var form = refs.addContribForm;
      var name = form.querySelector('[name="name"]').value.trim();
      var idRaw = form.querySelector('[name="id"]').value.trim();
      if (!name) {
        notify("请填写创作者署名", true);
        return;
      }
      var id = idRaw || ("contrib-" + Date.now().toString(36));
      var dup = state.contributors.some(function (x) { return x.id === id; });
      if (dup) {
        notify("该标识已存在，请更换唯一标识", true);
        return;
      }

      var entry = normalizeContributor({
        id: id,
        name: name,
        role: form.querySelector('[name="role"]').value.trim() || "共创作者",
        school: form.querySelector('[name="school"]').value.trim(),
        show_school: form.querySelector('[name="show_school"]').checked,
        major: form.querySelector('[name="major"]').value.trim(),
        show_major: form.querySelector('[name="show_major"]').checked,
        tag: form.querySelector('[name="tag"]').value.trim(),
        show_tag: form.querySelector('[name="show_tag"]').checked,
        link: form.querySelector('[name="link"]').value.trim(),
        chapters: parseChaptersInput(form.querySelector('[name="chapters"]').value)
      });

      state.contributors.push(entry);
      state.contribDirty = true;
      form.reset();
      form.querySelector('[name="role"]').value = "共创作者";
      form.querySelector('[name="chapters"]').value = "all";
      renderContributorsTable();
      notify("已加入列表，请点击保存创作者名单完成发布");
    }

    /* ---------- Sub-tab 3: Co-Create Keys Slot ---------- */

    function setKeysSlotVisible(visible) {
      var slot = document.getElementById("keys-view-slot");
      var keysView = document.getElementById("keys-view");

      if (slot) {
        slot.hidden = !visible;
        slot.classList.toggle("is-hidden", !visible);
      }
      if (keysView) {
        keysView.hidden = !visible;
        keysView.classList.toggle("is-hidden", !visible);
      }

      if (visible) {
        var apiInput = document.getElementById("keys-api-base");
        var secretInput = document.getElementById("keys-admin-secret");
        var refreshBtn = document.getElementById("keys-refresh-btn");
        if (refreshBtn && apiInput && secretInput && apiInput.value.trim() && secretInput.value.trim()) {
          refreshBtn.click();
        }
      }
    }

    /* ---------- Hub Shell & Sub-tab Switching ---------- */

    function switchSubTab(sub) {
      state.activeSubTab = sub;
      Array.prototype.forEach.call(refs.subtabs.querySelectorAll(".con-subtab"), function (btn) {
        var active = btn.getAttribute("data-subtab") === sub;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
      });

      refs.panePrs.hidden = sub !== "prs";
      refs.paneContrib.hidden = sub !== "contributors";
      setKeysSlotVisible(sub === "keys");

      if (sub === "prs" && !state.prsLoaded && !state.prsLoading) {
        loadPullRequests();
      } else if (sub === "contributors" && !state.contribLoaded && !state.contribLoading) {
        loadContributors();
      }
    }

    function mountDom() {
      if (state.mounted) return;
      state.mounted = true;

      var shell = document.createElement("div");
      shell.id = "cocreate-hub-shell";
      shell.innerHTML =
        '<div class="con-head">' +
          '<div>' +
            '<h2>共创中心</h2>' +
            '<p>审核读者投稿、维护创作者名片与管理共创访问凭证</p>' +
          '</div>' +
        '</div>' +

        '<div class="con-subtabs" role="tablist">' +
          '<button type="button" class="con-subtab is-active" data-subtab="prs" role="tab" aria-selected="true">' +
            '待审投稿 <span class="con-badge" id="cocreate-pr-count">0</span>' +
          '</button>' +
          '<button type="button" class="con-subtab" data-subtab="contributors" role="tab" aria-selected="false">创作者名片</button>' +
          '<button type="button" class="con-subtab" data-subtab="keys" role="tab" aria-selected="false">共创 Key</button>' +
        '</div>' +

        '<div id="cocreate-pane-prs">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;flex-wrap:wrap;">' +
            '<span style="font-size:0.84rem;color:var(--st-muted,#656d76);">来自读者共创分支的开放拉取请求</span>' +
            '<button type="button" class="con-btn" id="cocreate-pr-refresh">刷新投稿队列</button>' +
          '</div>' +
          '<div id="cocreate-pr-list"></div>' +
        '</div>' +

        '<div id="cocreate-pane-contributors" hidden>' +
          '<section class="con-card">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px;flex-wrap:wrap;">' +
              '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '<h3 style="margin:0;">创作者名片列表</h3>' +
                '<span class="con-badge" id="contrib-status-badge">未加载</span>' +
              '</div>' +
              '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '<button type="button" class="con-btn" id="contrib-reload-btn">重新加载</button>' +
                '<button type="button" class="con-btn con-btn--primary" id="contrib-save-btn" disabled>保存创作者名单</button>' +
              '</div>' +
            '</div>' +
            '<div id="contrib-table-wrap" style="overflow-x:auto;"></div>' +
          '</section>' +

          '<section class="con-card">' +
            '<h3 style="margin:0 0 14px;">新增创作者</h3>' +
            '<form id="contrib-add-form" autocomplete="off">' +
              '<div class="con-form-grid">' +
                '<label class="con-field">' +
                  '<span>唯一标识</span>' +
                  '<input type="text" name="id" placeholder="留空将自动生成">' +
                '</label>' +
                '<label class="con-field">' +
                  '<span>署名</span>' +
                  '<input type="text" name="name" placeholder="创作者姓名或昵称" required>' +
                '</label>' +
                '<label class="con-field">' +
                  '<span>角色</span>' +
                  '<input type="text" name="role" value="共创作者" placeholder="如 章节作者 · 审校">' +
                '</label>' +
                '<label class="con-field">' +
                  '<span>个人链接</span>' +
                  '<input type="url" name="link" placeholder="https://github.com/...">' +
                '</label>' +
                '<label class="con-field">' +
                  '<span>学校</span>' +
                  '<input type="text" name="school" placeholder="院校名称">' +
                  '<label style="display:inline-flex;align-items:center;gap:6px;margin-top:4px;font-size:0.78rem;font-weight:400;">' +
                    '<input type="checkbox" name="show_school"> 公开展示学校' +
                  '</label>' +
                '</label>' +
                '<label class="con-field">' +
                  '<span>专业</span>' +
                  '<input type="text" name="major" placeholder="专业方向">' +
                  '<label style="display:inline-flex;align-items:center;gap:6px;margin-top:4px;font-size:0.78rem;font-weight:400;">' +
                    '<input type="checkbox" name="show_major"> 公开展示专业' +
                  '</label>' +
                '</label>' +
                '<label class="con-field">' +
                  '<span>个人标签</span>' +
                  '<input type="text" name="tag" placeholder="如 2024 级 · 升学经验">' +
                  '<label style="display:inline-flex;align-items:center;gap:6px;margin-top:4px;font-size:0.78rem;font-weight:400;">' +
                    '<input type="checkbox" name="show_tag"> 公开展示标签' +
                  '</label>' +
                '</label>' +
                '<label class="con-field">' +
                  '<span>参与章节</span>' +
                  '<input type="text" name="chapters" value="all" placeholder="逗号分隔，如 all 或 10-kaoyan-and-abroad">' +
                '</label>' +
              '</div>' +
              '<div style="margin-top:14px;">' +
                '<button type="submit" class="con-btn">添加到名单</button>' +
              '</div>' +
            '</form>' +
          '</section>' +
        '</div>';

      // 保留既有的 #keys-view-slot 节点，避免破坏 admin-keys.js 的事件绑定
      var keysSlot = document.getElementById("keys-view-slot");
      if (keysSlot && keysSlot.parentNode === panel) {
        panel.insertBefore(shell, keysSlot);
      } else {
        panel.insertBefore(shell, panel.firstChild);
      }

      refs.subtabs = shell.querySelector(".con-subtabs");
      refs.prTabCount = shell.querySelector("#cocreate-pr-count");
      refs.panePrs = shell.querySelector("#cocreate-pane-prs");
      refs.paneContrib = shell.querySelector("#cocreate-pane-contributors");
      refs.prRefreshBtn = shell.querySelector("#cocreate-pr-refresh");
      refs.prList = shell.querySelector("#cocreate-pr-list");

      refs.contribStatus = shell.querySelector("#contrib-status-badge");
      refs.contribReloadBtn = shell.querySelector("#contrib-reload-btn");
      refs.contribSaveBtn = shell.querySelector("#contrib-save-btn");
      refs.contribTableWrap = shell.querySelector("#contrib-table-wrap");
      refs.addContribForm = shell.querySelector("#contrib-add-form");

      Array.prototype.forEach.call(refs.subtabs.querySelectorAll(".con-subtab"), function (btn) {
        btn.addEventListener("click", function () {
          switchSubTab(btn.getAttribute("data-subtab"));
        });
      });

      refs.prRefreshBtn.addEventListener("click", loadPullRequests);
      refs.contribReloadBtn.addEventListener("click", function () {
        if (state.contribDirty && !window.confirm("创作者名单有未保存修改，确定重新加载并放弃修改吗？")) {
          return;
        }
        loadContributors();
      });
      refs.contribSaveBtn.addEventListener("click", saveContributors);
      refs.addContribForm.addEventListener("submit", handleAddContributor);

      setKeysSlotVisible(false);
    }

    C.onTab("cocreate", function () {
      mountDom();
      switchSubTab(state.activeSubTab);
    });
  }

  if (window.ADMIN_CONSOLE) {
    initCoCreateHub(window.ADMIN_CONSOLE);
  } else {
    document.addEventListener("DOMContentLoaded", function () {
      if (window.ADMIN_CONSOLE) {
        initCoCreateHub(window.ADMIN_CONSOLE);
      }
    });
  }
})();
