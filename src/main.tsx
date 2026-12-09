import { StrictMode, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { loadRemoteConfig } from './lib/api';
import './styles/globals.css';

async function start() {
  const path = window.location.pathname.replace(/\/+$/, '');
  let Page: ComponentType;
  if (path === '/admin') {
    Page = (await import('./admin/Admin')).default;
  } else if (path === '/team') {
    Page = (await import('./teamdash/TeamDash')).default;
  } else if (path === '/jury') {
    Page = (await import('./jury/Jury')).default;
  } else {
    await loadRemoteConfig(); // apply live settings from the admin panel before the page draws
    Page = (await import('./App')).default;
  }
  createRoot(document.getElementById('root')!).render(<StrictMode><Page /></StrictMode>);
}
start();
