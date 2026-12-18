import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateBbmd } from '../shared/bbmd.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DEFAULT_UPSTREAM = path.resolve(
  process.env.UPSTREAM_DIR ||
    '/data/data/com.termux/files/home/.gemini/antigravity-cli/brain/aee2cfd2-f654-42fc-ae72-aaf86cf82334/scratch/upstream-surge-modules',
);

const TINY_GIF_BASE64 = 'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

const PROTECTED_HEADERS = new Set([
  'content-length',
  'transfer-encoding',
  'connection',
  'upgrade',
  'te',
  'keep-alive',
  'proxy-connection',
  'trailer',
]);

const VALID_PANEL_STYLES = new Set(['good', 'info', 'alert', 'error']);

const CATEGORY_DEFS = [
  { id: 'cat-adblock', slug: 'adblock', name: '广告拦截', description: '在 DNS 与路由层拦截广告与追踪域名。', icon: 'shield', sortOrder: 1 },
  { id: 'cat-app-clean', slug: 'app-clean', name: '应用净化', description: '移除开屏广告、信息流推荐与弹窗。', icon: 'sparkles', sortOrder: 2 },
  { id: 'cat-unlock', slug: 'unlock', name: '应用解锁', description: '功能增强与界面优化模块。', icon: 'key', sortOrder: 3 },
  { id: 'cat-streaming', slug: 'streaming', name: '流媒体', description: '流媒体平台增强与播放优化。', icon: 'play', sortOrder: 4 },
  { id: 'cat-scripts', slug: 'scripts', name: '脚本增强', description: '定时任务、自动签到、信息面板与 HTTP 脚本。', icon: 'code', sortOrder: 5 },
  { id: 'cat-subtitles', slug: 'subtitles', name: '字幕翻译', description: '流媒体双语字幕与页面翻译模块。', icon: 'layers', sortOrder: 6 },
  { id: 'cat-routing', slug: 'routing', name: '规则分流', description: '域名规则与内联规则集分流模块。', icon: 'waypoints', sortOrder: 7 },
  { id: 'cat-privacy', slug: 'privacy', name: '隐私防护', description: '阻断追踪遥测与 HTTPDNS 绕过。', icon: 'eyeoff', sortOrder: 8 },
  { id: 'cat-network', slug: 'network', name: '网络工具', description: 'IP 信息面板、网络诊断与调试工具。', icon: 'terminal', sortOrder: 9 },
];

const UPSTREAM_CAT_MAP = {
  adblock: 'adblock',
  'ad-blocking': 'adblock',
  'app-clean': 'app-clean',
  'app-cleanup': 'app-clean',
  cleanup: 'app-clean',
  unlock: 'unlock',
  streaming: 'streaming',
  media: 'streaming',
  scripts: 'scripts',
  script: 'scripts',
  enhance: 'scripts',
  subtitles: 'subtitles',
  subtitle: 'subtitles',
  routing: 'routing',
  rules: 'routing',
  proxy: 'routing',
  privacy: 'privacy',
  network: 'network',
  tools: 'network',
  network_tools: 'network',
  panel: 'network',
};

const APPLE_ONLY_SLUGS = new Set([
  'apple',
  'appledirect',
  'apple-maps',
  'apple-maps-beta',
  'apple-maps-cn',
  'appstore',
  'appstore-price-alert',
  'adblockerpro',
  'adguard-safari-unlock',
  'gofans',
  'googlerewrite',
  'hiraku-info',
  'icloud-contacts-drop-nx-domains',
  'ipa-install',
  'ipatool',
  'iphone-check-store',
  'iphone-get-model',
  'kagi',
  'loonredirect',
  'module-22',
  'old-ipa-downloader',
  'q-search',
  'qsearch',
  'qsearch-2',
  'siri-llm',
  'surgemonitor',
  'tencentvideohd-ipad',
  'testflight',
  'testflight-account',
  'testflightaccount',
  'testflightaccount-2',
  'testflightdownload',
  'tf-monitor',
]);

const APPLE_ONLY_SLUG_RE =
  /(^|-)(apple|siri|iringo|nsringo|icloud|testflight|appstore|itunes|safari|ipad|iphone|macos|ipados|tvos|watchos|weatherkit|spotlight|locationservice|ipa|shortcut|widget|live-?activity|dynamic-?island|homekit|airdrop|carplay|facetime|imessage)($|-|\d)/i;

const APPLE_ONLY_TEXT_RE =
  /\b(siri|iringo|nsringo|testflight|app\s*store|appstore|icloud|safari|apple\s*(maps|news|tv|music|pay|weather|intelligence|arcade|books|podcasts|p12|证书|直连)|weatherkit|ipados|macos|tvos|watchos|ipa\s*安装|old_ipa|ipatool|iphone\/ipad|直營店庫存|只给\s*ipad\s*用|for\s+safari)\b|siri\s*大模型|聚焦搜索|苹果直连|apple证书|快捷指令|灵动岛/i;

function isAppleOnlyModule(slug, rawCat, name, desc) {
  if (rawCat === 'apple') return true;
  if (APPLE_ONLY_SLUGS.has(slug.toLowerCase())) return true;
  if (APPLE_ONLY_SLUG_RE.test(slug)) return true;
  if (APPLE_ONLY_TEXT_RE.test(`${name} ${desc}`)) return true;
  return false;
}

