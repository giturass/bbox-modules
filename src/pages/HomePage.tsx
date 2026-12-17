import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Layers,
  Package,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import type { CategoryItem, HomeData } from '../../shared/types';
import { api } from '../lib/api';
import { cn, formatDate, formatRelativeTime } from '../lib/utils';
import { useI18n } from '../i18n';
import { openModuleDetail } from '../components/DetailModalStore';
import { ModuleCard } from '../components/ModuleCard';
import { StatSheets, type StatSheetKind } from '../components/StatSheets';
import {
  ButtonLink,
  Container,
  ErrorState,
  getCategoryIcon,
  SectionHeader,
  SkeletonCard,
  VersionBadge,
} from '../components/Ui';

function CategoryTile({ category, rail = false }: { category: CategoryItem; rail?: boolean }) {
  const { t } = useI18n();
  const Icon = getCategoryIcon(category.icon);
  const to = `/discover?category=${encodeURIComponent(category.slug)}`;

  if (rail) {
    return (
      <Link
        to={to}
        className="group flex w-[220px] shrink-0 flex-col justify-between gap-6 rounded-[var(--radius-lg)] border border-line bg-raised p-4 card-hover card-spotlight"
      >
        <span className="flex size-9 items-center justify-center rounded-[var(--radius-xs)] border border-line bg-surface text-muted transition-colors group-hover:text-accent">
          <Icon className="size-4" strokeWidth={1.6} />
        </span>
        <span>
          <span className="flex items-baseline justify-between gap-2">
            <span className="text-[13.5px] font-medium text-fg">{t(category.name)}</span>
            <span className="font-mono text-[10.5px] tabular-nums text-faint">
              {String(category.moduleCount).padStart(2, '0')}
            </span>
          </span>
          <span className="mt-1.5 line-clamp-2 block text-[11.5px] leading-relaxed text-faint">
            {category.description}
          </span>
        </span>
      </Link>
    );
  }

  return (
    <Link
      to={to}
      className="group relative flex flex-col gap-3 rounded-[var(--radius-lg)] border border-line bg-raised p-5 card-hover card-spotlight"
    >
      <div className="flex items-start justify-between">
        <span className="flex size-10 items-center justify-center rounded-[var(--radius-sm)] border border-line bg-inset text-muted transition-colors duration-300 group-hover:border-[var(--line-accent-32)] group-hover:text-accent">
          <Icon className="size-[18px]" strokeWidth={1.7} />
        </span>
        <span className="rounded-full border border-line bg-inset px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-faint">
          {category.moduleCount}
        </span>
      </div>
      <div>
        <h3 className="flex items-center gap-1.5 text-[14.5px] font-semibold leading-snug">
          {t(category.name)}
          <ArrowUpRight className="size-3 text-faint opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-muted">
          {category.description}
        </p>
      </div>
    </Link>
  );
}

