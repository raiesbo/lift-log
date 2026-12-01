import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { loadCustomExercises } from './store/customExerciseStore.ts'
import { initLocale } from './store/localeStore.ts'
import { startSync } from './store/syncStore.ts'
import { getInitialTheme } from './store/themeStore.ts'
import './index.css'
import App from './App.tsx'

declare global {
  interface Window {
    __bootTimer?: ReturnType<typeof setTimeout>
  }
}

document.documentElement.dataset.theme = getInitialTheme()

registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return
    // An installed PWA is suspended, not closed — it never re-runs page load, so
    // it would otherwise never ask the server for a new sw.js. Re-check whenever
    // it comes back to the foreground. update() rejects when offline, which is a
    // normal state for this app, so swallow it.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible')
        void registration.update().catch(() => {})
    })
  },
})

function boot() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
  // Stands down the fallback in index.html. After `render`, not before: a throw from this call
  // is exactly the kind of failure that message exists to report.
  clearTimeout(window.__bootTimer)
}

// Waits on the catalog for the reason the theme is applied above: a Spanish device must not paint
// an English frame first. Both arms boot, and that is the point — the store is already seeded with
// the English catalog, so a rejected load renders the app in English rather than not at all. The
// lifter's own exercises are read alongside for the same reason, and fail soft the same way.
void Promise.all([initLocale(), loadCustomExercises()]).then(boot, boot).then(startSync)
