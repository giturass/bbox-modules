import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, X } from 'lucide-react';
import type { CategoryItem, ModuleItem, RuleSetItem } from '../../shared/types';
import { api } from '../lib/api';
import { useI18n } from '../i18n';
import { openModuleDetail } from './DetailModalStore';
import { AuthorAvatar, Badge, VersionBadge } from './Ui';

export type StatSheetKind = 'modules' | 'categories' | 'sources' | 'rulesets';

export function StatSheets({ kind, onClose }: { kind: StatSheetKind; onClose: () => void }) {
  const { t } = useI18n();
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [rulesets, setRulesets] = useState<RuleSetItem[]>([]);

  useEffect(() => {
    api.getAllModules().then(setModules).catch(() => {});
    api.getCategories().then(setCategories).catch(() => {});
    api.getRuleSets().then(setRulesets).catch(() => {});
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const sourcesMap = new Map<string, number>();
  for (const m of modules) {
    sourcesMap.set(m.author, (sourcesMap.get(m.author) ?? 0) + 1);
  }
  const sources = [...sourcesMap.entries()].sort((a, b) => b[1] - a[1]);

  const title =
    kind === 'modules'
      ? t('模块总数')
      : kind === 'categories'
        ? t('分类')
        : kind === 'sources'
          ? t('模块来源')
          : t('规则总数');

  return (
    <div
      className="fixed inset-0 z-[75] flex items-end justify-center bg-[var(--color-scrim)] backdrop-blur-[6px] sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="flex max-h-[82svh] w-full max-w-xl flex-col overflow-hidden rounded-t-[var(--radius-2xl)] border border-line bg-surface shadow-[var(--shadow-raised)] sm:rounded-[var(--radius-2xl)]"
        style={{ animation: 'enter-up 160ms var(--ease-out-soft) both' }}
      >
        <div className="flex items-center justify-between border-b border-line bg-raised px-5 py-4">
          <h3 className="text-[15px] font-semibold text-fg">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('关闭')}
            className="inline-flex size-8 items-center justify-center rounded-full border border-line bg-surface text-muted hover:text-fg"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {kind === 'modules' && (
            <ul className="divide-y divide-line">
              {modules.slice(0, 60).map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      openModuleDetail(m.slug);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-left transition-colors hover:bg-raised"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-medium text-fg">{m.name}</p>
                      <p className="truncate text-[11.5px] text-faint">{m.author}</p>
                    </div>
                    <VersionBadge version={m.version} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {kind === 'categories' && (
            <ul className="space-y-2">
              {categories.map((c) => (
                <li key={c.id}>
                  <Link
                    to={`/discover?category=${encodeURIComponent(c.slug)}`}
                    onClick={onClose}
                    className="flex items-center justify-between rounded-[var(--radius-md)] border border-line bg-raised px-4 py-3 transition-colors hover:border-line-strong"
                  >
                    <div>
                      <p className="text-[13.5px] font-medium text-fg">{t(c.name)}</p>
                      <p className="text-[11.5px] text-faint">{c.description}</p>
                    </div>
                    <Badge mono tone="outline">
                      {c.moduleCount}
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {kind === 'sources' && (
            <ul className="space-y-2">
              {sources.map(([author, count]) => (
                <li key={author}>
                  <Link
                    to={`/discover?source=${encodeURIComponent(author)}`}
                    onClick={onClose}
                    className="flex items-center justify-between rounded-[var(--radius-md)] border border-line bg-raised px-4 py-3 transition-colors hover:border-line-strong"
                  >
                    <span className="flex items-center gap-2.5">
                      <AuthorAvatar owner={author} size={28} />
                      <span className="text-[13.5px] font-medium text-fg">{author}</span>
                    </span>
                    <Badge mono tone="outline">
                      {count} .bbmd
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {kind === 'rulesets' && (
            <ul className="space-y-2">
              {rulesets.map((rs) => (
                <li
                  key={rs.id}
                  className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-line bg-raised px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-fg">{rs.name}</p>
                    <p className="truncate font-mono text-[11px] text-faint">{rs.tag}</p>
                  </div>
                  <Badge mono tone="outline">
                    .{rs.format === 'binary' ? 'srs' : 'json'}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-line bg-raised/60 px-5 py-3 text-right">
          <Link
            to={kind === 'rulesets' ? '/rules' : '/discover'}
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-accent-soft hover:underline"
          >
            {kind === 'rulesets' ? t('分流规则集') : t('进入发现页')}
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
