import { createRoot } from 'react-dom/client'
import App from './src/renderer/src/App'
import './src/renderer/src/assets/main.css'

createRoot(document.getElementById('root')!).render(<App />)
