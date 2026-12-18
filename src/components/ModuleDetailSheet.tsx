import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Layers,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { BbmdPanelStyle, ModuleDetail } from '../../shared/types';
import { api } from '../lib/api';
import {
  cn,
  copyToClipboard,
  downloadTextFile,
  formatDate,
  formatRelativeTime,
  toAbsoluteUrl,
} from '../lib/utils';
import { useI18n } from '../i18n';
import { toast } from './ToastHost';
import { AuthorAvatar, Badge, FavoriteButton, VersionBadge } from './Ui';

const PANEL_TONE: Record<BbmdPanelStyle | 'default', string> = {
  good: 'border-[var(--line-ok-26)] bg-[var(--tint-ok-14)] text-ok',
  info: 'border-[var(--line-accent-28)] bg-[var(--tint-accent-12)] text-accent-soft',
  alert: 'border-[var(--line-warn-35)] bg-[var(--tint-warn-08)] text-warn',
  error: 'border-[var(--line-danger-35)] bg-[var(--tint-danger-08)] text-danger',
  default: 'border-line bg-inset text-muted',
};

export function ModuleDetailSheet({ slug, onClose }: { slug: string; onClose: () => void }) {
  const { t } = useI18n();
  const [detail, setDetail] = useState<ModuleDetail | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const [tab, setTab] = useState<'overview' | 'raw' | 'versions'>('overview');

  useEffect(() => {
    let cancelled = false;
    setDetail(null);
    setError(null);
    setTab('overview');
    api
      .getModuleDetail(slug)
      .then((d) => {
        if (!cancelled) {
          setDetail(d);
          const initial: Record<string, boolean> = {};
          d.sections.slice(0, 2).forEach((s) => {
            initial[s.key] = true;
          });
          setOpenSections(initial);
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e : new Error(String(e)));
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const doCopy = async (key: string, text: string, label: string, sub?: string) => {
    const ok = await copyToClipboard(text);
    if (!ok) {
      toast.show(t('复制失败'), t('剪贴板不可用，请手动复制'), 'danger');
      return;
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
    toast.show(label, sub, 'success');
  };

  const absUrl = detail ? toAbsoluteUrl(detail.rawUrl) : '';
  const shareUrl = detail ? toAbsoluteUrl(`/modules/${detail.slug}`) : '';
  const lineCount = detail ? detail.rawJson.split('\n').length : 0;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-[var(--color-scrim)] backdrop-blur-[6px] sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="flex max-h-[90svh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[var(--radius-2xl)] border border-line bg-surface shadow-[var(--shadow-raised)] sm:rounded-[var(--radius-2xl)]"
        style={{ animation: 'enter-up 180ms var(--ease-out-soft) both' }}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 border-b border-line bg-raised/70 px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            {detail && <AuthorAvatar owner={detail.author} size={32} />}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {detail && <span className="eyebrow">{t(detail.category.name)}</span>}
                {detail && <VersionBadge version={detail.version} />}
                <Badge tone="success" mono>
                  <ShieldCheck className="size-3" />
                  b-box-module · v1
                </Badge>
              </div>
              <h2 className="mt-0.5 truncate text-[16px] font-semibold text-fg sm:text-[18px]">
                {detail?.name ?? slug}
              </h2>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {detail && (
              <>
                <FavoriteButton moduleId={detail.id} moduleName={detail.name} compact />
                <button
                  type="button"
                  onClick={() => doCopy('share', shareUrl, t('已复制分享链接'))}
                  aria-label={t('分享链接')}
                  title={t('分享链接')}
                  className="inline-flex size-8 items-center justify-center rounded-full border border-line bg-raised text-muted hover:border-line-strong hover:text-fg"
                >
                  {copiedKey === 'share' ? (
                    <Check className="size-3.5 text-ok" />
                  ) : (
                    <Share2 className="size-3.5" />
                  )}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t('关闭')}
              className="inline-flex size-8 items-center justify-center rounded-full border border-line bg-raised text-muted hover:border-line-strong hover:text-fg"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {error ? (
            <div className="rounded-[var(--radius-md)] border border-[var(--line-danger-35)] bg-[var(--tint-danger-08)] p-6 text-center text-[13px] text-danger">
              {error.message}
            </div>
          ) : !detail ? (
            <div className="space-y-3 py-8">
              <div className="h-4 w-2/3 animate-pulse rounded bg-raised" />
              <div className="h-24 w-full animate-pulse rounded-[var(--radius-md)] bg-raised" />
              <div className="h-40 w-full animate-pulse rounded-[var(--radius-md)] bg-raised" />
            </div>
          ) : (
            <div className="space-y-5">
              <p className="text-[13.5px] leading-relaxed text-muted">{detail.description}</p>

              {/* Direct B-box .bbmd Import Card */}
              <div className="rounded-[var(--radius-lg)] border border-line bg-raised p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11.5px] font-medium text-fg">
                    B-box <code>.bbmd</code> URL 导入地址
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        doCopy(
                          'url',
                          absUrl,
                          t('已复制导入链接'),
                          t('在 B-box「配置 → 编辑 → 模块 → 通过URL导入」中粘贴即可'),
                        )
                      }
                      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-fg px-3 text-[11.5px] font-semibold text-canvas hover:opacity-90"
                    >
                      {copiedKey === 'url' ? (
                        <Check className="size-3 text-ok" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                      {copiedKey === 'url' ? t('已复制') : t('复制导入链接')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        downloadTextFile(`${detail.slug}.bbmd`, detail.rawJson);
                        toast.show(t('下载 .bbmd'), `${detail.slug}.bbmd`, 'success');
                      }}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[11.5px] font-medium text-muted hover:border-line-strong hover:text-fg"
                    >
                      <Download className="size-3" />
                      {t('下载 .bbmd')}
                    </button>
                    <Link
                      to={`/collection?ids=${encodeURIComponent(detail.slug)}`}
                      onClick={onClose}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[11.5px] font-medium text-muted hover:border-line-strong hover:text-fg"
                    >
                      <Layers className="size-3" />
                      {t('合集')}
                    </Link>
                  </div>
                </div>

                <div className="mt-2.5 overflow-x-auto rounded-[var(--radius-sm)] border border-line bg-inset px-3 py-2 font-mono text-[11.5px] text-accent-soft">
                  {absUrl}
                </div>

                <p className="mt-2 text-[11.5px] text-faint">
                  导入路径：B-box → <strong>配置 → 编辑 → 模块</strong>（位于「脚本」下方）→ 右上角添加 → <strong>通过URL导入</strong>（或下载后选择<strong>通过文件导入</strong>）。
                </p>

                {detail.hasScripts && (
                  <div className="mt-2.5 flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--line-warn-35)] bg-[var(--tint-warn-08)] px-3 py-2 text-[11.5px] text-warn">
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                    <span>
                      该模块包含脚本：B-box 安装新脚本模块时默认保持关闭状态，请在审阅 JSON 源码并确认信任后再手动启用（同时需在配置中开启对应脚本/MITM 总开关）。
                    </span>
                  </div>
                )}
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-1 border-b border-line pb-2">
                {(
                  [
                    ['overview', `${t('技术清单')} (${detail.sections.length})`],
                    ['raw', `${t('原始JSON')} (${lineCount})`],
                    ['versions', `${t('版本记录')} (${detail.versions.length})`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTab(key)}
                    className={cn(
                      'rounded-[var(--radius-sm)] px-3 py-1.5 text-[12.5px] font-medium transition-colors',
                      tab === key
                        ? 'bg-raised text-fg border border-line-strong'
                        : 'text-muted hover:bg-raised/60 hover:text-fg',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Overview tab */}
              {tab === 'overview' && (
                <div className="space-y-4">
                  {/* Panels preview if present */}
                  {detail.panels.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-faint">
                        {t('信息面板')} ({detail.panels.length})
                      </h3>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {detail.panels.map((panel) => (
                          <div
                            key={panel.name}
                            className="rounded-[var(--radius-md)] border border-line bg-raised p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[13px] font-semibold text-fg">
                                {panel.title || panel.name}
                              </span>
                              <span
                                className={cn(
                                  'rounded-full border px-2 py-0.5 font-mono text-[10px]',
                                  PANEL_TONE[panel.style ?? 'default'],
                                )}
                              >
                                {panel.style || 'info'}
                              </span>
                            </div>
                            {panel.content && (
                              <p className="mt-1.5 whitespace-pre-line text-[12px] text-muted">
                                {panel.content}
                              </p>
                            )}
                            <p className="mt-2 font-mono text-[10.5px] text-faint">
                              {panel.script ? `script: ${panel.script}` : 'static panel'}
                              {panel.update_interval ? ` · interval: ${panel.update_interval}s` : ''}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Sections accordion */}
                  <div className="space-y-2">
                    {detail.sections.map((sec) => {
                      const isOpen = Boolean(openSections[sec.key]);
                      return (
                        <div
                          key={sec.key}
                          className="overflow-hidden rounded-[var(--radius-md)] border border-line bg-raised"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setOpenSections((prev) => ({ ...prev, [sec.key]: !prev[sec.key] }))
                            }
                            className="flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-raised-hover"
                          >
                            <span className="flex items-center gap-2 text-[13px] font-medium text-fg">
                              {isOpen ? (
                                <ChevronDown className="size-3.5 text-faint" />
                              ) : (
                                <ChevronRight className="size-3.5 text-faint" />
                              )}
                              {t(sec.label)}
                            </span>
                            <Badge mono tone="outline">
                              {sec.items.length}
                            </Badge>
                          </button>
                          {isOpen && (
                            <div className="border-t border-line bg-inset p-3">
                              <ul className="space-y-1.5 font-mono text-[11.5px] text-muted">
                                {sec.items.map((item, idx) => (
                                  <li
                                    key={idx}
                                    className="break-all rounded-[var(--radius-xs)] border border-line/60 bg-surface/60 px-2.5 py-1.5"
                                  >
                                    {item}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Metadata */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-line bg-raised/50 px-4 py-3 text-[12px] text-faint">
                    <span>
                      作者：<strong className="text-fg">{detail.author}</strong> · 更新于{' '}
                      {formatDate(detail.updatedAt)} ({formatRelativeTime(detail.updatedAt)})
                    </span>
                    {detail.repositoryUrl && (
                      <a
                        href={detail.repositoryUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1 text-accent-soft hover:underline"
                      >
                        GitHub
                        <ExternalLink className="size-3" />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Raw JSON tab */}
              {tab === 'raw' && (
                <div className="overflow-hidden rounded-[var(--radius-md)] border border-line bg-inset">
                  <div className="flex items-center justify-between border-b border-line bg-raised px-3.5 py-2 text-[11.5px]">
                    <span className="font-mono text-faint">
                      {detail.slug}.bbmd · {lineCount} lines
                    </span>
                    <button
                      type="button"
                      onClick={() => doCopy('raw', detail.rawJson, t('已复制'))}
                      className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] border border-line bg-surface px-2.5 py-1 text-[11px] text-muted hover:text-fg"
                    >
                      {copiedKey === 'raw' ? (
                        <Check className="size-3 text-ok" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                      {copiedKey === 'raw' ? t('已复制') : 'Copy JSON'}
                    </button>
                  </div>
                  <div className="code-well max-h-[46vh] overflow-auto p-4 text-fg/90">
                    <pre>
                      <code>{detail.rawJson}</code>
                    </pre>
                  </div>
                </div>
              )}

              {/* Versions tab */}
              {tab === 'versions' && (
                <div className="space-y-3">
                  {detail.versions.map((ver, idx) => (
                    <div
                      key={ver.id}
                      className="rounded-[var(--radius-md)] border border-line bg-raised p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <VersionBadge version={ver.version} />
                          {idx === 0 && <Badge tone="accent">Current</Badge>}
                        </div>
                        <time className="font-mono text-[11px] text-faint">
                          {formatDate(ver.releasedAt)}
                        </time>
                      </div>
                      <p className="mt-2 text-[13px] leading-relaxed text-muted">{ver.changelog}</p>
                      {ver.sections && Object.keys(ver.sections).length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {Object.entries(ver.sections).map(([secKey, diff]) => (
                            <Badge key={secKey} mono tone="outline">
                              {secKey} +{diff.added} −{diff.removed}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
