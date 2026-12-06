import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'leaflet/dist/leaflet.css'
import './index.css'
import App from './App.tsx'
import { FiguresProvider } from './context/FiguresContext.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <FiguresProvider>
      <App />
    </FiguresProvider>
  </StrictMode>,
)
