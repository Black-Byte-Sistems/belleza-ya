import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { setAppBaseUrl } from '@belleza-ya/tenant-ui';
import { App } from './App.js';
import './styles/index.css';

setAppBaseUrl(import.meta.env.BASE_URL);

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('Root mount element #root not found');

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const base = import.meta.env.BASE_URL;
    navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).catch(() => {});
  });
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
