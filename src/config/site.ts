export interface NavItem {
  label: string;
  to: string;
  primary?: boolean;
  inMenu?: boolean;
}

export const siteConfig = {
  name: 'B-box Modules',
  tagline: '让 B-box .bbmd 模块发现更简单。',
  description:
    '一个独立的 B-box 原生 .bbmd 模块索引平台：浏览、搜索、校验、收藏与合并分发 B-box JSON 模块，查看原始配置与版本记录。',
  githubUrl: 'https://github.com/giturass/bbox-modules',
  issuesUrl: 'https://github.com/giturass/bbox-modules/issues',
  defaultTheme: 'dark' as const,
  version: '1.0.0',
  seo: {
    titleTemplate: '%s · B-box Modules',
  },
  footer: {
    tagline: '独立维护的 B-box 原生 .bbmd 模块索引，仅适配 format: "b-box-module" (v1)。',
    disclaimer:
      '本站仅收录并校验符合 B-box 原生 JSON 规范的 .bbmd 模块，不兼容也不转换 Surge .sgmodule 文本；使用含脚本或 MITM 的模块前，请自行审阅源码与来源。',
    contentLicense: '模块内容版权归原作者所有 · 支持 Vercel / Cloudflare Pages / Netlify Serverless 部署',
  },
  nav: [
    { label: '首页', to: '/', primary: true },
    { label: '发现模块', to: '/discover', primary: true },
    { label: '合集', to: '/collection', primary: true },
    { label: '收藏', to: '/favorites', primary: true },
    { label: '规则集', to: '/rules', primary: true },
    { label: '校验器', to: '/validator', primary: true },
    { label: '更新日志', to: '/updates', primary: true },
  ] as NavItem[],
};
