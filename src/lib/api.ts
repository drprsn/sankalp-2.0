import { API_URL, NAV, BRING_LIST, CRITERIA, EVENT, FACILITIES, FAQ, KEY_DATES, LINKS, PPT_STRUCTURE, RULE_GROUPS, SCHEDULE } from '../config/event';
import { POSTERS } from '../data/posters';
import { GALLERY } from '../data/gallery';
import { DAY_PROBLEMS, SCREENING_PROBLEMS, TRACKS, type Track } from '../data/problems';
import { CONFIRMED, SHORTLISTED, WAITLISTED, WINNERS } from '../data/results';
import { FACULTY } from '../data/faculty';
import { CONTACTS, FUNCTIONS, JUDGES, MENTORS, PARTNERS, TEAM, type TeamGroup } from '../data/team';
import { UPDATES } from '../data/updates';
import { WORKSHOPS, WORKSHOP_SPEAKERS } from '../data/workshops';
import { MENTOR_STATE } from './mentors';
import { FIELDS, normFields } from '../data/fields';
import { TEXTS, VARS } from './texts';
import { ABOUT_STATS, CHECKLIST, DAY_FLOW, DOMAINS, GUIDELINES, EDITIONS, MARQUEE, MISSION_BADGES, PARTNER_PERKS, ROUND_STEPS, WHY_CARDS } from '../data/content';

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
  'registrationOpens', 'registrationCloses', 'resultsPublishAt', 'dayRevealAt', 'daySelectMinutes', 'start', 'end',
  'prizePool', 'feePerParticipant', 'prizeNote', 'tagline', 'logo', 'logoSmall',
  'heroLead', 'aboutLead', 'footerTagline', 'changeRequestsCloseAt', 'introEnabled', 'registrationPaused', 'registrationForceOpen', 'venue', 'datesLabel',
  'mentorChoiceEnabled', 'mentorCap', 'showSubmissions', 'showEventScores', 'missionLead', 'deptList',
  'pptChangeEnabled', 'pptChangeCloseAt', 'pptUploadCloseAt', 'teamDashInMenu', 'consentEnabled', 'consentDueAt', 'dropEnabled',
  'waitlistClosesAt', 'countdownTo', 'countdownLabel', 'countdownStatus',
] as const;
/** Fee payment settings: always taken from the latest server copy (an empty or hidden value goes back to the default). */
export const PAY_KEYS = ['paymentEnabled', 'paymentShowQr', 'paymentQr', 'paymentQrText', 'paymentUpiId', 'paymentPayee', 'paymentAccounts', 'paymentUpiLabel', 'paymentShowBank', 'paymentBankName', 'paymentBankHolder', 'paymentBankAccount', 'paymentBankIfsc', 'paymentBankBranch', 'paymentNote', 'paymentClosesAt', 'paymentAllowWaitlisted'] as const;
export const on = (v: unknown) => v === true || String(v) === 'true';
export const LINK_KEYS = ['email', 'instagram', 'rulebook', 'consentLetter', 'pptTemplate', 'problemStatements'] as const;

/** Lists the admin panel can replace, with the built-in defaults. */
export const LISTS = {
  updates: UPDATES, keyDates: KEY_DATES, schedule: SCHEDULE, problems: SCREENING_PROBLEMS, dayProblems: DAY_PROBLEMS,
  team: TEAM, judges: JUDGES, mentors: MENTORS, partners: PARTNERS, gallery: GALLERY, faq: FAQ, winners: WINNERS,
  faculty: FACULTY, contacts: CONTACTS, workshops: WORKSHOPS, workshopSpeakers: WORKSHOP_SPEAKERS,
  posters: POSTERS, missionBadges: MISSION_BADGES, roundSteps: ROUND_STEPS, checklist: CHECKLIST, marquee: MARQUEE, editions: EDITIONS, partnerPerks: PARTNER_PERKS, rules: RULE_GROUPS, facilities: FACILITIES, bring: BRING_LIST, pptStructure: PPT_STRUCTURE, functionalities: FUNCTIONS, aboutStats: ABOUT_STATS, whyCards: WHY_CARDS, domains: DOMAINS, dayFlow: DAY_FLOW, guidelines: GUIDELINES, labs: ['Babbage Lab', 'Codd Lab', 'Panini Lab', 'Turing Lab', 'Lee Lab'],
} as const;
export const DEFAULTS = JSON.parse(JSON.stringify({ ...LISTS, criteria: CRITERIA, settings: { ...EVENT, ...LINKS } }));
const PAY_DEFAULTS = Object.fromEntries(PAY_KEYS.map((k) => [k, (EVENT as Record<string, unknown>)[k]])) as Record<(typeof PAY_KEYS)[number], unknown>;

