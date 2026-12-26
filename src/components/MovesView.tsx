import { useState } from 'react';

/* Dropped teams, teams moved up from the waitlist and teams moved to the waitlist.
   Admin: Payments. Help desk (/desk) and crew (/crew): only when the admin allows it, without drop reasons. */
type Base = { teamId: string; team: string; leader: string; members: number; at: string };
export type Moves = {
  dropped: (Base & { from: string; paid: boolean; reason?: string; by?: string })[];
  movedUp: (Base & { payBy: string; state: string; mailPending?: boolean })[];
  movedBack: (Base & { released: boolean })[];
  seats?: { cap: number; booked: number; free: number; full: boolean };
};
const when = (s: string) => { if (!s) return '—'; const d = new Date(s); return isNaN(+d) ? s : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); };
const payTag = (s: string) => (s === 'paid' ? ['Paid · seat confirmed', 'bg-green-100 text-green-800'] : s === 'pending' ? ['Paid, being checked', 'bg-amber-100 text-amber-800'] : s === 'rejected' ? ['Payment rejected', 'bg-red-100 text-red-800'] : ['Not paid yet', 'bg-[#E2E8F0] text-[#334155]']);

export function MovesView({ m, admin }: { m: Moves; admin?: boolean }) {
  const [tab, setTab] = useState<'up' | 'drop' | 'back'>('up'); const [q, setQ] = useState('');
  const f = <T extends Base>(l: T[]) => { const s = q.trim().toLowerCase(); return s ? l.filter((x) => (x.teamId + ' ' + x.team + ' ' + x.leader).toLowerCase().includes(s)) : l; };
  const sum = (l: Base[]) => l.reduce((a, x) => a + x.members, 0);
  const tabs: [typeof tab, string, Base[], string][] = [
    ['up', 'Moved up from the waitlist', m.movedUp, 'text-green-700'],
    ['drop', 'Dropped (not attending)', m.dropped, 'text-red-700'],
    ['back', 'Moved to the waitlist', m.movedBack, 'text-amber-800'],
  ];
  const th = 'px-3 py-2'; const td = 'px-3 py-2';
  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-4">
        {m.seats && <div className="rounded-2xl border-2 border-ink bg-snow p-3"><p className="text-xs font-semibold text-slate-600">Seats booked (paid + being checked)</p>
          <p className="font-head text-2xl font-bold">{m.seats.booked} <span className="text-sm font-normal text-ink/70">of {m.seats.cap}</span></p>
          <p className={`text-xs font-semibold ${m.seats.full ? 'text-red-700' : 'text-slate-600'}`}>{m.seats.full ? 'All seats booked — payment closed' : `${m.seats.free} seats free`}</p></div>}
        {tabs.map(([k, l, list, c]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-2xl border-2 border-ink p-3 text-left ${tab === k ? 'bg-brand-yellow' : 'bg-snow hover:bg-paper'}`}>
            <p className={`text-xs font-semibold ${c}`}>{l}</p>
            <p className="font-head text-2xl font-bold">{list.length} <span className="text-sm font-normal text-ink/70">teams</span></p>
            <p className="text-xs text-ink/70">{sum(list)} students</p>
          </button>))}
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Team ID, team name, leader" className="mt-3 w-full max-w-sm rounded-lg border-2 border-ink/20 bg-snow px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-ink focus:outline-none" />
      <div className="mt-2 overflow-x-auto rounded-2xl border-2 border-ink bg-snow">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b-2 border-ink text-xs uppercase text-slate-600"><tr>
            <th className={th}>Team ID</th><th className={th}>Team</th><th className={th}>Leader</th><th className={th}>Members</th>
            <th className={th}>{tab === 'up' ? 'Moved up on' : tab === 'drop' ? 'Dropped on' : 'Moved on'}</th>
            <th className={th}>{tab === 'up' ? 'Fee' : tab === 'drop' ? (admin ? 'Was · reason' : 'Was') : 'Why'}</th>
          </tr></thead>
          <tbody className="divide-y divide-ink/10">
            {tab === 'up' && f(m.movedUp).map((x) => { const [t, c] = payTag(x.state); return (
              <tr key={x.teamId}><td className={td + ' font-mono text-xs'}>{x.teamId}</td><td className={td + ' font-semibold'}>{x.team}</td><td className={td}>{x.leader}</td><td className={td}>{x.members}</td><td className={td + ' text-xs'}>{when(x.at)}</td>
                <td className={td}><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${c}`}>{t}</span>{x.state !== 'paid' && x.payBy && <span className="ml-1 text-xs text-slate-600">pay by {when(x.payBy)}</span>}{x.mailPending && <span className="ml-1 text-xs font-semibold text-amber-800">email not sent yet</span>}</td></tr>); })}
            {tab === 'drop' && f(m.dropped).map((x) => (
              <tr key={x.teamId}><td className={td + ' font-mono text-xs'}>{x.teamId}</td><td className={td + ' font-semibold'}>{x.team}</td><td className={td}>{x.leader}</td><td className={td}>{x.members}</td><td className={td + ' text-xs'}>{when(x.at)}</td>
                <td className={td + ' text-xs'}>{x.from || '—'}{x.paid ? ' · had paid' : ''}{admin && x.reason ? ` · ${x.reason}` : ''}</td></tr>))}
            {tab === 'back' && f(m.movedBack).map((x) => (
              <tr key={x.teamId}><td className={td + ' font-mono text-xs'}>{x.teamId}</td><td className={td + ' font-semibold'}>{x.team}</td><td className={td}>{x.leader}</td><td className={td}>{x.members}</td><td className={td + ' text-xs'}>{when(x.at)}</td>
                <td className={td + ' text-xs'}>{x.released ? 'Seat released' : 'Fee not paid in time'}</td></tr>))}
            {!f<Base>(tab === 'up' ? m.movedUp : tab === 'drop' ? m.dropped : m.movedBack).length && <tr><td colSpan={6} className="px-3 py-4 text-center text-xs text-slate-500">No teams here.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
