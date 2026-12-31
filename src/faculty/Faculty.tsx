import { Download, Eye, GraduationCap, Loader2, LogOut, MapPin, Phone, Printer, RefreshCw, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { FileModal, type FileData } from '../components/FileView';
import { EVENT } from '../config/event';
import { ChangeTag } from '../components/MemberChange';
import { api } from '../lib/api';
import { printLabSheets, tLabel } from '../lib/labSheet';
import { savePdf } from '../lib/savePdf';
import { fmtDate, fmtTime, type Slot } from '../admin/SlotEditor';

/** /faculty — faculty coordinators (one login per department, made by the admin). */
type FMember = { name: string; venue: string; slots: Slot[] };
type Me = { name: string; dept: string; people: string; place: string; members?: FMember[] };
type Lab = { name: string; cap: number; note: string; teams: number; students: number };
type Team = { teamId: string; team: string; size: number; paid: boolean; lab: string; table?: number; tableTo?: number; members: { name: string; branch: string; year: string; change?: string }[] };
type Crew = { roll: string; name: string; dept: string; phone: string; level: string; duty: string; place: string };
type CRow = { roll: string; name: string; dept: string; level: string; phone: string; type: string; parentName: string; relation: string; parentPhone: string; hostel: string; room: string; hostelFor: string; state: string; note: string; by: string; uploadedAt: string; hasFile: boolean };
type Data = { me: Me; faculty: Me[]; notice: string; teams: Team[] | null; crew: Crew[] | null; labs: Lab[]; consent: CRow[] };
const KEY = 'sankalp2-faculty';
const inp = 'w-full rounded-lg border-2 border-ink/20 bg-snow px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none';
const card = 'rounded-3xl border-[3px] border-ink bg-snow p-5 shadow-[6px_6px_0_#0B1D30]';
const stName: Record<string, string> = { '': 'Not uploaded yet', submitted: 'Uploaded · organisers checking', collected: 'Collected', verified: 'Verified · confirmed', redo: 'Asked to upload again' };
const stTone: Record<string, string> = { '': 'text-slate-400', submitted: 'text-amber-700', collected: 'text-sky-700', verified: 'text-green-700', redo: 'text-red-600' };

export default function Faculty() {
  const [token, setToken] = useState(() => sessionStorage.getItem(KEY) ?? ''); const [d, setD] = useState<Data | null>(null);
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [f, setF] = useState('submitted'); const [q, setQ] = useState(''); const [see, setSee] = useState<CRow | null>(null); const [msg, setMsg] = useState(''); const [cq, setCq] = useState('');
  useEffect(() => { document.title = 'Faculty coordinators · SANKALP 2.0'; }, []);
  const out = () => { sessionStorage.removeItem(KEY); setToken(''); setD(null); };
  const load = useCallback(async () => { setBusy(true); const r = await api<Data & { expired?: boolean }>({ action: 'facData', token }); setBusy(false); if (r.ok) { setD(r); setErr(''); } else { setErr(r.error ?? 'Error'); if (r.expired) out(); } }, [token]);
  useEffect(() => { if (token) load(); }, [token, load]);
  if (!token) {
    const go = async (e: React.FormEvent) => {
      e.preventDefault(); setBusy(true); setErr('');
      const r = await api<{ token: string }>({ action: 'facLogin', username: u.trim(), password: p });
      setBusy(false); if (!r.ok) { setErr(r.error ?? 'Login failed'); return; }
      sessionStorage.setItem(KEY, r.token); setToken(r.token);
    };
    return (
      <div className="grid min-h-screen place-items-center bg-paper p-5 text-ink">
        <form onSubmit={go} className="w-full max-w-sm rounded-3xl border-[3px] border-ink bg-snow p-8 shadow-[6px_6px_0_#0B1D30]">
          <img src={EVENT.logoSmall} alt="SANKALP 2.0" className="mx-auto h-14 w-auto" />
          <h1 className="mt-5 flex items-center justify-center gap-2 font-head text-2xl font-bold"><GraduationCap size={22} /> Faculty coordinators</h1>
          <p className="mt-1 text-center text-xs text-slate-500">One login per department, given by the organisers.</p>
          <label className="mt-6 block text-xs font-semibold">Username<input className={inp + ' mt-1'} value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" /></label>
          <label className="mt-4 block text-xs font-semibold">Password<input className={inp + ' mt-1'} type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" /></label>
          {err && <p className="mt-4 text-sm font-semibold text-red-600">{err}</p>}
          <button disabled={busy || !u || !p} className="btn-primary mt-6 w-full disabled:opacity-50">{busy && <Loader2 size={16} className="animate-spin" />} Log in</button>
        </form>
      </div>
    );
  }
  const forms = async (rolls?: string[]) => {
    setBusy(true); setMsg(''); const r = await api<{ name: string; data: string; count: number }>({ action: 'facConsentForms', token, rolls }); setBusy(false);
    if (!r.ok) { setMsg(r.error ?? 'Could not make the forms'); return; } savePdf(r.name, r.data); setMsg(`Downloaded ${r.count} filled-in form${r.count === 1 ? '' : 's'}.`);
  };
  const cons = (d?.consent ?? []).filter((x) => (f === 'all' || x.state === (f === 'none' ? '' : f)) && (!q || `${x.name} ${x.roll} ${x.dept}`.toLowerCase().includes(q.toLowerCase())));
  const n = (s: string) => (d?.consent ?? []).filter((x) => x.state === s).length;
  const crew = (d?.crew ?? []).filter((x) => !cq || `${x.name} ${x.roll} ${x.dept} ${x.duty} ${x.place}`.toLowerCase().includes(cq.toLowerCase()));
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-10 border-b-[3px] border-ink bg-snow">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <img src={EVENT.logoSmall} alt="" className="h-10 w-auto" />
          <div className="mr-auto"><p className="font-head text-lg font-bold">SANKALP 2.0 · Faculty coordinators</p><p className="text-xs text-slate-500">{d ? `${d.me.name} · ${d.me.dept === 'ALL' ? 'all departments' : d.me.dept}` : 'Loading…'}</p></div>
          <button onClick={load} className="btn-ghost !py-2" aria-label="Refresh"><RefreshCw size={14} className={busy ? 'animate-spin' : ''} /></button>
          <button onClick={out} className="btn-ghost !py-2"><LogOut size={14} /> Log out</button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-8 px-4 py-6">
        {err && <p className="rounded-xl border-2 border-red-300 bg-red-50 p-3 text-sm text-red-700">{err}</p>}
        {d && <>
          {d.notice && <p className="rounded-2xl border-2 border-ink bg-brand-yellow p-4 text-sm font-semibold">{d.notice}</p>}
          <div className="grid gap-4 md:grid-cols-2">
            <div className={card}>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Where you stay during the hackathon</p>
              <p className="mt-2 flex items-center gap-2 font-head text-3xl font-bold"><MapPin size={26} /> {d.me.place || 'Not decided yet'}</p>
              {d.me.people && <p className="mt-2 text-sm text-slate-600">{d.me.people}</p>}
              {d.me.place && (() => { const l = d.labs.find((x) => x.name === d.me.place); return l ? <p className="mt-2 text-sm text-slate-500">{l.teams} team{l.teams === 1 ? '' : 's'} · {l.students} students{l.note ? ` · ${l.note}` : ''}</p> : null; })()}
            </div>
            <div className={card}>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Faculty coordinators of all departments</p>
              <ul className="mt-2 divide-y divide-ink/10 text-sm">{d.faculty.map((x, i) => <li key={i} className="flex flex-wrap gap-x-2 py-1.5"><b>{x.dept}</b><span className="text-slate-600">{x.people || x.name}</span><span className="ml-auto flex items-center gap-1 text-xs font-semibold"><MapPin size={12} /> {x.place || 'not decided'}</span></li>)}</ul>
            </div>
          </div>

          {!!d.me.members?.length && <MySlots members={d.me.members} dept={d.me.dept} />}

          <section>
            <div className="flex flex-wrap items-center gap-2">
              <p className="mr-auto font-head text-xl font-bold">Consent forms of the student crew{d.me.dept !== 'ALL' ? ` · ${d.me.dept}` : ''}</p>
              <button disabled={busy || !d.consent.length} onClick={() => forms()} className="flex items-center gap-1 rounded-lg border-2 border-ink bg-brand-yellow px-3 py-2 text-xs font-semibold disabled:opacity-50">{busy ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />} Print all forms ({d.consent.length})</button>
              <label className="relative"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className={inp + ' !w-56 pl-8'} placeholder="Name or roll number" value={q} onChange={(e) => setQ(e.target.value)} /></label>
            </div>
            <p className="mt-1 text-xs text-slate-500">These are the students of your department who stay for the 24 hours (chosen by the organisers). Each student gets their form by email. When a student brings the form, please check the parent’s signature and details and <b>sign it as the department faculty coordinator</b>. The student then uploads the signed form, and the organisers verify it and confirm by email. You can see the status and the uploaded form here.</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">{[['all', `All (${d.consent.length})`], ['none', `Not uploaded (${n('')})`], ['submitted', `Uploaded (${n('submitted')})`], ['verified', `Verified (${n('verified')})`]].map(([k, l]) =>
              <button key={k} onClick={() => setF(k)} className={`rounded-full border-2 px-3 py-1 font-semibold ${f === k ? 'border-ink bg-brand-yellow' : 'border-ink/20'}`}>{l}</button>)}
              {msg && <span className="self-center font-semibold text-green-700">{msg}</span>}</div>
            <div className="mt-3 overflow-x-auto rounded-2xl border-2 border-ink bg-snow">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b-2 border-ink text-xs uppercase text-slate-500"><tr>{['Student', 'Role', 'Parent / guardian', 'Stay', 'Status', ''].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-ink/10">
                  {cons.map((x) => (
                    <tr key={x.roll}>
                      <td className="px-3 py-2"><b>{x.name}</b><div className="font-mono text-xs text-slate-500">{x.roll} · {x.dept}</div></td>
                      <td className="px-3 py-2 text-xs">{x.level}</td>
                      <td className="px-3 py-2 text-xs">{x.parentName ? <>{x.parentName} ({x.relation})<a href={'tel:' + x.parentPhone} className="mt-0.5 flex items-center gap-1 font-mono underline"><Phone size={11} /> {x.parentPhone}</a></> : '—'}</td>
                      <td className="px-3 py-2 text-xs">{x.type === 'hostel' ? `Hosteller (${x.hostelFor === 'girls' ? 'girls' : 'boys'}) · ${x.hostel} ${x.room}` : x.type === 'day' ? 'Day scholar' : '—'}</td>
                      <td className={`px-3 py-2 text-xs font-semibold ${stTone[x.state] ?? ''}`}>{stName[x.state] ?? x.state}{x.by && <div className="font-normal text-slate-500">{x.by}</div>}</td>
                      <td className="px-3 py-2"><div className="flex flex-wrap gap-1">
                        <button disabled={busy} onClick={() => forms([x.roll])} className="flex items-center gap-1 rounded-lg border-2 border-ink px-2 py-1 text-xs font-semibold disabled:opacity-50" title="Print this student's form"><Download size={12} /> Form</button>
                        {x.hasFile && <button onClick={() => setSee(x)} className="flex items-center gap-1 rounded-lg border-2 border-ink px-2 py-1 text-xs font-semibold"><Eye size={12} /> Photo</button>}
                      </div></td>
                    </tr>))}
                  {!cons.length && <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-500">{d.consent.length ? 'Nothing here.' : 'No student of your department is in the 24-hour stay list yet.'}</td></tr>}
                </tbody>
              </table>
            </div>
          </section>

          {d.teams && <FacTeams teams={d.teams} title={`Teams ${d.me.dept === 'ALL' ? 'in all labs' : `in ${d.me.place || 'your lab'}`}`} empty={d.me.place ? 'No teams placed in this lab yet.' : 'Your place is not decided yet.'} />}
          {d.crew && <section>
            <div className="flex flex-wrap items-center gap-2">
              <p className="mr-auto font-head text-xl font-bold">Student crew ({d.crew.length})</p>
              <label className="relative"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className={inp + ' !w-56 pl-8'} placeholder="Name, roll, duty, place" value={cq} onChange={(e) => setCq(e.target.value)} /></label>
            </div>
            <div className="mt-3 overflow-x-auto rounded-2xl border-2 border-ink bg-snow">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b-2 border-ink text-xs uppercase text-slate-500"><tr>{['Name', 'Roll no', 'Dept', 'Phone', 'Role', 'Duty · place'].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-ink/10">
                  {crew.map((x) => <tr key={x.roll}><td className="px-3 py-2 font-semibold">{x.name}</td><td className="px-3 py-2 font-mono text-xs">{x.roll}</td><td className="px-3 py-2">{x.dept}</td><td className="px-3 py-2">{x.phone && <a href={'tel:' + x.phone} className="inline-flex items-center gap-1 underline"><Phone size={12} /> {x.phone}</a>}</td><td className="px-3 py-2 text-xs">{x.level}</td><td className="px-3 py-2 text-xs">{[x.duty, x.place].filter(Boolean).join(' · ') || '—'}</td></tr>)}
                </tbody>
              </table>
            </div>
          </section>}
          <p className="text-center text-xs text-slate-500">Please keep students’ and parents’ phone numbers private.</p>
        </>}
      </main>
      {see && <FileModal title={`Consent form · ${see.name} (${see.roll})`} load={async () => { const r = await api<FileData>({ action: 'facConsentFile', token, roll: see.roll }); return r.ok ? r : null; }} onClose={() => setSee(null)}>
        <p className="text-xs text-slate-500">The organisers verify this form and send the confirmation email.</p>
      </FileModal>}
    </div>
  );
}

