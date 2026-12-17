import { useCallback, useSyncExternalStore } from 'react';
import { siteConfig } from '../config/site';

export type ThemeMode = 'dark' | 'light' | 'system';
export type ResolvedTheme = 'dark' | 'light';

const STORAGE_KEY = 'bbox-modules:theme:v1';
const MEDIA_QUERY = '(prefers-color-scheme: dark)';
const listeners = new Set<() => void>();

function readInitialMode(): ThemeMode {
  if (typeof window === 'undefined') return siteConfig.defaultTheme;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'dark' || stored === 'light' || stored === 'system') return stored;
  } catch {
    // ignore storage restrictions
  }
  return siteConfig.defaultTheme;
}

let currentMode: ThemeMode = readInitialMode();

function systemPrefersDark(): boolean {
  return (
    typeof window === 'undefined' ||
    !window.matchMedia ||
    window.matchMedia(MEDIA_QUERY).matches
  );
}

function resolveTheme(mode: ThemeMode): ResolvedTheme {
  return mode === 'system' ? (systemPrefersDark() ? 'dark' : 'light') : mode;
}

function applyTheme(mode: ThemeMode) {
  if (typeof document === 'undefined') return;
  const resolved = resolveTheme(mode);
  const el = document.documentElement;
  const changed = el.dataset.theme !== resolved;
  if (changed) {
    el.setAttribute('data-theme-switching', '');
    const clear = () => el.removeAttribute('data-theme-switching');
    requestAnimationFrame(() => requestAnimationFrame(clear));
    window.setTimeout(clear, 220);
    el.dataset.theme = resolved;
  }
  el.style.colorScheme = resolved;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = resolved === 'dark' ? '#0B0D12' : '#F6F7FA';
  listeners.forEach((fn) => fn());
}

export function setThemeMode(mode: ThemeMode) {
  currentMode = mode;
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // ignore
  }
  applyTheme(mode);
}

export function initTheme() {
  applyTheme(currentMode);
  if (typeof window !== 'undefined' && window.matchMedia) {
    const mq = window.matchMedia(MEDIA_QUERY);
    const onChange = () => {
      if (currentMode === 'system') applyTheme(currentMode);
    };
    mq.addEventListener?.('change', onChange);
  }
}

export function useTheme() {
  const snapshot = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => `${currentMode}:${resolveTheme(currentMode)}`,
    () => `${currentMode}:${resolveTheme(currentMode)}`,
  );

  const mode = snapshot.slice(0, snapshot.indexOf(':')) as ThemeMode;
  const resolved: ResolvedTheme = snapshot.endsWith('dark') ? 'dark' : 'light';

  const setMode = useCallback((next: ThemeMode) => setThemeMode(next), []);
  const toggle = useCallback(() => {
    setThemeMode(resolveTheme(currentMode) === 'dark' ? 'light' : 'dark');
  }, []);

  return { mode, resolved, setMode, toggle };
}