function cleanText(input, fallback = '') {
  if (!input || typeof input !== 'string') return fallback;
  let s = input
    // Remove lines/fragments that are raw Surge headers or boilerplate
    .replace(/^#!system\s*=\s*\S+\s*/gim, '')
    .replace(/某些APP要清除缓存或者重新安装拦截广告才会生效[！!]?/gi, '')
    // Remove Surge / other client mentions cleanly
    .replace(/\bFor\s+(?:Quantumult\s*X|Surge|Shadowrocket|Loon|Stash)(?:\s*[&/,、和与]\s*(?:Quantumult\s*X|Surge|Shadowrocket|Loon|Stash|iOS))*\b/gi, '')
    .replace(/[（(]\s*(?:for\s+)?(?:surge|sgmodule|surge\s*ios|ios\s*\d+\+?|仅限\s*ios[^)）]*)\s*[)）]/gi, '')
    .replace(/(?:需|需要|仅支持|适用于)\s*surge[^。；;\n]*[。；;]?/gi, '')
    .replace(/(?:先|请)?(?:关闭|打开|回到|使用|在)\s*surge(?:\s*中)?/gi, 'B-box ')
    .replace(/\bsurge\s*(?:ios|mac|模块|脚本|配置|通知|pro|5\.\d+\+?)\b/gi, 'B-box')
    .replace(/\b(?:asurge|surge|\.sgmodule|sgmodule)\b/gi, '')
    .replace(/surge(?:monitor|module|pro|ios|mac)?/gi, '')
    .replace(/sgmodule/gi, '')
    .replace(/\b(?:quantumult\s*x|shadowrocket|stash)\b/gi, '')
    // Strip raw github URLs stuffed into descriptions
    .replace(/https?:\/\/github\.com\/\S+/gi, '')
    .replace(/https?:\/\/raw\.githubusercontent\.com\/\S+/gi, '')
    // Normalize punctuation and whitespace
    .replace(/^[\s:：\-|·,，。;；]+/, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/[，,]\s*[，,]/g, '，')
    .replace(/[。.]\s*[。.]/g, '。')
    .trim();
  return s || fallback;
}

function splitArgsRespectingQuotes(str, delimiter = ',') {
  const parts = [];
  let cur = '';
  let quote = null;
  let escaped = false;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (escaped) {
      cur += ch;
      escaped = false;
      continue;
    }
    if (ch === '\\' && quote) {
      cur += ch;
      escaped = true;
      continue;
    }
    if ((ch === '"' || ch === "'") && (!quote || quote === ch)) {
      quote = quote ? null : ch;
      cur += ch;
      continue;
    }
    if (ch === delimiter && !quote) {
      parts.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function unquote(s) {
  const t = s.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1);
  }
  return t;
}

function parseKeyValueList(str) {
  const result = {};
  const parts = splitArgsRespectingQuotes(str, ',');
  for (const part of parts) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const k = part.slice(0, eq).trim().toLowerCase();
    const v = unquote(part.slice(eq + 1).trim());
    result[k] = v;
  }
  return result;
}

function parseSpaceKeyValues(str) {
  const tokens = [];
  let cur = '';
  let quote = null;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if ((ch === '"' || ch === "'") && (!quote || quote === ch)) {
      quote = quote ? null : ch;
      cur += ch;
    } else if (/\s/.test(ch) && !quote) {
      if (cur) {
        tokens.push(cur);
        cur = '';
      }
    } else {
      cur += ch;
    }
  }
  if (cur) tokens.push(cur);
  return tokens;
}

function parseArgumentsHeader(raw) {
  const defaults = {};
  const parts = splitArgsRespectingQuotes(raw, ',');
  for (const part of parts) {
    const colon = part.indexOf(':');
    if (colon <= 0) continue;
    const key = part.slice(0, colon).trim();
    const val = unquote(part.slice(colon + 1).trim());
    if (key) defaults[key] = val;
  }
  return defaults;
}

