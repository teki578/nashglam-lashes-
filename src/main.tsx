import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { LanguageProvider } from './i18n/LanguageContext';

// A tab left open during an update asks for admin files that no longer exist.
// Reload to get the new version, at most once a minute so it can never loop.
window.addEventListener('vite:preloadError', (event) => {
  const last = Number(new URLSearchParams(window.location.search).get('updated'));
  if (Date.now() - last < 60_000) return;
  event.preventDefault();
  const url = new URL(window.location.href);
  url.searchParams.set('updated', String(Date.now()));
  window.location.replace(url);
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </StrictMode>,
);
