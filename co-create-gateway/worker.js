/**
 * 《龙门下》开源共创网关（Cloudflare Workers / 标准 Web Fetch API）
 *
 * 核心能力：
 * 1. 读者免登录提问 & +1 顶帖（自动落盘到 GitHub Issues，带 reader-question 标签）
 * 2. 共创者凭主编签发的共创 Key 登录工作台，读取授权章节，自定义公开名片（学校/专业/自定义标签可选展示）
 * 3. 共创者提交修改时，绝不直接写入 main，而是自动创建分支并提交 Pull Request（同时更新 _data/longmenxia_contributors.json）
 * 4. 主编凭 Admin Secret 在 /admin/ 后台一键签发、查看、吊销共创 Key
 *
 * 必需环境变量（Secrets）：
 *   GITHUB_TOKEN     - 具备仓库 Contents (RW)、Pull requests (RW)、Issues (RW) 权限的 Fine-Grained PAT
 *   ADMIN_SECRET     - 主编管理共创 Key 的独立密钥（自定义强密码）
 * 可选环境变量（Vars，见 wrangler.toml）：
 *   GITHUB_OWNER     - 默认 ZixiangZhouSCAU
 *   GITHUB_REPO      - 默认 ZixiangZhouSCAU.github.io
 *   GITHUB_BRANCH    - 默认 main
 *   ALLOWED_ORIGINS  - 逗号分隔的允许跨域来源，默认 https://zixiangzhouscau.github.io,http://127.0.0.1:4000,http://localhost:4000
 * 必需 KV 绑定：
 *   LMX_KEYS         - 存储共创 Key、限流计数、点赞去重记录
 */

const SLUG_RE = /^[0-9]{2}-[a-z0-9-]+$/;

function getConfig(env) {
  return {
    owner: env.GITHUB_OWNER || "ZixiangZhouSCAU",
    repo: env.GITHUB_REPO || "ZixiangZhouSCAU.github.io",
    branch: env.GITHUB_BRANCH || "main",
    allowedOrigins: (env.ALLOWED_ORIGINS || "https://zixiangzhouscau.github.io,http://127.0.0.1:4000,http://localhost:4000")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  };
}

function corsHeaders(request, cfg) {
  const origin = request.headers.get("Origin") || "";
  const allowed = cfg.allowedOrigins.includes("*") || cfg.allowedOrigins.includes(origin);
  return {
    "Access-Control-Allow-Origin": allowed ? (origin || "*") : cfg.allowedOrigins[0],
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-CoCreate-Key, X-Admin-Secret",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

function jsonResponse(data, status, request, cfg) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(request, cfg)
    }
  });
}