/** Help desk shown on the website: people and details chosen by the admin (sent by the server already filtered). */
export type HelpPerson = { name: string; phone?: string; role?: string; func?: string; dept?: string; roll?: string; email?: string };
export const HELPDESK: { title: string; note: string; people: HelpPerson[] } = { title: '', note: '', people: [] };

export type RemoteConfig = {
  helpdesk?: { title?: string; note?: string; people?: HelpPerson[] };
  texts?: Record<string, { eyebrow?: string; title?: string; lead?: string }>;
  memberFields?: unknown; studentShow?: Record<string, boolean>;
  settings?: Record<string, unknown>;
  shortlist?: typeof SHORTLISTED; waitlist?: typeof WAITLISTED; confirmed?: typeof CONFIRMED;
  submissions?: { team: string; ps: string; depts: string; at: string }[];
  leaderboard?: { team: string; ps: string; parts: (number | null)[]; total: number | null }[];
  mentorLoad?: Record<string, number>; mentorCaps?: Record<string, number | string>;
} & Partial<Record<keyof typeof LISTS, unknown[]>>;

const replace = (target: unknown[], src: unknown) => { if (Array.isArray(src)) target.splice(0, target.length, ...src); };

/** Team groups follow the built-in committee order; saved members are kept for groups with the same id. */
/**
 * Levels of the organising committee: saved order and names win; levels the admin added (custom) are kept;
 * built-in levels the admin removed stay hidden (kept in the list with removed: true only when keepRemoved);
 * a built-in level that is not in the saved list yet is added at the end of its column.
 */
export function mergeTeam(defaults: TeamGroup[], saved: unknown, keepRemoved = false): TeamGroup[] {
  const copy = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
  if (!Array.isArray(saved)) return copy(defaults);
  const OLD_TITLES = ['Departmental Liaisons']; // renamed levels: an old saved title gives way to the new name
  const defById = new Map(defaults.map((d) => [d.id, d]));
  const out: TeamGroup[] = []; const seen = new Set<string>();
  for (const g of saved as TeamGroup[]) {
    if (!g || !g.id || seen.has(g.id)) continue;
    const d = defById.get(g.id);
    if (!d && !g.custom) continue; // a level removed from the website code earlier (e.g. old Co-Convenors)
    seen.add(g.id);
    if (g.removed && !keepRemoved) continue;
    const members = Array.isArray(g.members) ? g.members : d ? copy(d.members) : [];
    out.push(d
      ? { ...copy(d), title: g.title && !OLD_TITLES.includes(g.title) ? g.title : d.title, short: g.short || (g.title && !OLD_TITLES.includes(g.title) ? g.title : d.short), subtitle: g.subtitle ?? d.subtitle, display: g.display ?? d.display, role: g.role ?? d.role, removed: g.removed || undefined, members }
      : { id: g.id, tier: g.tier ?? 'faculty', title: g.title || 'New level', short: g.short || g.title || 'New level', subtitle: g.subtitle, display: g.display, role: g.role, custom: true, removed: g.removed || undefined, members });
  }
  defaults.forEach((d) => { if (seen.has(d.id)) return;
    const last = out.map((x) => x.tier).lastIndexOf(d.tier);
    out.splice(last < 0 ? out.length : last + 1, 0, copy(d)); });
  const rank = (t?: string) => (t === 'leadership' ? 0 : t === 'students' ? 2 : 1);
  return out.map((g, i) => ({ g, i })).sort((a, b) => rank(a.g.tier) - rank(b.g.tier) || a.i - b.i).map((x) => x.g); // columns in order, levels in saved order
}

