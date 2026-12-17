import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Layers, ListChecks, Upload } from 'lucide-react';
import type { ModuleItem } from '../../shared/types';
import { api } from '../lib/api';
import { copyToClipboard, downloadTextFile, toAbsoluteUrl } from '../lib/utils';
import { favoritesStore, useFavorites } from '../hooks/useFavorites';
import { useI18n } from '../i18n';
import { toast } from '../components/ToastHost';
import { ModuleCard } from '../components/ModuleCard';
import { Button, ButtonLink, Container, EmptyState } from '../components/Ui';

export function FavoritesPage() {
  const { t } = useI18n();
  const favs = useFavorites();
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = `${t('我的收藏')} · B-box Modules`;
    api.getAllModules().then(setModules).catch(() => {});
  }, [t]);

  const savedModules = useMemo(() => {
    const byId = new Map(modules.map((m) => [m.id, m]));
    return favs
      .map((f) => byId.get(f.moduleId))
      .filter((m): m is ModuleItem => Boolean(m));
  }, [favs, modules]);

  const onExport = () => {
    const json = favoritesStore.exportBackup();
    downloadTextFile(`bbox-favorites-${new Date().toISOString().slice(0, 10)}.json`, json);
    toast.show(t('导出收藏 JSON'), undefined, 'success');
  };

  const onImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = favoritesStore.importBackup(text);
      toast.show(
        t('导入收藏 JSON'),
        `+${res.added} / ${res.duplicates} duplicates skipped`,
        'success',
      );
    } catch (err) {
      toast.show(
        t('导入收藏 JSON'),
        err instanceof Error ? err.message : 'Invalid JSON',
        'danger',
      );
    }
  };

  const onCopyBatch = async () => {
    const urls = savedModules.map((m) => toAbsoluteUrl(m.rawUrl)).join('\n');
    const ok = await copyToClipboard(urls);
    toast.show(
      ok ? t('已复制导入链接') : t('复制失败'),
      ok ? `${savedModules.length} .bbmd URLs` : undefined,
      ok ? 'success' : 'danger',
    );
  };

  const collectionLink = `/collection?ids=${encodeURIComponent(
    savedModules.map((m) => m.slug).join(','),
  )}`;

  return (
    <Container size="wide" className="py-8 sm:py-10">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow">{t('收藏')}</span>
          <h1 className="mt-2 text-[1.75rem] font-semibold tracking-[-0.024em] sm:text-[2.2rem]">
            {t('我的收藏')} ({savedModules.length})
          </h1>
          <p className="mt-2 text-[13.5px] text-muted">
            {t('保存在本机浏览器的 B-box .bbmd 模块收藏。')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedModules.length > 0 && (
            <>
              <Button variant="primary" size="sm" onClick={onCopyBatch}>
                <ListChecks className="size-3.5" />
                {t('批量复制导入链接')}
              </Button>
              <ButtonLink to={collectionLink} variant="secondary" size="sm">
                <Layers className="size-3.5" />
                {t('在合集中打开')}
              </ButtonLink>
            </>
          )}
          <Button variant="outline" size="sm" onClick={onExport}>
            <Download className="size-3.5" />
            {t('导出收藏 JSON')}
          </Button>
          <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
            <Upload className="size-3.5" />
            {t('导入收藏 JSON')}
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={onImportFile}
            className="hidden"
          />
        </div>
      </div>

      {savedModules.length === 0 ? (
        <EmptyState
          title={t('还没有收藏任何模块')}
          description="在模块卡片或详情页点击收藏，之后可在这里一键批量复制导入链接或合并为 .bbmd 合集。"
          action={
            <ButtonLink to="/discover" variant="primary" size="sm">
              {t('去发现模块')}
            </ButtonLink>
          }
        />
      ) : (
        <div className="grid items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {savedModules.map((mod) => (
            <ModuleCard key={mod.id} module={mod} />
          ))}
        </div>
      )}
    </Container>
  );
}
