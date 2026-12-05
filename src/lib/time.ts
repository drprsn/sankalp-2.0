export const t = (iso: string) => new Date(iso).getTime();

export type Status = 'done' | 'live' | 'upcoming';
export const statusOf = (now: number, start: string, end: string): Status =>
  now > t(end) ? 'done' : now >= t(start) ? 'live' : 'upcoming';

export function splitDuration(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

const fmtDate = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
export const fmtDay = (iso: string) => fmtDate.format(new Date(iso));
export const sameDay = (a: string, b: string) => fmtDay(a) === fmtDay(b);
export const inr = (n: number) => '₹' + n.toLocaleString('en-IN');

/** Build an .ics calendar file for the event. */
export function icsFor(title: string, startIso: string, endIso: string, location: string, description: string) {
  const f = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SANKALP 2.0//EN', 'BEGIN:VEVENT',
    `UID:sankalp-2-0-${f(startIso)}@mvgr`, `DTSTAMP:${f(new Date().toISOString())}`,
    `DTSTART:${f(startIso)}`, `DTEND:${f(endIso)}`, `SUMMARY:${title}`, `LOCATION:${location}`, `DESCRIPTION:${description}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
}
