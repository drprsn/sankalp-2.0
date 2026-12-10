import { CheckCircle2, Clock, Github, Loader2, Lock, LogOut, Rocket, Save } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { EVENT } from '../config/event';
import { api } from '../lib/api';

type CP = { id: string; title: string; opensAt: string; dueAt: string; final?: boolean };
type Upd = { data: Record<string, string | number>; updated: string };
type GH = { status?: string; message?: string; pushedAt?: string; afterFreeze?: boolean; repo?: string };
type Data = { now: string; team: { teamId: string; name: string; problemId: string; members: string[] }; checkpoints: CP[]; updates: Record<string, Upd>; github?: GH; finalOpen?: boolean };
const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const KEY = 'sankalp2-team';
const fmt = (iso: string) => new Date(iso).toLocaleString('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });

function Login({ onIn }: { onIn: (t: string) => void }) {
  const [code, setCode] = useState(''); const [email, setEmail] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const r = await api<{ token: string }>({ action: 'teamLogin', email: email.trim(), code: code.trim() }); if (!r.ok) throw new Error(r.error); sessionStorage.setItem(KEY, r.token); onIn(r.token); }
    catch (x) { setErr(x instanceof Error ? x.message : 'Login failed'); } finally { setBusy(false); }
  };
  return (
    <div className="grid min-h-screen place-items-center bg-paper p-5">
      <form onSubmit={go} className="w-full max-w-sm rounded-3xl border border-white/10 bg-navy-900/80 p-8 backdrop-blur">
        <span className="mx-auto block w-max rounded-xl bg-snow p-2"><img src={EVENT.logoSmall} alt="SANKALP 2.0" className="h-14 w-auto" /></span>
        <h1 className="mt-6 text-center font-pixel text-sm leading-relaxed text-brand-cyan">TEAM DASHBOARD</h1>
        <p className="mt-2 text-center text-xs text-slate-400">Team leader only. Use the team leader’s email and the 6-digit access code emailed with your shortlist result. Lost the code? Ask the organisers to resend it.</p>
        <input className={inp + ' mt-6'} type="email" autoComplete="email" placeholder="Team leader’s email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={inp + ' mt-3 text-center font-mono text-lg tracking-[0.4em]'} inputMode="numeric" maxLength={6} placeholder="••••••" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} aria-label="Access code" />
        {err && <p className="mt-4 text-sm text-red-300">{err}</p>}
        <button disabled={busy || code.length !== 6 || !email} className="btn-primary mt-6 w-full disabled:opacity-50">{busy && <Loader2 size={16} className="animate-spin" />} Enter</button>
        <a href="/" className="mt-4 block text-center text-xs text-slate-500 hover:text-white">← Back to website</a>
      </form>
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
  const [now, setNow] = useState(Date.now());
  const logout = () => { sessionStorage.removeItem(KEY); setToken(''); setData(null); };
  const load = useCallback(async () => {
    if (!token) return;
    const r = await api<Data>({ action: 'teamData', token });
    if (!r.ok) { setErr(r.error ?? 'Error'); if (/log in|closed/i.test(r.error ?? '')) logout(); return; }
    setData(r); setNow(Date.now());
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); const id = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(id); }, [load]);
  useEffect(() => { document.title = 'Team dashboard · SANKALP 2.0'; }, []);
  if (!token) return <Login onIn={setToken} />;
  const done = data ? data.checkpoints.filter((c) => data.updates[c.id]).length : 0;
  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3">
          <span className="rounded-lg bg-snow px-1.5 py-1"><img src={EVENT.logoSmall} alt="" className="h-8 w-auto" /></span>
          <div className="min-w-0 flex-1"><p className="truncate font-display font-semibold">{data?.team.name ?? 'Team dashboard'}</p><p className="font-mono text-xs text-slate-400">{data?.team.teamId} · {data?.team.problemId}</p></div>
          <span className="font-pixel text-[10px] text-brand-lime">{done}/{data?.checkpoints.length ?? 0}</span>
          <button onClick={logout} className="grid h-9 w-9 place-items-center rounded-full border border-white/15" aria-label="Log out"><LogOut size={16} /></button>
        </div>
      </header>
      <main className="mx-auto max-w-4xl space-y-4 px-4 py-6">
        {err && <p className="text-sm text-red-300">{err}</p>}
        {!data ? <p className="flex items-center gap-2 text-slate-400"><Loader2 className="animate-spin" size={16} /> Loading…</p> : (
          <>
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
