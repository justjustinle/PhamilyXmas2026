import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { PotluckProvider } from './state/potluck';
import { ToastProvider } from './state/toasts';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <PotluckProvider>
        <App />
      </PotluckProvider>
    </ToastProvider>
  </StrictMode>,
);
