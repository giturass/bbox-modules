import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { cn } from '../lib/utils';
import { useI18n } from '../i18n';

export function ScrollButtons() {
  const { t } = useI18n();
  const [state, setState] = useState({ canUp: false, canDown: false, progress: 0 });

  const update = useCallback(() => {
    const doc = document.documentElement;
    const maxScroll = doc.scrollHeight - window.innerHeight;
    const y = window.scrollY;
    setState({
      canUp: y > 240,
      canDown: maxScroll > 240 && y < maxScroll - 4,
      progress: maxScroll <= 0 ? 0 : Math.min(1, Math.max(0, y / maxScroll)),
    });
  }, []);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = 0;
          update();
        });
      }
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [update]);

  const jump = (dir: 'top' | 'bottom') => {
    window.scrollTo({
      top: dir === 'top' ? 0 : document.documentElement.scrollHeight,
      behavior: 'smooth',
    });
  };

  const visible = state.canUp || state.canDown;
  const circumference = 2 * Math.PI * 18.4;

  return (
    <div
      aria-hidden={!visible}
      className="pointer-events-none fixed right-3 bottom-1/4 z-40 md:right-6"
    >
      <div
        className={cn(
          'flex flex-col gap-2 transition-[opacity,transform] duration-200 ease-out',
          visible ? 'pointer-events-auto translate-y-0 opacity-100' : 'translate-y-2 opacity-0',
        )}
      >
        <button
          type="button"
          onClick={() => jump('top')}
          aria-label={t('回到顶部')}
          title={t('回到顶部')}
          tabIndex={state.canUp ? 0 : -1}
          className={cn(
            'relative flex size-10 items-center justify-center rounded-full bg-[var(--glass-bg)] text-muted backdrop-blur-[20px] backdrop-saturate-150 shadow-[0_1px_0_0_var(--glass-highlight)_inset,0_4px_16px_-6px_rgba(0,0,0,0.18)] transition-[opacity,transform,color] duration-200 hover:text-fg active:scale-95',
            state.canUp ? 'opacity-100' : 'pointer-events-none opacity-0',
          )}
        >
          <svg viewBox="0 0 40 40" className="pointer-events-none absolute inset-0 size-full">
            <circle cx="20" cy="20" r="18.4" fill="none" stroke="var(--line-soft)" strokeWidth="1.5" />
            {state.progress > 0 && (
              <circle
                cx="20"
                cy="20"
                r="18.4"
                fill="none"
                stroke="var(--color-accent)"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeDasharray={`${circumference * state.progress} ${circumference}`}
                transform="rotate(-90 20 20)"
              />
            )}
          </svg>
          <ArrowUp className="size-[18px]" strokeWidth={1.8} />
        </button>

        <button
          type="button"
          onClick={() => jump('bottom')}
          aria-label={t('跳到底部')}
          title={t('跳到底部')}
          tabIndex={state.canDown ? 0 : -1}
          className={cn(
            'relative flex size-10 items-center justify-center rounded-full border border-[var(--line-soft)] bg-[var(--glass-bg)] text-muted backdrop-blur-[20px] backdrop-saturate-150 shadow-[0_1px_0_0_var(--glass-highlight)_inset,0_4px_16px_-6px_rgba(0,0,0,0.18)] transition-[opacity,transform,color] duration-200 hover:text-fg active:scale-95',
            state.canDown ? 'opacity-100' : 'pointer-events-none opacity-0',
          )}
        >
          <ArrowDown className="size-[18px]" strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
}