/** Teams with lab and table, a lab filter and a print of the lab entrance sheet. */
function FacTeams({ teams, title, empty }: { teams: Team[]; title: string; empty: string }) {
  const [lab, setLab] = useState('All'); const [q, setQ] = useState('');
  const labs = [...new Set(teams.map((t) => t.lab).filter(Boolean))].sort();
  const shown = teams.filter((t) => (lab === 'All' || t.lab === lab) && (!q || `${t.teamId} ${t.team} ${t.members.map((m) => m.name).join(' ')}`.toLowerCase().includes(q.toLowerCase())))
    .slice().sort((a, b) => (a.lab ? 0 : 1) - (b.lab ? 0 : 1) || String(a.lab).localeCompare(String(b.lab)) || (a.table || 999) - (b.table || 999) || a.teamId.localeCompare(b.teamId));
  const print = () => printLabSheets(labs.filter((l) => lab === 'All' || l === lab).map((l) => { const ts = teams.filter((t) => t.lab === l); const tbl: Record<string, number> = {}; ts.forEach((t) => { if (t.table) tbl[t.teamId] = t.table; }); return { lab: { name: l }, teams: ts, tbl }; }));
  const box = 'rounded-lg border-2 border-ink bg-snow px-3 py-2 text-sm';
  return (
    <section>
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto font-head text-xl font-bold">{title} ({shown.length})</p>
        {labs.length > 1 && <select className={box} value={lab} onChange={(e) => setLab(e.target.value)} aria-label="Lab"><option value="All">All labs</option>{labs.map((l) => <option key={l}>{l}</option>)}</select>}
        <label className="relative"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className={box + ' w-52 pl-8'} placeholder="Team, ID, member" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        {labs.length > 0 && <button onClick={print} className={box + ' flex items-center gap-1 text-xs font-semibold'}><Printer size={13} /> Print lab sheet</button>}
      </div>
      <div className="mt-3 overflow-x-auto rounded-2xl border-2 border-ink bg-snow">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b-2 border-ink text-xs uppercase text-slate-500"><tr>{['Lab', 'Table', 'Team ID', 'Team', 'Members'].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-ink/10">
            {shown.map((t) => <tr key={t.teamId}>
              <td className="px-3 py-2 text-xs font-semibold">{t.lab ? <span className="flex items-center gap-1"><MapPin size={12} /> {t.lab}</span> : '—'}</td>
              <td className="px-3 py-2 text-center font-head text-lg font-bold">{t.table ? tLabel(t.table, t.tableTo).replace(/^Tables? /, '') : '—'}</td>
              <td className="px-3 py-2 font-mono text-xs">{t.teamId}</td>
              <td className="px-3 py-2 font-semibold">{t.team}<div className="text-xs font-normal text-slate-500">{t.size} members{t.paid ? ' · seat confirmed' : ''}</div></td>
              <td className="px-3 py-2 text-xs">{t.members.map((m, i) => <span key={i}>{i ? ', ' : ''}{m.name}{m.branch ? ` (${m.branch})` : ''}<ChangeTag change={m.change} /></span>)}</td>
            </tr>)}
            {!shown.length && <tr><td colSpan={5} className="px-3 py-6 text-center text-slate-500">{empty}</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Each faculty coordinator of this login with their own slots and venue (set by the organisers). "I am" highlights one. */
function MySlots({ members, dept }: { members: FMember[]; dept: string }) {
  const K = 'sankalp2-faculty-me';
  const [me, setMe] = useState(() => { try { return localStorage.getItem(K) || ''; } catch { return ''; } });
  const pick = (n: string) => { setMe(n); try { localStorage.setItem(K, n); } catch { /* ignore */ } };
  const mine = members.find((m) => m.name === me);
  return (
    <section className="rounded-2xl border-2 border-ink bg-white p-4 shadow-[4px_4px_0_0_#0F1A33]">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto font-head text-xl font-bold">Duty slots and venues{dept !== 'ALL' ? ` · ${dept}` : ''}</p>
        <label className="text-sm">I am&nbsp;<select className="rounded-lg border-2 border-ink/20 px-2 py-1 text-sm" value={me} onChange={(e) => pick(e.target.value)}><option value="">choose your name</option>{members.map((m) => <option key={m.name}>{m.name}</option>)}</select></label>
      </div>
      {mine && <div className="mt-3 rounded-xl border-2 border-ink bg-brand-yellow/60 p-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">Your duty</p>
        <p className="mt-1 flex items-center gap-2 font-head text-2xl font-bold"><MapPin size={20} /> {mine.venue || 'Venue not given yet'}</p>
        <ul className="mt-1 text-sm font-semibold">{mine.slots.length ? mine.slots.map((x, i) => <li key={i}>{fmtDate(x.date)} · {fmtTime(x.from)} – {fmtTime(x.to)}</li>) : <li>Time slot not given yet</li>}</ul>
      </div>}
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="border-b-2 border-ink text-xs uppercase text-slate-500"><tr>{['Faculty', 'Date', 'Time', 'Venue'].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-ink/10">
            {members.flatMap((m) => (m.slots.length ? m.slots : [{ date: '', from: '', to: '' }]).map((x, i) => (
              <tr key={m.name + i} className={m.name === me ? 'bg-brand-yellow/30' : ''}>
                <td className="px-3 py-2 font-semibold">{i === 0 ? m.name : ''}</td>
                <td className="px-3 py-2">{fmtDate(x.date) || '—'}</td>
                <td className="px-3 py-2">{x.from || x.to ? `${fmtTime(x.from)} – ${fmtTime(x.to)}` : '—'}</td>
                <td className="px-3 py-2">{m.venue || '—'}</td>
              </tr>)))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
