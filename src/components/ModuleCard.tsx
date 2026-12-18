import { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Download,
  FileCode2,
  LayoutPanelTop,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react';
import type { ModuleItem } from '../../shared/types';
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
import { openModuleDetail } from './DetailModalStore';
import { AuthorAvatar, FavoriteButton, VersionBadge } from './Ui';

export const ModuleCard = memo(function ModuleCard({
  module,
  featured = false,
  hideTags = false,
  className,
}: {
  module: ModuleItem;
  featured?: boolean;
  hideTags?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const absUrl = toAbsoluteUrl(module.rawUrl);

  const onCopyUrl = async () => {
    const ok = await copyToClipboard(absUrl);
    if (!ok) {
      toast.show(t('复制失败'), t('剪贴板不可用，请手动复制'), 'danger');
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
    toast.show(
      t('已复制导入链接'),
      t('在 B-box「配置 → 编辑 → 模块 → 通过URL导入」中粘贴即可'),
      'success',
    );
  };

  const onDownload = async () => {
    try {
      const res = await fetch(module.rawUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      downloadTextFile(`${module.slug}.bbmd`, text);
      toast.show(t('下载 .bbmd'), `${module.slug}.bbmd`, 'success');
    } catch {
      toast.show(t('加载失败'), undefined, 'danger');
    }
  };

  const isRulesOnly = !module.hasScripts && !module.hasMitm;

  return (
    <article
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-line bg-raised card-hover card-spotlight',
        featured ? 'gap-5 p-6 sm:p-7' : 'gap-4 p-5',
        className,
      )}
    >
      {featured && (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(to_right,transparent,var(--color-accent),transparent)]"
        />
      )}

      <header className="flex items-start gap-3">
        <div className="mt-0.5 flex w-12 shrink-0 flex-col items-center gap-1">
          <AuthorAvatar
            owner={module.author}
            size={34}
            className="transition-transform duration-300 group-hover:scale-[1.04]"
          />
          <span
            className="line-clamp-1 w-full truncate text-center text-[9.5px] leading-[1.15] text-faint"
            title={module.author}
          >
            {module.author}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <span className="eyebrow">{t(module.category.name)}</span>
            <VersionBadge version={module.version} />
            {module.isFeatured && (
              <span className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--line-accent-28)] bg-[var(--tint-accent-12)] px-1.5 py-[3px] text-[10px] leading-none text-accent-soft">
                <Sparkles className="size-2.5" strokeWidth={2} />
                {t('精选')}
              </span>
            )}
            {module.health === 'broken' && (
              <span
                className="inline-flex items-center gap-1 rounded-full border border-[var(--line-danger-35)] bg-[var(--tint-danger-10)] px-1.5 py-0.5 text-[9.5px] leading-none text-danger"
                title="上游脚本链接检查存在异常，使用前请确认脚本地址可达"
              >
                <AlertTriangle className="size-2.5" strokeWidth={2.2} />
                脚本失效
              </span>
            )}
          </div>
          <h3
            onClick={() => openModuleDetail(module.slug)}
            className={cn(
              'cursor-pointer text-balance font-semibold leading-[1.28] tracking-[-0.014em] transition-colors duration-200 group-hover:text-accent-soft',
              featured ? 'text-[19px] sm:text-[21px]' : 'text-[16px]',
            )}
          >
            {module.name}
          </h3>
        </div>

        <div className="relative z-10 shrink-0">
          <FavoriteButton moduleId={module.id} moduleName={module.name} iconOnly />
        </div>
      </header>

      <p
        className={cn(
          'text-pretty leading-relaxed text-muted',
          featured ? 'line-clamp-3 text-[13.5px]' : 'line-clamp-2 text-[13px]',
        )}
      >
        {module.description}
      </p>

      {/* B-box capability indicators */}
      <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
        <span className="inline-flex items-center gap-1 rounded-full border border-line bg-inset px-2 py-0.5 font-mono text-faint">
          .bbmd v1
        </span>
        {isRulesOnly && (
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--line-ok-26)] bg-[var(--tint-ok-14)] px-2 py-0.5 text-ok">
            <ShieldCheck className="size-2.5" />
            {t('纯规则')}
          </span>
        )}
        {module.hasMitm && (
          <span className="inline-flex items-center gap-1 rounded-full border border-line bg-inset px-2 py-0.5 text-muted">
            MITM · {module.counts.mitmHosts}
          </span>
        )}
        {module.hasScripts && (
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--line-warn-35)] bg-[var(--tint-warn-08)] px-2 py-0.5 text-warn">
            <Code2 className="size-2.5" />
            {t('含脚本')}
          </span>
        )}
        {module.hasPanel && (
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--line-accent-28)] bg-[var(--tint-accent-12)] px-2 py-0.5 text-accent-soft">
            <LayoutPanelTop className="size-2.5" />
            {t('含面板')} · {module.counts.panels}
          </span>
        )}
      </div>

      {!hideTags && module.tags.length > 0 && (
        <ul className="relative z-10 flex flex-wrap gap-1.5">
          {module.tags.slice(0, featured ? 4 : 3).map((tag) => (
            <li key={tag}>
              <Link
                to={`/discover?tag=${encodeURIComponent(tag)}`}
                className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] border border-line bg-inset px-2 py-1 text-[10.5px] leading-none text-faint transition-colors duration-200 hover:border-line-strong hover:text-fg"
              >
                <Tag className="size-2.5" strokeWidth={2} aria-hidden="true" />
                {tag}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <footer className="mt-auto space-y-2.5 border-t border-line pt-3">
        <p className="flex items-center justify-between gap-2 text-[11px] text-faint">
          <time dateTime={module.updatedAt} title={formatDate(module.updatedAt)}>
            {t('更新于 {date}', { date: formatDate(module.updatedAt) })}
          </time>
          <span className="shrink-0">{formatRelativeTime(module.updatedAt)}</span>
        </p>

        <div className="relative z-10 flex w-full flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onCopyUrl}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-fg px-3 text-[11.5px] font-semibold text-canvas shadow-[0_1px_0_0_rgba(255,255,255,0.4)_inset,0_4px_14px_-6px_rgba(0,0,0,0.45)] transition-[transform,opacity] duration-200 hover:opacity-90 active:scale-[0.97]"
          >
            {copied ? (
              <Check className="size-3 text-ok" strokeWidth={2.6} />
            ) : (
              <Copy className="size-3" strokeWidth={2.3} />
            )}
            {copied ? t('已复制') : t('复制导入链接')}
          </button>

          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onDownload}
              className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full border border-line bg-[var(--glass-bg)] px-2.5 text-[11px] font-medium text-muted backdrop-blur-[12px] transition-colors duration-200 hover:border-line-strong hover:text-fg"
              title={t('下载 .bbmd')}
            >
              <Download className="size-2.5" strokeWidth={2.2} />
              <span className="hidden sm:inline">.bbmd</span>
            </button>
            <button
              type="button"
              onClick={() => openModuleDetail(module.slug)}
              className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full border border-line bg-[var(--glass-bg)] px-2.5 text-[11px] font-medium text-muted backdrop-blur-[12px] transition-colors duration-200 hover:border-line-strong hover:text-fg"
            >
              <FileCode2 className="size-2.5" strokeWidth={2.1} />
              {t('详情配置')}
            </button>
          </div>
        </div>
      </footer>
    </article>
  );
});
