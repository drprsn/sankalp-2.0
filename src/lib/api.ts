import { API_URL, EVENT, FAQ, KEY_DATES, LINKS, SCHEDULE } from '../config/event';
import { GALLERY } from '../data/gallery';
import { DAY_PROBLEMS, SCREENING_PROBLEMS } from '../data/problems';
import { SHORTLISTED, WAITLISTED, WINNERS } from '../data/results';
import { JUDGES, TEAM } from '../data/team';
import { UPDATES } from '../data/updates';

export const apiReady = () => !!API_URL;

/** POST as text/plain so the browser does not send a CORS pre-flight (Apps Script cannot answer it). */
export async function api<T = Record<string, unknown>>(body: Record<string, unknown>): Promise<T & { ok: boolean; error?: string }> {
  if (!API_URL) return { ok: false, error: 'Backend not connected yet.' } as T & { ok: boolean; error?: string };
  const r = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  return r.json();
}

export async function apiGet<T = Record<string, unknown>>(params: Record<string, string>): Promise<T & { ok: boolean; error?: string }> {
  const r = await fetch(API_URL + '?' + new URLSearchParams(params).toString());
  return r.json();
}

/** Settings that the admin panel can change. */
export const SETTING_KEYS = [
  'registrationOpens', 'registrationCloses', 'resultsPublishAt', 'dayRevealAt', 'start', 'end',
  'prizePool', 'feePerParticipant', 'prizeNote', 'tagline', 'logo', 'logoSmall',
] as const;
export const LINK_KEYS = ['email', 'instagram', 'rulebook', 'consentLetter', 'pptTemplate', 'problemStatements'] as const;

/** Lists the admin panel can replace, with the built-in defaults. */
export const LISTS = {
  updates: UPDATES, keyDates: KEY_DATES, schedule: SCHEDULE, problems: SCREENING_PROBLEMS, dayProblems: DAY_PROBLEMS,
  team: TEAM, judges: JUDGES, gallery: GALLERY, faq: FAQ, winners: WINNERS,
} as const;
export const DEFAULTS = JSON.parse(JSON.stringify({ ...LISTS, settings: { ...EVENT, ...LINKS } }));

export type RemoteConfig = {
  settings?: Record<string, unknown>;
  shortlist?: typeof SHORTLISTED; waitlist?: typeof WAITLISTED;
} & Partial<Record<keyof typeof LISTS, unknown[]>>;

const replace = (target: unknown[], src: unknown) => { if (Array.isArray(src)) target.splice(0, target.length, ...src); };

export function applyRemote(c: RemoteConfig) {
  const s = c.settings ?? {};
  const ev = EVENT as Record<string, unknown>;
  const ln = LINKS as Record<string, unknown>;
  for (const k of SETTING_KEYS) if (s[k] !== undefined && s[k] !== '') ev[k] = k === 'prizePool' || k === 'feePerParticipant' ? Number(s[k]) : s[k];
  for (const k of LINK_KEYS) if (typeof s[k] === 'string') ln[k] = s[k];
  ev.registrationPaused = !!s.registrationPaused;
  (Object.keys(LISTS) as (keyof typeof LISTS)[]).forEach((k) => replace(LISTS[k] as unknown[], c[k]));
  replace(SHORTLISTED, c.shortlist);
  replace(WAITLISTED, c.waitlist);
}

const CACHE = 'sankalp2-config';

/** Load live settings (2.5 s limit). Falls back to the last saved copy, then to the built-in values. */
export async function loadRemoteConfig() {
  if (!API_URL) return;
  try {
    const cached = localStorage.getItem(CACHE);
    if (cached) applyRemote(JSON.parse(cached));
  } catch { /* ignore */ }
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 2500);
    const r = await fetch(API_URL + '?action=config', { signal: ctl.signal });
    clearTimeout(timer);
    const j = await r.json();
    if (j.ok) {
      applyRemote(j.config);
      try { localStorage.setItem(CACHE, JSON.stringify(j.config)); } catch { /* ignore */ }
    }
  } catch { /* offline or slow — keep cached/default values */ }
}

export const fileToBase64 = (f: File) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1] ?? '');
    r.onerror = rej;
    r.readAsDataURL(f);
  });

/** "2026-12-14T23:59:59+05:30" ⇄ "2026-12-14T23:59" for <input type="datetime-local"> (IST). */
export const isoToLocal = (iso: string) => {
  const t = Date.parse(iso); if (Number.isNaN(t)) return '';
  return new Date(t + 5.5 * 3600e3).toISOString().slice(0, 16);
};
export const localToIso = (v: string) => (v ? `${v}:00+05:30` : '');
