import { StrictMode, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { loadRemoteConfig } from './lib/api';
import './styles/globals.css';

async function start() {
  const isAdmin = window.location.pathname.replace(/\/+$/, '') === '/admin';
  let Page: ComponentType;
  if (isAdmin) {
    Page = (await import('./admin/Admin')).default;
  } else {
    await loadRemoteConfig(); // apply live settings from the admin panel before the page draws
    Page = (await import('./App')).default;
  }
  createRoot(document.getElementById('root')!).render(<StrictMode><Page /></StrictMode>);
}
start();
