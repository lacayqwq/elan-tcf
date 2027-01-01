import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { attemptOnceReload } from './utils/lazyWithRetry';
import './index.css';

window.addEventListener('vite:preloadError', (event) => {
  if (attemptOnceReload()) {
    event.preventDefault();
  }
});

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: 'none' })
      .then((reg) => {
        reg.update().catch(() => {});
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            reg.update().catch(() => {});
          }
        });
      })
      .catch(() => {});
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
