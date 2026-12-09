import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/space-grotesk'
import './styles/tokens.css'
import './styles/app.css'
import { WorkspaceProvider } from './app/WorkspaceProvider'
import { App } from './app/App'

createRoot(document.getElementById('root')!).render(<StrictMode><WorkspaceProvider><App /></WorkspaceProvider></StrictMode>)
