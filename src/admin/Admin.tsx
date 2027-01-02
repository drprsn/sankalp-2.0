import { Activity, Award, Building2, ScanLine, Target, ClipboardList, FileSignature, LayoutDashboard, Wallet, Headset, ListChecks, CheckCircle2, Download, Gavel, KeyRound, Repeat2, UserCog, ExternalLink, Eye, EyeOff, FileJson, Image as ImageIcon, Loader2, LogOut, Mail, Megaphone, Plus, RefreshCw, Save, Settings, Trash2, Upload, Users } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { API_URL, EVENT } from '../config/event';
import { DEFAULTS, api, fileToBase64, isoToLocal, localToIso, mergeFaculty, mergeTeam } from '../lib/api';
import { HelpDeskTab } from './HelpDeskTab';
import { CriteriaForm, ListForm, TextsForm } from './FormEditor';
import { FieldsPanel } from './FieldsPanel';
import { BUILTIN, normFields, type FieldDef as MField } from '../data/fields';
import { isStudentLevel, roleOf, type TeamGroup } from '../data/team';
import { LevelsPanel } from './LevelsPanel';
import { EmailsTab, SendPreviewModal } from './EmailsTab';
import { GreetMail } from './GreetMail';
import { TeamsExport } from './TeamsExport';
import { PaymentsTab } from './PaymentsTab';
import { DeadlineEdit } from './DeadlineEdit';
import { OverviewTab } from './OverviewTab';
import { ConsentTab } from './ConsentTab';
import { CrewTab } from './CrewTab';
import { readQr, upiId, upiName } from '../lib/readQr';
import { Qr } from '../components/Qr';
import { VenuesTab } from './VenuesTab';
import { CertTab } from './CertTab';
import { EventProblemsTab } from './EventProblemsTab';
import { FileModal, type FileData } from '../components/FileView';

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
const STATUSES = ['Submitted', 'Shortlisted', 'Waitlisted', 'Not shortlisted', 'Seat released', 'Dropped'];
const tone: Record<string, string> = { Dropped: 'text-red-400', Shortlisted: 'text-brand-lime', Waitlisted: 'text-amber-300', 'Not shortlisted': 'text-slate-400', Submitted: 'text-brand-cyan', 'Seat released': 'text-red-300' };

type SumRow = { teamId: string; team: string; problemId: string; status: string; size?: number; count: number; average: number | null };

/**
 * Build the shortlist from the judges' Round 1 marks. The admin gives the number of teams; teams with the SAME marks are
 * never split silently — the panel shows the tie and asks the admin to take all of them in or leave all of them out.
 * The remaining teams go to the waitlist in order of marks. Marks are never shown on the website; the admin decides
 * whether each team's own marks are written in its result email.
 */
type Show = { shortlist: boolean; waitlist: boolean; teamId: boolean; paid: boolean; rank: boolean; late: boolean; teamStatus: boolean; marks: boolean; criteria: boolean; confirmed: boolean; venueList: boolean };
const SHOW_DEF: Show = { shortlist: true, waitlist: true, teamId: true, paid: false, rank: false, late: true, teamStatus: true, marks: false, criteria: false, confirmed: false, venueList: false };
const SHOW_KEYS = Object.keys(SHOW_DEF) as (keyof Show)[];
const isOn = (v: unknown) => v === true || String(v) === 'true';
/**
 * Round 1 results in three separate steps, each confirmed by the admin:
 * 1. Results: set statuses from marks (nothing is shown or sent).  2. Website: choose what is shown, review, confirm.
 * 3. Emails: choose groups and what marks to include, check every email, then send. No QR code is ever emailed.
 */
