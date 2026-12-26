# 《龙门下》开源共创网关（3 分钟免费部署指南）

本目录是一个零外部依赖的单文件 Serverless 网关，为《龙门下》提供两项免 GitHub 账号能力：
1. **读者提问 & +1 顶帖**：读者免登录提问，自动写入仓库 GitHub Issues（标签 `reader-question`）；
2. **共创 Key 在线协作**：共创者输入主编发放的 Key，在线编辑授权章节、配置个人名片（学校 / 专业 / 自定义标签均可选是否展示），提交后自动创建独立分支与 Pull Request，由主编审稿后一键 Merge。

## 一、部署到 Cloudflare Workers（免费额度：10 万次/天）

```bash
cd co-create-gateway
npx wrangler login
npx wrangler kv namespace create LMX_KEYS
```

1. 把上一步输出的 `id` 填入 `wrangler.toml` 中的 `[[kv_namespaces]]` 并取消注释。
2. 写入两个服务端密钥（**绝不暴露给浏览器**）：

```bash
# 仅授予 ZixiangZhouSCAU.github.io 仓库的 Contents(RW) + Pull requests(RW) + Issues(RW)
npx wrangler secret put GITHUB_TOKEN

# 你自己设定的主编管理密钥（用于在 /admin/ 后台签发和吊销共创 Key）
npx wrangler secret put ADMIN_SECRET
```

3. 一键部署：

```bash
npx wrangler deploy
```

4. （推荐国内访问优化）在 Cloudflare Dashboard → Workers → Triggers 中绑定你自己的自定义域名（例如 `api.yourdomain.com`），以避免 `*.workers.dev` 在国内校园网偶发受限。

## 二、接入到《龙门下》站点

打开根目录的 `_config.yml`，把你的网关地址填入：

```yaml
longmenxia_api_base: "https://api.yourdomain.com"
```

提交推送后：
- 每一章底部自动激活**「读者提问 & +1 顶帖」**互动区；
- `/co-create/` 共创者工作台立即可用；
- `/admin/` 后台的**「共创 Key 管理」**标签页立即可签发/复制/吊销共创 Key。
