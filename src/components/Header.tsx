import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Check, Github, Monitor, Moon, Sun } from 'lucide-react';
import { siteConfig } from '../config/site';
import { cn } from '../lib/utils';
import { useTheme, type ThemeMode } from '../hooks/useTheme';
import { useI18n, type LangMode } from '../i18n';
import { Container } from './Ui';

function BrandMark({ className }: { className?: string }) {
  const id = `bbox-mark-${useId().replace(/:/g, '')}`;
  const edgeId = `${id}-edge`;
  return (
    <svg viewBox="0 0 256 256" className={className ?? 'size-7'} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#3995f2" stopOpacity="0.88" />
          <stop offset="40%" stopColor="#6d80f5" stopOpacity="0.86" />
          <stop offset="75%" stopColor="#8b9cff" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id={edgeId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="50%" stopColor="#fff" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0.72" />
        </linearGradient>
      </defs>
      <rect
        x="18"
        y="18"
        width="220"
        height="220"
        rx="54"
        fill={`url(#${id})`}
        stroke={`url(#${edgeId})`}
        strokeWidth="4"
      />
      <path
        d="M84 74h58c24 0 40 13 40 31 0 13-8 23-21 27 16 4 26 15 26 30 0 21-17 36-44 36H84V74Zm30 46h24c9 0 15-5 15-12s-6-12-15-12h-24v24Zm0 52h28c10 0 16-5 16-13s-6-13-16-13h-28v26Z"
        fill="#0B0D12"
        fillOpacity="0.9"
      />
    </svg>
  );
}

const THEME_OPTIONS: { value: ThemeMode; label: string; hint: string; icon: typeof Moon }[] = [
  { value: 'dark', label: '深色', hint: '始终使用深色', icon: Moon },
  { value: 'light', label: '浅色', hint: '始终使用浅色', icon: Sun },
  { value: 'system', label: '跟随系统', hint: '随设备外观自动切换', icon: Monitor },
];

function ThemeSwitcher() {
  const { t } = useI18n();
  const { mode, resolved, setMode } = useTheme();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const Icon = mode === 'system' ? Monitor : resolved === 'dark' ? Moon : Sun;
  const label =
    mode === 'system'
      ? t('主题：跟随系统（当前{dark}）', { dark: t(resolved === 'dark' ? '深色' : '浅色') })
      : t('主题：{mode}', { mode: t(mode === 'dark' ? '深色' : '浅色') });

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={label}
        aria-expanded={open}
        title={label}
        className={cn(
          'inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] border border-transparent text-muted transition-colors duration-200 hover:border-line hover:bg-raised hover:text-fg',
          open && 'border-line bg-raised text-fg',
        )}
      >
        <Icon className="size-[17px]" strokeWidth={1.75} aria-hidden="true" />
      </button>
      {open && (
        <div
          role="listbox"
          aria-label={t('选择外观')}
          className="absolute right-0 top-[calc(100%+0.5rem)] z-[70] w-52 overflow-hidden rounded-[var(--radius-lg)] border border-line bg-float p-1.5 shadow-[var(--shadow-pop)]"
          style={{ animation: 'enter-up 140ms var(--ease-out-soft) both' }}
        >
          <p className="px-2.5 pb-1.5 pt-1 text-[10.5px] uppercase tracking-[0.12em] text-faint">
            {t('外观')}
          </p>
          {THEME_OPTIONS.map((opt) => {
            const OptIcon = opt.icon;
            const active = mode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  setMode(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-[var(--radius-xs)] px-2.5 py-2 text-left transition-colors duration-150',
                  active ? 'bg-raised text-fg' : 'text-muted hover:bg-raised/70 hover:text-fg',
                )}
              >
                <OptIcon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] leading-tight">{t(opt.label)}</span>
                  <span className="mt-0.5 block text-[10.5px] leading-tight text-faint">
                    {t(opt.hint)}
                  </span>
                </span>
                {active && <Check className="size-3.5 shrink-0 text-accent" strokeWidth={2.2} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const LANG_OPTIONS: { value: LangMode; label: string; hint: string }[] = [
  { value: 'system', label: '跟随系统语言', hint: 'Follow device language' },
  { value: 'zh', label: '简体中文', hint: 'Chinese' },
  { value: 'en', label: 'English', hint: 'English' },
];

function LangSwitcher() {
  const { mode, lang, setMode, t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const glyph = mode === 'system' ? 'A' : lang === 'zh' ? '中' : 'EN';
  const currentLabel =
    mode === 'system' ? t('跟随系统语言') : lang === 'zh' ? '简体中文' : 'English';

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t('切换语言，当前{lang}', { lang: currentLabel })}
        aria-expanded={open}
        title={currentLabel}
        className={cn(
          'inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] border border-transparent text-muted transition-colors duration-200 hover:border-line hover:bg-raised hover:text-fg',
          open && 'border-line bg-raised text-fg',
        )}
      >
        <span
          className={cn(
            'font-semibold leading-none tracking-[-0.02em]',
            glyph === '中' ? 'text-[14px]' : glyph.length > 1 ? 'text-[12.5px]' : 'text-[16px]',
          )}
        >
          {glyph}
        </span>
      </button>
      {open && (
        <div
          role="listbox"
          aria-label={t('选择语言')}
          className="absolute right-0 top-[calc(100%+0.5rem)] z-[70] w-52 overflow-hidden rounded-[var(--radius-lg)] border border-line bg-float p-1.5 shadow-[var(--shadow-pop)]"
          style={{ animation: 'enter-up 140ms var(--ease-out-soft) both' }}
        >
          <p className="px-2.5 pb-1.5 pt-1 text-[10.5px] uppercase tracking-[0.12em] text-faint">
            {t('语言')}
          </p>
          {LANG_OPTIONS.map((opt) => {
            const active = mode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  setMode(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-[var(--radius-xs)] px-2.5 py-2 text-left transition-colors duration-150',
                  active ? 'bg-raised text-fg' : 'text-muted hover:bg-raised/70 hover:text-fg',
                )}
              >
                {opt.value === 'system' ? (
                  <Monitor className="size-3.5 shrink-0" strokeWidth={1.8} />
                ) : (
                  <span className="w-3.5 shrink-0 text-center text-[10px] font-semibold text-faint">
                    {opt.value === 'zh' ? '中' : 'EN'}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] leading-tight">{t(opt.label)}</span>
                  <span className="mt-0.5 block text-[10.5px] leading-tight text-faint">
                    {opt.hint}
                  </span>
                </span>
                {active && <Check className="size-3.5 shrink-0 text-accent" strokeWidth={2.2} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  const { t } = useI18n();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const activeTo = siteConfig.nav.find(
    (item) => item.to === pathname || (item.to !== '/' && pathname.startsWith(`${item.to}/`)),
  )?.to;

  return (
    <header
      className={cn(
        'sticky top-0 z-50 border-b border-transparent transition-[background-color,border-color,box-shadow] duration-300',
        scrolled ? 'glass border-b shadow-[0_1px_0_0_var(--color-line)]' : 'bg-transparent',
      )}
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <Container size="wide">
        <div className="flex h-16 items-center gap-3">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2.5 rounded-[var(--radius-xs)] py-1"
            aria-label={t('{name} 首页', { name: siteConfig.name })}
          >
            <BrandMark className="size-7" />
            <span className="whitespace-nowrap text-[14.5px] font-semibold tracking-[-0.015em]">
              {siteConfig.name}
            </span>
            <span className="hidden rounded-full border border-[var(--line-accent-32)] bg-[var(--tint-accent-10)] px-2 py-0.5 font-mono text-[10px] font-medium text-accent-soft sm:inline-flex">
              .bbmd
            </span>
          </Link>

          <nav className="ml-2 hidden items-center gap-0.5 md:flex" aria-label={t('主导航')}>
            {siteConfig.nav.map((item) => {
              const active = item.to === activeTo;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative inline-flex h-9 items-center whitespace-nowrap rounded-[var(--radius-sm)] px-3 text-[13px] transition-colors duration-200',
                    active ? 'text-fg' : 'text-muted hover:bg-raised/60 hover:text-fg',
                  )}
                >
                  {t(item.label)}
                  {active && (
                    <span
                      className="absolute inset-x-3 -bottom-px h-[2px] rounded-full bg-accent"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <LangSwitcher />
            <ThemeSwitcher />
            {siteConfig.githubUrl && (
              <a
                href={siteConfig.githubUrl}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={t('GitHub 仓库')}
                title={t('GitHub 仓库')}
                className="inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] border border-transparent text-muted transition-colors hover:border-line hover:bg-raised hover:text-fg"
              >
                <Github className="size-[17px]" strokeWidth={1.75} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </Container>
    </header>
  );
}
