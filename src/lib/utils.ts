import { currentLang } from '../i18n';

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

const dateFormatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function formatDate(input?: string | null): string {
  if (!input) return '—';
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return '—';
  const parts = dateFormatter.formatToParts(d);
  const pick = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${pick('year')}.${pick('month')}.${pick('day')}`;
}

const rtfZh = new Intl.RelativeTimeFormat('zh-CN', { numeric: 'auto' });
const rtfEn = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];

export function formatRelativeTime(input?: string | null, now = Date.now()): string {
  if (!input) return '—';
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return '—';
  const isEn = currentLang() === 'en';
  const diffSec = (d.getTime() - now) / 1000;
  const absSec = Math.abs(diffSec);
  if (absSec < 90) return isEn ? 'just now' : '刚刚';
  const rtf = isEn ? rtfEn : rtfZh;
  for (const [unit, sec] of UNITS) {
    if (absSec >= sec) return rtf.format(Math.round(diffSec / sec), unit);
  }
  return formatDate(input);
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function downloadTextFile(filename: string, content: string, mime = 'application/json; charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.hidden = true;
  try {
    document.body.append(a);
    a.click();
  } finally {
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}

export function toAbsoluteUrl(pathOrUrl: string): string {
  try {
    return new URL(pathOrUrl, window.location.origin).toString();
  } catch {
    return pathOrUrl;
  }
}

const SYNONYMS: Record<string, string[]> = {
  网飞: ['netflix'],
  奈飞: ['netflix'],
  油管: ['youtube'],
  推特: ['twitter'],
  电报: ['telegram'],
  纸飞机: ['telegram'],
  谷歌: ['google'],
  迪士尼: ['disney'],
  苹果: ['apple'],
  哔哩哔哩: ['bilibili'],
  b站: ['bilibili'],
  大模型: ['ai', 'openai'],
  人工智能: ['ai', 'openai'],
  广告: ['ad', 'adblock', 'splash'],
  开屏: ['splash', 'ad'],
  面板: ['panel'],
  脚本: ['script'],
  隐私: ['privacy', 'telemetry', 'httpdns'],
  代理: ['route', 'rule-set'],
  模拟: ['mock', 'map-local'],
};

export function expandSearchTerms(query: string): string[] {
  const tokens = query
    .toLowerCase()
    .split(/[\s,，、]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const out: string[] = [];
  const seen = new Set<string>();
  for (const token of tokens) {
    if (!seen.has(token)) {
      seen.add(token);
      out.push(token);
    }
    for (const [k, aliases] of Object.entries(SYNONYMS)) {
      if (token === k || token.includes(k)) {
        for (const alias of aliases) {
          if (!seen.has(alias)) {
            seen.add(alias);
            out.push(alias);
          }
        }
      }
    }
  }
  return out;
}

export function formatVersion(v: string): string {
  if (!v) return '';
  return /^v/i.test(v) ? `v${v.slice(1)}` : `v${v}`;
}
