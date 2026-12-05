import { useEffect, useState } from 'react';

/** Current time, refreshed every `interval` ms. Add ?now=2027-01-08T20:00:00%2B05:30 to the URL to preview a moment. */
export function useNow(interval = 1000) {
  const override = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('now') : null;
  const offset = override && !Number.isNaN(Date.parse(override)) ? Date.parse(override) - Date.now() : 0;
  const [now, setNow] = useState(() => Date.now() + offset);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now() + offset), interval);
    return () => window.clearInterval(id);
  }, [interval, offset]);
  return now;
}
