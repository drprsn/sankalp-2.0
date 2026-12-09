import { API_URL, BRING_LIST, CRITERIA, EVENT, FACILITIES, FAQ, KEY_DATES, LINKS, PPT_STRUCTURE, RULE_GROUPS, SCHEDULE } from '../config/event';
import { POSTERS } from '../data/posters';
import { GALLERY } from '../data/gallery';
import { DAY_PROBLEMS, SCREENING_PROBLEMS } from '../data/problems';
import { SHORTLISTED, WAITLISTED, WINNERS } from '../data/results';
import { FACULTY } from '../data/faculty';
import { CONTACTS, FUNCTIONS, JUDGES, MENTORS, PARTNERS, TEAM, type TeamGroup } from '../data/team';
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
  'heroLead', 'aboutLead', 'footerTagline', 'changeRequestsCloseAt', 'introEnabled', 'registrationPaused', 'registrationForceOpen', 'venue', 'datesLabel',
] as const;
export const LINK_KEYS = ['email', 'instagram', 'rulebook', 'consentLetter', 'pptTemplate', 'problemStatements'] as const;

/** Lists the admin panel can replace, with the built-in defaults. */
export const LISTS = {
  updates: UPDATES, keyDates: KEY_DATES, schedule: SCHEDULE, problems: SCREENING_PROBLEMS, dayProblems: DAY_PROBLEMS,
  team: TEAM, judges: JUDGES, mentors: MENTORS, partners: PARTNERS, gallery: GALLERY, faq: FAQ, winners: WINNERS,
  faculty: FACULTY, contacts: CONTACTS,
  posters: POSTERS, rules: RULE_GROUPS, facilities: FACILITIES, bring: BRING_LIST, pptStructure: PPT_STRUCTURE, functions: FUNCTIONS,
} as const;
export const DEFAULTS = JSON.parse(JSON.stringify({ ...LISTS, criteria: CRITERIA, settings: { ...EVENT, ...LINKS } }));

export type RemoteConfig = {
  settings?: Record<string, unknown>;
  shortlist?: typeof SHORTLISTED; waitlist?: typeof WAITLISTED;
} & Partial<Record<keyof typeof LISTS, unknown[]>>;

const replace = (target: unknown[], src: unknown) => { if (Array.isArray(src)) target.splice(0, target.length, ...src); };

/** Team groups follow the built-in committee order; saved members are kept for groups with the same id. */
export function mergeTeam(defaults: TeamGroup[], saved: unknown): TeamGroup[] {
  if (!Array.isArray(saved)) return JSON.parse(JSON.stringify(defaults));
  const byId = new Map((saved as TeamGroup[]).filter((g) => g && g.id).map((g) => [g.id, g]));
  return defaults.map((d) => { const g = byId.get(d.id); return g ? { ...d, title: g.title || d.title, subtitle: g.subtitle ?? d.subtitle, members: Array.isArray(g.members) ? g.members : d.members } : JSON.parse(JSON.stringify(d)); });
}

export function applyRemote(c: RemoteConfig) {
  const s = c.settings ?? {};
  const ev = EVENT as Record<string, unknown>;
  const ln = LINKS as Record<string, unknown>;
  for (const k of SETTING_KEYS) if (s[k] !== undefined && s[k] !== '') ev[k] = k === 'prizePool' || k === 'feePerParticipant' ? Number(s[k]) : s[k];
  for (const k of LINK_KEYS) if (typeof s[k] === 'string') ln[k] = s[k];
  (Object.keys(LISTS) as (keyof typeof LISTS)[]).forEach((k) => replace(LISTS[k] as unknown[], k === 'team' && c.team ? mergeTeam(DEFAULTS.team, c.team) : c[k]));
  const cr = (c as { criteria?: typeof CRITERIA }).criteria;
  if (cr && cr.round1 && cr.final) Object.assign(CRITERIA, cr);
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

export type Upload = { name: string; type: string; data: string };

/** Photos are resized to ≤1400 px JPEG (keeps uploads small); PDFs are sent as they are. */
export async function prepareIdCard(f: File): Promise<Upload> {
  if (f.type === 'application/pdf' || !f.type.startsWith('image/')) return { name: f.name, type: f.type || 'application/pdf', data: await fileToBase64(f) };
  const url = URL.createObjectURL(f);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, 1400 / Math.max(img.width, img.height));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return { name: f.name.replace(/\.\w+$/, '') + '.jpg', type: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.82).split(',')[1] ?? '' };
  } finally { URL.revokeObjectURL(url); }
}
