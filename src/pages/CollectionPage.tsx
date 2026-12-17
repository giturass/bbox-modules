import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Layers,
  ListChecks,
  Plus,
  Search,
  Share2,
  Trash2,
} from 'lucide-react';
import { mergeBbmdModules, type MergeBbmdResult } from '../../shared/bbmd';
import type { ModuleItem } from '../../shared/types';
import { api } from '../lib/api';
import {
  cn,
  copyToClipboard,
  downloadTextFile,
  expandSearchTerms,
  toAbsoluteUrl,
} from '../lib/utils';
import { useI18n } from '../i18n';
import { toast } from '../components/ToastHost';
import { Badge, Button, Container, VersionBadge } from '../components/Ui';

export function CollectionPage() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [query, setQuery] = useState('');
  const [customName, setCustomName] = useState('');
  const [merged, setMerged] = useState<MergeBbmdResult | null>(null);
  const [mergeError, setMergeError] = useState<string | null>(null);
  const [merging, setMerging] = useState(false);
  const [visibleCount, setVisibleCount] = useState(40);

  const selectedSlugs = useMemo(() => {
    const raw = params.get('ids') ?? '';
    return [...new Set(raw.split(',').map((s) => s.trim()).filter(Boolean))];
  }, [params]);

  useEffect(() => {
    document.title = `${t('模块合集')} · B-box Modules`;
    api.getAllModules().then(setModules).catch(() => {});
  }, [t]);

  const setSlugs = (next: string[]) => {
    const p = new URLSearchParams(params);
    if (next.length === 0) p.delete('ids');
    else p.set('ids', next.join(','));
    setParams(p, { replace: true });
  };

  const toggleSlug = (slug: string) => {
    if (selectedSlugs.includes(slug)) {
      setSlugs(selectedSlugs.filter((s) => s !== slug));
    } else {
      setSlugs([...selectedSlugs, slug]);
    }
  };

  const selectedModules = useMemo(
    () =>
      selectedSlugs
        .map((s) => modules.find((m) => m.slug === s))
        .filter((m): m is ModuleItem => Boolean(m)),
    [selectedSlugs, modules],
  );

  // Live merge whenever selection or customName changes
  useEffect(() => {
    if (selectedModules.length === 0) {
      setMerged(null);
      setMergeError(null);
      return;
    }
    let cancelled = false;
    setMerging(true);
    setMergeError(null);

    Promise.all(
      selectedModules.map(async (m) => {
        const res = await fetch(m.rawUrl);
        if (!res.ok) throw new Error(`Failed to fetch ${m.slug}.bbmd`);
        return { slug: m.slug, name: m.name, rawJson: await res.text() };
      }),
    )
      .then((sources) => {
        if (cancelled) return;
        const result = mergeBbmdModules(sources, { name: customName || undefined });
        setMerged(result);
      })
      .catch((err) => {
        if (!cancelled) {
          setMerged(null);
          setMergeError(err instanceof Error ? err.message : String(err));
        }
      })
      .finally(() => {
        if (!cancelled) setMerging(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedModules, customName]);

  const searchResults = useMemo(() => {
    if (!query.trim()) return modules;
    const terms = expandSearchTerms(query);
    return modules.filter((m) =>
      terms.some(
        (term) =>
          m.name.toLowerCase().includes(term) ||
          m.description.toLowerCase().includes(term) ||
          m.tags.some((tg) => tg.toLowerCase().includes(term)),
      ),
    );
  }, [modules, query]);

  const serverlessUrl = useMemo(() => {
    if (selectedSlugs.length === 0) return '';
    const qs = new URLSearchParams({ ids: selectedSlugs.join(',') });
    if (customName.trim()) qs.set('name', customName.trim());
    return toAbsoluteUrl(`/api/collection.bbmd?${qs.toString()}`);
  }, [selectedSlugs, customName]);

  const batchUrls = useMemo(
    () => selectedModules.map((m) => toAbsoluteUrl(m.rawUrl)).join('\n'),
    [selectedModules],
  );

  const sharePageUrl = useMemo(() => {
    if (selectedSlugs.length === 0) return toAbsoluteUrl('/collection');
    return toAbsoluteUrl(`/collection?ids=${encodeURIComponent(selectedSlugs.join(','))}`);
  }, [selectedSlugs]);

  const copyAction = async (text: string, title: string, desc?: string) => {
    const ok = await copyToClipboard(text);
    toast.show(ok ? title : t('复制失败'), ok ? desc : undefined, ok ? 'success' : 'danger');
  };

  return (
    <Container size="wide" className="py-8 sm:py-10">
      <div className="mb-8">
        <span className="eyebrow">{t('合集')}</span>
        <h1 className="mt-2 text-[1.75rem] font-semibold tracking-[-0.024em] sm:text-[2.2rem]">
          {t('模块合集')}
        </h1>
        <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted sm:text-[14.5px]">
          {t(
            '挑选任意多个 .bbmd 模块，自动隔离资源与面板命名冲突，生成单个合并后的 .bbmd 或批量导入链接。',
          )}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Selected & output */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-[var(--radius-xl)] border border-line bg-raised p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-[14.5px] font-semibold text-fg">
                <Layers className="size-4 text-accent" />
                {t('已选模块')} ({selectedModules.length})
              </h2>
              {selectedModules.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSlugs([])}
                  className="text-[12px] text-faint hover:text-danger"
                >
                  {t('清空')}
                </button>
              )}
            </div>

            {selectedModules.length === 0 ? (
              <p className="mt-4 rounded-[var(--radius-md)] border border-dashed border-line bg-inset/60 px-4 py-8 text-center text-[12.5px] text-faint">
                {t('还没有选择模块。在下方搜索并点击添加到合集。')}
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="自定义合集名称（可选）"
                  className="h-9 w-full rounded-[var(--radius-sm)] border border-line bg-inset px-3 text-[13px] text-fg placeholder:text-faint focus:border-accent focus:outline-none"
                />

                <ul className="divide-y divide-line rounded-[var(--radius-md)] border border-line bg-inset">
                  {selectedModules.map((mod) => (
                    <li
                      key={mod.slug}
                      className="flex items-center justify-between gap-2 px-3 py-2.5 text-[13px]"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-fg">{mod.name}</p>
                        <p className="truncate font-mono text-[10.5px] text-faint">{mod.slug}.bbmd</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleSlug(mod.slug)}
                        aria-label={`Remove ${mod.name}`}
                        className="rounded-full p-1.5 text-faint hover:bg-raised hover:text-danger"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>

                {mergeError && (
                  <div className="rounded-[var(--radius-sm)] border border-[var(--line-danger-35)] bg-[var(--tint-danger-08)] p-3 text-[12px] text-danger">
                    {mergeError}
                  </div>
                )}

                {merged && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone="success" mono>
                        b-box-module v1 ✓
                      </Badge>
                      <Badge tone="outline" mono>
                        {merged.validation.totalEntries} entries
                      </Badge>
                      {merged.validation.hasScripts && <Badge tone="warn">{t('含脚本')}</Badge>}
                      {merged.validation.hasPanel && (
                        <Badge tone="accent">
                          {t('含面板')} · {merged.validation.counts.panels}
                        </Badge>
                      )}
                    </div>

                    {merged.warnings.length > 0 && (
                      <div className="space-y-1 rounded-[var(--radius-sm)] border border-[var(--line-warn-35)] bg-[var(--tint-warn-08)] p-3 text-[11.5px] text-warn">
                        {merged.warnings.map((w, i) => (
                          <p key={i} className="flex items-start gap-1.5">
                            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                            <span>{w}</span>
                          </p>
                        ))}
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={merging}
                        onClick={() =>
                          copyAction(
                            serverlessUrl,
                            t('已复制导入链接'),
                            'Vercel Serverless 动态合并 .bbmd 地址',
                          )
                        }
                      >
                        <Copy className="size-3.5" />
                        {t('复制合集 URL')}
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={merging}
                        onClick={() => {
                          downloadTextFile('bbox-collection.bbmd', merged.json);
                          toast.show(t('下载合并 .bbmd'), 'bbox-collection.bbmd', 'success');
                        }}
                      >
                        <Download className="size-3.5" />
                        {t('下载合并 .bbmd')}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          copyAction(
                            batchUrls,
                            t('已复制'),
                            '可直接粘进 B-box「通过 URL 导入」批量导入',
                          )
                        }
                      >
                        <ListChecks className="size-3.5" />
                        {t('复制批量 URL')}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyAction(sharePageUrl, t('已复制分享链接'))}
                      >
                        <Share2 className="size-3.5" />
                        {t('分享此页')}
                      </Button>
                    </div>

                    <div className="rounded-[var(--radius-sm)] border border-line bg-inset px-3 py-2 font-mono text-[11px] break-all text-accent-soft">
                      {serverlessUrl}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {merged && (
            <div className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-inset">
              <div className="flex items-center justify-between border-b border-line bg-raised px-4 py-2.5 text-[11.5px]">
                <span className="font-mono text-faint">bbox-collection.bbmd 预览</span>
                <button
                  type="button"
                  onClick={() => copyAction(merged.json, t('已复制'))}
                  className="text-accent-soft hover:underline"
                >
                  Copy JSON
                </button>
              </div>
              <div className="code-well max-h-72 overflow-auto p-4 text-fg/85">
                <pre>
                  <code>{merged.json}</code>
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Right: Picker list */}
        <div className="space-y-4 lg:col-span-7">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('搜索要加入合集的模块')}
              className="h-11 w-full rounded-[var(--radius-md)] border border-line bg-raised pl-10 pr-4 text-[14px] text-fg placeholder:text-faint focus:border-accent focus:outline-none"
            />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {searchResults.slice(0, visibleCount).map((mod) => {
              const selected = selectedSlugs.includes(mod.slug);
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => toggleSlug(mod.slug)}
                  className={cn(
                    'flex flex-col gap-2 rounded-[var(--radius-lg)] border p-4 text-left transition-all duration-150',
                    selected
                      ? 'border-[var(--line-accent-45)] bg-[var(--tint-accent-10)]'
                      : 'border-line bg-raised hover:border-line-strong hover:bg-raised-hover',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="eyebrow">{t(mod.category.name)}</span>
                        <VersionBadge version={mod.version} />
                      </div>
                      <p className="mt-1 truncate text-[14px] font-semibold text-fg">{mod.name}</p>
                    </div>
                    <span
                      className={cn(
                        'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border',
                        selected
                          ? 'border-accent bg-accent text-canvas'
                          : 'border-line bg-inset text-faint',
                      )}
                    >
                      {selected ? <Check className="size-3.5" strokeWidth={2.5} /> : <Plus className="size-3.5" />}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-[12px] leading-relaxed text-muted">
                    {mod.description}
                  </p>
                </button>
              );
            })}
          </div>
          {searchResults.length > visibleCount && (
            <div className="pt-2 text-center">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setVisibleCount((n) => n + 40)}
              >
                加载更多（{visibleCount} / {searchResults.length}）
              </Button>
            </div>
          )}
        </div>
      </div>
    </Container>
  );
}
