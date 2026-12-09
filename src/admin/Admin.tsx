import { Activity, CheckCircle2, Download, Gavel, KeyRound, Repeat2, UserCog, ExternalLink, Eye, EyeOff, FileJson, Image as ImageIcon, Loader2, LogOut, Mail, Megaphone, Plus, RefreshCw, Save, Settings, Trash2, Users } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { API_URL, EVENT } from '../config/event';
import { DEFAULTS, api, fileToBase64, isoToLocal, localToIso, mergeTeam } from '../lib/api';
import type { TeamGroup } from '../data/team';

type Row = Record<string, string | number | boolean> & { 'Team ID': string };
type Cfg = Record<string, unknown> & { settings?: Record<string, unknown> };

const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const TOKEN = 'sankalp2-admin';

/* ------------------------------------------------------------------ Login */
function Login({ onIn }: { onIn: (t: string) => void }) {
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [show, setShow] = useState(false);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const r = await api<{ token: string }>({ action: 'login', username: u.trim(), password: p }); if (!r.ok) throw new Error(r.error); sessionStorage.setItem(TOKEN, r.token); onIn(r.token); }
    catch (x) { setErr(x instanceof Error ? x.message : 'Login failed'); } finally { setBusy(false); }
  };
  return (
    <div className="grid min-h-screen place-items-center bg-paper p-5">
      <form onSubmit={go} className="w-full max-w-sm rounded-3xl border border-white/10 bg-navy-900/80 p-8 backdrop-blur">
        <span className="mx-auto block w-max rounded-xl bg-snow p-2"><img src={EVENT.logoSmall} alt="SANKALP 2.0" className="h-14 w-auto" /></span>
        <h1 className="mt-6 text-center font-display text-2xl font-bold">Admin panel</h1>
        {!API_URL && <p className="mt-4 rounded-lg bg-amber-300/10 p-3 text-xs text-amber-200">Backend not connected. Set API_URL in src/config/event.ts (see apps-script/README.md).</p>}
        <label className="mt-6 block text-xs text-slate-400">Username<input className={inp + ' mt-1'} value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" /></label>
        <label className="mt-4 block text-xs text-slate-400">Password
          <span className="relative mt-1 block"><input className={inp + ' pr-10'} type={show ? 'text' : 'password'} value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400" aria-label="Show password">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></span>
        </label>
        {err && <p className="mt-4 text-sm text-red-300">{err}</p>}
        <button disabled={busy || !u || !p} className="btn-primary mt-6 w-full disabled:opacity-50">{busy && <Loader2 size={16} className="animate-spin" />} Log in</button>
        <a href="/" className="mt-4 block text-center text-xs text-slate-500 hover:text-white">← Back to website</a>
      </form>
    </div>
  );
}

/* ---------------------------------------------------------- Registrations */
const STATUSES = ['Submitted', 'Shortlisted', 'Waitlisted', 'Not shortlisted'];
const tone: Record<string, string> = { Shortlisted: 'text-brand-lime', Waitlisted: 'text-amber-300', 'Not shortlisted': 'text-slate-400', Submitted: 'text-brand-cyan' };

