import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/manrope'
import '@fontsource-variable/inter'
import '@fontsource/jetbrains-mono/400.css'
import './index.css'
import './styles/v2.css'
import './styles/final.css'
import App from './App.tsx'
import { HASH_MODE } from './lib/router.ts'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Offline-Betrieb und Installation als App (nur auf der Webseite, nicht in der Claude-App oder beim Entwickeln)
if (import.meta.env.PROD && !HASH_MODE && 'serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => {}))
}
