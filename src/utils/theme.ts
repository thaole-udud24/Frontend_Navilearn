import { useSyncExternalStore } from 'react';

// Single source of truth for light/dark mode. The `.dark` class on <html> drives every CSS token
// (src/styles/tailwind.css). Per-browser display preference, so localStorage (not the account) is
// the right place for it. index.html applies the same key inline before first paint, so there is
// no light->dark flash on refresh — keep STORAGE_KEY in sync with that inline script.
const STORAGE_KEY = 'navilearn-theme';
export type ThemeMode = 'light' | 'dark';

const listeners = new Set<() => void>();

export function getStoredTheme(): ThemeMode {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === 'dark' || v === 'light') return v;
  } catch {
    // private browsing / blocked storage — fall back to light.
  }
  return 'light';
}

function currentTheme(): ThemeMode {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function setDomTheme(mode: ThemeMode) {
  const root = document.documentElement;
  root.classList.toggle('dark', mode === 'dark');
  root.style.colorScheme = mode;
}

/** Applies a theme everywhere at once. Transitions are suspended for one frame so every surface
 * (cards, borders, inputs…) switches in the same paint instead of each fading at its own speed. */
export function applyTheme(mode: ThemeMode): void {
  const root = document.documentElement;
  root.classList.add('theme-switching');
  setDomTheme(mode);
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // best-effort only; the class is still applied for this page view.
  }
  // Force a style flush, then re-enable transitions on the next frame.
  void root.offsetHeight;
  requestAnimationFrame(() => root.classList.remove('theme-switching'));
  listeners.forEach((l) => l());
}

export function toggleTheme(): void {
  applyTheme(currentTheme() === 'dark' ? 'light' : 'dark');
}

// Keep several open tabs in sync.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY) return;
    setDomTheme(getStoredTheme());
    listeners.forEach((l) => l());
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** React binding for the theme — every consumer re-renders together when it changes. */
export function useTheme(): ThemeMode {
  return useSyncExternalStore(subscribe, currentTheme, () => 'light');
}