function substituteArguments(text, defaults) {
  // Replace {{{key}}} placeholders with default values
  let out = text.replace(/\{\{\{([^}]+)\}\}\}/g, (match, key) => {
    const trimmed = key.trim();
    if (trimmed in defaults) return defaults[trimmed];
    return match;
  });
  // Strip Mustache section wrappers {{#name}} / {{/name}}
  out = out.replace(/^\s*\{\{[#/][^}]+\}\}\s*$/gm, '');
  return out;
}

function isValidRegex(pattern) {
  if (!pattern || pattern.includes('{{{')) return false;
  try {
    new RegExp(pattern);
    return true;
  } catch {
    return false;
  }
}

function fixSurgeHostRegex(pattern) {
  // Surge header-rewrite sometimes writes ^*.domain.com which is invalid regex
  if (pattern.startsWith('^*')) {
    const rest = pattern.slice(2).replace(/\./g, '\\.');
    return `^https?://[^/]*${rest}`;
  }
  return pattern;
}

function isValidHttpUrl(raw) {
  try {
    const u = new URL(raw);
    return (u.protocol === 'http:' || u.protocol === 'https:') && Boolean(u.hostname) && !u.username && !u.password;
  } catch {
    return false;
  }
}

function resolveRemoteUrl(rawUrl, baseRawUrl) {
  if (!rawUrl || rawUrl.includes('{{{')) return null;
  const trimmed = rawUrl.trim();
  if (isValidHttpUrl(trimmed)) return trimmed;
  if (baseRawUrl && isValidHttpUrl(baseRawUrl)) {
    try {
      const resolved = new URL(trimmed, baseRawUrl).toString();
      if (isValidHttpUrl(resolved)) return resolved;
    } catch {
      return null;
    }
  }
  return null;
}

function normalizeMitmHost(raw) {
  let v = raw.trim();
  if (!v || v.startsWith('%') || v.includes('{{{')) return null;
  // Strip inline comments
  v = v.replace(/\s+#.*$/, '').replace(/\s+\/\/.*$/, '').trim();
  if (!v || /[\s/\\,;@]/.test(v)) return null;
  const exclude = v.startsWith('-');
  let body = exclude ? v.slice(1) : v;
  if (!body) return null;

  let portSuffix = '';
  if (body.startsWith('[')) {
    const end = body.indexOf(']');
    if (end < 0) return null;
    const after = body.slice(end + 1);
    if (after) {
      if (!after.startsWith(':')) return null;
      const p = Number(after.slice(1));
      if (!Number.isInteger(p) || p < 0 || p > 65535) return null;
      portSuffix = `:${p}`;
    }
    body = body.slice(0, end + 1);
  } else if ((body.match(/:/g) || []).length === 1) {
    const [h, pStr] = body.split(':');
    if (!pStr || !/^\d+$/.test(pStr)) return null;
    const p = Number(pStr);
    if (p < 0 || p > 65535) return null;
    body = h;
    portSuffix = `:${p}`;
  } else if (body.includes(':')) {
    return null;
  }

  if (/[[\]]/.test(body) && !body.startsWith('[')) return null;
  const lower = body.toLowerCase();
  if (['<ip-address>', '<ipv4-address>', '<ipv6-address>', '<simple-hostname>'].includes(lower)) {
    return `${exclude ? '-' : ''}${lower}${portSuffix}`;
  }
  // Check valid ASCII hostname with * and ? wildcards — mirrors B-box validHost()
  const testHost = lower.replace(/[*?]/g, 'a');
  if (!testHost || testHost.length > 253) return null;
  const labels = testHost.split('.');
  for (const label of labels) {
    if (
      !label ||
      label.length > 63 ||
      label.startsWith('-') ||
      label.endsWith('-') ||
      !/^[a-z0-9-]+$/.test(label)
    ) {
      return null;
    }
  }
  return `${exclude ? '-' : ''}${lower}${portSuffix}`;
}

function normalizeCron(expr) {
  if (!expr || expr.includes('{{{')) return null;
  const trimmed = expr.trim();
  if (/[@=?]/.test(trimmed)) return null;
  const fields = trimmed.split(/\s+/);
  if (fields.length < 5 || fields.length > 6) return null;
  for (const f of fields) {
    if (f.startsWith(',') || f.endsWith(',') || f.includes(',,')) return null;
    if (!/^[0-9*,/-]+$/.test(f)) return null;
  }
  return fields.join(' ');
}

function isValidIPv4(s) {
  const parts = s.split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => /^\d+$/.test(p) && Number(p) >= 0 && Number(p) <= 255);
}

function isValidIPv6(s) {
  return s.includes(':') && /^[0-9a-fA-F:]+$/.test(s);
}

function isValidCIDR(s, v6 = false) {
  const [ip, prefix] = s.split('/');
  if (!ip || !prefix || !/^\d+$/.test(prefix)) return false;
  const n = Number(prefix);
  if (v6) return isValidIPv6(ip) && n >= 0 && n <= 128;
  return isValidIPv4(ip) && n >= 0 && n <= 32;
}

function isValidHeaderName(name) {
  return /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/.test(name) && !PROTECTED_HEADERS.has(name.toLowerCase());
}

function isValidURLTemplate(tpl, action) {
  if (!tpl || /[\s\r\n]/.test(tpl)) return false;
  if (/\{\{\{(?!GATEWAY_ADDRESS\}\}\})[^}]+\}\}\}/.test(tpl)) return false;
  if (action === 'header' && /^ws:\/\//i.test(tpl)) return true;
  return /^https?:\/\//i.test(tpl);
}