/** A saved faculty list wins, but departments it does not have yet (e.g. MBA added later) come from the built-in list. */
export function mergeFaculty(defaults: { dept: string }[], saved: { dept: string }[]) {
  const have = new Set(saved.map((f) => f.dept));
  return [...saved, ...defaults.filter((f) => !have.has(f.dept))];
}

/** A saved problem list wins, but a whole track it does not have yet (e.g. MBA added later) comes from the built-in list. */
export function mergeProblems(defaults: { track: string }[], saved: { track: string }[]) {
  const have = new Set(saved.map((p) => p.track));
  return [...saved, ...defaults.filter((p) => !have.has(p.track))];
}

/** Departments from Admin → Settings (comma-separated); empty keeps the built-in list. */
const DEPT_DEFAULT = [...EVENT.departments];
export function applyDepartments(raw: unknown) {
  const list = typeof raw === 'string' ? raw.split(/[,\n]/).map((x) => x.trim().toUpperCase()).filter(Boolean) : [];
  EVENT.departments.splice(0, EVENT.departments.length, ...(list.length ? Array.from(new Set(list)) : DEPT_DEFAULT));
}

/** Problem tracks used in saved problems but missing from the built-in tracks get a tab (before MULTI). */
const TRACK_COLORS = ['#93C5FD', '#FCA5A5', '#A7F3D0', '#FDE68A', '#C4B5FD', '#FDBA74'];
function addTracks() {
  const known = new Set(TRACKS.map((t) => t.name as string));
  const extra = Array.from(new Set([...SCREENING_PROBLEMS, ...DAY_PROBLEMS].map((p) => p.track as string))).filter((t) => t && !known.has(t));
  extra.forEach((name, i) => {
    const at = TRACKS.findIndex((t) => t.name === 'MULTI');
    TRACKS.splice(at < 0 ? TRACKS.length : at, 0, { name: name as Track, code: name, color: TRACK_COLORS[i % TRACK_COLORS.length], full: name });
  });
}

/** Lists the server shares only when the admin switches them on. */
export const PUBLIC: { submissions: RemoteConfig['submissions'] | null; leaderboard: RemoteConfig['leaderboard'] | null; resultsOut: boolean; teamStatus: boolean } = { submissions: null, leaderboard: null, resultsOut: false, teamStatus: false };

