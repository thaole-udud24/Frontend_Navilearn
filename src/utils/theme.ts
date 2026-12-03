import { useSyncExternalStore } from 'react';

// Single source of truth for light/dark mode across Landing, Auth, Student, and Admin.
// Both `data-theme="light|dark"` and `.dark` on <html> are kept in sync so every CSS token
// and Tailwind `dark:` variant updates together. index.html applies the same key inline before
// first paint to prevent FOUC — keep STORAGE_KEY in sync with that inline script.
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
  if (typeof document === 'undefined') return 'light';
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr === 'dark' || attr === 'light') return attr;
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function setDomTheme(mode: ThemeMode) {
  const root = document.documentElement;
  root.setAttribute('data-theme', mode);
  root.classList.toggle('dark', mode === 'dark');
  root.style.colorScheme = mode;
}

export function applyTheme(mode: ThemeMode): void {
  setDomTheme(mode);
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // best-effort only; the attribute/class is still applied for this page view.
  }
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
