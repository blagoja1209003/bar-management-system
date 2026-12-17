import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from "react-router-dom"
import { ServerHealthProvider } from './context/ServerHealthProvider.jsx'

createRoot(document.getElementById('root')).render(
  
  <StrictMode>
    <ServerHealthProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ServerHealthProvider>
  </StrictMode>,
)
