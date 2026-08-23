import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { getInitialTheme } from './store/themeStore.ts'
import './index.css'
import App from './App.tsx'

document.documentElement.dataset.theme = getInitialTheme()

registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
