import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { App } from './App';
import { go } from './ui';

// In-app links are written as href="#/..."; open them with the in-memory router.
document.addEventListener('click', (e) => {
  const a = (e.target as Element | null)?.closest?.('a[href^="#/"]');
  if (!a) return;
  e.preventDefault();
  go(a.getAttribute('href')!.slice(1), a.classList.contains('tab'));
});

// Ask the browser to keep the collection even when space runs low.
navigator.storage?.persist?.().catch(() => {});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
