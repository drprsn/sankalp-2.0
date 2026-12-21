import { AlertTriangle, Bell, Clock, Loader2, Lock, Plus, RefreshCw, Trash2, Unlock } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULTS, isoToLocal, localToIso } from '../lib/api';
import { ListForm } from './FormEditor';

type Call = <T = Record<string, unknown>>(body: Record<string, unknown>) => Promise<(T & { ok: boolean }) | null>;
type SaveKey = (key: string, value: unknown) => Promise<boolean>;
type Cfg = Record<string, unknown> & { settings?: Record<string, unknown> };
type Chosen = { id: string; title: string; track: string; at: string; by: string };
type Team = { teamId: string; team: string; size: number; paid: boolean; leader: string; branches: string; chosen: Chosen | null; progress: number; updates: number; github: string };
type P = { id: string; title: string; track: string; teams: number };
type Data = { now: number; revealAt: string; endsAt: string; minutes: number; problems: P[]; teams: Team[] };
type TeamAlert = { id: string; at: string; text: string; level: 'info' | 'urgent'; teams: string[] };

const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const when = (iso: string) => (iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '—');
const left = (ms: number) => { const m = Math.max(0, Math.round(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };

/**
 * Admin → Event problems: the event-day problem statements (never on the public website), the reveal time and the
 * minutes teams get to choose, every shortlisted team's locked choice (admin can set, change or clear it), progress
 * and alerts sent to team dashboards.
 */
export function EventProblemsTab({ call, cfg, saveKey, saveSettings }: { call: Call; cfg: Cfg; saveKey: SaveKey; saveSettings: (s: Record<string, unknown>) => Promise<void> }) {
  const st = cfg.settings ?? {};
  const [d, setD] = useState<Data | null>(null); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  const [f, setF] = useState<'all' | 'chosen' | 'not'>('all'); const [q, setQ] = useState(''); const [now, setNow] = useState(Date.now());
  const load = useCallback(async () => { setBusy(true); const r = await call<Data>({ action: 'dayAdmin' }); if (r) setD(r); setBusy(false); }, [call]);
  useEffect(() => { load(); const id = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(id); }, [load]);
  const reveal = d ? Date.parse(d.revealAt) : NaN; const ends = d ? Date.parse(d.endsAt) : NaN;
  const phase = !d || isNaN(reveal) ? 'unset' : now < reveal ? 'locked' : now <= ends ? 'open' : 'closed';
  const setProblem = async (t: Team, id: string) => {
    if (!confirm(id ? `Set ${t.teamId} (${t.team}) to ${id}? This replaces the team's choice.` : `Clear the problem of ${t.teamId}? The team can choose again only while the selection time is open.`)) return;
    const r = await call({ action: 'daySet', teamId: t.teamId, problemId: id }); if (r) { setMsg(`${t.teamId}: ${id || 'cleared'}.`); load(); }
  };
  const shown = useMemo(() => (d?.teams ?? []).filter((t) => (f === 'all' || (f === 'chosen' ? !!t.chosen : !t.chosen)) && (!q || `${t.teamId} ${t.team} ${t.leader} ${t.branches} ${t.chosen?.id ?? ''} ${t.chosen?.title ?? ''}`.toLowerCase().includes(q.toLowerCase()))), [d, f, q]);
  const picked = (d?.teams ?? []).filter((t) => t.chosen).length;
  const csv = () => {
    const rows = [['Team ID', 'Team', 'Members', 'Branches', 'Fee paid', 'Problem ID', 'Problem', 'Chosen at', 'By', 'Progress %', 'GitHub'], ...(d?.teams ?? []).map((t) => [t.teamId, t.team, t.size, t.branches, t.paid ? 'Yes' : 'No', t.chosen?.id ?? '', t.chosen?.title ?? '', t.chosen?.at ?? '', t.chosen?.by ?? '', t.progress, t.github])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' })); a.download = 'event-problem-choices.csv'; a.click();
  };
  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xl font-semibold">Event-day problem statements</p>
        <p className="mt-1 max-w-4xl text-sm text-slate-400">These problems are <b>never shown on the public website</b>. At the reveal time they open only in each shortlisted team’s dashboard (<b>{location.origin}/team</b>, Team ID + access code). Every team sees all departments’ problems and picks any one within the minutes you set. After the team confirms, the choice is locked and the other problems disappear for that team. Only you can change it here.</p>
      </div>

      <div className="rounded-2xl border-2 border-ink bg-snow p-5 shadow-[0_4px_0_#0B1D30]">
        <div className="flex flex-wrap items-center gap-3">
          {phase === 'open' ? <Unlock className="text-green-700" /> : <Lock className="text-slate-500" />}
          <p className="font-display text-lg font-semibold">{phase === 'locked' ? `Locked · opens in ${left(reveal - now)}` : phase === 'open' ? `Selection OPEN · ${left(ends - now)} left` : phase === 'closed' ? 'Selection time is over' : 'Set the reveal time'}</p>
          <span className="text-sm text-slate-500">Chosen: <b>{picked}</b> / {d?.teams.length ?? 0} shortlisted teams</span>
          <button onClick={load} className="btn-ghost ml-auto !py-1.5 text-xs"><RefreshCw size={12} className={busy ? 'animate-spin' : ''} /> Refresh</button>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[260px_200px_1fr]">
          <label className="text-xs text-slate-500">Problems open in team dashboards at
            <input type="datetime-local" className={inp + ' mt-1'} defaultValue={isoToLocal(String(st.dayRevealAt ?? d?.revealAt ?? ''))} key={String(st.dayRevealAt ?? '')}
              onBlur={(e) => { const v = localToIso(e.target.value); if (v && v !== st.dayRevealAt) saveSettings({ ...st, dayRevealAt: v }).then(load); }} /></label>
          <label className="text-xs text-slate-500">Minutes to choose
            <input type="number" min={5} max={600} className={inp + ' mt-1'} defaultValue={String(st.daySelectMinutes ?? d?.minutes ?? 60)} key={String(st.daySelectMinutes ?? '')}
              onBlur={(e) => { const v = Math.max(5, Math.min(600, Number(e.target.value) || 60)); if (v !== Number(st.daySelectMinutes)) saveSettings({ ...st, daySelectMinutes: v }).then(load); }} /></label>
          <div className="flex flex-wrap items-end gap-2">
            {phase === 'locked' && <button onClick={() => { if (confirm('Open the event-day problems in ALL team dashboards right now? The selection timer starts now.')) saveSettings({ ...st, dayRevealAt: new Date().toISOString() }).then(load); }} className="btn-primary !py-2 text-sm"><Unlock size={14} /> Open now</button>}
            {(phase === 'open' || phase === 'closed') && <button onClick={() => { const add = Number(prompt('Add how many minutes to the selection time?', '10')) || 0; if (add > 0) saveSettings({ ...st, daySelectMinutes: (Number(st.daySelectMinutes) || d?.minutes || 60) + add }).then(load); }} className="btn-ghost !py-2 text-sm"><Clock size={14} /> Give more time</button>}
            {phase !== 'locked' && <span className="text-xs text-slate-500">Closes at {when(d?.endsAt ?? '')}</span>}
          </div>
        </div>
      </div>

      <ListForm k="dayProblems" label="Problem statements (add, edit, delete)" hint="Same fields as the screening problems. Use IDs like D-CSE-01. Teams of any branch can choose any problem." value={cfg.dayProblems ?? (DEFAULTS as Record<string, unknown>).dayProblems} def={(DEFAULTS as Record<string, unknown>).dayProblems} onSave={async (v) => { const ok = await saveKey('dayProblems', v); if (ok) load(); return ok; }} call={call} />

      {!!d?.problems.length && (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="font-display text-lg font-semibold">Teams per problem</p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {d.problems.map((p) => <div key={p.id} className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm"><span className="font-mono text-xs font-bold">{p.id}</span><span className="min-w-0 flex-1 truncate" title={p.title}>{p.title}</span><b className={p.teams ? '' : 'text-slate-500'}>{p.teams}</b></div>)}
          </div>
        </div>
      )}

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="mr-2 font-display text-lg font-semibold">Team choices and progress</p>
          {(['all', 'chosen', 'not'] as const).map((x) => <button key={x} onClick={() => setF(x)} className={`rounded-full px-3 py-1 text-xs ${f === x ? 'bg-ink text-snow' : 'border border-white/15'}`}>{x === 'all' ? 'All' : x === 'chosen' ? 'Chosen' : 'Not chosen'}</button>)}
          <input className={inp + ' !w-56 !py-1.5'} placeholder="Search team, problem…" value={q} onChange={(e) => setQ(e.target.value)} />
          <button onClick={csv} className="btn-ghost !py-1.5 text-xs">Export CSV</button>
          {msg && <span className="text-xs text-brand-lime">{msg}</span>}
        </div>
        {!d ? <p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading…</p> : (
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-white/5 text-xs uppercase tracking-wider text-slate-400"><tr>{['Team', 'Members', 'Problem chosen', 'Progress', 'GitHub', 'Set / change (admin)'].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-white/5">
                {shown.map((t) => (
                  <tr key={t.teamId}>
                    <td className="px-3 py-2"><b>{t.team}</b><div className="font-mono text-xs text-slate-400">{t.teamId}{t.paid ? '' : ' · fee not paid'}</div></td>
                    <td className="px-3 py-2 text-xs">{t.size} · {t.branches}</td>
                    <td className="px-3 py-2 text-xs">{t.chosen ? <><b className="font-mono">{t.chosen.id}</b> {t.chosen.title}<div className="text-slate-400">{when(t.chosen.at)}{t.chosen.by === 'Admin' ? ' · set by admin' : ''}</div></> : <span className={phase === 'closed' ? 'font-semibold text-red-600' : 'text-slate-400'}>{phase === 'closed' ? 'Not chosen — assign one' : 'Not yet'}</span>}</td>
                    <td className="px-3 py-2 text-xs"><div className="h-2 w-24 overflow-hidden rounded-full bg-black/10"><div className="h-full bg-green-600" style={{ width: `${t.progress}%` }} /></div>{t.progress}% · {t.updates} update{t.updates === 1 ? '' : 's'}</td>
                    <td className="px-3 py-2 text-xs">{t.github || '—'}</td>
                    <td className="px-3 py-2 text-xs">
                      <select className={inp + ' !py-1 !text-xs'} value={t.chosen?.id ?? ''} onChange={(e) => setProblem(t, e.target.value)} aria-label={`Problem for ${t.teamId}`}>
                        <option value="">— none —</option>{(d.problems ?? []).map((p) => <option key={p.id} value={p.id}>{p.id} · {p.title}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
                {!shown.length && <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-400">No teams here.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-xs text-slate-500">Checkpoint updates in detail: Admin → Progress.</p>
      </div>

      <AlertsEditor cfg={cfg} saveKey={saveKey} teams={d?.teams ?? []} />
    </div>
  );
}

/** Alerts shown at the top of team dashboards: to all teams or to chosen Team IDs. */
function AlertsEditor({ cfg, saveKey, teams }: { cfg: Cfg; saveKey: SaveKey; teams: Team[] }) {
  const list = (Array.isArray(cfg.teamAlerts) ? cfg.teamAlerts : []) as TeamAlert[];
  const [text, setText] = useState(''); const [level, setLevel] = useState<'info' | 'urgent'>('info'); const [to, setTo] = useState(''); const [at, setAt] = useState(''); const [msg, setMsg] = useState('');
  const ids = to.split(/[,\s]+/).map((x) => x.trim().toUpperCase()).filter(Boolean).map((x) => (/^\d+$/.test(x) ? 'SANKALP' + x : x));
  const unknown = ids.filter((x) => !teams.some((t) => t.teamId === x));
  const add = async () => {
    if (!text.trim()) return;
    const a: TeamAlert = { id: Date.now().toString(36), at: at ? localToIso(at) : new Date().toISOString(), text: text.trim(), level, teams: ids };
    if (!confirm(`Show this alert on ${ids.length ? ids.length + ' team dashboard(s)' : 'ALL team dashboards'}${at ? ' from ' + when(a.at) : ' now'}?\n\n${a.text}`)) return;
    if (await saveKey('teamAlerts', [a, ...list])) { setText(''); setTo(''); setAt(''); setMsg('Alert saved. Teams see it on their next refresh (within 2 minutes).'); }
  };
  const del = async (id: string) => { if (confirm('Remove this alert from team dashboards?') && await saveKey('teamAlerts', list.filter((x) => x.id !== id))) setMsg('Removed.'); };
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <p className="flex items-center gap-2 font-display text-lg font-semibold"><Bell size={18} /> Alerts to team dashboards</p>
      <p className="mt-1 text-xs text-slate-400">Shown at the top of the team dashboard, newest first. Dashboards also show their own reminders (time left to choose, checkpoint due, GitHub not verified).</p>
      <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-[1fr_140px]">
        <textarea rows={2} className={inp} placeholder="e.g. Dinner is served in the canteen from 8 PM. Leave one member at the desk." value={text} onChange={(e) => setText(e.target.value)} maxLength={400} />
        <select className={inp} value={level} onChange={(e) => setLevel(e.target.value as 'info' | 'urgent')} aria-label="Level"><option value="info">Info</option><option value="urgent">Urgent (red)</option></select>
        <input className={inp} placeholder="Only these teams (Team IDs or numbers, e.g. 201, 245) — empty = all teams" value={to} onChange={(e) => setTo(e.target.value)} />
        <input type="datetime-local" className={inp} value={at} onChange={(e) => setAt(e.target.value)} title="Show from (empty = now)" aria-label="Show from" />
      </div>
      {!!unknown.length && <p className="mt-1 flex items-center gap-1 text-xs text-amber-600"><AlertTriangle size={12} /> Not a shortlisted team: {unknown.join(', ')}</p>}
      <div className="mt-2 flex items-center gap-2"><button onClick={add} disabled={!text.trim()} className="btn-primary !py-2 disabled:opacity-40"><Plus size={14} /> Add alert</button>{msg && <span className="text-xs text-brand-lime">{msg}</span>}</div>
      <div className="mt-4 space-y-2">
        {list.map((a) => (
          <div key={a.id} className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-sm ${a.level === 'urgent' ? 'border-red-300 bg-red-50 text-red-800' : 'border-white/10'}`}>
            <span className="flex-1">{a.text}<span className="block text-xs opacity-70">{when(a.at)} · {a.teams?.length ? a.teams.join(', ') : 'all teams'}</span></span>
            <button onClick={() => del(a.id)} className="shrink-0 text-slate-400 hover:text-red-600" aria-label="Remove"><Trash2 size={14} /></button>
          </div>
        ))}
        {!list.length && <p className="text-xs text-slate-500">No alerts yet.</p>}
      </div>
    </div>
  );
}
