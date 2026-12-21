import { CheckCircle2, ChevronRight, Download, ExternalLink, Eye, EyeOff, Gavel, Loader2, LogOut, RefreshCw, Save, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { API_URL, EVENT } from '../config/event';
import { api } from '../lib/api';
import { PdfPages, downloadFile, type FileData } from '../components/FileView';

type Team = { teamId: string; team: string; problemId: string; problemTitle: string; size: number; branches: string[]; ppt: string; github?: string; demo?: string; githubStatus?: string; locked?: boolean; viewed?: boolean; mine: { scores: Record<string, number>; total: number; comment: string } | null };
type Data = { judge: { name: string; rounds: string[]; type?: string; locations?: Record<string, string> }; round: string; criteria: { label: string; items: [string, number][] }; teams: Team[]; assignedCount?: number };
const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const KEY = 'sankalp2-jury';
const LABEL: Record<string, string> = { round1: 'Round 1 · Screening', day1: 'Round 2A · Concept Review', day2: 'Round 2B · Build Review', final: 'Round 2C · Grand Finale' };

function Login({ onIn }: { onIn: (t: string, rounds: string[]) => void }) {
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [show, setShow] = useState(false); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const r = await api<{ token: string; rounds: string[] }>({ action: 'judgeLogin', username: u.trim(), password: p }); if (!r.ok) throw new Error(r.error); sessionStorage.setItem(KEY, JSON.stringify({ t: r.token, r: r.rounds })); onIn(r.token, r.rounds); }
    catch (x) { setErr(x instanceof Error ? x.message : 'Login failed'); } finally { setBusy(false); }
  };
  return (
    <div className="grid min-h-screen place-items-center bg-paper p-5">
      <form onSubmit={go} className="w-full max-w-sm rounded-3xl border border-white/10 bg-navy-900/80 p-8 backdrop-blur">
        <span className="mx-auto block w-max rounded-xl bg-snow p-2"><img src={EVENT.logoSmall} alt="SANKALP 2.0" className="h-14 w-auto" /></span>
        <h1 className="mt-6 flex items-center justify-center gap-2 font-display text-2xl font-bold"><Gavel size={22} className="text-brand-cyan" /> Jury portal</h1>
        <p className="mt-1 text-center text-xs text-slate-400">Login details are given by the organisers.</p>
        {!API_URL && <p className="mt-4 rounded-lg bg-amber-300/10 p-3 text-xs text-amber-200">Backend not connected yet.</p>}
        <label className="mt-6 block text-xs text-slate-400">Username<input className={inp + ' mt-1'} value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" /></label>
        <label className="mt-4 block text-xs text-slate-400">Password
          <span className="relative mt-1 block"><input className={inp + ' pr-10'} type={show ? 'text' : 'password'} value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400" aria-label="Show password">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></span></label>
        {err && <p className="mt-4 text-sm text-red-300">{err}</p>}
        <button disabled={busy || !u || !p} className="btn-primary mt-6 w-full disabled:opacity-50">{busy && <Loader2 size={16} className="animate-spin" />} Log in</button>
      </form>
    </div>
  );
}

/** The team's PPT, sent by the backend as a PDF after the judge's login and assignment are checked. No Google Drive
 *  page or permission is involved, so it opens the same way for every judge (laptop or phone). */
