import { CheckCircle2, ChevronDown, MapPin, Download, Eye, EyeOff, Headset, IdCard, Loader2, LogOut, Phone, RefreshCw, RotateCcw, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { EVENT } from '../config/event';
import { api } from '../lib/api';
import { tLabel } from '../lib/labSheet';
import { ChangeTag, MemberNote } from '../components/MemberChange';
import { FileModal, type FileData } from '../components/FileView';
import { MovesView, type Moves } from '../components/MovesView';

/* Help desk dashboard. Logins are created by the admin (Admin → Help desk). Changes to contact details or the leader are only requests: the admin approves them. */
type Mem = { index: number; name: string; roll: string; branch: string; batch: string; year: string; section: string; phone: string; email: string; idCard: string; change?: string };
type Chk = { state: 'ok' | 'resubmit' | 'resubmitted'; note?: string; by?: string; at?: string; mailed?: string };
type T = { lab?: string; table?: number; tableTo?: number; teamId: string; team: string; submittedAt: string; problemId: string; problemTitle: string; size: string; status: string; feePaid: boolean; paid?: boolean; mentor: string; mentorDept: string; ppt: string; folder: string; members: Mem[]; memberNote?: string; idCheck?: Record<string, Chk> };
type Data = { name: string; teams: T[]; at: string; moves?: Moves | null; canEditContacts?: boolean; directEdit?: boolean; canEditLeader?: boolean; editScope?: { paid?: boolean; shortlisted?: boolean; waitlisted?: boolean }; pending?: { teamId: string; type: string; details: Record<string, string> }[]; idCheckEnabled?: boolean; resultsPublished?: boolean; resultsShown?: boolean; labs?: { name: string; cap: number; note: string; teams: number; students: number }[] | null };
const chkLabel = (c?: Chk) => (!c ? 'not checked' : c.state === 'ok' ? 'OK' : c.state === 'resubmit' ? (c.mailed ? 'asked to upload again (emailed)' : 'upload again — email waits for admin') : 'uploaded again — check again');
const chkTone = (c?: Chk) => (!c ? 'text-slate-500' : c.state === 'ok' ? 'text-green-700' : c.state === 'resubmit' ? 'text-red-600' : 'text-amber-600');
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
  const [view, setView] = useState<{ t: T; m: Mem } | null>(null); const [idf, setIdf] = useState('all'); const [size, setSize] = useState(0); const [labF, setLabF] = useState('');
  const mark = async (t: T, m: Mem, state: 'ok' | 'resubmit' | '') => {
    let note = '';
    if (state === 'resubmit') { const n = prompt(`Ask ${m.name} (${m.roll}) to upload the ID card again?\nThe email is sent by the admin after a check.\n\nReason (shown to the student):`, 'The photo is not clear — name and roll number must be readable.'); if (n === null) return; note = n; }
    const r = await api<{ idCheck: Record<string, Chk> }>({ action: 'viewerIdMark', token, teamId: t.teamId, index: m.index, state, note });
    if (!r.ok) { setErr(r.error ?? 'Could not save'); return; }
    setD((x) => x && { ...x, teams: x.teams.map((y) => (y.teamId === t.teamId ? { ...y, idCheck: r.idCheck } : y)) });
  };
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
    const idOk = (t: T) => { if (idf === 'all') return true; const st = t.members.map((m) => t.idCheck?.['M' + m.index]?.state ?? 'none'); return idf === 'todo' ? st.some((x) => x === 'none' || x === 'resubmitted') : st.some((x) => x === idf); };
    return (d?.teams ?? []).filter((t) => (status === 'All' || t.status === status || (status === 'Paid (seat confirmed)' && t.status === 'Shortlisted' && t.feePaid)) && idOk(t) && (!size || t.members.length === size) && (!labF || t.lab === labF) && (!s || [t.teamId, t.team, t.problemId, t.problemTitle, ...t.members.flatMap((m) => [m.name, m.roll, m.phone, m.email])].join(' ').toLowerCase().includes(s)));
  }, [d, q, status, idf, size, labF]);
  if (!token) return <Login onIn={setToken} />;
  const statuses = ['All', ...Array.from(new Set((d?.teams ?? []).map((t) => t.status))), 'Paid (seat confirmed)'];
  const people = (d?.teams ?? []).reduce((a, t) => a + t.members.length, 0);
  const slT = (d?.teams ?? []).filter((t) => t.status === 'Shortlisted'); const paidT = slT.filter((t) => t.feePaid);
  const slP = slT.reduce((a, t) => a + t.members.length, 0); const paidP = paidT.reduce((a, t) => a + t.members.length, 0);
  const toFix = slT.flatMap((t) => t.members.filter((m) => t.idCheck?.['M' + m.index]?.state === 'resubmit').map((m) => `${m.roll} (${t.teamId})`));
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-10 border-b-[3px] border-ink bg-snow">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <img src={EVENT.logoSmall} alt="" className="h-10 w-auto" />
          <div className="mr-auto"><p className="font-head text-lg font-bold">Help desk · registered teams</p><p className="text-xs text-slate-500">{d ? `${d.name} · ${d.directEdit ? 'can edit email / phone' : 'view only'} · updated ${when(d.at)}` : 'Loading…'}</p></div>
          <button onClick={load} className="btn-ghost !py-2"><RefreshCw size={14} className={busy ? 'animate-spin' : ''} /> Refresh</button>
          {d && <button onClick={() => csv(list)} className="btn-ghost !py-2"><Download size={14} /> Download list</button>}
          <button onClick={out} className="btn-ghost !py-2"><LogOut size={14} /> Log out</button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        {err && <p className="mb-4 rounded-xl border-2 border-red-300 bg-red-50 p-3 text-sm text-red-700">{err}</p>}
        <div className="grid gap-3 sm:grid-cols-5">
          {[['Teams registered', d ? `${d.teams.length} · ${people} students` : '–'], ['Shortlisted', d ? `${slT.length} · ${slP} students` : '–'], ['Paid · seat confirmed', d ? `${paidT.length} · ${paidP} students` : '–'], ['ID cards to upload again', d ? toFix.length : '–'], ['Shown', list.length]].map(([l, v]) => (
            <div key={l as string} className="rounded-2xl border-2 border-ink bg-snow p-4"><p className="text-xs font-semibold text-slate-500">{l}</p><p className="font-head text-3xl font-bold">{v}</p></div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-3">
          {[2, 3, 4].map((n) => { const ts = (d?.teams ?? []).filter((t) => t.members.length === n); return (
            <button key={n} onClick={() => setSize(size === n ? 0 : n)} className={`rounded-2xl border-2 border-ink p-3 text-left ${size === n ? 'bg-brand-yellow' : 'bg-snow hover:bg-paper'}`}>
              <p className="text-xs font-semibold text-slate-500">{n}-member teams</p>
              <p className="font-head text-2xl font-bold">{d ? ts.length : '–'}</p>
              <p className="text-xs text-slate-500">{d ? `${ts.filter((t) => t.status === 'Shortlisted').length} shortlisted · ${size === n ? 'showing · click to clear' : 'click to show'}` : ''}</p>
            </button>); })}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <label className="relative min-w-[240px] flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search team, ID, name, roll no, phone, email…" className={inp + ' pl-9'} /></label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={inp + ' !w-auto'}>{statuses.map((s) => <option key={s}>{s}</option>)}</select>
          <select value={size} onChange={(e) => setSize(Number(e.target.value))} className={inp + ' !w-auto'} aria-label="Team size"><option value={0}>All team sizes</option>{[2, 3, 4].map((n) => <option key={n} value={n}>{n}-member teams</option>)}</select>
          {d?.idCheckEnabled && <select value={idf} onChange={(e) => setIdf(e.target.value)} className={inp + ' !w-auto'} aria-label="ID card check filter"><option value="all">All ID cards</option><option value="todo">Not checked / uploaded again</option><option value="resubmit">Asked to upload again</option><option value="ok">Checked OK</option></select>}
        </div>
        {d?.labs && <div className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-5">{d.labs.map((l) => (
          <button key={l.name} onClick={() => setLabF(labF === l.name ? '' : l.name)} className={`rounded-2xl border-2 border-ink p-3 text-left ${labF === l.name ? 'bg-brand-yellow' : 'bg-snow hover:bg-paper'}`}>
            <p className="flex items-center gap-1 text-xs font-semibold text-slate-500"><MapPin size={12} /> {l.name}</p><p className="font-head text-xl font-bold">{l.teams} team{l.teams === 1 ? '' : 's'}</p><p className="text-xs text-slate-500">{l.students} / {l.cap} students{l.note ? ` · ${l.note}` : ''}</p>
          </button>))}</div>}
        {d?.moves && <details className="mt-4 rounded-2xl border-2 border-ink bg-snow p-3" open><summary className="cursor-pointer font-head text-lg font-bold">Dropped and moved teams <span className="text-sm font-normal text-slate-600">· {d.moves.dropped.length} dropped · {d.moves.movedUp.length} moved up · {d.moves.movedBack.length} moved to the waitlist</span></summary><div className="mt-3"><MovesView m={d.moves} /></div></details>}
        {d && !d.resultsShown && <p className="mt-3 rounded-xl border-2 border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">Round 1 results are not shared with the help desk yet, so every team shows as “Submitted”. The admin turns this on after the results are confirmed.</p>}
        {d?.idCheckEnabled ? (
          <p className="mt-3 rounded-xl border-2 border-ink/20 bg-snow p-3 text-xs">ID card check is ON for shortlisted teams: open a team → <b>View</b> each ID card → <b>OK</b> or <b>Upload again</b>. Students asked to upload again get an email (sent by the admin) and re-upload on the website.{toFix.length > 0 && <> Roll numbers to upload again: <b className="font-mono">{toFix.join(', ')}</b></>}</p>
        ) : <p className="mt-3 text-xs text-slate-500">ID cards are view only. The admin turns on ID card checking after shortlisting.</p>}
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
                  <span className="text-xs text-slate-500">{t.problemId} · {t.members.length} members</span><MemberNote note={t.memberNote} />
                  <span className={`rounded px-2 py-0.5 text-xs font-semibold ${tone(t.status)}`}>{t.status}</span>
                  {t.status === 'Shortlisted' && <span className={`rounded px-2 py-0.5 text-xs font-semibold ${t.feePaid ? 'bg-green-600 text-white' : 'bg-red-100 text-red-700'}`}>{t.feePaid ? 'Paid · seat confirmed' : 'Not paid'}</span>}
                  {t.lab && <span className="flex items-center gap-1 rounded bg-brand-yellow px-2 py-0.5 text-xs font-semibold"><MapPin size={12} /> {t.lab}{t.table ? ` · ${tLabel(t.table, t.tableTo)}` : ''}</span>}
                  {lead && <span className="ml-auto text-xs text-slate-500">Leader: <b>{lead.name}</b>{lead.phone && <> · {lead.phone}</>}</span>}
                  <ChevronDown size={16} className={`transition ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div className="border-t-2 border-ink/10 bg-paper/60 px-4 py-4 text-sm">
                    <p><b>Problem:</b> {t.problemId} — {t.problemTitle}</p>
                    <p className="mt-1 text-xs text-slate-500">Submitted {when(t.submittedAt)} · Fee paid: {t.feePaid ? 'Yes' : 'No'}{t.mentor && <> · Mentor: {t.mentor}{t.mentorDept && ` (${t.mentorDept})`}</>}</p>

                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full min-w-[720px] text-left text-xs">
                        <thead className="text-slate-500"><tr>{['', 'Name', 'Roll no', 'Branch · Year · Sec', 'Batch', 'Phone', 'Email', 'ID card', ...(d?.idCheckEnabled && t.status === 'Shortlisted' ? ['Check'] : [])].map((h) => <th key={h} className="px-2 py-1.5">{h}</th>)}</tr></thead>
                        <tbody className="divide-y divide-ink/10">
                          {t.members.map((m, i) => (
                            <tr key={i}>
                              <td className="px-2 py-1.5 font-semibold">{i === 0 ? 'Leader' : 'M' + (i + 1)}</td>
                              <td className="px-2 py-1.5 font-semibold">{m.name}<ChangeTag change={m.change} /></td>
                              <td className="px-2 py-1.5 font-mono">{m.roll}</td>
                              <td className="px-2 py-1.5">{[m.branch, m.year, m.section].filter(Boolean).join(' · ')}</td>
                              <td className="px-2 py-1.5">{m.batch}</td>
                              <td className="px-2 py-1.5">{m.phone && <a href={'tel:' + m.phone} className="inline-flex items-center gap-1 underline"><Phone size={11} />{m.phone}</a>}</td>
                              <td className="px-2 py-1.5">{m.email && <a href={'mailto:' + m.email} className="underline">{m.email}</a>}</td>
                              <td className="px-2 py-1.5">{m.idCard && <button onClick={() => setView({ t, m })} className="inline-flex items-center gap-1 font-semibold underline"><IdCard size={12} /> View</button>}</td>
                              {d?.idCheckEnabled && t.status === 'Shortlisted' && (() => { const c = t.idCheck?.['M' + m.index]; return (
                                <td className="px-2 py-1.5">
                                  <span className={`block font-semibold ${chkTone(c)}`} title={c?.note}>{chkLabel(c)}{c?.by ? ` · ${c.by}` : ''}</span>
                                  <span className="mt-1 flex gap-1">
                                    <button onClick={() => mark(t, m, 'ok')} className="rounded border border-green-600 px-1.5 py-0.5 text-[11px] text-green-700"><CheckCircle2 size={10} className="inline" /> OK</button>
                                    <button onClick={() => mark(t, m, 'resubmit')} className="rounded border border-red-500 px-1.5 py-0.5 text-[11px] text-red-600"><RotateCcw size={10} className="inline" /> Upload again</button>
                                    {c && <button onClick={() => mark(t, m, '')} className="rounded border border-black/20 px-1.5 py-0.5 text-[11px] text-slate-500">Clear</button>}
                                  </span>
                                </td>); })()}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {((d?.canEditContacts && inScope(t, d)) || d?.canEditLeader) && <DeskChange token={token} t={t} d={d} onDone={load} />}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-8 text-center text-xs text-slate-500">This page is view only, except what the admin turns on (ID card check, email / phone edits). Marks are never shown here. Please do not share these contact details outside the organising team.</p>
        {view && <FileModal title={`${view.t.teamId} · ID card of ${view.m.name} (${view.m.roll})`} onClose={() => setView(null)} load={async () => { const r = await api<FileData & { expired?: boolean }>({ action: 'viewerIdCard', token, teamId: view.t.teamId, index: view.m.index }); if (!r.ok) throw new Error(r.error ?? 'Could not load'); return r; }}>
          {d?.idCheckEnabled && view.t.status === 'Shortlisted' && <span className="flex flex-wrap items-center gap-2 text-xs">Check: <button onClick={() => { mark(view.t, view.m, 'ok'); setView(null); }} className="rounded border border-green-600 px-2 py-0.5 text-green-700">OK</button><button onClick={() => { mark(view.t, view.m, 'resubmit'); setView(null); }} className="rounded border border-red-500 px-2 py-0.5 text-red-600">Upload again</button></span>}
        </FileModal>}
      </main>
    </div>
  );
}

/** Admin can limit contact changes to paid / shortlisted / waitlisted teams (none ticked = every team). The server checks again. */
function inScope(t: T, d: Data) {
  const o = d.editScope ?? {}; if (!o.paid && !o.shortlisted && !o.waitlisted) return true;
  return (!!o.paid && (t.feePaid || !!t.paid)) || (!!o.shortlisted && t.status === 'Shortlisted') || (!!o.waitlisted && t.status === 'Waitlisted');
}

/** Help desk: ask to change a member's email / phone, or the team leader. The admin approves before anything changes. */
function DeskChange({ token, t, d, onDone }: { token: string; t: T; d: Data; onDone: () => void }) {
  const canContact = !!d.canEditContacts && inScope(t, d);
  const [kind, setKind] = useState<'contact' | 'leader'>(canContact ? 'contact' : 'leader');
  const [idx, setIdx] = useState(0); const [email, setEmail] = useState(''); const [phone, setPhone] = useState(''); const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  const pend = (d.pending ?? []).filter((p) => p.teamId === t.teamId);
  const send = async () => {
    setMsg(''); setBusy(true);
    try { const r = await api({ action: 'viewerChangeReq', token, teamId: t.teamId, index: idx, kind, email, phone, reason }); if (!r.ok) throw new Error(r.error);
      setMsg(kind === 'contact' && d.directEdit ? 'Saved. The new details are in the team record now.' : 'Sent to the admin for approval. Nothing changes until the admin approves.'); setEmail(''); setPhone(''); setReason(''); onDone(); }
    catch (e) { setMsg(e instanceof Error ? e.message : 'Could not send.'); } finally { setBusy(false); }
  };
  const box = 'rounded-lg border border-black/25 bg-snow px-3 py-2 text-sm text-ink placeholder:text-slate-500 [color-scheme:light] focus:border-ink focus:outline-none';
  return (
    <div className="mt-4 rounded-xl border-2 border-dashed border-ink/20 p-3 text-xs">
      <p className="font-semibold">{d.directEdit ? 'Edit details' : 'Ask the admin to change details'}</p>
      {d.directEdit && <p className="mt-1 text-slate-600">You can change a member’s email and phone number directly. Every change is recorded with your name. A team leader change still needs the admin.</p>}
      {pend.map((p, i) => <p key={i} className="mt-1 rounded bg-amber-100 px-2 py-1 text-amber-800">Waiting for admin: {p.type} — {p.details.name}{p.details.email ? ` · email → ${p.details.email}` : ''}{p.details.phone ? ` · phone → ${p.details.phone}` : ''}</p>)}
      <div className="mt-2 flex flex-wrap gap-2">
        {canContact && <button onClick={() => setKind('contact')} className={`rounded-full border px-3 py-1 ${kind === 'contact' ? 'border-ink bg-ink text-snow' : 'border-black/20'}`}>Email / phone</button>}
        {d.canEditLeader && <button onClick={() => setKind('leader')} className={`rounded-full border px-3 py-1 ${kind === 'leader' ? 'border-ink bg-ink text-snow' : 'border-black/20'}`}>Change team leader</button>}
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <select className={box} value={idx} onChange={(e) => setIdx(Number(e.target.value))}>
          <option value={0} className="bg-snow text-ink">{kind === 'leader' ? 'New team leader…' : 'Member…'}</option>
          {t.members.filter((m) => kind === 'contact' || m.index !== 1).map((m) => <option key={m.index} value={m.index} className="bg-snow text-ink">{m.name} ({m.roll})</option>)}
        </select>
        {kind === 'contact' && !!idx && (() => { const m = t.members.find((x) => x.index === idx); return m ? <p className="text-slate-600 sm:col-span-2">Now: <b className="text-ink">{m.email || '—'}</b> · <b className="text-ink">{m.phone || '—'}</b></p> : null; })()}
        {kind === 'contact' && <><input className={box} type="email" placeholder="New email (leave empty to keep)" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className={box} inputMode="numeric" placeholder="New phone (leave empty to keep)" value={phone} onChange={(e) => setPhone(e.target.value)} /></>}
        <input className={box + ' sm:col-span-2'} placeholder="Reason (for example: student says the email in the form is wrong)" value={reason} onChange={(e) => setReason(e.target.value)} />
      </div>
      <button onClick={send} disabled={busy || !idx || !reason.trim()} className="mt-2 rounded-lg bg-ink px-3 py-1.5 font-semibold text-snow disabled:opacity-40">{busy ? <Loader2 size={12} className="inline animate-spin" /> : null} {kind === 'contact' && d.directEdit ? 'Save email / phone' : 'Send to admin for approval'}</button>
      {msg && <p className="mt-1 text-slate-600">{msg}</p>}
    </div>
  );
}
