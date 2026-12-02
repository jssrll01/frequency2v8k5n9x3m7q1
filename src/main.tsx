import './fq-menu';
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import './protect';
import { initTheme } from './theme';
import { installHelpers } from './helpers';
initTheme();
installHelpers();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
