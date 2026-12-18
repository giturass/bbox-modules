import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { forwardRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Code2,
  Compass,
  EyeOff,
  Filter,
  Globe,
  KeyRound,
  Layers,
  Play,
  RefreshCw,
  Shield,
  Sparkles,
  Terminal,
  Waypoints,
} from 'lucide-react';
import { cn, formatVersion } from '../lib/utils';
import { useI18n } from '../i18n';
import { favoritesStore, useIsFavorite } from '../hooks/useFavorites';
import { toast } from './ToastHost';

const containerSizes = {
  narrow: 'max-w-3xl',
  default: 'max-w-6xl',
  wide: 'max-w-[1540px] 2xl:max-w-[1680px]',
};

export function Container({
  size = 'default',
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { size?: keyof typeof containerSizes }) {
  return (
    <div className={cn('mx-auto w-full px-5 sm:px-7 lg:px-10', containerSizes[size], className)} {...rest}>
      {children}
    </div>
  );
}

const btnBase =
  'relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-medium transition-[background-color,border-color,color,transform,box-shadow,opacity] duration-200 ease-[var(--ease-out-soft)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

const btnVariants = {
  primary:
    'bg-accent text-[var(--color-accent-fg)] border border-[var(--line-accent-45)] hover:bg-accent-strong hover:border-[var(--line-accent-62)] shadow-[0_1px_0_0_rgba(255,255,255,0.12)_inset,0_8px_24px_-12px_rgba(139,156,255,0.7)]',
  secondary:
    'bg-raised text-fg border border-line hover:border-line-strong hover:bg-raised-hover',
  outline:
    'bg-transparent text-fg border border-line-strong hover:bg-raised hover:border-fg/30',
  ghost:
    'bg-transparent text-muted border border-transparent hover:text-fg hover:bg-raised',
  danger:
    'bg-[var(--tint-danger-08)] text-danger border border-[var(--line-danger-35)] hover:bg-[var(--tint-danger-28)]',
};

const btnSizes = {
  sm: 'h-9 px-3.5 text-[13px] rounded-[var(--radius-sm)]',
  md: 'h-11 px-5 text-[14px] rounded-[var(--radius-md)]',
  lg: 'h-12 px-6 text-[15px] rounded-[var(--radius-md)]',
};

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: keyof typeof btnVariants;
    size?: keyof typeof btnSizes;
    fullWidth?: boolean;
  }
>(function Button(
  { variant = 'secondary', size = 'md', fullWidth, className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(btnBase, btnVariants[variant], btnSizes[size], fullWidth && 'w-full', className)}
      {...rest}
    />
  );
});

export function ButtonLink({
  to,
  variant = 'secondary',
  size = 'md',
  fullWidth,
  className,
  children,
}: {
  to: string;
  variant?: keyof typeof btnVariants;
  size?: keyof typeof btnSizes;
  fullWidth?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      className={cn(btnBase, btnVariants[variant], btnSizes[size], fullWidth && 'w-full', className)}
    >
      {children}
    </Link>
  );
}

const badgeTones = {
  neutral: 'bg-raised text-muted border border-line',
  accent: 'bg-[var(--tint-accent-12)] text-accent-soft border border-[var(--line-accent-28)]',
  outline: 'bg-transparent text-faint border border-line',
  success: 'bg-[var(--tint-ok-14)] text-ok border border-[var(--line-ok-26)]',
  warn: 'bg-[var(--tint-warn-08)] text-warn border border-[var(--line-warn-35)]',
  danger: 'bg-[var(--tint-danger-08)] text-danger border border-[var(--line-danger-28)]',
};

