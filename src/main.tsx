import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './styles/tokens.css'
import './styles/app.css'
import './styles/shell.css'
import './styles/discovery.css'
import { LanguageProvider } from './app/LanguageProvider'
import { OfflineProvider } from './app/OfflineProvider'
import { WorkspaceProvider } from './app/WorkspaceProvider'
import { App } from './app/App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <OfflineProvider>
        <WorkspaceProvider>
          <App />
        </WorkspaceProvider>
      </OfflineProvider>
    </LanguageProvider>
  </StrictMode>,
)