function ShortlistPanel({ call, onDone, saveKey, cfg, saveSettings }: { call: Call; onDone: () => void; saveKey: SaveKey; cfg: Cfg; saveSettings: (s: Record<string, unknown>) => Promise<void> }) {
  const [open, setOpen] = useState(false); const [rows, setRows] = useState<SumRow[] | null>(null); const [max, setMax] = useState(50);
  const [n, setN] = useState(100); const [wlAll, setWlAll] = useState(true); const [wl, setWl] = useState(30);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(''); const [tieOk, setTieOk] = useState('');
  const load = async () => { setBusy(true); const r = await call<{ rows: SumRow[]; max: number }>({ action: 'scoreSummary', round: 'round1' }); if (r) { setRows(r.rows); setMax(r.max); } setBusy(false); };
  useEffect(() => { if (open && !rows) load(); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const scored = (rows ?? []).filter((r) => r.average != null).sort((a, b) => (b.average ?? 0) - (a.average ?? 0));
  const unscored = (rows ?? []).filter((r) => r.average == null);
  const rankOf = new Map<string, number>(); scored.forEach((r, i) => rankOf.set(r.teamId, i > 0 && scored[i - 1].average === r.average ? rankOf.get(scored[i - 1].teamId)! : i + 1));
  const cutN = Math.max(0, Math.min(n, scored.length));
  const sl = scored.slice(0, cutN); const inSl = new Set(sl.map((r) => r.teamId));
  const restScored = scored.filter((r) => !inSl.has(r.teamId));
  const wlList = wlAll ? restScored : restScored.slice(0, Math.max(0, wl)); const inWl = new Set(wlList.map((r) => r.teamId));
  const ns = restScored.filter((r) => !inWl.has(r.teamId));
  const studs = (l: SumRow[]) => l.reduce((a, r) => a + (r.size ?? 0), 0);
  const cutMark = cutN > 0 && cutN < scored.length && scored[cutN - 1].average === scored[cutN].average ? scored[cutN].average : null;
  const tied = cutMark == null ? [] : scored.filter((r) => r.average === cutMark);
  const takeAll = cutMark == null ? cutN : scored.filter((r) => (r.average ?? 0) >= cutMark).length;
  const leaveAll = cutMark == null ? cutN : scored.filter((r) => (r.average ?? 0) > cutMark).length;
  const tieKey = `${cutN}|${cutMark}`;
  const proposed = (id: string) => (inSl.has(id) ? 'Shortlisted' : inWl.has(id) ? 'Waitlisted' : 'Not shortlisted');
  // what is saved now (after step 1)
  const saved = (st: string) => (rows ?? []).filter((r) => r.status === st);
  const savedSl = saved('Shortlisted'), savedWl = saved('Waitlisted'), savedNs = saved('Not shortlisted');
  const step1Done = savedSl.length + savedWl.length + savedNs.length > 0;

  const apply = async () => {
    if (cutMark != null && tieOk !== tieKey) { alert(`${tied.length} teams have the same marks (${cutMark}) at the cut-off, and only some of them are inside the first ${cutN}.\n\nChoose "Take in all tied teams" (${takeAll}) or "Leave out all tied teams" (${leaveAll}), or tick "Keep ${cutN} anyway".`); return; }
    if (!confirm(`Save these Round 1 results?\n\nShortlisted: ${sl.length} teams · ${studs(sl)} students\n   (${sizeText(sl)})\nWaitlisted: ${wlList.length} teams · ${studs(wlList)} students\n   (${sizeText(wlList)})\nNot shortlisted: ${ns.length} teams · ${studs(ns)} students\n\nOnly the statuses are saved. Nothing is shown on the website, to the help desk or the crew, and NO email is sent. You do those in steps 2 and 3.`)) return;
    setBusy(true);
    const ranks = scored.map((r) => ({ teamId: r.teamId, rank: rankOf.get(r.teamId), score: r.average }));
    const r = await call<{ updated: number }>({ action: 'applyShortlist', shortlisted: [...inSl], waitlisted: [...inWl], notShortlisted: ns.map((x) => x.teamId), email: false, publish: false, ranks });
    if (r) { setMsg(`Step 1 done: statuses saved for ${r.updated} teams. Nothing is shown or sent yet.`); onDone(); await load(); }
    setBusy(false);
  };

  const H = ({ n: k, t, done }: { n: number; t: string; done?: boolean }) => <p className="flex items-center gap-2 font-semibold"><span className={`grid h-6 w-6 place-items-center rounded-full text-xs font-bold ${done ? 'bg-green-600 text-white' : 'bg-ink text-snow'}`}>{done ? '✓' : k}</span>{t}</p>;
  return (
    <div className="mt-3 rounded-2xl border-2 border-ink bg-snow p-4 shadow-[0_4px_0_#0B1D30]">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 text-left">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-yellow"><ListChecks size={18} /></span>
        <span className="flex-1"><span className="block font-semibold">Round 1 results · shortlist from marks out of {max}</span><span className="block text-xs text-slate-500">Three steps, each confirmed by you: 1. save results · 2. show on the website · 3. email the teams. Nothing is shown or sent until you confirm that step.</span></span>
        <span className="text-sm text-slate-400">{open ? 'Close' : 'Open'}</span>
      </button>
      <AnimatePresence>{open && (
        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
          {busy && !rows && <p className="mt-4 flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading marks…</p>}
          {rows && <>
            {/* STEP 1 */}
            <div className="mt-4 rounded-xl border border-black/10 p-3">
              <H n={1} t="Save results (statuses only)" done={step1Done} />
              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                <label className="text-xs text-slate-500">How many teams to shortlist?<input type="number" min={0} className={inp + ' mt-1 !text-lg !font-bold'} value={n} onChange={(e) => setN(Number(e.target.value))} />
                  <span className="mt-1 block text-sm font-semibold text-ink">= {sl.length} teams · {studs(sl)} students</span><SizeChips l={sl} /></label>
                <div className="text-xs text-slate-500">Waiting list
                  <label className="mt-2 flex items-center gap-2 text-sm text-ink"><input type="checkbox" checked={wlAll} onChange={(e) => setWlAll(e.target.checked)} /> All the remaining teams</label>
                  {!wlAll && <label className="mt-1 flex items-center gap-2">only the next <input type="number" min={0} className={inp + ' !w-20 !py-1'} value={wl} onChange={(e) => setWl(Number(e.target.value))} /> (the rest: not shortlisted)</label>}
                  <span className="mt-1 block text-sm font-semibold text-ink">= {wlList.length} teams · {studs(wlList)} students</span><SizeChips l={wlList} />
                </div>
                <div className="text-xs text-slate-500">Not shortlisted<span className="mt-1 block text-sm font-semibold text-ink">{ns.length} teams · {studs(ns)} students</span><SizeChips l={ns} />
                  {unscored.length > 0 && <span className="mt-1 block text-red-600">Not scored yet: {unscored.length} (left as they are)</span>}
                  {n > scored.length && <span className="mt-1 block text-red-600">Only {scored.length} teams have marks</span>}</div>
              </div>
              {cutMark != null && (
                <div className="mt-3 rounded-xl border-2 border-red-400 bg-red-50 p-3 text-sm text-red-900">
                  <b>Equal marks at the cut-off.</b> {tied.length} teams have {cutMark} marks, but only {tied.length - (takeAll - cutN)} of them are inside the first {cutN}. So that tied teams get an equal chance, choose:
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button onClick={() => setN(takeAll)} className="btn-primary !px-3 !py-1 text-xs">Take in all tied teams → shortlist {takeAll}</button>
                    <button onClick={() => setN(leaveAll)} className="btn-ghost !px-3 !py-1 text-xs">Leave out all tied teams → shortlist {leaveAll}</button>
                    <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={tieOk === tieKey} onChange={(e) => setTieOk(e.target.checked ? tieKey : '')} /> Keep {cutN} anyway (I have decided)</label>
                  </div>
                  <p className="mt-2 text-xs">Tied teams: {tied.map((t) => `${t.teamId} ${t.team}`).join(' · ')}</p>
                </div>
              )}
              <div className="mt-3 max-h-72 overflow-auto rounded-xl border border-white/10">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-wider text-slate-400"><tr>{['Rank', 'Team ID', 'Team', 'Members', 'Judges', `Marks / ${max}`, 'Now', 'Will become'].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
                  <tbody className="divide-y divide-white/5">
                    {[...scored, ...unscored].map((r) => {
                      const p = r.average == null ? '—' : proposed(r.teamId);
                      return (
                        <tr key={r.teamId} className={cutMark != null && r.average === cutMark ? 'bg-red-300/[0.12]' : p === 'Shortlisted' ? 'bg-brand-lime/[0.07]' : p === 'Waitlisted' ? 'bg-amber-300/[0.07]' : ''}>
                          <td className="px-3 py-1.5 text-xs text-slate-500">{r.average == null ? '' : rankOf.get(r.teamId)}</td>
                          <td className="px-3 py-1.5 font-mono text-xs">{r.teamId}</td><td className="px-3 py-1.5 font-semibold">{r.team}</td>
                          <td className="px-3 py-1.5 text-xs">{r.size ?? ''}</td><td className="px-3 py-1.5 text-xs">{r.count}</td>
                          <td className="px-3 py-1.5 font-mono">{r.average ?? '—'}</td><td className={`px-3 py-1.5 text-xs ${tone[r.status] ?? ''}`}>{r.status}</td>
                          <td className={`px-3 py-1.5 text-xs font-semibold ${tone[p] ?? 'text-slate-500'}`}>{p}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button onClick={load} className="btn-ghost !py-2"><RefreshCw size={14} className={busy ? 'animate-spin' : ''} /> Reload marks</button>
                <button onClick={apply} disabled={busy || !scored.length} className="btn-primary !py-2 disabled:opacity-40"><CheckCircle2 size={14} /> Save results ({sl.length} shortlisted · {studs(sl)} students)</button>
                {msg && <span className="text-sm text-brand-lime">{msg}</span>}
              </div>
              {step1Done && (
                <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl bg-black/[0.03] p-3 text-xs md:grid-cols-3">
                  {([['Saved · shortlisted', savedSl], ['Saved · waitlisted', savedWl], ['Saved · not shortlisted', savedNs]] as [string, SumRow[]][]).map(([l, list]) => (
                    <div key={l}><b className="text-sm text-ink">{l}: {list.length} teams · {studs(list)} students</b><SizeChips l={list} /></div>
                  ))}
                </div>
              )}
            </div>
            <PublishStep H={H} cfg={cfg} saveSettings={saveSettings} disabled={!step1Done} counts={{ sl: savedSl.length, wl: savedWl.length }} sample={savedSl.slice(0, 3)} />
            <EmailStep H={H} call={call} saveKey={saveKey} cfg={cfg} disabled={!step1Done} groups={{ shortlisted: savedSl, waitlisted: savedWl, notShortlisted: savedNs }} studs={studs} />
          </>}
        </motion.div>
      )}</AnimatePresence>
    </div>
  );
}

type StepH = (p: { n: number; t: string; done?: boolean }) => JSX.Element;
/** How many 2-, 3- and 4-member teams are in a list. */
const sizeSplit = (l: SumRow[]) => [2, 3, 4].map((k) => ({ k, n: l.filter((r) => r.size === k).length }));
const sizeText = (l: SumRow[]) => sizeSplit(l).map((x) => `${x.k}-member: ${x.n}`).join(' · ');
function SizeChips({ l }: { l: SumRow[] }) {
  return <span className="mt-1 flex flex-wrap gap-1">{sizeSplit(l).map((x) => <span key={x.k} className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${x.n ? 'bg-ink text-snow' : 'bg-black/5 text-slate-500'}`}>{x.k}-member teams: {x.n}</span>)}</span>;
}
/** Step 2: what the website (and help desk, crew) shows. Review first, then a separate confirm button. */
function PublishStep({ H, cfg, saveSettings, disabled, counts, sample }: { H: StepH; cfg: Cfg; saveSettings: (s: Record<string, unknown>) => Promise<void>; disabled: boolean; counts: { sl: number; wl: number }; sample: SumRow[] }) {
  const st = (cfg.settings ?? {}) as Record<string, unknown>;
  const published = isOn(st.resultsPublished);
  const saved = (st.resultsShow as Partial<Show>) ?? {};
  const [show, setShow] = useState<Show>(Object.fromEntries(SHOW_KEYS.map((k) => [k, saved[k] === undefined ? SHOW_DEF[k] : saved[k] === true || String(saved[k]) === 'true'])) as Show);
  const [desk, setDesk] = useState(isOn(st.deskResults)); const [crew, setCrew] = useState(isOn(st.crewTeams));
  const [review, setReview] = useState(false); const [msg, setMsg] = useState('');
  const opts: [keyof Show, string][] = [['shortlist', `Shortlisted teams list (${counts.sl})`], ['waitlist', `Waitlisted teams list (${counts.wl})`], ['teamId', 'Team ID in the lists'], ['paid', '✓ mark for teams whose fee is paid'], ['rank', 'Round 1 rank in the lists and in Team status'], ['late', 'Red mark for teams that did not pay by the last date'], ['teamStatus', 'Teams can see their own result in Register → Team status'], ['confirmed', 'Seat confirmed list: fee-paid teams (team name + Team ID), with the note that the lab is released after consent forms'], ['venueList', 'Lab of each team in the Seat confirmed list (shown for a team only after all its consent forms are verified)']];
  const fields = ['S.No', show.rank && 'Rank', 'Team name', show.teamId && 'Team ID'].filter(Boolean) as string[];
  const confirmPublish = async () => {
    await saveSettings({ ...st, resultsPublished: true, resultsShow: show, deskResults: desk, crewTeams: crew });
    setReview(false); setMsg('Results are now on the website with the options above.');
  };
  const saveVisibility = async () => { await saveSettings({ ...st, resultsShow: show, deskResults: desk, crewTeams: crew }); setMsg('Saved.'); };
  return (
    <div className={`mt-3 rounded-xl border border-black/10 p-3 ${disabled ? 'opacity-50' : ''}`}>
      <H n={2} t={`Show results on the website ${published ? '· now SHOWN' : '· now hidden'}`} done={published} />
      {disabled ? <p className="mt-2 text-xs text-slate-500">Save the results in step 1 first.</p> : <>
        <p className="mt-2 text-xs text-slate-500">Choose what the website shows. Marks are never shown on the website.</p>
        <div className="mt-2 grid grid-cols-1 gap-1 text-sm md:grid-cols-2">
          {opts.map(([k, l]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={show[k]} onChange={(e) => setShow({ ...show, [k]: e.target.checked })} /> {l}</label>)}
        </div>
        <p className="mt-1 text-xs text-slate-500">Lists are in the order of Round 1 marks (shortlisting order), so the waitlist shows who comes next. Problem statements, leaders and marks are never shown in the public lists.</p>
        <p className="mt-3 text-xs text-slate-500">Marks in Register → Team status (each team sees only its own):</p>
        <div className="mt-1 grid grid-cols-1 gap-1 text-sm md:grid-cols-2">
          <label className={`flex items-center gap-2 ${show.teamStatus ? '' : 'opacity-40'}`}><input type="checkbox" disabled={!show.teamStatus} checked={show.marks && show.teamStatus} onChange={(e) => setShow({ ...show, marks: e.target.checked, criteria: e.target.checked ? show.criteria : false })} /> Show total Round 1 marks (out of 50)</label>
          <label className={`flex items-center gap-2 ${show.teamStatus && show.marks ? '' : 'opacity-40'}`}><input type="checkbox" disabled={!show.teamStatus || !show.marks} checked={show.criteria && show.marks && show.teamStatus} onChange={(e) => setShow({ ...show, criteria: e.target.checked })} /> Also show criteria-wise marks</label>
        </div>
        <p className="mt-3 text-xs text-slate-500">Results for the organising team (hidden by default):</p>
        <div className="mt-1 grid grid-cols-1 gap-1 text-sm md:grid-cols-2">
          <label className="flex items-center gap-2"><input type="checkbox" checked={desk} onChange={(e) => setDesk(e.target.checked)} /> Help desk sees statuses, payment and ID checks</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={crew} onChange={(e) => setCrew(e.target.checked)} /> Crew (/crew) sees shortlisted teams with venues</label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {!published && <button onClick={() => setReview(true)} className="btn-primary !py-2"><Eye size={14} /> Review what will be shown</button>}
          {published && <button onClick={saveVisibility} className="btn-primary !py-2"><Save size={14} /> Save these options</button>}
          {published && <button onClick={async () => { if (confirm('Hide the results from the website? Teams will see "Results are not out yet".')) { await saveSettings({ ...st, resultsPublished: false }); setMsg('Results hidden from the website.'); } }} className="btn-ghost !py-2">Hide results from the website</button>}
          {msg && <span className="text-sm text-brand-lime">{msg}</span>}
        </div>
        {review && (
          <div className="mt-3 rounded-xl border-2 border-ink bg-brand-yellow/20 p-3 text-sm">
            <p className="font-semibold">This is what will be shown</p>
            <ul className="mt-1 list-disc pl-5 text-xs">
              <li>Website: {[show.shortlist && `shortlisted list (${counts.sl} teams)`, show.waitlist && `waitlisted list (${counts.wl} teams)`].filter(Boolean).join(' and ') || 'no lists (only a “results are out” message)'}{(show.shortlist || show.waitlist) && ` · columns: ${fields.join(', ')}${show.paid ? ', ✓ fee paid' : ''}`}</li>
              <li>Team status lookup: {show.teamStatus ? `each team sees its own result${show.marks ? (show.criteria ? ' with criteria-wise marks and total' : ' with total marks') : ' (no marks)'}` : 'hidden (shows “Registration received”)'}</li>
              <li>Help desk: {desk ? 'sees results' : 'does not see results'} · Crew: {crew ? 'sees shortlisted teams and venues' : 'does not see teams'}</li>
              <li>No emails are sent in this step.</li>
            </ul>
            {show.shortlist && sample.length > 0 && <p className="mt-2 text-xs">Example rows: {sample.map((r) => r.team).join(' · ')}</p>}
            <div className="mt-3 flex gap-2">
              <button onClick={confirmPublish} className="btn-primary !py-2"><CheckCircle2 size={14} /> Confirm: show results now</button>
              <button onClick={() => setReview(false)} className="btn-ghost !py-2">Back</button>
            </div>
          </div>
        )}
      </>}
    </div>
  );
}

/** Step 3: result emails. Choose groups and the marks to include, check every email, then send. No QR in emails. */
function EmailStep({ H, call, saveKey, cfg, disabled, groups, studs }: { H: StepH; call: Call; saveKey: SaveKey; cfg: Cfg; disabled: boolean; groups: Record<'shortlisted' | 'waitlisted' | 'notShortlisted', SumRow[]>; studs: (l: SumRow[]) => number }) {
  const [pick, setPick] = useState<Record<string, boolean>>({ shortlisted: true, waitlisted: true, notShortlisted: false });
  const [metric, setMetric] = useState<'none' | 'total' | 'criteria'>('none'); const [pv, setPv] = useState(false); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const st = (cfg.settings ?? {}) as Record<string, unknown>; const payOn = isOn(st.paymentEnabled);
  const label: Record<string, string> = { shortlisted: 'Shortlisted', waitlisted: 'Waitlisted', notShortlisted: 'Not shortlisted' };
  const keys = (Object.keys(groups) as (keyof typeof groups)[]).filter((k) => pick[k] && groups[k].length);
  const send = async () => {
    setPv(false); setBusy(true);
    const r = await call<{ mail: Record<string, { sent: number; skipped: number; failed: number }> }>({ action: 'sendResults', groups: keys, metric });
    if (r) setMsg('Sent — ' + Object.entries(r.mail).map(([k, v]) => `${label[k]}: ${v.sent} sent${v.skipped ? `, ${v.skipped} already emailed` : ''}${v.failed ? `, ${v.failed} failed` : ''}`).join(' · '));
    setBusy(false);
  };
  const mText = { none: 'no marks', total: 'total marks out of 50', criteria: 'marks for each criterion and the total' }[metric];
  return (
    <div className={`mt-3 rounded-xl border border-black/10 p-3 ${disabled ? 'opacity-50' : ''}`}>
      <H n={3} t="Email the team leaders" />
      {disabled ? <p className="mt-2 text-xs text-slate-500">Save the results in step 1 first.</p> : <>
        <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="text-sm"><p className="text-xs text-slate-500">Who gets an email</p>
            {(Object.keys(groups) as (keyof typeof groups)[]).map((k) => <label key={k} className="mt-1 flex items-center gap-2"><input type="checkbox" checked={!!pick[k]} onChange={(e) => setPick({ ...pick, [k]: e.target.checked })} /> {label[k]} — {groups[k].length} teams · {studs(groups[k])} students <span className="text-[11px] text-slate-500">({sizeText(groups[k])})</span></label>)}
          </div>
          <div className="text-sm"><p className="text-xs text-slate-500">Marks in the email</p>
            {([['none', 'No marks — only the result and next steps'], ['total', 'Total marks (out of 50)'], ['criteria', 'Criteria-wise marks + total']] as const).map(([k, l]) => <label key={k} className="mt-1 flex items-center gap-2"><input type="radio" name="metric" checked={metric === k} onChange={() => setMetric(k)} /> {l}</label>)}
          </div>
        </div>
        <p className="mt-2 text-xs text-slate-500">The shortlisted email congratulates the team and asks them to pay on the website: they enter their Team ID and the website shows their exact amount and the payment QR code. <b>No QR code is sent by email.</b> Teams already emailed are skipped.</p>
        {!payOn && <p className="mt-1 text-xs font-semibold text-red-600">The Fee payment section on the website is OFF. Turn it on in Settings → Fee payment before emailing shortlisted teams.</p>}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button onClick={() => setPv(true)} disabled={!keys.length || busy} className="btn-primary !py-2 disabled:opacity-40">{busy ? <Loader2 size={14} className="animate-spin" /> : <Eye size={14} />} Check the emails, then send</button>
          {msg && <span className="text-sm text-brand-lime">{msg}</span>}
        </div>
      </>}
      {pv && <SendPreviewModal fresh call={call} saveKey={saveKey} extra={{ metric }} note={`These emails go to the team leaders with ${mText}. No QR code is attached. Nothing is sent until you confirm.`}
        items={keys.map((k) => ({ key: k, count: groups[k].length, teamIds: groups[k].map((x) => x.teamId) }))}
        onClose={(go) => { if (go) { if (confirm(`Send ${keys.map((k) => `${groups[k].length} ${label[k].toLowerCase()}`).join(', ')} emails now, with ${mText}?`)) send(); else setPv(false); } else setPv(false); }} />}
    </div>
  );
}

function Registrations({ call, cfg, saveSettings, saveKey }: { call: Call; cfg: Cfg; saveSettings: (s: Record<string, unknown>) => Promise<void>; saveKey: SaveKey }) {
  const [pvStatus, setPvStatus] = useState('');
  const [rows, setRows] = useState<Row[]>([]); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  const [q, setQ] = useState(''); const [f, setF] = useState('All'); const [size, setSize] = useState('all');
  const [edits, setEdits] = useState<Record<string, { status?: string; paid?: boolean; mentor?: string; mentorDept?: string }>>({});
  const faculty = useMemo(() => (Array.isArray(cfg.faculty) ? mergeFaculty(DEF.faculty as F[], cfg.faculty as F[]) : (DEF.faculty as F[])) as F[], [cfg.faculty]);
  const mentorOf = (r: Row) => String(edits[r['Team ID']]?.mentor ?? r['Mentor'] ?? '');
  const [nextId, setNextId] = useState('');
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [view, setView] = useState<{ teamId: string; what: 'ppt' | 'id'; index?: number; title: string } | null>(null);
  const load = useCallback(async () => {
    setBusy(true); const r = await call<{ rows: Row[] }>({ action: 'listRegs' }); if (r) setRows(r.rows.filter((x) => String(x['Team ID'] ?? '').trim())); setEdits({}); setBusy(false);
    const n = await call<{ next: string }>({ action: 'nextTeamId' }); if (n) setNextId(n.next);
  }, [call]);
  useEffect(() => { load(); }, [load]);
  const remove = async (r: Row) => {
    const id = String(r['Team ID']);
    const typed = prompt(`Delete ${id} · ${r['Team name']}?\n\nThis removes the row from the sheet and moves its PPT and ID cards to Drive trash (restorable for 30 days). Marks and progress of this team are also removed.\n\nType the Team ID to confirm:`);
    if (typed === null) return;
    if (typed.trim().toUpperCase() !== id) { setMsg('Not deleted — the Team ID did not match.'); return; }
    const res = await call<{ files: string; next: string }>({ action: 'deleteTeam', teamId: id });
    if (res) { setMsg(`${id} deleted. Files ${res.files}. Next new team will get ${res.next}.`); setRows((x) => x.filter((y) => y['Team ID'] !== id)); setNextId(res.next); }
  };
  const removeMany = async (ids: string[]) => {
    if (!ids.length) return;
    const word = `DELETE ${ids.length}`;
    const typed = prompt(`Delete ${ids.length} team${ids.length > 1 ? 's' : ''}?\n${ids.slice(0, 12).join(', ')}${ids.length > 12 ? ' …' : ''}\n\nRows, marks and progress are removed; PPTs and ID cards go to Drive trash (restorable for 30 days).\n\nType  ${word}  to confirm:`);
    if (typed === null) return;
    if (typed.trim().toUpperCase() !== word) { setMsg('Not deleted — the confirmation text did not match.'); return; }
    setBusy(true);
    const res = await call<{ deleted: number; failed: string[]; next: string }>({ action: 'deleteTeams', teamIds: ids });
    if (res) { setMsg(`${res.deleted} team(s) deleted.${res.failed.length ? ' Not deleted: ' + res.failed.join('; ') : ''} Next new team gets ${res.next}.`); setSel(new Set()); setNextId(res.next); await load(); }
    setBusy(false);
  };
  const val = (r: Row, k: 'status' | 'paid') => (edits[r['Team ID']]?.[k] ?? (k === 'status' ? r['Status'] : r['Fee paid'] === true)) as never;
  const sizeOf = (r: Row) => [1, 2, 3, 4].filter((n) => String(r[`M${n} Name`] ?? '').trim()).length || Number(r['Team size']) || 0;
  const list = rows.filter((r) => (f === 'All' || val(r, 'status') === f) && (size === 'all' || sizeOf(r) === Number(size)) && (!q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase())));
  const count = (s: string) => rows.filter((r) => val(r, 'status') === s).length;
  const published = !!cfg.settings?.resultsPublished;

  const save = async () => {
    setBusy(true);
    const r = await call({ action: 'setStatus', updates: Object.entries(edits).map(([teamId, e]) => ({ teamId, ...e })) });
    setMsg(r ? 'Saved.' : ''); await load();
  };
  const notify = async (status: string) => {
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
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
        {[['All', rows.length], ...STATUSES.map((s) => [s, count(s)])].map(([s, n]) => (
          <button key={s} onClick={() => setF(String(s))} className={`rounded-2xl border p-4 text-left ${f === s ? 'border-brand-cyan bg-brand-cyan/10' : 'border-white/10 bg-white/[0.03]'}`}>
            <p className="font-display text-2xl font-bold">{n}</p><p className={`text-xs ${tone[String(s)] ?? 'text-slate-300'}`}>{s === 'All' ? 'Total teams' : s}</p>
            <p className="text-[11px] text-slate-500">{rows.filter((r) => s === 'All' || val(r, 'status') === s).reduce((a, r) => a + (Number(r['Team size']) || 0), 0)} students</p>
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <input className={inp + ' max-w-xs'} placeholder="Search team, name, roll, phone…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={inp + ' !w-auto'} value={size} onChange={(e) => setSize(e.target.value)} aria-label="Team size">
          <option value="all">All team sizes</option>{[2, 3, 4].map((n) => <option key={n} value={n}>{n}-member teams ({rows.filter((r) => sizeOf(r) === n).length})</option>)}
        </select>
        <button onClick={load} className="btn-ghost !py-2"><RefreshCw size={14} className={busy ? 'animate-spin' : ''} /> Refresh</button>
        <button onClick={save} disabled={!Object.keys(edits).length || busy} className="btn-primary !py-2 disabled:opacity-40"><Save size={14} /> Save {Object.keys(edits).length || ''} change(s)</button>
        <button onClick={csv} className="btn-ghost !py-2"><Download size={14} /> Export CSV</button>
        <TeamsExport call={call} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-sm">
        <DeadlineEdit label="Registration closes" value={String(cfg.settings?.registrationCloses ?? EVENT.registrationCloses)} onSave={(v) => saveSettings({ ...cfg.settings, registrationCloses: v })} />
        <span className="mx-2 hidden h-5 w-px bg-white/15 sm:block" />
        <span className="mr-2">Results on website: <b className={published ? 'text-brand-lime' : 'text-amber-300'}>{published ? 'SHOWN' : 'hidden'}</b> <span className="text-xs text-slate-500">(publish and email from “Round 1 results” below)</span></span>
        <span className="mx-2 hidden h-5 w-px bg-white/15 sm:block" />
        <button onClick={async () => { setBusy(true); const r = await call<{ sent: number; left: number; quotaLeft: number }>({ action: 'resendRegEmails' }); if (r) setMsg(`Registration emails sent: ${r.sent}. Still pending: ${r.left}. Quota left today: ${r.quotaLeft}.`); setBusy(false); }} className="btn-ghost !px-3 !py-1.5 text-xs"><Mail size={12} /> Send pending registration emails</button>
      </div>
      {msg && <p className="mt-3 text-sm text-brand-cyan">{msg}</p>}
      <AnimatePresence>{sel.size > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="sticky top-[132px] z-30 mt-3 flex flex-wrap items-center gap-3 rounded-2xl border-2 border-ink bg-snow px-4 py-3 shadow-[0_4px_0_#0B1D30]">
          <span className="text-sm font-semibold">{sel.size} selected</span>
          <button onClick={() => removeMany([...sel])} className="btn-ghost !border-red-300 !py-1.5 text-sm !text-red-300"><Trash2 size={14} /> Delete selected</button>
          <button onClick={() => setSel(new Set())} className="text-sm text-slate-500 underline">Clear selection</button>
        </motion.div>
      )}</AnimatePresence>
      {nextId && <p className="mt-3 text-xs text-slate-500">Teams: <b className="text-ink">{rows.length}</b> · Next new team gets <b className="font-mono text-ink">{nextId}</b> (change the starting number in Settings → Registration and results). {rows.length > 0 && <button onClick={() => removeMany(rows.map((r) => r['Team ID']))} className="ml-2 text-red-300 underline">Delete all {rows.length} teams…</button>}</p>}
      <ShortlistPanel call={call} onDone={load} saveKey={saveKey} cfg={cfg} saveSettings={saveSettings} />
      {pvStatus && <SendPreviewModal call={call} saveKey={saveKey} note={`Sends to the team leader of every "${pvStatus}" team that has not been emailed yet.`}
        items={[{ key: pvStatus === 'Shortlisted' ? 'shortlisted' : pvStatus === 'Waitlisted' ? 'waitlisted' : 'notShortlisted', count: (rows ?? []).filter((r) => r['Status'] === pvStatus).length }]}
        onClose={(go) => { const st = pvStatus; setPvStatus(''); if (go) notify(st); }} />}

      <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[1150px] text-left text-sm">
          <thead className="bg-white/5 text-xs uppercase tracking-wider text-slate-400">
            <tr><th className="px-3 py-3"><input type="checkbox" aria-label="Select all shown" checked={list.length > 0 && list.every((r) => sel.has(r['Team ID']))} onChange={(e) => setSel(e.target.checked ? new Set(list.map((r) => r['Team ID'])) : new Set())} /></th>{['Team ID', 'Team', 'Leader', 'Contact', 'Problem', 'Size', 'Mentor', 'Files', 'Status', 'Paid', 'Emailed', ''].map((h) => <th key={h} className="px-3 py-3">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {list.map((r) => (
              <tr key={r['Team ID']} className={sel.has(r['Team ID']) ? 'bg-red-300/[0.06]' : edits[r['Team ID']] ? 'bg-brand-cyan/[0.06]' : ''}>
                <td className="px-3 py-2"><input type="checkbox" aria-label={`Select ${r['Team ID']}`} checked={sel.has(r['Team ID'])} onChange={(e) => { const n = new Set(sel); if (e.target.checked) n.add(r['Team ID']); else n.delete(r['Team ID']); setSel(n); }} /></td>
                <td className="px-3 py-2 font-mono text-xs">{r['Team ID']}</td>
                <td className="px-3 py-2 font-semibold">{r['Team name']}{r['Modification'] ? <div className="text-[11px] font-normal text-amber-300">{String(r['Modification'])}</div> : null}{(() => { try { const c = JSON.parse(String(r['Member changes (JSON)'] || '{}')); const l = [...[2, 3, 4].filter((i) => c['M' + i]?.tag && r[`M${i} Name`]).map((i) => `New member: ${r[`M${i} Name`]}${c['M' + i].replaced ? ` (replaced ${c['M' + i].replaced.name})` : ''}`), ...((c.removed ?? []) as { name: string }[]).map((x) => `Removed: ${x.name}`)]; return l.length ? <div className="text-[11px] font-semibold text-amber-500">[Team changed] {l.join(' · ')}</div> : null; } catch { return null; } })()}</td>
                <td className="px-3 py-2">{r['M1 Name']}<div className="text-xs text-slate-400">{r['M1 Roll no']} · {r['M1 Branch']} · {r['M1 Batch']}</div></td>
                <td className="px-3 py-2 text-xs">{String(r['M1 Phone'])}<div className="text-slate-400">{r['M1 Email']}</div></td>
                <td className="px-3 py-2 font-mono text-xs">{r['Problem ID']}</td>
                <td className="px-3 py-2 text-xs" title={[2, 3, 4].map((i) => r[`M${i} Name`] ? `${r[`M${i} Name`]} · ${r[`M${i} Roll no`]} · ${r[`M${i} Branch`]}` : '').filter(Boolean).join('\n')}>{r['Team size']}<div className="text-slate-500">{[...new Set([1, 2, 3, 4].map((i) => r[`M${i} Branch`]).filter(Boolean))].join(', ')}</div></td>
                <td className="px-3 py-2">
                  <select value={mentorOf(r)} onChange={(e) => { const fx = faculty.find((x) => x.name === e.target.value); setEdits({ ...edits, [r['Team ID']]: { ...edits[r['Team ID']], mentor: e.target.value, mentorDept: fx?.dept ?? '' } }); }} className="w-40 rounded-lg border border-white/15 bg-navy-900 px-2 py-1 text-xs">
                    <option value="">— No mentor</option>
                    {mentorOf(r) && !faculty.some((x) => x.name === mentorOf(r)) && <option value={mentorOf(r)}>{mentorOf(r)}</option>}
                    {DEPTS.map((d) => <optgroup key={d} label={d}>{faculty.filter((x) => x.dept === d).map((x) => <option key={x.name} value={x.name}>{x.name}</option>)}</optgroup>)}
                  </select>
                </td>
                <td className="px-3 py-2 text-xs">
                  <button onClick={() => setView({ teamId: r['Team ID'], what: 'ppt', title: `${r['Team ID']} · ${r['Team name']} · PPT` })} className="inline-flex items-center gap-1 text-brand-cyan hover:underline"><Eye size={11} /> PPT</button>
                  <div className="flex flex-wrap gap-x-1.5">ID: {[1, 2, 3, 4].filter((i) => r[`M${i} Name`]).map((i) => <button key={i} onClick={() => setView({ teamId: r['Team ID'], what: 'id', index: i, title: `${r['Team ID']} · ID card of ${r[`M${i} Name`]} (${r[`M${i} Roll no`]})` })} className="text-brand-cyan hover:underline">M{i}</button>)}</div>
                  <a href={String(r['Team folder'])} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-slate-400 hover:underline">Drive folder <ExternalLink size={11} /></a></td>
                <td className="px-3 py-2">
                  <select value={val(r, 'status')} onChange={(e) => setEdits({ ...edits, [r['Team ID']]: { ...edits[r['Team ID']], status: e.target.value } })} className={`rounded-lg border border-white/15 bg-navy-900 px-2 py-1 text-xs ${tone[val(r, 'status')]}`}>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </td>
                <td className="px-3 py-2"><input type="checkbox" className="h-4 w-4 accent-lime-400" checked={val(r, 'paid')} onChange={(e) => setEdits({ ...edits, [r['Team ID']]: { ...edits[r['Team ID']], paid: e.target.checked } })} /></td>
                <td className="px-3 py-2 text-xs text-slate-400">{String(r['Emailed'] || '—')}</td>
                <td className="px-2 py-2"><button onClick={() => remove(r)} title="Delete this response" className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-red-300/10 hover:text-red-300"><Trash2 size={15} /></button></td>
              </tr>
            ))}
            {!list.length && <tr><td colSpan={10} className="px-3 py-10 text-center text-slate-400">{busy ? 'Loading…' : 'No registrations yet.'}</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-slate-500">Full member details are in the Google Sheet. Results: use “Publish Round 1 results” above. PPTs and ID cards open here through the backend (no Drive permission needed).</p>
      {view && <FileModal title={view.title} onClose={() => setView(null)} load={async () => (await call<FileData>({ action: 'adminFile', teamId: view.teamId, what: view.what, index: view.index })) as FileData | null} />}
    </div>
  );
}

/* --------------------------------------------------------------- Settings */
type FieldDef = { k: string; l: string; type: 'datetime' | 'number' | 'text' | 'url' | 'bool' | 'image' | 'doc' | 'accounts' | 'scope'; hint?: string };
const GROUPS: { title: string; fields: FieldDef[] }[] = [
  { title: 'Home page text', fields: [
    { k: 'tagline', l: 'Tagline', type: 'text' }, { k: 'datesLabel', l: 'Dates label', type: 'text' },
    { k: 'heroLead', l: 'Hero paragraph', type: 'text' }, { k: 'aboutLead', l: 'About paragraph', type: 'text' },
    { k: 'missionLead', l: 'Objective paragraph (leave empty for the built-in text)', type: 'text' },
    { k: 'footerTagline', l: 'Footer tagline', type: 'text' },
    { k: 'venue', l: 'Venue', type: 'text' }, { k: 'introEnabled', l: 'Show poster intro before the website', type: 'bool' },
  ] },
  { title: 'Dates and times (IST)', fields: [
    { k: 'registrationOpens', l: 'Registration opens', type: 'datetime' }, { k: 'registrationCloses', l: 'Registration closes (extend any time)', type: 'datetime' },
    { k: 'resultsPublishAt', l: 'Shortlist shown from', type: 'datetime' }, { k: 'dayShowAt', l: 'Event-day problems can be READ in team dashboards from (optional, earlier; choosing still opens at the next time)', type: 'datetime' }, { k: 'dayRevealAt', l: 'Event-day problem choosing opens in team dashboards at', type: 'datetime' }, { k: 'dashCodeValidUntil', l: 'Team dashboard codes work until (leaders stay logged in until then; empty = 9 Jan 2027, 2:30 PM)', type: 'datetime' }, { k: 'daySelectMinutes', l: 'Minutes to choose the event-day problem (e.g. 30 or 60)', type: 'number' },
    { k: 'start', l: 'Hackathon starts (hour 0)', type: 'datetime' }, { k: 'end', l: 'Code freeze (hour 24)', type: 'datetime' },
    { k: 'changeRequestsCloseAt', l: 'Change requests close', type: 'datetime' },
    { k: 'waitlistClosesAt', l: 'Home countdown: "Waitlist payment closes in" ends at (after this it counts down to the hackathon start)', type: 'datetime' },
    { k: 'countdownTo', l: 'Home countdown: custom target time (optional; leave empty for the automatic countdown)', type: 'datetime' },
    { k: 'countdownLabel', l: 'Home countdown: custom heading, e.g. "Consent forms due in"', type: 'text' },
    { k: 'countdownStatus', l: 'Home countdown: custom status line below, e.g. "Submit consent forms now"', type: 'text' },
  ] },
  { title: 'Registration and results', fields: [
    { k: 'registrationForceOpen', l: 'Open registration now (ignore dates — for testing)', type: 'bool' },
    { k: 'registrationPaused', l: 'Pause registration form', type: 'bool' },
    { k: 'teamIdStart', l: 'Team IDs start from (number)', type: 'number', hint: 'Default 201 → SANKALP201. After deleting test teams the next ID is the highest remaining + 1, never below this number.' }, { k: 'resultsPublished', l: 'Show shortlisted / waitlisted teams on website', type: 'bool' },
    { k: 'showSubmissions', l: 'Show list of Round 1 submissions on website (team, problem, departments — no marks)', type: 'bool' },
    { k: 'showEventScores', l: 'Show Round 2 marks (2A, 2B, 2C) of shortlisted teams on website — Round 1 screening marks are never shown', type: 'bool' },
    { k: 'whatsappShortlisted', l: 'WhatsApp group link — shortlisted (private)', type: 'url', hint: 'Shown only to shortlisted teams. When Fee payment on the website is on, it is given only after the payment is confirmed (receipt email + website).' },
    { k: 'whatsappWaitlisted', l: 'WhatsApp group link — waitlisted (private)', type: 'url' },
    { k: 'paymentLink', l: 'Fee payment link (private)', type: 'url' },
  ] },
  { title: 'Fee payment on the website (QR code)', fields: [
    { k: 'paymentEnabled', l: 'Show the Fee payment section on the website', type: 'bool', hint: 'Nothing opens by itself: the section appears only when this is on, and accepts payments until the last date below (extend it any time). Only shortlisted teams (and waitlisted teams, if allowed) can pay. Every payment is verified by the admin in Admin → Payments.' },
    { k: 'paymentShowQr', l: 'Show the QR code', type: 'bool', hint: 'Turn off to hide the QR code (e.g. while changing the account). Teams who already paid can still enter their transaction ID.' },
    { k: 'paymentQr', l: 'Payment QR code', type: 'image', hint: 'Upload a clear image of the UPI QR code. “Upload new” replaces it on the website at once (after Save settings).' },
    { k: 'paymentPayee', l: 'Account holder name — exactly as UPI apps show it after scanning', type: 'text', hint: 'Teams see “your UPI app must show this name” next to the QR, so they know the QR is genuine. Scan your own QR once and copy the name your UPI app shows.' },
    { k: 'paymentUpiId', l: 'UPI ID (needed for the QR code with the exact amount)', type: 'text', hint: 'With a UPI ID (e.g. name@okaxis), the website shows each team a QR code (after the Team ID is entered) with the team’s exact amount filled in (₹600 × members) and the note “SANKALP2 <Team ID>”. Test it once with your own phone before publishing results. Without a UPI ID, the uploaded QR image above is used and teams type the amount.' },
    { k: 'paymentShowBank', l: 'Show bank details for net banking (NEFT / IMPS / RTGS)', type: 'bool', hint: 'For teams whose UPI payment fails. The website shows the account below with copy buttons; teams transfer the exact amount and enter the bank UTR / reference number.' },
    { k: 'paymentBankHolder', l: 'Bank: account holder name', type: 'text' },
    { k: 'paymentBankAccount', l: 'Bank: account number', type: 'text' },
    { k: 'paymentBankIfsc', l: 'Bank: IFSC code', type: 'text' },
    { k: 'paymentBankName', l: 'Bank name', type: 'text' },
    { k: 'paymentBankBranch', l: 'Branch (optional)', type: 'text' },
    { k: 'paymentUpiLabel', l: 'Label for the QR code above (optional, e.g. PhonePe)', type: 'text', hint: 'Shown on top of QR 1 when there is more than one QR code.' },
    { k: 'paymentAccounts', l: 'More payment accounts (each gets its own QR code)', type: 'accounts', hint: 'Add a second or third UPI account (for example the same person’s Paytm and PhonePe). The website shows all the QR codes side by side, each with its label, name and UPI ID, and teams pay to any one of them, with their exact amount filled in. The account above stays QR 1.' },
    { k: 'paymentClosesAt', l: 'Last date and time to pay (extend any time)', type: 'datetime', hint: 'After this time, payment closes automatically for every shortlisted team that has not paid. Only the admin can give one team more time (late payment request, or a seat offered from the waitlist).' },
    { k: 'paymentNote', l: 'Note under the QR code (optional)', type: 'text' },
  ] },
  { title: 'Help desk: ID card check (turn on after shortlisting)', fields: [
    { k: 'idCheckEnabled', l: 'Help desk can mark ID cards of shortlisted teams “OK” or “upload again”', type: 'bool', hint: 'The help desk sees ID cards view-only on /desk. Emails asking a student to upload the ID card again are sent by the admin (Payments → Emails waiting for you) after a check.' },
    { k: 'deskEditContacts', l: 'Help desk can ask to change a member’s email or phone number', type: 'bool', hint: 'The help desk enters the new email / phone with a reason on /desk. Nothing changes until you approve it in Change requests.' },
    { k: 'deskEditScope', l: 'Help desk contact changes allowed for (none ticked = all teams)', type: 'scope', hint: 'Tick the teams whose email / phone the help desk may ask to change. Every change still needs your approval in Change requests.' },
    { k: 'deskEditLeader', l: 'Help desk can ask to change the team leader', type: 'bool', hint: 'The chosen member becomes the leader (their details move to the leader slot). Applied only after you approve it in Change requests.' },
  ] },
  { title: 'Consent forms (students of paid teams)', fields: [
    { k: 'consentEnabled', l: 'Students can fill in and upload the consent form on the website', type: 'bool' },
    { k: 'dropEnabled', l: 'Team leaders can ask to drop out (not attending) — confirmed by a code sent to the leader’s email; you approve in Change requests', type: 'bool' },
    { k: 'venueTeams', l: 'Teams see their lab on Team status (only after every member’s consent form is verified)', type: 'bool', hint: 'Until all members of a team are verified (hostellers: hostel undertaking received), Team status shows a lock with “2 of 4 done” and who is pending.' },
    { k: 'consentParentEdit', l: 'Students can correct their parent / guardian details after submitting', type: 'bool', hint: 'Team status shows “Correct parent details”. The consent team sees “(parent details changed by the student)”. If a number is wrong and you want a new signed form, reject the form with the reason instead.' },
    { k: 'consentDueAt', l: 'Last date to upload the consent form', type: 'datetime' },
  ] },
  { title: 'Crew dashboard (/crew)', fields: [
    { k: 'crewEnabled', l: 'Student organisers, coordinators and volunteers can log in at /crew', type: 'bool', hint: 'Username and password = roll number, unless you set another password in Crew & duties.' },
    { k: 'crewNotice', l: 'Notice shown to the crew (optional)', type: 'text' },
  ] },
  { title: 'Team dashboard (/team)', fields: [
    { k: 'teamDashInMenu', l: 'Show “Team dashboard” in the website menu', type: 'bool', hint: 'Keep it hidden until you have tested the dashboard (Progress → Test the team dashboard).' },
  ] },
  { title: 'PPT re-upload (one time per team)', fields: [
    { k: 'pptChangeEnabled', l: 'Team leaders can ask to change the Round 1 PPT', type: 'bool', hint: 'Website → Team status → Change PPT. You approve or reject each request once in Change requests; an approved team can upload a new PPT once.' },
    { k: 'pptChangeCloseAt', l: 'Last time to ask for a PPT change', type: 'datetime' },
    { k: 'pptUploadCloseAt', l: 'Last time to upload the approved new PPT', type: 'datetime', hint: 'Keep this before the screening starts.' },
  ] },
  { title: 'Departments', fields: [
    { k: 'deptList', l: 'Departments shown on the website (comma-separated)', type: 'text', hint: 'Used in both department circles, the registration Branch list and the counts. Leave empty for the built-in list: CSE, DE, IECT, ECE, ME, EEE, CHEM, CIVIL, MBA. Removing a department does not change existing registrations.' },
  ] },
  { title: 'Round 1 mentors', fields: [
    { k: 'mentorChoiceEnabled', l: 'Teams can choose an optional Round 1 mentor in the form', type: 'bool' },
    { k: 'mentorCap', l: 'Maximum teams per mentor (default for everyone)', type: 'number' },
  ] },
  { title: 'Prize and fee', fields: [
    { k: 'prizePool', l: 'Prize pool (₹)', type: 'number' }, { k: 'feePerParticipant', l: 'Fee per participant (₹)', type: 'number' }, { k: 'prizeNote', l: 'Prize note', type: 'text' },
  ] },
  { title: 'Logos', fields: [{ k: 'logo', l: 'Main logo (hero, footer)', type: 'image' }, { k: 'logoSmall', l: 'Small logo (navbar)', type: 'image' }] },
  { title: 'Links and contact', fields: [
    { k: 'email', l: 'Contact email', type: 'text' }, { k: 'instagram', l: 'Instagram URL', type: 'url' }, { k: 'pptTemplate', l: 'Round 1 PPT template', type: 'doc', hint: 'Upload a new .pptx — the website’s “Download PPT template” button uses it at once.' },
    { k: 'consentLetter', l: 'Consent letter', type: 'doc' }, { k: 'rulebook', l: 'Rule book (PDF)', type: 'doc' },
  ] },
];

function SettingsTab({ cfg, saveSettings, call }: { cfg: Cfg; saveSettings: (s: Record<string, unknown>) => Promise<void>; call: Call }) {
  const [s, setS] = useState<Record<string, unknown>>({ ...DEFAULTS.settings, ...cfg.settings });
  const [busy, setBusy] = useState(''); const [msg, setMsg] = useState('');
  const set = (k: string, v: unknown) => setS((x) => ({ ...x, [k]: v }));
  const upload = async (k: string, f?: File, doc = false) => {
    if (!f) return; setBusy(k);
    // Payment QR: read the QR in the uploaded image first, so the website can draw it again large and sharp.
    const qrText = k === 'paymentQr' ? await readQr(f) : null;
    const r = await call<{ url: string }>({ action: doc ? 'uploadDoc' : 'uploadImage', name: f.name, type: f.type, data: await fileToBase64(f) });
    if (r) { set(k, r.url); if (k === 'paymentQr') { set('paymentQrText', qrText ?? ''); setMsg(qrText ? 'QR code read from the image. The website will show it large and sharp. Press Save settings.' : 'No QR code could be read from this image. The website will show the image as it is; a clearer, cropped image of only the QR code is better.'); } }
    setBusy('');
  };
  const readCurrentQr = async () => {
    const url = String(s.paymentQr ?? ''); if (!url) return; setBusy('qrread');
    const r = await call<{ mime: string; data: string }>({ action: 'certPreview', url });
    const t = r ? await readQr(`data:${r.mime};base64,${r.data}`) : null; setBusy('');
    if (t) { set('paymentQrText', t); setMsg('QR code read from the image. Press Save settings.'); } else setMsg('No QR code could be read from the current image. Upload a clearer image of only the QR code.');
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
                {fd.type === 'accounts' && <AccountsEdit value={s[fd.k]} onChange={(v) => set(fd.k, v)} />}
                {fd.type === 'scope' && <ScopeEdit value={s[fd.k]} onChange={(v) => set(fd.k, v)} />}
                {fd.type === 'bool' && <span className="mt-2 flex items-center gap-2 text-sm text-white"><input type="checkbox" className="h-5 w-5" checked={!!s[fd.k]} onChange={(e) => set(fd.k, e.target.checked)} />{s[fd.k] ? 'Yes' : 'No'}</span>}
                {fd.type === 'doc' && (
                  <span className="mt-1 flex items-center gap-2">
                    <input className={inp} value={String(s[fd.k] ?? '')} onChange={(e) => set(fd.k, e.target.value)} placeholder="Link, or upload a file →" />
                    <span className="btn-ghost relative shrink-0 !px-3 !py-2 text-xs">{busy === fd.k ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} Upload
                      <input type="file" accept=".ppt,.pptx,.pdf,.doc,.docx" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => upload(fd.k, e.target.files?.[0], true)} /></span>
                    {s[fd.k] ? <a href={String(s[fd.k])} target="_blank" rel="noreferrer" className="shrink-0 text-xs text-brand-cyan underline">open</a> : null}
                  </span>
                )}
                {fd.type === 'image' && (
                  <span className="mt-1 flex items-center gap-3">
                    <span className="grid h-16 w-24 place-items-center rounded-lg bg-snow p-1"><img src={String(s[fd.k] ?? '')} alt="" className="max-h-full max-w-full" /></span>
                    <span className="btn-ghost relative !px-3 !py-2 text-xs">{busy === fd.k ? <Loader2 size={14} className="animate-spin" /> : <ImageIcon size={14} />} Upload new
                      <input type="file" accept="image/*" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => upload(fd.k, e.target.files?.[0])} /></span>
                  </span>
                )}
                {fd.k === 'paymentQr' && String(s.paymentQr ?? '') && (() => { const t = String(s.paymentQrText ?? ''); return (
                  <span className="mt-2 flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-2 text-xs">
                    {t ? <><span className="rounded bg-snow p-1"><Qr text={t} size={96} label="QR as shown on the website" /></span>
                      <span><b className="text-brand-lime">QR read OK</b> — the website shows it large and sharp.{upiName(t) && <> Payee in the QR: <b>{upiName(t)}</b>.</>}{upiId(t) && <> UPI ID: <b className="font-mono">{upiId(t)}</b>.</>}<br /><span className="text-slate-400">Scan this small preview with your phone once to be sure.</span></span></>
                      : <span className="text-amber-300">The QR inside this image has not been read yet, so the website shows the image as it is.</span>}
                    <button type="button" onClick={readCurrentQr} className="btn-ghost !px-3 !py-1.5 text-xs">{busy === 'qrread' ? <Loader2 size={12} className="animate-spin" /> : <ScanLine size={12} />} Read QR from current image</button>
                    {t && <button type="button" onClick={() => set('paymentQrText', '')} className="text-slate-400 underline">clear</button>}
                  </span>); })()}
                {fd.hint && <span className="mt-1 block text-[11px] text-slate-500">{fd.hint}</span>}
              </label>
            ))}
          </div>
        </div>
      ))}
      <BackupCard call={call} />
      <PasswordCard call={call} />
      <div className="sticky bottom-4 flex flex-wrap items-center gap-3">
        <button onClick={async () => { if (!confirm('Reset dates, texts and numbers to the website defaults? WhatsApp links, payment link, results and pause switches are kept.')) return; const keep = ['whatsappShortlisted', 'whatsappWaitlisted', 'paymentLink', 'paymentEnabled', 'paymentShowQr', 'paymentQr', 'paymentPayee', 'paymentUpiId', 'paymentClosesAt', 'paymentAllowWaitlisted', 'resultsPublished', 'registrationPaused', 'registrationForceOpen', 'showSubmissions', 'showEventScores', 'mentorChoiceEnabled', 'mentorCap']; const k: Record<string, unknown> = { ...DEFAULTS.settings }; keep.forEach((x) => { if (s[x] !== undefined) k[x] = s[x]; }); setS(k); setBusy('save'); await saveSettings(k); setBusy(''); setMsg('Reset to website defaults.'); }} className="btn-ghost">Reset to website defaults</button>
        <button onClick={async () => { setBusy('save'); await saveSettings(s); setBusy(''); setMsg('Saved. The website shows the change on the next page load.'); }} className="btn-primary">{busy === 'save' ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Save settings</button>
        {msg && <span className="text-sm text-brand-lime">{msg}</span>}
      </div>
    </div>
  );
}

/** Change the admin password: current password → one-time code by email → new password. */
/** Daily full backup status + "Back up now". */
function BackupCard({ call }: { call: Call }) {
  type Last = { at: string; why: string; log: string; folder: string } | null;
  const [last, setLast] = useState<Last>(null); const [busy, setBusy] = useState(false);
  useEffect(() => { call<{ last: Last }>({ action: 'backupStatus' }).then((r) => r && setLast(r.last)); }, [call]);
  const now = async () => { setBusy(true); const r = await call<{ at: string; why: string; log: string; folder: string }>({ action: 'backupNow' }); setBusy(false); if (r) setLast(r); };
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <p className="font-display text-lg font-semibold">Backups</p>
      <p className="mt-1 text-xs text-slate-400">Every day at about 2 AM a full backup is saved in Google Drive (folder “SANKALP 2.0 — Backups”, next to the sheet): a copy of the whole sheet (registrations, marks, judges, team, faculty…), all website settings and content, and a copy of every uploaded PPT, ID card and website image. The last 30 days are kept. The website code is kept on GitHub.</p>
      <p className="mt-3 text-sm">{last ? <>Last backup: <b>{new Date(last.at).toLocaleString('en-IN')}</b> ({last.why}) · {last.log} · <a href={last.folder} target="_blank" rel="noreferrer" className="text-brand-cyan underline">open folder</a></> : 'No backup recorded yet.'}</p>
      <button onClick={now} disabled={busy} className="btn-ghost mt-3 !py-2 disabled:opacity-50">{busy ? 'Backing up… (the first time can take a few minutes)' : 'Back up now'}</button>
    </div>
  );
}

function PasswordCard({ call }: { call: Call }) {
  const [o, setO] = useState(''); const [n, setN] = useState(''); const [c, setC] = useState(''); const [otp, setOtp] = useState('');
  const [sent, setSent] = useState(''); const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const send = async () => {
    setErr(''); setMsg(''); setBusy(true);
    const r = await call<{ sentTo: string }>({ action: 'passwordOtp', oldPassword: o }); setBusy(false);
    if (r) setSent(r.sentTo);
  };
  const go = async () => {
    setErr(''); setMsg('');
    if (n !== c) { setErr('New passwords do not match.'); return; }
    setBusy(true); const r = await call({ action: 'changePassword', oldPassword: o, otp, newPassword: n }); setBusy(false);
    if (r) { setMsg('Password changed. Use the new password next time you log in.'); setO(''); setN(''); setC(''); setOtp(''); setSent(''); }
  };
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <p className="flex items-center gap-2 font-display text-lg font-semibold"><KeyRound size={18} /> Change admin password</p>
      <p className="mt-1 text-xs text-slate-400">Step 1: type the current password and press <b>Send code</b>. A 6-digit code is emailed to the admin email address. Step 2: type the code and the new password.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <input type="password" className={inp + ' !w-auto flex-1'} placeholder="Current password" value={o} onChange={(e) => setO(e.target.value)} autoComplete="current-password" />
        <button onClick={send} disabled={!o || busy} className="btn-ghost !py-2 disabled:opacity-50">{sent ? 'Send a new code' : 'Send code'}</button>
      </div>
      {sent && <>
        <p className="mt-3 text-sm text-brand-lime">Code sent by {sent}. It is valid for 10 minutes.</p>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
          <input className={inp + ' text-center font-mono tracking-[0.4em]'} inputMode="numeric" maxLength={6} placeholder="6-digit code" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} aria-label="Code" />
          <input type="password" className={inp} placeholder="New password (8+ letters and numbers)" value={n} onChange={(e) => setN(e.target.value)} autoComplete="new-password" />
          <input type="password" className={inp} placeholder="Repeat new password" value={c} onChange={(e) => setC(e.target.value)} autoComplete="new-password" />
        </div>
        <button onClick={go} disabled={otp.length !== 6 || !n || busy} className="btn-primary mt-3 !py-2 disabled:opacity-50">Change password</button>
      </>}
      {msg && <p className="mt-2 text-sm text-brand-lime">{msg}</p>}{err && <p className="mt-2 text-sm text-red-500">{err}</p>}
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
  { k: 'texts', l: 'Section headings & texts', hint: '' },
  { k: 'aboutStats', l: 'About · number cards', hint: 'The four big numbers in the About section.' },
  { k: 'whyCards', l: 'About · why join', hint: 'Cards in the About section.' },
  { k: 'domains', l: 'About · domains', hint: 'Domain chips in the About section.' },
  { k: 'guidelines', l: 'Register · guidelines', hint: 'Shown next to the registration form. {closes} shows the closing date from Settings.' },
  { k: 'dayFlow', l: 'How it works · on the day', hint: '“What happens on the day” list in the How it works section.' },
  { k: 'problems', l: 'Screening problem statements', hint: 'Round 1 list. Keep the same number per track (4 each).' },
  { k: 'dayProblems', l: 'Event-day problem statements', hint: 'Never shown on the public website. Teams see them only in the team dashboard at the reveal time (Admin → Event problems). Use IDs like D-CSE-01.' },
  { k: 'keyDates', l: 'Key dates timeline', hint: 'Dates shown in the timeline section.' },
  { k: 'schedule', l: 'Event-day schedule', hint: '' },
  { k: 'partners', l: 'Partners', hint: 'Logos shown in the partners strip.' },
  { k: 'workshopSpeakers', l: 'Workshop speakers', hint: 'Speakers / resource persons of the workshop: photo, name, designation, organisation and a short note. Shown only in the Workshop section of the website.' },
  { k: 'workshops', l: 'Workshop', hint: 'Workshops shown on the website with their brochure (PDF or image). The section and its menu item show only when at least one workshop is added and not hidden.' },
  { k: 'gallery', l: 'Gallery photos', hint: 'Photos in the gallery. Upload a photo or paste a link.' },
  { k: 'faq', l: 'FAQ', hint: 'Questions and answers, grouped by the group name.' },
  { k: 'winners', l: 'Final winners', hint: 'Shown in the Prizes section after the event.' },
  { k: 'posters', l: 'Intro posters', hint: '' },
  { k: 'missionBadges', l: 'Objective badges', hint: 'Coloured badges in the Mission section.' },
  { k: 'roundSteps', l: '“How it works” steps', hint: 'Steps in the Rounds section.' },
  { k: 'partnerPerks', l: 'Partner extras (HackerRank)', hint: 'Shown under the prize pool.' },
  { k: 'checklist', l: 'Ready checklist', hint: 'Visitors tick these lines on their own device.' },
  { k: 'marquee', l: 'Scrolling words', hint: 'Short words in the moving strip.' },
  { k: 'editions', l: 'Through the years', hint: 'Past and current editions.' },
  { k: 'rules', l: 'Rules', hint: 'Rule groups, each with its own list of rules.' },
  { k: 'facilities', l: 'Facilities', hint: 'Cards in the Facilities section.' },
  { k: 'bring', l: 'What to bring', hint: 'Lines in the “What to bring” list.' },
  { k: 'criteria', l: 'Judging criteria', hint: '' },
  { k: 'pptStructure', l: 'PPT slide list', hint: 'Slide titles shown on the website.' },
  { k: 'labs', l: 'Lab locations', hint: 'Venues for Round 2 evaluations. Picked for each judge or mentor in the Jury tab. Round 1 is online.' },
  { k: 'functionalities', l: 'Functionalities', hint: 'One list for the student “Functionality” dropdown and the tags under the Team section. Add, rename, reorder or delete here.' },
];
type SlotT = { time: string; start: string; end: string; title: string; type: string };
type DayT = { day: string; date: string; slots: SlotT[] };
const SLOT_TYPES = [['logistics', 'Logistics'], ['food', 'Food / break'], ['ceremony', 'Ceremony'], ['milestone', 'Milestone'], ['review', 'Evaluation / review'], ['workshop', 'Workshop']];
const clock = (iso: string) => { const d = new Date(iso); return isNaN(+d) ? '' : d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' }).toUpperCase().replace(/\s+/g, ' '); };

/** Visual schedule editor: edit, add, delete or move rows; times are kept in order automatically. */
function ScheduleEditor({ cfg, saveKey }: { cfg: Cfg; saveKey: SaveKey }) {
  const [days, setDays] = useState<DayT[]>(() => JSON.parse(JSON.stringify((cfg.schedule as DayT[]) ?? DEF.schedule)));
  const [msg, setMsg] = useState('');
  const setSlot = (d: number, i: number, p: Partial<SlotT>) => setDays((ds) => ds.map((x, k) => (k !== d ? x : { ...x, slots: x.slots.map((s0, j) => (j !== i ? s0 : { ...s0, ...p })) })));
  const del = (d: number, i: number) => setDays((ds) => ds.map((x, k) => (k !== d ? x : { ...x, slots: x.slots.filter((_, j) => j !== i) })));
  const add = (d: number) => setDays((ds) => ds.map((x, k) => {
    if (k !== d) return x;
    const last = x.slots[x.slots.length - 1];
    const st = last ? last.end : (d === 0 ? '2027-01-08T14:00:00+05:30' : '2027-01-09T08:00:00+05:30');
    const en = new Date(new Date(st).getTime() + 30 * 60000).toISOString();
    return { ...x, slots: [...x.slots, { time: clock(st), start: st, end: en, title: 'New item', type: 'logistics' }] };
  }));
  const save = async () => {
    const clean = days.map((x) => ({ ...x, slots: x.slots.filter((s0) => s0.title.trim()).map((s0) => ({ ...s0, time: clock(s0.start) })).sort((a, b) => +new Date(a.start) - +new Date(b.start)) }));
    setDays(clean);
    if (await saveKey('schedule', clean)) setMsg('Schedule saved. It shows on the website on the next page load.');
  };
  return (
    <div>
      <p className="text-sm text-slate-400">Change times or text, delete a row with the bin, or add a new row. Rows are put in time order when you save. Times are India time (IST).</p>
      {days.map((d, di) => (
        <div key={di} className="mt-5 rounded-2xl border-2 border-ink/15 bg-snow p-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[10rem_1fr]">
            <input className={inp} value={d.day} onChange={(e) => setDays((ds) => ds.map((x, k) => (k === di ? { ...x, day: e.target.value } : x)))} />
            <input className={inp} value={d.date} onChange={(e) => setDays((ds) => ds.map((x, k) => (k === di ? { ...x, date: e.target.value } : x)))} />
          </div>
          <div className="mt-3 space-y-2">
            <AnimatePresence initial={false}>
              {d.slots.map((s0, i) => (
                <motion.div key={di + '-' + i} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30, height: 0 }}
                  className="grid grid-cols-1 items-center gap-2 rounded-xl border border-white/10 bg-paper p-2 lg:grid-cols-[14rem_14rem_1fr_10rem_auto] md:grid-cols-2">
                  <label className="text-[10px] uppercase tracking-wider text-slate-500">Starts<input type="datetime-local" className={inp + ' mt-0.5 !py-1.5'} value={isoToLocal(s0.start)} onChange={(e) => setSlot(di, i, { start: localToIso(e.target.value) })} /></label>
                  <label className="text-[10px] uppercase tracking-wider text-slate-500">Ends<input type="datetime-local" className={inp + ' mt-0.5 !py-1.5'} value={isoToLocal(s0.end)} onChange={(e) => setSlot(di, i, { end: localToIso(e.target.value) })} /></label>
                  <input className={inp} value={s0.title} onChange={(e) => setSlot(di, i, { title: e.target.value })} placeholder="What happens" />
                  <select className={inp + ' bg-navy-900'} value={s0.type} onChange={(e) => setSlot(di, i, { type: e.target.value })}>{SLOT_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                  <button onClick={() => del(di, i)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-red-300/10 hover:text-red-300" aria-label="Delete row"><Trash2 size={16} /></button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          <button onClick={() => add(di)} className="btn-ghost mt-3 !py-1.5 text-xs"><Plus size={13} /> Add a row to {d.day}</button>
        </div>
      ))}
      <div className="sticky bottom-4 mt-4 flex w-max flex-wrap items-center gap-2 rounded-full border border-white/10 bg-paper/90 p-2 backdrop-blur">
        <button onClick={save} className="btn-primary !py-2"><Save size={14} /> Save schedule</button>
        <button onClick={() => setDays(JSON.parse(JSON.stringify(DEF.schedule)))} className="btn-ghost !py-2">Load website default</button>
        {msg && <span className="px-2 text-sm text-brand-lime">{msg}</span>}
      </div>
    </div>
  );
}

type PosterT = { src: string; title: string; text: string; cta?: { label: string; href: string } };
/** Visual poster editor: upload image, edit text and button, reorder, preview. */
function PosterEditor({ cfg, saveKey, call }: { cfg: Cfg; saveKey: SaveKey; call: Call }) {
  const [list, setList] = useState<PosterT[]>(() => JSON.parse(JSON.stringify((cfg.posters as PosterT[]) ?? DEF.posters)));
  const [up, setUp] = useState(-1); const [msg, setMsg] = useState('');
  const set = (i: number, p: Partial<PosterT>) => setList((l) => l.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const move = (i: number, d: number) => setList((l) => { const t = i + d; if (t < 0 || t >= l.length) return l; const c = [...l]; [c[i], c[t]] = [c[t], c[i]]; return c; });
  const upload = async (i: number, f?: File) => { if (!f) return; setUp(i); const r = await call<{ url: string }>({ action: 'uploadImage', name: f.name, type: f.type, data: await fileToBase64(f) }); if (r) set(i, { src: r.url }); setUp(-1); };
  const save = async () => { const clean = list.filter((p) => p.src.trim()); if (await saveKey('posters', clean)) setMsg(`Saved ${clean.length} posters. They show on the next visit to the website.`); };
  return (
    <div>
      <p className="text-sm text-slate-400">Posters appear before the website opens (3 random ones per visit). Upload a portrait image (about 1080 × 1440 px, under 5 MB). Turn the intro on or off in Settings.</p>
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((p, i) => (
          <motion.div key={i} layout className="rounded-2xl border-2 border-ink/15 bg-snow p-3">
            <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-navy-800">
              {p.src ? <img src={p.src} alt="" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center text-sm text-slate-500">No image</span>}
              <span className="absolute left-2 top-2 rounded-full bg-ink px-2 py-0.5 font-mono text-[11px] text-snow">{i + 1}</span>
              <span className="btn-ghost absolute bottom-2 right-2 !px-3 !py-1.5 text-xs">{up === i ? <Loader2 size={12} className="animate-spin" /> : <ImageIcon size={12} />} {p.src ? 'Replace' : 'Upload'}<input type="file" accept="image/*" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => upload(i, e.target.files?.[0])} /></span>
            </div>
            <input className={inp + ' mt-3'} placeholder="Title" value={p.title} onChange={(e) => set(i, { title: e.target.value })} />
            <textarea className={inp + ' mt-2'} rows={2} placeholder="Short text" value={p.text} onChange={(e) => set(i, { text: e.target.value })} />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input className={inp} placeholder="Button text" value={p.cta?.label ?? ''} onChange={(e) => set(i, { cta: { label: e.target.value, href: p.cta?.href ?? '#register' } })} />
              <select className={inp + ' bg-navy-900'} value={p.cta?.href ?? ''} onChange={(e) => set(i, { cta: { label: p.cta?.label || 'Open', href: e.target.value } })}>
                {['#register', '#problems', '#timeline', '#rules', '#prizes', '#schedule', '#experts', '#team', '#faq', '#results'].map((h) => <option key={h} value={h}>{h.slice(1)}</option>)}
              </select>
            </div>
            <input className={inp + ' mt-2 font-mono text-[11px]'} placeholder="…or image link (/posters/poster-1.png)" value={p.src} onChange={(e) => set(i, { src: e.target.value })} />
            <div className="mt-2 flex items-center gap-2">
              <button onClick={() => move(i, -1)} className="rounded-lg border border-white/15 px-2 py-1 text-xs">←</button>
              <button onClick={() => move(i, 1)} className="rounded-lg border border-white/15 px-2 py-1 text-xs">→</button>
              <button onClick={() => setList((l) => l.filter((_, k) => k !== i))} className="ml-auto flex items-center gap-1 text-xs text-slate-400 hover:text-red-300"><Trash2 size={13} /> Remove</button>
            </div>
          </motion.div>
        ))}
      </div>
      <div className="sticky bottom-4 mt-4 flex w-max flex-wrap items-center gap-2 rounded-full border border-white/10 bg-paper/90 p-2 backdrop-blur">
        <button onClick={() => setList((l) => [...l, { src: '', title: '', text: '', cta: { label: 'Register now', href: '#register' } }])} className="btn-ghost !py-2"><Plus size={14} /> Add poster</button>
        <button onClick={save} className="btn-primary !py-2"><Save size={14} /> Save posters</button>
        <button onClick={() => setList(JSON.parse(JSON.stringify(DEF.posters)))} className="btn-ghost !py-2">Load website default</button>
        {msg && <span className="px-2 text-sm text-brand-lime">{msg}</span>}
      </div>
    </div>
  );
}

function ContentTab({ cfg, saveKey, call }: { cfg: Cfg; saveKey: SaveKey; call: Call }) {
  const [k, setK] = useState(CONTENT[0].k);
  const meta = CONTENT.find((c) => c.k === k)!;
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[240px_1fr]">
      <div className="flex gap-2 overflow-x-auto lg:flex-col">
        {CONTENT.map((c) => <button key={c.k} onClick={() => setK(c.k)} className={`shrink-0 rounded-xl px-4 py-2.5 text-left text-sm ${k === c.k ? 'bg-ink text-snow' : 'border border-white/10 text-slate-300 hover:text-white'}`}>{c.l}</button>)}
      </div>
      {k === 'posters' ? <PosterEditor cfg={cfg} saveKey={saveKey} call={call} />
        : k === 'schedule' ? <ScheduleEditor cfg={cfg} saveKey={saveKey} />
        : k === 'texts' ? <TextsForm key={k} value={cfg.texts} onSave={(v) => saveKey('texts', v)} />
        : k === 'criteria' ? <CriteriaForm key={k} value={cfg.criteria} def={DEF.criteria} onSave={(v) => saveKey('criteria', v)} />
        : <ListForm key={k} k={k} label={meta.l} hint={meta.hint} value={cfg[k] ?? DEF[k]} def={DEF[k]} onSave={(v) => saveKey(k, v)} call={call} />}
    </div>
  );
}


/* ------------------------------------------------------------- Requests */
type Req = Record<string, string>;
function RequestsTab({ call, cfg, saveSettings }: { call: Call; cfg: Cfg; saveSettings: (s: Record<string, unknown>) => Promise<void> }) {
  const st = cfg.settings ?? {}; const stopped = st.memberChangeStopped === true || String(st.memberChangeStopped) === 'true';
  const regClose = Date.parse(String(st.registrationCloses ?? EVENT.registrationCloses));
  const [rows, setRows] = useState<Req[]>([]); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  const load = useCallback(async () => { setBusy(true); const r = await call<{ rows: Req[] }>({ action: 'listRequests' }); if (r) setRows(r.rows.reverse()); setBusy(false); }, [call]);
  useEffect(() => { load(); }, [load]);
  const decide = async (q: Req, approve: boolean) => {
    let hours = 0;
    if (q['Type'] === 'Late payment' && approve) {
      const h = prompt(`Allow ${q['Team ID']} · ${q['Team name']} to pay late.\nThe team leader is emailed the amount and the link to pay on the website (no QR in the email).\n\nHow many hours to give the team to pay?`, '24');
      if (h === null) return; hours = Math.max(1, Math.min(168, Number(h) || 24));
    }
    const note = prompt(approve ? 'Approve — optional note to the team:' : 'Reject — reason for the team:') ?? null;
    if (note === null) return;
    setBusy(true); const r = await call({ action: 'decideRequest', requestId: q['Request ID'], approve, note, hours });
    if (r) setMsg(`${q['Request ID']} ${approve ? (q['Type'] === 'PPT re-upload' ? 'approved — the leader can now upload the new PPT once' : 'approved and applied') : 'rejected'}. The team has been emailed.`); await load();
  };
  const pending = rows.filter((q) => q['Status'] === 'Pending').length;
  return (
    <div>
      <div className="flex items-center gap-3"><p className="font-display text-xl font-semibold">Change requests</p><span className="rounded-full bg-amber-300/15 px-3 py-1 text-xs text-amber-300">{pending} pending</span>
        <button onClick={load} className="btn-ghost !py-1.5 text-xs"><RefreshCw size={12} className={busy ? 'animate-spin' : ''} /> Refresh</button></div>
      <p className="mt-1 text-sm text-slate-400">While change requests are open, a team leader can ask to change the team name, replace a member or remove a member, one request at a time. Approved member changes are marked on the Payments, Help desk, Consent, Crew and Faculty pages. Each team can also raise one PPT re-upload request and, after the last date to pay, one late payment request. Each request is decided once. Approving a change applies it to the Sheet; approving a PPT request lets the leader upload a new PPT once; approving a late payment gives the team its own time to pay. The team is emailed.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-sm">
        <span>PPT change requests: <b className={Date.now() > regClose ? 'text-slate-500' : 'text-brand-lime'}>{Date.now() > regClose ? 'closed (Round 1 deadline is over)' : 'open until the Round 1 deadline'}</b></span>
        <span className="hidden h-5 w-px bg-white/15 sm:block" />
        <span>Team name / member change requests: <b className={stopped ? 'text-red-300' : 'text-brand-lime'}>{stopped ? 'STOPPED' : 'open'}</b></span>
        <button onClick={() => { if (stopped || confirm('Stop all new team name / member change requests now? Requests already raised can still be decided.')) saveSettings({ ...st, memberChangeStopped: !stopped }); }} className="btn-ghost !px-3 !py-1.5 text-xs">{stopped ? 'Open again' : 'Stop now'}</button>
      </div>
      {msg && <p className="mt-3 text-sm text-brand-cyan">{msg}</p>}
      <div className="mt-5 space-y-3">
        {rows.map((q) => {
          const d = (() => { try { return JSON.parse(q['Details (JSON)']); } catch { return {}; } })();
          return (
            <div key={q['Request ID']} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex flex-wrap items-center gap-2 text-xs"><span className="font-mono">{q['Request ID']}</span><span className="rounded-full bg-white/10 px-2 py-0.5">{q['Type']}</span>
                <span className={q['Status'] === 'Pending' ? 'text-amber-300' : q['Status'] === 'Approved' ? 'text-brand-lime' : 'text-red-300'}>{q['Status']}</span><span className="text-slate-500">{new Date(q['Requested at']).toLocaleString('en-IN')}</span></div>
              <p className="mt-2 font-semibold">{q['Team ID']} · {q['Team name']}</p>
              <p className="mt-1 text-sm text-slate-300">{q['Type'] === 'Late payment' ? <>Pay the fee after the last date ({d.amount ? '₹' + d.amount : ''}). <span className="text-xs text-slate-400">· Approve = you give the team a number of hours to pay; the leader is emailed the QR code.</span></> : q['Type'] === 'PPT re-upload' ? <>Replace the Round 1 PPT. {d.oldPpt && <a href={d.oldPpt} target="_blank" rel="noopener noreferrer" className="text-brand-cyan underline">Current PPT</a>} <span className="text-xs text-slate-400">· Approve = the leader can upload a new PPT once; it replaces the current PPT, which is then deleted automatically.</span></> : q['Type'] === 'Team name' ? <>Rename to <b>{d.newName}</b></> : q['Type'] === 'Drop out' ? <><b className="text-red-400">Drop out — not attending SANKALP 2.0.</b> Now: {d.from}{d.paid ? ' · fee paid (refund is your decision)' : ''} · {d.members} members. Approving moves the team to the dropped list (Payments → Dropped teams) and frees its seat.</> : q['Type'] === 'Add members' ? <>{(d.adds ?? []).map((x: { member: { name: string; roll: string; branch: string; year: string; phone: string; email: string; idCard?: string }; wasIn?: string }, i: number) => <span key={i} className="block">Add <b>{x.member.name}</b> ({x.member.roll} · {x.member.branch} · {x.member.year} · {x.member.phone} · {x.member.email}){x.member.idCard ? <> · <a href={x.member.idCard} target="_blank" rel="noreferrer" className="underline">ID card</a></> : null}{x.wasIn ? <span className="text-amber-300"> · earlier removed from {x.wasIn}</span> : null}</span>)}<span className="text-xs text-slate-400">{d.paid ? `This team has already paid. After approval the balance ₹${d.balance} (${(d.adds ?? []).length} × ₹${d.fee}) shows as pending; send the “balance fee” email from Payments.` : 'The team has not paid yet; its fee will include the new members.'}</span></> : q['Type'] === 'Member changes' ? <>{(d.changes ?? []).map((c: { action: string; oldMember: { name: string; roll: string }; newMember?: { name: string; roll: string; branch: string; year: string; phone: string; email: string; idCard?: string } }, i: number) => <span key={i} className="block">{c.action === 'remove' ? <>Remove <b>{c.oldMember.name}</b> ({c.oldMember.roll})</> : <>Replace <b>{c.oldMember.name}</b> ({c.oldMember.roll}) with <b>{c.newMember?.name}</b> ({c.newMember?.roll} · {c.newMember?.branch} · {c.newMember?.year} · {c.newMember?.phone} · {c.newMember?.email}){c.newMember?.idCard ? <> · <a href={c.newMember.idCard} target="_blank" rel="noreferrer" className="underline">ID card</a></> : null}</>}</span>)}<span className="text-xs text-slate-400">All changes are applied together. The fee is worked out again for the new team size; if the team already paid, a refund is your decision.</span></> : q['Type'] === 'Contact details' ? <>Help desk ({d.byDesk}): <b>{d.name}</b> ({d.roll}) — {d.email ? <>email {d.oldEmail || '—'} → <b>{d.email}</b> </> : null}{d.phone ? <>phone {d.oldPhone || '—'} → <b>{d.phone}</b></> : null}</> : q['Type'] === 'Team leader' ? <>Help desk ({d.byDesk}): make <b>{d.name}</b> ({d.roll}) the team leader in place of {d.oldLeader}</> : q['Type'] === 'Remove member' ? <>Remove <b>{d.oldMember?.name}</b> ({d.oldMember?.roll}) from the team <span className="text-xs text-slate-400">· The fee is worked out again for the smaller team; if the team already paid, a refund is your decision.</span></> : <>Replace <b>{d.oldMember?.name}</b> ({d.oldMember?.roll}) with <b>{d.newMember?.name}</b> ({d.newMember?.roll} · {d.newMember?.branch} · {d.newMember?.batch} · {d.newMember?.phone} · {d.newMember?.email}) {d.newMember?.idCard && <a href={d.newMember.idCard} target="_blank" rel="noopener noreferrer" className="text-brand-cyan underline">ID card</a>}</>}</p>
              <p className="mt-1 text-xs text-slate-400">Reason: {q['Reason']}{q['Admin note'] ? ` · Note: ${q['Admin note']}` : ''}</p>
              {q['Status'] === 'Pending' && <div className="mt-3 flex gap-2"><button onClick={() => decide(q, true)} className="btn-primary !px-4 !py-1.5 text-xs">{q['Type'] === 'PPT re-upload' ? 'Approve (allow one upload)' : q['Type'] === 'Late payment' ? 'Approve (give time to pay)' : 'Approve & apply'}</button><button onClick={() => decide(q, false)} className="btn-ghost !px-4 !py-1.5 text-xs">Reject</button></div>}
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
  { k: 'round1', l: 'Round 1 · Online screening (50)' }, { k: 'day1', l: 'Round 2A · Concept Review (15)' }, { k: 'day2', l: 'Round 2B · Build Review (5)' }, { k: 'final', l: 'Round 2C · Grand Finale (80)' },
] as const;
type Judge = { username: string; name: string; designation: string; rounds: string[]; active: boolean; type?: 'judge' | 'mentor'; locations?: Record<string, string> };
const slugUser = (n: string) => n.toLowerCase().replace(/^(dr|mr|mrs|ms|prof|sri|smt)\.?\s+/g, '').replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '').split('.').filter((x) => x.length > 1).slice(-2).join('.');
type Sum = { teamId: string; team: string; problemId: string; status: string; size?: number; count: number; average: number | null; parts?: (number | null)[]; crit?: Record<string, number>; judges: { judge: string; total: number; comment: string; scores?: Record<string, number> }[] };
/* Admin decides which teams each judge evaluates, round by round. Judges see and score only their teams. */
type Assign = Record<string, Record<string, string[]>>;
function AssignPanel({ judges, round, teams, cfg, saveKey }: { judges: Judge[]; round: string; teams: { teamId: string; team: string }[]; cfg: Cfg; saveKey: SaveKey }) {
  const [a, setA] = useState<Assign>(() => (cfg.judgeAssign as Assign) ?? {});
  const [per, setPer] = useState(2); const [msg, setMsg] = useState('');
  const js = judges.filter((j) => j.rounds.includes(round));
  const has = (u: string, t: string) => (a[u]?.[round] ?? []).includes(t);
  const flip = (u: string, t: string) => setA((x) => { const cur = x[u]?.[round] ?? []; return { ...x, [u]: { ...(x[u] ?? {}), [round]: cur.includes(t) ? cur.filter((y) => y !== t) : [...cur, t] } }; });
  const auto = () => {
    if (!js.length) return;
    const n = Math.min(Math.max(1, per), js.length); const next: Assign = { ...a };
    js.forEach((j) => { next[j.username] = { ...(next[j.username] ?? {}), [round]: [] }; });
    teams.forEach((t, i) => { for (let k = 0; k < n; k++) next[js[(i + k) % js.length].username][round].push(t.teamId); });
    setA(next); setMsg(`Spread ${teams.length} teams over ${js.length} judges (${n} per team). Click Save to apply.`);
  };
  const clear = () => setA((x) => { const n: Assign = {}; Object.keys(x).forEach((u) => { n[u] = { ...x[u], [round]: [] }; }); return n; });
  const save = async () => { if (await saveKey('judgeAssign', a)) setMsg('Assignments saved. Judges see their teams on next refresh.'); };
  const count = (t: string) => js.filter((j) => has(j.username, t)).length;
  const none = teams.filter((t) => !count(t.teamId)).length;
  return (
    <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <p className="font-display text-lg font-semibold">Assign teams to evaluators · {ROUNDS.find((r) => r.k === round)?.l ?? round}</p>
      <p className="mt-1 text-xs text-slate-400">Tick the teams each judge evaluates in this round. Judges see and score only the teams ticked for them. Only judges with access to this round are shown.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <label className="flex items-center gap-2">Judges per team <input type="number" min={1} max={Math.max(1, js.length)} value={per} onChange={(e) => setPer(+e.target.value)} className={inp + ' !w-16'} /></label>
        <button onClick={auto} disabled={!js.length || !teams.length} className="btn-ghost !py-2 disabled:opacity-50">Auto-distribute evenly</button>
        <button onClick={clear} className="btn-ghost !py-2">Clear this round</button>
        <button onClick={save} className="btn-primary !py-2"><Save size={14} /> Save assignments</button>
        {none > 0 && <span className="text-xs font-semibold text-red-600">{none} team(s) have no judge</span>}
        {msg && <span className="text-xs text-brand-lime">{msg}</span>}
      </div>
      {!js.length ? <p className="mt-4 text-sm text-slate-400">No judge has access to this round yet. Add a judge above and tick this round.</p> : !teams.length ? <p className="mt-4 text-sm text-slate-400">No teams in this round yet.</p> : (
        <div className="mt-4 max-h-[60vh] overflow-auto rounded-xl border border-white/10">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-paper text-xs text-slate-400"><tr><th className="px-3 py-2">Team</th>{js.map((j) => <th key={j.username} className="px-2 py-2 text-center">{j.name}<div className="font-normal">{round === 'round1' ? 'Online' : j.locations?.[round] ?? 'No location'} · </div><div className="font-normal">{(a[j.username]?.[round] ?? []).filter((t) => teams.some((x) => x.teamId === t)).length} teams</div></th>)}<th className="px-2 py-2 text-center">Judges</th></tr></thead>
            <tbody className="divide-y divide-white/5">
              {teams.map((t) => (
                <tr key={t.teamId}>
                  <td className="px-3 py-1.5"><b>{t.team}</b> <span className="font-mono text-xs text-slate-400">{t.teamId}</span></td>
                  {js.map((j) => <td key={j.username} className="text-center"><input type="checkbox" aria-label={`${t.teamId} to ${j.name}`} checked={has(j.username, t.teamId)} onChange={() => flip(j.username, t.teamId)} /></td>)}
                  <td className={`text-center font-mono text-xs ${count(t.teamId) ? '' : 'font-bold text-red-600'}`}>{count(t.teamId)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** Admin → Evaluation: which judge evaluates which team, round by round (moved out of the Jury tab). */
const shortCrit = (l: string) => { const w = l.replace(/[^A-Za-z ]/g, ' ').split(' ').find((x) => x.length > 4 && !/^(using|their)$/i.test(x)) ?? l.split(' ')[0]; return w[0].toUpperCase() + w.slice(1); };
function EvaluationTab({ call, cfg, saveKey }: { call: Call; cfg: Cfg; saveKey: SaveKey }) {
  const [judges, setJudges] = useState<Judge[]>([]); const [round, setRound] = useState<string>('round1'); const [teams, setTeams] = useState<{ teamId: string; team: string }[] | null>(null);
  useEffect(() => { call<{ rows: Judge[] }>({ action: 'listJudges' }).then((r) => r && setJudges(r.rows)); }, [call]);
  useEffect(() => { setTeams(null); call<{ rows: Sum[] }>({ action: 'scoreSummary', round }).then((r) => r && setTeams(r.rows.map((x) => ({ teamId: x.teamId, team: x.team })).sort((a, b) => a.teamId.localeCompare(b.teamId)))); }, [call, round]);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-2 font-display text-xl font-semibold">Evaluation · assign teams to judges</p>
        {ROUNDS.map((r) => <button key={r.k} onClick={() => setRound(r.k)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${round === r.k ? 'bg-ink text-snow' : 'border border-white/15 text-slate-300'}`}>{r.l}</button>)}
      </div>
      <p className="mt-2 text-xs text-slate-500">Round 1 lists every registered team. Rounds 2A, 2B and 2C list only shortlisted teams. Judges and their lab locations are managed in the Jury tab; marks are in Jury → Scores.</p>
      {teams === null ? <p className="mt-6 flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading teams…</p>
        : <AssignPanel key={round + teams.length} judges={judges} round={round} teams={teams} cfg={cfg} saveKey={saveKey} />}
    </div>
  );
}

function JuryTab({ call, cfg }: { call: Call; cfg: Cfg; saveKey?: SaveKey }) {
  const blank = { username: '', name: '', designation: '', password: '', type: 'judge' as 'judge' | 'mentor', rounds: ['round1', 'final'] as string[], locations: {} as Record<string, string> };
  const labs = ((cfg.labs as string[]) ?? (DEF.labs as string[])).filter(Boolean);
  const experts = ((cfg.judges as M[]) ?? (DEF.judges as M[])).filter((p) => p.name);
  const coords = (mergeTeam(DEF.team as TeamGroup[], cfg.team).find((g) => g.id === 'liaisons')?.members ?? []).filter((p) => p.name) as M[];
  const allFac = (Array.isArray(cfg.faculty) ? mergeFaculty(DEF.faculty as F[], cfg.faculty as F[]) : (DEF.faculty as F[])) as F[];
  const people = (t: 'judge' | 'mentor') => t === 'judge'
    ? experts.map((p) => ({ name: p.name, designation: [p.role, p.dept].filter(Boolean).join(', '), tag: 'Judge' }))
    : [...coords.map((p) => ({ name: p.name, designation: [p.role || 'Department Coordinator', p.dept].filter(Boolean).join(', '), tag: 'Dept Coordinator' })),
       ...allFac.filter((x) => !coords.some((c) => c.name === x.name)).map((x) => ({ name: x.name, designation: `${x.designation}, ${x.dept}`, tag: x.dept }))];
  const pick = (name: string) => { const p = people(f.type).find((x) => x.name === name); setF((x) => ({ ...x, name, designation: p ? p.designation : x.designation, username: x.username || (p ? slugUser(p.name) : x.username) })); };
  const [judges, setJudges] = useState<Judge[]>([]); const [msg, setMsg] = useState(''); const [f, setF] = useState(blank);
  const [round, setRound] = useState<string>('round1'); const [sum, setSum] = useState<Sum[]>([]); const [max, setMax] = useState(100); const [busy, setBusy] = useState(false);
  const loadJ = useCallback(async () => { const r = await call<{ rows: Judge[] }>({ action: 'listJudges' }); if (r) setJudges(r.rows); }, [call]);
  const [items, setItems] = useState<[string, number][]>([]); const [sync, setSync] = useState('');
  const loadS = useCallback(async () => { setBusy(true); const r = await call<{ rows: Sum[]; max: number; items?: [string, number][] }>({ action: 'scoreSummary', round }); if (r) { setSum(r.rows); setMax(r.max ?? 100); setItems(r.items ?? []); } setBusy(false); }, [call, round]);
  const syncTabs = async () => { setSync('Updating the sheet tabs…'); const r = await call<{ rows: Record<string, number> }>({ action: 'syncScoreTabs' }); setSync(r ? `Sheet updated: ${Object.entries(r.rows).map(([k, v]) => `${k} ${v} rows`).join(' · ')}` : ''); };
  useEffect(() => { loadJ(); }, [loadJ]);
  useEffect(() => { loadS(); }, [loadS]);
  const save = async () => { const r = await call({ action: 'saveJudge', ...f }); if (r) { setMsg(`Saved ${f.username}. Share the username and password privately: ${location.origin}/jury`); setF(blank); loadJ(); } };
  const remove = async (u: string) => { if (!confirm(`Remove ${u}? They lose access immediately (their scores are kept).`)) return; if (await call({ action: 'removeJudge', username: u })) loadJ(); };
  const csv = () => {
    const head = round === 'overall' ? ['Rank', 'Team ID', 'Team', 'Problem', '2A (15)', '2B (5)', '2C (80)', 'Total (100)'] : ['Rank', 'Team ID', 'Team', 'Problem', 'Status', 'Judges', ...items.map(([l, m]) => `${l} /${m}`), `Average /${max}`];
    const body = sum.map((x, i) => round === 'overall' ? [i + 1, x.teamId, x.team, x.problemId, ...(x.parts ?? []).map((v) => v ?? ''), x.average ?? ''] : [i + 1, x.teamId, x.team, x.problemId, x.status, x.count, ...items.map(([l]) => x.crit?.[l] ?? ''), x.average ?? '']);
    const text = [head, ...body].map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv' })), download: `scores-${round}.csv` }).click();
  };
  const toggle = (k: string) => setF((x) => ({ ...x, rounds: x.rounds.includes(k) ? x.rounds.filter((r) => r !== k) : [...x.rounds, k] }));
  return (
    <div className="grid grid-cols-1 gap-6 2xl:grid-cols-[360px_1fr]">
      <div className="space-y-4">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="font-display text-lg font-semibold">Add or update an evaluator</p>
          <p className="mt-1 text-xs text-slate-400"><b>Judges</b> (industry experts) evaluate Round 1 and the Grand Finale. <b>Mentors</b> (faculty) evaluate Rounds 2A and 2B. Only admin creates logins.</p>
          <div className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {([['judge', 'Judge (expert)'], ['mentor', 'Mentor (faculty)']] as const).map(([t, l]) => (
                <button key={t} onClick={() => setF((x) => ({ ...x, type: t, name: '', designation: '', username: x.username && x.name ? x.username : '', rounds: t === 'judge' ? ['round1', 'final'] : ['day1', 'day2'], locations: {} }))} className={`rounded-xl px-3 py-2 text-sm font-semibold ${f.type === t ? 'bg-ink text-snow' : 'border border-white/15 text-slate-300'}`}>{l}</button>
              ))}
            </div>
            <label className="block text-xs text-slate-400">{f.type === 'judge' ? 'Pick from the Judges list' : 'Pick a Department Coordinator or any faculty member'}
              <input className={inp + ' mt-1'} list={`people-${f.type}`} placeholder="Start typing a name…" value={f.name} onChange={(e) => pick(e.target.value)} />
              <datalist id={`people-${f.type}`}>{people(f.type).map((p, i) => <option key={p.name + i} value={p.name}>{p.tag} · {p.designation}</option>)}</datalist>
            </label>
            {f.type === 'judge' && !experts.length && <p className="text-xs text-amber-500">No judges yet. Add them in Team &amp; faculty → Judges.</p>}
            <input className={inp} placeholder="Designation" value={f.designation} onChange={(e) => setF({ ...f, designation: e.target.value })} />
            <input className={inp} placeholder="Username (e.g. ravi.kumar)" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} />
            <input className={inp} type="password" autoComplete="new-password" placeholder="Password (min 6; leave empty to keep)" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
            <div className="space-y-2 text-xs">
              {ROUNDS.map((r) => (
                <div key={r.k} className="grid grid-cols-[1fr_130px] items-center gap-2">
                  <label className="flex items-center gap-2"><input type="checkbox" checked={f.rounds.includes(r.k)} onChange={() => toggle(r.k)} /> {r.l}</label>
                  {f.rounds.includes(r.k) && (r.k === 'round1'
                    ? <span className="text-slate-400">Online</span>
                    : <select className={inp + ' !py-1.5 text-xs'} value={f.locations[r.k] ?? ''} onChange={(e) => setF((x) => ({ ...x, locations: { ...x.locations, [r.k]: e.target.value } }))} aria-label={`Location for ${r.l}`}>
                        <option value="">Location…</option>{labs.map((l) => <option key={l}>{l}</option>)}
                      </select>)}
                </div>
              ))}
            </div>
            <button onClick={save} disabled={!f.username || !f.name || !f.rounds.length} className="btn-primary w-full !py-2 disabled:opacity-50"><Plus size={14} /> Save {f.type === 'judge' ? 'judge' : 'mentor'}</button>
            {msg && <p className="break-all text-xs text-brand-lime">{msg}</p>}
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="font-display text-lg font-semibold">Evaluators ({judges.length})</p>
          <ul className="mt-3 divide-y divide-white/5">
            {judges.map((j) => (
              <li key={j.username} className="flex items-center gap-3 py-2 text-sm">
                <div className="flex-1"><p className="font-semibold">{j.name} <span className={`ml-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${j.type === 'mentor' ? 'bg-blue-100 text-blue-800' : 'bg-brand-yellow text-ink'}`}>{j.type === 'mentor' ? 'MENTOR' : 'JUDGE'}</span></p>
                  <p className="text-xs text-slate-400">{j.username} · {j.rounds.map((k) => `${(ROUNDS.find((r) => r.k === k)?.l ?? k).split(' (')[0].split(' · ')[0]}${k === 'round1' ? ' (online)' : j.locations?.[k] ? ` (${j.locations[k]})` : ''}`).join(', ')}</p></div>
                <button onClick={() => setF({ username: j.username, name: j.name, designation: j.designation, password: '', type: j.type ?? 'judge', rounds: j.rounds, locations: j.locations ?? {} })} className="text-xs text-brand-cyan">Edit</button>
                <button onClick={() => remove(j.username)} className="text-slate-400 hover:text-red-300" aria-label="Remove"><Trash2 size={15} /></button>
              </li>
            ))}
            {!judges.length && <li className="py-4 text-sm text-slate-400">No evaluators yet.</li>}
          </ul>
          <p className="mt-3 text-xs text-slate-500">Jury portal: <a href="/jury" target="_blank" className="text-brand-cyan">{location.origin}/jury</a></p>
        </div>
      </div>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="mr-2 font-display text-xl font-semibold">Scores</p>
          {[...ROUNDS, { k: 'overall', l: 'Round 2 total (100)' }].map((r) => <button key={r.k} onClick={() => setRound(r.k)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${round === r.k ? 'bg-ink text-snow' : 'border border-white/15 text-slate-300'}`}>{r.l}</button>)}
          <button onClick={loadS} className="btn-ghost !py-1.5 text-xs"><RefreshCw size={12} className={busy ? 'animate-spin' : ''} /> Refresh</button>
          <button onClick={csv} className="btn-ghost !py-1.5 text-xs"><Download size={12} /> CSV</button>
          <button onClick={syncTabs} className="btn-ghost !py-1.5 text-xs" title="Rewrite the Round 1 Scores and Round 2 Scores tabs in the Google Sheet"><RefreshCw size={12} /> Update sheet tabs</button>
        </div>
        {sync && <p className="mt-2 text-xs text-brand-cyan">{sync}</p>}
        <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-wider text-slate-400"><tr>{(round === 'overall' ? ['#', 'Team', 'Problem', '2A /15', '2B /5', '2C /80', 'Total /100'] : ['#', 'Team', 'Problem', 'Status', 'Judges', ...items.map(([l, m]) => `${shortCrit(l)} /${m}`), `Average /${max}`, 'Per judge']).map((h, k) => <th key={h + k} className="px-3 py-3" title={k >= 5 && k < 5 + items.length ? items[k - 5][0] : undefined}>{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-white/5">
              {sum.map((x, i) => (
                <tr key={x.teamId}>
                  <td className="px-3 py-2 font-mono text-xs">{x.average == null ? '—' : i + 1}</td>
                  <td className="min-w-[140px] px-3 py-2"><b>{x.team}</b><div className="font-mono text-xs text-slate-400">{x.teamId}</div></td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">{x.problemId}</td>
                  {round === 'overall' ? (x.parts ?? []).map((v, k) => <td key={k} className="px-3 py-2">{v ?? '—'}</td>) : <>
                    <td className={`px-3 py-2 text-xs ${tone[x.status] ?? ''}`}>{x.status}</td>
                    <td className="px-3 py-2">{x.count}</td>
                    {items.map(([l]) => <td key={l} className="px-3 py-2 font-mono text-xs">{x.crit?.[l] ?? '—'}</td>)}
                  </>}
                  <td className="px-3 py-2 font-display text-lg font-bold text-brand-cyan">{x.average ?? '—'}</td>
                  {round !== 'overall' && <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-400">{x.judges.map((j) => <div key={j.judge} title={j.comment}>{j.judge}: <b className="text-white">{j.total}</b>{j.scores && items.length > 0 && <span className="ml-1 font-mono text-[10px] text-slate-500">({items.map(([l]) => j.scores?.[l] ?? '-').join(' · ')})</span>}</div>)}</td>}
                </tr>
              ))}
              {!sum.length && <tr><td colSpan={8 + items.length} className="px-3 py-10 text-center text-slate-400">{busy ? 'Loading…' : 'No teams yet.'}</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">Criteria columns show the average of all judges for that criterion; “Per judge” shows each judge's total with the criteria marks in brackets (same order). Round 2 total = average marks in 2A (15) + 2B (5) + 2C (80). Round 1 ranks all teams; Round 2 lists only shortlisted teams. The sheet has the same marks in the “Round 1 Scores” and “Round 2 Scores” tabs. Assign teams to judges in the Evaluation tab.</p>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- Progress */
type CP = { id: string; title: string; opensAt: string; dueAt: string; final?: boolean };
type PRow = { teamId: string; checkpoint: string; data: Record<string, string | number>; updated: string };
type GH = { status?: string; message?: string; pushedAt?: string; afterFreeze?: boolean; checkedAt?: string };
type PTeam = { teamId: string; team: string; problemId: string; leader: string; hasCode: boolean; github: GH; override: boolean; event?: { id?: string; title?: string } };
const ghTone = (s?: string) => (s === 'verified' ? 'bg-green-100 text-green-800' : s === 'pending' ? 'bg-amber-100 text-amber-800' : s ? 'bg-red-100 text-red-700' : 'text-slate-400');
/** Until when the team leaders' codes work (and they stay logged in). Same setting as Settings → Dates and times. */
function DashUntil({ cfg, saveSettings }: { cfg: Cfg; saveSettings: (s: Record<string, unknown>) => Promise<void> }) {
  const st = cfg.settings ?? {}; const cur = String(st.dashCodeValidUntil ?? '') || '2027-01-09T14:30:00+05:30';
  const toLocal = (iso: string) => { const t = Date.parse(iso); if (isNaN(t)) return ''; const d = new Date(t + 330 * 60000); return d.toISOString().slice(0, 16); };
  const [v, setV] = useState(toLocal(cur)); const [ok, setOk] = useState('');
  const save = async () => { if (!v) return; await saveSettings({ ...st, dashCodeValidUntil: v + ':00+05:30' }); setOk('Saved.'); };
  const label = new Date(Date.parse(cur)).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-black/10 pt-3 text-sm">
      <span>Team leaders’ codes work until <b>{label}</b> (IST). They stay logged in until then.</span>
      <input type="datetime-local" className={inp + ' !w-auto !py-1.5'} value={v} onChange={(e) => { setV(e.target.value); setOk(''); }} aria-label="Codes work until" />
      <button onClick={save} disabled={!v || toLocal(cur) === v} className="btn-ghost !px-3 !py-1.5 text-xs disabled:opacity-40">Change</button>
      {ok && <span className="text-xs text-green-700">{ok}</span>}
    </div>
  );
}

/** Admin tests the team dashboard as a team leader would: a code for any email address, valid 24 hours. */
function DashTest({ call, teams, cfg, saveSettings }: { call: Call; teams: { teamId: string; team: string }[]; cfg: Cfg; saveSettings: (s: Record<string, unknown>) => Promise<void> }) {
  const [tid, setTid] = useState(''); const [mail, setMail] = useState(() => localStorage.getItem('sankalp2-test-mail') ?? ''); const [msg, setMsg] = useState('');
  const st = cfg.settings ?? {}; const inMenu = st.teamDashInMenu === true || String(st.teamDashInMenu) === 'true';
  const go = async () => { setMsg(''); localStorage.setItem('sankalp2-test-mail', mail); const r = await call<{ sentTo: string }>({ action: 'dashTest', teamId: tid.trim().toUpperCase(), email: mail.trim() }); if (r) setMsg(`Test code emailed to ${r.sentTo}. Log in at ${location.origin}/team with Team ID ${tid.trim().toUpperCase()} (or that email) and the code — valid 24 hours.`); };
  return (
    <div className="rounded-2xl border-2 border-ink bg-snow p-5 shadow-[0_4px_0_#0B1D30]">
      <p className="font-display text-lg font-semibold">Test the team dashboard first</p>
      <p className="mt-1 text-xs text-slate-500">Get a test access code for any team, sent to any email you type (for example your own). You see exactly what the team leader will see. Nothing is sent to the team. The test code works for 24 hours.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input className={inp + ' !w-48'} list="dash-teams" placeholder="Team ID" value={tid} onChange={(e) => setTid(e.target.value)} />
        <datalist id="dash-teams">{teams.map((t) => <option key={t.teamId} value={t.teamId}>{t.team}</option>)}</datalist>
        <input className={inp + ' !w-64'} type="email" placeholder="Send the test code to (email)" value={mail} onChange={(e) => setMail(e.target.value)} />
        <button onClick={go} disabled={!tid || !/@/.test(mail)} className="btn-primary !py-2 disabled:opacity-40"><Mail size={14} /> Email a test code</button>
        <a href="/team" target="_blank" rel="noreferrer" className="btn-ghost !py-2">Open /team ↗</a>
      </div>
      {msg && <p className="mt-2 text-xs text-brand-lime">{msg}</p>}
      <DashUntil cfg={cfg} saveSettings={saveSettings} />
      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-black/10 pt-3 text-sm">
        <span>“Team dashboard” in the website menu: <b className={inMenu ? 'text-green-700' : 'text-amber-600'}>{inMenu ? 'SHOWN' : 'hidden'}</b></span>
        <button onClick={() => { if (inMenu || confirm('Show “Team dashboard” in the website menu now? Do this only after you have tested it.')) saveSettings({ ...st, teamDashInMenu: !inMenu }); }} className="btn-ghost !px-3 !py-1.5 text-xs">{inMenu ? 'Hide from menu' : 'Finalised — show in menu'}</button>
      </div>
    </div>
  );
}

function ProgressTab({ call, saveKey, cfg, saveSettings }: { call: Call; saveKey: SaveKey; cfg: Cfg; saveSettings: (s: Record<string, unknown>) => Promise<void> }) {
  const [cps, setCps] = useState<CP[]>([]); const [defs, setDefs] = useState<CP[] | null>(null); const [savedCps, setSavedCps] = useState(false); const [teams, setTeams] = useState<PTeam[]>([]); const [note, setNote] = useState('');
  const [rows, setRows] = useState<PRow[]>([]); const [open, setOpen] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { setBusy(true); const r = await call<{ checkpoints: CP[]; defaults?: CP[]; saved?: boolean; teams: typeof teams; rows: PRow[] }>({ action: 'listProgress' }); if (r) { setCps(r.checkpoints); setDefs(r.defaults ?? null); setSavedCps(!!r.saved); setTeams(r.teams); setRows(r.rows); } setBusy(false); }, [call]);
  useEffect(() => { load(); }, [load]);
  const get = (t: string, c: string) => rows.find((x) => x.teamId === t && x.checkpoint === c);
  const setCp = (i: number, p: Partial<CP>) => setCps((l) => l.map((c, k) => (k === i ? { ...c, ...p } : c)));
  const sendCodes = async (ids?: string[]) => {
    if (!confirm(ids ? `Email a NEW access code to the leader of ${ids[0]}? The old code stops working.` : 'Email an access code to every shortlisted team leader who does not have one yet?')) return;
    const r = await call<{ sent: number; failed: number; quotaLeft: number }>({ action: 'sendDashCodes', teamIds: ids });
    if (r) { setNote(`Codes emailed: ${r.sent}${r.failed ? ` · failed: ${r.failed}` : ''} · emails left today: ${r.quotaLeft}`); load(); }
  };
  const recheck = async (teamId?: string) => { setNote('Checking GitHub…'); const r = await call<{ results: Record<string, GH> }>({ action: 'reverifyRepos', teamId }); if (r) { setNote(`Checked ${Object.keys(r.results).length} repositories.`); load(); } };
  const override = async (t: PTeam) => {
    const cur = (cfg.finalOverride as string[]) ?? [];
    if (!t.override && !confirm(`Open final marks for ${t.teamId} without a verified repository? Use only for a genuine problem (e.g. GitHub down).`)) return;
    if (await saveKey('finalOverride', t.override ? cur.filter((x) => x !== t.teamId) : [...cur, t.teamId])) load();
  };
  const verified = teams.filter((t) => t.github?.status === 'verified' || t.override).length;
  return (
    <div className="space-y-6">
      <DashTest call={call} cfg={cfg} saveSettings={saveSettings} teams={teams.length ? teams : []} />
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <p className="font-display text-lg font-semibold">Dashboard access and GitHub check</p>
        <p className="mt-1 text-xs text-slate-400">Only the team leader logs in, with the Team ID and a 6-digit code. Codes are NOT sent with the result email: send them here when the dashboard is ready (after testing it above). If a leader loses the code, use “Resend code” (a new code replaces the old one). The final round opens for a team only when its GitHub repository is verified: public, and with code pushed after the hackathon started.</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button onClick={() => sendCodes()} className="btn-primary !py-2">Send codes to leaders without one</button>
          <button onClick={() => recheck()} className="btn-ghost !py-2"><RefreshCw size={14} /> Re-check all GitHub links</button>
          <span className="text-sm">Final round ready: <b>{verified}/{teams.length}</b> teams</span>
          {note && <span className="text-xs text-brand-lime">{note}</span>}
        </div>
      </div>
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
          {defs && savedCps && <button onClick={() => { setCps(defs); setMsg('Default times of the current schedule loaded. Check them, then press Save checkpoints.'); }} className="btn-ghost !py-2" title="Round 2A 6 PM, Round 2B 11:30 PM, code freeze 2 PM">Load times of the current schedule</button>}
          {msg && <span className="self-center text-sm text-brand-lime">{msg}</span>}
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="bg-white/5 text-xs uppercase tracking-wider text-slate-400"><tr><th className="px-3 py-3">Team</th><th className="px-3 py-3">Access</th>{cps.map((c) => <th key={c.id} className="px-3 py-3">{c.final ? 'GitHub' : c.title.split(' (')[0]}</th>)}<th className="px-3 py-3">Check</th></tr></thead>
          <tbody className="divide-y divide-white/5">
            {teams.map((t) => (
              <>
                <tr key={t.teamId} className="cursor-pointer hover:bg-white/[0.03]" onClick={() => setOpen(open === t.teamId ? '' : t.teamId)}>
                  <td className="px-3 py-2"><b>{t.team}</b><div className="font-mono text-xs text-slate-400">{t.teamId}{t.event?.id ? ` · ${t.event.id}` : ''}</div>{t.event?.title && <div className="max-w-[220px] truncate text-xs text-slate-500" title={t.event.title}>{t.event.title}</div>}</td>
                  <td className="px-3 py-2 text-xs" onClick={(e) => e.stopPropagation()}><div className="max-w-[180px] truncate" title={t.leader}>{t.leader}</div><button onClick={() => sendCodes([t.teamId])} className="text-brand-cyan underline">{t.hasCode ? 'Resend code' : 'Send code'}</button></td>
                  {cps.map((c) => { const g = get(t.teamId, c.id); return <td key={c.id} className="px-3 py-2 text-xs">{!g ? <span className="text-slate-600">—</span> : c.final ? <a href={String(g.data.github)} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="text-brand-cyan underline">repo</a> : <span className="text-brand-lime">✓ {g.data.percent}%</span>}</td>; })}
                  <td className="px-3 py-2 text-xs" onClick={(e) => e.stopPropagation()}>
                    <span className={`rounded px-1.5 py-0.5 font-semibold ${ghTone(t.override ? 'verified' : t.github?.status)}`} title={t.github?.message}>{t.override ? 'override' : t.github?.status ?? 'none'}</span>
                    {t.github?.afterFreeze && <span className="ml-1 rounded bg-red-100 px-1.5 py-0.5 font-semibold text-red-700" title={t.github.pushedAt}>push after freeze</span>}
                    <div className="mt-1 flex gap-2"><button onClick={() => recheck(t.teamId)} className="text-brand-cyan underline">re-check</button><button onClick={() => override(t)} className="text-slate-500 underline">{t.override ? 'remove override' : 'override'}</button></div>
                  </td>
                </tr>
                {open === t.teamId && (
                  <tr key={t.teamId + '-d'}><td colSpan={cps.length + 3} className="bg-white/[0.02] px-4 py-3 text-xs text-slate-300">
                    {cps.map((c) => { const g = get(t.teamId, c.id); return g ? <p key={c.id} className="mb-2"><b className="text-white">{c.title}:</b> {Object.entries(g.data).filter(([, v]) => v !== '').map(([k, v]) => `${k}: ${v}`).join(' · ')}</p> : null; })}
                  </td></tr>
                )}
              </>
            ))}
            {!teams.length && <tr><td colSpan={cps.length + 3} className="px-3 py-10 text-center text-slate-400">No shortlisted teams yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">Team dashboard for shortlisted teams: <a href="/team" target="_blank" className="text-brand-cyan">{location.origin}/team</a></p>
    </div>
  );
}

/* ------------------------------------------------------ Team & faculty */
type M = { name: string; role: string; dept?: string; photo?: string; linkedin?: string; website?: string; bio?: string; roll?: string; phone?: string; showPhone?: boolean; func?: string; email?: string; location?: string; rounds?: string; [custom: `x_${string}`]: string | undefined };
type G = TeamGroup & { members: M[] };
type F = { name: string; designation: string; dept: string };
const DEPTS = ['CSE', 'DE', 'IECT', 'ECE', 'ME', 'EEE', 'CHEM', 'CIVIL', 'MBA'];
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
  if (/MBA|MANAGEMENT|BUSINESS/.test(u)) return 'MBA';
  return raw.trim();
};

/** Round 1 mentor limits: how many teams each faculty member can take (blank = default), or switch someone off. */
function MentorCaps({ cfg, call, saveKey, faculty }: { cfg: Cfg; call: Call; saveKey: SaveKey; faculty: F[] }) {
  const def = Number((cfg.settings as Record<string, unknown> | undefined)?.mentorCap) > 0 ? Number((cfg.settings as Record<string, unknown>).mentorCap) : 2;
  const [caps, setCaps] = useState<Record<string, number | ''>>(() => ({ ...((cfg.mentorCaps as Record<string, number>) ?? {}) }));
  const [load, setLoad] = useState<Record<string, string[]>>({});
  const [d, setD] = useState('All'); const [q, setQ] = useState(''); const [onlyUsed, setOnlyUsed] = useState(false); const [msg, setMsg] = useState('');
  useEffect(() => { call<{ rows: Row[] }>({ action: 'listRegs' }).then((r) => { if (!r) return; const m: Record<string, string[]> = {}; r.rows.forEach((x) => { const k = String(x['Mentor'] || ''); if (k) (m[k] = m[k] || []).push(`${x['Team ID']} · ${x['Team name']}`); }); setLoad(m); }); }, [call]);
  const capOf = (n: string) => (caps[n] === undefined || caps[n] === '' ? def : Number(caps[n]));
  const list = faculty.filter((f) => (d === 'All' || f.dept === d) && f.name.toLowerCase().includes(q.toLowerCase()) && (!onlyUsed || load[f.name]?.length));
  const totalUsed = Object.values(load).reduce((a, x) => a + x.length, 0);
  const save = async () => { const clean: Record<string, number> = {}; Object.entries(caps).forEach(([k, v]) => { if (v !== '' && v !== undefined && Number(v) !== def) clean[k] = Number(v); }); if (await saveKey('mentorCaps', clean)) setMsg('Mentor limits saved.'); };
  return (
    <div className="mt-5">
      <p className="max-w-3xl text-sm text-slate-400">Every faculty member can be chosen as a Round 1 mentor. Default limit: <b className="text-white">{def} teams</b> (change it in Settings → Round 1 mentors). Here you can give someone a different limit, or set <b className="text-white">0</b> to hide them. To move a team to another mentor, use the Mentor column in Registrations. Teams with a mentor: <b className="text-white">{totalUsed}</b>.</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <select value={d} onChange={(e) => setD(e.target.value)} className={inp + ' max-w-[12rem] bg-navy-900'}><option value="All">All departments</option>{DEPTS.map((x) => <option key={x}>{x}</option>)}</select>
        <input className={inp + ' max-w-xs'} placeholder="Search faculty…" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyUsed} onChange={(e) => setOnlyUsed(e.target.checked)} /> Only mentors with teams</label>
      </div>
      <div className="mt-4 max-h-[60vh] overflow-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-wider text-slate-400"><tr>{['Faculty', 'Dept', 'Teams', 'Limit', 'Available', 'Assigned teams'].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-white/5">
            {list.map((f) => {
              const used = load[f.name]?.length ?? 0; const cap = capOf(f.name);
              return (
                <tr key={f.name + f.dept} className={used >= cap && cap > 0 ? 'bg-amber-300/[0.07]' : cap <= 0 ? 'opacity-60' : ''}>
                  <td className="px-3 py-1.5 font-semibold">{f.name}</td><td className="px-3 py-1.5 text-xs">{f.dept}</td>
                  <td className="px-3 py-1.5 font-mono">{used}{used >= cap && cap > 0 ? <span className="ml-1 text-[10px] text-amber-300">FULL</span> : null}</td>
                  <td className="px-3 py-1.5"><input type="number" min={0} max={10} placeholder={String(def)} value={caps[f.name] ?? ''} onChange={(e) => setCaps({ ...caps, [f.name]: e.target.value === '' ? '' : Number(e.target.value) })} className="w-16 rounded-lg border border-white/15 bg-navy-900 px-2 py-1 text-xs" /></td>
                  <td className="px-3 py-1.5"><input type="checkbox" checked={cap > 0} onChange={(e) => setCaps({ ...caps, [f.name]: e.target.checked ? '' : 0 })} /></td>
                  <td className="px-3 py-1.5 text-xs text-slate-500">{(load[f.name] ?? []).join(' | ')}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex items-center gap-3"><button onClick={save} className="btn-primary !py-2"><Save size={14} /> Save mentor limits</button>{msg && <span className="text-sm text-brand-lime">{msg}</span>}</div>
    </div>
  );
}

/** Judges or mentors: flat list with photo upload. */
function PeopleEditor({ kind, list, setList, call, onSave }: { kind: 'judge' | 'mentor'; list: M[]; setList: (f: (l: M[]) => M[]) => void; call: Call; onSave: () => void }) {
  const [up, setUp] = useState('');
  const set = (i: number, patch: Partial<M>) => setList((l) => l.map((m, k) => (k === i ? { ...m, ...patch } : m)));
  const move = (i: number, d: number) => setList((l) => { const ms = [...l]; const t = i + d; if (t < 0 || t >= ms.length) return l; [ms[i], ms[t]] = [ms[t], ms[i]]; return ms; });
  const photo = async (i: number, f?: File) => { if (!f) return; setUp(String(i)); const r = await call<{ url: string }>({ action: 'uploadImage', name: f.name, type: f.type, data: await fileToBase64(f) }); if (r) set(i, { photo: r.url }); setUp(''); };
  return (
    <div className="mt-5">
      <p className="max-w-3xl text-sm text-slate-400">{kind === 'judge'
        ? 'Judges evaluate Round 1 (online screening) and Round 2C Grand Finale. Write which rounds each judge covers in “Rounds”, e.g. “Round 1 screening · Grand Finale”. To let a judge enter marks, pick them in the Jury tab and create a login.'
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
              <input className={inp} placeholder={kind === 'judge' ? 'Rounds (e.g. Round 1 screening · Grand Finale)' : 'Availability (e.g. Full 24 hours)'} value={m.rounds ?? ''} onChange={(e) => set(i, { rounds: e.target.value })} />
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

/** One editor input for a member field (built-in or added by the admin). */
function FieldInput({ f, m, stud, set }: { f: MField; m: M; stud: boolean; set: (p: Partial<M>) => void }) {
  const v = String((m as Record<string, unknown>)[f.key] ?? '');
  const put = (x: string) => set({ [f.key]: x } as Partial<M>);
  if (f.key === 'dept' && stud) return <select className={inp} value={v} onChange={(e) => put(e.target.value)}><option value="">Department…</option>{DEPTS.map((d) => <option key={d}>{d}</option>)}</select>;
  if (f.key === 'func') return <input className={inp} list="func-list" placeholder="Functionality (e.g. Registration and Help Desk)" value={v} onChange={(e) => put(e.target.value)} />;
  if (f.key === 'roll') return <input className={inp} placeholder="Roll number" value={v} onChange={(e) => put(e.target.value.toUpperCase())} />;
  if (f.key === 'phone' && stud) return <>
    <input className={inp} inputMode="tel" placeholder="Contact number" value={v} onChange={(e) => put(e.target.value)} />
    <label className="flex items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={!!m.showPhone} onChange={(e) => set({ showPhone: e.target.checked })} /> Show number on website (only with the student’s consent)</label>
  </>;
  if (f.type === 'long') return <textarea className={inp + ' sm:col-span-2'} rows={2} placeholder={f.label + ' (optional)'} value={v} onChange={(e) => put(e.target.value)} />;
  return <input className={inp} type={f.type === 'email' ? 'email' : f.type === 'phone' ? 'tel' : 'text'} placeholder={f.label + (f.key.startsWith('x_') ? '' : ' (optional)')} value={v} onChange={(e) => put(e.target.value)} />;
}

function TeamTab({ cfg, saveKey, call }: { cfg: Cfg; saveKey: SaveKey; call: Call }) {
  const [part, setPart] = useState<'team' | 'levels' | 'fields' | 'judges' | 'mentors' | 'r1mentors' | 'faculty' | 'contacts'>('team');
  const [groups, setGroups] = useState<G[]>(() => mergeTeam(DEF.team as TeamGroup[], cfg.team, true) as G[]);
  const [judges, setJudges] = useState<M[]>(() => JSON.parse(JSON.stringify((cfg.judges as M[]) ?? DEF.judges)));
  const [mentors, setMentors] = useState<M[]>(() => JSON.parse(JSON.stringify((cfg.mentors as M[]) ?? DEF.mentors)));
  const [gi, setGi] = useState(() => Math.max(0, mergeTeam(DEF.team as TeamGroup[], cfg.team, true).findIndex((x) => !x.removed)));
  const [fac, setFac] = useState<F[]>(() => (Array.isArray(cfg.faculty) ? mergeFaculty(DEF.faculty as F[], cfg.faculty as F[]) : (DEF.faculty as F[])) as F[]);
  const [contacts, setContacts] = useState<{ name: string; role: string; phone: string }[]>(() => (cfg.contacts as never) ?? (DEF.contacts as never));
  const [fd, setFd] = useState('All'); const [paste, setPaste] = useState(''); const [msg, setMsg] = useState(''); const [up, setUp] = useState('');
  const g = groups[gi];
  const stud = !!g && isStudentLevel(g);
  const mf = useMemo(() => normFields(cfg.memberFields, cfg.studentShow as Record<string, boolean>), [cfg.memberFields, cfg.studentShow]);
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
        {([['team', 'Organising committee (with photos)'], ['levels', 'Levels (add / remove)'], ['fields', 'Fields (add / remove)'], ['judges', `Judges (${judges.length})`], ['r1mentors', 'Round 1 mentor limits'], ['faculty', `Faculty list (${fac.length})`], ['contacts', 'Query contacts']] as const).map(([k, l]) => (
          <button key={k} onClick={() => { setPart(k); setMsg(''); }} className={`rounded-full px-4 py-2 text-sm ${part === k ? 'bg-ink text-snow' : 'border border-white/15 text-slate-300'}`}>{l}</button>
        ))}
      </div>
      {msg && <p className="mt-3 text-sm text-brand-cyan">{msg}</p>}

      {part === 'levels' && <LevelsPanel groups={groups} setGroups={setGroups as never} save={async () => { if (await saveKey('team', groups)) setMsg('Levels saved. The website and the Team tab of the sheet now use them.'); }} />}
      {part === 'fields' && <FieldsPanel cfg={cfg} saveKey={saveKey} groups={groups} setGroups={setGroups} />}
      {part === 'team' && g && (
        <div className="mt-5">
          <div className="flex flex-wrap gap-2">{groups.map((x, j) => !x.removed && <button key={x.id} onClick={() => setGi(j)} className={`rounded-xl px-3 py-2 text-xs ${gi === j ? 'bg-brand-yellow text-ink' : 'border border-white/15 text-slate-300'}`}>{x.short || x.title} · {x.id === 'associates' ? fac.length : x.members.length}</button>)}
            <button onClick={() => setPart('levels')} className="rounded-xl border border-dashed border-white/25 px-3 py-2 text-xs text-slate-300"><Plus size={12} className="inline" /> Add / remove levels</button></div>
          <p className="mt-2 text-xs text-slate-400">People are also kept in the <b>Team</b> tab of the Google Sheet. You can add or edit rows there; the website shows them within about 2 minutes. Saving here rewrites that tab, so if you edited the sheet, reload this page first.</p>
          {g.id === 'associates' ? (
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <p className="font-display text-lg font-semibold">Faculty Associates · {fac.length}</p>
              <p className="mt-1 text-sm text-slate-400">This level shows every faculty member with name and designation only, grouped by department. Edit them in <b>Faculty list</b> here, or in the <b>Faculty associates</b> tab of the Google Sheet (Department · Name · Designation). Both show the same list.</p>
              <button onClick={() => setPart('faculty')} className="btn-primary mt-4 !py-2">Open Faculty list</button>
            </div>
          ) : <>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <input className={inp} value={g.title} onChange={(e) => setGroups((gs) => gs.map((x, j) => (j === gi ? { ...x, title: e.target.value, short: e.target.value } : x)))} placeholder="Level name" />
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
                  {stud
                    ? <input className={inp + ' !bg-white/[0.06]'} value={roleOf(g)} readOnly title="Role is fixed for this level (change it in Levels)" aria-label="Role" />
                    : <input className={inp} placeholder="Role" value={m.role} onChange={(e) => setMember(i, { role: e.target.value })} />}
                  {BUILTIN[stud ? 'students' : 'faculty'].filter((f) => mf[stud ? 'students' : 'faculty'][f.key]?.use !== false).map((f) => (
                    <FieldInput key={f.key} f={f} m={m} stud={stud} set={(p) => setMember(i, p)} />
                  ))}
                  {mf.custom.filter((f) => f.tier === 'all' || f.tier === (stud ? 'students' : 'faculty')).map((f) => (
                    <FieldInput key={f.key} f={f} m={m} stud={stud} set={(p) => setMember(i, p)} />
                  ))}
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
            <button onClick={() => setGroups((gs) => gs.map((x, j) => (j === gi ? { ...x, members: [...x.members, { name: '', role: isStudentLevel(x) ? roleOf(x) : '' }] } : x)))} className="btn-ghost !py-2"><Plus size={14} /> Add person</button>
            <datalist id="func-list">{((cfg.functionalities as string[]) ?? (DEF.functionalities as string[])).map((f) => <option key={f} value={f} />)}</datalist>
            <button onClick={async () => { if (await saveKey('team', groups)) setMsg('Team saved. It shows on the website on the next page load.'); }} className="btn-primary !py-2"><Save size={14} /> Save team</button>
          </div>
          </>}
        </div>
      )}

      {part === 'judges' && <PeopleEditor kind="judge" list={judges} setList={setJudges} call={call} onSave={async () => { if (await saveKey('judges', judges.filter((m) => m.name.trim()))) setMsg('Judges saved. They show on the website on the next page load.'); }} />}
      {part === 'mentors' && <PeopleEditor kind="mentor" list={mentors} setList={setMentors} call={call} onSave={async () => { if (await saveKey('mentors', mentors.filter((m) => m.name.trim()))) setMsg('Mentors saved. They show on the website on the next page load.'); }} />}

      {part === 'r1mentors' && <MentorCaps cfg={cfg} call={call} saveKey={saveKey} faculty={fac} />}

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
              <button onClick={async () => { if (await saveKey('faculty', fac.filter((f) => f.name.trim()))) setMsg('Faculty list saved. It is also in the “Faculty associates” tab of the Google Sheet.'); }} className="btn-primary !py-2"><Save size={14} /> Save faculty list</button>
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
  { id: 'overview', l: 'Dashboard', i: LayoutDashboard }, { id: 'regs', l: 'Registrations', i: Users }, { id: 'requests', l: 'Change requests', i: Repeat2 }, { id: 'payments', l: 'Payments', i: Wallet }, { id: 'jury', l: 'Jury', i: Gavel }, { id: 'evaluation', l: 'Evaluation', i: ListChecks }, { id: 'dayproblems', l: 'Event problems', i: Target }, { id: 'progress', l: 'Progress', i: Activity }, { id: 'team', l: 'Team & faculty', i: UserCog }, { id: 'helpdesk', l: 'Help desk', i: Headset }, { id: 'consent', l: 'Consent forms', i: FileSignature }, { id: 'crew', l: 'Crew & duties', i: ClipboardList }, { id: 'venues', l: 'Venues & faculty', i: Building2 }, { id: 'certs', l: 'Certificates', i: Award }, { id: 'emails', l: 'Emails', i: Mail }, { id: 'settings', l: 'Settings', i: Settings },
  { id: 'updates', l: 'Announcements', i: Megaphone }, { id: 'content', l: 'Content', i: FileJson },
] as const;

export default function Admin() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN) ?? '');
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('overview');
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
            {tab === 'overview' && <OverviewTab call={call} onGo={(t) => setTab(t as (typeof TABS)[number]['id'])} />}
            {tab === 'consent' && <ConsentTab call={call} cfg={cfg} saveKey={saveKey} saveSettings={saveSettings} />}
            {tab === 'crew' && <CrewTab call={call} cfg={cfg} saveKey={saveKey} saveSettings={saveSettings} />}
            {tab === 'venues' && <VenuesTab call={call} cfg={cfg} saveKey={saveKey} saveSettings={saveSettings} />}
            {tab === 'certs' && <CertTab call={call} saveKey={saveKey} />}
            {tab === 'regs' && <Registrations call={call} cfg={cfg} saveSettings={saveSettings} saveKey={saveKey} />}
            {tab === 'emails' && <div className="space-y-5"><GreetMail call={call} /><EmailsTab call={call} saveKey={saveKey} /></div>}
            {tab === 'requests' && <RequestsTab call={call} cfg={cfg} saveSettings={saveSettings} />}
            {tab === 'payments' && <PaymentsTab call={call} cfg={cfg} saveSettings={saveSettings} saveKey={saveKey} />}
            {tab === 'jury' && <JuryTab call={call} cfg={cfg} saveKey={saveKey} />}
            {tab === 'evaluation' && <EvaluationTab call={call} cfg={cfg} saveKey={saveKey} />}
            {tab === 'dayproblems' && <EventProblemsTab call={call} cfg={cfg} saveKey={saveKey} saveSettings={saveSettings} />}
            {tab === 'progress' && <ProgressTab call={call} saveKey={saveKey} cfg={cfg} saveSettings={saveSettings} />}
            {tab === 'team' && <TeamTab cfg={cfg} saveKey={saveKey} call={call} />}
            {tab === 'helpdesk' && <HelpDeskTab cfg={cfg} saveKey={saveKey} call={call} />}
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

/** Settings: extra UPI accounts for the payment page (name exactly as UPI apps show it, and the UPI ID). */
function AccountsEdit({ value, onChange }: { value: unknown; onChange: (v: { payee: string; upiId: string; label: string; qr?: string; asIs?: boolean }[]) => void }) {
  const list = (Array.isArray(value) ? value : []) as { payee: string; upiId: string; label: string; qr?: string; asIs?: boolean }[];
  const [msg, setMsg] = useState('');
  const put = (i: number, p: Partial<{ payee: string; upiId: string; label: string; qr?: string; asIs?: boolean }>) => onChange(list.map((a, j) => (j === i ? { ...a, ...p } : a)));
  const fromImage = async (i: number, f: File | undefined) => {
    if (!f) return; setMsg('Reading the QR code…');
    const t = await readQr(f);
    if (!t || !/^upi:\/\//i.test(t)) { setMsg('No UPI QR code found in that image. Type the name and UPI ID instead.'); return; }
    const merchant = /[?&](mc|tr|tid|mode|purpose)=/i.test(t) || /razorpay|rzp/i.test(t);
    put(i, { upiId: upiId(t), payee: upiName(t) || list[i].payee, qr: t, asIs: merchant || !!list[i].asIs }); setMsg(`Read: ${upiName(t) || '(no name in QR)'} · ${upiId(t)}.${merchant ? ' This looks like a merchant QR (for example Razorpay), so it is kept exactly as it is and payers type the amount themselves.' : ''} Check it, then Save settings.`);
  };
  const box = 'w-full rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-sm text-white focus:border-brand-cyan/70 focus:outline-none';
  const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
  return (
    <div className="mt-1 space-y-2" onClick={(e) => e.preventDefault()}>
      {list.map((a, i) => { const bad = a.upiId && !/^[\w.\-]{2,}@[\w.\-]{2,}$/.test(a.upiId.trim()); return (
        <div key={i} className="rounded-lg border border-white/10 p-2">
          <p className="mb-1 text-[11px] text-slate-400">QR {i + 2}</p>
          <div className="grid gap-2 sm:grid-cols-[110px_1fr_1fr_auto]">
            <input className={box} placeholder="Label, e.g. Paytm" value={a.label || ''} onChange={(e) => put(i, { label: e.target.value })} onClick={stop} />
            <input className={box} placeholder="Name as UPI apps show it" value={a.payee} onChange={(e) => put(i, { payee: e.target.value })} onClick={stop} />
            <input className={box + ' font-mono'} placeholder="UPI ID, e.g. name@paytm" value={a.upiId} onChange={(e) => put(i, { upiId: e.target.value.trim() })} onClick={stop} />
            <button type="button" onClick={(e) => { stop(e); onChange(list.filter((_, j) => j !== i)); }} className="rounded-lg border border-red-400/40 px-2 text-xs text-red-300">Remove</button>
          </div>
          <span className="mt-1.5 inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 px-2 py-1 text-[11px] text-slate-300" onClick={(e) => { stop(e); (e.currentTarget.querySelector('input') as HTMLInputElement | null)?.click(); }}>
            Fill from a QR image (screenshot of the PhonePe / Paytm QR)
            <input type="file" accept="image/*" className="hidden" onClick={stop} onChange={(e) => fromImage(i, e.target.files?.[0])} />
          </span>
          {a.qr && <label className="ml-2 mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-slate-300" onClick={stop}><input type="checkbox" checked={!!a.asIs} onChange={(e) => put(i, { asIs: e.target.checked })} /> Use the QR exactly as it is (Razorpay / merchant QR — payers type the amount)</label>}
          {bad && !a.asIs && <p className="mt-1 text-[11px] text-amber-300">This does not look like a UPI ID; it will not be shown.</p>}
        </div>
      ); })}
      <button type="button" onClick={(e) => { stop(e); onChange([...list, { payee: '', upiId: '', label: '' }]); }} className="rounded-lg border border-white/20 px-3 py-1.5 text-xs text-white">+ Add another QR code</button>
      {msg && <p className="text-[11px] text-sky-300">{msg}</p>}
      <p className="text-[11px] text-slate-500">Press Save settings after adding or changing accounts.</p>
    </div>
  );
}

/** Settings: which teams the help desk may ask contact changes for. */
function ScopeEdit({ value, onChange }: { value: unknown; onChange: (v: Record<string, boolean>) => void }) {
  const v = (value && typeof value === 'object' ? value : {}) as Record<string, boolean>;
  return (
    <div className="mt-1 flex flex-wrap gap-3 text-sm" onClick={(e) => e.preventDefault()}>
      {([['paid', 'Paid teams'], ['shortlisted', 'Shortlisted teams'], ['waitlisted', 'Waitlisted teams']] as const).map(([k, l]) => (
        <span key={k} className="inline-flex cursor-pointer items-center gap-1.5" onClick={(e) => { e.stopPropagation(); onChange({ ...v, [k]: !(v[k] === true || String(v[k]) === 'true') }); }}>
          <input type="checkbox" readOnly checked={v[k] === true || String(v[k]) === 'true'} /> {l}
        </span>
      ))}
    </div>
  );
}
