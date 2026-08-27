import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { getInitialTheme } from './store/themeStore.ts'
import './index.css'
import App from './App.tsx'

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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
