# B-box Modules (`.bbmd`)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgiturass%2Fbbox-modules)

独立的 **B-box 原生 `.bbmd` 模块索引与 Serverless 分发平台**，复刻 `son.zhiaon.top` 视觉与交互体系，面向 **B-box v1 原生 JSON 模块（`format: "b-box-module"`, `version: 1`）** 深度定制，彻底移除 Surge `.sgmodule` 依赖与兼容包袱。

## 核心特性

- **全量收录 1,493 个 B-box 原生 `.bbmd` v1 模块**：全量转换上游开源模块库（1,555 个上游源中 1,492 个已无损转为合法 `.bbmd` v1 JSON + 1 个 B-box 官方示例，其余 63 个为仅含 iOS Surge 全局选项如 `hide-vpn-icon` / `skip-proxy` 等无 B-box 对应项的模块）。
- **严格适配 B-box `.bbmd` v1**：构建期与前端/接口均对照 B-box 核心 `ui_modules.go` 规范严格校验，拒绝未知字段、重复键、Surge INI、`local` 规则集及未绑定面板。
- **发现与多维筛选 (`/discover`)**：支持中英同义词搜索（如 `油管`/`网飞`/`b站`/`广告`/`面板`）、分类、来源、能力特性（纯规则 / MITM / 含脚本 / 含面板）筛选与 URL 状态分享。
- **原生模块详情抽屉 (`/modules/:slug`)**：展示 `.bbmd` 直链导入地址、B-box 导入路径指引、脚本默认关闭提醒、按原生类别展开的技术清单、面板卡片预览、原始 JSON 浏览器与版本记录。
- **Serverless `.bbmd` 合集生成器 (`/collection`)**：支持挑选多个 `.bbmd` 自动隔离 `resources` 命名与冲突面板/脚本名，生成 Vercel Serverless 动态合并直链（`/api/collection.bbmd?ids=...`）、批量导入 URL 列表及本地合并下载。
- **B-box / sing-box 规则集 (`/rules`)**：提供 `.srs`/`.json` remote 规则集检索，一键复制链接、`route.rule_set` JSON 片段或独立 `.bbmd` 封装。
- **在线 `.bbmd` Schema 校验器 (`/validator`)**：实时粘贴/上传校验并格式化 `.bbmd`。
- **本地收藏备份 (`/favorites`)**：支持 JSON 备份导入导出、批量复制全部收藏 `.bbmd` 链接、一键打开合集。

## 本地开发

```bash
npm install
npm run dev
```

## 测试与构建

```bash
npm test
npm run typecheck
npm run build
```

## Serverless 部署（Vercel / Netlify / Cloudflare Pages）

- **Vercel（推荐，完整启用动态 `/api/*` Serverless 函数）**：直接导入仓库即可，`vercel.json` 已预配置 `npm run build`、`.bbmd` 响应头/CORS、SPA 重写及 `/api/collection.bbmd`、`/api/modules/:slug.bbmd`、`/api/validate`、`/api/health`。
- **Netlify / Cloudflare Pages**：静态构建输出目录为 `dist`，构建命令 `npm run build`，前端合并下载、校验器、发现/收藏/规则集/更新页均可纯静态运行。

## 收录新 `.bbmd` 模块

1. 将合法的 `.bbmd` JSON 文件放入 `content/modules/<slug>.bbmd`。
2. 在 `content/registry.json` 的 `modules` 数组中登记元数据与版本记录。
3. 运行 `npm run build`（自动执行 `scripts/build-index.mjs` 校验全部 `.bbmd` 并生成静态索引和 Serverless 包）。
