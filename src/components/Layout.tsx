import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useI18n } from '../i18n';
import { closeModuleDetail, useModuleDetailSlug } from './DetailModalStore';
import { Footer } from './Footer';
import { Header } from './Header';
import { MobileTabBar } from './MobileTabBar';
import { ModuleDetailSheet } from './ModuleDetailSheet';
import { NoticeTicker } from './NoticeTicker';
import { ScrollButtons } from './ScrollButtons';
import { ToastHost } from './ToastHost';

export function Layout() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const activeSlug = useModuleDetailSlug();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    const el = document.documentElement;
    let timer = 0;
    const onScroll = () => {
      if (el.dataset.scrolling !== 'true') el.dataset.scrolling = 'true';
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        delete el.dataset.scrolling;
      }, 160);
    };
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll, { capture: true });
      delete el.dataset.scrolling;
    };
  }, []);

  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-[var(--radius-sm)] focus:border focus:border-line focus:bg-raised focus:px-4 focus:py-2 focus:text-[13px]"
      >
        {t('跳到主要内容')}
      </a>
      <Header />
      <main id="main" className="flex-1">
        <NoticeTicker />
        <Outlet />
      </main>
      <Footer />
      <MobileTabBar />
      <ScrollButtons />
      <ToastHost />
      {activeSlug && <ModuleDetailSheet slug={activeSlug} onClose={closeModuleDetail} />}
    </div>
  );
}
