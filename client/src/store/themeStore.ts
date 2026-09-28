import { create } from 'zustand'
import { readPref, writePref } from '../lib/prefs'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'lift-log:theme'

export function getInitialTheme(): Theme {
  const stored = readPref(STORAGE_KEY)
  if (stored === 'light' || stored === 'dark') return stored
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/*
 * Both values are `--mat` for their theme, and the dark one is load-bearing: `#15171a` shipped here
 * for months, which is the exact blue-black `index.css` documents as the rejected first cut of the
 * ramp. Keep these in step with `--mat-200` / `--mat-900`, the two `<meta name="theme-color">` tags
 * in `index.html`, and the manifest's theme/background colour in `vite.config.ts`.
 */
const STATUS_BAR_COLOR: Record<Theme, string> = { light: '#d5d2ca', dark: '#1a1917' }

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  writePref(STORAGE_KEY, theme)

  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.setAttribute('content', STATUS_BAR_COLOR[theme])
  })
}

interface ThemeState {
  theme: Theme
  toggleTheme: () => void
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: getInitialTheme(),
  toggleTheme: () => {
    const next: Theme = get().theme === 'dark' ? 'light' : 'dark'
    applyTheme(next)
    set({ theme: next })
  },
}))
