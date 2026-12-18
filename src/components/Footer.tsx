import { Link } from 'react-router-dom';
import { siteConfig } from '../config/site';
import { useI18n } from '../i18n';
import { Container } from './Ui';

export function Footer() {
  const year = new Date().getFullYear();
  const { t } = useI18n();

  return (
    <footer className="mt-10 border-t border-line bg-surface/30 pb-[calc(var(--tabbar-h)+28px+env(safe-area-inset-bottom))] md:mt-20 md:pb-0">
      <Container size="wide" className="py-10 sm:py-12">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <img
              src="/bbox-icon.png"
              alt=""
              width={24}
              height={24}
              decoding="async"
              className="size-6 rounded-[6px] object-cover"
              aria-hidden="true"
            />
            <span className="text-[14px] font-medium text-fg">{siteConfig.name}</span>
          </Link>

          <nav aria-label={t('页脚导航')} className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {siteConfig.nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="tap-target text-[12.5px] text-muted transition-colors hover:text-fg"
              >
                {t(item.label)}
              </Link>
            ))}
            <Link to="/help" className="tap-target text-[12.5px] text-muted transition-colors hover:text-fg">
              {t('使用说明')}
            </Link>
            <Link to="/privacy" className="tap-target text-[12.5px] text-muted transition-colors hover:text-fg">
              {t('隐私说明')}
            </Link>
            <a
              href={siteConfig.issuesUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="tap-target text-[12.5px] text-muted transition-colors hover:text-fg"
            >
              {t('反馈问题')}
            </a>
          </nav>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-5 text-[11px] text-faint">
          <p className="tabular-nums">
            © {year} {siteConfig.name}
          </p>
          <p className="tabular-nums text-faint/70">v{siteConfig.version}</p>
        </div>
      </Container>
    </footer>
  );
}
