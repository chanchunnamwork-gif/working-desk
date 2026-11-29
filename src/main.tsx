import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import '@fontsource-variable/noto-sans-tc'
import '@fontsource-variable/noto-serif-tc'
import './index.css'
import App from './App.tsx'

// 網站放在 /working-desk/ 之下，路徑要由這裏開始計
const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
