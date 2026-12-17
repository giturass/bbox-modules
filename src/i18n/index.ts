import { useCallback, useSyncExternalStore } from 'react';

export type LangMode = 'system' | 'zh' | 'en';
export type Lang = 'zh' | 'en';

type DictEntry = string | { one: string; many: string };

const EN_DICT: Record<string, DictEntry> = {
  首页: 'Home',
  发现模块: 'Discover',
  发现: 'Discover',
  分类: 'Categories',
  合集: 'Collection',
  收藏: 'Favorites',
  规则集: 'Rule sets',
  校验器: 'Validator',
  更新日志: 'Changelog',
  更新: 'Updates',
  主导航: 'Main navigation',
  底部导航: 'Bottom navigation',
  页脚导航: 'Footer navigation',
  回到顶部: 'Back to top',
  跳到底部: 'Jump to bottom',
  站点公告: 'Site notices',
  '欢迎访问 {name}（仅适配 B-box .bbmd 原生模块）。':
    'Welcome to {name} (strictly for native B-box .bbmd modules).',
  '支持按名称、作者或标签搜索，快速查找 .bbmd 模块。':
    'Search by name, author or tag to find .bbmd modules quickly.',
  '复制 .bbmd 导入链接，在 B-box「模块 → 通过 URL 导入」中直接使用。':
    'Copy a .bbmd URL and paste it into B-box → Modules → Import from URL.',
  '含脚本的新模块在 B-box 中默认关闭，导入后请审阅源码再启用。':
    'Scripted modules stay disabled on import in B-box until you review and enable them.',
  导航: 'Navigation',
  '{name} 首页': '{name} home',
  'GitHub 仓库': 'GitHub repository',
  跳到主要内容: 'Skip to main content',
  深色: 'Dark',
  浅色: 'Light',
  跟随系统: 'System',
  始终使用深色: 'Always dark',
  始终使用浅色: 'Always light',
  随设备外观自动切换: 'Follow the device',
  外观: 'Appearance',
  选择外观: 'Choose appearance',
  '主题：跟随系统（当前{dark}）': 'Theme: system ({dark} now)',
  '主题：{mode}': 'Theme: {mode}',
  语言: 'Language',
  跟随系统语言: 'Follow device',
  选择语言: 'Choose language',
  '切换语言，当前{lang}': 'Switch language, currently {lang}',
  关闭: 'Close',
  清空: 'Clear',
  清空搜索: 'Clear search',
  返回: 'Back',
  重试: 'Retry',
  重新加载: 'Reload',
  '加载中…': 'Loading…',
  上一页: 'Previous',
  下一页: 'Next',
  返回首页: 'Back to home',
  已复制: 'Copied',
  复制失败: 'Copy failed',
  '剪贴板不可用，请手动复制': 'Clipboard unavailable — copy manually',
  模块总数: 'Modules',
  已收录并公开: 'Validated .bbmd',
  按用途划分: 'Grouped by purpose',
  模块来源: 'Sources',
  已接入的上游仓库: 'Contributors & repos',
  规则总数: 'Rule sets',
  '来自 {n} 个上游仓库': 'From {n} upstream repos',
  '最多：{name}': 'Largest: {name}',
  '独立 B-box .bbmd 模块索引': 'Independent B-box .bbmd index',
  '让 B-box 模块': 'Finding B-box',
  发现更简单: '.bbmd modules, made simple',
  '浏览、搜索、校验与收藏原生 B-box .bbmd JSON 模块，一键复制导入链接或合并为单个合集，无 Surge 兼容包袱。':
    'Browse, search, validate and collect native B-box .bbmd JSON modules — copy import URLs or merge into one Serverless collection.',
  探索模块: 'Explore modules',
  浏览分类: 'Browse categories',
  在线校验: 'Validate .bbmd',
  '查看{label}': 'View {label}',
  '共 {n} 个 .bbmd 模块': { one: '{n} .bbmd module', many: '{n} .bbmd modules' },
  按用途浏览: 'Browse by purpose',
  '从 DNS 广告拦截到信息面板，全部严格通过 B-box v1 JSON 校验。':
    'From DNS ad blocking to info panels — every entry passes strict B-box v1 JSON validation.',
  参与筛选: 'Filter catalogue',
  查看全部模块: 'View all modules',
  最近更新: 'Latest updates',
  '按发布倒序排列的 .bbmd 模块版本记录。': '.bbmd module releases, newest first.',
  查看全部更新: 'See all updates',
  模块库: 'Library',
  全部模块: 'All modules',
  探索全部模块: 'Explore all modules',
  进入发现页: 'Open discover page',
  关于平台: 'About',
  '一个专注 B-box 的模块索引。': 'One index built strictly for B-box.',
  '拒绝 Surge 文本转换与历史包袱。只收录符合 format: "b-box-module" 的原生 JSON 模块，支持 Vercel 等 Serverless 零运维部署。':
    'No legacy Surge INI conversion. Strictly native JSON format: "b-box-module" v1 modules, ready for Vercel Serverless deployment.',
  使用说明: 'User guide',
  隐私说明: 'Privacy notice',
  反馈问题: 'Report an issue',
  独立索引: 'Native .bbmd only',
  '严格对照 B-box 核心 ui_modules.go 规则校验，仅支持原生 JSON 模块（version 1）。':
    'Strictly validated against B-box core ui_modules.go — native JSON version 1 only.',
  一键导入: 'URL & Batch Import',
  '复制直链或批量链接，直接粘贴到 B-box「配置 → 修改 → 脚本 → 模块 → 通过 URL 导入」。':
    'Copy direct or batch URLs and paste into B-box → Profile → Edit → Modules → Import from URL.',
  'Serverless 合集': 'Serverless Collection',
  '挑选多个 .bbmd 自动处理资源隔离与面板绑定冲突，生成实时合并 URL 或本地下载。':
    'Merge multiple .bbmd files with automatic resource & panel isolation via Vercel Serverless or client download.',
  本地收藏: 'Local favorites',
  '收藏、语言与主题保存在本机浏览器，支持 JSON 备份导入导出与一键批量复制导入链接。':
    'Favorites stay in your browser with JSON backup/restore and one-click batch URL copy.',
  复制导入链接: 'Copy .bbmd URL',
  '下载 .bbmd': 'Download .bbmd',
  详情配置: 'Details',
  已复制导入链接: 'Import URL copied',
  '在 B-box「模块 → 通过 URL 导入」中粘贴即可': 'Paste in B-box → Modules → Import from URL',
  精选: 'Featured',
  含脚本: 'Scripts',
  含面板: 'Panel',
  含MITM: 'MITM',
  纯规则: 'Rules only',
  '更新于 {date}': 'Updated {date}',
  模块目录: 'Module catalogue',
  '按分类、能力特性、标签与关键词筛选 B-box .bbmd 模块。所有筛选条件写入 URL，可直接分享。':
    'Filter B-box .bbmd modules by category, capability, tag and keyword. All filters sync to the URL.',
  '搜索模块名称、作者、标签或能力…': 'Search modules, authors, tags…',
  来源: 'Source',
  全部: 'All',
  功能特性: 'Capabilities',
  '含面板 [Panel]': 'Has panels',
  '含脚本 [Scripts]': 'Has scripts',
  '含 MITM 主机': 'Has MITM',
  '纯规则（无脚本）': 'Rules only (no scripts)',
  排序: 'Sort',
  最近更新排序: 'Newest first',
  精选优先: 'Featured first',
  名称排序: 'Name',
  重置筛选: 'Reset filters',
  没有符合条件的模块: 'No matching .bbmd modules',
  '换一个关键词，或清除筛选条件重新浏览。': 'Try another keyword or clear active filters.',
  清除全部: 'Clear all',
  '共 {n} 个模块 · 第 {page}/{pages} 页': '{n} modules · page {page} of {pages}',
  模块合集: 'Module collection',
  '挑选任意多个 .bbmd 模块，自动隔离资源与面板命名冲突，生成单个合并后的 .bbmd 或批量导入链接。':
    'Pick multiple .bbmd modules to merge with automatic resource & panel isolation, or copy batch import URLs.',
  '已选模块': 'Selected modules',
  '还没有选择模块。在下方搜索并点击添加到合集。': 'Nothing selected yet. Search below and tap to add.',
  '复制合集 URL': 'Copy collection URL',
  '复制批量 URL': 'Copy batch URLs',
  '下载合并 .bbmd': 'Download merged .bbmd',
  分享此页: 'Share page',
  搜索要加入合集的模块: 'Search .bbmd modules to add',
  我的收藏: 'My favorites',
  '保存在本机浏览器的 B-box .bbmd 模块收藏。': 'B-box .bbmd modules saved in this browser.',
  '导出收藏 JSON': 'Export favorites JSON',
  '导入收藏 JSON': 'Import favorites JSON',
  '批量复制导入链接': 'Copy all import URLs',
  '在合集中打开': 'Open in collection',
  还没有收藏任何模块: 'No favorites yet',
  去发现模块: 'Discover modules',
  取消收藏: 'Remove',
  已收藏: 'Saved',
  已加入收藏: 'Saved to favorites',
  已取消收藏: 'Removed from favorites',
  分流规则集: 'Rule sets',
  '浏览 B-box / sing-box 原生 remote 规则集（.srs / .json），一键复制 URL 或 route.rule_set JSON 片段。':
    'Browse native B-box / sing-box remote rule sets (.srs / .json) and copy the URL or route.rule_set JSON.',
  '搜索规则集名称、tag 或来源': 'Search rule sets, tags or sources',
  复制链接: 'Copy URL',
  '复制 JSON 片段': 'Copy JSON snippet',
  '生成 .bbmd': 'Copy .bbmd snippet',
  '模块校验器': '.bbmd Validator',
  '粘贴或上传任意模块文本，按 B-box 核心 ui_modules.go 规则实时校验是否为合法的 .bbmd v1 JSON。':
    'Paste or upload any module document to validate against B-box core ui_modules.go (.bbmd v1 JSON).',
  开始校验: 'Validate',
  加载官方示例: 'Load official example',
  测试拒绝Surge: 'Test Surge rejection',
  上传文件: 'Upload .bbmd file',
  校验通过: 'Valid B-box .bbmd v1',
  校验未通过: 'Validation failed',
  平台公告: 'Announcements',
  置顶: 'Pinned',
  同步与校验状态: 'Build & validation status',
  模块更新: 'Module updates',
  规则集更新: 'Rule set updates',
  技术清单: 'Native .bbmd contributions',
  原始JSON: 'Raw .bbmd JSON',
  版本记录: 'Version history',
  分享链接: 'Share link',
  已复制分享链接: 'Share link copied',
  'DNS 服务器': 'DNS servers',
  'DNS 规则': 'DNS rules',
  '分流规则': 'Routing rules',
  'MITM 主机': 'MITM hosts',
  'URL 重写': 'URL rewrite',
  '请求头改写': 'Header rewrite',
  '响应体改写': 'Body rewrite',
  '本地映射': 'Map local',
  '远程映射': 'Map remote',
  'HTTP 脚本': 'HTTP scripts',
  '流消息脚本': 'Stream scripts',
  'Cron 定时脚本': 'Cron scripts',
  '事件脚本': 'Event scripts',
  '通用脚本': 'Generic scripts',
  '信息面板': 'Panels',
  广告拦截: 'Ad blocking',
  应用净化: 'App cleanup',
  应用解锁: 'App unlocking',
  流媒体: 'Streaming',
  脚本增强: 'Script enhancements',
  'Apple 服务': 'Apple services',
  字幕翻译: 'Subtitles',
  规则分流: 'Rule routing',
  隐私防护: 'Privacy',
  网络工具: 'Network tools',
  页面不存在: 'Page not found',
  '这个页面不存在。': 'This page does not exist.',
  浏览模块: 'Browse modules',
};

