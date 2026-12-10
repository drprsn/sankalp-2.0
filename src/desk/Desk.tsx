import { ChevronDown, Download, ExternalLink, Eye, EyeOff, Headset, Loader2, LogOut, Phone, RefreshCw, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { EVENT } from '../config/event';
import { api } from '../lib/api';

/* View-only help desk dashboard. Logins are created by the admin (Admin → Help desk). Nothing can be changed here. */
type Mem = { name: string; roll: string; branch: string; batch: string; year: string; section: string; phone: string; email: string; idCard: string };
type T = { teamId: string; team: string; submittedAt: string; problemId: string; problemTitle: string; size: string; status: string; feePaid: boolean; mentor: string; mentorDept: string; ppt: string; folder: string; members: Mem[] };
type Data = { name: string; teams: T[]; at: string };
const KEY = 'sankalp2-desk';
const inp = 'w-full rounded-lg border-2 border-ink/20 bg-snow px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-ink focus:outline-none';
const tone = (s: string) => (s === 'Shortlisted' ? 'bg-green-100 text-green-800' : s === 'Waitlisted' ? 'bg-amber-100 text-amber-800' : s === 'Not shortlisted' ? 'bg-[#E2E8F0] text-[#334155]' : 'bg-blue-100 text-blue-800');
const when = (s: string) => { const d = new Date(s); return isNaN(+d) ? s : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); };

function Login({ onIn }: { onIn: (t: string) => void }) {
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [show, setShow] = useState(false); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const r = await api<{ token: string }>({ action: 'viewerLogin', username: u.trim(), password: p }); if (!r.ok) throw new Error(r.error); sessionStorage.setItem(KEY, r.token); onIn(r.token); }
    catch (x) { setErr(x instanceof Error ? x.message : 'Login failed'); } finally { setBusy(false); }
  };
  return (
    <div className="grid min-h-screen place-items-center bg-paper p-5 text-ink">
      <form onSubmit={go} className="w-full max-w-sm rounded-3xl border-[3px] border-ink bg-snow p-8 shadow-[6px_6px_0_#0B1D30]">
        <img src={EVENT.logoSmall} alt="SANKALP 2.0" className="mx-auto h-14 w-auto" />
        <h1 className="mt-5 flex items-center justify-center gap-2 font-head text-2xl font-bold"><Headset size={22} /> Help desk</h1>
        <p className="mt-1 text-center text-xs text-slate-500">View-only list of registered teams. Login details are given by the organisers.</p>
        <label className="mt-6 block text-xs font-semibold">Username<input className={inp + ' mt-1'} value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" /></label>
        <label className="mt-4 block text-xs font-semibold">Password
          <span className="relative mt-1 block"><input className={inp + ' pr-10'} type={show ? 'text' : 'password'} value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500" aria-label="Show password">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></span></label>
        {err && <p className="mt-4 text-sm font-semibold text-red-600">{err}</p>}
        <button disabled={busy || !u || !p} className="btn-primary mt-6 w-full disabled:opacity-50">{busy && <Loader2 size={16} className="animate-spin" />} Log in</button>
      </form>
    </div>
  );
}

