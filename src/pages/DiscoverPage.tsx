import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { CategoryItem, ModuleItem } from '../../shared/types';
import { api } from '../lib/api';
import { cn, expandSearchTerms } from '../lib/utils';
import { useI18n } from '../i18n';
import { ModuleCard } from '../components/ModuleCard';
import {
  Button,
  Container,
  EmptyState,
  ErrorState,
  SkeletonCard,
} from '../components/Ui';

type SortKey = 'updated' | 'featured' | 'name';
type FeatureKey = '' | 'panel' | 'scripts' | 'mitm' | 'rules-only';

const PER_PAGE = 24;

export function DiscoverPage() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const [modules, setModules] = useState<ModuleItem[] | null>(null);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [error, setError] = useState<Error | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [showAllSources, setShowAllSources] = useState(false);

  const q = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const tag = params.get('tag') ?? '';
  const source = params.get('source') ?? '';
  const feature = (params.get('feature') ?? '') as FeatureKey;
  const sort = (params.get('sort') ?? 'updated') as SortKey;
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);

  const [inputVal, setInputVal] = useState(q);
  useEffect(() => {
    setInputVal(q);
  }, [q]);

  const load = () => {
    setError(null);
    Promise.all([api.getAllModules(), api.getCategories()])
      .then(([mods, cats]) => {
        setModules(mods);
        setCategories(cats);
      })
      .catch((e) => setError(e instanceof Error ? e : new Error(String(e))));
  };

  useEffect(() => {
    document.title = `${t('发现模块')} · B-box Modules`;
    load();
  }, [t]);

  const updateParam = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (!v) next.delete(k);
      else next.set(k, v);
    }
    if (!('page' in patch)) next.delete('page');
    setParams(next, { replace: true });
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (inputVal.trim() !== q) {
        updateParam({ q: inputVal.trim() || null });
      }
    }, 180);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputVal]);

  const sources = useMemo(() => {
    if (!modules) return [];
    const map = new Map<string, number>();
    for (const m of modules) {
      map.set(m.author, (map.get(m.author) ?? 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [modules]);

  const filtered = useMemo(() => {
    if (!modules) return [];
    let list = modules;
    if (category) {
      list = list.filter((m) => m.category.slug === category || m.category.id === category);
    }
    if (tag) {
      const low = tag.toLowerCase();
      list = list.filter((m) => m.tags.some((tg) => tg.toLowerCase() === low));
    }
    if (source) {
      list = list.filter((m) => m.author === source);
    }
    if (feature === 'panel') list = list.filter((m) => m.hasPanel);
    else if (feature === 'scripts') list = list.filter((m) => m.hasScripts);
    else if (feature === 'mitm') list = list.filter((m) => m.hasMitm);
    else if (feature === 'rules-only') list = list.filter((m) => !m.hasScripts && !m.hasMitm);

    if (q) {
      const terms = expandSearchTerms(q);
      list = list.filter((m) =>
        terms.some(
          (term) =>
            m.name.toLowerCase().includes(term) ||
            m.description.toLowerCase().includes(term) ||
            m.author.toLowerCase().includes(term) ||
            m.slug.toLowerCase().includes(term) ||
            m.tags.some((tg) => tg.toLowerCase().includes(term)),
        ),
      );
    }

    const sorted = [...list];
    if (sort === 'name') {
      sorted.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN'));
    } else if (sort === 'featured') {
      sorted.sort(
        (a, b) =>
          Number(b.isFeatured) - Number(a.isFeatured) ||
          Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
      );
    } else {
      sorted.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    }
    return sorted;
  }, [modules, category, tag, source, feature, q, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);
  const hasFilters = Boolean(q || category || tag || source || feature || sort !== 'updated');

  const clearAll = () => {
    setInputVal('');
    setParams({}, { replace: true });
  };

  return (
    <Container size="wide" className="py-8 sm:py-10">
      {/* Page header */}
      <div className="mb-6">
        <div className="flex items-center gap-2">
          <span className="eyebrow">{t('发现模块')}</span>
          <span className="rounded-full border border-[var(--line-accent-28)] bg-[var(--tint-accent-10)] px-2 py-0.5 font-mono text-[10px] text-accent-soft">
            .bbmd v1 only
          </span>
        </div>
        <h1 className="mt-2 text-[1.75rem] font-semibold tracking-[-0.024em] sm:text-[2.2rem]">
          {t('模块目录')}
        </h1>
        <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted sm:text-[14.5px]">
          {t('按分类、能力特性、标签与关键词筛选 B-box .bbmd 模块。所有筛选条件写入 URL，可直接分享。')}
        </p>
      </div>

      {/* Search + toolbar */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint"
            aria-hidden="true"
          />
          <input
            type="search"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder={t('搜索模块名称、作者、标签或能力…')}
            className="h-11 w-full rounded-[var(--radius-md)] border border-line bg-raised pl-10 pr-10 text-[14px] text-fg placeholder:text-faint focus:border-accent focus:outline-none"
          />
          {inputVal && (
            <button
              type="button"
              onClick={() => {
                setInputVal('');
                updateParam({ q: null });
              }}
              aria-label={t('清空搜索')}
              className="absolute right-2.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-faint hover:bg-raised-hover hover:text-fg"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label={t('排序')}
            value={sort}
            onChange={(e) => updateParam({ sort: e.target.value === 'updated' ? null : e.target.value })}
            className="h-11 rounded-[var(--radius-md)] border border-line bg-raised px-3.5 text-[13px] text-fg focus:border-accent focus:outline-none"
          >
            <option value="updated">{t('最近更新排序')}</option>
            <option value="featured">{t('精选优先')}</option>
            <option value="name">{t('名称排序')}</option>
          </select>

          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className={cn(
              'inline-flex h-11 items-center gap-2 rounded-[var(--radius-md)] border px-3.5 text-[13px] font-medium transition-colors',
              filtersOpen
                ? 'border-[var(--line-accent-32)] bg-[var(--tint-accent-10)] text-accent-soft'
                : 'border-line bg-raised text-muted hover:text-fg',
            )}
          >
            <SlidersHorizontal className="size-4" />
            <span>{t('分类')}</span>
          </button>
        </div>
      </div>

      {/* Filter Panel */}
      {filtersOpen && (
        <div
          id="categories"
          className="mb-6 space-y-4 rounded-[var(--radius-lg)] border border-line bg-raised/70 p-4 sm:p-5"
        >
          {/* Categories */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">
              {t('分类')}
            </span>
            <button
              type="button"
              onClick={() => updateParam({ category: null })}
              className={cn(
                'rounded-full border px-3 py-1 text-[12px] transition-colors',
                !category
                  ? 'border-[var(--line-accent-45)] bg-[var(--tint-accent-12)] text-accent-soft'
                  : 'border-line bg-inset text-muted hover:border-line-strong hover:text-fg',
              )}
            >
              {t('全部')}
            </button>
            {categories.map((c) => {
              const active = category === c.slug;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => updateParam({ category: active ? null : c.slug })}
                  className={cn(
                    'rounded-full border px-3 py-1 text-[12px] transition-colors',
                    active
                      ? 'border-[var(--line-accent-45)] bg-[var(--tint-accent-12)] text-accent-soft'
                      : 'border-line bg-inset text-muted hover:border-line-strong hover:text-fg',
                  )}
                >
                  {t(c.name)}
                  <span className="ml-1.5 font-mono text-[10.5px] opacity-70">{c.moduleCount}</span>
                </button>
              );
            })}
          </div>

          {/* Capabilities & Sources */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">
                {t('功能特性')}
              </span>
              {(
                [
                  ['', t('全部')],
                  ['rules-only', t('纯规则（无脚本）')],
                  ['mitm', t('含 MITM 主机')],
                  ['scripts', t('含脚本 [Scripts]')],
                  ['panel', t('含面板 [Panel]')],
                ] as [FeatureKey, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => updateParam({ feature: key || null })}
                  className={cn(
                    'rounded-full border px-2.5 py-1 text-[11.5px] transition-colors',
                    feature === key
                      ? 'border-[var(--line-accent-45)] bg-[var(--tint-accent-12)] text-accent-soft'
                      : 'border-line bg-inset text-muted hover:border-line-strong hover:text-fg',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {sources.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">
                  {t('来源')} ({sources.length})
                </span>
                {(showAllSources ? sources : sources.slice(0, 10)).map(([author, count]) => {
                  const active = source === author;
                  return (
                    <button
                      key={author}
                      type="button"
                      onClick={() => updateParam({ source: active ? null : author })}
                      className={cn(
                        'rounded-full border px-2.5 py-1 text-[11.5px] transition-colors',
                        active
                          ? 'border-[var(--line-accent-45)] bg-[var(--tint-accent-12)] text-accent-soft'
                          : 'border-line bg-inset text-muted hover:border-line-strong hover:text-fg',
                      )}
                    >
                      {author} ({count})
                    </button>
                  );
                })}
                {sources.length > 10 && (
                  <button
                    type="button"
                    onClick={() => setShowAllSources((v) => !v)}
                    className="rounded-full border border-line bg-raised px-2.5 py-1 text-[11px] text-accent-soft hover:border-line-strong"
                  >
                    {showAllSources ? '收起' : `+${sources.length - 10} 更多`}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Active filter summary */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-[12px] text-faint">
        <p className="tabular-nums">
          {t('共 {n} 个模块 · 第 {page}/{pages} 页', {
            n: filtered.length,
            page: safePage,
            pages: totalPages,
          })}
        </p>
        {hasFilters && (
          <div className="flex flex-wrap items-center gap-1.5">
            {tag && (
              <button
                type="button"
                onClick={() => updateParam({ tag: null })}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--line-accent-32)] bg-[var(--tint-accent-10)] px-2.5 py-0.5 text-[11px] text-accent-soft"
              >
                #{tag}
                <X className="size-3" />
              </button>
            )}
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex items-center gap-1 rounded-full border border-line bg-raised px-2.5 py-0.5 text-[11px] text-muted hover:text-fg"
            >
              <RotateCcw className="size-3" />
              {t('重置筛选')}
            </button>
          </div>
        )}
      </div>

      {/* Results grid */}
      {error ? (
        <ErrorState error={error} onRetry={load} />
      ) : !modules ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : pageItems.length === 0 ? (
        <EmptyState
          title={t('没有符合条件的模块')}
          description={t('换一个关键词，或清除筛选条件重新浏览。')}
          action={
            <Button variant="secondary" size="sm" onClick={clearAll}>
              {t('清除全部')}
            </Button>
          }
        />
      ) : (
        <div className="grid items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pageItems.map((mod) => (
            <ModuleCard key={mod.id} module={mod} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={safePage <= 1}
            onClick={() => updateParam({ page: String(safePage - 1) })}
          >
            <ChevronLeft className="size-4" />
            {t('上一页')}
          </Button>
          <span className="px-3 font-mono text-[12px] text-faint">
            {safePage} / {totalPages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={safePage >= totalPages}
            onClick={() => updateParam({ page: String(safePage + 1) })}
          >
            {t('下一页')}
            <ChevronRight className="size-4" />
          </Button>
        </nav>
      )}
    </Container>
  );
}
