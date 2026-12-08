import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles.css'
import { registerPwa } from '../lib/pwa'
import { Landing } from './Landing'

registerPwa()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Landing />
  </StrictMode>,
)