function Registrations({ call, cfg, saveSettings }: { call: Call; cfg: Cfg; saveSettings: (s: Record<string, unknown>) => Promise<void> }) {
  const [rows, setRows] = useState<Row[]>([]); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  const [q, setQ] = useState(''); const [f, setF] = useState('All');
  const [edits, setEdits] = useState<Record<string, { status?: string; paid?: boolean }>>({});
  const load = useCallback(async () => { setBusy(true); const r = await call<{ rows: Row[] }>({ action: 'listRegs' }); if (r) setRows(r.rows); setEdits({}); setBusy(false); }, [call]);
  useEffect(() => { load(); }, [load]);
  const val = (r: Row, k: 'status' | 'paid') => (edits[r['Team ID']]?.[k] ?? (k === 'status' ? r['Status'] : r['Fee paid'] === true)) as never;
  const list = rows.filter((r) => (f === 'All' || val(r, 'status') === f) && (!q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase())));
  const count = (s: string) => rows.filter((r) => val(r, 'status') === s).length;
  const published = !!cfg.settings?.resultsPublished;

  const save = async () => {
    setBusy(true);
    const r = await call({ action: 'setStatus', updates: Object.entries(edits).map(([teamId, e]) => ({ teamId, ...e })) });
    setMsg(r ? 'Saved.' : ''); await load();
  };
  const notify = async (status: string) => {
    if (!confirm(`Send the result email to every "${status}" team that has not been emailed yet?`)) return;
    setBusy(true); const r = await call<{ sent: number; skipped: number; failed: number; quotaLeft: number }>({ action: 'notify', status });
    if (r) setMsg(`Emails sent: ${r.sent}. Already emailed: ${r.skipped}. Not sent: ${r.failed}. Daily email quota left: ${r.quotaLeft}.`);
    await load();
  };
  const csv = () => {
    if (!rows.length) return;
    const keys = Object.keys(rows[0]).filter((k) => k !== '_row');
    const text = [keys, ...rows.map((r) => keys.map((k) => r[k]))].map((l) => l.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv' })), download: 'sankalp-registrations.csv' }); a.click();
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[['All', rows.length], ...STATUSES.map((s) => [s, count(s)])].map(([s, n]) => (
          <button key={s} onClick={() => setF(String(s))} className={`rounded-2xl border p-4 text-left ${f === s ? 'border-brand-cyan bg-brand-cyan/10' : 'border-white/10 bg-white/[0.03]'}`}>
            <p className="font-display text-2xl font-bold">{n}</p><p className={`text-xs ${tone[String(s)] ?? 'text-slate-300'}`}>{s === 'All' ? 'Total teams' : s}</p>
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <input className={inp + ' max-w-xs'} placeholder="Search team, name, roll, phone…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button onClick={load} className="btn-ghost !py-2"><RefreshCw size={14} className={busy ? 'animate-spin' : ''} /> Refresh</button>
        <button onClick={save} disabled={!Object.keys(edits).length || busy} className="btn-primary !py-2 disabled:opacity-40"><Save size={14} /> Save {Object.keys(edits).length || ''} change(s)</button>
        <button onClick={csv} className="btn-ghost !py-2"><Download size={14} /> Export CSV</button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-sm">
        <span className="mr-2">Results on website: <b className={published ? 'text-brand-lime' : 'text-amber-300'}>{published ? 'PUBLISHED' : 'hidden'}</b></span>
        <button onClick={() => saveSettings({ ...cfg.settings, resultsPublished: !published })} className="btn-ghost !px-3 !py-1.5 text-xs">{published ? 'Hide results' : 'Publish results'}</button>
        <span className="mx-2 hidden h-5 w-px bg-white/15 sm:block" />
        {['Shortlisted', 'Waitlisted', 'Not shortlisted'].map((s) => <button key={s} onClick={() => notify(s)} className="btn-ghost !px-3 !py-1.5 text-xs"><Mail size={12} /> Email {s.toLowerCase()}</button>)}
        <button onClick={async () => { setBusy(true); const r = await call<{ sent: number; left: number; quotaLeft: number }>({ action: 'resendRegEmails' }); if (r) setMsg(`Registration emails sent: ${r.sent}. Still pending: ${r.left}. Quota left today: ${r.quotaLeft}.`); setBusy(false); }} className="btn-ghost !px-3 !py-1.5 text-xs"><Mail size={12} /> Send pending registration emails</button>
      </div>
      {msg && <p className="mt-3 text-sm text-brand-cyan">{msg}</p>}

      <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="bg-white/5 text-xs uppercase tracking-wider text-slate-400">
            <tr>{['Team ID', 'Team', 'Leader', 'Contact', 'Problem', 'Size', 'Files', 'Status', 'Paid', 'Emailed'].map((h) => <th key={h} className="px-3 py-3">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {list.map((r) => (
              <tr key={r['Team ID']} className={edits[r['Team ID']] ? 'bg-brand-cyan/[0.06]' : ''}>
                <td className="px-3 py-2 font-mono text-xs">{r['Team ID']}</td>
                <td className="px-3 py-2 font-semibold">{r['Team name']}{r['Modification'] ? <div className="text-[11px] font-normal text-amber-300">{String(r['Modification'])}</div> : null}</td>
                <td className="px-3 py-2">{r['M1 Name']}<div className="text-xs text-slate-400">{r['M1 Roll no']} · {r['M1 Branch']} · {r['M1 Batch']}</div></td>
                <td className="px-3 py-2 text-xs">{String(r['M1 Phone'])}<div className="text-slate-400">{r['M1 Email']}</div></td>
                <td className="px-3 py-2 font-mono text-xs">{r['Problem ID']}</td>
                <td className="px-3 py-2 text-xs" title={[2, 3, 4].map((i) => r[`M${i} Name`] ? `${r[`M${i} Name`]} · ${r[`M${i} Roll no`]} · ${r[`M${i} Branch`]}` : '').filter(Boolean).join('\n')}>{r['Team size']}<div className="text-slate-500">{[...new Set([1, 2, 3, 4].map((i) => r[`M${i} Branch`]).filter(Boolean))].join(', ')}</div></td>
                <td className="px-3 py-2 text-xs"><a href={String(r['PPT link'])} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-brand-cyan hover:underline">PPT <ExternalLink size={11} /></a><br /><a href={String(r['Team folder'])} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-slate-400 hover:underline">ID cards <ExternalLink size={11} /></a></td>
                <td className="px-3 py-2">
                  <select value={val(r, 'status')} onChange={(e) => setEdits({ ...edits, [r['Team ID']]: { ...edits[r['Team ID']], status: e.target.value } })} className={`rounded-lg border border-white/15 bg-navy-900 px-2 py-1 text-xs ${tone[val(r, 'status')]}`}>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </td>
                <td className="px-3 py-2"><input type="checkbox" className="h-4 w-4 accent-lime-400" checked={val(r, 'paid')} onChange={(e) => setEdits({ ...edits, [r['Team ID']]: { ...edits[r['Team ID']], paid: e.target.checked } })} /></td>
                <td className="px-3 py-2 text-xs text-slate-400">{String(r['Emailed'] || '—')}</td>
              </tr>
            ))}
            {!list.length && <tr><td colSpan={10} className="px-3 py-10 text-center text-slate-400">{busy ? 'Loading…' : 'No registrations yet.'}</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-slate-500">Full member details are in the Google Sheet. Steps on 19 Dec: set statuses → Save → set WhatsApp links in Settings → Publish results → Email shortlisted / waitlisted.</p>
    </div>
  );
}

/* --------------------------------------------------------------- Settings */
type FieldDef = { k: string; l: string; type: 'datetime' | 'number' | 'text' | 'url' | 'bool' | 'image'; hint?: string };
const GROUPS: { title: string; fields: FieldDef[] }[] = [
  { title: 'Home page text', fields: [
    { k: 'tagline', l: 'Tagline', type: 'text' }, { k: 'datesLabel', l: 'Dates label', type: 'text' },
    { k: 'heroLead', l: 'Hero paragraph', type: 'text' }, { k: 'aboutLead', l: 'About paragraph', type: 'text' },
    { k: 'footerTagline', l: 'Footer tagline', type: 'text' },
    { k: 'venue', l: 'Venue', type: 'text' }, { k: 'introEnabled', l: 'Show poster intro before the website', type: 'bool' },
  ] },
  { title: 'Dates and times (IST)', fields: [
    { k: 'registrationOpens', l: 'Registration opens', type: 'datetime' }, { k: 'registrationCloses', l: 'Registration closes', type: 'datetime' },
    { k: 'resultsPublishAt', l: 'Shortlist shown from', type: 'datetime' }, { k: 'dayRevealAt', l: 'Event-day problems revealed at', type: 'datetime' },
    { k: 'start', l: 'Hackathon starts (hour 0)', type: 'datetime' }, { k: 'end', l: 'Code freeze (hour 24)', type: 'datetime' },
    { k: 'changeRequestsCloseAt', l: 'Change requests close', type: 'datetime' },
  ] },
  { title: 'Registration and results', fields: [
    { k: 'registrationForceOpen', l: 'Open registration now (ignore dates — for testing)', type: 'bool' },
    { k: 'registrationPaused', l: 'Pause registration form', type: 'bool' }, { k: 'resultsPublished', l: 'Results published on website', type: 'bool' },
    { k: 'whatsappShortlisted', l: 'WhatsApp group link — shortlisted (private)', type: 'url', hint: 'Shown only to shortlisted teams (status check + email).' },
    { k: 'whatsappWaitlisted', l: 'WhatsApp group link — waitlisted (private)', type: 'url' },
    { k: 'paymentLink', l: 'Fee payment link (private)', type: 'url' },
  ] },
  { title: 'Prize and fee', fields: [
    { k: 'prizePool', l: 'Prize pool (₹)', type: 'number' }, { k: 'feePerParticipant', l: 'Fee per participant (₹)', type: 'number' }, { k: 'prizeNote', l: 'Prize note', type: 'text' },
  ] },
  { title: 'Logos', fields: [{ k: 'logo', l: 'Main logo (hero, footer)', type: 'image' }, { k: 'logoSmall', l: 'Small logo (navbar)', type: 'image' }] },
  { title: 'Links and contact', fields: [
    { k: 'email', l: 'Contact email', type: 'text' }, { k: 'instagram', l: 'Instagram URL', type: 'url' }, { k: 'pptTemplate', l: 'PPT template link', type: 'url' },
    { k: 'consentLetter', l: 'Consent letter link', type: 'url' }, { k: 'rulebook', l: 'Rulebook PDF link', type: 'url' },
  ] },
];

function SettingsTab({ cfg, saveSettings, call }: { cfg: Cfg; saveSettings: (s: Record<string, unknown>) => Promise<void>; call: Call }) {
  const [s, setS] = useState<Record<string, unknown>>({ ...DEFAULTS.settings, ...cfg.settings });
  const [busy, setBusy] = useState(''); const [msg, setMsg] = useState('');
  const set = (k: string, v: unknown) => setS((x) => ({ ...x, [k]: v }));
  const upload = async (k: string, f?: File) => {
    if (!f) return; setBusy(k);
    const r = await call<{ url: string }>({ action: 'uploadImage', name: f.name, type: f.type, data: await fileToBase64(f) });
    if (r) set(k, r.url); setBusy('');
  };
  return (
    <div className="space-y-6">
      {GROUPS.map((g) => (
        <div key={g.title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="font-display text-lg font-semibold">{g.title}</p>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {g.fields.map((fd) => (
              <label key={fd.k} className="block text-xs text-slate-400">{fd.l}
                {fd.type === 'datetime' && <input type="datetime-local" className={inp + ' mt-1'} value={isoToLocal(String(s[fd.k] ?? ''))} onChange={(e) => set(fd.k, localToIso(e.target.value))} />}
                {fd.type === 'number' && <input type="number" className={inp + ' mt-1'} value={String(s[fd.k] ?? '')} onChange={(e) => set(fd.k, Number(e.target.value))} />}
                {(fd.type === 'text' || fd.type === 'url') && <input className={inp + ' mt-1'} value={String(s[fd.k] ?? '')} onChange={(e) => set(fd.k, e.target.value)} placeholder={fd.type === 'url' ? 'https://…' : ''} />}
                {fd.type === 'bool' && <span className="mt-2 flex items-center gap-2 text-sm text-white"><input type="checkbox" className="h-5 w-5 accent-cyan-400" checked={!!s[fd.k]} onChange={(e) => set(fd.k, e.target.checked)} />{s[fd.k] ? 'Yes' : 'No'}</span>}
                {fd.type === 'image' && (
                  <span className="mt-1 flex items-center gap-3">
                    <span className="grid h-16 w-24 place-items-center rounded-lg bg-snow p-1"><img src={String(s[fd.k] ?? '')} alt="" className="max-h-full max-w-full" /></span>
                    <span className="btn-ghost relative !px-3 !py-2 text-xs">{busy === fd.k ? <Loader2 size={14} className="animate-spin" /> : <ImageIcon size={14} />} Upload new
                      <input type="file" accept="image/*" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => upload(fd.k, e.target.files?.[0])} /></span>
                  </span>
                )}
                {fd.hint && <span className="mt-1 block text-[11px] text-slate-500">{fd.hint}</span>}
              </label>
            ))}
          </div>
        </div>
      ))}
      <PasswordCard call={call} />
      <div className="sticky bottom-4 flex flex-wrap items-center gap-3">
        <button onClick={async () => { if (!confirm('Reset dates, texts and numbers to the website defaults? WhatsApp links, payment link, results and pause switches are kept.')) return; const keep = ['whatsappShortlisted', 'whatsappWaitlisted', 'paymentLink', 'resultsPublished', 'registrationPaused', 'registrationForceOpen']; const k: Record<string, unknown> = { ...DEFAULTS.settings }; keep.forEach((x) => { if (s[x] !== undefined) k[x] = s[x]; }); setS(k); setBusy('save'); await saveSettings(k); setBusy(''); setMsg('Reset to website defaults.'); }} className="btn-ghost">Reset to website defaults</button>
        <button onClick={async () => { setBusy('save'); await saveSettings(s); setBusy(''); setMsg('Saved. The website shows the change on the next page load.'); }} className="btn-primary">{busy === 'save' ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Save settings</button>
        {msg && <span className="text-sm text-brand-lime">{msg}</span>}
      </div>
    </div>
  );
}

function PasswordCard({ call }: { call: Call }) {
  const [o, setO] = useState(''); const [n, setN] = useState(''); const [c, setC] = useState(''); const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const go = async () => {
    setErr(''); setMsg('');
    if (n !== c) { setErr('New passwords do not match.'); return; }
    const r = await call({ action: 'changePassword', oldPassword: o, newPassword: n });
    if (r) { setMsg('Password changed. Use the new password next time you log in.'); setO(''); setN(''); setC(''); }
  };
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <p className="flex items-center gap-2 font-display text-lg font-semibold"><KeyRound size={18} /> Change admin password</p>
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        <input type="password" className={inp} placeholder="Current password" value={o} onChange={(e) => setO(e.target.value)} />
        <input type="password" className={inp} placeholder="New password (8+ letters and numbers)" value={n} onChange={(e) => setN(e.target.value)} />
        <input type="password" className={inp} placeholder="Repeat new password" value={c} onChange={(e) => setC(e.target.value)} />
      </div>
      <button onClick={go} disabled={!o || !n} className="btn-ghost mt-3 !py-2 disabled:opacity-50">Change password</button>
      {msg && <p className="mt-2 text-sm text-brand-lime">{msg}</p>}{err && <p className="mt-2 text-sm text-red-300">{err}</p>}
    </div>
  );
}

/* ---------------------------------------------------------------- Updates */
type Upd = { date: string; title: string; text?: string; link?: { label: string; href: string }; important?: boolean };
function UpdatesTab({ cfg, saveKey }: { cfg: Cfg; saveKey: SaveKey }) {
  const [list, setList] = useState<Upd[]>((cfg.updates as Upd[]) ?? DEFAULTS.updates);
  const [msg, setMsg] = useState('');
  const set = (i: number, patch: Partial<Upd>) => setList((l) => l.map((u, j) => (j === i ? { ...u, ...patch } : u)));
  return (
    <div className="space-y-3">
      <button onClick={() => setList([{ date: new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 16) + ':00+05:30', title: '' }, ...list])} className="btn-ghost !py-2"><Plus size={14} /> New announcement</button>
      {list.map((u, i) => (
        <div key={i} className="grid grid-cols-1 gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-4 md:grid-cols-[200px_1fr_auto]">
          <input type="datetime-local" className={inp} value={isoToLocal(u.date)} onChange={(e) => set(i, { date: localToIso(e.target.value) })} />
          <div className="space-y-2">
            <input className={inp + ' font-semibold'} placeholder="Title" value={u.title} onChange={(e) => set(i, { title: e.target.value })} />
            <input className={inp} placeholder="Details (optional)" value={u.text ?? ''} onChange={(e) => set(i, { text: e.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <input className={inp} placeholder="Button text (optional)" value={u.link?.label ?? ''} onChange={(e) => set(i, { link: { label: e.target.value, href: u.link?.href ?? '' } })} />
              <input className={inp} placeholder="Button link, e.g. #results" value={u.link?.href ?? ''} onChange={(e) => set(i, { link: { label: u.link?.label ?? '', href: e.target.value } })} />
            </div>
          </div>
          <div className="flex items-start gap-3 md:flex-col">
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={!!u.important} onChange={(e) => set(i, { important: e.target.checked })} /> Important</label>
            <button onClick={() => setList(list.filter((_, j) => j !== i))} className="text-slate-400 hover:text-red-300" aria-label="Delete"><Trash2 size={16} /></button>
          </div>
        </div>
      ))}
      <div className="sticky bottom-4 flex items-center gap-3">
        <button onClick={async () => { const clean = list.filter((u) => u.title.trim()).map((u) => ({ ...u, link: u.link?.href ? u.link : undefined })).sort((a, b) => Date.parse(b.date) - Date.parse(a.date)); if (await saveKey('updates', clean)) setMsg('Saved.'); }} className="btn-primary"><Save size={16} /> Save announcements</button>
        {msg && <span className="text-sm text-brand-lime">{msg}</span>}
      </div>
      <p className="text-xs text-slate-500">Each announcement appears on the website at its date and time. The newest one also shows at the top of the home page.</p>
    </div>
  );
}

/* ---------------------------------------------------------------- Content */
const DEF = DEFAULTS as Record<string, unknown>;
const CONTENT: { k: string; l: string; hint: string }[] = [
  { k: 'problems', l: 'Screening problem statements', hint: 'Round 1 list. Keep the same number per track (2 each).' },
  { k: 'dayProblems', l: 'Event-day problem statements', hint: 'Kept secret by the server until the reveal time. Same fields as screening problems, e.g. id "D-CSE-01".' },
  { k: 'keyDates', l: 'Key dates timeline', hint: 'title, start, end, detail, highlight' },
  { k: 'schedule', l: 'Event-day schedule', hint: 'Day 1 / Day 2 slots: time, start, end, title, type' },
  { k: 'partners', l: 'Partners', hint: 'name, logo (e.g. /logos/x.png or an uploaded link), href, note' },
  { k: 'gallery', l: 'Gallery photos', hint: 'src, caption, category (Winners | Teams at work | Organisers | Moments)' },
  { k: 'faq', l: 'FAQ', hint: 'q, a, tag' },
  { k: 'winners', l: 'Final winners', hint: 'place, team, leader, prize' },
  { k: 'posters', l: 'Intro posters', hint: 'src (e.g. /posters/poster-1.jpeg or an uploaded link), title, text, cta {label, href}' },
  { k: 'rules', l: 'Rules', hint: 'Groups: title, icon (users | presentation | wallet | code | map | trophy | shield), points [ ]' },
  { k: 'facilities', l: 'Facilities', hint: 'title, text, icon (utensils | zap | bed | sparkles | heart | badge)' },
  { k: 'bring', l: 'What to bring', hint: 'List of text lines' },
  { k: 'criteria', l: 'Judging criteria', hint: 'round1 and final: label, items [[criterion, max marks], …]. The jury portal uses these.' },
  { k: 'pptStructure', l: 'PPT slide list', hint: 'List of slide titles shown on the website' },
  { k: 'functions', l: 'Function teams', hint: 'List of names' },
];
function ContentTab({ cfg, saveKey, call }: { cfg: Cfg; saveKey: SaveKey; call: Call }) {
  const [k, setK] = useState(CONTENT[0].k);
  const initial = useMemo(() => JSON.stringify(cfg[k] ?? DEF[k], null, 2), [cfg, k]);
  const [text, setText] = useState(initial); const [err, setErr] = useState(''); const [msg, setMsg] = useState(''); const [img, setImg] = useState('');
  useEffect(() => { setText(initial); setErr(''); setMsg(''); }, [initial]);
  const meta = CONTENT.find((c) => c.k === k)!;
  const save = async () => {
    try { const v = JSON.parse(text); if (k === 'criteria' ? !(v && v.round1 && v.final) : !Array.isArray(v)) throw new Error(k === 'criteria' ? 'Needs round1 and final' : 'Must be a list [ … ]'); setErr(''); if (await saveKey(k, v)) setMsg('Saved.'); }
    catch (e) { setErr('Not valid: ' + (e instanceof Error ? e.message : '')); }
  };
  const upload = async (f?: File) => { if (!f) return; setImg('…'); const r = await call<{ url: string }>({ action: 'uploadImage', name: f.name, type: f.type, data: await fileToBase64(f) }); setImg(r ? r.url : ''); };
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[240px_1fr]">
      <div className="flex gap-2 overflow-x-auto lg:flex-col">
        {CONTENT.map((c) => <button key={c.k} onClick={() => setK(c.k)} className={`shrink-0 rounded-xl px-4 py-2.5 text-left text-sm ${k === c.k ? 'bg-ink text-snow' : 'border border-white/10 text-slate-300 hover:text-white'}`}>{c.l}</button>)}
      </div>
      <div>
        <p className="text-sm text-slate-400">{meta.hint}</p>
        <textarea spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} className="mt-3 h-[60vh] w-full rounded-2xl border border-white/15 bg-snow p-4 font-mono text-xs leading-relaxed text-slate-100 focus:border-brand-cyan/60 focus:outline-none" />
        {err && <p className="mt-2 text-sm text-red-300">{err}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button onClick={save} className="btn-primary !py-2"><Save size={14} /> Save</button>
          <button onClick={() => setText(JSON.stringify(DEF[k], null, 2))} className="btn-ghost !py-2">Load website default</button>
          <span className="btn-ghost relative !py-2"><ImageIcon size={14} /> Upload photo → get link<input type="file" accept="image/*" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => upload(e.target.files?.[0])} /></span>
          {msg && <span className="text-sm text-brand-lime">{msg}</span>}
        </div>
        {img && <p className="mt-2 break-all rounded-lg bg-white/5 p-2 font-mono text-xs">Photo link: {img} <button onClick={() => navigator.clipboard?.writeText(img)} className="ml-2 text-brand-cyan">copy</button></p>}
      </div>
    </div>
  );
}


/* ------------------------------------------------------------- Requests */
type Req = Record<string, string>;
function RequestsTab({ call }: { call: Call }) {
  const [rows, setRows] = useState<Req[]>([]); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  const load = useCallback(async () => { setBusy(true); const r = await call<{ rows: Req[] }>({ action: 'listRequests' }); if (r) setRows(r.rows.reverse()); setBusy(false); }, [call]);
  useEffect(() => { load(); }, [load]);
  const decide = async (q: Req, approve: boolean) => {
    const note = prompt(approve ? 'Approve — optional note to the team:' : 'Reject — reason for the team:') ?? null;
    if (note === null) return;
    setBusy(true); const r = await call({ action: 'decideRequest', requestId: q['Request ID'], approve, note });
    if (r) setMsg(`${q['Request ID']} ${approve ? 'approved and applied' : 'rejected'}. The team has been emailed.`); await load();
  };
  const pending = rows.filter((q) => q['Status'] === 'Pending').length;
  return (
    <div>
      <div className="flex items-center gap-3"><p className="font-display text-xl font-semibold">Change requests</p><span className="rounded-full bg-amber-300/15 px-3 py-1 text-xs text-amber-300">{pending} pending</span>
        <button onClick={load} className="btn-ghost !py-1.5 text-xs"><RefreshCw size={12} className={busy ? 'animate-spin' : ''} /> Refresh</button></div>
      <p className="mt-1 text-sm text-slate-400">Each team can raise only one request (team name or one member). Approving applies the change to the Sheet and emails all members.</p>
      {msg && <p className="mt-3 text-sm text-brand-cyan">{msg}</p>}
      <div className="mt-5 space-y-3">
        {rows.map((q) => {
          const d = (() => { try { return JSON.parse(q['Details (JSON)']); } catch { return {}; } })();
          return (
            <div key={q['Request ID']} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex flex-wrap items-center gap-2 text-xs"><span className="font-mono">{q['Request ID']}</span><span className="rounded-full bg-white/10 px-2 py-0.5">{q['Type']}</span>
                <span className={q['Status'] === 'Pending' ? 'text-amber-300' : q['Status'] === 'Approved' ? 'text-brand-lime' : 'text-red-300'}>{q['Status']}</span><span className="text-slate-500">{new Date(q['Requested at']).toLocaleString('en-IN')}</span></div>
              <p className="mt-2 font-semibold">{q['Team ID']} · {q['Team name']}</p>
              <p className="mt-1 text-sm text-slate-300">{q['Type'] === 'Team name' ? <>Rename to <b>{d.newName}</b></> : <>Replace <b>{d.oldMember?.name}</b> ({d.oldMember?.roll}) with <b>{d.newMember?.name}</b> ({d.newMember?.roll} · {d.newMember?.branch} · {d.newMember?.batch} · {d.newMember?.phone} · {d.newMember?.email}) {d.newMember?.idCard && <a href={d.newMember.idCard} target="_blank" rel="noopener noreferrer" className="text-brand-cyan underline">ID card</a>}</>}</p>
              <p className="mt-1 text-xs text-slate-400">Reason: {q['Reason']}{q['Admin note'] ? ` · Note: ${q['Admin note']}` : ''}</p>
              {q['Status'] === 'Pending' && <div className="mt-3 flex gap-2"><button onClick={() => decide(q, true)} className="btn-primary !px-4 !py-1.5 text-xs">Approve & apply</button><button onClick={() => decide(q, false)} className="btn-ghost !px-4 !py-1.5 text-xs">Reject</button></div>}
            </div>
          );
        })}
        {!rows.length && <p className="py-10 text-center text-slate-400">{busy ? 'Loading…' : 'No change requests yet.'}</p>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Jury */
const ROUNDS = [
  { k: 'round1', l: 'Screening (PPT)' }, { k: 'day1', l: 'Event R1 · Problem (20)' }, { k: 'day2', l: 'Event R2 · Midnight (20)' }, { k: 'final', l: 'Event R3 · Final jury (60)' },
] as const;
type Judge = { username: string; name: string; designation: string; rounds: string[]; active: boolean };
type Sum = { teamId: string; team: string; problemId: string; status: string; count: number; average: number | null; parts?: (number | null)[]; judges: { judge: string; total: number; comment: string }[] };
function JuryTab({ call }: { call: Call }) {
  const blank = { username: '', name: '', designation: '', password: '', rounds: ['round1', 'day1', 'day2', 'final'] as string[] };
  const [judges, setJudges] = useState<Judge[]>([]); const [msg, setMsg] = useState(''); const [f, setF] = useState(blank);
  const [round, setRound] = useState<string>('round1'); const [sum, setSum] = useState<Sum[]>([]); const [max, setMax] = useState(100); const [busy, setBusy] = useState(false);
  const loadJ = useCallback(async () => { const r = await call<{ rows: Judge[] }>({ action: 'listJudges' }); if (r) setJudges(r.rows); }, [call]);
  const loadS = useCallback(async () => { setBusy(true); const r = await call<{ rows: Sum[]; max: number }>({ action: 'scoreSummary', round }); if (r) { setSum(r.rows); setMax(r.max ?? 100); } setBusy(false); }, [call, round]);
  useEffect(() => { loadJ(); }, [loadJ]);
  useEffect(() => { loadS(); }, [loadS]);
  const save = async () => { const r = await call({ action: 'saveJudge', ...f }); if (r) { setMsg(`Saved ${f.username}. Share the username and password with the judge: ${location.origin}/jury`); setF(blank); loadJ(); } };
  const remove = async (u: string) => { if (!confirm(`Remove ${u}? They lose access immediately (their scores are kept).`)) return; if (await call({ action: 'removeJudge', username: u })) loadJ(); };
  const csv = () => {
    const head = round === 'overall' ? ['Rank', 'Team ID', 'Team', 'Problem', 'R1 (20)', 'R2 (20)', 'R3 (60)', 'Total (100)'] : ['Rank', 'Team ID', 'Team', 'Problem', 'Status', 'Judges', `Average /${max}`];
    const body = sum.map((x, i) => round === 'overall' ? [i + 1, x.teamId, x.team, x.problemId, ...(x.parts ?? []).map((v) => v ?? ''), x.average ?? ''] : [i + 1, x.teamId, x.team, x.problemId, x.status, x.count, x.average ?? '']);
    const text = [head, ...body].map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv' })), download: `scores-${round}.csv` }).click();
  };
  const toggle = (k: string) => setF((x) => ({ ...x, rounds: x.rounds.includes(k) ? x.rounds.filter((r) => r !== k) : [...x.rounds, k] }));
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[380px_1fr]">
      <div className="space-y-4">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="font-display text-lg font-semibold">Add or update a judge</p>
          <div className="mt-4 space-y-3">
            <input className={inp} placeholder="Username (e.g. judge.ravi)" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} />
            <input className={inp} placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            <input className={inp} placeholder="Designation, company" value={f.designation} onChange={(e) => setF({ ...f, designation: e.target.value })} />
            <input className={inp} placeholder="Password (min 6; leave empty to keep)" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
            <div className="grid grid-cols-2 gap-2 text-xs">{ROUNDS.map((r) => <label key={r.k} className="flex items-center gap-2"><input type="checkbox" checked={f.rounds.includes(r.k)} onChange={() => toggle(r.k)} /> {r.l}</label>)}</div>
            <button onClick={save} disabled={!f.username || !f.name || !f.rounds.length} className="btn-primary w-full !py-2 disabled:opacity-50"><Plus size={14} /> Save judge</button>
            {msg && <p className="break-all text-xs text-brand-lime">{msg}</p>}
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="font-display text-lg font-semibold">Judges ({judges.length})</p>
          <ul className="mt-3 divide-y divide-white/5">
            {judges.map((j) => (
              <li key={j.username} className="flex items-center gap-3 py-2 text-sm">
                <div className="flex-1"><p className="font-semibold">{j.name}</p><p className="text-xs text-slate-400">{j.username} · {j.rounds.map((k) => ROUNDS.find((r) => r.k === k)?.l ?? k).join(', ')}</p></div>
                <button onClick={() => setF({ username: j.username, name: j.name, designation: j.designation, password: '', rounds: j.rounds })} className="text-xs text-brand-cyan">Edit</button>
                <button onClick={() => remove(j.username)} className="text-slate-400 hover:text-red-300" aria-label="Remove"><Trash2 size={15} /></button>
              </li>
            ))}
            {!judges.length && <li className="py-4 text-sm text-slate-400">No judges yet.</li>}
          </ul>
          <p className="mt-3 text-xs text-slate-500">Jury portal: <a href="/jury" target="_blank" className="text-brand-cyan">{location.origin}/jury</a></p>
        </div>
      </div>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="mr-2 font-display text-xl font-semibold">Scores</p>
          {[...ROUNDS, { k: 'overall', l: 'Event total (100)' }].map((r) => <button key={r.k} onClick={() => setRound(r.k)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${round === r.k ? 'bg-ink text-snow' : 'border border-white/15 text-slate-300'}`}>{r.l}</button>)}
          <button onClick={loadS} className="btn-ghost !py-1.5 text-xs"><RefreshCw size={12} className={busy ? 'animate-spin' : ''} /> Refresh</button>
          <button onClick={csv} className="btn-ghost !py-1.5 text-xs"><Download size={12} /> CSV</button>
        </div>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-wider text-slate-400"><tr>{(round === 'overall' ? ['#', 'Team', 'Problem', 'R1 /20', 'R2 /20', 'R3 /60', 'Total /100'] : ['#', 'Team', 'Problem', 'Status', 'Judges', `Average /${max}`, 'Per judge']).map((h) => <th key={h} className="px-3 py-3">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-white/5">
              {sum.map((x, i) => (
                <tr key={x.teamId}>
                  <td className="px-3 py-2 font-mono text-xs">{x.average == null ? '—' : i + 1}</td>
                  <td className="px-3 py-2"><b>{x.team}</b><div className="font-mono text-xs text-slate-400">{x.teamId}</div></td>
                  <td className="px-3 py-2 font-mono text-xs">{x.problemId}</td>
                  {round === 'overall' ? (x.parts ?? []).map((v, k) => <td key={k} className="px-3 py-2">{v ?? '—'}</td>) : <>
                    <td className={`px-3 py-2 text-xs ${tone[x.status] ?? ''}`}>{x.status}</td>
                    <td className="px-3 py-2">{x.count}</td>
                  </>}
                  <td className="px-3 py-2 font-display text-lg font-bold text-brand-cyan">{x.average ?? '—'}</td>
                  {round !== 'overall' && <td className="px-3 py-2 text-xs text-slate-400">{x.judges.map((j) => <div key={j.judge} title={j.comment}>{j.judge}: <b className="text-white">{j.total}</b></div>)}</td>}
                </tr>
              ))}
              {!sum.length && <tr><td colSpan={7} className="px-3 py-10 text-center text-slate-400">{busy ? 'Loading…' : 'No teams yet.'}</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">Event total = average of judges in R1 (20) + R2 (20) + R3 (60). Screening ranks all teams; event rounds list only shortlisted teams.</p>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- Progress */
type CP = { id: string; title: string; opensAt: string; dueAt: string; final?: boolean };
type PRow = { teamId: string; checkpoint: string; data: Record<string, string | number>; updated: string };
function ProgressTab({ call, saveKey }: { call: Call; saveKey: SaveKey }) {
  const [cps, setCps] = useState<CP[]>([]); const [teams, setTeams] = useState<{ teamId: string; team: string; problemId: string }[]>([]);
  const [rows, setRows] = useState<PRow[]>([]); const [open, setOpen] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { setBusy(true); const r = await call<{ checkpoints: CP[]; teams: typeof teams; rows: PRow[] }>({ action: 'listProgress' }); if (r) { setCps(r.checkpoints); setTeams(r.teams); setRows(r.rows); } setBusy(false); }, [call]);
  useEffect(() => { load(); }, [load]);
  const get = (t: string, c: string) => rows.find((x) => x.teamId === t && x.checkpoint === c);
  const setCp = (i: number, p: Partial<CP>) => setCps((l) => l.map((c, k) => (k === i ? { ...c, ...p } : c)));
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="flex items-center gap-3"><p className="font-display text-lg font-semibold">Checkpoints and deadlines</p><button onClick={load} className="btn-ghost !py-1 text-xs"><RefreshCw size={12} className={busy ? 'animate-spin' : ''} /> Refresh</button></div>
        <p className="mt-1 text-xs text-slate-400">Teams can post an update only between “opens” and “due”. The last one (final) collects the GitHub link.</p>
        <div className="mt-4 space-y-2">
          {cps.map((c, i) => (
            <div key={c.id} className="grid grid-cols-1 gap-2 md:grid-cols-[1fr_200px_200px_auto]">
              <input className={inp} value={c.title} onChange={(e) => setCp(i, { title: e.target.value })} />
              <input type="datetime-local" className={inp} value={isoToLocal(c.opensAt)} onChange={(e) => setCp(i, { opensAt: localToIso(e.target.value) })} />
              <input type="datetime-local" className={inp} value={isoToLocal(c.dueAt)} onChange={(e) => setCp(i, { dueAt: localToIso(e.target.value) })} />
              {!c.final ? <button onClick={() => setCps(cps.filter((_, k) => k !== i))} className="text-slate-400 hover:text-red-300" aria-label="Remove"><Trash2 size={15} /></button> : <span className="self-center text-xs text-brand-lime">final</span>}
            </div>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <button onClick={() => setCps([...cps.filter((c) => !c.final), { id: 'c' + Date.now().toString(36), title: 'New checkpoint', opensAt: '2027-01-08T14:00:00+05:30', dueAt: '2027-01-08T16:00:00+05:30' }, ...cps.filter((c) => c.final)])} className="btn-ghost !py-2"><Plus size={14} /> Add checkpoint</button>
          <button onClick={async () => { if (await saveKey('checkpoints', cps)) setMsg('Checkpoints saved.'); }} className="btn-primary !py-2"><Save size={14} /> Save checkpoints</button>
          {msg && <span className="self-center text-sm text-brand-lime">{msg}</span>}
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="bg-white/5 text-xs uppercase tracking-wider text-slate-400"><tr><th className="px-3 py-3">Team</th>{cps.map((c) => <th key={c.id} className="px-3 py-3">{c.final ? 'GitHub' : c.title.split(' (')[0]}</th>)}</tr></thead>
          <tbody className="divide-y divide-white/5">
            {teams.map((t) => (
              <>
                <tr key={t.teamId} className="cursor-pointer hover:bg-white/[0.03]" onClick={() => setOpen(open === t.teamId ? '' : t.teamId)}>
                  <td className="px-3 py-2"><b>{t.team}</b><div className="font-mono text-xs text-slate-400">{t.teamId}</div></td>
                  {cps.map((c) => { const g = get(t.teamId, c.id); return <td key={c.id} className="px-3 py-2 text-xs">{!g ? <span className="text-slate-600">—</span> : c.final ? <a href={String(g.data.github)} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="text-brand-cyan underline">repo</a> : <span className="text-brand-lime">✓ {g.data.percent}%</span>}</td>; })}
                </tr>
                {open === t.teamId && (
                  <tr key={t.teamId + '-d'}><td colSpan={cps.length + 1} className="bg-white/[0.02] px-4 py-3 text-xs text-slate-300">
                    {cps.map((c) => { const g = get(t.teamId, c.id); return g ? <p key={c.id} className="mb-2"><b className="text-white">{c.title}:</b> {Object.entries(g.data).filter(([, v]) => v !== '').map(([k, v]) => `${k}: ${v}`).join(' · ')}</p> : null; })}
                  </td></tr>
                )}
              </>
            ))}
            {!teams.length && <tr><td colSpan={cps.length + 1} className="px-3 py-10 text-center text-slate-400">No shortlisted teams yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">Team dashboard for shortlisted teams: <a href="/team" target="_blank" className="text-brand-cyan">{location.origin}/team</a></p>
    </div>
  );
}

/* ------------------------------------------------------ Team & faculty */
type M = { name: string; role: string; dept?: string; photo?: string; linkedin?: string; website?: string; bio?: string; roll?: string; phone?: string; location?: string; rounds?: string };
type G = { id: string; title: string; short: string; subtitle?: string; members: M[] };
type F = { name: string; designation: string; dept: string };
const DEPTS = ['CSE', 'DE', 'IECT', 'ECE', 'ME', 'EEE', 'CHEM', 'CIVIL'];
const normDept = (raw: string) => {
  const u = raw.toUpperCase();
  if (/\(CSE\)|COMPUTER SCIENCE|^CSE$/.test(u)) return 'CSE';
  if (/\(DE\)|DATA ENG|^DE$/.test(u)) return 'DE';
  if (/IECT|INFORMATION ENG|^IT$/.test(u)) return 'IECT';
  if (/\(ECE\)|ELECTRONICS AND COMM|^ECE$/.test(u)) return 'ECE';
  if (/\(EEE\)|ELECTRICAL|^EEE$/.test(u)) return 'EEE';
  if (/\(ME\)|MECHANICAL|^ME$/.test(u)) return 'ME';
  if (/CHEM/.test(u)) return 'CHEM';
  if (/CIVIL|\(CE\)|^CE$/.test(u)) return 'CIVIL';
  return raw.trim();
};

/** Judges or mentors: flat list with photo upload. */
function PeopleEditor({ kind, list, setList, call, onSave }: { kind: 'judge' | 'mentor'; list: M[]; setList: (f: (l: M[]) => M[]) => void; call: Call; onSave: () => void }) {
  const [up, setUp] = useState('');
  const set = (i: number, patch: Partial<M>) => setList((l) => l.map((m, k) => (k === i ? { ...m, ...patch } : m)));
  const move = (i: number, d: number) => setList((l) => { const ms = [...l]; const t = i + d; if (t < 0 || t >= ms.length) return l; [ms[i], ms[t]] = [ms[t], ms[i]]; return ms; });
  const photo = async (i: number, f?: File) => { if (!f) return; setUp(String(i)); const r = await call<{ url: string }>({ action: 'uploadImage', name: f.name, type: f.type, data: await fileToBase64(f) }); if (r) set(i, { photo: r.url }); setUp(''); };
  return (
    <div className="mt-5">
      <p className="max-w-3xl text-sm text-slate-400">{kind === 'judge'
        ? 'Judges evaluate Round 1 (online screening) and/or the final jury. Write which rounds each judge covers in “Rounds”, e.g. “Round 1 screening · Final jury”. To let a judge enter marks, also create a login in the Jury tab.'
        : 'Mentors guide teams during the 24 hours and do not award marks. Use “Availability” for the time or area, e.g. “Full 24 hours” or “Night shift · Web & AI”.'}</p>
      <div className="mt-4 space-y-3">
        {list.map((m, i) => (
          <div key={i} className="grid grid-cols-1 gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 md:grid-cols-[110px_1fr_auto]">
            <div className="flex flex-col items-center gap-2">
              <span className="grid h-24 w-24 place-items-center overflow-hidden rounded-xl bg-navy-800 text-xs text-slate-500">{m.photo ? <img src={m.photo} alt="" className="h-full w-full object-cover" /> : 'No photo'}</span>
              <span className="btn-ghost relative !px-3 !py-1 text-[11px]">{up === String(i) ? <Loader2 size={12} className="animate-spin" /> : <ImageIcon size={12} />} Photo<input type="file" accept="image/*" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => photo(i, e.target.files?.[0])} /></span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input className={inp} placeholder="Name" value={m.name} onChange={(e) => set(i, { name: e.target.value })} />
              <input className={inp} placeholder="Designation (e.g. Director of Engineering)" value={m.role} onChange={(e) => set(i, { role: e.target.value })} />
              <input className={inp} placeholder="Organisation / department" value={m.dept ?? ''} onChange={(e) => set(i, { dept: e.target.value })} />
              <input className={inp} placeholder="Location (optional)" value={m.location ?? ''} onChange={(e) => set(i, { location: e.target.value })} />
              <input className={inp} placeholder={kind === 'judge' ? 'Rounds (e.g. Round 1 screening · Final jury)' : 'Availability (e.g. Full 24 hours)'} value={m.rounds ?? ''} onChange={(e) => set(i, { rounds: e.target.value })} />
              <input className={inp} placeholder="LinkedIn URL (optional)" value={m.linkedin ?? ''} onChange={(e) => set(i, { linkedin: e.target.value })} />
              <textarea className={inp + ' sm:col-span-2'} rows={2} placeholder="Short bio (optional)" value={m.bio ?? ''} onChange={(e) => set(i, { bio: e.target.value })} />
              <input className={inp + ' sm:col-span-2'} placeholder="…or paste a photo link (e.g. /gallery/name.jpg)" value={m.photo ?? ''} onChange={(e) => set(i, { photo: e.target.value })} />
            </div>
            <div className="flex gap-2 md:flex-col">
              <button onClick={() => move(i, -1)} className="rounded-lg border border-white/15 px-2 py-1 text-xs">↑</button>
              <button onClick={() => move(i, 1)} className="rounded-lg border border-white/15 px-2 py-1 text-xs">↓</button>
              <button onClick={() => setList((l) => l.filter((_, k) => k !== i))} className="text-slate-400 hover:text-red-300" aria-label="Remove"><Trash2 size={16} /></button>
            </div>
          </div>
        ))}
        {!list.length && <p className="rounded-2xl border border-dashed border-white/15 p-6 text-center text-sm text-slate-400">No {kind}s yet — the website shows “To be announced”.</p>}
      </div>
      <div className="sticky bottom-4 mt-4 flex w-max flex-wrap gap-2 rounded-full border border-white/10 bg-paper/90 p-2 backdrop-blur">
        <button onClick={() => setList((l) => [...l, { name: '', role: '' }])} className="btn-ghost !py-2"><Plus size={14} /> Add {kind}</button>
        <button onClick={onSave} className="btn-primary !py-2"><Save size={14} /> Save {kind}s</button>
      </div>
    </div>
  );
}

function TeamTab({ cfg, saveKey, call }: { cfg: Cfg; saveKey: SaveKey; call: Call }) {
  const [part, setPart] = useState<'team' | 'judges' | 'mentors' | 'faculty' | 'contacts'>('team');
  const [groups, setGroups] = useState<G[]>(() => mergeTeam(DEF.team as TeamGroup[], cfg.team) as G[]);
  const [judges, setJudges] = useState<M[]>(() => JSON.parse(JSON.stringify((cfg.judges as M[]) ?? DEF.judges)));
  const [mentors, setMentors] = useState<M[]>(() => JSON.parse(JSON.stringify((cfg.mentors as M[]) ?? DEF.mentors)));
  const [gi, setGi] = useState(0);
  const [fac, setFac] = useState<F[]>(() => (cfg.faculty as F[]) ?? (DEF.faculty as F[]));
  const [contacts, setContacts] = useState<{ name: string; role: string; phone: string }[]>(() => (cfg.contacts as never) ?? (DEF.contacts as never));
  const [fd, setFd] = useState('All'); const [paste, setPaste] = useState(''); const [msg, setMsg] = useState(''); const [up, setUp] = useState('');
  const g = groups[gi];
  const vol = g?.id === 'volunteers';
  const setMember = (i: number, patch: Partial<M>) => setGroups((gs) => gs.map((x, j) => (j === gi ? { ...x, members: x.members.map((m, k) => (k === i ? { ...m, ...patch } : m)) } : x)));
  const move = (i: number, d: number) => setGroups((gs) => gs.map((x, j) => { if (j !== gi) return x; const ms = [...x.members]; const t = i + d; if (t < 0 || t >= ms.length) return x; [ms[i], ms[t]] = [ms[t], ms[i]]; return { ...x, members: ms }; }));
  const photo = async (i: number, f?: File) => {
    if (!f) return; setUp(String(i));
    const r = await call<{ url: string }>({ action: 'uploadImage', name: f.name, type: f.type, data: await fileToBase64(f) });
    if (r) setMember(i, { photo: r.url }); setUp('');
  };
  const parsePaste = (mode: 'replace' | 'add') => {
    const rows = paste.split(/\r?\n/).map((l) => l.split('\t').map((c) => c.trim())).filter((c) => c.length >= 3)
      .map((c) => (/^\d+$/.test(c[0]) ? c.slice(1) : c)).filter((c) => c[0] && !/^name$/i.test(c[0]))
      .map((c) => ({ name: c[0], designation: c[1] ?? '', dept: normDept(c[2] ?? '') }));
    if (!rows.length) { setMsg('Nothing found. Copy rows from Excel with columns: (S.No) · Name · Designation · Department.'); return; }
    setFac(mode === 'replace' ? rows : [...fac, ...rows]); setPaste(''); setMsg(`${rows.length} faculty ${mode === 'replace' ? 'loaded' : 'added'}. Click Save.`);
  };
  const shownFac = fac.map((f, i) => ({ f, i })).filter(({ f }) => fd === 'All' || f.dept === fd);

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {([['team', 'Organising committee (with photos)'], ['judges', `Judges (${judges.length})`], ['mentors', `Mentors (${mentors.length})`], ['faculty', `Faculty list (${fac.length})`], ['contacts', 'Query contacts']] as const).map(([k, l]) => (
          <button key={k} onClick={() => { setPart(k); setMsg(''); }} className={`rounded-full px-4 py-2 text-sm ${part === k ? 'bg-ink text-snow' : 'border border-white/15 text-slate-300'}`}>{l}</button>
        ))}
      </div>
      {msg && <p className="mt-3 text-sm text-brand-cyan">{msg}</p>}

      {part === 'team' && g && (
        <div className="mt-5">
          <div className="flex flex-wrap gap-2">{groups.map((x, j) => <button key={x.id} onClick={() => setGi(j)} className={`rounded-xl px-3 py-2 text-xs ${gi === j ? 'bg-brand-yellow text-ink' : 'border border-white/15 text-slate-300'}`}>{x.short} · {x.members.length}</button>)}</div>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <input className={inp} value={g.title} onChange={(e) => setGroups((gs) => gs.map((x, j) => (j === gi ? { ...x, title: e.target.value } : x)))} placeholder="Section title" />
            <input className={inp} value={g.subtitle ?? ''} onChange={(e) => setGroups((gs) => gs.map((x, j) => (j === gi ? { ...x, subtitle: e.target.value } : x)))} placeholder="Subtitle" />
          </div>
          <div className="mt-4 space-y-3">
            {g.members.map((m, i) => (
              <div key={i} className="grid grid-cols-1 gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 md:grid-cols-[110px_1fr_auto]">
                <div className="flex flex-col items-center gap-2">
                  <span className="grid h-24 w-24 place-items-center overflow-hidden rounded-xl bg-navy-800 text-xs text-slate-500">{m.photo ? <img src={m.photo} alt="" className="h-full w-full object-cover" /> : 'No photo'}</span>
                  <span className="btn-ghost relative !px-3 !py-1 text-[11px]">{up === String(i) ? <Loader2 size={12} className="animate-spin" /> : <ImageIcon size={12} />} Photo<input type="file" accept="image/*" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => photo(i, e.target.files?.[0])} /></span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input className={inp} placeholder="Name" value={m.name} onChange={(e) => setMember(i, { name: e.target.value })} />
                  <input className={inp} placeholder="Role (e.g. Student Coordinator · F7)" value={m.role} onChange={(e) => setMember(i, { role: e.target.value })} />
                  <input className={inp} placeholder="Department / designation" value={m.dept ?? ''} onChange={(e) => setMember(i, { dept: e.target.value })} />
                  {vol ? <>
                    <input className={inp} placeholder="Roll number" value={m.roll ?? ''} onChange={(e) => setMember(i, { roll: e.target.value })} />
                    <input className={inp} placeholder="Contact number" value={m.phone ?? ''} onChange={(e) => setMember(i, { phone: e.target.value })} />
                  </> : <>
                    <input className={inp} placeholder="LinkedIn URL (optional)" value={m.linkedin ?? ''} onChange={(e) => setMember(i, { linkedin: e.target.value })} />
                    <input className={inp} placeholder="Website / profile URL (optional)" value={m.website ?? ''} onChange={(e) => setMember(i, { website: e.target.value })} />
                    <textarea className={inp + ' sm:col-span-2'} rows={2} placeholder="Short bio shown with typing effect (optional)" value={m.bio ?? ''} onChange={(e) => setMember(i, { bio: e.target.value })} />
                  </>}
                  <input className={inp + ' sm:col-span-2'} placeholder="…or paste a photo link (e.g. /team/name.jpg)" value={m.photo ?? ''} onChange={(e) => setMember(i, { photo: e.target.value })} />
                </div>
                <div className="flex gap-2 md:flex-col">
                  <button onClick={() => move(i, -1)} className="rounded-lg border border-white/15 px-2 py-1 text-xs">↑</button>
                  <button onClick={() => move(i, 1)} className="rounded-lg border border-white/15 px-2 py-1 text-xs">↓</button>
                  <button onClick={() => setGroups((gs) => gs.map((x, j) => (j === gi ? { ...x, members: x.members.filter((_, k) => k !== i) } : x)))} className="text-slate-400 hover:text-red-300" aria-label="Remove"><Trash2 size={16} /></button>
                </div>
              </div>
            ))}
          </div>
          <div className="sticky bottom-4 mt-4 flex w-max flex-wrap gap-2 rounded-full border border-white/10 bg-paper/90 p-2 backdrop-blur">
            <button onClick={() => setGroups((gs) => gs.map((x, j) => (j === gi ? { ...x, members: [...x.members, { name: '', role: '' }] } : x)))} className="btn-ghost !py-2"><Plus size={14} /> Add person</button>
            <button onClick={async () => { if (await saveKey('team', groups)) setMsg('Team saved. It shows on the website on the next page load.'); }} className="btn-primary !py-2"><Save size={14} /> Save team</button>
          </div>
        </div>
      )}

      {part === 'judges' && <PeopleEditor kind="judge" list={judges} setList={setJudges} call={call} onSave={async () => { if (await saveKey('judges', judges.filter((m) => m.name.trim()))) setMsg('Judges saved. They show on the website on the next page load.'); }} />}
      {part === 'mentors' && <PeopleEditor kind="mentor" list={mentors} setList={setMentors} call={call} onSave={async () => { if (await saveKey('mentors', mentors.filter((m) => m.name.trim()))) setMsg('Mentors saved. They show on the website on the next page load.'); }} />}

      {part === 'faculty' && (
        <div className="mt-5 grid grid-cols-1 gap-6 xl:grid-cols-[1fr_360px]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <select value={fd} onChange={(e) => setFd(e.target.value)} className={inp + ' max-w-xs bg-navy-900'}><option value="All">All departments</option>{DEPTS.map((d) => <option key={d}>{d}</option>)}</select>
              <span className="text-xs text-slate-400">{shownFac.length} shown</span>
            </div>
            <div className="mt-3 max-h-[60vh] space-y-1.5 overflow-y-auto pr-1">
              {shownFac.map(({ f, i }) => (
                <div key={i} className="grid grid-cols-[1fr_1fr_170px_auto] gap-2">
                  <input className={inp} value={f.name} onChange={(e) => setFac(fac.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} />
                  <input className={inp} value={f.designation} onChange={(e) => setFac(fac.map((x, k) => (k === i ? { ...x, designation: e.target.value } : x)))} />
                  <select className={inp + ' bg-navy-900'} value={f.dept} onChange={(e) => setFac(fac.map((x, k) => (k === i ? { ...x, dept: e.target.value } : x)))}>{DEPTS.map((d) => <option key={d}>{d}</option>)}</select>
                  <button onClick={() => setFac(fac.filter((_, k) => k !== i))} className="text-slate-400 hover:text-red-300" aria-label="Remove"><Trash2 size={15} /></button>
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <button onClick={() => setFac([...fac, { name: '', designation: 'Assistant Professor', dept: fd === 'All' ? 'CSE' : fd }])} className="btn-ghost !py-2"><Plus size={14} /> Add faculty</button>
              <button onClick={async () => { if (await saveKey('faculty', fac.filter((f) => f.name.trim()))) setMsg('Faculty list saved.'); }} className="btn-primary !py-2"><Save size={14} /> Save faculty list</button>
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="font-semibold">Paste from Excel</p>
            <p className="mt-1 text-xs text-slate-400">Copy rows with columns: S.No (optional) · Name · Designation · Department. Department can be the full name, e.g. “ELECTRONICS AND COMMUNICATION ENGINEERING (ECE)”.</p>
            <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={10} className={inp + ' mt-3 font-mono text-xs'} placeholder={'1\tDr. A. Name\tProfessor\tCSE'} />
            <div className="mt-2 flex gap-2"><button onClick={() => parsePaste('add')} className="btn-ghost !py-1.5 text-xs">Add to list</button><button onClick={() => parsePaste('replace')} className="btn-ghost !py-1.5 text-xs">Replace whole list</button></div>
          </div>
        </div>
      )}

      {part === 'contacts' && (
        <div className="mt-5 max-w-3xl space-y-2">
          <p className="text-sm text-slate-400">Shown in the footer under “Contact &amp; queries”. Tapping a number calls it on phones.</p>
          {contacts.map((c, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_160px_auto] gap-2">
              <input className={inp} placeholder="Name" value={c.name} onChange={(e) => setContacts(contacts.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} />
              <input className={inp} placeholder="Role" value={c.role} onChange={(e) => setContacts(contacts.map((x, k) => (k === i ? { ...x, role: e.target.value } : x)))} />
              <input className={inp} placeholder="Phone" value={c.phone} onChange={(e) => setContacts(contacts.map((x, k) => (k === i ? { ...x, phone: e.target.value } : x)))} />
              <button onClick={() => setContacts(contacts.filter((_, k) => k !== i))} className="text-slate-400 hover:text-red-300" aria-label="Remove"><Trash2 size={15} /></button>
            </div>
          ))}
          <div className="flex gap-2 pt-2">
            <button onClick={() => setContacts([...contacts, { name: '', role: '', phone: '' }])} className="btn-ghost !py-2"><Plus size={14} /> Add contact</button>
            <button onClick={async () => { if (await saveKey('contacts', contacts.filter((c) => c.name && c.phone))) setMsg('Contacts saved.'); }} className="btn-primary !py-2"><Save size={14} /> Save contacts</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------- Shell */
type Call = <T = Record<string, unknown>>(body: Record<string, unknown>) => Promise<(T & { ok: boolean }) | null>;
type SaveKey = (key: string, value: unknown) => Promise<boolean>;
const TABS = [
  { id: 'regs', l: 'Registrations', i: Users }, { id: 'requests', l: 'Change requests', i: Repeat2 }, { id: 'jury', l: 'Jury', i: Gavel }, { id: 'progress', l: 'Progress', i: Activity }, { id: 'team', l: 'Team & faculty', i: UserCog }, { id: 'settings', l: 'Settings', i: Settings },
  { id: 'updates', l: 'Announcements', i: Megaphone }, { id: 'content', l: 'Content', i: FileJson },
] as const;

export default function Admin() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN) ?? '');
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('regs');
  const [cfg, setCfg] = useState<Cfg | null>(null);
  const [err, setErr] = useState('');
  const logout = () => { sessionStorage.removeItem(TOKEN); setToken(''); setCfg(null); };

  const call: Call = useCallback(async (body) => {
    try {
      const r = await api({ ...body, token });
      if (!r.ok) { setErr(r.error ?? 'Error'); if (/log in/i.test(r.error ?? '')) logout(); return null; }
      setErr(''); return r as never;
    } catch { setErr('Network error. Check your internet.'); return null; }
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (token) call<{ config: Cfg }>({ action: 'getConfig' }).then((r) => r && setCfg(r.config)); }, [token, call]);
  const saveKey: SaveKey = async (key, value) => { const r = await call({ action: 'saveConfig', key, value }); if (r) setCfg((c) => ({ ...c, [key]: value })); return !!r; };
  const saveSettings = async (s: Record<string, unknown>) => {
    const def = DEFAULTS.settings as Record<string, unknown>;
    const diff: Record<string, unknown> = {};
    Object.entries(s).forEach(([k, v]) => { if (JSON.stringify(v) !== JSON.stringify(def[k])) diff[k] = v; });
    await saveKey('settings', diff); // only changed values are stored, so website updates are not blocked by old copies
  };

  useEffect(() => { document.title = 'Admin · SANKALP 2.0'; }, []);
  if (!token) return <Login onIn={setToken} />;

  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-40 border-b-2 border-ink bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 pt-3">
          <span className="rounded-lg border-2 border-ink bg-snow px-1.5 py-1 shadow-[0_3px_0_#0B1D30]"><img src={EVENT.logoSmall} alt="" className="h-9 w-auto" /></span>
          <div><p className="font-head text-lg font-bold leading-none">Admin panel</p><p className="mt-1 text-xs text-slate-500">SANKALP 2.0 · MVGRCE(A)</p></div>
          <a href="/" target="_blank" className="btn-ghost ml-auto !px-3 !py-1.5 text-xs">View site ↗</a>
          <button onClick={logout} className="grid h-9 w-9 place-items-center rounded-full border-2 border-ink bg-snow hover:bg-brand-yellow" aria-label="Log out"><LogOut size={16} /></button>
        </div>
        <nav className="mx-auto flex max-w-7xl flex-wrap gap-1.5 px-4 py-3">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`relative flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition ${tab === t.id ? 'text-ink' : 'text-slate-400 hover:bg-white/5 hover:text-ink'}`}>
              {tab === t.id && <motion.span layoutId="admin-tab" className="absolute inset-0 rounded-full border-2 border-ink bg-brand-yellow shadow-[0_3px_0_#0B1D30]" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
              <span className="relative flex items-center gap-2"><t.i size={14} />{t.l}</span>
            </button>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        {err && <p className="mb-4 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">{err}</p>}
        {!cfg ? <p className="flex items-center gap-2 text-slate-400"><Loader2 className="animate-spin" size={16} /> Loading…</p> : (
          <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
            {tab === 'regs' && <Registrations call={call} cfg={cfg} saveSettings={saveSettings} />}
            {tab === 'requests' && <RequestsTab call={call} />}
            {tab === 'jury' && <JuryTab call={call} />}
            {tab === 'progress' && <ProgressTab call={call} saveKey={saveKey} />}
            {tab === 'team' && <TeamTab cfg={cfg} saveKey={saveKey} call={call} />}
            {tab === 'settings' && <SettingsTab cfg={cfg} saveSettings={saveSettings} call={call} />}
            {tab === 'updates' && <UpdatesTab cfg={cfg} saveKey={saveKey} />}
            {tab === 'content' && <ContentTab cfg={cfg} saveKey={saveKey} call={call} />}
          </motion.div>
          </AnimatePresence>
        )}
        <p className="mt-10 flex items-center gap-2 text-xs text-slate-500"><CheckCircle2 size={12} /> Changes are saved to your Google Sheet (Config tab) and appear on the website on the next page load.</p>
      </main>
    </div>
  );
}
