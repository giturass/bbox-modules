export interface NavItem {
  label: string;
  to: string;
  primary?: boolean;
}

export const siteConfig = {
  name: 'B-box Modules',
  tagline: 'B-box .bbmd 模块索引',
  description: '浏览、搜索、校验、收藏与合并分发 B-box 原生 .bbmd JSON 模块。',
  githubUrl: 'https://github.com/giturass/bbox-modules',
  issuesUrl: 'https://github.com/giturass/bbox-modules/issues',
  defaultTheme: 'dark' as const,
  version: '1.0.0',
  seo: {
    titleTemplate: '%s · B-box Modules',
  },
  footer: {
    tagline: 'B-box 原生 .bbmd 模块索引（format: "b-box-module", version: 1）。',
    disclaimer: '使用含脚本或 MITM 的模块前，请自行审阅源码与来源。',
    contentLicense: '模块内容版权归原作者所有',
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
