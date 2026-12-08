import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles.css'
import { registerPwa } from '../lib/pwa'
import { App } from './App'

registerPwa()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
