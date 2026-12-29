import { CheckCircle2, ClipboardList, Download, FileSignature, Loader2, LogOut, MapPin, Phone, PhoneCall, Printer, RefreshCw, Search, Upload } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { EVENT } from '../config/event';
import { ChangeTag } from '../components/MemberChange';
import { MovesView, type Moves } from '../components/MovesView';
import { api } from '../lib/api';
import { printLabSheets, tLabel } from '../lib/labSheet';

/** /crew — student organisers, coordinators and volunteers: own duty for the hackathon day + the crew list (view only). */
type Duty = { duty?: string; place?: string; shift?: string; note?: string; calls?: string };
type Me = { roll: string; name: string; dept: string; phone: string; level: string; duty: Duty };
type P = { roll: string; name: string; dept: string; phone: string; level: string; duty: string; place: string };
type Team = { table?: number; tableTo?: number; teamId: string; team: string; problemId: string; problemTitle: string; size: number; paid: boolean; members: { name: string; branch: string; year: string; change?: string }[]; venues: { day1: string; day2: string; final: string }; lab?: string };
type CallLog = { at: string; by: string; reached: boolean; note: string };
type Parent = { teamId: string; team: string; index: number; name: string; roll: string; branch: string; year: string; type: string; hostel: string; room: string; parentName: string; relation: string; parentPhone: string; form: string; calls: CallLog[] };
type Consent = { type: string; parentName: string; relation: string; parentPhone: string; hostel: string; room: string; hostelFor: string; state: string; note: string; uploadedAt: string; due: string };
type LabSum = { name: string; cap: number; note: string; teams: number; students: number };
type Data = { me: Me; notice: string; people: P[]; teams: Team[] | null; parents?: Parent[] | null; consent?: Consent | null; labs?: LabSum[] | null; moves?: Moves | null };
const toB64 = (f: File) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] ?? ''); r.onerror = rej; r.readAsDataURL(f); });