function PptView({ token, round, teamId, onSeen }: { token: string; round: string; teamId: string; onSeen: () => void }) {
  const [f, setF] = useState<FileData | null>(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(true); const [n, setN] = useState(0);
  useEffect(() => {
    let stop = false; setF(null); setErr(''); setBusy(true);
    api<FileData>({ action: 'judgePpt', token, round, teamId }).then((r) => { if (stop) return; if (!r.ok) setErr(r.error ?? 'Could not load the PPT.'); else { setF(r); onSeen(); } setBusy(false); })
      .catch(() => { if (!stop) { setErr('Network error. Try again.'); setBusy(false); } });
    return () => { stop = true; };
  }, [teamId, round, n]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold">Round 1 PPT</span>
        {f && <button onClick={() => downloadFile(f)} className="btn-ghost !px-2.5 !py-1 text-xs"><Download size={12} /> Download PDF</button>}
        {err && <button onClick={() => setN((x) => x + 1)} className="btn-ghost !px-2.5 !py-1 text-xs"><RefreshCw size={12} /> Try again</button>}
      </div>
      {busy && <p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Opening the PPT… (the first time it is changed to PDF, which can take up to 20 seconds)</p>}
      {err && <p className="text-sm text-red-300">{err}</p>}
      {f && <div className="max-h-[70vh] overflow-y-auto pr-1"><PdfPages data={f.data} /></div>}
    </div>
  );
}

function ScoreForm({ team, data, onSave }: { team: Team; data: Data; onSave: (s: Record<string, number>, c: string) => Promise<boolean> }) {
  const [s, setS] = useState<Record<string, number>>({}); const [c, setC] = useState(''); const [busy, setBusy] = useState(false); const [ok, setOk] = useState(false);
  useEffect(() => { setS(team.mine?.scores ?? {}); setC(team.mine?.comment ?? ''); setOk(false); }, [team]);
  const total = data.criteria.items.reduce((a, [l]) => a + (Number(s[l]) || 0), 0);
  const max = data.criteria.items.reduce((a, [, m]) => a + m, 0);
  const complete = data.criteria.items.every(([l]) => s[l] !== undefined && s[l] !== null && !Number.isNaN(s[l]));
  return (
    <div className="space-y-4">
      {data.criteria.items.map(([l, max]) => (
        <div key={l}>
          <div className="flex justify-between text-sm"><span>{l}</span><span className="font-mono text-brand-cyan">{s[l] ?? '–'} / {max}</span></div>
          <div className="mt-1.5 flex items-center gap-3">
            <input type="range" min={0} max={max} step={0.5} value={s[l] ?? 0} onChange={(e) => setS({ ...s, [l]: Number(e.target.value) })} className="flex-1 accent-cyan-400" />
            <input type="number" min={0} max={max} step={0.5} value={s[l] ?? ''} onChange={(e) => setS({ ...s, [l]: Math.min(max, Math.max(0, Number(e.target.value))) })} className="w-20 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-right text-sm" />
          </div>
        </div>
      ))}
      <textarea className={inp} rows={3} placeholder="Comments for the organisers (optional)" value={c} onChange={(e) => setC(e.target.value)} />
      <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-4">
        <span className="text-sm text-slate-400">Total</span><span className="font-display text-3xl font-bold text-brand-cyan">{total} <span className="text-base text-slate-400">/ {max}</span></span>
      </div>
      <button onClick={async () => { setBusy(true); setOk(await onSave(s, c)); setBusy(false); }} disabled={!complete || busy} className="btn-primary w-full disabled:opacity-50">{busy ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Save score & next team</button>
      {!complete && <p className="text-center text-xs text-slate-500">Score every criterion to save.</p>}
      {ok && <p className="text-center text-sm text-brand-lime">Saved.</p>}
    </div>
  );
}

export default function Jury() {
  const saved = (() => { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch { return null; } })();
  const [token, setToken] = useState<string>(saved?.t ?? ''); const [rounds, setRounds] = useState<string[]>(saved?.r ?? []);
  const [round, setRound] = useState<string>(saved?.r?.[0] ?? 'round1');
  const [data, setData] = useState<Data | null>(null); const [err, setErr] = useState(''); const [sel, setSel] = useState<string>(''); const [q, setQ] = useState('');
  const logout = () => { sessionStorage.removeItem(KEY); setToken(''); setData(null); };
  const load = useCallback(async () => {
    if (!token) return; setErr('');
    const r = await api<Data>({ action: 'judgeData', token, round });
    if (!r.ok) { setErr(r.error ?? 'Error'); if (/log in|removed/i.test(r.error ?? '')) logout(); return; }
    setData(r); setSel((x) => x || r.teams.find((t) => !t.mine)?.teamId || r.teams[0]?.teamId || '');
  }, [token, round]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);
  useEffect(() => { document.title = 'Jury · SANKALP 2.0'; }, []);
  const list = useMemo(() => (data?.teams ?? []).filter((t) => !q || `${t.teamId} ${t.team} ${t.problemId}`.toLowerCase().includes(q.toLowerCase())), [data, q]);
  if (!token) return <Login onIn={(t, r) => { setToken(t); setRounds(r); setRound(r[0] ?? 'round1'); }} />;
  const team = data?.teams.find((t) => t.teamId === sel);
  const done = data?.teams.filter((t) => t.mine).length ?? 0;

  const save = async (scores: Record<string, number>, comment: string) => {
    const r = await api<{ total: number }>({ action: 'judgeScore', token, round, teamId: sel, scores, comment });
    if (!r.ok) { setErr(r.error ?? 'Could not save'); if (/log in|removed/i.test(r.error ?? '')) logout(); return false; }
    setData((d) => d && { ...d, teams: d.teams.map((t) => (t.teamId === sel ? { ...t, mine: { scores, total: r.total, comment } } : t)) });
    const next = data?.teams.find((t) => t.teamId !== sel && !t.mine); if (next) setTimeout(() => setSel(next.teamId), 500);
    return true;
  };

  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1500px] items-center gap-3 px-4 py-3">
          <span className="rounded-lg bg-snow px-1.5 py-1"><img src={EVENT.logoSmall} alt="" className="h-8 w-auto" /></span>
          <p className="font-display font-semibold">{data?.judge.type === 'mentor' ? 'Mentor' : 'Jury'} · {data?.judge.name}</p>
          <div className="ml-2 flex flex-1 gap-1">
            {rounds.map((r) => <button key={r} onClick={() => { setRound(r); setSel(''); setData(null); }} className={`rounded-full px-4 py-1.5 text-sm ${round === r ? 'bg-ink text-snow' : 'text-slate-300'}`}>{LABEL[r] ?? r}</button>)}
          </div>
          {data && <span className="hidden rounded-full border-2 border-ink bg-brand-yellow px-3 py-1 text-xs font-bold text-ink md:block">📍 {round === 'round1' ? 'Online' : data.judge.locations?.[round] ?? 'Location to be shared'}</span>}
          <span className="hidden text-sm text-slate-400 sm:block">{done} / {data?.teams.length ?? 0} scored</span>
          <button onClick={logout} className="grid h-9 w-9 place-items-center rounded-full border border-white/15" aria-label="Log out"><LogOut size={16} /></button>
        </div>
      </header>
      {err && <p className="mx-auto mt-4 max-w-[1500px] px-4 text-sm text-red-300">{err}</p>}
      {!data ? <p className="flex items-center gap-2 p-6 text-slate-400"><Loader2 className="animate-spin" size={16} /> Loading teams…</p> : (
        <div className="mx-auto grid max-w-[1500px] grid-cols-1 gap-4 p-4 lg:grid-cols-[300px_1fr_360px]">
          <aside className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 lg:max-h-[calc(100vh-100px)] lg:overflow-y-auto">
            <label className="relative block"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className={inp + ' pl-8'} placeholder="Search teams" value={q} onChange={(e) => setQ(e.target.value)} /></label>
            <ul className="mt-3 space-y-1">
              {list.map((t) => (
                <li key={t.teamId}><button onClick={() => setSel(t.teamId)} className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm ${sel === t.teamId ? 'bg-brand-cyan/15 text-white' : 'text-slate-300 hover:bg-white/5'}`}>
                  {t.mine ? <CheckCircle2 size={16} className="shrink-0 text-brand-lime" /> : <span className="h-4 w-4 shrink-0 rounded-full border border-white/30" />}
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{t.team}</span><span className="font-mono text-[11px] text-slate-500">{t.teamId} · {t.problemId}{t.ppt && !t.viewed ? ' · PPT not opened' : ''}</span></span>
                  {t.mine && <span className="font-mono text-xs text-brand-cyan">{t.mine.total}</span>}<ChevronRight size={14} className="text-slate-600" />
                </button></li>
              ))}
              {!list.length && <li className="p-4 text-sm text-slate-400">{data.assignedCount ? 'No teams match.' : 'No teams are assigned to you for this round yet. The organisers assign teams to each judge.'}</li>}
            </ul>
          </aside>
          {team ? (
            <>
              <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="font-mono text-xs text-slate-400">{team.teamId} · {team.size} members · {[...new Set(team.branches)].join(', ')}</p>
                <h2 className="mt-1 font-display text-2xl font-bold">{team.team}</h2>
                <p className="mt-1 text-sm text-slate-300"><b className="text-brand-cyan">{team.problemId}</b> — {team.problemTitle}</p>
                {(team.github || team.demo) && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {team.github && <a href={team.github} target="_blank" rel="noopener noreferrer" className="btn-ghost !px-3 !py-1.5 text-xs">GitHub repository <ExternalLink size={12} /></a>}
                    {team.demo && <a href={team.demo} target="_blank" rel="noopener noreferrer" className="btn-ghost !px-3 !py-1.5 text-xs">Live demo <ExternalLink size={12} /></a>}
                  </div>
                )}
                {team.ppt ? <PptView token={token} round={round} teamId={team.teamId} onSeen={() => setData((d) => d && { ...d, teams: d.teams.map((t) => (t.teamId === team.teamId ? { ...t, viewed: true } : t)) })} />
                  : <p className="mt-6 text-slate-400">No PPT file.</p>}
              </section>
              <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <p className="text-xs uppercase tracking-wider text-slate-400">{data.criteria.label}</p>
                {team.locked ? <p className="mt-4 rounded-xl border-2 border-amber-400/60 bg-amber-300/10 px-4 py-3 text-sm text-ink">Final marks open after this team’s GitHub repository is verified (public, with code pushed during the hackathon). Current check: <b>{team.githubStatus === 'none' ? 'no repository submitted yet' : team.githubStatus}</b>.</p>
                  : <div className="mt-4"><ScoreForm team={team} data={data} onSave={save} /></div>}
              </section>
            </>
          ) : <p className="p-6 text-slate-400">Choose a team.</p>}
        </div>
      )}
    </div>
  );
}