function b64EncodeUtf8(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function b64DecodeUtf8(b64) {
  const clean = (b64 || "").replace(/\s/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder("utf-8").decode(bytes);
}

async function sha256Hex(str) {
  const data = new TextEncoder().encode(str);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function randomKeyCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let part1 = "";
  let part2 = "";
  for (let i = 0; i < 4; i++) part1 += alphabet[bytes[i] % alphabet.length];
  for (let i = 4; i < 8; i++) part2 += alphabet[bytes[i] % alphabet.length];
  return `LMX-${part1}-${part2}`;
}

async function ghFetch(env, cfg, path, options = {}) {
  const url = `https://api.github.com${path}`;
  const headers = {
    "Accept": "application/vnd.github+json",
    "Authorization": `Bearer ${env.GITHUB_TOKEN}`,
    "User-Agent": "Longmenxia-CoCreate-Gateway/1.0",
    "X-GitHub-Api-Version": "2022-11-28",
    ...(options.headers || {})
  };
  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json; charset=utf-8";
  }
  const resp = await fetch(url, { ...options, headers });
  const text = await resp.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch (e) {
    json = { message: text };
  }
  if (!resp.ok) {
    const err = new Error((json && json.message) || `GitHub HTTP ${resp.status}`);
    err.status = resp.status;
    err.payload = json;
    throw err;
  }
  return json;
}

function sanitizeText(val, maxLen) {
  return String(val || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, maxLen);
}

function sanitizeProfile(raw = {}, fallbackName = "") {
  const name = sanitizeText(raw.name || fallbackName, 32) || "匿名共创者";
  const school = sanitizeText(raw.school, 48);
  const major = sanitizeText(raw.major, 48);
  const tag = sanitizeText(raw.tag, 36);
  let link = sanitizeText(raw.link, 200);
  if (link && !/^https?:\/\//i.test(link)) {
    link = "";
  }
  return {
    name,
    school,
    show_school: Boolean(raw.show_school) && Boolean(school),
    major,
    show_major: Boolean(raw.show_major) && Boolean(major),
    tag,
    show_tag: Boolean(raw.show_tag) && Boolean(tag),
    link
  };
}

async function loadKeyRecord(env, code) {
  if (!code || typeof code !== "string") return null;
  const normalized = code.trim().toUpperCase();
  const raw = await env.LMX_KEYS.get(`key:${normalized}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function validateKeyRecord(record) {
  if (!record) return "无效的共创 Key，请向主编确认";
  if (record.revoked) return "该共创 Key 已被吊销，请联系主编";
  if (record.expiresAt && new Date(record.expiresAt).getTime() < Date.now()) {
    return "该共创 Key 已过期，请联系主编续期";
  }
  return null;
}

function isSlugAllowed(record, slug) {
  if (!SLUG_RE.test(slug)) return false;
  const scope = Array.isArray(record.scope) ? record.scope : [];
  return scope.includes("*") || scope.includes(slug);
}

async function checkRateLimit(env, bucket, maxCount, ttlSeconds) {
  const key = `rl:${bucket}`;
  const current = parseInt((await env.LMX_KEYS.get(key)) || "0", 10);
  if (current >= maxCount) return false;
  await env.LMX_KEYS.put(key, String(current + 1), { expirationTtl: ttlSeconds });
  return true;
}

function getClientIp(request) {
  return request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For") || "unknown";
}

function updateFrontMatterContributor(markdown, contributorId) {
  const m = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return markdown;
  let fm = m[1];
  const body = m[2];
  const listMatch = fm.match(/^contributors:\s*\r?\n((?:\s*-\s*[^\r\n]+\r?\n?)*)/m);
  if (listMatch) {
    const existing = listMatch[1];
    if (!existing.includes(contributorId)) {
      const updated = `${listMatch[0].replace(/\r?\n$/, "")}\n  - "${contributorId}"\n`;
      fm = fm.replace(listMatch[0], updated);
    }
  } else {
    fm = `${fm.replace(/\s+$/, "")}\ncontributors:\n  - "${contributorId}"`;
  }
  return `---\n${fm}\n---\n${body}`;
}

function formatProfileMarkdown(p) {
  const badges = [];
  if (p.show_school && p.school) badges.push(`学校：${p.school}`);
  if (p.show_major && p.major) badges.push(`专业：${p.major}`);
  if (p.show_tag && p.tag) badges.push(`标签：${p.tag}`);
  const hidden = [];
  if (!p.show_school) hidden.push("学校");
  if (!p.show_major) hidden.push("专业");
  if (!p.show_tag) hidden.push("自定义标签");
  return [
    `- **署名**：${p.name}`,
    `- **公开展示信息**：${badges.length ? badges.join(" · ") : "仅展示署名"}`,
    `- **隐藏项**：${hidden.length ? hidden.join("、") : "无"}`,
    p.link ? `- **主页链接**：${p.link}` : null
  ].filter(Boolean).join("\n");
}

/* ================= Route Handlers ================= */

async function handleGetQuestions(request, env, cfg, url) {
  const chapter = sanitizeText(url.searchParams.get("chapter"), 64);
  const state = url.searchParams.get("state") === "all" ? "all" : "open";
  const labels = ["reader-question"];
  if (chapter && SLUG_RE.test(chapter)) {
    labels.push(`ch:${chapter}`);
  }
  const issues = await ghFetch(
    env,
    cfg,
    `/repos/${cfg.owner}/${cfg.repo}/issues?labels=${encodeURIComponent(labels.join(","))}&state=${state}&per_page=30&sort=updated&direction=desc`
  );

  const items = (await Promise.all(
    (issues || [])
      .filter((it) => !it.pull_request)
      .map(async (it) => {
        const labelNames = (it.labels || []).map((l) => l.name || "");
        if (labelNames.includes("hidden")) return null;
        const kvVotes = parseInt((await env.LMX_KEYS.get(`qvotes:${it.number}`)) || "0", 10);
        const ghVotes = (it.reactions && it.reactions["+1"]) || 0;
        const chLabel = labelNames.find((n) => n.startsWith("ch:"));
        const askerMatch = (it.body || "").match(/\*\*提问者\*\*：([^\n]+)/);
        const stageMatch = (it.body || "").match(/\*\*当前阶段\*\*：([^\n]+)/);
        const catMatch = (it.body || "").match(/\*\*问题分类\*\*：([^\n]+)/);
        const expectMatch = (it.body || "").match(/\*\*期待解答\*\*：([^\n]+)/);
        const themeMatch = (it.body || "").match(/\*\*便签纸色\*\*：([^\n]+)/);
        const replyMatch = (it.body || "").match(/### 主编回复\s*\r?\n([\s\S]*?)(?:\r?\n---|\s*$)/);
        const descMatch = (it.body || "").match(/### 现状与具体卡点\s*\r?\n([\s\S]*?)(?:\r?\n### 主编回复|\r?\n---|\s*$)/)
          || (it.body || "").match(/### 问题描述\s*\r?\n([\s\S]*?)(?:\r?\n---|\s*$)/);
        return {
          number: it.number,
          title: it.title,
          detail: descMatch ? descMatch[1].trim() : "",
          reply: replyMatch ? replyMatch[1].trim() : "",
          asker: askerMatch ? askerMatch[1].trim() : "匿名同学",
          stage: stageMatch ? stageMatch[1].trim() : "在校生",
          category: catMatch ? catMatch[1].trim() : "综合",
          expect: expectMatch ? expectMatch[1].trim() : "经验对比",
          theme: themeMatch && themeMatch[1].trim() === "cream" ? "cream" : "blue",
          pinned: labelNames.includes("pinned"),
          chapter: chLabel ? chLabel.slice(3) : "general",
          state: it.state,
          votes: kvVotes + ghVotes,
          url: it.html_url,
          createdAt: it.created_at
        };
      })
  )).filter(Boolean);

  items.sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    return (b.votes - a.votes) || (new Date(b.createdAt) - new Date(a.createdAt));
  });
  return jsonResponse({ ok: true, items }, 200, request, cfg);
}

async function handlePostQuestion(request, env, cfg) {
  const ip = getClientIp(request);
  const okRate = await checkRateLimit(env, `ask:${ip}`, 6, 3600);
  if (!okRate) {
    return jsonResponse({ ok: false, error: "提问过于频繁，请一小时后再试" }, 429, request, cfg);
  }

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return jsonResponse({ ok: false, error: "请求体格式错误" }, 400, request, cfg);
  }

  const title = sanitizeText(body.title, 120);
  const detail = sanitizeText(body.detail, 1500);
  const asker = sanitizeText(body.asker, 32) || "匿名同学";
  const stage = sanitizeText(body.stage, 24) || "在校生";
  const category = sanitizeText(body.category, 24) || "综合";
  const expect = sanitizeText(body.expect, 24) || "经验对比";
  const theme = body.theme === "cream" ? "cream" : "blue";
  const chapter = sanitizeText(body.chapter, 64);

  if (title.length < 4) {
    return jsonResponse({ ok: false, error: "请至少输入 4 个字的核心问题" }, 400, request, cfg);
  }

  const labels = ["reader-question"];
  if (chapter && SLUG_RE.test(chapter)) {
    labels.push(`ch:${chapter}`);
  }

  const issueBody = [
    `- **当前阶段**：${stage}`,
    `- **问题分类**：${category}`,
    `- **期待解答**：${expect}`,
    `- **提问者**：${asker}`,
    `- **便签纸色**：${theme}`,
    `- **关联章节**：\`${chapter && SLUG_RE.test(chapter) ? chapter : "general"}\``,
    "",
    "### 现状与具体卡点",
    detail || title,
    "",
    "---",
    "_来自《龙门下》便签提问墙_"
  ].join("\n");

  const created = await ghFetch(env, cfg, `/repos/${cfg.owner}/${cfg.repo}/issues`, {
    method: "POST",
    body: JSON.stringify({ title, body: issueBody, labels })
  });

  return jsonResponse(
    {
      ok: true,
      item: {
        number: created.number,
        title: created.title,
        detail: detail || title,
        asker,
        stage,
        category,
        expect,
        theme,
        chapter: chapter && SLUG_RE.test(chapter) ? chapter : "general",
        state: "open",
        votes: 1,
        url: created.html_url,
        createdAt: created.created_at
      }
    },
    201,
    request,
    cfg
  );
}

async function handleUpvoteQuestion(request, env, cfg, issueNumber) {
  const num = parseInt(issueNumber, 10);
  if (!num || num <= 0) {
    return jsonResponse({ ok: false, error: "无效的问题编号" }, 400, request, cfg);
  }
  const ipHash = (await sha256Hex(`${getClientIp(request)}:${num}`)).slice(0, 16);
  const dedupKey = `qvoted:${num}:${ipHash}`;
  if (await env.LMX_KEYS.get(dedupKey)) {
    const current = parseInt((await env.LMX_KEYS.get(`qvotes:${num}`)) || "0", 10);
    return jsonResponse({ ok: true, alreadyVoted: true, votes: current }, 200, request, cfg);
  }
  const next = parseInt((await env.LMX_KEYS.get(`qvotes:${num}`)) || "0", 10) + 1;
  await env.LMX_KEYS.put(`qvotes:${num}`, String(next));
  await env.LMX_KEYS.put(dedupKey, "1", { expirationTtl: 86400 * 30 });
  return jsonResponse({ ok: true, alreadyVoted: false, votes: next }, 200, request, cfg);
}

async function authenticateCoCreator(request, env) {
  const code = (request.headers.get("X-CoCreate-Key") || "").trim().toUpperCase();
  const record = await loadKeyRecord(env, code);
  const err = validateKeyRecord(record);
  if (err) return { error: err, record: null };
  return { error: null, record };
}

async function handleCoCreateVerify(request, env, cfg) {
  const { error, record } = await authenticateCoCreator(request, env);
  if (error) return jsonResponse({ ok: false, error }, 401, request, cfg);
  return jsonResponse(
    {
      ok: true,
      key: {
        code: record.code,
        label: record.label,
        scope: record.scope,
        expiresAt: record.expiresAt,
        submissions: record.submissions || 0,
        profile: record.profile || sanitizeProfile({}, record.label)
      }
    },
    200,
    request,
    cfg
  );
}

async function handleCoCreateChapters(request, env, cfg) {
  const { error, record } = await authenticateCoCreator(request, env);
  if (error) return jsonResponse({ ok: false, error }, 401, request, cfg);

  const items = await ghFetch(
    env,
    cfg,
    `/repos/${cfg.owner}/${cfg.repo}/contents/_longmenxia?ref=${encodeURIComponent(cfg.branch)}`
  );
  const allowed = (items || [])
    .filter((f) => f.type === "file" && f.name.endsWith(".md"))
    .map((f) => ({
      slug: f.name.replace(/\.md$/i, ""),
      name: f.name,
      path: f.path,
      sha: f.sha
    }))
    .filter((f) => isSlugAllowed(record, f.slug))
    .sort((a, b) => a.slug.localeCompare(b.slug));

  return jsonResponse({ ok: true, chapters: allowed }, 200, request, cfg);
}

async function handleCoCreateGetFile(request, env, cfg, url) {
  const { error, record } = await authenticateCoCreator(request, env);
  if (error) return jsonResponse({ ok: false, error }, 401, request, cfg);

  const slug = sanitizeText(url.searchParams.get("slug"), 64);
  if (!isSlugAllowed(record, slug)) {
    return jsonResponse({ ok: false, error: "当前共创 Key 未授权访问该章节" }, 403, request, cfg);
  }

  const file = await ghFetch(
    env,
    cfg,
    `/repos/${cfg.owner}/${cfg.repo}/contents/_longmenxia/${slug}.md?ref=${encodeURIComponent(cfg.branch)}`
  );
  return jsonResponse(
    {
      ok: true,
      slug,
      path: file.path,
      sha: file.sha,
      content: b64DecodeUtf8(file.content || "")
    },
    200,
    request,
    cfg
  );
}

async function handleCoCreateSubmit(request, env, cfg) {
  const { error, record } = await authenticateCoCreator(request, env);
  if (error) return jsonResponse({ ok: false, error }, 401, request, cfg);

  const okRate = await checkRateLimit(env, `submit:${record.code}`, 15, 3600);
  if (!okRate) {
    return jsonResponse({ ok: false, error: "提交过于频繁，请稍后再试" }, 429, request, cfg);
  }

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return jsonResponse({ ok: false, error: "请求体格式错误" }, 400, request, cfg);
  }

  const slug = sanitizeText(body.slug, 64);
  const rawContent = typeof body.content === "string" ? body.content : "";
  const summary = sanitizeText(body.summary, 200) || `共创更新 ${slug}`;
  const resolvesIssue = parseInt(body.resolvesIssue, 10) || 0;

  if (!isSlugAllowed(record, slug)) {
    return jsonResponse({ ok: false, error: "当前共创 Key 未授权提交该章节" }, 403, request, cfg);
  }
  if (!rawContent.trim() || rawContent.length > 200000) {
    return jsonResponse({ ok: false, error: "正文为空或超出大小限制（200KB）" }, 400, request, cfg);
  }

  const profile = sanitizeProfile(body.profile || record.profile, record.label);
  const contributorId = record.contributorId || `contrib-${(await sha256Hex(record.code)).slice(0, 10)}`;

  // 1. 获取主分支最新 SHA 并创建独立审稿分支
  const refData = await ghFetch(env, cfg, `/repos/${cfg.owner}/${cfg.repo}/git/ref/heads/${cfg.branch}`);
  const baseSha = refData.object.sha;
  const ts = new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
  const branchName = `contrib/${slug}-${contributorId.slice(-6)}-${ts}`;

  await ghFetch(env, cfg, `/repos/${cfg.owner}/${cfg.repo}/git/refs`, {
    method: "POST",
    body: JSON.stringify({
      ref: `refs/heads/${branchName}`,
      sha: baseSha
    })
  });

  // 2. 获取目标章节当前 SHA 并写入带 contributorId 的更新
  const chapterPath = `_longmenxia/${slug}.md`;
  const existingChapter = await ghFetch(
    env,
    cfg,
    `/repos/${cfg.owner}/${cfg.repo}/contents/${chapterPath}?ref=${encodeURIComponent(branchName)}`
  );
  const finalMarkdown = updateFrontMatterContributor(rawContent, contributorId);

  await ghFetch(env, cfg, `/repos/${cfg.owner}/${cfg.repo}/contents/${chapterPath}`, {
    method: "PUT",
    body: JSON.stringify({
      message: `docs(longmenxia): ${summary} (by ${profile.name})`,
      content: b64EncodeUtf8(finalMarkdown),
      sha: existingChapter.sha,
      branch: branchName
    })
  });

  // 3. 同步更新 _data/longmenxia_contributors.json（自动登记名片与隐私开关）
  const contribFilePath = "_data/longmenxia_contributors.json";
  let contribSha = null;
  let contribList = [];
  try {
    const cf = await ghFetch(
      env,
      cfg,
      `/repos/${cfg.owner}/${cfg.repo}/contents/${contribFilePath}?ref=${encodeURIComponent(branchName)}`
    );
    contribSha = cf.sha;
    contribList = JSON.parse(b64DecodeUtf8(cf.content || "[]"));
    if (!Array.isArray(contribList)) contribList = [];
  } catch (e) {
    contribList = [];
  }

  const existingIdx = contribList.findIndex((c) => c.id === contributorId);
  const prevChapters = existingIdx >= 0 && Array.isArray(contribList[existingIdx].chapters)
    ? contribList[existingIdx].chapters
    : [];
  const mergedChapters = prevChapters.includes(slug) ? prevChapters : [...prevChapters, slug];

  const entry = {
    id: contributorId,
    name: profile.name,
    role: existingIdx >= 0 && contribList[existingIdx].role ? contribList[existingIdx].role : "共创作者",
    school: profile.school,
    show_school: profile.show_school,
    major: profile.major,
    show_major: profile.show_major,
    tag: profile.tag,
    show_tag: profile.show_tag,
    link: profile.link,
    chapters: mergedChapters
  };
  if (existingIdx >= 0) {
    contribList[existingIdx] = entry;
  } else {
    contribList.push(entry);
  }

  const contribPayload = {
    message: `chore(longmenxia): 更新共创者名片 ${profile.name}`,
    content: b64EncodeUtf8(`${JSON.stringify(contribList, null, 2)}\n`),
    branch: branchName
  };
  if (contribSha) contribPayload.sha = contribSha;

  await ghFetch(env, cfg, `/repos/${cfg.owner}/${cfg.repo}/contents/${contribFilePath}`, {
    method: "PUT",
    body: JSON.stringify(contribPayload)
  });

  // 4. 创建 Pull Request 供主编审稿
  const prBody = [
    `## 《龙门下》在线共创提交`,
    "",
    `- **目标章节**：\`${chapterPath}\``,
    `- **修改说明**：${summary}`,
    resolvesIssue ? `- **关联读者提问**：Closes #${resolvesIssue}` : null,
    "",
    "### 共创者公开名片设置",
    formatProfileMarkdown(profile),
    "",
    "---",
    "_由《龙门下》共创工作台自动生成 · 请主编核对 Diff、确认无 AI 灌水与隐私风险后一键 Merge。_"
  ].filter((line) => line !== null).join("\n");

  const pr = await ghFetch(env, cfg, `/repos/${cfg.owner}/${cfg.repo}/pulls`, {
    method: "POST",
    body: JSON.stringify({
      title: `[共创] ${slug}：${summary}（${profile.name}）`,
      head: branchName,
      base: cfg.branch,
      body: prBody
    })
  });

  // 5. 更新 Key 记录中的名片与提交次数
  record.contributorId = contributorId;
  record.profile = profile;
  record.submissions = (record.submissions || 0) + 1;
  record.lastSubmittedAt = new Date().toISOString();
  await env.LMX_KEYS.put(`key:${record.code}`, JSON.stringify(record));

  return jsonResponse(
    {
      ok: true,
      pr: {
        number: pr.number,
        url: pr.html_url,
        branch: branchName
      },
      profile
    },
    201,
    request,
    cfg
  );
}

