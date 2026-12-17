import { useEffect, useState } from 'react';
import { CheckCircle2, Megaphone, Pin } from 'lucide-react';
import type {
  AnnouncementItem,
  ModuleItem,
  RuleSetUpdateEntry,
  SiteStatus,
} from '../../shared/types';
import { api } from '../lib/api';
import { formatDate, formatRelativeTime } from '../lib/utils';
import { useI18n } from '../i18n';
import { openModuleDetail } from '../components/DetailModalStore';
import { Badge, Container, VersionBadge } from '../components/Ui';

export function UpdatesPage() {
  const { t } = useI18n();
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [rsUpdates, setRsUpdates] = useState<RuleSetUpdateEntry[]>([]);
  const [status, setStatus] = useState<SiteStatus | null>(null);
  const [visibleModules, setVisibleModules] = useState(40);

  useEffect(() => {
    document.title = `${t('更新日志')} · B-box Modules`;
    api.getAnnouncements().then(setAnnouncements).catch(() => {});
    api.getAllModules().then(setModules).catch(() => {});
    api.getRuleSetUpdates().then(setRsUpdates).catch(() => {});
    api.getStatus().then(setStatus).catch(() => {});
  }, [t]);

  return (
    <Container size="wide" className="py-8 sm:py-10">
      <div className="mb-8">
        <span className="eyebrow">{t('更新日志')}</span>
        <h1 className="mt-2 text-[1.75rem] font-semibold tracking-[-0.024em] sm:text-[2.2rem]">
          {t('更新日志')}
        </h1>
        <p className="mt-2 max-w-2xl text-[13.5px] text-muted">
          平台公告、构建期 <code>.bbmd</code> Schema 校验状态、模块与规则集版本记录。
        </p>
      </div>

      {/* Status Snapshot */}
      {status && (
        <section className="mb-8 rounded-[var(--radius-xl)] border border-line bg-raised p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[14px] font-semibold text-fg">
              <CheckCircle2 className="size-4 text-ok" />
              {t('同步与校验状态')}
            </h2>
            {status.upstream && (
              <span className="font-mono text-[11px] text-faint">
                {formatDate(status.upstream.attemptedAt)} ·{' '}
                {formatRelativeTime(status.upstream.attemptedAt)}
              </span>
            )}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {status.upstream?.lastSuccess && (
              <div className="rounded-[var(--radius-md)] border border-line bg-inset p-3.5 text-[12.5px]">
                <p className="text-[11px] uppercase tracking-[0.08em] text-faint">
                  .bbmd Schema 构建索引
                </p>
                <p className="mt-1.5 font-mono text-fg">
                  通过 {status.upstream.lastSuccess.added} · 更新{' '}
                  {status.upstream.lastSuccess.updated} · 下架 {status.upstream.lastSuccess.removed}
                </p>
              </div>
            )}
            {status.links && (
              <div className="rounded-[var(--radius-md)] border border-line bg-inset p-3.5 text-[12.5px]">
                <p className="text-[11px] uppercase tracking-[0.08em] text-faint">
                  格式与附件完整性校验
                </p>
                <p className="mt-1.5 font-mono text-fg">
                  已检 {status.links.checked} · 异常 {status.links.missing} · 相对路径{' '}
                  {status.links.relativeRefs}
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Announcements */}
      {announcements.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-4 flex items-center gap-2 text-[15px] font-semibold text-fg">
            <Megaphone className="size-4 text-accent" />
            {t('平台公告')}
          </h2>
          <div className="space-y-3">
            {announcements.map((ann) => (
              <article
                key={ann.id}
                className="rounded-[var(--radius-lg)] border border-line bg-raised p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {ann.isPinned && (
                      <Badge tone="accent">
                        <Pin className="size-2.5" />
                        {t('置顶')}
                      </Badge>
                    )}
                    <h3 className="text-[14.5px] font-semibold text-fg">{ann.title}</h3>
                  </div>
                  <time className="font-mono text-[11px] text-faint">
                    {formatDate(ann.publishedAt)}
                  </time>
                </div>
                <p className="mt-2.5 text-[13px] leading-relaxed text-muted">{ann.body}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Module updates */}
        <section className="lg:col-span-7">
          <h2 className="mb-4 text-[15px] font-semibold text-fg">
            {t('模块更新')} ({modules.length})
          </h2>
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-lg)] border border-line bg-raised">
            {modules.slice(0, visibleModules).map((mod) => (
              <li key={mod.id}>
                <button
                  type="button"
                  onClick={() => openModuleDetail(mod.slug)}
                  className="flex w-full flex-col gap-1.5 p-4 text-left transition-colors hover:bg-raised-hover"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-medium text-fg">{mod.name}</span>
                      <VersionBadge version={mod.version} />
                    </div>
                    <time className="font-mono text-[11px] text-faint">
                      {formatDate(mod.updatedAt)}
                    </time>
                  </div>
                  <p className="text-[12.5px] text-muted">
                    {mod.lastChange?.changelog ?? mod.description}
                  </p>
                  {mod.lastChange?.sections && (
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {Object.entries(mod.lastChange.sections).map(([k, d]) => (
                        <Badge key={k} mono tone="outline">
                          {k} +{d.added} −{d.removed}
                        </Badge>
                      ))}
                    </div>
                  )}
                </button>
              </li>
            ))}
          </ul>
          {modules.length > visibleModules && (
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => setVisibleModules((n) => n + 40)}
                className="inline-flex h-9 items-center rounded-[var(--radius-sm)] border border-line bg-raised px-4 text-[12.5px] font-medium text-muted hover:border-line-strong hover:text-fg"
              >
                加载更多（{visibleModules} / {modules.length}）
              </button>
            </div>
          )}
        </section>

        {/* Rule set updates */}
        <section className="lg:col-span-5">
          <h2 className="mb-4 text-[15px] font-semibold text-fg">
            {t('规则集更新')} ({rsUpdates.length})
          </h2>
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-lg)] border border-line bg-raised">
            {rsUpdates.map((item) => (
              <li key={item.id} className="space-y-1.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[13.5px] font-medium text-fg">{item.name}</span>
                  <Badge tone={item.type === 'added' ? 'success' : 'accent'}>{item.type}</Badge>
                </div>
                <p className="font-mono text-[11px] text-accent-soft">{item.tag}</p>
                <div className="flex items-center justify-between text-[11.5px] text-faint">
                  <span>
                    {item.fromCount !== undefined && item.toCount !== undefined
                      ? `${item.fromCount.toLocaleString()} → ${item.toCount.toLocaleString()} rules`
                      : item.toCount !== undefined
                        ? `${item.toCount.toLocaleString()} rules`
                        : ''}
                  </span>
                  <time>{formatDate(item.updatedAt)}</time>
                </div>
              </li>
            ))}
          </ul>
          {modules.length > visibleModules && (
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => setVisibleModules((n) => n + 40)}
                className="inline-flex h-9 items-center rounded-[var(--radius-sm)] border border-line bg-raised px-4 text-[12.5px] font-medium text-muted hover:border-line-strong hover:text-fg"
              >
                加载更多（{visibleModules} / {modules.length}）
              </button>
            </div>
          )}
        </section>
      </div>
    </Container>
  );
}