export function convertSgmoduleToBbmd(rawText, meta = {}) {
  const text = rawText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');

  // Parse metadata headers first
  const headers = {};
  for (const line of text.split('\n')) {
    const s = line.trim();
    if (!s.startsWith('#!')) continue;
    const m = s.match(/^#!([a-zA-Z0-9_-]+)\s*=\s*(.*)$/);
    if (m) {
      headers[m[1].toLowerCase()] = m[2].trim();
    }
  }

  const argDefaults = headers.arguments ? parseArgumentsHeader(headers.arguments) : {};
  const expandedText = substituteArguments(text, argDefaults);

  const baseRawUrl =
    meta.upstreamRawUrl ||
    (meta.repo && meta.branch && meta.path
      ? `https://raw.githubusercontent.com/${meta.repo}/${meta.branch}/${meta.path}`
      : headers['raw-url'] || '');

  const slug = meta.slug || 'module';
  const name = cleanText(meta.name || headers.name || slug, slug);
  const description = cleanText(meta.description || headers.desc || '', '');

  const dnsServers = [];
  const dnsRules = [];
  const rejectDomains = new Set();
  const rejectDomainSuffixes = new Set();
  const rejectDomainKeywords = new Set();
  const rejectIpCidrs = new Set();
  const routeRules = [];
  const mitmHosts = [];
  const mitmSeen = new Set();
  const urlRewrite = [];
  const headerRewrite = [];
  const mapLocal = [];
  const scriptsHttp = [];
  const scriptsCron = [];
  const scriptsEvent = [];
  const scriptsGeneric = [];
  const rawPanels = [];

  let skippedLines = 0;
  let currentSection = null;

  for (const rawLine of expandedText.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith(';') || line.startsWith('//')) continue;

    const secMatch = line.match(/^\[([^\]]+)\]$/);
    if (secMatch) {
      currentSection = secMatch[1].trim().toLowerCase();
      continue;
    }

    if (!currentSection) continue;

    // 1. [MITM]
    if (currentSection === 'mitm') {
      const m = line.match(/^hostname\s*=\s*(.*)$/i);
      if (!m) continue;
      let rhs = m[1].trim();
      rhs = rhs.replace(/^%(?:APPEND|INSERT)%\s*/i, '');
      for (const token of rhs.split(/[\s,]+/)) {
        const host = normalizeMitmHost(token);
        if (host && !mitmSeen.has(host)) {
          mitmSeen.add(host);
          mitmHosts.push(host);
        }
      }
      continue;
    }

    // 1b. [General] -> extract native dns.servers from doh-server / encrypted-dns-server / dns-server
    if (currentSection === 'general') {
      const m = line.match(/^(?:doh-server|encrypted-dns-server|dns-server)\s*=\s*(.*)$/i);
      if (m) {
        const rhs = m[1].replace(/^%(?:APPEND|INSERT)%\s*/i, '').trim();
        for (const rawTok of rhs.split(/[\s,]+/)) {
          const tok = rawTok.trim();
          if (!tok || tok === 'system' || tok.includes('{{{')) continue;
          if (/^https:\/\//i.test(tok) && isValidHttpUrl(tok)) {
            const u = new URL(tok);
            dnsServers.push({
              tag: `bbox-${slug.replace(/[^a-z0-9_-]/gi, '-').slice(0, 40)}-dns-${dnsServers.length + 1}`,
              type: 'https',
              server: u.hostname,
              ...(u.port ? { server_port: Number(u.port) } : {}),
              ...(u.pathname && u.pathname !== '/' ? { path: u.pathname } : {}),
            });
          } else if (isValidIPv4(tok)) {
            dnsServers.push({
              tag: `bbox-${slug.replace(/[^a-z0-9_-]/gi, '-').slice(0, 40)}-dns-${dnsServers.length + 1}`,
              type: 'udp',
              server: tok,
            });
          }
        }
      }
      continue;
    }

    // 2. [Host]
    if (currentSection === 'host') {
      const cleaned = line.replace(/\s+\/\/.*$/, '').replace(/\s+#.*$/, '').trim();
      const eq = cleaned.indexOf('=');
      if (eq <= 0) {
        skippedLines++;
        continue;
      }
      const host = cleaned.slice(0, eq).trim().toLowerCase();
      const targetRaw = cleaned.slice(eq + 1).trim();
      if (!host || host.includes('*') || host.includes('{{{') || !/^[a-z0-9.-]+$/.test(host)) {
        skippedLines++;
        continue;
      }
      const targets = targetRaw.split(/[\s,]+/).map((x) => x.trim()).filter(Boolean);
      const v4 = targets.filter(isValidIPv4);
      const v6 = targets.filter(isValidIPv6);
      if (v4.length) {
        dnsRules.push({
          domain: host,
          query_type: 'A',
          action: 'predefined',
          answer: v4.map((ip) => `${host}. 60 IN A ${ip}`),
        });
      }
      if (v6.length) {
        dnsRules.push({
          domain: host,
          query_type: 'AAAA',
          action: 'predefined',
          answer: v6.map((ip) => `${host}. 60 IN AAAA ${ip}`),
        });
      }
      if (!v4.length && !v6.length) skippedLines++;
      continue;
    }

    // 3. [Rule]
    if (currentSection === 'rule') {
      const cleaned = line.replace(/\s+#.*$/, '').replace(/\s+\/\/.*$/, '').trim();
      if (!cleaned || cleaned.includes('{{{')) {
        skippedLines++;
        continue;
      }
      // Handle AND,((...)),REJECT
      if (/^AND,/i.test(cleaned)) {
        const lastComma = cleaned.lastIndexOf(',');
        const policy = lastComma > 0 ? cleaned.slice(lastComma + 1).trim().toUpperCase() : '';
        if (policy.startsWith('REJECT')) {
          const inner = cleaned.slice(4, lastComma).trim();
          const ruleObj = { action: 'reject' };
          const domains = [];
          const suffixes = [];
          const keywords = [];
          const cidrs = [];
          let validAnd = true;
          const subMatches = [...inner.matchAll(/\(([^()]+)\)/g)];
          if (subMatches.length === 0) validAnd = false;
          for (const sm of subMatches) {
            const segs = sm[1].split(',').map((x) => x.trim());
            const kind = segs[0]?.toUpperCase();
            const val = segs[1];
            if (!val) {
              validAnd = false;
              break;
            }
            if (kind === 'DOMAIN') domains.push(val.toLowerCase());
            else if (kind === 'DOMAIN-SUFFIX') suffixes.push(val.toLowerCase());
            else if (kind === 'DOMAIN-KEYWORD') keywords.push(val.toLowerCase());
            else if (kind === 'IP-CIDR' && isValidCIDR(val, false)) cidrs.push(val);
            else if (kind === 'IP-CIDR6' && isValidCIDR(val, true)) cidrs.push(val);
            else if (kind === 'PROTOCOL' && (val.toUpperCase() === 'UDP' || val.toUpperCase() === 'TCP')) {
              ruleObj.network = val.toLowerCase();
            } else if (kind === 'DEST-PORT' && /^\d+$/.test(val)) {
              ruleObj.port = Number(val);
            } else {
              validAnd = false;
              break;
            }
          }
          if (validAnd) {
            if (domains.length) ruleObj.domain = domains.length === 1 ? domains[0] : domains;
            if (suffixes.length) ruleObj.domain_suffix = suffixes.length === 1 ? suffixes[0] : suffixes;
            if (keywords.length) ruleObj.domain_keyword = keywords.length === 1 ? keywords[0] : keywords;
            if (cidrs.length) ruleObj.ip_cidr = cidrs.length === 1 ? cidrs[0] : cidrs;
            if (Object.keys(ruleObj).length > 1) {
              routeRules.push(ruleObj);
              continue;
            }
          }
        }
        skippedLines++;
        continue;
      }

      const parts = cleaned.split(',').map((p) => p.trim());
      if (parts.length < 3) {
        skippedLines++;
        continue;
      }
      const rType = parts[0].toUpperCase();
      const rVal = parts[1];
      const policy = parts[2].toUpperCase();

      if (!policy.startsWith('REJECT')) {
        skippedLines++;
        continue;
      }

      if (rType === 'DOMAIN' && /^[a-zA-Z0-9._-]+$/.test(rVal)) {
        rejectDomains.add(rVal.toLowerCase());
      } else if (rType === 'DOMAIN-SUFFIX' && /^[a-zA-Z0-9._-]+$/.test(rVal)) {
        rejectDomainSuffixes.add(rVal.toLowerCase());
      } else if (rType === 'DOMAIN-KEYWORD' && rVal.length > 0) {
        rejectDomainKeywords.add(rVal.toLowerCase());
      } else if (rType === 'IP-CIDR' && isValidCIDR(rVal, false)) {
        rejectIpCidrs.add(rVal);
      } else if (rType === 'IP-CIDR6' && isValidCIDR(rVal, true)) {
        rejectIpCidrs.add(rVal);
      } else if (rType === 'URL-REGEX' && isValidRegex(rVal)) {
        const act =
          policy === 'REJECT-200'
            ? 'reject-200'
            : policy === 'REJECT-DICT'
              ? 'reject-dict'
              : policy === 'REJECT-TINYGIF' || policy === 'REJECT-IMG'
                ? 'reject-tinygif'
                : 'reject';
        urlRewrite.push({ pattern: rVal, action: act });
      } else if (rType === 'PROCESS-NAME' && rVal) {
        routeRules.push({ process_name: rVal, action: 'reject' });
      } else {
        skippedLines++;
      }
      continue;
    }

    // 4. [URL Rewrite]
    if (currentSection === 'url rewrite') {
      const tokens = parseSpaceKeyValues(line);
      if (tokens.length < 2) {
        skippedLines++;
        continue;
      }
      const pattern = tokens[0];
      if (!isValidRegex(pattern)) {
        skippedLines++;
        continue;
      }
      const last = tokens[tokens.length - 1].toLowerCase();
      const rejectMap = {
        reject: 'reject',
        'reject-200': 'reject-200',
        'reject-dict': 'reject-dict',
        'reject-tinygif': 'reject-tinygif',
        'reject-img': 'reject-tinygif',
        'reject-no-drop': 'reject',
        'reject-drop': 'reject',
      };
      if (last in rejectMap) {
        urlRewrite.push({ pattern, action: rejectMap[last] });
      } else if ((last === '302' || last === '307' || last === 'header') && tokens.length >= 3) {
        const replacement = tokens[1];
        if (isValidURLTemplate(replacement, last)) {
          urlRewrite.push({ pattern, action: last, replacement });
        } else {
          skippedLines++;
        }
      } else {
        skippedLines++;
      }
      continue;
    }

    // 5. [Header Rewrite]
    if (currentSection === 'header rewrite') {
      const tokens = parseSpaceKeyValues(line);
      if (tokens.length < 3) {
        skippedLines++;
        continue;
      }
      let idx = 0;
      let phase = 'request';
      const firstLow = tokens[0].toLowerCase();
      if (firstLow === 'http-request' || firstLow === 'http-response') {
        phase = firstLow === 'http-response' ? 'response' : 'request';
        idx = 1;
      }
      if (tokens.length < idx + 3) {
        skippedLines++;
        continue;
      }
      const pattern = fixSurgeHostRegex(tokens[idx]);
      const opRaw = tokens[idx + 1].toLowerCase();
      const headerName = unquote(tokens[idx + 2]);
      if (!isValidRegex(pattern) || !isValidHeaderName(headerName)) {
        skippedLines++;
        continue;
      }
      const opMap = {
        'header-add': 'add',
        'header-del': 'delete',
        'header-replace': 'replace',
        'header-replace-regex': 'replace_regex',
      };
      const operation = opMap[opRaw];
      if (!operation) {
        skippedLines++;
        continue;
      }
      if (phase === 'request' && headerName.toLowerCase() === 'host' && (operation === 'add' || operation === 'delete')) {
        skippedLines++;
        continue;
      }
      const entry = { pattern, phase, operation, header: headerName };
      if (operation === 'add' || operation === 'replace') {
        entry.value = unquote(tokens.slice(idx + 3).join(' '));
      } else if (operation === 'replace_regex') {
        const regex = unquote(tokens[idx + 3] || '');
        const replacement = unquote(tokens.slice(idx + 4).join(' '));
        if (!isValidRegex(regex)) {
          skippedLines++;
          continue;
        }
        entry.regex = regex;
        entry.replacement = replacement;
      }
      headerRewrite.push(entry);
      continue;
    }

    // 6. [Map Local]
    if (currentSection === 'map local') {
      const tokens = parseSpaceKeyValues(line);
      if (tokens.length < 2) {
        skippedLines++;
        continue;
      }
      const pattern = tokens[0];
      if (!isValidRegex(pattern)) {
        skippedLines++;
        continue;
      }
      const kv = {};
      for (const tok of tokens.slice(1)) {
        const eq = tok.indexOf('=');
        if (eq > 0) {
          kv[tok.slice(0, eq).toLowerCase()] = unquote(tok.slice(eq + 1));
        }
      }
      const explicitDt = kv['data-type'] ? kv['data-type'].toLowerCase() : '';
      const rawData = kv.data ?? '';
      const dataIsUrl = /^https?:\/\/\S+$/i.test(rawData.trim()) && isValidHttpUrl(rawData.trim());
      const dtRaw = explicitDt || (dataIsUrl ? 'file' : 'text');
      const entry = { pattern };

      if (kv['status-code'] && /^\d+$/.test(kv['status-code'])) {
        const code = Number(kv['status-code']);
        if (code >= 100 && code <= 599) entry.status = code;
      }
      if (kv.header) {
        const hdrList = [];
        for (const hPart of kv.header.split('|')) {
          const c = hPart.indexOf(':');
          if (c <= 0) continue;
          const hn = hPart.slice(0, c).trim();
          const hv = hPart.slice(c + 1).trim();
          if (isValidHeaderName(hn)) hdrList.push({ name: hn, value: hv });
        }
        if (hdrList.length) entry.headers = hdrList;
      }

      if (dtRaw === 'tiny-gif') {
        entry.data_type = 'base64';
        entry.data = TINY_GIF_BASE64;
      } else if (dtRaw === 'file' || (dtRaw === 'text' && dataIsUrl)) {
        const resolved = resolveRemoteUrl(rawData, baseRawUrl);
        if (!resolved) {
          skippedLines++;
          continue;
        }
        entry.data_type = 'file';
        entry.data = resolved;
      } else if (dtRaw === 'text' || dtRaw === 'base64') {
        entry.data_type = dtRaw;
        entry.data = rawData;
      } else {
        skippedLines++;
        continue;
      }

      mapLocal.push(entry);
      continue;
    }

    // 7. [Script]
    if (currentSection === 'script') {
      const eq = line.indexOf('=');
      if (eq <= 0) {
        skippedLines++;
        continue;
      }
      const sName = line.slice(0, eq).trim();
      const kv = parseKeyValueList(line.slice(eq + 1));
      const sType = (kv.type || '').toLowerCase();
      const scriptUrl = resolveRemoteUrl(kv['script-path'], baseRawUrl);
      if (!scriptUrl) {
        skippedLines++;
        continue;
      }

      const common = {};
      if (sName) common.name = sName;
      common.script_path = scriptUrl;
      if (kv['script-update-interval'] && /^\d+$/.test(kv['script-update-interval'])) {
        const iv = Number(kv['script-update-interval']);
        if (iv >= 0) common.script_update_interval = iv;
      }
      if (kv.timeout && /^\d+(\.\d+)?$/.test(kv.timeout)) {
        const ms = Math.round(Number(kv.timeout) * 1000);
        if (ms > 0) common.timeout_ms = ms;
      }
      if (kv.argument !== undefined && kv.argument !== '') {
        common.argument = kv.argument;
      }
      if (kv.debug === 'true' || kv.debug === '1') {
        common.debug = true;
      }

      if (sType === 'http-request' || sType === 'http-response') {
        const pattern = kv.pattern;
        if (!isValidRegex(pattern)) {
          skippedLines++;
          continue;
        }
        const entry = {
          ...common,
          pattern,
          phase: sType === 'http-response' ? 'response' : 'request',
        };
        if (kv['requires-body'] === 'true' || kv['requires-body'] === '1') {
          entry.requires_body = true;
        }
        if (kv['binary-body-mode'] === 'true' || kv['binary-body-mode'] === '1') {
          entry.binary_body = true;
        }
        if (kv['max-size'] && /^-?\d+$/.test(kv['max-size'])) {
          const sz = Number(kv['max-size']);
          if (sz > 0 || sz === -1) entry.max_body_bytes = sz;
        }
        scriptsHttp.push(entry);
      } else if (sType === 'cron') {
        const cronExpr = normalizeCron(kv.cronexp);
        if (!cronExpr) {
          skippedLines++;
          continue;
        }
        scriptsCron.push({ ...common, cron: cronExpr });
      } else if (sType === 'event') {
        const evRaw = (kv['event-name'] || '').toLowerCase();
        const evMap = {
          'network-change': 'network-changed',
          'network-changed': 'network-changed',
          'engine-started': 'engine-started',
          'profile-reloaded': 'profile-reloaded',
        };
        const event = evMap[evRaw];
        if (!event) {
          skippedLines++;
          continue;
        }
        scriptsEvent.push({ ...common, event });
      } else if (sType === 'generic') {
        scriptsGeneric.push(common);
      } else {
        skippedLines++;
      }
      continue;
    }

    // 8. [Panel]
    if (currentSection === 'panel') {
      const eq = line.indexOf('=');
      if (eq <= 0) {
        skippedLines++;
        continue;
      }
      const pName = line.slice(0, eq).trim();
      if (!pName) continue;
      const kv = parseKeyValueList(line.slice(eq + 1));
      rawPanels.push({ name: pName, kv });
      continue;
    }
  }

  // Deduplicate generic script names so panel bindings are unambiguous
  const genericNames = new Set();
  for (const g of scriptsGeneric) {
    if (!g.name) continue;
    let candidate = g.name;
    let n = 2;
    while (genericNames.has(candidate)) candidate = `${g.name}-${n++}`;
    g.name = candidate;
    genericNames.add(candidate);
  }

  // Build validated panels
  const panels = [];
  const seenPanels = new Set();
  for (const rp of rawPanels) {
    let pName = rp.name;
    let n = 2;
    while (seenPanels.has(pName)) pName = `${rp.name}-${n++}`;
    seenPanels.add(pName);

    const panel = { name: pName };
    if (rp.kv.title) panel.title = rp.kv.title;
    if (rp.kv.content) panel.content = rp.kv.content;
    if (rp.kv.style && VALID_PANEL_STYLES.has(rp.kv.style.toLowerCase())) {
      panel.style = rp.kv.style.toLowerCase();
    }
    const bound = rp.kv['script-name'];
    if (bound && genericNames.has(bound)) {
      panel.script = bound;
      if (rp.kv['update-interval'] && /^\d+$/.test(rp.kv['update-interval'])) {
        const iv = Number(rp.kv['update-interval']);
        if (iv > 0 && iv <= 2147483647) panel.update_interval = iv;
      }
    }
    if (!panel.title && !panel.content && !panel.script) {
      skippedLines++;
      continue;
    }
    panels.push(panel);
  }

  // Assemble B-box .bbmd v1 document
  const doc = {
    format: 'b-box-module',
    version: 1,
    name,
    description,
  };

  if (dnsServers.length > 0 || dnsRules.length > 0) {
    doc.dns = {};
    if (dnsServers.length > 0) doc.dns.servers = dnsServers;
    if (dnsRules.length > 0) doc.dns.rules = dnsRules;
  }

  const inlineRejectRule = {};
  if (rejectDomains.size) inlineRejectRule.domain = [...rejectDomains];
  if (rejectDomainSuffixes.size) inlineRejectRule.domain_suffix = [...rejectDomainSuffixes];
  if (rejectDomainKeywords.size) inlineRejectRule.domain_keyword = [...rejectDomainKeywords];
  if (rejectIpCidrs.size) inlineRejectRule.ip_cidr = [...rejectIpCidrs];

  const routeRuleSets = [];
  const finalRouteRules = [];
  if (Object.keys(inlineRejectRule).length > 0) {
    const rsTag = `bbox-${slug.replace(/[^a-z0-9_-]/gi, '-').slice(0, 48)}-reject`;
    routeRuleSets.push({
      type: 'inline',
      tag: rsTag,
      rules: [inlineRejectRule],
    });
    finalRouteRules.push({ rule_set: rsTag, action: 'reject' });
  }
  finalRouteRules.push(...routeRules);

  if (routeRuleSets.length || finalRouteRules.length) {
    doc.route = {};
    if (routeRuleSets.length) doc.route.rule_set = routeRuleSets;
    if (finalRouteRules.length) doc.route.rules = finalRouteRules;
  }

  if (mitmHosts.length) {
    doc.mitm = { hosts: mitmHosts };
  }

  if (urlRewrite.length || headerRewrite.length || mapLocal.length) {
    doc.http_rewrite = {};
    if (urlRewrite.length) doc.http_rewrite.url_rewrite = urlRewrite;
    if (headerRewrite.length) doc.http_rewrite.header_rewrite = headerRewrite;
    if (mapLocal.length) doc.http_rewrite.map_local = mapLocal;
  }

  if (scriptsHttp.length || scriptsCron.length || scriptsEvent.length || scriptsGeneric.length) {
    doc.scripts = {};
    if (scriptsHttp.length) doc.scripts.http = scriptsHttp;
    if (scriptsCron.length) doc.scripts.cron = scriptsCron;
    if (scriptsEvent.length) doc.scripts.event = scriptsEvent;
    if (scriptsGeneric.length) doc.scripts.generic = scriptsGeneric;
  }

  if (panels.length) {
    doc.panels = panels;
  }

  const json = JSON.stringify(doc, null, 2) + '\n';
  const validation = validateBbmd(json);
  return { doc, json, validation, skippedLines };
}

async function main() {
  const upDir = DEFAULT_UPSTREAM;
  console.log(`[import-upstream] Reading from ${upDir}`);

  const catalogue = JSON.parse(await readFile(path.join(upDir, 'state/catalogue.json'), 'utf8'));
  const catMapRaw = JSON.parse(await readFile(path.join(upDir, 'state/categories.json'), 'utf8'));
  const enrichMap = JSON.parse(await readFile(path.join(upDir, 'state/enrich.json'), 'utf8'));
  const healthMap = JSON.parse(await readFile(path.join(upDir, 'state/health.json'), 'utf8'));
  const historyMap = JSON.parse(await readFile(path.join(upDir, 'state/history.json'), 'utf8'));
  const avatars = JSON.parse(await readFile(path.join(upDir, 'state/avatars.json'), 'utf8'));

  // Preserve official B-box native example module
  const existingExample = await readFile(
    path.join(ROOT, 'content/modules/bbox-native-example.bbmd'),
    'utf8',
  );
  const existingRegistry = JSON.parse(
    await readFile(path.join(ROOT, 'content/registry.json'), 'utf8'),
  );

  const modulesDir = path.join(ROOT, 'content/modules');
  await rm(modulesDir, { recursive: true, force: true });
  await mkdir(modulesDir, { recursive: true });
  await writeFile(path.join(modulesDir, 'bbox-native-example.bbmd'), existingExample, 'utf8');

  const registryModules = [
    {
      id: 'mod-bbox-native-example',
      slug: 'bbox-native-example',
      file: 'bbox-native-example.bbmd',
      author: 'giturass',
      repositoryUrl: 'https://github.com/giturass/B-box',
      categorySlug: 'network',
      tags: ['official', 'example', 'map-local', 'panel', 'dns'],
      version: '1.0.0',
      updatedAt: '2026-12-17T08:00:00Z',
      isFeatured: true,
      health: 'ok',
      versions: [
        {
          version: '1.0.0',
          releasedAt: '2026-12-17T08:00:00Z',
          kind: 'added',
          changelog: 'B-box 官方 .bbmd 原生示例模块：包含 DNS 预定义解析、内联规则集、Map Local 资源与信息面板。',
        },
      ],
    },
  ];

  const entries = Object.values(catalogue);
  let convertedCount = 0;
  let appleSkipped = 0;
  let emptySkipped = 0;
  let invalidSkipped = 0;
  let missingRaw = 0;
  const invalidReasons = [];

  for (const entry of entries) {
    const slug = entry.slug;
    if (!slug || slug === 'bbox-native-example') continue;

    const rawCat = catMapRaw[slug] || entry.category || 'network';
    if (isAppleOnlyModule(slug, rawCat, entry.name || '', entry.description || '')) {
      appleSkipped++;
      continue;
    }

    const sgPath = path.join(upDir, 'raw', `${slug}.sgmodule`);
    let sgText;
    try {
      sgText = await readFile(sgPath, 'utf8');
    } catch {
      missingRaw++;
      continue;
    }

    const res = convertSgmoduleToBbmd(sgText, {
      slug,
      name: entry.name,
      description: entry.description,
      repo: entry.repo,
      branch: entry.branch,
      path: entry.path,
    });

    if (!res.validation.valid) {
      invalidSkipped++;
      if (invalidReasons.length < 15) {
        invalidReasons.push(`${slug}: ${res.validation.errors.join('; ')}`);
      }
      continue;
    }
    if (res.validation.totalEntries === 0) {
      emptySkipped++;
      continue;
    }

    const fileName = `${slug}.bbmd`;
    await writeFile(path.join(modulesDir, fileName), res.json, 'utf8');

    const mappedCat = UPSTREAM_CAT_MAP[rawCat] || 'network';
    const enrich = enrichMap[slug] || {};
    const health = healthMap[slug] || {};
    const hist = Array.isArray(historyMap[slug]) ? historyMap[slug] : [];

    const versions = hist.slice(0, 8).map((h) => ({
      version: h.version || h.change?.version || entry.version || '1.0.0',
      fromVersion: h.change?.fromVersion || undefined,
      releasedAt: h.at || entry.updatedAt || '2026-12-17T00:00:00Z',
      kind: h.change?.kind || h.type || 'content',
      changelog: cleanText(
        h.note || h.change?.note || (h.type === 'added' ? '首次收录' : '模块内容更新'),
        '模块内容更新',
      ),
      sections: h.change?.sections || undefined,
    }));
    if (versions.length === 0) {
      versions.push({
        version: entry.version || '1.0.0',
        releasedAt: entry.updatedAt || '2026-12-17T00:00:00Z',
        kind: 'added',
        changelog: cleanText(enrich.summary || entry.description || '', '首次收录'),
      });
    }

    const tags = Array.isArray(enrich.tags)
      ? enrich.tags
          .filter((t) => Boolean(t) && !/surge|sgmodule|apple|ios|safari|siri/i.test(t))
          .slice(0, 6)
      : [];
    const repoUrl = entry.repo ? `https://github.com/${entry.repo}` : undefined;

    registryModules.push({
      id: `mod-${slug}`,
      slug,
      file: fileName,
      author: entry.author || (entry.repo ? entry.repo.split('/')[0] : 'community'),
      repositoryUrl: repoUrl,
      categorySlug: mappedCat,
      tags,
      version: entry.version || '1.0.0',
      updatedAt: entry.updatedAt || '2026-12-17T00:00:00Z',
      isFeatured: false,
      health: health.status === 'broken' ? 'broken' : 'ok',
      healthReason: health.status === 'broken' ? health.reason || 'partial' : undefined,
      versions,
    });
    convertedCount++;
  }

  // Mark top recent healthy popular modules as featured
  let featuredCount = 1; // bbox-native-example
  for (const m of registryModules) {
    if (featuredCount >= 9) break;
    if (m.slug !== 'bbox-native-example' && m.health === 'ok' && m.tags.length > 0) {
      m.isFeatured = true;
      featuredCount++;
    }
  }

  const nextRegistry = {
    categories: CATEGORY_DEFS,
    modules: registryModules,
    rulesets: existingRegistry.rulesets.filter((r) => !/apple/i.test(r.tag + r.name + r.category)),
    rulesetUpdates: existingRegistry.rulesetUpdates,
    announcements: [
      {
        id: 'ann-full-catalog',
        title: `已收录 ${registryModules.length} 个 B-box 原生 .bbmd 模块`,
        body: `全部模块均已通过 B-box v1 JSON 校验，支持在 B-box「配置 → 编辑 → 模块 → 通过URL导入」中直接导入或合并为合集使用。`,
        publishedAt: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
        isPinned: true,
      },
    ],
    avatars,
  };

  await writeFile(
    path.join(ROOT, 'content/registry.json'),
    JSON.stringify(nextRegistry, null, 2) + '\n',
    'utf8',
  );

  console.log(
    `[import-upstream] Done! Total upstream=${entries.length}, converted=${convertedCount} (+1 official = ${registryModules.length}), appleSkipped=${appleSkipped}, emptySkipped=${emptySkipped}, invalidSkipped=${invalidSkipped}, missingRaw=${missingRaw}`,
  );
  if (invalidReasons.length) {
    console.log('[import-upstream] Sample invalid reasons:\n  ' + invalidReasons.join('\n  '));
  }
}

main().catch((err) => {
  console.error('[import-upstream] FAILED:', err);
  process.exit(1);
});