export function HomePage() {
  const { t } = useI18n();
  const [home, setHome] = useState<HomeData | null>(null);
  const [categories, setCategories] = useState<CategoryItem[] | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [sheet, setSheet] = useState<StatSheetKind | null>(null);

  const load = () => {
    setError(null);
    Promise.all([api.getHome(), api.getCategories()])
      .then(([h, c]) => {
        setHome(h);
        setCategories(c);
      })
      .catch((e) => setError(e instanceof Error ? e : new Error(String(e))));
  };

  useEffect(() => {
    document.title = 'B-box Modules';
    load();
  }, []);

  const topCategory = categories
    ? [...categories].sort((a, b) => b.moduleCount - a.moduleCount)[0]
    : undefined;

  const statCards: {
    label: string;
    value: string;
    hint: string;
    icon: typeof Layers;
    kind: StatSheetKind;
  }[] = [
    {
      label: t('模块总数'),
      value: home ? String(home.stats.modules) : '—',
      hint: t('已收录并公开'),
      icon: Package,
      kind: 'modules',
    },
    {
      label: t('分类'),
      value: home ? String(home.stats.categories) : '—',
      hint: topCategory ? t('最多：{name}', { name: t(topCategory.name) }) : t('按用途划分'),
      icon: Sparkles,
      kind: 'categories',
    },
    {
      label: t('模块来源'),
      value: home ? String(home.stats.authors) : '—',
      hint: t('已接入的上游仓库'),
      icon: Users,
      kind: 'sources',
    },
    {
      label: t('规则总数'),
      value: home ? String(home.rulesets.count) : '—',
      hint: home ? t('来自 {n} 个上游仓库', { n: home.rulesets.sources }) : t('分流规则集'),
      icon: Layers,
      kind: 'rulesets',
    },
  ];

  const aboutItems = [
    {
      title: t('独立索引'),
      body: t('严格对照 B-box 核心 ui_modules.go 规则校验，仅支持原生 JSON 模块（version 1）。'),
    },
    {
      title: t('一键导入'),
      body: t('复制直链或批量链接，直接粘贴到 B-box「配置 → 修改 → 脚本 → 模块 → 通过 URL 导入」。'),
    },
    {
      title: t('Serverless 合集'),
      body: t('挑选多个 .bbmd 自动处理资源隔离与面板绑定冲突，生成实时合并 URL 或本地下载。'),
    },
    {
      title: t('本地收藏'),
      body: t('收藏、语言与主题保存在本机浏览器，支持 JSON 备份导入导出与一键批量复制导入链接。'),
    },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="glow-field pointer-events-none absolute inset-x-0 top-0 h-[520px]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px"
          style={{
            background: 'linear-gradient(to right, transparent, var(--color-line-strong), transparent)',
          }}
        />
        <Container size="wide" className="relative">
          <div className="grid grid-cols-1 lg:grid-cols-12 lg:items-center lg:gap-x-10 lg:py-16 xl:gap-x-16 xl:py-20">
            <div className="enter flex flex-col items-center pb-12 pt-12 text-center sm:pb-16 sm:pt-16 lg:col-span-5 lg:items-start lg:pb-0 lg:pt-0 lg:text-left">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-raised/70 px-3 py-1.5 text-[11.5px] text-muted">
                <span className="size-1.5 rounded-full bg-ok" aria-hidden="true" />
                {t('独立 B-box .bbmd 模块索引')}
              </span>
              <h1 className="mt-6 max-w-[19ch] text-balance text-[2.3rem] font-semibold leading-[1.05] tracking-[-0.032em] sm:text-[3.1rem] lg:text-[3.3rem] xl:text-[3.8rem]">
                {t('让 B-box 模块')}
                <span className="block bg-[linear-gradient(180deg,var(--color-fg),var(--color-accent-soft))] bg-clip-text text-transparent">
                  {t('发现更简单')}
                </span>
              </h1>
              <p className="mt-5 max-w-[46ch] text-pretty text-[15px] leading-[1.72] text-muted sm:text-[16px]">
                {t(
                  '浏览、搜索、校验与收藏原生 B-box .bbmd JSON 模块，一键复制导入链接或合并为单个合集，无 Surge 兼容包袱。',
                )}
              </p>
              <div className="mt-8 flex w-full flex-col items-stretch gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-center lg:mt-9 lg:justify-start">
                <ButtonLink to="/discover" variant="primary" size="lg" fullWidth className="sm:w-auto">
                  {t('探索模块')}
                  <ArrowRight className="size-4" strokeWidth={1.9} />
                </ButtonLink>
                <ButtonLink
                  to="/discover#categories"
                  variant="secondary"
                  size="lg"
                  fullWidth
                  className="sm:w-auto"
                >
                  {t('浏览分类')}
                </ButtonLink>
                <ButtonLink to="/validator" variant="outline" size="lg" fullWidth className="sm:w-auto">
                  <ShieldCheck className="size-4 text-ok" />
                  {t('在线校验')}
                </ButtonLink>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="grid grid-cols-2 gap-2.5 pb-10 sm:gap-3 md:grid-cols-4 lg:grid-cols-2 lg:gap-3 lg:pb-0 xl:gap-4 2xl:grid-cols-4">
                {statCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.kind}
                      type="button"
                      onClick={() => setSheet(card.kind)}
                      aria-label={t('查看{label}', { label: card.label })}
                      className={cn(
                        'group rounded-[var(--radius-lg)] border border-line bg-raised p-4 text-left card-spotlight shadow-[var(--shadow-card)] transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-[var(--line-accent-32)] hover:shadow-[var(--shadow-raised)] active:scale-[0.98] lg:p-5',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] uppercase tracking-[0.1em] text-faint">
                          {card.label}
                        </p>
                        <Icon className="size-3.5 shrink-0 text-faint transition-colors group-hover:text-accent" />
                      </div>
                      <p className="mt-2.5 truncate font-mono text-[1.35rem] font-medium leading-none tabular-nums tracking-tight text-fg lg:text-[1.6rem]">
                        {card.value}
                      </p>
                      <p className="mt-1.5 truncate text-[10.5px] text-faint">{card.hint}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <p className="pb-8 text-center text-[10.5px] text-faint lg:pb-10">
            构建期自动校验 <code>format: "b-box-module"</code> v1，共 {home?.stats.modules ?? '—'} 个模块
          </p>
        </Container>
      </section>

      {error && (
        <Container size="wide" className="py-8">
          <ErrorState error={error} onRetry={load} />
        </Container>
      )}

      {/* 01 Categories */}
      <section id="categories" className="scroll-mt-24 pb-10 pt-10 sm:pb-12 sm:pt-14 lg:pb-16">
        <Container size="wide">
          <SectionHeader
            eyebrow={t('分类')}
            index="01"
            title={t('按用途浏览')}
            description={t('从 DNS 广告拦截到信息面板，全部严格通过 B-box v1 JSON 校验。')}
            action={{ label: t('参与筛选'), to: '/discover#categories' }}
          />
        </Container>

        <div className="mt-7 lg:mt-9">
          {!categories ? (
            <Container size="wide">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-[108px] animate-pulse rounded-[var(--radius-md)] bg-raised" />
                ))}
              </div>
            </Container>
          ) : (
            <>
              <div className="no-scrollbar w-full overflow-x-auto pb-2 lg:hidden">
                <ul className="flex w-max gap-3 px-5 sm:px-7">
                  {categories.map((cat) => (
                    <li key={cat.id} className="shrink-0">
                      <CategoryTile category={cat} rail />
                    </li>
                  ))}
                </ul>
              </div>
              <Container size="wide" className="hidden lg:block">
                <div className="grid grid-cols-3 gap-3">
                  {categories.map((cat) => (
                    <CategoryTile key={cat.id} category={cat} />
                  ))}
                </div>
              </Container>
            </>
          )}
        </div>
      </section>

      {/* 02 Recent updates */}
      <section className="py-10 sm:py-14 lg:py-16">
        <Container size="wide">
          <SectionHeader
            eyebrow={t('更新')}
            index="02"
            title={t('最近更新')}
            description={t('按发布倒序排列的 .bbmd 模块版本记录。')}
            action={{ label: t('查看全部更新'), to: '/updates' }}
          />
          <div className="mt-7 lg:mt-9">
            {!home ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-14 animate-pulse rounded bg-raised" />
                ))}
              </div>
            ) : (
              <ul className="divide-y divide-line border-y border-line">
                {home.recent.map((mod) => (
                  <li key={mod.id}>
                    <button
                      type="button"
                      onClick={() => openModuleDetail(mod.slug)}
                      className="group grid w-full grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1.5 py-4 text-left transition-colors duration-200 hover:bg-raised/40 sm:grid-cols-[240px_minmax(0,1fr)_auto] sm:gap-x-6 sm:px-2"
                    >
                      <span className="flex min-w-0 items-baseline gap-2">
                        <span className="truncate text-[13.5px] font-medium text-fg">
                          {mod.name}
                        </span>
                        <VersionBadge version={mod.version} />
                      </span>
                      <span className="col-span-2 min-w-0 truncate text-[12px] text-faint sm:col-span-1 sm:text-[12.5px]">
                        {mod.lastChange?.changelog ?? mod.description}
                      </span>
                      <span className="col-start-2 row-start-1 flex shrink-0 items-center gap-2 text-[11px] text-faint sm:col-start-3">
                        <time dateTime={mod.updatedAt} title={formatDate(mod.updatedAt)}>
                          {formatRelativeTime(mod.updatedAt)}
                        </time>
                        <ArrowRight className="size-3 -translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Container>
      </section>

      {/* 03 Library preview */}
      <section className="border-t border-line py-12 sm:py-14 lg:py-16">
        <Container size="wide">
          <SectionHeader
            eyebrow={t('模块库')}
            index="03"
            title={t('全部模块')}
            description={
              home
                ? t('共 {n} 个 .bbmd 模块', { n: home.total })
                : undefined
            }
            action={{ label: t('探索全部模块'), to: '/discover' }}
          />
          <div className="mt-7 lg:mt-9">
            {!home ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <SkeletonCard key={i} />
                ))}
              </div>
            ) : (
              <div className="grid items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {home.preview.map((mod) => (
                  <ModuleCard key={mod.id} module={mod} />
                ))}
              </div>
            )}
          </div>
          <div className="mt-8 flex flex-col items-start gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11.5px] leading-relaxed text-faint">
              所有模块均以原生 JSON <code>.bbmd</code> 托管，支持直链、批量 URL 与 Vercel Serverless 合集导入。
            </p>
            <ButtonLink to="/discover" variant="secondary" size="sm" className="shrink-0">
              {t('进入发现页')}
              <ArrowRight className="size-3.5" />
            </ButtonLink>
          </div>
        </Container>
      </section>

      {/* 04 About */}
      <section className="border-t border-line bg-surface/40 py-12 sm:py-14 lg:py-16">
        <Container size="wide">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-16">
            <div className="lg:sticky lg:top-24">
              <div className="mb-2.5 flex items-center gap-2">
                <span className="eyebrow">{t('关于平台')}</span>
                <span className="font-mono text-[10.5px] tabular-nums text-faint/70">04</span>
              </div>
              <h2 className="text-balance text-[1.5rem] font-semibold leading-[1.14] tracking-[-0.02em] sm:text-[1.9rem]">
                {t('一个专注 B-box 的模块索引。')}
              </h2>
              <p className="mt-3 text-pretty text-[13.5px] leading-relaxed text-muted">
                {t(
                  '拒绝 Surge 文本转换与历史包袱。只收录符合 format: "b-box-module" 的原生 JSON 模块，支持 Vercel 等 Serverless 零运维部署。',
                )}
              </p>
              <Link
                to="/help"
                className="tap-target group mt-5 inline-flex items-center gap-1.5 text-[12.5px] text-muted transition-colors hover:text-fg"
              >
                <span className="border-b border-transparent pb-0.5 group-hover:border-line-strong">
                  {t('使用说明')}
                </span>
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
            <dl className="grid gap-px overflow-hidden rounded-[var(--radius-xl)] border border-line bg-line sm:grid-cols-2">
              {aboutItems.map((item) => (
                <div key={item.title} className="bg-raised p-5 sm:p-6">
                  <dt className="text-[13.5px] font-semibold text-fg">{item.title}</dt>
                  <dd className="mt-1.5 text-pretty text-[12.5px] leading-relaxed text-muted">
                    {item.body}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </Container>
      </section>

      {sheet && <StatSheets kind={sheet} onClose={() => setSheet(null)} />}
    </>
  );
}
