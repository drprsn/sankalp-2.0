import { FileText, Loader2, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

type Call = <T = Record<string, unknown>>(body: Record<string, unknown>) => Promise<(T & { ok: boolean }) | null>;
type JRow = { judge: string; username: string; active: boolean; assigned: number; scored: number; viewed: number };
type Round = { round: string; label: string; teams: number; assigned: number; scored: number; judges: JRow[] };
type SizeTeam = { teamId: string; team: string; problemId: string; status: string; paid: boolean; leader: string };
type SizeRow = { size: number; teams: number; students?: number; shortlisted?: number; list?: SizeTeam[] };
export type Overview = {
  at: string; teams: number; students: number; statuses: Record<string, { teams: number; students: number }>;
  dept: { registered: Record<string, number>; shortlisted: Record<string, number>; paid: Record<string, number> };
  year: { registered: Record<string, number>; shortlisted: Record<string, number> }; sizes: SizeRow[];
  rounds: Round[]; pays: { paid: number; paidStudents: number; pending: number; rejected: number; unpaidShortlisted: number; checked: number; receipts: number; amount: number; deadline: string; deadlinePassed: boolean };
  requests: Record<string, number>; ids: Record<string, number>; idCheckEnabled: boolean; resultsPublished: boolean;
  consent: { students: number; mailed: number; submitted: number; verified: number; redo: number; notYet: number; hostel: number; day: number; called: number };
};
const DEPTS = ['CSE', 'DE', 'IECT', 'ECE', 'EEE', 'ME', 'CHEM', 'CIVIL', 'MBA'];
const rupee = (n: number) => '₹' + Number(n || 0).toLocaleString('en-IN');
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const card = 'rounded-2xl border-2 border-ink bg-snow p-4 shadow-[0_4px_0_#0B1D30]';

function Bar({ v, max, tone = 'bg-brand-cyan' }: { v: number; max: number; tone?: string }) {
  return <span className="block h-2 w-full overflow-hidden rounded-full bg-black/10"><span className={`block h-full ${tone}`} style={{ width: `${pct(v, max)}%` }} /></span>;
}

/** Admin → Dashboard: every number at one glance. Marks are never shown here. */
export function OverviewTab({ call, onGo }: { call: Call; onGo: (tab: string) => void }) {
  const [d, setD] = useState<Overview | null>(null); const [busy, setBusy] = useState(false); const [pdf, setPdf] = useState('');
  const load = useCallback(async () => { setBusy(true); const r = await call<Overview>({ action: 'overview' }); if (r) setD(r); setBusy(false); }, [call]);
  useEffect(() => { load(); const t = setInterval(load, 120000); return () => clearInterval(t); }, [load]);
  const prepare = async () => {
    setPdf('Preparing PPTs as PDF…');
    for (let i = 0; i < 20; i++) {
      const r = await call<{ made: number; failed: number; left: number; errors: string[] }>({ action: 'preparePdfs' });
      if (!r) { setPdf(''); return; }
      setPdf(`Made ${r.made} PDF(s) in this round · still to do: ${r.left}${r.failed ? ` · could not convert: ${r.errors.join('; ')}` : ''}`);
      if (!r.left || !r.made) break;
    }
  };
  if (!d) return <p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading the dashboard…</p>;
  const sl = d.statuses['Shortlisted'] ?? { teams: 0, students: 0 };
  const depts = [...new Set([...DEPTS, ...Object.keys(d.dept.registered)])].filter((k) => d.dept.registered[k] || DEPTS.includes(k));
  const years = [...new Set([...Object.keys(d.year.registered)])].sort();
  const kpi: [string, string | number, string, string?][] = [
    ['Teams registered', d.teams, `${d.students} students`],
    ['Shortlisted', sl.teams, `${sl.students} students`, 'regs'],
    ['Waitlisted', d.statuses['Waitlisted']?.teams ?? 0, `${d.statuses['Waitlisted']?.students ?? 0} students`, 'regs'],
    ['Dropped · not attending', d.statuses['Dropped']?.teams ?? 0, `${d.statuses['Dropped']?.students ?? 0} students`, 'payments'],
    ['Moved to waitlist · fee not paid in time', d.statuses['Moved back']?.teams ?? 0, `${d.statuses['Moved back']?.students ?? 0} students`, 'payments'],
    ['Fee paid · seat confirmed', d.pays.paid, `${d.pays.paidStudents} students · ${rupee(d.pays.amount)}`, 'payments'],
    ['Payments to verify', d.pays.pending, `${d.pays.unpaidShortlisted} shortlisted not paid`, 'payments'],
    ['Change requests pending', Object.values(d.requests).reduce((a, b) => a + b, 0), Object.entries(d.requests).map(([k, v]) => `${k}: ${v}`).join(' · ') || 'none', 'requests'],
  ];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <p className="font-display text-xl font-semibold">Dashboard</p>
        <button onClick={load} className="btn-ghost !py-1.5 text-xs"><RefreshCw size={12} className={busy ? 'animate-spin' : ''} /> Refresh</button>
        <span className="text-xs text-slate-500">Updated {new Date(d.at).toLocaleTimeString('en-IN')} · results on website: <b className={d.resultsPublished ? 'text-green-700' : 'text-amber-600'}>{d.resultsPublished ? 'published' : 'hidden'}</b></span>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        {kpi.map(([l, v, sub, go]) => (
          <button key={l} onClick={() => go && onGo(go)} className={`${card} text-left ${go ? 'hover:bg-brand-yellow/40' : ''}`}>
            <p className="font-display text-3xl font-bold">{v}</p><p className="text-sm font-semibold">{l}</p><p className="mt-1 text-xs text-slate-500">{sub}</p>
          </button>
        ))}
      </div>

      <TeamSizes sizes={d.sizes} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className={card}>
          <p className="font-semibold">Students by department</p>
          <table className="mt-3 w-full text-sm">
            <thead className="text-xs uppercase text-slate-500"><tr><th className="py-1 text-left">Dept</th><th className="text-right">Registered</th><th className="text-right">Shortlisted</th><th className="text-right">Paid</th><th className="w-1/3 pl-3" /></tr></thead>
            <tbody className="divide-y divide-black/10">
              {depts.map((k) => (
                <tr key={k}><td className="py-1.5 font-semibold">{k}</td><td className="text-right font-mono">{d.dept.registered[k] ?? 0}</td><td className="text-right font-mono">{d.dept.shortlisted[k] ?? 0}</td><td className="text-right font-mono">{d.dept.paid[k] ?? 0}</td>
                  <td className="pl-3"><Bar v={d.dept.registered[k] ?? 0} max={Math.max(...Object.values(d.dept.registered), 1)} /></td></tr>
              ))}
              <tr className="font-bold"><td className="py-1.5">Total</td><td className="text-right font-mono">{d.students}</td><td className="text-right font-mono">{sl.students}</td><td className="text-right font-mono">{d.pays.paidStudents}</td><td /></tr>
            </tbody>
          </table>
          <p className="mt-3 text-xs text-slate-500">By year (registered / shortlisted): {years.map((y) => `${y}: ${d.year.registered[y] ?? 0} / ${d.year.shortlisted[y] ?? 0}`).join(' · ') || '—'}</p>
        </div>

        <div className={card}>
          <div className="flex flex-wrap items-center gap-2"><p className="flex-1 font-semibold">Evaluation progress</p>
            <button onClick={prepare} className="btn-ghost !px-3 !py-1 text-xs"><FileText size={12} /> Prepare all PPTs as PDF for the jury</button></div>
          {pdf && <p className="mt-1 text-xs text-brand-cyan">{pdf}</p>}
          {d.rounds.map((r) => (
            <div key={r.round} className="mt-4">
              <div className="flex items-center justify-between text-sm"><b>{r.label}</b><span className="text-xs text-slate-500">{r.scored}/{r.teams} teams have marks · {r.assigned}/{r.teams} assigned</span></div>
              <div className="mt-1"><Bar v={r.scored} max={r.teams} tone="bg-green-500" /></div>
              {r.judges.length > 0 && (
                <table className="mt-2 w-full text-xs">
                  <thead className="text-slate-500"><tr><th className="text-left">Evaluator</th><th className="text-right">Assigned</th><th className="text-right">PPT opened</th><th className="text-right">Scored</th><th className="text-right">Left</th></tr></thead>
                  <tbody>{r.judges.map((j) => <tr key={j.username} className={j.active ? '' : 'text-slate-400'}><td className="py-0.5">{j.judge}{j.active ? '' : ' (off)'}</td><td className="text-right font-mono">{j.assigned}</td><td className="text-right font-mono">{r.round === 'round1' ? j.viewed : '—'}</td><td className="text-right font-mono">{j.scored}</td><td className={`text-right font-mono ${j.assigned - j.scored ? 'font-bold text-amber-600' : 'text-green-700'}`}>{j.assigned - j.scored}</td></tr>)}</tbody>
                </table>
              )}
            </div>
          ))}
        </div>

        <div className={card}>
          <p className="font-semibold">Fee payment</p>
          <dl className="mt-3 grid grid-cols-2 gap-y-1.5 text-sm">
            <dt className="text-slate-500">Paid (seat confirmed)</dt><dd className="font-mono">{d.pays.paid} teams · {d.pays.paidStudents} students</dd>
            <dt className="text-slate-500">Amount received</dt><dd className="font-mono">{rupee(d.pays.amount)}</dd>
            <dt className="text-slate-500">Waiting for verification</dt><dd className="font-mono">{d.pays.pending}</dd>
            <dt className="text-slate-500">Rejected</dt><dd className="font-mono">{d.pays.rejected}</dd>
            <dt className="text-slate-500">Shortlisted, not paid</dt><dd className="font-mono">{d.pays.unpaidShortlisted}</dd>
            <dt className="text-slate-500">Cross-checked by admin</dt><dd className="font-mono">{d.pays.checked} / {d.pays.paid}</dd>
            <dt className="text-slate-500">WhatsApp link emailed</dt><dd className="font-mono">{d.pays.receipts} / {d.pays.paid}</dd>
            <dt className="text-slate-500">Last date to pay</dt><dd>{d.pays.deadline ? new Date(d.pays.deadline).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—'} {d.pays.deadlinePassed && <b className="text-red-600">(passed)</b>}</dd>
          </dl>
        </div>

        <div className={card}>
          <p className="font-semibold">ID cards and consent forms (shortlisted teams)</p>
          <p className="mt-2 text-sm">ID cards checked by the help desk {d.idCheckEnabled ? '' : <span className="text-xs text-amber-600">(checking is off — Settings)</span>}</p>
          <p className="text-xs text-slate-500">OK {d.ids.ok ?? 0} · upload again {d.ids.resubmit ?? 0} · uploaded again {d.ids.resubmitted ?? 0} · not checked {d.ids.unchecked ?? 0}</p>
          <p className="mt-3 text-sm">Consent forms of paid students: <b>{d.consent.verified}</b> verified of {d.consent.students}</p>
          <div className="mt-1"><Bar v={d.consent.verified} max={d.consent.students} tone="bg-green-500" /></div>
          <p className="mt-1 text-xs text-slate-500">Emailed {d.consent.mailed} · uploaded {d.consent.submitted} · to redo {d.consent.redo} · not yet {d.consent.notYet} · hostellers {d.consent.hostel} · day scholars {d.consent.day} · parents called {d.consent.called}</p>
          <button onClick={() => onGo('consent')} className="btn-ghost mt-3 !px-3 !py-1 text-xs">Open consent forms</button>
        </div>
      </div>
    </div>
  );
}

/** Teams of 2, 3 and 4 members: click a card to see those teams, then filter by status or search. */
function TeamSizes({ sizes }: { sizes: SizeRow[] }) {
  const [open, setOpen] = useState<number | null>(null); const [st, setSt] = useState('all'); const [q, setQ] = useState('');
  const row = sizes.find((x) => x.size === open);
  const list = (row?.list ?? []).filter((t) => (st === 'all' || (st === 'paid' ? t.paid : t.status === st)) && (!q || `${t.teamId} ${t.team} ${t.leader} ${t.problemId}`.toLowerCase().includes(q.toLowerCase())));
  const tone: Record<string, string> = { Dropped: 'text-red-700', Shortlisted: 'text-green-700', Waitlisted: 'text-amber-700', 'Not shortlisted': 'text-slate-500', 'Seat released': 'text-red-700' };
  return (
    <div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {sizes.map((x) => (
          <button key={x.size} onClick={() => setOpen(open === x.size ? null : x.size)} className={`${card} text-left hover:bg-brand-yellow/40 ${open === x.size ? '!bg-brand-yellow' : ''}`}>
            <p className="font-display text-3xl font-bold">{x.teams}</p>
            <p className="text-sm font-semibold">{x.size}-member teams</p>
            <p className="mt-1 text-xs text-slate-600">{x.students ?? x.teams * x.size} students{x.shortlisted !== undefined ? ` · ${x.shortlisted} shortlisted` : ''} · {open === x.size ? 'click to close' : 'click to see teams'}</p>
          </button>
        ))}
      </div>
      {row && (
        <div className={`${card} mt-3`}>
          <div className="flex flex-wrap items-center gap-2">
            <p className="mr-auto font-semibold">{row.size}-member teams ({list.length} of {row.teams})</p>
            <select value={st} onChange={(e) => setSt(e.target.value)} className="rounded-lg border border-black/15 bg-snow px-2 py-1.5 text-sm">
              <option value="all">All statuses</option><option>Submitted</option><option>Shortlisted</option><option value="paid">Paid · seat confirmed</option><option>Waitlisted</option><option>Not shortlisted</option><option>Seat released</option><option>Dropped</option>
            </select>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search team, ID, leader" className="rounded-lg border border-black/15 bg-snow px-2 py-1.5 text-sm" />
          </div>
          <div className="mt-3 max-h-80 overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-snow text-xs uppercase text-slate-500"><tr><th className="py-1 text-left">Team ID</th><th className="text-left">Team</th><th className="text-left">Leader</th><th className="text-left">Problem</th><th className="text-left">Status</th></tr></thead>
              <tbody className="divide-y divide-black/10">
                {list.map((t) => (
                  <tr key={t.teamId}><td className="py-1.5 font-mono text-xs">{t.teamId}</td><td className="font-semibold">{t.team}</td><td>{t.leader}</td><td className="font-mono text-xs">{t.problemId}</td>
                    <td className={`text-xs font-semibold ${tone[t.status] ?? ''}`}>{t.status}{t.paid ? ' · paid' : ''}</td></tr>
                ))}
                {!list.length && <tr><td colSpan={5} className="py-6 text-center text-slate-500">No teams match.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