/** The crew member's own consent form: download, parent details, upload the signed copy. Faculty coordinators verify it. */
function CrewConsent({ c, token, onSaved }: { c: Consent; token: string; onSaved: () => void }) {
  const [type, setType] = useState(c.type); const [hf, setHf] = useState(c.hostelFor); const [hostel, setHostel] = useState(c.hostel); const [room, setRoom] = useState(c.room);
  const [pn, setPn] = useState(c.parentName); const [rel, setRel] = useState(c.relation || 'Father'); const [ph, setPh] = useState(c.parentPhone); const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(''); const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const done = c.state === 'verified';
  const download = async () => { setBusy('dl'); setErr(''); const r = await api<{ name: string; data: string }>({ action: 'crewConsentDownload', token }); setBusy('');
    if (!r.ok) { setErr(r.error ?? 'Could not make the form'); return; }
    const a = document.createElement('a'); a.href = 'data:application/pdf;base64,' + r.data; a.download = r.name; a.click(); };
  const submit = async () => {
    setErr(''); setMsg(''); if (file && file.size > 5 * 1048576) { setErr('The file is larger than 5 MB.'); return; }
    setBusy('up'); const f = file ? { name: file.name, type: file.type, data: await toB64(file) } : null;
    const r = await api({ action: 'crewConsentSubmit', token, type, hostelFor: hf, hostel, room, parentName: pn, relation: rel, parentPhone: ph, file: f }); setBusy('');
    if (!r.ok) { setErr(r.error ?? 'Could not save'); return; } setMsg('Saved. The faculty coordinators will check your form.'); setFile(null); onSaved();
  };
  const tone = done ? 'bg-green-100 text-green-800' : c.state === 'submitted' ? 'bg-amber-100 text-amber-900' : c.state === 'redo' ? 'bg-red-100 text-red-700' : 'bg-[#E2E8F0] text-[#334155]';
  return (
    <div className="mt-8 rounded-3xl border-[3px] border-ink bg-snow p-6 shadow-[6px_6px_0_#0B1D30]">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto flex items-center gap-2 font-head text-xl font-bold"><FileSignature size={20} /> Your consent form</p>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${tone}`}>{done ? 'Verified by faculty' : c.state === 'submitted' ? 'Uploaded — waiting for faculty check' : c.state === 'redo' ? 'Please upload again' : 'Not uploaded yet'}</span>
      </div>
      <p className="mt-2 text-sm text-slate-600">Every student organiser, coordinator and volunteer staying for the 24 hours needs a consent form signed by a parent / guardian. Download your form, get it signed, then upload a clear photo or scan here. Bring the paper form on 8 January.{c.due ? ` Last date: ${new Date(c.due).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}.` : ''}</p>
      {c.state === 'redo' && c.note && <p className="mt-2 rounded-xl border-2 border-red-300 bg-red-50 p-3 text-sm text-red-700">{c.note}</p>}
      <button onClick={download} disabled={!!busy} className="btn-ghost mt-3 !py-2 text-sm disabled:opacity-50">{busy === 'dl' ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />} Download my consent form (PDF)</button>
      {!done && <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="flex gap-2 sm:col-span-2">{[['day', 'Day scholar'], ['hostel', 'Hosteller']].map(([k, l]) => <button key={k} onClick={() => setType(k)} className={`rounded-xl border-2 px-4 py-2 text-sm font-semibold ${type === k ? 'border-ink bg-brand-yellow' : 'border-ink/20'}`}>{l}</button>)}</div>
        {type === 'hostel' && <>
          <div className="flex gap-2 sm:col-span-2">{[['boys', 'Boys hostel'], ['girls', 'Girls hostel']].map(([k, l]) => <button key={k} onClick={() => setHf(k)} className={`rounded-xl border-2 px-4 py-2 text-sm font-semibold ${hf === k ? 'border-ink bg-brand-mint' : 'border-ink/20'}`}>{l}</button>)}</div>
          <input className={inp} placeholder="Hostel name" value={hostel} onChange={(e) => setHostel(e.target.value)} />
          <input className={inp} placeholder="Room number" value={room} onChange={(e) => setRoom(e.target.value)} />
        </>}
        <input className={inp} placeholder="Parent / guardian name" value={pn} onChange={(e) => setPn(e.target.value)} />
        <div className="flex gap-2"><select className={inp + ' !w-auto'} value={rel} onChange={(e) => setRel(e.target.value)} aria-label="Relation">{['Father', 'Mother', 'Guardian'].map((x) => <option key={x}>{x}</option>)}</select>
          <input className={inp} placeholder="Parent mobile (10 digits)" inputMode="numeric" value={ph} onChange={(e) => setPh(e.target.value.replace(/\D/g, '').slice(0, 10))} /></div>
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border-2 border-dashed border-ink/30 px-3 py-2 text-sm sm:col-span-2"><Upload size={14} /> {file ? file.name : c.state ? 'Choose a new photo / scan (optional, your earlier file is kept)' : 'Photo or scan of the signed form (image or PDF, max 5 MB)'}
          <input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
        <button onClick={submit} disabled={!!busy || !type} className="btn-primary !py-2 text-sm disabled:opacity-50 sm:col-span-2 sm:justify-self-start">{busy === 'up' ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} Save and upload</button>
      </div>}
      {err && <p className="mt-3 text-sm font-semibold text-red-600">{err}</p>}
      {msg && <p className="mt-3 text-sm font-semibold text-green-700">{msg}</p>}
    </div>
  );
}
const dt = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });

