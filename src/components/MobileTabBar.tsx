import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Compass, Home, Layers, RefreshCw } from 'lucide-react';
import { cn } from '../lib/utils';
import { useI18n } from '../i18n';

const TABS = [
  { to: '/', label: '首页', icon: Home, end: true },
  { to: '/discover', label: '发现', icon: Compass, end: false },
  { to: '/rules', label: '规则集', icon: Layers, end: false },
  { to: '/updates', label: '更新', icon: RefreshCw, end: false },
];

export function MobileTabBar() {
  const { t } = useI18n();
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const check = () => {
      const diff = Math.max(0, document.documentElement.clientHeight - (vv.height + vv.offsetTop));
      setKeyboardOpen(diff > 120);
    };
    check();
    vv.addEventListener('resize', check);
    vv.addEventListener('scroll', check);
    return () => {
      vv.removeEventListener('resize', check);
      vv.removeEventListener('scroll', check);
    };
  }, []);

  return (
    <nav
      aria-label={t('底部导航')}
      className={cn(
        'fixed inset-x-2 z-40 rounded-[26px] border border-[var(--line-soft)] bg-[var(--glass-bg)] backdrop-blur-[20px] backdrop-saturate-150 shadow-[0_1px_0_0_var(--glass-highlight)_inset,0_4px_16px_-6px_rgba(0,0,0,0.12)] transition-opacity duration-200 md:hidden',
        keyboardOpen ? 'pointer-events-none opacity-0' : 'opacity-100',
      )}
      style={{ bottom: 'calc(4px + env(safe-area-inset-bottom))' }}
    >
      <ul className="flex items-stretch justify-around px-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <li key={tab.to} className="flex-1">
              <NavLink
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  cn(
                    'relative flex h-[var(--tabbar-h)] flex-col items-center justify-center gap-1 text-[10.5px] font-medium tracking-wide transition-colors duration-200',
                    isActive ? 'text-accent' : 'text-faint hover:text-muted',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className="relative z-10 size-[20px]" strokeWidth={isActive ? 1.9 : 1.6} />
                    <span
                      className={cn(
                        'absolute bottom-[5px] left-1/2 h-[3px] -translate-x-1/2 rounded-full bg-accent transition-[width,opacity] duration-150',
                        isActive ? 'w-10 opacity-100' : 'w-6 opacity-0',
                      )}
                      aria-hidden="true"
                    />
                    <span className="relative z-10">{t(tab.label)}</span>
                  </>
                )}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
