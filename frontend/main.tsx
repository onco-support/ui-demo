import { createRoot } from 'react-dom/client'
import App from './src/renderer/src/App'
import './src/renderer/src/assets/main.css'

// The offline Vite build has no session server. Shared links must use the Next.js entry point.
if (['127.0.0.1', 'localhost', '[::1]'].includes(window.location.hostname)) {
  createRoot(document.getElementById('root')!).render(<App />)
} else {
  window.location.replace('/login')
}
