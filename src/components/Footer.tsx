import { Link } from 'react-router-dom';
import { siteConfig } from '../config/site';
import { useI18n } from '../i18n';
import { Container } from './Ui';

export function Footer() {
  const year = new Date().getFullYear();
  const { t } = useI18n();

  return (
    <footer className="mt-10 border-t border-line bg-surface/30 pb-[calc(var(--tabbar-h)+28px+env(safe-area-inset-bottom))] md:mt-20 md:pb-0">
      <Container size="wide" className="py-12 sm:py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr] lg:gap-14">
          <div className="max-w-md">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="inline-flex size-6 items-center justify-center rounded-[6px] border border-line-strong bg-raised font-mono text-[11px] font-bold text-accent">
                B
              </span>
              <span className="text-[14px] font-medium text-fg">{siteConfig.name}</span>
            </Link>
            <p className="mt-3.5 text-pretty text-[12.5px] leading-relaxed text-muted">
              {siteConfig.description}
            </p>
            <p className="mt-3 text-[11.5px] leading-relaxed text-faint/80">
              {siteConfig.footer.tagline}
            </p>
          </div>

          <nav aria-label={t('页脚导航')}>
            <h2 className="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-faint">
              {t('导航')}
            </h2>
            <ul className="grid grid-cols-2 gap-y-2.5 gap-x-6">
              {siteConfig.nav.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="tap-target text-[13px] text-muted transition-colors hover:text-fg"
                  >
                    {t(item.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <hr className="mt-10 h-px w-full border-0 bg-[linear-gradient(to_right,transparent,var(--color-line)_10%,var(--color-line)_90%,transparent)]" />

        <div className="mt-6 text-[11px] leading-relaxed text-faint">
          <div className="max-w-xl space-y-1.5">
            <p className="text-pretty">{siteConfig.footer.disclaimer}</p>
            <p className="text-pretty">{siteConfig.footer.contentLicense}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-[12px] text-muted">
              <Link to="/help" className="tap-target hover:text-fg">
                {t('使用说明')}
              </Link>
              <Link to="/privacy" className="tap-target hover:text-fg">
                {t('隐私说明')}
              </Link>
              <Link to="/validator" className="tap-target hover:text-fg">
                {t('模块校验器')}
              </Link>
              <a
                href={siteConfig.issuesUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="tap-target hover:text-fg"
              >
                {t('反馈问题')}
              </a>
            </div>
          </div>

          <div className="mt-8 space-y-1.5 border-t border-line/70 pt-6 text-center">
            <p className="tabular-nums">
              © {year} {siteConfig.name} · Native B-box <code>.bbmd</code> v1
            </p>
            <p className="tabular-nums text-faint/70">
              {siteConfig.name} v{siteConfig.version}
            </p>
          </div>
        </div>
      </Container>
    </footer>
  );
}
