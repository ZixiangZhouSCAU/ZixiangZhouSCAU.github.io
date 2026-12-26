/* ============================================================
   总控台模块：站点配置与全局开关 (#panel-site)
   - 读取并解析仓库根目录 _config.yml
   - 通过行级正则定向更新字段，保留原有注释、顺序、缩进与未改动配置
   ============================================================ */
(function () {
  "use strict";

  var CONFIG_PATH = "_config.yml";
  var COMMIT_MSG = "chore(config): 通过总控台更新站点配置";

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

  function escapeRegex(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  /* ---------- Line-Level YAML Helpers ---------- */

  function parseScalarAndComment(rest) {
    var raw = rest == null ? "" : String(rest);
    var trimmed = raw.replace(/^[ \t]+/, "");

    if (!trimmed) {
      return { value: "", comment: "" };
    }

    if (trimmed.charAt(0) === "#") {
      return { value: "", comment: trimmed };
    }

    if (trimmed.charAt(0) === '"') {
      var i = 1;
      var out = "";
      while (i < trimmed.length) {
        var ch = trimmed.charAt(i);
        if (ch === "\\" && i + 1 < trimmed.length) {
          var next = trimmed.charAt(i + 1);
          if (next === '"' || next === "\\") {
            out += next;
          } else if (next === "n") {
            out += "\n";
          } else if (next === "t") {
            out += "\t";
          } else {
            out += next;
          }
          i += 2;
          continue;
        }
        if (ch === '"') {
          var tail = trimmed.slice(i + 1);
          var cm = tail.match(/^([ \t]+#.*)$/);
          return { value: out, comment: cm ? cm[1] : "" };
        }
        out += ch;
        i += 1;
      }
      return { value: out, comment: "" };
    }

    if (trimmed.charAt(0) === "'") {
      var j = 1;
      var sOut = "";
      while (j < trimmed.length) {
        var sc = trimmed.charAt(j);
        if (sc === "'" && trimmed.charAt(j + 1) === "'") {
          sOut += "'";
          j += 2;
          continue;
        }
        if (sc === "'") {
          var sTail = trimmed.slice(j + 1);
          var scm = sTail.match(/^([ \t]+#.*)$/);
          return { value: sOut, comment: scm ? scm[1] : "" };
        }
        sOut += sc;
        j += 1;
      }
      return { value: sOut, comment: "" };
    }

    var hashIdx = trimmed.search(/[ \t]+#/);
    if (hashIdx !== -1) {
      return {
        value: trimmed.slice(0, hashIdx).trim(),
        comment: trimmed.slice(hashIdx)
      };
    }

    return { value: trimmed.trim(), comment: "" };
  }

  function formatYamlString(val) {
    var clean = String(val == null ? "" : val).replace(/[\r\n]+/g, " ");
    var escaped = clean.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    return '"' + escaped + '"';
  }

  function findSectionBounds(lines, sectionName) {
    var startRe = new RegExp("^" + escapeRegex(sectionName) + "[ \\t]*:[ \\t]*(?:#.*)?$");
    var start = -1;
    for (var i = 0; i < lines.length; i++) {
      if (startRe.test(lines[i])) {
        start = i;
        break;
      }
    }
    if (start === -1) return null;

    var end = start + 1;
    while (end < lines.length) {
      var line = lines[end];
      if (/^[ \t]*$/.test(line) || /^[ \t]*#/.test(line) || /^[ \t]+/.test(line)) {
        end += 1;
      } else {
        break;
      }
    }
    return { start: start, end: end };
  }

  function readTopLevelValue(lines, key) {
    var re = new RegExp("^" + escapeRegex(key) + "[ \\t]*:[ \\t]*(.*)$");
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(re);
      if (m) {
        return parseScalarAndComment(m[1]).value;
      }
    }
    return "";
  }

  function readNestedValue(lines, section, key) {
    var bounds = findSectionBounds(lines, section);
    if (!bounds) return "";
    var re = new RegExp("^[ \\t]+" + escapeRegex(key) + "[ \\t]*:[ \\t]*(.*)$");
    for (var i = bounds.start + 1; i < bounds.end; i++) {
      var m = lines[i].match(re);
      if (m) {
        return parseScalarAndComment(m[1]).value;
      }
    }
    return "";
  }

  function updateTopLevelLine(lines, key, formattedValue) {
    var re = new RegExp("^(" + escapeRegex(key) + "[ \\t]*:[ \\t]*)(.*)$");
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(re);
      if (m) {
        var prefix = /[ \t]$/.test(m[1]) ? m[1] : (m[1] + " ");
        var parsed = parseScalarAndComment(m[2]);
        var commentSuffix = parsed.comment
          ? (/^[ \t]/.test(parsed.comment) ? parsed.comment : (" " + parsed.comment))
          : "";
        lines[i] = prefix + formattedValue + commentSuffix;
        return;
      }
    }
    lines.push(key + ": " + formattedValue);
  }

  function updateNestedLine(lines, section, key, formattedValue) {
    var bounds = findSectionBounds(lines, section);
    if (!bounds) {
      if (lines.length && lines[lines.length - 1].trim() !== "") {
        lines.push("");
      }
      lines.push(section + ":");
      lines.push("  " + key + ": " + formattedValue);
      return;
    }

    var re = new RegExp("^([ \\t]+" + escapeRegex(key) + "[ \\t]*:[ \\t]*)(.*)$");
    for (var i = bounds.start + 1; i < bounds.end; i++) {
      var m = lines[i].match(re);
      if (m) {
        var prefix = /[ \t]$/.test(m[1]) ? m[1] : (m[1] + " ");
        var parsed = parseScalarAndComment(m[2]);
        var commentSuffix = parsed.comment
          ? (/^[ \t]/.test(parsed.comment) ? parsed.comment : (" " + parsed.comment))
          : "";
        lines[i] = prefix + formattedValue + commentSuffix;
        return;
      }
    }

    var insertAt = bounds.end;
    while (insertAt > bounds.start + 1 && /^[ \t]*$/.test(lines[insertAt - 1])) {
      insertAt -= 1;
    }
    lines.splice(insertAt, 0, "  " + key + ": " + formattedValue);
  }

  function parseSiteConfig(yamlText) {
    var lines = (yamlText || "").split(/\r?\n/);
    var lockedRaw = readTopLevelValue(lines, "longmenxia_locked").toLowerCase();
    return {
      longmenxia_locked: lockedRaw === "true",
      hero_quote: readTopLevelValue(lines, "hero_quote"),
      longmenxia_api_base: readTopLevelValue(lines, "longmenxia_api_base"),
      title: readTopLevelValue(lines, "title"),
      description: readTopLevelValue(lines, "description"),
      author: {
        name: readNestedValue(lines, "author", "name"),
        location: readNestedValue(lines, "author", "location"),
        email: readNestedValue(lines, "author", "email"),
        github: readNestedValue(lines, "author", "github"),
        orcid: readNestedValue(lines, "author", "orcid"),
        xiaohongshu: readNestedValue(lines, "author", "xiaohongshu")
      },
      umami: {
        website_id: readNestedValue(lines, "umami", "website_id"),
        share_url: readNestedValue(lines, "umami", "share_url")
      }
    };
  }

  function applySiteConfig(rawYaml, values) {
    var eol = rawYaml.indexOf("\r\n") !== -1 ? "\r\n" : "\n";
    var lines = rawYaml.split(/\r?\n/);

    updateTopLevelLine(lines, "longmenxia_locked", values.longmenxia_locked ? "true" : "false");
    updateTopLevelLine(lines, "hero_quote", formatYamlString(values.hero_quote));
    updateTopLevelLine(lines, "longmenxia_api_base", formatYamlString(values.longmenxia_api_base));
    updateTopLevelLine(lines, "title", formatYamlString(values.title));
    updateTopLevelLine(lines, "description", formatYamlString(values.description));

    updateNestedLine(lines, "author", "name", formatYamlString(values.author.name));
    updateNestedLine(lines, "author", "location", formatYamlString(values.author.location));
    updateNestedLine(lines, "author", "email", formatYamlString(values.author.email));
    updateNestedLine(lines, "author", "github", formatYamlString(values.author.github));
    updateNestedLine(lines, "author", "orcid", formatYamlString(values.author.orcid));
    updateNestedLine(lines, "author", "xiaohongshu", formatYamlString(values.author.xiaohongshu));

    updateNestedLine(lines, "umami", "website_id", formatYamlString(values.umami.website_id));
    updateNestedLine(lines, "umami", "share_url", formatYamlString(values.umami.share_url));

    return lines.join(eol);
  }

  /* ---------- Module Init ---------- */

  function initSiteControl(C) {
    var panel = document.getElementById("panel-site");
    if (!panel) return;

    var state = {
      mounted: false,
      loaded: false,
      loading: false,
      saving: false,
      dirty: false,
      rawYaml: "",
      sha: "",
      lastSavedAt: ""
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

    function formatTimeNow() {
      var d = new Date();
      var hh = String(d.getHours()).padStart(2, "0");
      var mm = String(d.getMinutes()).padStart(2, "0");
      var ss = String(d.getSeconds()).padStart(2, "0");
      return hh + ":" + mm + ":" + ss;
    }

    function updateStatusUi() {
      if (!refs.statusBadge) return;
      var shortSha = state.sha ? state.sha.slice(0, 7) : "";
      if (state.loading) {
        refs.statusBadge.textContent = "正在读取配置";
      } else if (state.saving) {
        refs.statusBadge.textContent = "正在提交配置";
      } else if (!state.loaded) {
        refs.statusBadge.textContent = "尚未加载";
      } else if (state.dirty) {
        refs.statusBadge.textContent = "有未保存修改 · " + shortSha;
      } else if (state.lastSavedAt) {
        refs.statusBadge.textContent = "已保存 " + state.lastSavedAt + " · " + shortSha;
      } else {
        refs.statusBadge.textContent = "已同步 · " + shortSha;
      }

      if (refs.lmxStateBadge && refs.lmxPublic) {
        refs.lmxStateBadge.textContent = refs.lmxPublic.checked ? "公开阅读" : "锁定维护";
      }

      if (refs.saveBtn) {
        refs.saveBtn.disabled = state.loading || state.saving || !state.loaded;
        refs.saveBtn.textContent = state.saving ? "正在保存..." : "保存并发布配置";
      }
      if (refs.reloadBtn) {
        refs.reloadBtn.disabled = state.loading || state.saving;
      }
    }

    function markDirty() {
      if (!state.loaded) return;
      state.dirty = true;
      updateStatusUi();
    }

    function collectFormValues() {
      return {
        longmenxia_locked: !refs.lmxPublic.checked,
        hero_quote: refs.heroQuote.value.trim(),
        longmenxia_api_base: refs.apiBase.value.trim(),
        title: refs.title.value.trim(),
        description: refs.description.value.trim(),
        author: {
          name: refs.authorName.value.trim(),
          location: refs.authorLocation.value.trim(),
          email: refs.authorEmail.value.trim(),
          github: refs.authorGithub.value.trim(),
          orcid: refs.authorOrcid.value.trim(),
          xiaohongshu: refs.authorXiaohongshu.value.trim()
        },
        umami: {
          website_id: refs.umamiWebsiteId.value.trim(),
          share_url: refs.umamiShareUrl.value.trim()
        }
      };
    }

    function fillFormValues(cfg) {
      refs.lmxPublic.checked = !cfg.longmenxia_locked;
      refs.heroQuote.value = cfg.hero_quote || "";
      refs.apiBase.value = cfg.longmenxia_api_base || "";
      refs.title.value = cfg.title || "";
      refs.description.value = cfg.description || "";
      refs.authorName.value = cfg.author.name || "";
      refs.authorLocation.value = cfg.author.location || "";
      refs.authorEmail.value = cfg.author.email || "";
      refs.authorGithub.value = cfg.author.github || "";
      refs.authorOrcid.value = cfg.author.orcid || "";
      refs.authorXiaohongshu.value = cfg.author.xiaohongshu || "";
      refs.umamiWebsiteId.value = cfg.umami.website_id || "";
      refs.umamiShareUrl.value = cfg.umami.share_url || "";
    }

    function mountDom() {
      if (state.mounted) return;
      state.mounted = true;

      panel.innerHTML =
        '<div class="con-head">' +
          '<div>' +
            '<h2>站点配置与开关</h2>' +
            '<p>可视化编辑根目录配置文件，提交时保留原有注释与其余字段</p>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<span class="con-badge" id="site-cfg-status">尚未加载</span>' +
            '<button type="button" class="con-btn" id="site-cfg-reload">重新加载</button>' +
            '<button type="button" class="con-btn con-btn--primary" id="site-cfg-save" disabled>保存并发布配置</button>' +
          '</div>' +
        '</div>' +

        '<div id="site-cfg-error" class="con-empty" hidden></div>' +

        '<form id="site-cfg-form" autocomplete="off">' +
          '<section class="con-card">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap;">' +
              '<h3 style="margin:0;">《龙门下》与首页控制</h3>' +
              '<span class="con-badge" id="site-lmx-state">公开阅读</span>' +
            '</div>' +
            '<div style="margin-bottom:14px;">' +
              '<label class="con-switch">' +
                '<input type="checkbox" id="site-lmx-public">' +
                '<span>《龙门下》公开状态：开启后全书对外公开阅读，关闭后切换为锁定维护页</span>' +
              '</label>' +
            '</div>' +
            '<div class="con-form-grid">' +
              '<label class="con-field">' +
                '<span>首页横幅名言</span>' +
                '<input type="text" id="site-hero-quote" placeholder="输入展示在首页横幅的名言">' +
              '</label>' +
              '<label class="con-field">' +
                '<span>《龙门下》共创网关地址</span>' +
                '<input type="url" id="site-lmx-api-base" placeholder="https://api.example.com">' +
              '</label>' +
            '</div>' +
          '</section>' +

          '<section class="con-card">' +
            '<h3 style="margin:0 0 14px;">站点基础信息</h3>' +
            '<div class="con-form-grid">' +
              '<label class="con-field">' +
                '<span>站点标题</span>' +
                '<input type="text" id="site-title" placeholder="输入站点名称">' +
              '</label>' +
              '<label class="con-field">' +
                '<span>站点简介</span>' +
                '<input type="text" id="site-description" placeholder="输入站点简介">' +
              '</label>' +
            '</div>' +
          '</section>' +

          '<section class="con-card">' +
            '<h3 style="margin:0 0 14px;">作者档案信息</h3>' +
            '<div class="con-form-grid">' +
              '<label class="con-field">' +
                '<span>作者姓名</span>' +
                '<input type="text" id="site-author-name">' +
              '</label>' +
              '<label class="con-field">' +
                '<span>所在地</span>' +
                '<input type="text" id="site-author-location">' +
              '</label>' +
              '<label class="con-field">' +
                '<span>电子邮箱</span>' +
                '<input type="email" id="site-author-email">' +
              '</label>' +
              '<label class="con-field">' +
                '<span>GitHub 账号</span>' +
                '<input type="text" id="site-author-github">' +
              '</label>' +
              '<label class="con-field">' +
                '<span>ORCID 主页</span>' +
                '<input type="url" id="site-author-orcid">' +
              '</label>' +
              '<label class="con-field">' +
                '<span>小红书主页</span>' +
                '<input type="url" id="site-author-xiaohongshu">' +
              '</label>' +
            '</div>' +
          '</section>' +

          '<section class="con-card">' +
            '<h3 style="margin:0 0 14px;">Umami 访客统计</h3>' +
            '<div class="con-form-grid">' +
              '<label class="con-field">' +
                '<span>站点标识</span>' +
                '<input type="text" id="site-umami-id" placeholder="填写 Umami Website ID">' +
              '</label>' +
              '<label class="con-field">' +
                '<span>分享看板地址</span>' +
                '<input type="url" id="site-umami-share" placeholder="https://cloud.umami.is/share/...">' +
              '</label>' +
            '</div>' +
          '</section>' +
        '</form>';

      refs.statusBadge = panel.querySelector("#site-cfg-status");
      refs.reloadBtn = panel.querySelector("#site-cfg-reload");
      refs.saveBtn = panel.querySelector("#site-cfg-save");
      refs.errorBox = panel.querySelector("#site-cfg-error");
      refs.form = panel.querySelector("#site-cfg-form");
      refs.lmxStateBadge = panel.querySelector("#site-lmx-state");

      refs.lmxPublic = panel.querySelector("#site-lmx-public");
      refs.heroQuote = panel.querySelector("#site-hero-quote");
      refs.apiBase = panel.querySelector("#site-lmx-api-base");
      refs.title = panel.querySelector("#site-title");
      refs.description = panel.querySelector("#site-description");
      refs.authorName = panel.querySelector("#site-author-name");
      refs.authorLocation = panel.querySelector("#site-author-location");
      refs.authorEmail = panel.querySelector("#site-author-email");
      refs.authorGithub = panel.querySelector("#site-author-github");
      refs.authorOrcid = panel.querySelector("#site-author-orcid");
      refs.authorXiaohongshu = panel.querySelector("#site-author-xiaohongshu");
      refs.umamiWebsiteId = panel.querySelector("#site-umami-id");
      refs.umamiShareUrl = panel.querySelector("#site-umami-share");

      refs.form.addEventListener("input", markDirty);
      refs.form.addEventListener("change", markDirty);
      refs.form.addEventListener("submit", function (e) {
        e.preventDefault();
        saveConfig();
      });
      refs.saveBtn.addEventListener("click", saveConfig);
      refs.reloadBtn.addEventListener("click", function () {
        if (state.dirty && !window.confirm("当前表单有未保存的改动，确定重新加载并覆盖吗？")) {
          return;
        }
        loadConfig();
      });
    }

    function loadConfig() {
      if (state.loading) return;
      state.loading = true;
      refs.errorBox.hidden = true;
      updateStatusUi();

      C.getFile(CONFIG_PATH)
        .then(function (res) {
          var file = unwrapFile(res);
          state.rawYaml = file.text;
          state.sha = file.sha;
          state.loaded = true;
          state.dirty = false;
          var parsed = parseSiteConfig(file.text);
          fillFormValues(parsed);
          refs.form.hidden = false;
        })
        .catch(function (err) {
          refs.errorBox.innerHTML = "读取配置文件失败：" + esc(err && err.message ? err.message : String(err));
          refs.errorBox.hidden = false;
          notify("读取站点配置失败：" + (err && err.message ? err.message : String(err)), true);
        })
        .finally(function () {
          state.loading = false;
          updateStatusUi();
        });
    }

    function saveConfig() {
      if (!state.loaded || state.saving) return;
      var values = collectFormValues();
      var nextYaml = applySiteConfig(state.rawYaml, values);

      if (nextYaml === state.rawYaml) {
        state.dirty = false;
        updateStatusUi();
        notify("配置内容未发生变化，无需提交");
        return;
      }

      state.saving = true;
      updateStatusUi();

      C.putFile(CONFIG_PATH, nextYaml, COMMIT_MSG, state.sha)
        .then(function (res) {
          var nextSha = (res && res.content && res.content.sha) || (res && res.sha) || state.sha;
          state.rawYaml = nextYaml;
          state.sha = nextSha;
          state.dirty = false;
          state.lastSavedAt = formatTimeNow();

          if (window.SITE_ANALYTICS_CONFIG && window.SITE_ANALYTICS_CONFIG.umami) {
            window.SITE_ANALYTICS_CONFIG.umami.website_id = values.umami.website_id;
            window.SITE_ANALYTICS_CONFIG.umami.share_url = values.umami.share_url;
          }
          window.LMX_ADMIN_API_BASE = values.longmenxia_api_base;

          notify("站点配置已保存并发布，约一分钟后全站生效");
        })
        .catch(function (err) {
          notify("保存站点配置失败：" + (err && err.message ? err.message : String(err)), true);
        })
        .finally(function () {
          state.saving = false;
          updateStatusUi();
        });
    }

    C.onTab("site", function () {
      mountDom();
      if (!state.loaded && !state.loading) {
        loadConfig();
      }
    });
  }

  if (window.ADMIN_CONSOLE) {
    initSiteControl(window.ADMIN_CONSOLE);
  } else {
    document.addEventListener("DOMContentLoaded", function () {
      if (window.ADMIN_CONSOLE) {
        initSiteControl(window.ADMIN_CONSOLE);
      }
    });
  }
})();