function csv(teams: T[]) {
  const head = ['Team ID', 'Team name', 'Submitted at', 'Problem ID', 'Problem title', 'Status', 'Fee paid', 'Mentor', 'Member', 'Name', 'Roll no', 'Branch', 'Year', 'Section', 'Phone', 'Email'];
  const rows = teams.flatMap((t) => t.members.map((m, i) => [t.teamId, t.team, t.submittedAt, t.problemId, t.problemTitle, t.status, t.feePaid ? 'Yes' : 'No', t.mentor, i === 0 ? 'Leader' : 'M' + (i + 1), m.name, m.roll, m.branch, m.year, m.section, m.phone, m.email]));
  const esc = (v: unknown) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const blob = new Blob(['﻿' + [head, ...rows].map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'SANKALP-2.0-registered-teams.csv'; a.click();
}

export default function Desk() {
  const [token, setToken] = useState(() => sessionStorage.getItem(KEY) ?? '');
  const [d, setD] = useState<Data | null>(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [q, setQ] = useState(''); const [status, setStatus] = useState('All'); const [open, setOpen] = useState<string | null>(null);
  const out = () => { sessionStorage.removeItem(KEY); setToken(''); setD(null); };
  const load = useCallback(async () => {
    setBusy(true); setErr('');
    const r = await api<Data & { expired?: boolean }>({ action: 'viewerData', token });
    setBusy(false);
    if (r.ok) setD(r); else if (r.expired) out(); else setErr(r.error ?? 'Could not load');
  }, [token]);
  useEffect(() => { if (token) load(); }, [token, load]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (d?.teams ?? []).filter((t) => (status === 'All' || t.status === status) && (!s || [t.teamId, t.team, t.problemId, t.problemTitle, ...t.members.flatMap((m) => [m.name, m.roll, m.phone, m.email])].join(' ').toLowerCase().includes(s)));
  }, [d, q, status]);
  if (!token) return <Login onIn={setToken} />;
  const statuses = ['All', ...Array.from(new Set((d?.teams ?? []).map((t) => t.status)))];
  const people = (d?.teams ?? []).reduce((a, t) => a + t.members.length, 0);
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-10 border-b-[3px] border-ink bg-snow">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <img src={EVENT.logoSmall} alt="" className="h-10 w-auto" />
          <div className="mr-auto"><p className="font-head text-lg font-bold">Help desk · registered teams</p><p className="text-xs text-slate-500">{d ? `${d.name} · view only · updated ${when(d.at)}` : 'Loading…'}</p></div>
          <button onClick={load} className="btn-ghost !py-2"><RefreshCw size={14} className={busy ? 'animate-spin' : ''} /> Refresh</button>
          {d && <button onClick={() => csv(list)} className="btn-ghost !py-2"><Download size={14} /> Download list</button>}
          <button onClick={out} className="btn-ghost !py-2"><LogOut size={14} /> Log out</button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        {err && <p className="mb-4 rounded-xl border-2 border-red-300 bg-red-50 p-3 text-sm text-red-700">{err}</p>}
        <div className="grid gap-3 sm:grid-cols-3">
          {[['Teams', d?.teams.length ?? '–'], ['Participants', d ? people : '–'], ['Shown', list.length]].map(([l, v]) => (
            <div key={l as string} className="rounded-2xl border-2 border-ink bg-snow p-4"><p className="text-xs font-semibold text-slate-500">{l}</p><p className="font-head text-3xl font-bold">{v}</p></div>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <label className="relative min-w-[240px] flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search team, ID, name, roll no, phone, email…" className={inp + ' pl-9'} /></label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={inp + ' !w-auto'}>{statuses.map((s) => <option key={s}>{s}</option>)}</select>
        </div>
        <ul className="mt-5 space-y-3">
          {!d && busy && <li className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Loading teams…</li>}
          {d && !list.length && <li className="text-sm text-slate-500">No teams match.</li>}
          {list.map((t) => {
            const isOpen = open === t.teamId; const lead = t.members[0];
            return (
              <li key={t.teamId} className="overflow-hidden rounded-2xl border-2 border-ink bg-snow">
                <button onClick={() => setOpen(isOpen ? null : t.teamId)} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-left hover:bg-paper" aria-expanded={isOpen}>
                  <span className="font-mono text-xs font-bold">{t.teamId}</span>
                  <span className="font-head font-bold">{t.team}</span>
                  <span className="text-xs text-slate-500">{t.problemId} · {t.members.length} members</span>
                  <span className={`rounded px-2 py-0.5 text-xs font-semibold ${tone(t.status)}`}>{t.status}</span>
                  {lead && <span className="ml-auto text-xs text-slate-600">Leader: <b>{lead.name}</b>{lead.phone && <> · {lead.phone}</>}</span>}
                  <ChevronDown size={16} className={`transition ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div className="border-t-2 border-ink/10 bg-paper/60 px-4 py-4 text-sm">
                    <p><b>Problem:</b> {t.problemId} — {t.problemTitle}</p>
                    <p className="mt-1 text-xs text-slate-600">Submitted {when(t.submittedAt)} · Fee paid: {t.feePaid ? 'Yes' : 'No'}{t.mentor && <> · Mentor: {t.mentor}{t.mentorDept && ` (${t.mentorDept})`}</>}</p>
                    <div className="mt-2 flex flex-wrap gap-3 text-xs">{t.ppt && <a href={t.ppt} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand-cyan underline">Round 1 PPT <ExternalLink size={12} /></a>}{t.folder && <a href={t.folder} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand-cyan underline">Team folder <ExternalLink size={12} /></a>}</div>
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full min-w-[720px] text-left text-xs">
                        <thead className="text-slate-500"><tr>{['', 'Name', 'Roll no', 'Branch · Year · Sec', 'Batch', 'Phone', 'Email', 'ID card'].map((h) => <th key={h} className="px-2 py-1.5">{h}</th>)}</tr></thead>
                        <tbody className="divide-y divide-ink/10">
                          {t.members.map((m, i) => (
                            <tr key={i}>
                              <td className="px-2 py-1.5 font-semibold">{i === 0 ? 'Leader' : 'M' + (i + 1)}</td>
                              <td className="px-2 py-1.5 font-semibold">{m.name}</td>
                              <td className="px-2 py-1.5 font-mono">{m.roll}</td>
                              <td className="px-2 py-1.5">{[m.branch, m.year, m.section].filter(Boolean).join(' · ')}</td>
                              <td className="px-2 py-1.5">{m.batch}</td>
                              <td className="px-2 py-1.5">{m.phone && <a href={'tel:' + m.phone} className="inline-flex items-center gap-1 underline"><Phone size={11} />{m.phone}</a>}</td>
                              <td className="px-2 py-1.5">{m.email && <a href={'mailto:' + m.email} className="underline">{m.email}</a>}</td>
                              <td className="px-2 py-1.5">{m.idCard && <a href={m.idCard} target="_blank" rel="noreferrer" className="underline">View</a>}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-8 text-center text-xs text-slate-500">This page is view only. Please do not share these contact details outside the organising team.</p>
      </main>
    </div>
  );
}