const STORAGE_KEY = 'bbox-modules:lang:v1';
const listeners = new Set<() => void>();

function isZhTag(tag: unknown): boolean {
  return typeof tag === 'string' && /^zh\b/i.test(tag);
}

function detectSystemLang(): Lang {
  if (typeof navigator === 'undefined') return 'zh';
  const list = navigator.languages;
  if (list && list.length > 0) return isZhTag(list[0]) ? 'zh' : 'en';
  return isZhTag(navigator.language) ? 'zh' : 'en';
}

function readInitialLangMode(): LangMode {
  if (typeof window === 'undefined') return 'system';
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    if (v === 'zh' || v === 'en' || v === 'system') return v;
  } catch {
    // ignore
  }
  return 'system';
}

let currentMode: LangMode = readInitialLangMode();

function resolveLang(mode: LangMode): Lang {
  return mode === 'system' ? detectSystemLang() : mode;
}

function applyLang(mode: LangMode) {
  if (typeof document === 'undefined') return;
  const resolved = resolveLang(mode);
  const el = document.documentElement;
  el.lang = resolved === 'zh' ? 'zh-CN' : 'en';
  el.dataset.lang = resolved;
  el.dataset.langMode = mode;
  listeners.forEach((fn) => fn());
}

export function setLangMode(mode: LangMode) {
  currentMode = mode;
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // ignore
  }
  applyLang(mode);
}

