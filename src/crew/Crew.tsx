import { ClipboardList, Loader2, LogOut, MapPin, Phone, RefreshCw, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { EVENT } from '../config/event';
import { api } from '../lib/api';

/** /crew — student organisers, coordinators and volunteers: own duty for the hackathon day + the crew list (view only). */
type Duty = { duty?: string; place?: string; shift?: string; note?: string };
type Me = { roll: string; name: string; dept: string; phone: string; level: string; duty: Duty };
type P = { roll: string; name: string; dept: string; phone: string; level: string; duty: string; place: string };
type Data = { me: Me; notice: string; people: P[] };
const KEY = 'sankalp2-crew';
const inp = 'w-full rounded-lg border-2 border-ink/20 bg-snow px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none';

export default function Crew() {
  const [token, setToken] = useState(() => sessionStorage.getItem(KEY) ?? ''); const [d, setD] = useState<Data | null>(null);
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [q, setQ] = useState(''); const [lvl, setLvl] = useState('All');
  useEffect(() => { document.title = 'Crew · SANKALP 2.0'; }, []);
  const out = () => { sessionStorage.removeItem(KEY); setToken(''); setD(null); };
  const load = useCallback(async () => { setBusy(true); const r = await api<Data & { expired?: boolean }>({ action: 'crewData', token }); setBusy(false); if (r.ok) { setD(r); setErr(''); } else { setErr(r.error ?? 'Error'); if (r.expired) out(); } }, [token]);
  useEffect(() => { if (token) load(); }, [token, load]);
  const shown = useMemo(() => (d?.people ?? []).filter((x) => (lvl === 'All' || x.level === lvl) && (!q || `${x.name} ${x.roll} ${x.dept} ${x.duty} ${x.place}`.toLowerCase().includes(q.toLowerCase()))), [d, q, lvl]);
  if (!token) {
    const go = async (e: React.FormEvent) => {
      e.preventDefault(); setBusy(true); setErr('');
      const r = await api<{ token: string }>({ action: 'crewLogin', username: u.trim(), password: p });
      setBusy(false); if (!r.ok) { setErr(r.error ?? 'Login failed'); return; }
      sessionStorage.setItem(KEY, r.token); setToken(r.token);
    };
    return (
      <div className="grid min-h-screen place-items-center bg-paper p-5 text-ink">
        <form onSubmit={go} className="w-full max-w-sm rounded-3xl border-[3px] border-ink bg-snow p-8 shadow-[6px_6px_0_#0B1D30]">
          <img src={EVENT.logoSmall} alt="SANKALP 2.0" className="mx-auto h-14 w-auto" />
          <h1 className="mt-5 flex items-center justify-center gap-2 font-head text-2xl font-bold"><ClipboardList size={22} /> Crew login</h1>
          <p className="mt-1 text-center text-xs text-slate-500">Student organisers, coordinators and volunteers. Username: your roll number. Password: your roll number, unless the admin gave you another one.</p>
          <label className="mt-6 block text-xs font-semibold">Roll number<input className={inp + ' mt-1 uppercase'} value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" /></label>
          <label className="mt-4 block text-xs font-semibold">Password<input className={inp + ' mt-1'} type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" /></label>
          {err && <p className="mt-4 text-sm font-semibold text-red-600">{err}</p>}
          <button disabled={busy || !u || !p} className="btn-primary mt-6 w-full disabled:opacity-50">{busy && <Loader2 size={16} className="animate-spin" />} Log in</button>
        </form>
      </div>
    );
  }
  const levels = ['All', ...new Set((d?.people ?? []).map((x) => x.level))];
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-10 border-b-[3px] border-ink bg-snow">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <img src={EVENT.logoSmall} alt="" className="h-10 w-auto" />
          <div className="mr-auto"><p className="font-head text-lg font-bold">SANKALP 2.0 · Crew</p><p className="text-xs text-slate-500">{d ? `${d.me.name} · ${d.me.roll} · ${d.me.level}` : 'Loading…'}</p></div>
          <button onClick={load} className="btn-ghost !py-2"><RefreshCw size={14} className={busy ? 'animate-spin' : ''} /></button>
          <button onClick={out} className="btn-ghost !py-2"><LogOut size={14} /> Log out</button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        {err && <p className="mb-4 rounded-xl border-2 border-red-300 bg-red-50 p-3 text-sm text-red-700">{err}</p>}
        {d && <>
          {d.notice && <p className="mb-4 rounded-2xl border-2 border-ink bg-brand-yellow p-4 text-sm font-semibold">{d.notice}</p>}
          <div className="rounded-3xl border-[3px] border-ink bg-snow p-6 shadow-[6px_6px_0_#0B1D30]">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Your duty on the hackathon day</p>
            <p className="mt-2 font-head text-3xl font-bold">{d.me.duty.duty || 'Not given yet'}</p>
            <div className="mt-3 flex flex-wrap gap-4 text-sm">
              <span className="flex items-center gap-1.5"><MapPin size={16} /> {d.me.duty.place || 'Place not given yet'}</span>
              {d.me.duty.shift && <span>🕒 {d.me.duty.shift}</span>}
            </div>
            {d.me.duty.note && <p className="mt-3 text-sm text-slate-500">{d.me.duty.note}</p>}
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-2">
            <p className="mr-auto font-head text-xl font-bold">Crew list ({d.people.length})</p>
            <label className="relative"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className={inp + ' !w-64 pl-8'} placeholder="Search name, roll, duty, place" value={q} onChange={(e) => setQ(e.target.value)} /></label>
            <select className={inp + ' !w-auto'} value={lvl} onChange={(e) => setLvl(e.target.value)} aria-label="Level">{levels.map((l) => <option key={l}>{l}</option>)}</select>
          </div>
          <div className="mt-3 overflow-x-auto rounded-2xl border-2 border-ink bg-snow">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b-2 border-ink text-xs uppercase text-slate-500"><tr>{['Name', 'Roll no', 'Dept', 'Phone', 'Role', 'Duty · place'].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-ink/10">
                {shown.map((x) => (
                  <tr key={x.roll} className={x.roll === d.me.roll ? 'bg-brand-yellow/30' : ''}>
                    <td className="px-3 py-2 font-semibold">{x.name}</td><td className="px-3 py-2 font-mono text-xs">{x.roll}</td><td className="px-3 py-2">{x.dept}</td>
                    <td className="px-3 py-2">{x.phone && <a href={'tel:' + x.phone} className="inline-flex items-center gap-1 underline"><Phone size={12} /> {x.phone}</a>}</td>
                    <td className="px-3 py-2 text-xs">{x.level}</td><td className="px-3 py-2 text-xs">{[x.duty, x.place].filter(Boolean).join(' · ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-6 text-center text-xs text-slate-500">View only. Please keep these phone numbers inside the organising team.</p>
        </>}
      </main>
    </div>
  );
}