export function applyRemote(c: RemoteConfig) {
  const s = c.settings ?? {};
  const ev = EVENT as Record<string, unknown>;
  const ln = LINKS as Record<string, unknown>;
  for (const k of SETTING_KEYS) if (s[k] !== undefined && s[k] !== '') ev[k] = k === 'prizePool' || k === 'feePerParticipant' || k === 'mentorCap' ? Number(s[k]) : s[k];
  for (const k of PAY_KEYS) ev[k] = s[k] !== undefined && s[k] !== '' ? s[k] : PAY_DEFAULTS[k];
  const pi = NAV.findIndex((n) => n.href === '#payment');
  if (on(ev.paymentEnabled) && pi < 0) NAV.splice(Math.max(0, NAV.findIndex((n) => n.href === '#faq')), 0, { label: 'Pay fee', href: '#payment' });
  if (!on(ev.paymentEnabled) && pi >= 0) NAV.splice(pi, 1);
  MENTOR_STATE.enabled = ev.mentorChoiceEnabled === undefined ? true : String(ev.mentorChoiceEnabled) !== 'false';
  MENTOR_STATE.cap = Number(ev.mentorCap) > 0 ? Number(ev.mentorCap) : 2;
  if (c.mentorLoad) MENTOR_STATE.load = c.mentorLoad;
  if (c.mentorCaps && typeof c.mentorCaps === 'object') MENTOR_STATE.caps = c.mentorCaps;
  PUBLIC.submissions = Array.isArray(c.submissions) ? c.submissions : null;
  PUBLIC.leaderboard = Array.isArray(c.leaderboard) ? c.leaderboard : null;
  const rs = (c as Record<string, unknown>).resultsShow as Record<string, unknown> | undefined;
  PUBLIC.resultsOut = !!rs; PUBLIC.teamStatus = !!rs && rs.teamStatus !== false;
  for (const k of LINK_KEYS) if (typeof s[k] === 'string' && s[k] !== 'sankalpmvgrce@gmail.com') ln[k] = s[k];
  Object.assign(FIELDS, normFields(c.memberFields, c.studentShow));
  HELPDESK.title = c.helpdesk?.title ?? ''; HELPDESK.note = c.helpdesk?.note ?? '';
  replace(HELPDESK.people, Array.isArray(c.helpdesk?.people) ? c.helpdesk!.people : []);
  const hi = NAV.findIndex((n) => n.href === '#helpdesk');
  if (HELPDESK.people.length && hi < 0) NAV.splice(Math.max(0, NAV.findIndex((n) => n.href === '#faq')), 0, { label: 'Help desk', href: '#helpdesk' });
  if (!HELPDESK.people.length && hi >= 0) NAV.splice(hi, 1);
  (Object.keys(LISTS) as (keyof typeof LISTS)[]).forEach((k) => replace(LISTS[k] as unknown[],
    k === 'team' && c.team ? mergeTeam(DEFAULTS.team, c.team) : k === 'faculty' && Array.isArray(c.faculty) ? mergeFaculty(DEFAULTS.faculty, c.faculty as { dept: string }[])
      : k === 'problems' && Array.isArray(c.problems) ? mergeProblems(DEFAULTS.problems, c.problems as { track: string }[]) : c[k]));
  const wsOn = WORKSHOPS.some((w) => w && w.title && !w.hidden); const wi = NAV.findIndex((n) => n.href === '#workshops');
  if (wsOn && wi < 0) NAV.splice(Math.max(0, NAV.findIndex((n) => n.href === '#gallery')), 0, { label: 'Workshop', href: '#workshops' });
  if (!wsOn && wi >= 0) NAV.splice(wi, 1);
  applyDepartments(s.deptList);
  addTracks();
  const cr = (c as { criteria?: typeof CRITERIA }).criteria;
  if (cr && cr.round1 && cr.final) Object.assign(CRITERIA, cr);
  replace(SHORTLISTED, c.shortlist);
  replace(WAITLISTED, c.waitlist);
  replace(CONFIRMED, c.confirmed);
  for (const k of Object.keys(TEXTS)) delete TEXTS[k];
  if (c.texts && typeof c.texts === 'object') Object.assign(TEXTS, c.texts);
  setVars();
}

/** Values that section texts can use: {prize} {fee} {closes} {opens}. */
export function setVars() {
  const d = (s: string) => { const t = new Date(s); return isNaN(+t) ? s : t.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }); };
  VARS.prize = '₹' + Number(EVENT.prizePool).toLocaleString('en-IN');
  VARS.fee = '₹' + Number(EVENT.feePerParticipant).toLocaleString('en-IN');
  VARS.closes = d(EVENT.registrationCloses);
  VARS.opens = d(EVENT.registrationOpens);
  const W = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
  VARS.deptCount = String(EVENT.departments.length);
  VARS.depts = W[EVENT.departments.length] ?? String(EVENT.departments.length);
}
setVars();

const CACHE = 'sankalp2-config';

/** Load live settings (2.5 s limit). Falls back to the last saved copy, then to the built-in values. */
/**
 * Live settings from the admin panel. Apps Script can take 3–7 s to answer, so:
 * - with a saved copy: apply it at once, fetch fresh settings in the background, and tell the page if they changed;
 * - first visit (no copy): wait up to 9 s before falling back to the built-in values.
 */
export async function loadRemoteConfig() {
  if (!API_URL) return;
  let cached: string | null = null;
  try { cached = localStorage.getItem(CACHE); if (cached) applyRemote(JSON.parse(cached)); } catch { cached = null; }
  const fresh = (async () => {
    const r = await fetch(API_URL + '?action=config', { cache: 'no-store' });
    const j = await r.json();
    if (!j.ok) return;
    const text = JSON.stringify(j.config);
    try { localStorage.setItem(CACHE, text); } catch { /* ignore */ }
    if (text !== cached) { applyRemote(j.config); return true; }
    return false;
  })().catch(() => false);
  if (cached) {
    fresh.then((changed) => { if (changed) window.dispatchEvent(new Event('sankalp:config')); });
    return;
  }
  await Promise.race([fresh, new Promise((r) => setTimeout(r, 9000))]);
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
