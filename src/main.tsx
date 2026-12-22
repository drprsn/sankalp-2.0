import { StrictMode, useEffect, useState, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { loadRemoteConfig } from './lib/api';
import './styles/globals.css';

/** Redraws the page when fresher admin settings arrive in the background. */
function Live({ Page }: { Page: ComponentType }) {
  const [v, setV] = useState(0);
  useEffect(() => { const on = () => setV((x) => x + 1); window.addEventListener('sankalp:config', on); return () => window.removeEventListener('sankalp:config', on); }, []);
  return <Page key={v} />;
}

async function start() {
  const path = window.location.pathname.replace(/\/+$/, '');
  let Page: ComponentType;
  if (path === '/admin') {
    Page = (await import('./admin/Admin')).default;
  } else if (path === '/team') {
    Page = (await import('./teamdash/TeamDash')).default;
  } else if (path === '/survivathon') {
    Page = (await import('./survivathon/Play')).default;
  } else if (path === '/survivathon/host') {
    Page = (await import('./survivathon/Host')).default;
  } else if (path === '/survivathon/screen') {
    Page = (await import('./survivathon/Screen')).default;
  } else if (path === '/finance') {
    Page = (await import('./finance/Finance')).default;
  } else if (path === '/desk') {
    Page = (await import('./desk/Desk')).default;
  } else if (path === '/jury') {
    Page = (await import('./jury/Jury')).default;
  } else if (path === '/consent') {
    Page = (await import('./consent/ConsentPage')).default;
  } else if (path === '/crew') {
    Page = (await import('./crew/Crew')).default;
  } else if (path === '/faculty') {
    Page = (await import('./faculty/Faculty')).default;
  } else if (path === '/verify') {
    Page = (await import('./verify/Verify')).default;
  } else {
    await loadRemoteConfig(); // apply live settings from the admin panel before the page draws
    Page = (await import('./App')).default;
  }
  createRoot(document.getElementById('root')!).render(<StrictMode><Live Page={Page} /></StrictMode>);
}
start();