/** Parent-call duty: the parents of the teams given to this person (from the consent forms). Log every call. */
function ParentCalls({ rows, token, onSaved }: { rows: Parent[]; token: string; onSaved: () => void }) {
  const [q, setQ] = useState(''); const [f, setF] = useState<'all' | 'todo' | 'reached' | 'notreached' | 'nonumber'>('todo'); const [busy, setBusy] = useState(''); const [msg, setMsg] = useState('');
  const last = (r: Parent) => r.calls[r.calls.length - 1];
  const shown = rows.filter((r) => (f === 'all' || (f === 'todo' ? !!r.parentPhone && !r.calls.some((c) => c.reached) : f === 'reached' ? r.calls.some((c) => c.reached) : f === 'notreached' ? !!r.calls.length && !r.calls.some((c) => c.reached) : !r.parentPhone))
    && (!q || `${r.teamId} ${r.team} ${r.name} ${r.roll} ${r.parentName}`.toLowerCase().includes(q.toLowerCase())));
  const log = async (r: Parent, reached: boolean) => {
    const note = prompt(reached ? `Call to ${r.parentName || 'parent'} of ${r.name}: reached. Note (optional):` : `Could not reach ${r.parentName || 'the parent'} of ${r.name}. Note (optional, e.g. switched off):`, '');
    if (note === null) return;
    setBusy(r.teamId + r.index); const x = await api({ action: 'crewParentCall', token, teamId: r.teamId, index: r.index, reached, note }); setBusy('');
    if (!x.ok) { setMsg(x.error ?? 'Could not save'); return; } setMsg(`Saved for ${r.name}.`); onSaved();
  };
  const reachedN = rows.filter((r) => r.calls.some((c) => c.reached)).length;
  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto flex items-center gap-2 font-head text-xl font-bold"><PhoneCall size={20} /> Parent calls ({reachedN}/{rows.length} reached)</p>
        <select className={inp + ' !w-auto'} value={f} onChange={(e) => setF(e.target.value as typeof f)} aria-label="Filter"><option value="todo">To call</option><option value="notreached">Not reached yet</option><option value="reached">Reached</option><option value="nonumber">No number yet</option><option value="all">All</option></select>
        <label className="relative"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className={inp + ' !w-56 pl-8'} placeholder="Team, student, parent" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      </div>
      <p className="mt-2 text-xs text-slate-500">Call each parent / guardian, tell them about the 24-hour event (8 Jan 2 PM – 9 Jan 2 PM on campus, food and supervised stay arranged), and record the call. Numbers come from the students’ consent forms. Keep them private.</p>
      {msg && <p className="mt-2 text-xs font-semibold text-green-700">{msg}</p>}
      <div className="mt-3 overflow-x-auto rounded-2xl border-2 border-ink bg-snow">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b-2 border-ink text-xs uppercase text-slate-500"><tr>{['Student', 'Team', 'Parent / guardian', 'Calls', 'Record call'].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-ink/10">
            {shown.map((r) => { const l = last(r); return (
              <tr key={r.teamId + r.index}>
                <td className="px-3 py-2"><b>{r.name}</b><div className="font-mono text-xs text-slate-500">{r.roll} · {r.branch} {r.year}</div><div className="text-xs text-slate-500">{r.type === 'hostel' ? `Hosteller · ${r.hostel} ${r.room}` : r.type === 'day' ? 'Day scholar' : ''}</div></td>
                <td className="px-3 py-2 text-xs"><span className="font-mono">{r.teamId}</span><div>{r.team}</div></td>
                <td className="px-3 py-2">{r.parentPhone ? <>{r.parentName} <span className="text-xs text-slate-500">({r.relation})</span><a href={'tel:' + r.parentPhone} className="mt-1 flex items-center gap-1 font-mono font-semibold underline"><Phone size={13} /> {r.parentPhone}</a></> : <span className="text-xs text-slate-400">Not given yet (consent form not uploaded)</span>}</td>
                <td className="px-3 py-2 text-xs">{l ? <><span className={l.reached ? 'font-semibold text-green-700' : 'font-semibold text-amber-700'}>{l.reached ? <><CheckCircle2 size={12} className="inline" /> Reached</> : 'Not reached'}</span><div className="text-slate-500">{dt(l.at)} · {l.by}{l.note ? ` · ${l.note}` : ''}</div>{r.calls.length > 1 && <div className="text-slate-400">{r.calls.length} calls</div>}</> : <span className="text-slate-400">No call yet</span>}</td>
                <td className="px-3 py-2">{r.parentPhone && <div className="flex gap-1">
                  <button disabled={!!busy} onClick={() => log(r, true)} className="rounded-lg border-2 border-ink bg-brand-mint px-2 py-1 text-xs font-semibold disabled:opacity-50">{busy === r.teamId + r.index ? <Loader2 size={12} className="animate-spin" /> : 'Reached'}</button>
                  <button disabled={!!busy} onClick={() => log(r, false)} className="rounded-lg border-2 border-ink/30 px-2 py-1 text-xs disabled:opacity-50">Not reached</button></div>}</td>
              </tr>); })}
            {!shown.length && <tr><td colSpan={5} className="px-3 py-6 text-center text-slate-500">Nothing here.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
const VR = [['day1', '2A Concept Review'], ['day2', '2B Build Review'], ['final', '2C Grand Finale']] as const;

/** Shortlisted teams with their Round 2 venues (shown when the admin turns it on). View only: names, no contacts. */
function Teams({ teams }: { teams: Team[] }) {
  const [rd, setRd] = useState<'day1' | 'day2' | 'final'>('day1'); const [venue, setVenue] = useState('All'); const [q, setQ] = useState(''); const [size, setSize] = useState(0);
  const hasLab = teams.some((t) => t.lab !== undefined);
  const venues = ['All', ...[...new Set(teams.flatMap((t) => [...t.venues[rd].split(', '), ...(t.lab ? [t.lab] : [])]).filter(Boolean))].sort(), 'Not assigned'];
  const shown = teams.filter((t) => (venue === 'All' || (venue === 'Not assigned' ? !t.venues[rd] && !t.lab : t.venues[rd].split(', ').includes(venue) || t.lab === venue)) && (!size || t.size === size)
    && (!q || `${t.teamId} ${t.team} ${t.problemId} ${t.members.map((m) => m.name).join(' ')}`.toLowerCase().includes(q.toLowerCase()))).slice().sort((a, b) => (venue !== 'All' && hasLab ? (a.table || 999) - (b.table || 999) : 0) || a.teamId.localeCompare(b.teamId));
  const labNames = [...new Set(teams.map((t) => t.lab).filter(Boolean) as string[])].sort();
  const print = () => printLabSheets(labNames.filter((l) => venue === 'All' || l === venue).map((l) => { const ts = teams.filter((t) => t.lab === l); const tbl: Record<string, number> = {}; ts.forEach((t) => { if (t.table) tbl[t.teamId] = t.table; }); return { lab: { name: l }, teams: ts, tbl }; }));
  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto font-head text-xl font-bold">Shortlisted teams ({shown.length} of {teams.length})</p>
        <select className={inp + ' !w-auto'} value={rd} onChange={(e) => { setRd(e.target.value as typeof rd); setVenue('All'); }} aria-label="Round">{VR.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <select className={inp + ' !w-auto'} value={venue} onChange={(e) => setVenue(e.target.value)} aria-label="Venue">{venues.map((v) => <option key={v}>{v === 'All' ? 'All venues' : v}</option>)}</select>
        <select className={inp + ' !w-auto'} value={size} onChange={(e) => setSize(Number(e.target.value))} aria-label="Team size"><option value={0}>All sizes</option>{[2, 3, 4].map((n) => <option key={n} value={n}>{n} members</option>)}</select>
        <label className="relative"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className={inp + ' !w-56 pl-8'} placeholder="Team, ID, member" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        {labNames.length > 0 && <button onClick={print} className="flex items-center gap-1 rounded-lg border-2 border-ink bg-snow px-3 py-2 text-xs font-semibold"><Printer size={13} /> Print {venue !== 'All' && labNames.includes(venue) ? venue : 'lab'} sheet{venue !== 'All' && labNames.includes(venue) ? '' : 's'}</button>}
      </div>
      <div className="mt-3 overflow-x-auto rounded-2xl border-2 border-ink bg-snow">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b-2 border-ink text-xs uppercase text-slate-500"><tr>{['Team ID', 'Team', 'Problem', 'Members', ...(hasLab ? ['Lab'] : []), `Venue · ${VR.find((v) => v[0] === rd)?.[1]}`].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-ink/10">
            {shown.map((t) => (
              <tr key={t.teamId}>
                <td className="px-3 py-2 font-mono text-xs">{t.teamId}</td>
                <td className="px-3 py-2 font-semibold">{t.team}<div className="text-xs font-normal text-slate-500">{t.size} members{t.paid ? ' · seat confirmed' : ''}</div></td>
                <td className="px-3 py-2 text-xs">{t.problemId}</td>
                <td className="px-3 py-2 text-xs">{t.members.map((m, i) => <span key={i}>{i ? ', ' : ''}{m.name}{m.branch ? ` (${m.branch})` : ''}<ChangeTag change={m.change} /></span>)}</td>
                {hasLab && <td className="px-3 py-2 text-xs font-semibold">{t.lab ? <>{t.lab}{t.table ? <div className="font-normal">{tLabel(t.table, t.tableTo)}</div> : null}</> : <span className="font-normal text-slate-400">—</span>}</td>}
                <td className="px-3 py-2 text-xs font-semibold">{t.venues[rd] || <span className="font-normal text-slate-400">not assigned yet</span>}</td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={hasLab ? 6 : 5} className="px-3 py-6 text-center text-slate-500">No teams match.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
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
          {d.consent && <CrewConsent c={d.consent} token={token} onSaved={load} />}
          {d.labs && <div className="mt-8"><p className="font-head text-xl font-bold">Labs</p><div className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-5">{d.labs.map((l) => <div key={l.name} className="rounded-2xl border-2 border-ink bg-snow p-3"><p className="flex items-center gap-1 text-xs font-semibold text-slate-500"><MapPin size={12} /> {l.name}</p><p className="font-head text-xl font-bold">{l.teams} team{l.teams === 1 ? '' : 's'}</p><p className="text-xs text-slate-500">{l.students} / {l.cap} students{l.note ? ` · ${l.note}` : ''}</p></div>)}</div></div>}
          {d.moves && <div className="mt-8"><p className="font-head text-xl font-bold">Dropped and moved teams</p><p className="text-xs text-slate-600">Shared by the admin. For answering questions from students.</p><div className="mt-3"><MovesView m={d.moves} /></div></div>}
          {d.parents && <ParentCalls rows={d.parents} token={token} onSaved={load} />}
          {d.teams && <Teams teams={d.teams} />}
          <p className="mt-6 text-center text-xs text-slate-500">View only. Please keep these phone numbers inside the organising team.</p>
        </>}
      </main>
    </div>
  );
}
