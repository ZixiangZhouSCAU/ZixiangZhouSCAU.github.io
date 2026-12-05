---
layout: null
permalink: /admin/
---
<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <title>写作后台 · Zixiang Zhou Studio</title>
  <link rel="icon" type="image/png" sizes="32x32" href="{{ '/images/favicon-32x32.png' | relative_url }}">
  <script>
    (function () {
      try {
        var saved = localStorage.getItem('site-theme');
        var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        document.documentElement.setAttribute('data-theme', saved || (prefersDark ? 'dark' : 'light'));
      } catch (e) {}
    })();
  </script>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.5.2/css/all.min.css">
  <link rel="stylesheet" href="{{ '/assets/css/admin-studio.css' | relative_url }}">
</head>
<body class="studio-body">

  <!-- ============ Login Gate ============ -->
  <main id="login-view" class="login-view">
    <div class="login-card">
      <div class="login-brand">
        <i class="fas fa-feather-alt" aria-hidden="true"></i>
        <div>
          <h1>Zixiang Zhou Studio</h1>
          <p>个人博客 &amp; 《龙门下》在线写作后台</p>
        </div>
      </div>

      <form id="login-form" class="login-form" autocomplete="off">
        <label for="gh-token">GitHub Personal Access Token（仅本人可用）</label>
        <div class="token-input-wrap">
          <input type="password" id="gh-token" placeholder="github_pat_..." required spellcheck="false">
          <button type="button" id="toggle-token-vis" class="icon-btn" title="显示/隐藏令牌" aria-label="显示或隐藏令牌">
            <i class="fas fa-eye"></i>
          </button>
        </div>

        <label class="checkbox-row">
          <input type="checkbox" id="remember-token" checked>
          <span>在此浏览器记住登录（仅存本机 <code>localStorage</code>，不上传任何服务器）</span>
        </label>

        <div id="login-error" class="login-error" hidden></div>

        <button type="submit" id="login-btn" class="btn-primary btn-full">
          <i class="fas fa-lock-open"></i> 验证身份并进入后台
        </button>
      </form>

      <details class="token-guide">
        <summary><i class="fas fa-question-circle"></i> 如何安全获取 GitHub 令牌？（1 分钟）</summary>
        <ol>
          <li>打开 <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">GitHub Fine-Grained Token 创建页</a>。</li>
          <li><strong>Token name</strong> 随便填（如 <code>Blog-Admin</code>），有效期选 90 天或 1 年。</li>
          <li><strong>Repository access</strong> 选 <em>Only select repositories</em> → 仅勾选 <code>ZixiangZhouSCAU.github.io</code>。</li>
          <li><strong>Permissions → Repository permissions → Contents</strong> 设为 <strong>Read and write</strong>。</li>
          <li>点击底部 <strong>Generate token</strong>，复制生成的 <code>github_pat_...</code> 粘贴到上方即可。</li>
        </ol>
      </details>

      <div class="login-footer">
        <a href="{{ '/' | relative_url }}"><i class="fas fa-arrow-left"></i> 返回博客首页</a>
        <button type="button" class="link-btn" id="login-theme-btn"><i class="fas fa-adjust"></i> 切换深浅色</button>
      </div>
    </div>
  </main>

  <!-- ============ Main Studio Workspace ============ -->
  <div id="studio-view" class="studio-view" hidden>
    <!-- Top Header -->
    <header class="studio-topbar">
      <div class="studio-topbar__left">
        <button type="button" id="sidebar-toggle-btn" class="icon-btn" title="展开/收起文件栏">
          <i class="fas fa-bars"></i>
        </button>
        <span class="studio-logo"><i class="fas fa-feather-alt"></i> Studio</span>
        <span class="studio-filepath" id="current-filepath">未选择文件</span>
        <span class="dirty-badge" id="dirty-badge" hidden>未保存</span>
      </div>

      <div class="studio-topbar__right">
        <div class="view-switch" role="group" aria-label="编辑视图模式">
          <button type="button" class="view-btn is-active" data-view="split" title="分屏模式">分屏</button>
          <button type="button" class="view-btn" data-view="edit" title="纯编辑">编辑</button>
          <button type="button" class="view-btn" data-view="preview" title="纯预览">预览</button>
        </div>

        <input type="text" id="commit-msg" class="commit-input" placeholder="提交说明（默认自动生成）">

        <button type="button" id="save-btn" class="btn-primary" disabled title="保存并发布到 GitHub (Ctrl+S)">
          <i class="fas fa-cloud-upload-alt"></i> <span>保存并发布</span>
        </button>

        <button type="button" id="studio-theme-btn" class="icon-btn" title="切换深浅色">
          <i class="fas fa-moon"></i>
        </button>

        <a href="{{ '/' | relative_url }}" target="_blank" class="icon-btn" title="新标签打开博客">
          <i class="fas fa-external-link-alt"></i>
        </a>

        <button type="button" id="logout-btn" class="icon-btn icon-btn--danger" title="退出登录并清除令牌">
          <i class="fas fa-sign-out-alt"></i>
        </button>
      </div>
    </header>

    <!-- Workspace Body -->
    <div class="studio-main">
      <!-- Left File Tree Sidebar -->
      <aside class="studio-sidebar" id="studio-sidebar">
        <div class="sidebar-controls">
          <div class="folder-tabs" role="tablist">
            <button type="button" class="folder-tab is-active" data-folder="_longmenxia">《龙门下》</button>
            <button type="button" class="folder-tab" data-folder="_articles">博客文章</button>
            <button type="button" class="folder-tab" data-folder="_data">配置数据</button>
          </div>
          <div class="sidebar-actions">
            <input type="search" id="file-search" placeholder="筛选文件...">
            <button type="button" id="new-file-btn" class="btn-new" title="新建 Markdown 文档">
              <i class="fas fa-plus"></i> 新建
            </button>
          </div>
        </div>

        <ul id="file-list" class="file-list">
          <li class="file-list__empty">正在加载仓库文件...</li>
        </ul>

        <div class="sidebar-footer">
          <span id="user-badge" class="user-badge"></span>
          <button type="button" id="refresh-btn" class="icon-btn" title="刷新文件列表">
            <i class="fas fa-sync-alt"></i>
          </button>
        </div>
      </aside>

      <!-- Editor & Preview Split -->
      <section class="studio-workspace" id="studio-workspace" data-mode="split">
        <!-- Markdown Toolbar -->
        <div class="md-toolbar">
          <button type="button" data-md="h2" title="二级标题">H2</button>
          <button type="button" data-md="h3" title="三级标题">H3</button>
          <button type="button" data-md="bold" title="加粗"><i class="fas fa-bold"></i></button>
          <button type="button" data-md="italic" title="斜体"><i class="fas fa-italic"></i></button>
          <button type="button" data-md="quote" title="引用"><i class="fas fa-quote-left"></i></button>
          <button type="button" data-md="code" title="代码块"><i class="fas fa-code"></i></button>
          <button type="button" data-md="link" title="链接"><i class="fas fa-link"></i></button>
          <button type="button" data-md="table" title="表格"><i class="fas fa-table"></i></button>
          <span class="toolbar-sep"></span>
          <button type="button" id="upload-img-btn" title="上传图片到 images/uploads/（也支持直接粘贴截图）">
            <i class="fas fa-image"></i> 上传图片
          </button>
          <input type="file" id="img-file-input" accept="image/*" hidden>
          <span class="toolbar-spacer"></span>
          <span id="word-count" class="word-count">0 字</span>
          <button type="button" id="delete-file-btn" class="toolbar-danger" disabled title="删除当前文件">
            <i class="fas fa-trash-alt"></i>
          </button>
        </div>

        <div class="studio-panes">
          <div class="editor-pane">
            <textarea id="md-editor" placeholder="从左侧选择一篇文章，或点击「新建」开始写作...（支持直接 Ctrl+V 粘贴图片自动上传）" spellcheck="false"></textarea>
          </div>
          <div class="preview-pane">
            <article id="md-preview" class="md-preview">
              <p class="preview-placeholder">右侧实时预览区</p>
            </article>
          </div>
        </div>
      </section>
    </div>
  </div>

  <!-- New File Modal -->
  <div id="new-modal" class="modal-backdrop" hidden>
    <div class="modal-card">
      <div class="modal-head">
        <h3>新建文档</h3>
        <button type="button" id="modal-close" class="icon-btn">&times;</button>
      </div>
      <form id="new-file-form" class="modal-body">
        <label>目标目录</label>
        <select id="new-folder">
          <option value="_articles">博客文章（_articles/）</option>
          <option value="_longmenxia">《龙门下》章节（_longmenxia/）</option>
        </select>

        <label for="new-title">文章 / 章节标题</label>
        <input type="text" id="new-title" placeholder="例如：2026 年秋招复盘与思考" required>

        <label for="new-slug">英文文件名（不含 .md）</label>
        <input type="text" id="new-slug" placeholder="例如：autumn-recruitment-review" required pattern="[a-zA-Z0-9\-_]+">

        <div class="modal-actions">
          <button type="button" id="modal-cancel" class="btn-ghost">取消</button>
          <button type="submit" class="btn-primary">创建并开始编辑</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Toast Notification -->
  <div id="toast" class="studio-toast" hidden></div>

  <script src="https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js"></script>
  <script src="{{ '/assets/js/admin-studio.js' | relative_url }}"></script>
</body>
</html>