/* ================= Admin Key Management ================= */

function isAdminAuthorized(request, env) {
  const secret = request.headers.get("X-Admin-Secret") || "";
  return Boolean(env.ADMIN_SECRET) && secret === env.ADMIN_SECRET;
}

async function handleAdminListKeys(request, env, cfg) {
  if (!isAdminAuthorized(request, env)) {
    return jsonResponse({ ok: false, error: "Admin Secret 验证失败" }, 401, request, cfg);
  }
  const listed = await env.LMX_KEYS.list({ prefix: "key:" });
  const keys = [];
  for (const k of listed.keys || []) {
    const raw = await env.LMX_KEYS.get(k.name);
    if (!raw) continue;
    try {
      keys.push(JSON.parse(raw));
    } catch (e) {}
  }
  keys.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  return jsonResponse({ ok: true, keys }, 200, request, cfg);
}

async function handleAdminCreateKey(request, env, cfg) {
  if (!isAdminAuthorized(request, env)) {
    return jsonResponse({ ok: false, error: "Admin Secret 验证失败" }, 401, request, cfg);
  }
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return jsonResponse({ ok: false, error: "请求体格式错误" }, 400, request, cfg);
  }

  const label = sanitizeText(body.label, 32) || "共创同学";
  const days = Math.min(Math.max(parseInt(body.days, 10) || 30, 1), 365);
  let scope = Array.isArray(body.scope) ? body.scope.map((s) => sanitizeText(s, 64)) : ["*"];
  scope = scope.filter((s) => s === "*" || SLUG_RE.test(s));
  if (!scope.length) scope = ["*"];

  const code = randomKeyCode();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + days * 86400 * 1000).toISOString();
  const contributorId = `contrib-${(await sha256Hex(code)).slice(0, 10)}`;

  const record = {
    code,
    contributorId,
    label,
    scope,
    createdAt: now.toISOString(),
    expiresAt,
    revoked: false,
    submissions: 0,
    profile: sanitizeProfile(body.profile || { name: label }, label)
  };

  await env.LMX_KEYS.put(`key:${code}`, JSON.stringify(record));
  return jsonResponse({ ok: true, key: record }, 201, request, cfg);
}