export function initLang() {
  applyLang(currentMode);
  if (typeof window !== 'undefined') {
    window.addEventListener('languagechange', () => {
      if (currentMode === 'system') applyLang(currentMode);
    });
  }
}

export function currentLang(): Lang {
  return resolveLang(currentMode);
}

export function translate(key: string, params?: Record<string, string | number>): string {
  const entry = currentLang() === 'en' ? EN_DICT[key] : undefined;
  let out = key;
  if (entry !== undefined) {
    if (typeof entry === 'string') out = entry;
    else out = Number(params?.n ?? 0) === 1 ? entry.one : entry.many;
  }
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      out = out.replaceAll(`{${k}}`, String(v));
    }
  }
  return out;
}

export function useI18n() {
  const snapshot = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => `${currentMode}:${resolveLang(currentMode)}`,
    () => `${currentMode}:${resolveLang(currentMode)}`,
  );

  const mode = snapshot.slice(0, snapshot.indexOf(':')) as LangMode;
  const lang: Lang = snapshot.endsWith(':en') ? 'en' : 'zh';
  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      void snapshot;
      return translate(key, params);
    },
    [snapshot],
  );
  const setMode = useCallback((next: LangMode) => setLangMode(next), []);
  return { lang, isZh: lang === 'zh', mode, setMode, t };
}
