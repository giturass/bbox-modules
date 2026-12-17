import type {
  AnnouncementItem,
  CategoryItem,
  HomeData,
  ModuleDetail,
  ModuleItem,
  RuleSetItem,
  RuleSetUpdateEntry,
  SiteStatus,
} from '../../shared/types';

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} loading ${url}`);
  }
  return (await res.json()) as T;
}

let modulesPromise: Promise<ModuleItem[]> | null = null;
let categoriesPromise: Promise<CategoryItem[]> | null = null;
let homePromise: Promise<HomeData> | null = null;
let rulesetsPromise: Promise<RuleSetItem[]> | null = null;
let rulesetUpdatesPromise: Promise<RuleSetUpdateEntry[]> | null = null;
let announcementsPromise: Promise<AnnouncementItem[]> | null = null;
const detailCache = new Map<string, Promise<ModuleDetail>>();

export const api = {
  getHome(): Promise<HomeData> {
    if (!homePromise) {
      homePromise = fetchJson<HomeData>('/data/home.json').catch((e) => {
        homePromise = null;
        throw e;
      });
    }
    return homePromise;
  },
  getAllModules(): Promise<ModuleItem[]> {
    if (!modulesPromise) {
      modulesPromise = fetchJson<ModuleItem[]>('/data/modules.json').catch((e) => {
        modulesPromise = null;
        throw e;
      });
    }
    return modulesPromise;
  },
  getCategories(): Promise<CategoryItem[]> {
    if (!categoriesPromise) {
      categoriesPromise = fetchJson<CategoryItem[]>('/data/categories.json').catch((e) => {
        categoriesPromise = null;
        throw e;
      });
    }
    return categoriesPromise;
  },
  getModuleDetail(slug: string): Promise<ModuleDetail> {
    const existing = detailCache.get(slug);
    if (existing) return existing;
    const p = fetchJson<ModuleDetail>(`/data/details/${encodeURIComponent(slug)}.json`).catch((e) => {
      detailCache.delete(slug);
      throw e;
    });
    detailCache.set(slug, p);
    return p;
  },
  getRuleSets(): Promise<RuleSetItem[]> {
    if (!rulesetsPromise) {
      rulesetsPromise = fetchJson<RuleSetItem[]>('/data/rulesets.json').catch((e) => {
        rulesetsPromise = null;
        throw e;
      });
    }
    return rulesetsPromise;
  },
  getRuleSetUpdates(): Promise<RuleSetUpdateEntry[]> {
    if (!rulesetUpdatesPromise) {
      rulesetUpdatesPromise = fetchJson<RuleSetUpdateEntry[]>('/data/ruleset-updates.json').catch((e) => {
        rulesetUpdatesPromise = null;
        throw e;
      });
    }
    return rulesetUpdatesPromise;
  },
  getAnnouncements(): Promise<AnnouncementItem[]> {
    if (!announcementsPromise) {
      announcementsPromise = fetchJson<AnnouncementItem[]>('/data/announcements.json').catch((e) => {
        announcementsPromise = null;
        throw e;
      });
    }
    return announcementsPromise;
  },
  async getStatus(): Promise<SiteStatus | null> {
    try {
      return await fetchJson<SiteStatus>('/data/status.json');
    } catch {
      return null;
    }
  },
};