async function handleAdminRevokeKey(request, env, cfg, code) {
  if (!isAdminAuthorized(request, env)) {
    return jsonResponse({ ok: false, error: "Admin Secret 验证失败" }, 401, request, cfg);
  }
  const record = await loadKeyRecord(env, code);
  if (!record) {
    return jsonResponse({ ok: false, error: "未找到该共创 Key" }, 404, request, cfg);
  }
  record.revoked = true;
  record.revokedAt = new Date().toISOString();
  await env.LMX_KEYS.put(`key:${record.code}`, JSON.stringify(record));
  return jsonResponse({ ok: true, key: record }, 200, request, cfg);
}

export default {
  async fetch(request, env) {
    const cfg = getConfig(env);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, cfg) });
    }

    if (!env.GITHUB_TOKEN || !env.LMX_KEYS) {
      return jsonResponse({ ok: false, error: "网关未完成环境变量或 KV 绑定配置" }, 500, request, cfg);
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    try {
      if (path === "/api/health" && request.method === "GET") {
        return jsonResponse({ ok: true, service: "longmenxia-cocreate-gateway" }, 200, request, cfg);
      }
      if (path === "/api/questions" && request.method === "GET") {
        return await handleGetQuestions(request, env, cfg, url);
      }
      if (path === "/api/questions" && request.method === "POST") {
        return await handlePostQuestion(request, env, cfg);
      }
      const upvoteMatch = path.match(/^\/api\/questions\/(\d+)\/upvote$/);
      if (upvoteMatch && request.method === "POST") {
        return await handleUpvoteQuestion(request, env, cfg, upvoteMatch[1]);
      }

      if (path === "/api/co-create/verify" && request.method === "POST") {
        return await handleCoCreateVerify(request, env, cfg);
      }
      if (path === "/api/co-create/chapters" && request.method === "GET") {
        return await handleCoCreateChapters(request, env, cfg);
      }
      if (path === "/api/co-create/file" && request.method === "GET") {
        return await handleCoCreateGetFile(request, env, cfg, url);
      }
      if (path === "/api/co-create/submit" && request.method === "POST") {
        return await handleCoCreateSubmit(request, env, cfg);
      }

      if (path === "/api/admin/keys" && request.method === "GET") {
        return await handleAdminListKeys(request, env, cfg);
      }
      if (path === "/api/admin/keys" && request.method === "POST") {
        return await handleAdminCreateKey(request, env, cfg);
      }
      const revokeMatch = path.match(/^\/api\/admin\/keys\/([A-Za-z0-9-]+)$/);
      if (revokeMatch && request.method === "DELETE") {
        return await handleAdminRevokeKey(request, env, cfg, revokeMatch[1]);
      }

      return jsonResponse({ ok: false, error: "Not Found" }, 404, request, cfg);
    } catch (err) {
      return jsonResponse(
        { ok: false, error: err && err.message ? err.message : "Internal Server Error" },
        err && err.status ? err.status : 500,
        request,
        cfg
      );
    }
  }
};
