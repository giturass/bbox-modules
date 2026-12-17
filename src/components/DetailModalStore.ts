import { useSyncExternalStore } from 'react';

let activeSlug: string | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((fn) => fn());
}

export function openModuleDetail(slug: string) {
  if (activeSlug !== slug) {
    activeSlug = slug;
    emit();
  }
}

export function closeModuleDetail() {
  if (activeSlug !== null) {
    activeSlug = null;
    emit();
  }
}

export function useModuleDetailSlug(): string | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => activeSlug,
    () => null,
  );
}
