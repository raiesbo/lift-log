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
 * Both values are `--ground` for their theme. Keep these in step with `--neutral-100` /
 * `--neutral-1000`, the two `<meta name="theme-color">` tags in `index.html`, the manifest's
 * theme/background colour in `vite.config.ts` and `GROUND` in `scripts/brand.ts` — a status bar that
 * disagrees with the ground paints a band above the top bar for the whole session.
 */
const STATUS_BAR_COLOR: Record<Theme, string> = { light: '#f2f0ea', dark: '#0c0b0a' }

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
