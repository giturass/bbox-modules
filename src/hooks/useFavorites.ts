import { useSyncExternalStore } from 'react';

export interface FavoriteRecord {
  moduleId: string;
  addedAt: string;
  moduleName?: string;
}

const STORAGE_KEY = 'bbox-modules:favorites:v1';
const BACKUP_FORMAT = 'bbox-modules:favorites';
const BACKUP_VERSION = 1;
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_ITEMS = 10_000;

const listeners = new Set<() => void>();
const EMPTY: FavoriteRecord[] = [];
let cache: FavoriteRecord[] | null = null;

function readStorage(): FavoriteRecord[] {
  if (typeof window === 'undefined') return EMPTY;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is FavoriteRecord =>
        typeof x === 'object' &&
        x !== null &&
        typeof x.moduleId === 'string' &&
        typeof x.addedAt === 'string',
    );
  } catch {
    return [];
  }
}

function getSnapshot(): FavoriteRecord[] {
  if (cache === null) cache = readStorage();
  return cache;
}

function commit(next: FavoriteRecord[]): boolean {
  cache = next;
  let persisted = false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    persisted = true;
  } catch {
    persisted = false;
  }
  listeners.forEach((fn) => fn());
  return persisted;
}

export const favoritesStore = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  getSnapshot,
  toggle(moduleId: string, moduleName?: string): { active: boolean; persisted: boolean } {
    const current = getSnapshot();
    const exists = current.some((x) => x.moduleId === moduleId);
    const next = exists
      ? current.filter((x) => x.moduleId !== moduleId)
      : [{ moduleId, addedAt: new Date().toISOString(), moduleName }, ...current];
    return { active: !exists, persisted: commit(next) };
  },
  remove(moduleId: string) {
    const current = getSnapshot();
    commit(current.filter((x) => x.moduleId !== moduleId));
  },
  exportBackup(): string {
    return JSON.stringify(
      {
        format: BACKUP_FORMAT,
        version: BACKUP_VERSION,
        favorites: getSnapshot(),
      },
      null,
      2,
    );
  },
  importBackup(raw: string): { added: number; duplicates: number } {
    if (raw.length > MAX_BYTES) throw new Error('Backup exceeds 2 MiB limit.');
    const parsed = JSON.parse(raw.replace(/^\uFEFF/, ''));
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      parsed.format !== BACKUP_FORMAT ||
      parsed.version !== BACKUP_VERSION ||
      !Array.isArray(parsed.favorites)
    ) {
      throw new Error('Invalid B-box favorites backup file.');
    }
    if (parsed.favorites.length > MAX_ITEMS) throw new Error('Too many favorites.');
    const current = getSnapshot();
    const seen = new Set(current.map((x) => x.moduleId));
    const merged = [...current];
    let added = 0;
    for (const item of parsed.favorites) {
      if (
        typeof item === 'object' &&
        item !== null &&
        typeof item.moduleId === 'string' &&
        item.moduleId.trim() &&
        typeof item.addedAt === 'string'
      ) {
        if (!seen.has(item.moduleId)) {
          seen.add(item.moduleId);
          merged.push({
            moduleId: item.moduleId,
            addedAt: item.addedAt,
            moduleName: typeof item.moduleName === 'string' ? item.moduleName : undefined,
          });
          added++;
        }
      }
    }
    if (added > 0) commit(merged);
    return { added, duplicates: parsed.favorites.length - added };
  },
};

export function useFavorites(): FavoriteRecord[] {
  return useSyncExternalStore(favoritesStore.subscribe, getSnapshot, () => EMPTY);
}

export function useIsFavorite(moduleId?: string): boolean {
  const list = useFavorites();
  return Boolean(moduleId && list.some((x) => x.moduleId === moduleId));
}
