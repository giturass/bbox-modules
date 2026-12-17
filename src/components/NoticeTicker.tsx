import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { siteConfig } from '../config/site';
import { cn } from '../lib/utils';
import { useI18n } from '../i18n';
import { Container } from './Ui';

interface Notice {
  text: string;
  to?: string;
}

const ITEM_HEIGHT = 36;

export function NoticeTicker() {
  const { t } = useI18n();
  const notices = useMemo<Notice[]>(
    () => [
      { text: t('欢迎访问 {name}（仅适配 B-box .bbmd 原生模块）。', { name: siteConfig.name }), to: '/' },
      { text: t('支持按名称、作者或标签搜索，快速查找 .bbmd 模块。'), to: '/discover' },
      { text: t('复制 .bbmd 导入链接，在 B-box「模块 → 通过 URL 导入」中直接使用。'), to: '/help' },
      { text: t('含脚本的新模块在 B-box 中默认关闭，导入后请审阅源码再启用。'), to: '/validator' },
    ],
    [t],
  );

  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || notices.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((cur) => (cur < notices.length ? cur + 1 : 0));
    }, 3800);
    return () => window.clearInterval(timer);
  }, [paused, notices.length]);

  useEffect(() => {
    if (index !== notices.length) return;
    const timer = window.setTimeout(() => {
      setAnimate(false);
      setIndex(0);
    }, 560);
    return () => window.clearTimeout(timer);
  }, [index, notices.length]);

  useEffect(() => {
    if (animate) return;
    const raf = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(raf);
  }, [animate]);

  return (
    <Container size="wide" className="pt-5 sm:pt-6">
      <div
        role="region"
        aria-label={t('站点公告')}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="flex h-9 items-center gap-2 rounded-full border border-[var(--line-soft)] bg-[var(--glass-bg)] px-3 text-muted backdrop-blur-[16px] backdrop-saturate-150 shadow-[0_1px_0_0_var(--glass-highlight)_inset]"
      >
        <Bell className="notice-bell size-3.5 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
        <div className="relative h-full min-w-0 flex-1 overflow-hidden">
          <ul
            className={cn(
              'absolute inset-x-0 top-0 will-change-transform',
              animate && 'transition-transform duration-500 ease-[cubic-bezier(0.4,0,0.2,1)]',
            )}
            style={{ transform: `translateY(-${index * ITEM_HEIGHT}px)` }}
          >
            {[...notices, notices[0]].map((item, i) => {
              const active = i === index;
              return (
                <li key={i} aria-hidden={!active} className="flex h-9 items-center">
                  {item.to ? (
                    <Link
                      to={item.to}
                      tabIndex={active ? 0 : -1}
                      className="block w-full truncate text-[12.5px] leading-[1.45] transition-colors hover:text-fg"
                    >
                      {item.text}
                    </Link>
                  ) : (
                    <span className="block w-full truncate text-[12.5px] leading-[1.45]">
                      {item.text}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Container>
  );
}
