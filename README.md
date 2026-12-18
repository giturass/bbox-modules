# B-box Modules (`.bbmd`)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgiturass%2Fbbox-modules)

独立的 **B-box 原生 `.bbmd` 模块索引与 Serverless 分发平台**，支持 Vercel / Cloudflare Pages / Netlify 部署。

## 核心特性

- **全量收录 1,381 个 B-box 原生 `.bbmd` v1 模块**：严格对照 B-box 核心 `ui_modules.go` 规范校验，已剔除所有 Apple 平台专属模块（Siri、TestFlight、Safari、App Store、iCloud 等）。
- **发现与多维筛选 (`/discover`)**：支持中英同义词搜索、分类、来源、能力特性（纯规则 / MITM / 含脚本 / 含面板）筛选与 URL 状态分享。
- **模块详情与 B-box 导入 (`/modules/:slug`)**：提供 `.bbmd` 直链复制、离线下载、技术清单、信息面板预览、原始 JSON 与版本记录。在 B-box 中依次进入 **配置 → 编辑 → 模块（位于「脚本」下方）→ 通过URL导入** 粘贴即可使用。
- **Serverless `.bbmd` 合集 (`/collection`)**：挑选多个 `.bbmd` 自动处理资源隔离与面板/脚本重名冲突，生成 Vercel Serverless 动态合并直链（`/api/collection.bbmd?ids=...`）、批量 URL 列表或本地合并下载。
- **分流规则集 (`/rules`)**：提供 B-box / sing-box 原生 `.srs`/`.json` 规则集检索与 JSON 片段复制。
- **在线 `.bbmd` 校验器 (`/validator`)**：实时粘贴或上传校验并格式化 `.bbmd` v1 JSON。
- **本地收藏 (`/favorites`)**：支持 JSON 备份导入导出、批量复制全部收藏 `.bbmd` 链接与一键合集。

## 本地开发与验证

```bash
npm install
npm run dev
npm run build
npm test
```

## Serverless 部署

- **Vercel**：直接导入仓库即可，`vercel.json` 已预配置 `npm run build`、`.bbmd` 响应头/CORS、SPA 重写及 `/api/collection.bbmd`、`/api/modules/:slug.bbmd`、`/api/validate`、`/api/health`。
- **Netlify / Cloudflare Pages**：构建命令 `npm run build`，输出目录 `dist`。
