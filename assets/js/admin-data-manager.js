/* ============================================================
   站点数据资产管理模块 (/admin/ -> #panel-data)
   负责 _data/friends.yml、_data/stack.yml、_data/uses.yml、_data/albums.yml
   的可视化增删改查与 YAML 序列化回写
   ============================================================ */
(function () {
  "use strict";

  var SUBTABS = [
    {
      key: "friends",
      label: "友链管理",
      path: "_data/friends.yml",
      saveLabel: "保存友链",
      commitMsg: "更新友链数据"
    },
    {
      key: "stack",
      label: "技术栈",
      path: "_data/stack.yml",
      saveLabel: "保存技术栈",
      commitMsg: "更新技术栈数据"
    },
    {
      key: "uses",
      label: "装备栈",
      path: "_data/uses.yml",
      saveLabel: "保存装备栈",
      commitMsg: "更新装备栈数据"
    },
    {
      key: "albums",
      label: "相册足迹",
      path: "_data/albums.yml",
      saveLabel: "保存相册",
      commitMsg: "更新相册足迹数据"
    }
  ];

  var SUBTAB_MAP = {};
  SUBTABS.forEach(function (t) {
    SUBTAB_MAP[t.key] = t;
  });

  function createTabState() {
    return {
      loaded: false,
      loading: false,
      saving: false,
      dirty: false,
      error: "",
      sha: "",
      rawText: "",
      data: null,
      selectedGroupIndex: 0,
      editingIndex: -1,
      addingGroup: false,
      draftAlbum: null
    };
  }

  var state = {
    mounted: false,
    activeTab: "friends",
    tabs: {
      friends: createTabState(),
      stack: createTabState(),
      uses: createTabState(),
      albums: createTabState()
    }
  };

  /* ---------- 基础工具 ---------- */
  function getConsole() {
    return window.ADMIN_CONSOLE || {};
  }

  function esc(val) {
    var api = getConsole();
    var str = val == null ? "" : String(val);
    if (typeof api.escapeHtml === "function") {
      return api.escapeHtml(str);
    }
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function toast(msg, isError) {
    var api = getConsole();
    if (typeof api.toast === "function") {
      if (isError) {
        api.toast(msg, "error");
      } else {
        api.toast(msg);
      }
    }
  }

  function hasJsYaml() {
    return (
      typeof window.jsyaml === "object" &&
      window.jsyaml !== null &&
      typeof window.jsyaml.load === "function" &&
      typeof window.jsyaml.dump === "function"
    );
  }

  function currentYearMonth() {
    var now = new Date();
    var y = now.getFullYear();
    var m = now.getMonth() + 1;
    return y + "." + (m < 10 ? "0" + m : String(m));
  }

  function decodeBase64Utf8(b64) {
    var binary = atob((b64 || "").replace(/\s/g, ""));
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder("utf-8").decode(bytes);
  }

  function normalizeFileResult(res) {
    if (!res) return { content: "", sha: "" };
    if (typeof res === "string") return { content: res, sha: "" };
    var content = "";
    if (typeof res.content === "string") {
      content = res.encoding === "base64" ? decodeBase64Utf8(res.content) : res.content;
    } else if (typeof res.text === "string") {
      content = res.text;
    }
    return {
      content: content,
      sha: res.sha || ""
    };
  }

  function extractSha(res, fallback) {
    if (res && res.content && res.content.sha) return res.content.sha;
    if (res && res.sha) return res.sha;
    return fallback || "";
  }

  function safeHref(url) {
    var s = (url || "").trim();
    if (!s) return "";
    if (/^(https?:\/\/|\/)/i.test(s)) return s;
    return "";
  }

  function strVal(v) {
    return v == null ? "" : String(v);
  }

  function trimVal(v) {
    return strVal(v).trim();
  }

  function slugify(text, fallbackPrefix) {
    var cleaned = trimVal(text)
      .toLowerCase()
      .replace(/[^a-z0-9\-_]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return cleaned || (fallbackPrefix || "item") + "-" + Date.now().toString(36);
  }

  function swapArray(arr, i, j) {
    if (!Array.isArray(arr) || i < 0 || j < 0 || i >= arr.length || j >= arr.length) return false;
    var tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
    return true;
  }

  function cloneAlbum(alb) {
    var coords = Array.isArray(alb && alb.coords) ? alb.coords : [0, 0];
    var photos = Array.isArray(alb && alb.photos) ? alb.photos : [];
    return {
      id: strVal(alb && alb.id),
      title: strVal(alb && alb.title),
      title_en: strVal(alb && alb.title_en),
      province: strVal(alb && alb.province),
      province_en: strVal(alb && alb.province_en),
      city: strVal(alb && alb.city),
      lng: coords[0] != null && coords[0] !== "" ? String(coords[0]) : "",
      lat: coords[1] != null && coords[1] !== "" ? String(coords[1]) : "",
      date: strVal(alb && alb.date),
      description: strVal(alb && alb.description),
      description_en: strVal(alb && alb.description_en),
      cover: strVal(alb && alb.cover),
      photos: photos.map(function (p) {
        return {
          image: strVal(p && p.image),
          caption: strVal(p && p.caption)
        };
      })
    };
  }

  function createEmptyAlbumDraft() {
    return {
      id: "",
      title: "",
      title_en: "",
      province: "",
      province_en: "",
      city: "",
      lng: "",
      lat: "",
      date: currentYearMonth(),
      description: "",
      description_en: "",
      cover: "",
      photos: []
    };
  }

  /* ---------- 数据规范化与序列化 ---------- */
  function normalizeData(key, parsed) {
    if (key === "friends") {
      var groups = Array.isArray(parsed && parsed.groups) ? parsed.groups : [];
      return {
        groups: groups.map(function (g, idx) {
          var links = Array.isArray(g && g.links) ? g.links : [];
          return {
            id: strVal(g && g.id) || "group-" + (idx + 1),
            title_zh: strVal(g && g.title_zh) || "未命名分组",
            title_en: strVal(g && g.title_en),
            links: links.map(function (l) {
              return {
                name: strVal(l && l.name),
                name_en: strVal(l && l.name_en),
                url: strVal(l && l.url),
                avatar: strVal(l && l.avatar),
                desc_zh: strVal(l && l.desc_zh),
                desc_en: strVal(l && l.desc_en)
              };
            })
          };
        })
      };
    }

    if (key === "stack") {
      var sGroups = Array.isArray(parsed && parsed.groups) ? parsed.groups : [];
      return {
        updated: strVal(parsed && parsed.updated) || currentYearMonth(),
        groups: sGroups.map(function (g, idx) {
          var items = Array.isArray(g && g.items) ? g.items : [];
          return {
            id: strVal(g && g.id) || "group-" + (idx + 1),
            icon: strVal(g && g.icon) || "fas fa-layer-group",
            title_zh: strVal(g && g.title_zh) || "未命名分组",
            title_en: strVal(g && g.title_en),
            items: items.map(function (it) {
              return {
                name: strVal(it && it.name),
                tag_zh: strVal(it && it.tag_zh),
                tag_en: strVal(it && it.tag_en),
                desc_zh: strVal(it && it.desc_zh),
                desc_en: strVal(it && it.desc_en),
                url: strVal(it && it.url)
              };
            })
          };
        })
      };
    }

    if (key === "uses") {
      var uGroups = Array.isArray(parsed && parsed.groups) ? parsed.groups : [];
      return {
        updated: strVal(parsed && parsed.updated) || currentYearMonth(),
        groups: uGroups.map(function (g, idx) {
          var items = Array.isArray(g && g.items) ? g.items : [];
          return {
            id: strVal(g && g.id) || "group-" + (idx + 1),
            icon: strVal(g && g.icon) || "fas fa-toolbox",
            title_zh: strVal(g && g.title_zh) || "未命名分组",
            title_en: strVal(g && g.title_en),
            items: items.map(function (it) {
              return {
                name: strVal(it && it.name),
                name_en: strVal(it && it.name_en),
                tag_zh: strVal(it && it.tag_zh),
                tag_en: strVal(it && it.tag_en),
                image: strVal(it && it.image),
                desc_zh: strVal(it && it.desc_zh),
                desc_en: strVal(it && it.desc_en)
              };
            })
          };
        })
      };
    }

    if (key === "albums") {
      var list = Array.isArray(parsed) ? parsed : [];
      return list.map(function (alb, idx) {
        var coords = Array.isArray(alb && alb.coords) ? alb.coords : [0, 0];
        var lng = Number(coords[0]);
        var lat = Number(coords[1]);
        var photos = Array.isArray(alb && alb.photos) ? alb.photos : [];
        return {
          id: strVal(alb && alb.id) || "album-" + (idx + 1),
          title: strVal(alb && alb.title),
          title_en: strVal(alb && alb.title_en),
          province: strVal(alb && alb.province),
          province_en: strVal(alb && alb.province_en),
          city: strVal(alb && alb.city),
          coords: [isFinite(lng) ? lng : 0, isFinite(lat) ? lat : 0],
          date: strVal(alb && alb.date),
          description: strVal(alb && alb.description),
          description_en: strVal(alb && alb.description_en),
          cover: strVal(alb && alb.cover),
          photos: photos.map(function (p) {
            return {
              image: strVal(p && p.image),
              caption: strVal(p && p.caption)
            };
          })
        };
      });
    }

    return parsed;
  }

  function serializeData(key, data) {
    if (key === "friends") {
      return {
        groups: (data.groups || []).map(function (g) {
          return {
            id: trimVal(g.id),
            title_zh: trimVal(g.title_zh),
            title_en: trimVal(g.title_en),
            links: (g.links || []).map(function (l) {
              return {
                name: trimVal(l.name),
                name_en: trimVal(l.name_en) || trimVal(l.name),
                url: trimVal(l.url),
                avatar: trimVal(l.avatar),
                desc_zh: trimVal(l.desc_zh),
                desc_en: trimVal(l.desc_en)
              };
            })
          };
        })
      };
    }

    if (key === "stack") {
      var updatedStack = currentYearMonth();
      data.updated = updatedStack;
      return {
        updated: updatedStack,
        groups: (data.groups || []).map(function (g) {
          return {
            id: trimVal(g.id),
            icon: trimVal(g.icon) || "fas fa-layer-group",
            title_zh: trimVal(g.title_zh),
            title_en: trimVal(g.title_en),
            items: (g.items || []).map(function (it) {
              var out = {
                name: trimVal(it.name),
                tag_zh: trimVal(it.tag_zh),
                tag_en: trimVal(it.tag_en),
                desc_zh: trimVal(it.desc_zh),
                desc_en: trimVal(it.desc_en)
              };
              var url = trimVal(it.url);
              if (url) out.url = url;
              return out;
            })
          };
        })
      };
    }

    if (key === "uses") {
      var updatedUses = currentYearMonth();
      data.updated = updatedUses;
      return {
        updated: updatedUses,
        groups: (data.groups || []).map(function (g) {
          return {
            id: trimVal(g.id),
            icon: trimVal(g.icon) || "fas fa-toolbox",
            title_zh: trimVal(g.title_zh),
            title_en: trimVal(g.title_en),
            items: (g.items || []).map(function (it) {
              var out = {
                name: trimVal(it.name),
                name_en: trimVal(it.name_en),
                tag_zh: trimVal(it.tag_zh),
                tag_en: trimVal(it.tag_en)
              };
              var img = trimVal(it.image);
              if (img) out.image = img;
              out.desc_zh = trimVal(it.desc_zh);
              out.desc_en = trimVal(it.desc_en);
              return out;
            })
          };
        })
      };
    }

    if (key === "albums") {
      return (Array.isArray(data) ? data : []).map(function (alb) {
        var coords = Array.isArray(alb.coords) ? alb.coords : [0, 0];
        var lng = Number(coords[0]);
        var lat = Number(coords[1]);
        return {
          id: trimVal(alb.id),
          title: trimVal(alb.title),
          title_en: trimVal(alb.title_en),
          province: trimVal(alb.province),
          province_en: trimVal(alb.province_en),
          city: trimVal(alb.city),
          coords: [isFinite(lng) ? lng : 0, isFinite(lat) ? lat : 0],
          date: trimVal(alb.date),
          description: trimVal(alb.description),
          description_en: trimVal(alb.description_en),
          cover: trimVal(alb.cover),
          photos: (alb.photos || [])
            .filter(function (p) {
              return trimVal(p.image) !== "";
            })
            .map(function (p) {
              return {
                image: trimVal(p.image),
                caption: trimVal(p.caption)
              };
            })
        };
      });
    }

    return data;
  }

  function dumpYaml(key, data) {
    var payload = serializeData(key, data);
    return window.jsyaml.dump(payload, { lineWidth: -1, noRefs: true });
  }

  function markDirty(key) {
    var tab = state.tabs[key];
    if (!tab) return;
    tab.dirty = true;
    if ((key === "stack" || key === "uses") && tab.data) {
      tab.data.updated = currentYearMonth();
    }
  }

  /* ---------- 样式注入 ---------- */
  function injectStyles() {
    if (document.getElementById("adm-data-styles")) return;
    var style = document.createElement("style");
    style.id = "adm-data-styles";
    style.textContent = [
      ".adm-subtab-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#d97706;margin-left:6px;vertical-align:middle;}",
      ".adm-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px;}",
      ".adm-toolbar__left,.adm-toolbar__right{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}",
      ".adm-meta-tag{font-size:0.78rem;color:var(--st-muted,#656d76);background:var(--st-surface-2,#f1f4f8);padding:4px 10px;border-radius:6px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;}",
      ".adm-dirty-pill{display:inline-flex;align-items:center;gap:6px;font-size:0.78rem;font-weight:600;color:#b45309;background:rgba(217,119,6,0.14);border:1px solid rgba(217,119,6,0.35);padding:3px 10px;border-radius:999px;}",
      "html[data-theme='dark'] .adm-dirty-pill{color:#fbbf24;background:rgba(251,191,36,0.14);border-color:rgba(251,191,36,0.35);}",
      ".adm-section-title{margin:0 0 12px;font-size:0.96rem;font-weight:700;color:var(--st-ink,#161b22);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}",
      ".adm-group-bar{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap;}",
      ".adm-group-select-wrap{min-width:240px;flex:1;max-width:420px;}",
      ".adm-inline-box{margin-top:14px;padding-top:14px;border-top:1px dashed var(--st-border,#dfe5ec);}",
      ".adm-stack-gap{display:flex;flex-direction:column;gap:16px;}",
      ".adm-actions{display:inline-flex;align-items:center;gap:6px;flex-wrap:nowrap;}",
      ".adm-actions .con-btn{padding:4px 9px;font-size:0.78rem;}",
      ".adm-cell-media{display:flex;align-items:center;gap:10px;min-width:160px;}",
      ".adm-avatar{width:36px;height:36px;border-radius:8px;object-fit:cover;background:var(--st-surface-2,#f1f4f8);border:1px solid var(--st-border,#dfe5ec);flex-shrink:0;}",
      ".adm-thumb{width:52px;height:36px;border-radius:6px;object-fit:cover;background:var(--st-surface-2,#f1f4f8);border:1px solid var(--st-border,#dfe5ec);flex-shrink:0;}",
      ".adm-img-fallback{display:inline-flex;align-items:center;justify-content:center;color:var(--st-muted,#656d76);font-size:0.72rem;}",
      ".adm-primary-text{font-weight:600;color:var(--st-ink,#161b22);line-height:1.35;}",
      ".adm-sub-text{font-size:0.78rem;color:var(--st-muted,#656d76);line-height:1.4;margin-top:2px;word-break:break-word;}",
      ".adm-link{color:var(--st-accent,#1f4e5f);text-decoration:none;word-break:break-all;font-size:0.82rem;}",
      ".adm-link:hover{text-decoration:underline;}",
      ".adm-tag{display:inline-block;padding:2px 8px;border-radius:999px;font-size:0.75rem;font-weight:600;background:var(--st-accent-soft,#eaf1f2);color:var(--st-accent,#1f4e5f);}",
      ".adm-edit-card{border-color:var(--st-accent,#1f4e5f);box-shadow:0 0 0 1px var(--st-accent-soft,#eaf1f2);}",
      ".adm-form-actions{display:flex;align-items:center;gap:10px;margin-top:14px;flex-wrap:wrap;}",
      ".adm-field-full{grid-column:1 / -1;}",
      ".adm-table-wrap{width:100%;overflow-x:auto;}",
      ".adm-album-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:16px;}",
      ".adm-album-card{display:flex;flex-direction:column;gap:10px;padding:14px;}",
      ".adm-album-cover-wrap{position:relative;width:100%;aspect-ratio:16 / 10;border-radius:8px;overflow:hidden;background:var(--st-surface-2,#f1f4f8);border:1px solid var(--st-border,#dfe5ec);display:flex;align-items:center;justify-content:center;}",
      ".adm-album-cover{width:100%;height:100%;object-fit:cover;display:block;}",
      ".adm-album-count{position:absolute;right:8px;bottom:8px;background:rgba(15,23,42,0.78);color:#fff;font-size:0.74rem;font-weight:600;padding:3px 8px;border-radius:6px;}",
      ".adm-album-meta{font-size:0.8rem;color:var(--st-muted,#656d76);}",
      ".adm-album-desc{font-size:0.82rem;color:var(--st-body,#363e49);line-height:1.5;min-height:1.5em;}",
      ".adm-album-foot{margin-top:auto;padding-top:10px;border-top:1px solid var(--st-border,#dfe5ec);display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;}",
      ".adm-photo-list{display:flex;flex-direction:column;gap:10px;margin-top:10px;}",
      ".adm-photo-row{display:grid;grid-template-columns:64px 1fr 1fr auto;gap:10px;align-items:end;padding:10px;border:1px solid var(--st-border,#dfe5ec);border-radius:8px;background:var(--st-bg,#f6f8fa);}",
      ".adm-photo-preview{width:64px;height:48px;border-radius:6px;object-fit:cover;background:var(--st-surface-2,#f1f4f8);border:1px solid var(--st-border,#dfe5ec);}",
      ".adm-raw-textarea{width:100%;min-height:360px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:0.84rem;line-height:1.55;padding:12px;border:1px solid var(--st-border,#dfe5ec);border-radius:8px;background:var(--st-bg,#f6f8fa);color:var(--st-ink,#161b22);resize:vertical;}",
      ".adm-notice-warn{border-left:4px solid #d97706;}",
      ".adm-notice-err{border-left:4px solid var(--st-danger,#c93b3b);}",
      "@media (max-width: 760px){.adm-photo-row{grid-template-columns:1fr;}}"
    ].join("\n");
    document.head.appendChild(style);
  }

  /* ---------- 远程读写 ---------- */
  function loadTabFile(key, forceReload) {
    var cfg = SUBTAB_MAP[key];
    var tab = state.tabs[key];
    if (!cfg || !tab) return Promise.resolve();
    if (tab.loading) return Promise.resolve();
    if (tab.loaded && !forceReload) {
      render();
      return Promise.resolve();
    }

    var api = getConsole();
    if (typeof api.getFile !== "function") {
      tab.error = "未检测到后台文件读取接口";
      render();
      return Promise.resolve();
    }

    tab.loading = true;
    tab.error = "";
    render();

    return Promise.resolve()
      .then(function () {
        return api.getFile(cfg.path);
      })
      .then(function (res) {
        var file = normalizeFileResult(res);
        tab.sha = file.sha;
        tab.rawText = file.content;
        tab.loaded = true;
        tab.dirty = false;
        tab.editingIndex = -1;
        tab.addingGroup = false;
        tab.draftAlbum = null;

        if (hasJsYaml()) {
          var parsed = window.jsyaml.load(file.content || "");
          tab.data = normalizeData(key, parsed);
          if (tab.data && Array.isArray(tab.data.groups)) {
            if (tab.selectedGroupIndex >= tab.data.groups.length) {
              tab.selectedGroupIndex = 0;
            }
          }
        } else {
          tab.data = null;
        }
      })
      .catch(function (err) {
        tab.error = (err && err.message) ? err.message : "读取数据文件失败";
        toast("加载失败：" + tab.error, true);
      })
      .then(function () {
        tab.loading = false;
        render();
      });
  }

  function saveTabFile(key) {
    var cfg = SUBTAB_MAP[key];
    var tab = state.tabs[key];
    if (!cfg || !tab || tab.saving) return;

    var api = getConsole();
    if (typeof api.putFile !== "function") {
      toast("未检测到后台文件保存接口", true);
      return;
    }

    var yamlContent = "";
    try {
      if (hasJsYaml() && tab.data !== null) {
        yamlContent = dumpYaml(key, tab.data);
      } else {
        yamlContent = tab.rawText || "";
      }
    } catch (err) {
      toast("YAML 序列化失败：" + ((err && err.message) || "格式错误"), true);
      return;
    }

    tab.saving = true;
    render();

    Promise.resolve()
      .then(function () {
        return api.putFile(cfg.path, yamlContent, cfg.commitMsg, tab.sha);
      })
      .then(function (res) {
        tab.sha = extractSha(res, tab.sha);
        tab.rawText = yamlContent;
        tab.dirty = false;
        toast(cfg.saveLabel + "成功");
        if (!tab.sha && typeof api.getFile === "function") {
          return Promise.resolve(api.getFile(cfg.path))
            .then(function (fresh) {
              tab.sha = normalizeFileResult(fresh).sha || tab.sha;
            })
            .catch(function () {});
        }
      })
      .catch(function (err) {
        var msg = (err && err.message) ? err.message : "保存失败";
        toast("保存失败：" + msg, true);
      })
      .then(function () {
        tab.saving = false;
        render();
      });
  }

  /* ---------- 视图渲染 ---------- */
  function getPanel() {
    return document.getElementById("panel-data");
  }

  function renderSubtabs() {
    return (
      '<div class="con-subtabs" role="tablist" aria-label="站点数据分类">' +
      SUBTABS.map(function (t) {
        var isActive = state.activeTab === t.key;
        var isDirty = state.tabs[t.key].dirty;
        return (
          '<button type="button" class="con-subtab' +
          (isActive ? " is-active" : "") +
          '" role="tab" aria-selected="' +
          (isActive ? "true" : "false") +
          '" data-adm-tab="' +
          t.key +
          '"' +
          (isDirty ? ' title="有未保存修改"' : "") +
          ">" +
          esc(t.label) +
          (isDirty ? '<span class="adm-subtab-dot" aria-label="有未保存修改"></span>' : "") +
          "</button>"
        );
      }).join("") +
      "</div>"
    );
  }

  function renderToolbar(key) {
    var cfg = SUBTAB_MAP[key];
    var tab = state.tabs[key];
    var updatedHtml = "";
    if ((key === "stack" || key === "uses") && tab.data && tab.data.updated) {
      updatedHtml = '<span class="adm-meta-tag">更新日期 ' + esc(tab.data.updated) + "</span>";
    }
    var dirtyHtml = tab.dirty
      ? '<span class="adm-dirty-pill">有未保存修改</span>'
      : "";
    var saveBtnLabel = tab.saving ? "保存中..." : cfg.saveLabel;
    var saveDisabled = tab.saving || tab.loading || (!tab.loaded && !tab.rawText);

    return (
      '<div class="adm-toolbar">' +
      '<div class="adm-toolbar__left">' +
      '<span class="adm-meta-tag">' + esc(cfg.path) + "</span>" +
      updatedHtml +
      dirtyHtml +
      "</div>" +
      '<div class="adm-toolbar__right">' +
      '<button type="button" class="con-btn" data-adm-action="reload"' +
      (tab.loading || tab.saving ? " disabled" : "") +
      ">重新加载</button>" +
      '<button type="button" class="con-btn con-btn--primary" data-adm-action="save"' +
      (saveDisabled ? " disabled" : "") +
      ">" + esc(saveBtnLabel) + "</button>" +
      "</div>" +
      "</div>"
    );
  }

  function renderJsYamlFallback(key) {
    var tab = state.tabs[key];
    return (
      '<div class="adm-stack-gap">' +
      '<div class="con-card adm-notice-warn">' +
      '<div class="adm-section-title"><span>YAML 解析组件未加载</span>' +
      '<button type="button" class="con-btn" data-adm-action="retry-yaml">重试检测</button></div>' +
      '<p class="adm-sub-text">未能检测到 js-yaml 解析库，可视化表单暂时不可用。你可以重试检测，或在下方直接编辑原始 YAML 内容并保存。</p>' +
      "</div>" +
      '<div class="con-card">' +
      '<div class="con-field">' +
      "<label>原始 YAML 内容</label>" +
      '<textarea class="adm-raw-textarea" data-adm-raw-editor spellcheck="false">' +
      esc(tab.rawText || "") +
      "</textarea>" +
      "</div>" +
      "</div>" +
      "</div>"
    );
  }

  function renderGroupBar(key, groups, selectedIndex, withIcon) {
    var tab = state.tabs[key];
    var listKey = key === "friends" ? "links" : "items";
    var optionsHtml = groups
      .map(function (g, idx) {
        var count = Array.isArray(g[listKey]) ? g[listKey].length : 0;
        return (
          '<option value="' + idx + '"' + (idx === selectedIndex ? " selected" : "") + ">" +
          esc(g.title_zh || g.id) + " · " + count + " 项</option>"
        );
      })
      .join("");

    var addGroupFormHtml = "";
    if (tab.addingGroup) {
      addGroupFormHtml =
        '<form class="adm-inline-box" data-adm-form="add-group">' +
        '<div class="con-form-grid">' +
        '<div class="con-field"><label>分组标识</label><input type="text" name="id" placeholder="例如 tools" required></div>' +
        '<div class="con-field"><label>中文分组名</label><input type="text" name="title_zh" placeholder="输入分组中文标题" required></div>' +
        '<div class="con-field"><label>英文分组名</label><input type="text" name="title_en" placeholder="输入分组英文标题"></div>' +
        (withIcon
          ? '<div class="con-field"><label>图标类名</label><input type="text" name="icon" placeholder="例如 fas fa-code"></div>'
          : "") +
        "</div>" +
        '<div class="adm-form-actions">' +
        '<button type="submit" class="con-btn con-btn--primary">确认新增分组</button>' +
        '<button type="button" class="con-btn" data-adm-action="cancel-add-group">取消</button>' +
        "</div>" +
        "</form>";
    }

    return (
      '<div class="con-card">' +
      '<div class="adm-group-bar">' +
      '<div class="con-field adm-group-select-wrap">' +
      "<label>选择分组</label>" +
      (groups.length
        ? '<select data-adm-group-select>' + optionsHtml + "</select>"
        : '<div class="adm-sub-text">暂无分组，请先新增分组</div>') +
      "</div>" +
      '<button type="button" class="con-btn" data-adm-action="toggle-add-group">' +
      (tab.addingGroup ? "收起新增分组" : "新增分组") +
      "</button>" +
      "</div>" +
      addGroupFormHtml +
      "</div>"
    );
  }

  /* ---------- 1. 友链管理 ---------- */
  function renderFriendsPanel() {
    var tab = state.tabs.friends;
    var groups = (tab.data && tab.data.groups) || [];
    var gIdx = Math.min(Math.max(tab.selectedGroupIndex, 0), Math.max(groups.length - 1, 0));
    tab.selectedGroupIndex = gIdx;
    var group = groups[gIdx];
    var links = (group && group.links) || [];

    var editCardHtml = "";
    if (group && tab.editingIndex >= 0 && tab.editingIndex < links.length) {
      var cur = links[tab.editingIndex];
      editCardHtml =
        '<div class="con-card adm-edit-card">' +
        '<div class="adm-section-title"><span>编辑友链</span></div>' +
        '<form data-adm-form="edit-friend" data-index="' + tab.editingIndex + '">' +
        '<div class="con-form-grid">' +
        '<div class="con-field"><label>名称</label><input type="text" name="name" value="' + esc(cur.name) + '" required></div>' +
        '<div class="con-field"><label>英文名称</label><input type="text" name="name_en" value="' + esc(cur.name_en) + '"></div>' +
        '<div class="con-field"><label>链接地址</label><input type="url" name="url" value="' + esc(cur.url) + '" required></div>' +
        '<div class="con-field"><label>头像路径</label><input type="text" name="avatar" value="' + esc(cur.avatar) + '"></div>' +
        '<div class="con-field"><label>中文简介</label><input type="text" name="desc_zh" value="' + esc(cur.desc_zh) + '"></div>' +
        '<div class="con-field"><label>英文简介</label><input type="text" name="desc_en" value="' + esc(cur.desc_en) + '"></div>' +
        "</div>" +
        '<div class="adm-form-actions">' +
        '<button type="submit" class="con-btn con-btn--primary">确认修改</button>' +
        '<button type="button" class="con-btn" data-adm-action="cancel-edit">取消</button>' +
        "</div>" +
        "</form>" +
        "</div>";
    }

    var listCardHtml = "";
    if (!group) {
      listCardHtml = '<div class="con-card"><div class="con-empty">请先创建一个友链分组</div></div>';
    } else if (!links.length) {
      listCardHtml = '<div class="con-card"><div class="con-empty">当前分组暂无友链，请在下方表单添加</div></div>';
    } else {
      var rows = links
        .map(function (link, idx) {
          var href = safeHref(link.url);
          var avatarHtml = link.avatar
            ? '<img class="adm-avatar" src="' + esc(link.avatar) + '" alt="' + esc(link.name) + '" data-adm-img>'
            : '<span class="adm-avatar adm-img-fallback">无图</span>';
          return (
            "<tr>" +
            "<td>" +
            '<div class="adm-cell-media">' +
            avatarHtml +
            "<div>" +
            '<div class="adm-primary-text">' + esc(link.name) + "</div>" +
            (link.name_en && link.name_en !== link.name
              ? '<div class="adm-sub-text">' + esc(link.name_en) + "</div>"
              : "") +
            "</div></div>" +
            "</td>" +
            "<td>" +
            (href
              ? '<a class="adm-link" href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(link.url) + "</a>"
              : '<span class="adm-sub-text">' + esc(link.url) + "</span>") +
            "</td>" +
            "<td>" +
            '<div class="adm-primary-text">' + esc(link.desc_zh) + "</div>" +
            (link.desc_en ? '<div class="adm-sub-text">' + esc(link.desc_en) + "</div>" : "") +
            "</td>" +
            "<td>" +
            '<div class="adm-actions">' +
            '<button type="button" class="con-btn" data-adm-action="edit-item" data-index="' + idx + '">编辑</button>' +
            '<button type="button" class="con-btn" data-adm-action="move-up" data-index="' + idx + '"' +
            (idx === 0 ? " disabled" : "") + ">上移</button>" +
            '<button type="button" class="con-btn" data-adm-action="move-down" data-index="' + idx + '"' +
            (idx === links.length - 1 ? " disabled" : "") + ">下移</button>" +
            '<button type="button" class="con-btn con-btn--danger" data-adm-action="delete-item" data-index="' + idx + '">删除</button>' +
            "</div>" +
            "</td>" +
            "</tr>"
          );
        })
        .join("");

      listCardHtml =
        '<div class="con-card">' +
        '<div class="adm-section-title"><span>友链列表</span><span class="adm-sub-text">共 ' + links.length + " 条</span></div>" +
        '<div class="adm-table-wrap">' +
        '<table class="con-table">' +
        "<thead><tr><th>友链名称</th><th>链接地址</th><th>简介</th><th>操作</th></tr></thead>" +
        "<tbody>" + rows + "</tbody>" +
        "</table>" +
        "</div>" +
        "</div>";
    }

    var addCardHtml = group
      ? '<div class="con-card">' +
        '<div class="adm-section-title"><span>添加友链</span></div>' +
        '<form data-adm-form="add-friend">' +
        '<div class="con-form-grid">' +
        '<div class="con-field"><label>名称</label><input type="text" name="name" placeholder="输入博主或站点名称" required></div>' +
        '<div class="con-field"><label>英文名称</label><input type="text" name="name_en" placeholder="留空默认与名称一致"></div>' +
        '<div class="con-field"><label>链接地址</label><input type="url" name="url" placeholder="https://example.com" required></div>' +
        '<div class="con-field"><label>头像路径</label><input type="text" name="avatar" placeholder="/images/friends/avatar.jpg"></div>' +
        '<div class="con-field"><label>中文简介</label><input type="text" name="desc_zh" placeholder="输入中文简介"></div>' +
        '<div class="con-field"><label>英文简介</label><input type="text" name="desc_en" placeholder="输入英文简介"></div>' +
        "</div>" +
        '<div class="adm-form-actions">' +
        '<button type="submit" class="con-btn con-btn--primary">添加友链</button>' +
        "</div>" +
        "</form>" +
        "</div>"
      : "";

    return (
      '<div class="adm-stack-gap">' +
      renderGroupBar("friends", groups, gIdx, false) +
      editCardHtml +
      listCardHtml +
      addCardHtml +
      "</div>"
    );
  }

  /* ---------- 2. 技术栈 ---------- */
  function renderStackPanel() {
    var tab = state.tabs.stack;
    var groups = (tab.data && tab.data.groups) || [];
    var gIdx = Math.min(Math.max(tab.selectedGroupIndex, 0), Math.max(groups.length - 1, 0));
    tab.selectedGroupIndex = gIdx;
    var group = groups[gIdx];
    var items = (group && group.items) || [];

    var editCardHtml = "";
    if (group && tab.editingIndex >= 0 && tab.editingIndex < items.length) {
      var cur = items[tab.editingIndex];
      editCardHtml =
        '<div class="con-card adm-edit-card">' +
        '<div class="adm-section-title"><span>编辑技术项</span></div>' +
        '<form data-adm-form="edit-stack" data-index="' + tab.editingIndex + '">' +
        '<div class="con-form-grid">' +
        '<div class="con-field"><label>名称</label><input type="text" name="name" value="' + esc(cur.name) + '" required></div>' +
        '<div class="con-field"><label>链接地址</label><input type="url" name="url" value="' + esc(cur.url) + '"></div>' +
        '<div class="con-field"><label>中文标签</label><input type="text" name="tag_zh" value="' + esc(cur.tag_zh) + '"></div>' +
        '<div class="con-field"><label>英文标签</label><input type="text" name="tag_en" value="' + esc(cur.tag_en) + '"></div>' +
        '<div class="con-field adm-field-full"><label>中文说明</label><input type="text" name="desc_zh" value="' + esc(cur.desc_zh) + '"></div>' +
        '<div class="con-field adm-field-full"><label>英文说明</label><input type="text" name="desc_en" value="' + esc(cur.desc_en) + '"></div>' +
        "</div>" +
        '<div class="adm-form-actions">' +
        '<button type="submit" class="con-btn con-btn--primary">确认修改</button>' +
        '<button type="button" class="con-btn" data-adm-action="cancel-edit">取消</button>' +
        "</div>" +
        "</form>" +
        "</div>";
    }

    var listCardHtml = "";
    if (!group) {
      listCardHtml = '<div class="con-card"><div class="con-empty">请先创建一个技术栈分组</div></div>';
    } else if (!items.length) {
      listCardHtml = '<div class="con-card"><div class="con-empty">当前分组暂无条目，请在下方表单添加</div></div>';
    } else {
      var rows = items
        .map(function (it, idx) {
          var href = safeHref(it.url);
          return (
            "<tr>" +
            "<td>" +
            '<div class="adm-primary-text">' + esc(it.name) + "</div>" +
            (href
              ? '<a class="adm-link" href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(it.url) + "</a>"
              : "") +
            "</td>" +
            "<td>" +
            (it.tag_zh ? '<span class="adm-tag">' + esc(it.tag_zh) + "</span>" : "") +
            (it.tag_en ? '<div class="adm-sub-text">' + esc(it.tag_en) + "</div>" : "") +
            "</td>" +
            "<td>" +
            '<div class="adm-primary-text">' + esc(it.desc_zh) + "</div>" +
            (it.desc_en ? '<div class="adm-sub-text">' + esc(it.desc_en) + "</div>" : "") +
            "</td>" +
            "<td>" +
            '<div class="adm-actions">' +
            '<button type="button" class="con-btn" data-adm-action="edit-item" data-index="' + idx + '">编辑</button>' +
            '<button type="button" class="con-btn" data-adm-action="move-up" data-index="' + idx + '"' +
            (idx === 0 ? " disabled" : "") + ">上移</button>" +
            '<button type="button" class="con-btn" data-adm-action="move-down" data-index="' + idx + '"' +
            (idx === items.length - 1 ? " disabled" : "") + ">下移</button>" +
            '<button type="button" class="con-btn con-btn--danger" data-adm-action="delete-item" data-index="' + idx + '">删除</button>' +
            "</div>" +
            "</td>" +
            "</tr>"
          );
        })
        .join("");

      listCardHtml =
        '<div class="con-card">' +
        '<div class="adm-section-title"><span>技术条目</span><span class="adm-sub-text">共 ' + items.length + " 项</span></div>" +
        '<div class="adm-table-wrap">' +
        '<table class="con-table">' +
        "<thead><tr><th>名称与链接</th><th>标签</th><th>说明</th><th>操作</th></tr></thead>" +
        "<tbody>" + rows + "</tbody>" +
        "</table>" +
        "</div>" +
        "</div>";
    }

    var addCardHtml = group
      ? '<div class="con-card">' +
        '<div class="adm-section-title"><span>添加技术项</span></div>' +
        '<form data-adm-form="add-stack">' +
        '<div class="con-form-grid">' +
        '<div class="con-field"><label>名称</label><input type="text" name="name" placeholder="输入工具或框架名称" required></div>' +
        '<div class="con-field"><label>链接地址</label><input type="url" name="url" placeholder="选填，例如 https://example.com"></div>' +
        '<div class="con-field"><label>中文标签</label><input type="text" name="tag_zh" placeholder="输入中文分类标签"></div>' +
        '<div class="con-field"><label>英文标签</label><input type="text" name="tag_en" placeholder="输入英文分类标签"></div>' +
        '<div class="con-field adm-field-full"><label>中文说明</label><input type="text" name="desc_zh" placeholder="输入中文使用说明"></div>' +
        '<div class="con-field adm-field-full"><label>英文说明</label><input type="text" name="desc_en" placeholder="输入英文使用说明"></div>' +
        "</div>" +
        '<div class="adm-form-actions">' +
        '<button type="submit" class="con-btn con-btn--primary">添加技术项</button>' +
        "</div>" +
        "</form>" +
        "</div>"
      : "";

    return (
      '<div class="adm-stack-gap">' +
      renderGroupBar("stack", groups, gIdx, true) +
      editCardHtml +
      listCardHtml +
      addCardHtml +
      "</div>"
    );
  }

  /* ---------- 3. 装备栈 ---------- */
  function renderUsesPanel() {
    var tab = state.tabs.uses;
    var groups = (tab.data && tab.data.groups) || [];
    var gIdx = Math.min(Math.max(tab.selectedGroupIndex, 0), Math.max(groups.length - 1, 0));
    tab.selectedGroupIndex = gIdx;
    var group = groups[gIdx];
    var items = (group && group.items) || [];

    var editCardHtml = "";
    if (group && tab.editingIndex >= 0 && tab.editingIndex < items.length) {
      var cur = items[tab.editingIndex];
      editCardHtml =
        '<div class="con-card adm-edit-card">' +
        '<div class="adm-section-title"><span>编辑装备</span></div>' +
        '<form data-adm-form="edit-uses" data-index="' + tab.editingIndex + '">' +
        '<div class="con-form-grid">' +
        '<div class="con-field"><label>中文名称</label><input type="text" name="name" value="' + esc(cur.name) + '" required></div>' +
        '<div class="con-field"><label>英文名称</label><input type="text" name="name_en" value="' + esc(cur.name_en) + '"></div>' +
        '<div class="con-field"><label>中文标签</label><input type="text" name="tag_zh" value="' + esc(cur.tag_zh) + '"></div>' +
        '<div class="con-field"><label>英文标签</label><input type="text" name="tag_en" value="' + esc(cur.tag_en) + '"></div>' +
        '<div class="con-field adm-field-full"><label>配图路径</label><input type="text" name="image" value="' + esc(cur.image) + '"></div>' +
        '<div class="con-field adm-field-full"><label>中文说明</label><input type="text" name="desc_zh" value="' + esc(cur.desc_zh) + '"></div>' +
        '<div class="con-field adm-field-full"><label>英文说明</label><input type="text" name="desc_en" value="' + esc(cur.desc_en) + '"></div>' +
        "</div>" +
        '<div class="adm-form-actions">' +
        '<button type="submit" class="con-btn con-btn--primary">确认修改</button>' +
        '<button type="button" class="con-btn" data-adm-action="cancel-edit">取消</button>' +
        "</div>" +
        "</form>" +
        "</div>";
    }

    var listCardHtml = "";
    if (!group) {
      listCardHtml = '<div class="con-card"><div class="con-empty">请先创建一个装备分组</div></div>';
    } else if (!items.length) {
      listCardHtml = '<div class="con-card"><div class="con-empty">当前分组暂无装备，请在下方表单添加</div></div>';
    } else {
      var rows = items
        .map(function (it, idx) {
          var imgHtml = it.image
            ? '<img class="adm-thumb" src="' + esc(it.image) + '" alt="' + esc(it.name) + '" data-adm-img>'
            : '<span class="adm-thumb adm-img-fallback">无图</span>';
          return (
            "<tr>" +
            "<td>" +
            '<div class="adm-cell-media">' +
            imgHtml +
            "<div>" +
            '<div class="adm-primary-text">' + esc(it.name) + "</div>" +
            (it.name_en ? '<div class="adm-sub-text">' + esc(it.name_en) + "</div>" : "") +
            "</div></div>" +
            "</td>" +
            "<td>" +
            (it.tag_zh ? '<span class="adm-tag">' + esc(it.tag_zh) + "</span>" : "") +
            (it.tag_en ? '<div class="adm-sub-text">' + esc(it.tag_en) + "</div>" : "") +
            "</td>" +
            "<td>" +
            '<div class="adm-primary-text">' + esc(it.desc_zh) + "</div>" +
            (it.desc_en ? '<div class="adm-sub-text">' + esc(it.desc_en) + "</div>" : "") +
            "</td>" +
            "<td>" +
            '<div class="adm-actions">' +
            '<button type="button" class="con-btn" data-adm-action="edit-item" data-index="' + idx + '">编辑</button>' +
            '<button type="button" class="con-btn" data-adm-action="move-up" data-index="' + idx + '"' +
            (idx === 0 ? " disabled" : "") + ">上移</button>" +
            '<button type="button" class="con-btn" data-adm-action="move-down" data-index="' + idx + '"' +
            (idx === items.length - 1 ? " disabled" : "") + ">下移</button>" +
            '<button type="button" class="con-btn con-btn--danger" data-adm-action="delete-item" data-index="' + idx + '">删除</button>' +
            "</div>" +
            "</td>" +
            "</tr>"
          );
        })
        .join("");

      listCardHtml =
        '<div class="con-card">' +
        '<div class="adm-section-title"><span>装备列表</span><span class="adm-sub-text">共 ' + items.length + " 项</span></div>" +
        '<div class="adm-table-wrap">' +
        '<table class="con-table">' +
        "<thead><tr><th>装备名称</th><th>标签</th><th>说明</th><th>操作</th></tr></thead>" +
        "<tbody>" + rows + "</tbody>" +
        "</table>" +
        "</div>" +
        "</div>";
    }

    var addCardHtml = group
      ? '<div class="con-card">' +
        '<div class="adm-section-title"><span>添加装备</span></div>' +
        '<form data-adm-form="add-uses">' +
        '<div class="con-form-grid">' +
        '<div class="con-field"><label>中文名称</label><input type="text" name="name" placeholder="输入设备名称" required></div>' +
        '<div class="con-field"><label>英文名称</label><input type="text" name="name_en" placeholder="输入设备英文名称"></div>' +
        '<div class="con-field"><label>中文标签</label><input type="text" name="tag_zh" placeholder="输入中文标签"></div>' +
        '<div class="con-field"><label>英文标签</label><input type="text" name="tag_en" placeholder="输入英文标签"></div>' +
        '<div class="con-field adm-field-full"><label>配图路径</label><input type="text" name="image" placeholder="/images/uses/item.jpg"></div>' +
        '<div class="con-field adm-field-full"><label>中文说明</label><input type="text" name="desc_zh" placeholder="输入中文说明"></div>' +
        '<div class="con-field adm-field-full"><label>英文说明</label><input type="text" name="desc_en" placeholder="输入英文说明"></div>' +
        "</div>" +
        '<div class="adm-form-actions">' +
        '<button type="submit" class="con-btn con-btn--primary">添加装备</button>' +
        "</div>" +
        "</form>" +
        "</div>"
      : "";

    return (
      '<div class="adm-stack-gap">' +
      renderGroupBar("uses", groups, gIdx, true) +
      editCardHtml +
      listCardHtml +
      addCardHtml +
      "</div>"
    );
  }

  /* ---------- 4. 相册足迹 ---------- */
  function renderAlbumEditor(draft, isNew) {
    var photos = draft.photos || [];
    var photosHtml = photos.length
      ? '<div class="adm-photo-list">' +
        photos
          .map(function (p, idx) {
            var preview = p.image
              ? '<img class="adm-photo-preview" src="' + esc(p.image) + '" alt="' + esc(p.caption || "照片") + '" data-adm-img>'
              : '<span class="adm-photo-preview adm-img-fallback">无图</span>';
            return (
              '<div class="adm-photo-row">' +
              preview +
              '<div class="con-field"><label>照片路径</label><input type="text" data-adm-photo-field="image" data-photo-index="' +
              idx +
              '" value="' +
              esc(p.image) +
              '" placeholder="/images/photo.jpg"></div>' +
              '<div class="con-field"><label>照片说明</label><input type="text" data-adm-photo-field="caption" data-photo-index="' +
              idx +
              '" value="' +
              esc(p.caption) +
              '" placeholder="输入照片说明"></div>' +
              '<div class="adm-actions">' +
              '<button type="button" class="con-btn" data-adm-action="photo-set-cover" data-photo-index="' + idx + '">设为封面</button>' +
              '<button type="button" class="con-btn" data-adm-action="photo-up" data-photo-index="' + idx + '"' +
              (idx === 0 ? " disabled" : "") + ">上移</button>" +
              '<button type="button" class="con-btn" data-adm-action="photo-down" data-photo-index="' + idx + '"' +
              (idx === photos.length - 1 ? " disabled" : "") + ">下移</button>" +
              '<button type="button" class="con-btn con-btn--danger" data-adm-action="photo-remove" data-photo-index="' + idx + '">移除</button>' +
              "</div>" +
              "</div>"
            );
          })
          .join("") +
        "</div>"
      : '<div class="con-empty">暂无照片，点击上方添加照片</div>';

    return (
      '<div class="con-card adm-edit-card">' +
      '<div class="adm-section-title"><span>' + (isNew ? "新建相册" : "编辑相册") + "</span></div>" +
      '<form data-adm-form="save-album">' +
      '<div class="con-form-grid">' +
      '<div class="con-field"><label>相册标识</label><input type="text" data-adm-album-field="id" value="' + esc(draft.id) + '" placeholder="例如 ccig-2026" required></div>' +
      '<div class="con-field"><label>日期</label><input type="text" data-adm-album-field="date" value="' + esc(draft.date) + '" placeholder="例如 2026.12" required></div>' +
      '<div class="con-field"><label>相册标题</label><input type="text" data-adm-album-field="title" value="' + esc(draft.title) + '" placeholder="输入相册中文标题" required></div>' +
      '<div class="con-field"><label>英文标题</label><input type="text" data-adm-album-field="title_en" value="' + esc(draft.title_en) + '" placeholder="输入相册英文标题"></div>' +
      '<div class="con-field"><label>省份</label><input type="text" data-adm-album-field="province" value="' + esc(draft.province) + '" placeholder="例如 四川省" required></div>' +
      '<div class="con-field"><label>英文省份</label><input type="text" data-adm-album-field="province_en" value="' + esc(draft.province_en) + '" placeholder="例如 Sichuan"></div>' +
      '<div class="con-field"><label>城市</label><input type="text" data-adm-album-field="city" value="' + esc(draft.city) + '" placeholder="例如 成都" required></div>' +
      '<div class="con-field"><label>封面路径</label><input type="text" data-adm-album-field="cover" value="' + esc(draft.cover) + '" placeholder="/images/cover.jpg"></div>' +
      '<div class="con-field"><label>经度</label><input type="number" step="any" data-adm-album-field="lng" value="' + esc(draft.lng) + '" placeholder="例如 104.0668" required></div>' +
      '<div class="con-field"><label>纬度</label><input type="number" step="any" data-adm-album-field="lat" value="' + esc(draft.lat) + '" placeholder="例如 30.5728" required></div>' +
      '<div class="con-field adm-field-full"><label>中文简介</label><input type="text" data-adm-album-field="description" value="' + esc(draft.description) + '" placeholder="输入地点与活动说明"></div>' +
      '<div class="con-field adm-field-full"><label>英文简介</label><input type="text" data-adm-album-field="description_en" value="' + esc(draft.description_en) + '" placeholder="输入英文简介"></div>' +
      "</div>" +
      '<div class="adm-inline-box">' +
      '<div class="adm-section-title"><span>照片列表</span>' +
      '<button type="button" class="con-btn" data-adm-action="photo-add">添加照片</button></div>' +
      photosHtml +
      "</div>" +
      '<div class="adm-form-actions">' +
      '<button type="submit" class="con-btn con-btn--primary">' + (isNew ? "添加到相册列表" : "确认修改") + "</button>" +
      '<button type="button" class="con-btn" data-adm-action="cancel-edit">取消</button>' +
      "</div>" +
      "</form>" +
      "</div>"
    );
  }

  function renderAlbumsPanel() {
    var tab = state.tabs.albums;
    var albums = Array.isArray(tab.data) ? tab.data : [];

    var headBar =
      '<div class="con-card">' +
      '<div class="adm-toolbar" style="margin-bottom:0;">' +
      '<div class="adm-toolbar__left">' +
      '<span class="adm-primary-text">相册总览</span>' +
      '<span class="adm-sub-text">共 ' + albums.length + " 个相册</span>" +
      "</div>" +
      '<div class="adm-toolbar__right">' +
      '<button type="button" class="con-btn con-btn--primary" data-adm-action="new-album">新建相册</button>' +
      "</div>" +
      "</div>" +
      "</div>";

    var editorHtml = "";
    if (tab.draftAlbum) {
      editorHtml = renderAlbumEditor(tab.draftAlbum, tab.editingIndex === -2);
    }

    var cardsHtml = "";
    if (!albums.length) {
      cardsHtml = '<div class="con-card"><div class="con-empty">暂无相册足迹，请点击上方新建相册</div></div>';
    } else {
      cardsHtml =
        '<div class="adm-album-grid">' +
        albums
          .map(function (alb, idx) {
            var photoCount = Array.isArray(alb.photos) ? alb.photos.length : 0;
            var metaParts = [alb.province, alb.city, alb.date].filter(Boolean).join(" · ");
            var coverHtml = alb.cover
              ? '<img class="adm-album-cover" src="' + esc(alb.cover) + '" alt="' + esc(alb.title) + '" data-adm-img>'
              : '<span class="adm-img-fallback">暂无封面</span>';
            return (
              '<div class="con-card adm-album-card">' +
              '<div class="adm-album-cover-wrap">' +
              coverHtml +
              '<span class="adm-album-count">' + photoCount + " 张照片</span>" +
              "</div>" +
              '<div class="adm-primary-text">' + esc(alb.title || alb.id) + "</div>" +
              '<div class="adm-album-meta">' + esc(metaParts || "未填写地区与日期") + "</div>" +
              '<div class="adm-album-desc">' + esc(alb.description || "暂无简介") + "</div>" +
              '<div class="adm-album-foot">' +
              '<div class="adm-actions">' +
              '<button type="button" class="con-btn" data-adm-action="edit-album" data-index="' + idx + '">编辑</button>' +
              '<button type="button" class="con-btn" data-adm-action="move-up" data-index="' + idx + '"' +
              (idx === 0 ? " disabled" : "") + ">上移</button>" +
              '<button type="button" class="con-btn" data-adm-action="move-down" data-index="' + idx + '"' +
              (idx === albums.length - 1 ? " disabled" : "") + ">下移</button>" +
              "</div>" +
              '<button type="button" class="con-btn con-btn--danger" data-adm-action="delete-item" data-index="' + idx + '">删除</button>' +
              "</div>" +
              "</div>"
            );
          })
          .join("") +
        "</div>";
    }

    return '<div class="adm-stack-gap">' + headBar + editorHtml + cardsHtml + "</div>";
  }

  function renderActiveBody() {
    var key = state.activeTab;
    var tab = state.tabs[key];

    if (tab.loading) {
      return '<div class="con-card"><div class="con-empty">正在加载数据文件...</div></div>';
    }

    if (tab.error) {
      return (
        '<div class="con-card adm-notice-err">' +
        '<div class="adm-section-title"><span>数据加载失败</span>' +
        '<button type="button" class="con-btn" data-adm-action="reload">重新尝试</button></div>' +
        '<p class="adm-sub-text">' + esc(tab.error) + "</p>" +
        "</div>"
      );
    }

    if (!tab.loaded) {
      return '<div class="con-card"><div class="con-empty">正在准备数据...</div></div>';
    }

    if (!hasJsYaml() || tab.data === null) {
      return renderJsYamlFallback(key);
    }

    if (key === "friends") return renderFriendsPanel();
    if (key === "stack") return renderStackPanel();
    if (key === "uses") return renderUsesPanel();
    if (key === "albums") return renderAlbumsPanel();
    return "";
  }

  function render() {
    var panel = getPanel();
    if (!panel) return;

    panel.innerHTML =
      '<div class="con-head">' +
      "<div>" +
      "<h2>站点数据管理</h2>" +
      "<p>维护友链、技术栈、装备栈与相册足迹配置数据</p>" +
      "</div>" +
      "</div>" +
      renderSubtabs() +
      renderToolbar(state.activeTab) +
      renderActiveBody();
  }

  /* ---------- 列表与表单操作 ---------- */
  function getActiveList(key) {
    var tab = state.tabs[key];
    if (!tab || !tab.data) return null;
    if (key === "albums") return Array.isArray(tab.data) ? tab.data : null;
    var groups = tab.data.groups || [];
    var group = groups[tab.selectedGroupIndex];
    if (!group) return null;
    return key === "friends" ? group.links : group.items;
  }

  function handleAction(action, target) {
    var key = state.activeTab;
    var tab = state.tabs[key];
    var idx = Number(target.getAttribute("data-index"));
    var photoIdx = Number(target.getAttribute("data-photo-index"));

    if (action === "reload") {
      if (tab.dirty && !window.confirm("当前标签页有未保存修改，重新加载将丢失这些修改，确定继续？")) {
        return;
      }
      loadTabFile(key, true);
      return;
    }

    if (action === "save") {
      saveTabFile(key);
      return;
    }

    if (action === "retry-yaml") {
      if (hasJsYaml()) {
        try {
          var parsed = window.jsyaml.load(tab.rawText || "");
          tab.data = normalizeData(key, parsed);
          toast("已恢复可视化编辑模式");
          render();
        } catch (err) {
          toast("YAML 解析失败：" + ((err && err.message) || "格式有误"), true);
        }
      } else {
        toast("仍未检测到 js-yaml 解析库", true);
      }
      return;
    }

    if (action === "toggle-add-group") {
      tab.addingGroup = !tab.addingGroup;
      render();
      return;
    }

    if (action === "cancel-add-group") {
      tab.addingGroup = false;
      render();
      return;
    }

    if (action === "cancel-edit") {
      tab.editingIndex = -1;
      tab.draftAlbum = null;
      render();
      return;
    }

    if (action === "edit-item") {
      tab.editingIndex = idx;
      render();
      return;
    }

    if (action === "new-album") {
      tab.editingIndex = -2;
      tab.draftAlbum = createEmptyAlbumDraft();
      render();
      return;
    }

    if (action === "edit-album") {
      var list = getActiveList("albums");
      if (!list || !list[idx]) return;
      tab.editingIndex = idx;
      tab.draftAlbum = cloneAlbum(list[idx]);
      render();
      return;
    }

    if (action === "move-up" || action === "move-down") {
      var arr = getActiveList(key);
      if (!arr) return;
      var nextIdx = action === "move-up" ? idx - 1 : idx + 1;
      if (!swapArray(arr, idx, nextIdx)) return;
      if (tab.editingIndex === idx) {
        tab.editingIndex = nextIdx;
      } else if (tab.editingIndex === nextIdx) {
        tab.editingIndex = idx;
      }
      markDirty(key);
      render();
      return;
    }

    if (action === "delete-item") {
      var arrDel = getActiveList(key);
      if (!arrDel || !arrDel[idx]) return;
      var itemLabel = arrDel[idx].title || arrDel[idx].name || "该条目";
      if (!window.confirm("确定删除“" + itemLabel + "”？")) return;
      arrDel.splice(idx, 1);
      if (tab.editingIndex === idx) {
        tab.editingIndex = -1;
        tab.draftAlbum = null;
      } else if (tab.editingIndex > idx) {
        tab.editingIndex -= 1;
      }
      markDirty(key);
      render();
      return;
    }

    /* 相册内部照片操作 */
    if (key === "albums" && tab.draftAlbum) {
      var photos = tab.draftAlbum.photos;
      if (action === "photo-add") {
        photos.push({ image: "", caption: "" });
        render();
        return;
      }
      if (action === "photo-remove" && photoIdx >= 0 && photoIdx < photos.length) {
        photos.splice(photoIdx, 1);
        render();
        return;
      }
      if (action === "photo-up" && swapArray(photos, photoIdx, photoIdx - 1)) {
        render();
        return;
      }
      if (action === "photo-down" && swapArray(photos, photoIdx, photoIdx + 1)) {
        render();
        return;
      }
      if (action === "photo-set-cover" && photos[photoIdx]) {
        var imgPath = trimVal(photos[photoIdx].image);
        if (!imgPath) {
          toast("请先填写该照片的路径", true);
          return;
        }
        tab.draftAlbum.cover = imgPath;
        toast("已设为相册封面");
        render();
        return;
      }
    }
  }

  function handleFormSubmit(form) {
    var formType = form.getAttribute("data-adm-form");
    var key = state.activeTab;
    var tab = state.tabs[key];
    var fd = new FormData(form);

    if (formType === "add-group") {
      var gid = slugify(fd.get("id"), "group");
      var gzh = trimVal(fd.get("title_zh"));
      var gen = trimVal(fd.get("title_en"));
      if (!gzh) {
        toast("请填写中文分组名", true);
        return;
      }
      var newGroup = {
        id: gid,
        title_zh: gzh,
        title_en: gen
      };
      if (key === "friends") {
        newGroup.links = [];
      } else {
        newGroup.icon = trimVal(fd.get("icon")) || (key === "stack" ? "fas fa-code" : "fas fa-toolbox");
        newGroup.items = [];
      }
      tab.data.groups.push(newGroup);
      tab.selectedGroupIndex = tab.data.groups.length - 1;
      tab.addingGroup = false;
      tab.editingIndex = -1;
      markDirty(key);
      render();
      toast("已新增分组");
      return;
    }

    if (formType === "add-friend" || formType === "edit-friend") {
      var fname = trimVal(fd.get("name"));
      var furl = trimVal(fd.get("url"));
      if (!fname || !furl) {
        toast("请填写友链名称与链接地址", true);
        return;
      }
      var friendObj = {
        name: fname,
        name_en: trimVal(fd.get("name_en")) || fname,
        url: furl,
        avatar: trimVal(fd.get("avatar")),
        desc_zh: trimVal(fd.get("desc_zh")),
        desc_en: trimVal(fd.get("desc_en"))
      };
      var links = getActiveList("friends");
      if (!links) return;
      if (formType === "add-friend") {
        links.push(friendObj);
        toast("已添加友链，请记得点击保存友链");
      } else {
        var fIdx = Number(form.getAttribute("data-index"));
        links[fIdx] = friendObj;
        tab.editingIndex = -1;
        toast("已更新友链条目");
      }
      markDirty("friends");
      render();
      return;
    }

    if (formType === "add-stack" || formType === "edit-stack") {
      var sname = trimVal(fd.get("name"));
      if (!sname) {
        toast("请填写技术项名称", true);
        return;
      }
      var stackObj = {
        name: sname,
        tag_zh: trimVal(fd.get("tag_zh")),
        tag_en: trimVal(fd.get("tag_en")),
        desc_zh: trimVal(fd.get("desc_zh")),
        desc_en: trimVal(fd.get("desc_en")),
        url: trimVal(fd.get("url"))
      };
      var sItems = getActiveList("stack");
      if (!sItems) return;
      if (formType === "add-stack") {
        sItems.push(stackObj);
        toast("已添加技术项，请记得点击保存技术栈");
      } else {
        var sIdx = Number(form.getAttribute("data-index"));
        sItems[sIdx] = stackObj;
        tab.editingIndex = -1;
        toast("已更新技术项");
      }
      markDirty("stack");
      render();
      return;
    }

    if (formType === "add-uses" || formType === "edit-uses") {
      var uname = trimVal(fd.get("name"));
      if (!uname) {
        toast("请填写装备名称", true);
        return;
      }
      var usesObj = {
        name: uname,
        name_en: trimVal(fd.get("name_en")),
        tag_zh: trimVal(fd.get("tag_zh")),
        tag_en: trimVal(fd.get("tag_en")),
        image: trimVal(fd.get("image")),
        desc_zh: trimVal(fd.get("desc_zh")),
        desc_en: trimVal(fd.get("desc_en"))
      };
      var uItems = getActiveList("uses");
      if (!uItems) return;
      if (formType === "add-uses") {
        uItems.push(usesObj);
        toast("已添加装备，请记得点击保存装备栈");
      } else {
        var uIdx = Number(form.getAttribute("data-index"));
        uItems[uIdx] = usesObj;
        tab.editingIndex = -1;
        toast("已更新装备信息");
      }
      markDirty("uses");
      render();
      return;
    }

    if (formType === "save-album" && tab.draftAlbum) {
      var d = tab.draftAlbum;
      var aTitle = trimVal(d.title);
      var aProv = trimVal(d.province);
      var aCity = trimVal(d.city);
      var lngNum = Number(d.lng);
      var latNum = Number(d.lat);

      if (!aTitle || !aProv || !aCity) {
        toast("请完整填写相册标题、省份与城市", true);
        return;
      }
      if (d.lng === "" || d.lat === "" || !isFinite(lngNum) || !isFinite(latNum)) {
        toast("请填写有效的经度与纬度数值", true);
        return;
      }

      var validPhotos = (d.photos || [])
        .map(function (p) {
          return {
            image: trimVal(p.image),
            caption: trimVal(p.caption)
          };
        })
        .filter(function (p) {
          return p.image !== "";
        });

      var coverPath = trimVal(d.cover) || (validPhotos[0] ? validPhotos[0].image : "");
      var albumObj = {
        id: slugify(d.id || aTitle, "album"),
        title: aTitle,
        title_en: trimVal(d.title_en),
        province: aProv,
        province_en: trimVal(d.province_en),
        city: aCity,
        coords: [lngNum, latNum],
        date: trimVal(d.date) || currentYearMonth(),
        description: trimVal(d.description),
        description_en: trimVal(d.description_en),
        cover: coverPath,
        photos: validPhotos
      };

      if (!Array.isArray(tab.data)) tab.data = [];
      if (tab.editingIndex === -2) {
        tab.data.push(albumObj);
        toast("已添加新相册，请记得点击保存相册");
      } else if (tab.editingIndex >= 0 && tab.editingIndex < tab.data.length) {
        tab.data[tab.editingIndex] = albumObj;
        toast("已更新相册信息");
      }

      tab.editingIndex = -1;
      tab.draftAlbum = null;
      markDirty("albums");
      render();
    }
  }

  /* ---------- 事件委托 ---------- */
  function bindPanelEvents(panel) {
    panel.addEventListener("click", function (ev) {
      var tabBtn = ev.target.closest("[data-adm-tab]");
      if (tabBtn) {
        var nextKey = tabBtn.getAttribute("data-adm-tab");
        if (nextKey && SUBTAB_MAP[nextKey]) {
          state.activeTab = nextKey;
          render();
          if (!state.tabs[nextKey].loaded && !state.tabs[nextKey].loading) {
            loadTabFile(nextKey, false);
          }
        }
        return;
      }

      var actBtn = ev.target.closest("[data-adm-action]");
      if (actBtn) {
        handleAction(actBtn.getAttribute("data-adm-action"), actBtn);
      }
    });

    panel.addEventListener("change", function (ev) {
      var target = ev.target;
      if (target.matches("[data-adm-group-select]")) {
        var tab = state.tabs[state.activeTab];
        tab.selectedGroupIndex = Number(target.value) || 0;
        tab.editingIndex = -1;
        render();
      }
    });

    panel.addEventListener("input", function (ev) {
      var target = ev.target;
      var key = state.activeTab;
      var tab = state.tabs[key];

      if (target.matches("[data-adm-raw-editor]")) {
        tab.rawText = target.value;
        if (!tab.dirty) {
          tab.dirty = true;
          var dotHost = panel.querySelector('[data-adm-tab="' + key + '"]');
          if (dotHost && !dotHost.querySelector(".adm-subtab-dot")) {
            dotHost.insertAdjacentHTML("beforeend", '<span class="adm-subtab-dot" aria-label="有未保存修改"></span>');
          }
          var leftBar = panel.querySelector(".adm-toolbar__left");
          if (leftBar && !leftBar.querySelector(".adm-dirty-pill")) {
            leftBar.insertAdjacentHTML("beforeend", '<span class="adm-dirty-pill">有未保存修改</span>');
          }
        }
        return;
      }

      if (key === "albums" && tab.draftAlbum) {
        var albField = target.getAttribute("data-adm-album-field");
        if (albField) {
          tab.draftAlbum[albField] = target.value;
          return;
        }
        var pField = target.getAttribute("data-adm-photo-field");
        if (pField) {
          var pIdx = Number(target.getAttribute("data-photo-index"));
          if (tab.draftAlbum.photos[pIdx]) {
            tab.draftAlbum.photos[pIdx][pField] = target.value;
            if (pField === "image") {
              var row = target.closest(".adm-photo-row");
              var img = row && row.querySelector("img.adm-photo-preview");
              if (img && trimVal(target.value)) {
                img.src = trimVal(target.value);
              }
            }
          }
        }
      }
    });

    panel.addEventListener("submit", function (ev) {
      var form = ev.target.closest("form[data-adm-form]");
      if (!form) return;
      ev.preventDefault();
      handleFormSubmit(form);
    });

    panel.addEventListener(
      "error",
      function (ev) {
        var img = ev.target;
        if (!img || img.tagName !== "IMG" || !img.hasAttribute("data-adm-img")) return;
        var span = document.createElement("span");
        span.className = img.className + " adm-img-fallback";
        span.textContent = "无图";
        if (img.parentNode) {
          img.parentNode.replaceChild(span, img);
        }
      },
      true
    );
  }

  /* ---------- 挂载入口 ---------- */
  function mount() {
    var panel = getPanel();
    if (!panel) return;
    injectStyles();
    if (!state.mounted) {
      bindPanelEvents(panel);
      state.mounted = true;
    }
    render();
    var currentTab = state.tabs[state.activeTab];
    if (!currentTab.loaded && !currentTab.loading) {
      loadTabFile(state.activeTab, false);
    }
  }

  function registerWithConsole() {
    if (window.ADMIN_CONSOLE && typeof window.ADMIN_CONSOLE.onTab === "function") {
      window.ADMIN_CONSOLE.onTab("data", mount);
      return true;
    }
    return false;
  }

  if (!registerWithConsole()) {
    document.addEventListener("DOMContentLoaded", function () {
      registerWithConsole();
    });
  }
})();
