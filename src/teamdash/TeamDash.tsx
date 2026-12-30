import { AlertTriangle, Bell, CheckCircle2, Clock, Github, Loader2, Lock, LogOut, Rocket, Save, Search, Target, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { EVENT } from '../config/event';
import { api } from '../lib/api';

type CP = { id: string; title: string; opensAt: string; dueAt: string; final?: boolean };
type Upd = { data: Record<string, string | number>; updated: string };
type GH = { status?: string; message?: string; pushedAt?: string; afterFreeze?: boolean; repo?: string };
export type DayProblem = { id: string; track?: string; title?: string; theme?: string; summary?: string; problem?: string; expected?: string[] | string; at?: string; by?: string };
type Day = { revealAt: string; endsAt: string; showAt?: string; preview?: boolean; minutes: number; revealed: boolean; open: boolean; chosen: DayProblem | null; problems: DayProblem[] | null; count: number };
type Alert = { id: string; at: string; text: string; level: 'info' | 'urgent' };
type Data = { now: string; test?: boolean; team: { teamId: string; name: string; problemId: string; members: string[] }; checkpoints: CP[]; updates: Record<string, Upd>; github?: GH; finalOpen?: boolean; day?: Day; alerts?: Alert[] };
const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const KEY = 'sankalp2-team';
const fmt = (iso: string) => new Date(iso).toLocaleString('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });

function Login({ onIn }: { onIn: (t: string) => void }) {
  const [code, setCode] = useState(''); const [id, setId] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const v = id.trim(); const r = await api<{ token: string }>({ action: 'teamLogin', ...(v.includes('@') ? { email: v } : { teamId: v }), code: code.trim() }); if (!r.ok) throw new Error(r.error); sessionStorage.setItem(KEY, r.token); onIn(r.token); }
    catch (x) { setErr(x instanceof Error ? x.message : 'Login failed'); } finally { setBusy(false); }
  };
  return (
    <div className="grid min-h-screen place-items-center bg-paper p-5">
      <form onSubmit={go} className="w-full max-w-sm rounded-3xl border border-white/10 bg-navy-900/80 p-8 backdrop-blur">
        <span className="mx-auto block w-max rounded-xl bg-snow p-2"><img src={EVENT.logoSmall} alt="SANKALP 2.0" className="h-14 w-auto" /></span>
        <h1 className="mt-6 text-center font-pixel text-sm leading-relaxed text-brand-cyan">TEAM DASHBOARD</h1>
        <p className="mt-2 text-center text-xs text-slate-400">Team leader only. Enter your Team ID and the 6-digit access code emailed to the team leader. Event-day problem statements, checkpoints and alerts are shown here. Lost the code? Ask the organisers to resend it.</p>
        <input className={inp + ' mt-6 uppercase'} autoCapitalize="characters" placeholder="Team ID (e.g. SANKALP214)" value={id} onChange={(e) => setId(e.target.value)} aria-label="Team ID" />
        <input className={inp + ' mt-3 text-center font-mono text-lg tracking-[0.4em]'} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="••••••" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} aria-label="Access code" />
        {err && <p className="mt-4 text-sm text-red-300">{err}</p>}
        <button disabled={busy || code.length !== 6 || !id.trim()} className="btn-primary mt-6 w-full disabled:opacity-50">{busy && <Loader2 size={16} className="animate-spin" />} Enter</button>
        <a href="/" className="mt-4 block text-center text-xs text-slate-500 hover:text-white">← Back to website</a>
      </form>
    </div>
  );
}

const two = (n: number) => String(Math.max(0, Math.floor(n))).padStart(2, '0');
function Countdown({ to, now, big = false }: { to: string; now: number; big?: boolean }) {
  const ms = Math.max(0, Date.parse(to) - now); const h = ms / 3600000; const m = (ms % 3600000) / 60000; const sec = (ms % 60000) / 1000;
  return <span className={`font-mono font-bold tabular-nums ${big ? 'text-4xl' : 'text-lg'}`}>{h >= 1 ? `${two(h)}:` : ''}{two(m)}:{two(sec)}</span>;
}
const listOf = (x: DayProblem['expected']) => (Array.isArray(x) ? x : String(x ?? '').split(/\n+/)).map((v) => String(v).trim()).filter(Boolean);

