import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ThemeProvider } from './theme/ThemeContext'
import { installDesktopDiagnostics } from './diagnostics/continuumLogger'
import { hydrateLocalStore } from './data/localStore'
import { FlyoutView } from './flyout/FlyoutView'

installDesktopDiagnostics()

const isFlyout = new URLSearchParams(window.location.search).get('view') === 'flyout'

// Events load from IndexedDB before the first render: reads stay synchronous afterwards.
void hydrateLocalStore().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ThemeProvider>{isFlyout ? <FlyoutView /> : <App />}</ThemeProvider>
    </StrictMode>,
  )
})