export function Badge({
  tone = 'neutral',
  mono = false,
  className,
  children,
}: {
  tone?: keyof typeof badgeTones;
  mono?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-[var(--radius-xs)] px-2 py-1 text-[10.5px] leading-none',
        mono && 'font-mono tracking-tight tabular-nums',
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function VersionBadge({ version, className }: { version: string; className?: string }) {
  return (
    <Badge mono tone="outline" className={className}>
      {formatVersion(version)}
    </Badge>
  );
}

export function SectionHeader({
  eyebrow,
  index,
  title,
  description,
  action,
  className,
}: {
  eyebrow?: string;
  index?: string;
  title: string;
  description?: string;
  action?: { label: string; to: string };
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="max-w-2xl">
        {eyebrow && (
          <div className="mb-2.5 flex items-center gap-2">
            <span className="eyebrow">{eyebrow}</span>
            {index && <span className="font-mono text-[10.5px] tabular-nums text-faint/70">{index}</span>}
          </div>
        )}
        <h2 className="text-balance text-[1.5rem] font-semibold leading-[1.14] tracking-[-0.02em] sm:text-[1.9rem]">
          {title}
        </h2>
        {description && (
          <p className="mt-2.5 max-w-xl text-pretty text-[13.5px] leading-relaxed text-muted sm:text-[14.5px]">
            {description}
          </p>
        )}
      </div>
      {action && (
        <Link
          to={action.to}
          className="tap-target group inline-flex shrink-0 items-center gap-1.5 self-start text-[13px] text-muted transition-colors hover:text-fg sm:self-auto"
        >
          <span className="border-b border-transparent pb-0.5 transition-colors group-hover:border-line-strong">
            {action.label}
          </span>
          <ArrowUpRight
            className="size-3.5 transition-transform duration-300 ease-[var(--ease-out-soft)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      )}
    </div>
  );
}

const ICON_MAP = {
  shield: Shield,
  key: KeyRound,
  play: Play,
  filter: Filter,
  waypoints: Waypoints,
  code: Code2,
  sparkles: Sparkles,
  eyeoff: EyeOff,
  terminal: Terminal,
  layers: Layers,
  globe: Globe,
};

export function getCategoryIcon(name?: string) {
  if (!name) return Compass;
  return ICON_MAP[name as keyof typeof ICON_MAP] ?? Compass;
}

export function AuthorAvatar({
  owner,
  size = 36,
  className,
}: {
  owner: string;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const initial = (owner.trim()[0] || '?').toUpperCase();

  if (failed || !owner || owner === 'bbox-community') {
    return (
      <span
        aria-hidden="true"
        className={cn(
          'flex shrink-0 items-center justify-center rounded-full border border-line bg-inset font-semibold text-accent-soft',
          className,
        )}
        style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
      >
        {initial}
      </span>
    );
  }

  return (
    <img
      src={`https://github.com/${encodeURIComponent(owner)}.png?size=${size * 2}`}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn('shrink-0 rounded-full border border-line bg-inset object-cover', className)}
      style={{ width: size, height: size }}
    />
  );
}

export function FavoriteButton({
  moduleId,
  moduleName,
  compact = false,
  iconOnly = false,
  className,
}: {
  moduleId: string;
  moduleName: string;
  compact?: boolean;
  iconOnly?: boolean;
  className?: string;
}) {
  const active = useIsFavorite(moduleId);
  const { t } = useI18n();

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = favoritesStore.toggle(moduleId, moduleName);
    toast.show(
      t(res.active ? '已加入收藏' : '已取消收藏'),
      res.active ? moduleName : undefined,
      res.active ? 'success' : 'default',
    );
  };

  if (iconOnly) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        aria-label={t(active ? '取消收藏' : '收藏')}
        title={t(active ? '取消收藏' : '收藏')}
        className={cn(
          'inline-flex size-8 items-center justify-center rounded-full border transition-colors duration-200 active:scale-95',
          active
            ? 'border-[var(--line-accent-45)] bg-[var(--tint-accent-12)] text-accent-soft'
            : 'border-transparent text-faint hover:border-line hover:bg-surface hover:text-fg',
          className,
        )}
      >
        {active ? (
          <BookmarkCheck className="size-4" strokeWidth={2} aria-hidden="true" />
        ) : (
          <Bookmark className="size-4" strokeWidth={1.8} aria-hidden="true" />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        compact
          ? 'inline-flex h-7 items-center justify-center gap-1 whitespace-nowrap rounded-full border px-2 text-[11px]'
          : 'inline-flex h-10 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border px-3.5 text-[13px]',
        'font-medium transition-colors duration-200 active:scale-[0.97]',
        active
          ? 'border-[var(--line-accent-45)] bg-[var(--tint-accent-12)] text-accent-soft'
          : 'border-line bg-raised text-muted hover:border-line-strong hover:bg-raised-hover hover:text-fg',
        className,
      )}
    >
      {active ? (
        <BookmarkCheck className={compact ? 'size-3' : 'size-4'} strokeWidth={2} aria-hidden="true" />
      ) : (
        <Bookmark className={compact ? 'size-3' : 'size-4'} strokeWidth={2} aria-hidden="true" />
      )}
      {t(active ? '已收藏' : '收藏')}
    </button>
  );
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-[var(--radius-xl)] border border-dashed border-line bg-raised/40 px-6 py-14 text-center',
        className,
      )}
    >
      <p className="text-[15px] font-semibold text-fg">{title}</p>
      {description && (
        <p className="mt-2 max-w-sm text-pretty text-[13px] leading-relaxed text-muted">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title,
  error,
  onRetry,
}: {
  title?: string;
  error?: Error | null;
  onRetry?: () => void;
}) {
  const { t } = useI18n();
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-[var(--radius-md)] border border-dashed border-[var(--line-danger-38)] bg-[var(--tint-danger-08)] px-6 py-12 text-center"
    >
      <span className="mb-4 flex size-11 items-center justify-center rounded-full border border-[var(--line-danger-28)] text-danger">
        <AlertTriangle className="size-4.5" strokeWidth={1.6} />
      </span>
      <p className="text-[15px] font-medium">{title ?? t('加载失败')}</p>
      {error?.message && (
        <p className="mt-2 max-w-md break-words font-mono text-[11px] text-faint">{error.message}</p>
      )}
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="mt-5">
          <RefreshCw className="size-3.5" />
          {t('重试')}
        </Button>
      )}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-[var(--radius-lg)] border border-line bg-raised p-5">
      <div className="mb-4 flex items-center gap-2">
        <div className="h-3 w-16 animate-pulse rounded bg-raised-hover" />
        <div className="h-3 w-10 animate-pulse rounded bg-raised-hover" />
      </div>
      <div className="mb-2 h-4 w-2/3 animate-pulse rounded bg-raised-hover" />
      <div className="mb-1.5 h-3 w-full animate-pulse rounded bg-raised-hover" />
      <div className="mb-5 h-3 w-4/5 animate-pulse rounded bg-raised-hover" />
      <div className="flex items-center justify-between">
        <div className="h-7 w-24 animate-pulse rounded-full bg-raised-hover" />
        <div className="h-7 w-20 animate-pulse rounded-full bg-raised-hover" />
      </div>
    </div>
  );
}