/** Full text of one problem statement. */
export function ProblemDetail({ p }: { p: DayProblem }) {
  const ex = listOf(p.expected);
  return (
    <div className="space-y-3 text-sm text-slate-300">
      {p.summary && <p className="text-base text-white">{p.summary}</p>}
      {p.problem && <div><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Problem</p><p className="mt-1 whitespace-pre-line">{p.problem}</p></div>}
      {!!ex.length && <div><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Expected</p><ul className="mt-1 list-disc space-y-1 pl-5">{ex.map((e) => <li key={e}>{e}</li>)}</ul></div>}
    </div>
  );
}

/** Event-day problem statements: hidden until the reveal; then all problems for a limited time; one choice, locked. */
function EventProblem({ day, now, token, onPicked, test }: { day: Day; now: number; token: string; onPicked: () => void; test?: boolean }) {
  const [q, setQ] = useState(''); const [track, setTrack] = useState('All'); const [open, setOpen] = useState('');
  const [pick, setPick] = useState<DayProblem | null>(null); const [sure, setSure] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const revealed = day.revealed || (day.revealAt && now >= Date.parse(day.revealAt));
  const timeLeft = day.endsAt ? Date.parse(day.endsAt) - now : 0;
  if (day.chosen) return (
    <div className="rounded-2xl border-2 border-brand-lime/60 bg-brand-lime/[0.06] p-5">
      <p className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-lime"><Lock size={14} /> Your event-day problem · locked{day.chosen.at ? ` · chosen ${fmt(day.chosen.at)}` : ''}{day.chosen.by === 'Admin' ? ' · set by the organisers' : ''}</p>
      <p className="mt-2 font-mono text-xs text-slate-400">{day.chosen.id}{day.chosen.track ? ` · ${day.chosen.track}` : ''}{day.chosen.theme ? ` · ${day.chosen.theme}` : ''}</p>
      <p className="mt-1 font-display text-2xl font-bold">{day.chosen.title}</p>
      <div className="mt-4"><ProblemDetail p={day.chosen} /></div>
      <p className="mt-4 text-xs text-slate-500">The problem cannot be changed. Post your progress at each checkpoint below.</p>
    </div>
  );
  const preview = !revealed && !!day.problems; // read-only before choosing opens
  if (!revealed && !preview) return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-center">
      <Lock className="mx-auto text-slate-400" />
      <p className="mt-2 font-display text-lg font-semibold">Event-day problem statements are locked</p>
      <p className="mt-1 text-sm text-slate-400">They open here{day.revealAt ? <> on <b className="text-white">{fmt(day.revealAt)}</b></> : ' on the event day'}. You will see the problems of every department and can pick any one. You get <b className="text-white">{day.minutes} minutes</b> to choose; once confirmed, the choice is locked.</p>
      {day.revealAt && <p className="mt-3"><Countdown to={day.revealAt} now={now} /></p>}
    </div>
  );
  const list = (day.problems ?? []).filter((p) => (track === 'All' || p.track === track) && (!q || `${p.id} ${p.title} ${p.summary} ${p.theme} ${p.track}`.toLowerCase().includes(q.toLowerCase())));
  const tracks = ['All', ...new Set((day.problems ?? []).map((p) => p.track || '').filter(Boolean))];
  const closed = !preview && (!day.open || timeLeft <= 0);
  const confirm = async () => {
    if (!pick) return; setBusy(true); setErr('');
    const r = await api({ action: 'teamPickProblem', token, problemId: pick.id, confirm: true });
    setBusy(false); if (!r.ok) { setErr(r.error ?? 'Could not save'); return; }
    setPick(null); onPicked();
  };
  return (
    <div className="rounded-2xl border-2 border-brand-yellow/70 bg-brand-yellow/[0.07] p-5">
      <div className="flex flex-wrap items-center gap-3">
        <Target size={20} className="text-brand-yellow" />
        <p className="font-display text-xl font-bold">{preview ? 'Event-day problem statements' : 'Choose your event-day problem'}</p>
        {preview ? <span className="ml-auto flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1.5 text-white"><Clock size={16} /> Choosing opens in <Countdown to={day.revealAt} now={now} /></span> : (
        <span className={`ml-auto flex items-center gap-2 rounded-xl px-3 py-1.5 ${closed ? 'bg-red-400/15 text-red-300' : timeLeft < 5 * 60000 ? 'bg-red-400/15 text-red-200' : 'bg-white/10 text-white'}`}>
          <Clock size={16} /> {closed ? 'Time over' : <>Time left <Countdown to={day.endsAt} now={now} /></>}
        </span>)}
      </div>
      <p className="mt-2 text-sm text-slate-300">All {day.problems?.length ?? 0} problems, from every department, are shown here. Your team can pick <b className="text-white">any one</b>, whatever your branch. <b className="text-white">Strictly no change after you confirm</b>: the other problems disappear and your dashboard shows only your problem.</p>
      {preview && <p className="mt-2 rounded-xl border border-brand-cyan/40 bg-brand-cyan/10 px-3 py-2 text-sm text-slate-200">Read the problems now and discuss them with your team. <b className="text-white">Choosing opens on {fmt(day.revealAt)}</b> and you get <b className="text-white">{day.minutes} minutes</b> to pick one. The choice is final.</p>}
      {test && <p className="mt-2 rounded-lg bg-white/10 px-3 py-1.5 text-xs text-amber-200">Test access: a choice made here is not saved to the team’s record.</p>}
      {closed ? <p className="mt-4 rounded-xl border border-red-300/40 bg-red-400/10 p-3 text-sm text-red-200">The time to choose is over and your team has not chosen a problem. Please go to the help desk now; the organisers will assign one.</p> : (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            <label className="relative min-w-[200px] flex-1"><Search size={14} className="absolute left-3 top-2.5 text-slate-500" /><input className={inp + ' pl-8'} placeholder="Search problems" value={q} onChange={(e) => setQ(e.target.value)} /></label>
            <select className={inp + ' !w-auto'} value={track} onChange={(e) => setTrack(e.target.value)} aria-label="Department">{tracks.map((t) => <option key={t}>{t}</option>)}</select>
          </div>
          <div className="mt-4 space-y-2">
            {list.map((p) => (
              <div key={p.id} className="rounded-xl border border-white/10 bg-snow/[0.02]">
                <button onClick={() => setOpen(open === p.id ? '' : p.id)} className="flex w-full items-start gap-3 px-4 py-3 text-left">
                  <span className="mt-0.5 shrink-0 rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11px] font-bold">{p.id}</span>
                  <span className="min-w-0 flex-1"><span className="block font-semibold">{p.title}</span><span className="block text-xs text-slate-400">{p.track}{p.theme ? ` · ${p.theme}` : ''}</span></span>
                  <span className="shrink-0 text-xs text-brand-cyan">{open === p.id ? 'Hide' : 'Read'}</span>
                </button>
                {open === p.id && (
                  <div className="border-t border-white/10 px-4 py-3">
                    <ProblemDetail p={p} />
                    {preview ? <p className="mt-4 text-xs text-slate-400">The “Choose” button appears here on {fmt(day.revealAt)}.</p> : <button onClick={() => { setPick(p); setSure(false); setErr(''); }} className="btn-primary mt-4 !py-2"><Target size={14} /> Choose this problem</button>}
                  </div>
                )}
              </div>
            ))}
            {!list.length && <p className="py-6 text-center text-sm text-slate-400">{day.problems?.length ? 'No problem matches the search.' : 'The organisers have not added the problems yet. Refresh in a minute.'}</p>}
          </div>
        </>
      )}
      {pick && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl border-2 border-ink bg-snow p-6 text-ink shadow-[0_6px_0_#0B1D30]">
            <div className="flex items-start gap-2"><AlertTriangle className="mt-0.5 shrink-0 text-amber-600" /><p className="font-display text-lg font-bold">Confirm your problem statement</p><button onClick={() => setPick(null)} className="ml-auto" aria-label="Close"><X size={18} /></button></div>
            <p className="mt-3 font-mono text-xs">{pick.id} · {pick.track}</p>
            <p className="font-semibold">{pick.title}</p>
            <label className="mt-4 flex items-start gap-2 text-sm"><input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} className="mt-1 shrink-0" /><span>Our team has agreed on this problem. We understand that it is <b>final and cannot be changed</b>.</span></label>
            {err && <p className="mt-3 text-sm font-semibold text-red-600">{err}</p>}
            <div className="mt-5 flex gap-2"><button onClick={confirm} disabled={!sure || busy} className="btn-primary flex-1 disabled:opacity-50">{busy ? <Loader2 size={16} className="animate-spin" /> : <Lock size={16} />} Confirm and lock</button><button onClick={() => setPick(null)} className="btn-ghost">Cancel</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Alerts from the organisers plus reminders worked out here (selection time, checkpoint deadlines, GitHub). */
function Alerts({ data, now }: { data: Data; now: number }) {
  const auto: { text: string; urgent: boolean }[] = [];
  const d = data.day;
  if (d && !d.chosen && d.open && d.endsAt) { const m = Math.ceil((Date.parse(d.endsAt) - now) / 60000); if (m > 0) auto.push({ text: `Choose your problem statement: ${m} minute${m === 1 ? '' : 's'} left. The choice is final.`, urgent: m <= 10 }); }
  if (d && !d.chosen && d.revealed && !d.open) auto.push({ text: 'No problem chosen and the time is over. Go to the help desk now.', urgent: true });
  data.checkpoints.forEach((c) => { const due = Date.parse(c.dueAt), op = Date.parse(c.opensAt); if (now >= op && now <= due && !data.updates[c.id]) { const m = Math.ceil((due - now) / 60000); if (m <= 60) auto.push({ text: `${c.title}: due in ${m} min. Post your update.`, urgent: m <= 15 }); } });
  const fin = data.checkpoints.find((c) => c.final);
  if (fin && now >= Date.parse(fin.opensAt) && data.github?.status && data.github.status !== 'verified') auto.push({ text: 'GitHub repository not verified yet. Keep it public and push your code, then submit again.', urgent: true });
  const list = [...auto.map((a, i) => ({ id: 'auto' + i, text: a.text, level: a.urgent ? 'urgent' : 'info', at: '' })), ...(data.alerts ?? [])];
  if (!list.length) return null;
  return (
    <div className="space-y-2">
      {list.map((a) => (
        <div key={a.id} className={`flex items-start gap-2 rounded-xl border px-4 py-2.5 text-sm ${a.level === 'urgent' ? 'border-red-300/50 bg-red-400/10 text-red-200' : 'border-brand-cyan/40 bg-brand-cyan/10 text-slate-200'}`}>
          {a.level === 'urgent' ? <AlertTriangle size={16} className="mt-0.5 shrink-0" /> : <Bell size={16} className="mt-0.5 shrink-0" />}
          <span className="flex-1">{a.text}</span>{a.at && <span className="shrink-0 text-xs opacity-70">{fmt(a.at)}</span>}
        </div>
      ))}
    </div>
  );
}

function GitHubStatus({ g }: { g?: GH }) {
  if (!g || !g.status) return null;
  const tone = g.status === 'verified' ? 'border-brand-lime/50 bg-brand-lime/10 text-brand-lime' : g.status === 'pending' ? 'border-amber-300/50 bg-amber-300/10 text-amber-300' : 'border-red-300/50 bg-red-300/10 text-red-300';
  const label = g.status === 'verified' ? 'GitHub verified — final round open' : g.status === 'pending' ? 'GitHub check pending — organisers will re-check' : 'No code pushed yet — push your code, then submit again';
  return (
    <div className={`rounded-xl border-2 px-4 py-3 text-sm ${tone}`}>
      <p className="flex items-center gap-2 font-semibold"><Github size={15} /> {label}</p>
      {g.repo && <p className="mt-1 text-xs opacity-80">{g.repo}{g.pushedAt ? ` · last push ${fmt(g.pushedAt)}` : ''}{g.afterFreeze ? ' · after code freeze' : ''}</p>}
    </div>
  );
}

function CheckpointCard({ cp, upd, now, token, onSaved, github }: { cp: CP; upd?: Upd; now: number; token: string; onSaved: () => void; github?: GH }) {
  const [d, setD] = useState<Record<string, string | number>>(upd?.data ?? (cp.final ? {} : { percent: 0 }));
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const open = now >= Date.parse(cp.opensAt) && now <= Date.parse(cp.dueAt);
  const state = now < Date.parse(cp.opensAt) ? 'soon' : now > Date.parse(cp.dueAt) ? 'closed' : 'open';
  const save = async () => {
    setBusy(true); setErr(''); setMsg('');
    const r = await api<{ github?: GH }>({ action: 'teamUpdate', token, checkpoint: cp.id, data: d });
    if (!r.ok) setErr(r.error ?? 'Could not save'); else { setMsg(cp.final ? (r.github?.message ?? 'Submitted ✓') : 'Saved ✓'); onSaved(); }
    setBusy(false);
  };
  const set = (k: string, v: string | number) => setD((x) => ({ ...x, [k]: v }));
  return (
    <div className={`rounded-2xl border p-5 ${cp.final ? 'border-brand-lime/40 bg-brand-lime/[0.05]' : 'border-white/10 bg-white/[0.03]'}`}>
      <div className="flex flex-wrap items-center gap-2">
        {upd ? <CheckCircle2 size={18} className="text-brand-lime" /> : state === 'soon' ? <Lock size={18} className="text-slate-500" /> : <Clock size={18} className="text-amber-300" />}
        <p className="font-display text-lg font-semibold">{cp.title}</p>
        <span className={`ml-auto rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${state === 'open' ? 'bg-brand-yellow text-ink' : state === 'closed' ? 'bg-white/10 text-slate-400' : 'bg-white/5 text-slate-400'}`}>{state === 'open' ? `Open · due ${fmt(cp.dueAt)}` : state === 'closed' ? 'Closed' : `Opens ${fmt(cp.opensAt)}`}</span>
      </div>
      {upd && <p className="mt-1 text-xs text-slate-500">Last update: {fmt(upd.updated)}</p>}
      {(open || upd) && (
        <fieldset disabled={!open} className="mt-4 space-y-3 disabled:opacity-60">
          {cp.final ? (
            <>
              <label className="block text-xs text-slate-400">Public GitHub repository link *<input className={inp + ' mt-1'} placeholder="https://github.com/team/project" value={String(d.github ?? '')} onChange={(e) => set('github', e.target.value)} /></label>
              <label className="block text-xs text-slate-400">Live demo link (optional)<input className={inp + ' mt-1'} placeholder="https://…" value={String(d.demo ?? '')} onChange={(e) => set('demo', e.target.value)} /></label>
              <label className="block text-xs text-slate-400">AI tools used and key prompts (AI usage log)<textarea rows={3} className={inp + ' mt-1'} value={String(d.ai ?? '')} onChange={(e) => set('ai', e.target.value)} /></label>
              <label className="block text-xs text-slate-400">What works and what remains<textarea rows={2} className={inp + ' mt-1'} value={String(d.notes ?? '')} onChange={(e) => set('notes', e.target.value)} /></label>
            </>
          ) : (
            <>
              <label className="block text-xs text-slate-400">Progress: <b className="text-white">{d.percent ?? 0}%</b>
                <input type="range" min={0} max={100} step={5} value={Number(d.percent ?? 0)} onChange={(e) => set('percent', Number(e.target.value))} className="mt-2 w-full accent-cyan-400" /></label>
              <textarea rows={2} className={inp} placeholder="What is done so far *" value={String(d.done ?? '')} onChange={(e) => set('done', e.target.value)} />
              <textarea rows={2} className={inp} placeholder="Next steps" value={String(d.next ?? '')} onChange={(e) => set('next', e.target.value)} />
              <input className={inp} placeholder="Blockers or help needed (mentors see this)" value={String(d.blockers ?? '')} onChange={(e) => set('blockers', e.target.value)} />
              <input className={inp} placeholder="Link (screenshot, repo, demo) — optional" value={String(d.link ?? '')} onChange={(e) => set('link', e.target.value)} />
            </>
          )}
          {cp.final && <GitHubStatus g={github} />}
          {open && <button onClick={save} disabled={busy} className="btn-primary !py-2">{busy ? <Loader2 size={14} className="animate-spin" /> : cp.final ? <Rocket size={14} /> : <Save size={14} />} {cp.final ? 'Push final submission' : 'Save update'}</button>}
          {msg && <span className="ml-3 text-sm text-brand-lime">{msg}</span>}
          {err && <p className="text-sm text-red-300">{err}</p>}
        </fieldset>
      )}
    </div>
  );
}

export default function TeamDash() {
  const [token, setToken] = useState(() => sessionStorage.getItem(KEY) ?? '');
  const [data, setData] = useState<Data | null>(null); const [err, setErr] = useState('');
  const [now, setNow] = useState(Date.now()); const skew = useRef(0); // the server's clock decides the selection time
  const logout = () => { sessionStorage.removeItem(KEY); setToken(''); setData(null); };
  const load = useCallback(async () => {
    if (!token) return;
    const r = await api<Data>({ action: 'teamData', token });
    if (!r.ok) { setErr(r.error ?? 'Error'); if (/log in|closed/i.test(r.error ?? '')) logout(); return; }
    const sv = Date.parse(r.now); if (!isNaN(sv)) skew.current = sv - Date.now();
    setData(r); setNow(Date.now() + skew.current);
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps
  const selecting = !!data?.day && !data.day.chosen && (data.day.open || (!data.day.revealed && !!data.day.revealAt && Date.parse(data.day.revealAt) - now < 15 * 60000));
  useEffect(() => { load(); const id = setInterval(() => setNow(Date.now() + skew.current), selecting ? 1000 : 30000); return () => clearInterval(id); }, [load, selecting]);
  useEffect(() => { const id = setInterval(load, 120000); return () => clearInterval(id); }, [load]); // alerts and changes by the organisers
  const reveal = data?.day?.revealAt ? Date.parse(data.day.revealAt) : 0;
  useEffect(() => { if (data?.day && !data.day.revealed && reveal && now >= reveal) load(); }, [now >= reveal]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.title = 'Team dashboard · SANKALP 2.0'; }, []);
  if (!token) return <Login onIn={setToken} />;
  const done = data ? data.checkpoints.filter((c) => data.updates[c.id]).length : 0;
  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3">
          <span className="rounded-lg bg-snow px-1.5 py-1"><img src={EVENT.logoSmall} alt="" className="h-8 w-auto" /></span>
          <div className="min-w-0 flex-1"><p className="truncate font-display font-semibold">{data?.team.name ?? 'Team dashboard'}</p><p className="font-mono text-xs text-slate-400">{data?.team.teamId}{data?.day?.chosen ? ` · ${data.day.chosen.id}` : ''}{data?.test ? ' · TEST' : ''}</p></div>
          <span className="font-pixel text-[10px] text-brand-lime">{done}/{data?.checkpoints.length ?? 0}</span>
          <button onClick={logout} className="grid h-9 w-9 place-items-center rounded-full border border-white/15" aria-label="Log out"><LogOut size={16} /></button>
        </div>
      </header>
      <main className="mx-auto max-w-4xl space-y-4 px-4 py-6">
        {err && <p className="text-sm text-red-300">{err}</p>}
        {!data ? <p className="flex items-center gap-2 text-slate-400"><Loader2 className="animate-spin" size={16} /> Loading…</p> : (
          <>
            <Alerts data={data} now={now} />
            {data.day && <EventProblem day={data.day} now={now} token={token} onPicked={load} test={data.test} />}
            <ProgressBar data={data} />
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300">
              Post an update at each checkpoint before its deadline. Mentors and judges see your progress. The final submission is your <b className="text-white">public GitHub link</b>, due right after code freeze. The final round opens for your team only after the repository is verified (public, with code pushed during the hackathon). Members: {data.team.members.join(' · ')}
            </div>
            {data.checkpoints.map((c) => <CheckpointCard key={c.id} cp={c} upd={data.updates[c.id]} now={now} token={token} onSaved={load} github={data.github} />)}
            <p className="flex items-center gap-2 pt-2 text-xs text-slate-500"><Github size={12} /> Keep the repository public so judges can open it.</p>
          </>
        )}
      </main>
    </div>
  );
}

/** Overall progress: the latest percentage posted and how many checkpoints are done. */
function ProgressBar({ data }: { data: Data }) {
  const cps = data.checkpoints.filter((c) => !c.final);
  const last = [...cps].reverse().find((c) => data.updates[c.id]);
  const pct = last ? Number(data.updates[last.id].data.percent ?? 0) : 0;
  const done = data.checkpoints.filter((c) => data.updates[c.id]).length;
  if (!data.day?.chosen && !done) return null;
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center gap-3 text-sm"><b>Progress</b><span className="text-slate-400">{done}/{data.checkpoints.length} checkpoints</span><span className="ml-auto font-display text-lg font-bold">{pct}%</span></div>
      <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-lime transition-all" style={{ width: `${pct}%` }} /></div>
      {data.github?.status === 'verified' && <p className="mt-2 flex items-center gap-1 text-xs text-brand-lime"><CheckCircle2 size={12} /> GitHub verified</p>}
    </div>
  );
}
