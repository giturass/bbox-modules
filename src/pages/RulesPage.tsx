import { useEffect, useMemo, useState } from 'react';
import { Code2, Copy, ExternalLink, FileJson, Search } from 'lucide-react';
import type { RuleSetItem } from '../../shared/types';
import { api } from '../lib/api';
import { copyToClipboard, expandSearchTerms, formatDate } from '../lib/utils';
import { useI18n } from '../i18n';
import { toast } from '../components/ToastHost';
import { Badge, Container, EmptyState } from '../components/Ui';

export function RulesPage() {
  const { t } = useI18n();
  const [rulesets, setRulesets] = useState<RuleSetItem[]>([]);
  const [q, setQ] = useState('');
  const [source, setSource] = useState('');

  useEffect(() => {
    document.title = `${t('分流规则集')} · B-box Modules`;
    api.getRuleSets().then(setRulesets).catch(() => {});
  }, [t]);

  const sources = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of rulesets) {
      const k = `${r.sourceOwner}/${r.sourceRepo}`;
      map.set(k, (map.get(k) ?? 0) + 1);
    }
    return [...map.entries()];
  }, [rulesets]);

  const filtered = useMemo(() => {
    let list = rulesets;
    if (source) list = list.filter((r) => `${r.sourceOwner}/${r.sourceRepo}` === source);
    if (q.trim()) {
      const terms = expandSearchTerms(q);
      list = list.filter((r) =>
        terms.some(
          (term) =>
            r.name.toLowerCase().includes(term) ||
            r.tag.toLowerCase().includes(term) ||
            r.description.toLowerCase().includes(term) ||
            r.category.toLowerCase().includes(term),
        ),
      );
    }
    return list;
  }, [rulesets, q, source]);

  const copy = async (text: string, label: string) => {
    const ok = await copyToClipboard(text);
    toast.show(ok ? label : t('复制失败'), undefined, ok ? 'success' : 'danger');
  };

  const makeRuleSetJson = (rs: RuleSetItem) =>
    JSON.stringify(
      {
        tag: rs.tag,
        type: 'remote',
        format: rs.format,
        url: rs.url,
        update_interval: '1d',
      },
      null,
      2,
    );

  const makeBbmdWrapper = (rs: RuleSetItem) =>
    JSON.stringify(
      {
        format: 'b-box-module',
        version: 1,
        name: rs.name,
        description: rs.description,
        route: {
          rule_set: [
            {
              tag: rs.tag,
              type: 'remote',
              format: rs.format,
              url: rs.url,
              update_interval: '1d',
            },
          ],
          rules: [
            {
              rule_set: rs.tag,
              action: 'sniff',
            },
          ],
        },
      },
      null,
      2,
    );

  return (
    <Container size="wide" className="py-8 sm:py-10">
      <div className="mb-6">
        <span className="eyebrow">{t('规则集')}</span>
        <h1 className="mt-2 text-[1.75rem] font-semibold tracking-[-0.024em] sm:text-[2.2rem]">
          {t('分流规则集')}
        </h1>
        <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted sm:text-[14.5px]">
          {t(
            '浏览 B-box / sing-box 原生 remote 规则集（.srs / .json），一键复制 URL 或 route.rule_set JSON 片段。',
          )}
        </p>
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('搜索规则集名称、tag 或来源')}
            className="h-11 w-full rounded-[var(--radius-md)] border border-line bg-raised pl-10 pr-4 text-[14px] text-fg placeholder:text-faint focus:border-accent focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSource('')}
            className={`rounded-full border px-3 py-1.5 text-[12px] ${
              !source
                ? 'border-[var(--line-accent-45)] bg-[var(--tint-accent-12)] text-accent-soft'
                : 'border-line bg-raised text-muted hover:text-fg'
            }`}
          >
            {t('全部')} ({rulesets.length})
          </button>
          {sources.map(([k, count]) => (
            <button
              key={k}
              type="button"
              onClick={() => setSource(source === k ? '' : k)}
              className={`rounded-full border px-3 py-1.5 text-[12px] ${
                source === k
                  ? 'border-[var(--line-accent-45)] bg-[var(--tint-accent-12)] text-accent-soft'
                  : 'border-line bg-raised text-muted hover:text-fg'
              }`}
            >
              {k} ({count})
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="没有匹配的规则集" description="换一个关键词或切换来源试试。" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((rs) => (
            <article
              key={rs.id}
              className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-line bg-raised p-5 card-hover card-spotlight"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="eyebrow">{rs.category}</span>
                    <Badge mono tone="outline">
                      .{rs.format === 'binary' ? 'srs' : 'json'}
                    </Badge>
                    <Badge mono tone="neutral">
                      {rs.ruleCount.toLocaleString()} rules
                    </Badge>
                  </div>
                  <h2 className="mt-1.5 text-[15.5px] font-semibold text-fg">{rs.name}</h2>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-accent-soft">{rs.tag}</p>
                </div>
                <a
                  href={rs.repositoryUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label="Open repository"
                  className="rounded-full p-1.5 text-faint hover:bg-inset hover:text-fg"
                >
                  <ExternalLink className="size-3.5" />
                </a>
              </div>

              <p className="line-clamp-2 text-[12.5px] leading-relaxed text-muted">
                {rs.description}
              </p>

              <div className="mt-auto space-y-2.5 border-t border-line pt-3">
                <p className="flex items-center justify-between text-[11px] text-faint">
                  <span>
                    {rs.sourceOwner}/{rs.sourceRepo}
                  </span>
                  <time>{formatDate(rs.updatedAt)}</time>
                </p>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => copy(rs.url, t('已复制'))}
                    className="inline-flex h-8 items-center gap-1 rounded-full bg-fg px-3 text-[11px] font-semibold text-canvas hover:opacity-90"
                  >
                    <Copy className="size-3" />
                    {t('复制链接')}
                  </button>
                  <button
                    type="button"
                    onClick={() => copy(makeRuleSetJson(rs), t('已复制'))}
                    className="inline-flex h-7 items-center gap-1 rounded-full border border-line bg-surface px-2.5 text-[11px] text-muted hover:border-line-strong hover:text-fg"
                  >
                    <Code2 className="size-3" />
                    {t('复制 JSON 片段')}
                  </button>
                  <button
                    type="button"
                    onClick={() => copy(makeBbmdWrapper(rs), t('已复制'))}
                    className="inline-flex h-7 items-center gap-1 rounded-full border border-line bg-surface px-2.5 text-[11px] text-muted hover:border-line-strong hover:text-fg"
                  >
                    <FileJson className="size-3" />
                    {t('生成 .bbmd')}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </Container>
  );
}
