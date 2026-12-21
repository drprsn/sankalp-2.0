import { askPassword } from '../lib/askPassword';
import { CheckCircle2, Download, Eye, KeyRound, Loader2, Mail, Phone, PhoneCall, RefreshCw, RotateCcw, Save, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { SendPreviewModal } from './EmailsTab';
import { FileModal, type FileData } from '../components/FileView';

type Call = <T = Record<string, unknown>>(body: Record<string, unknown>) => Promise<(T & { ok: boolean }) | null>;
type SaveKey = (key: string, value: unknown) => Promise<boolean>;
type Cfg = Record<string, unknown> & { settings?: Record<string, unknown> };
export type CRow = {
  teamId: string; team: string; index: number; name: string; roll: string; branch: string; year: string; phone: string; email: string;
  type: string; parentName: string; relation: string; parentPhone: string; hostel: string; room: string; state: string; note: string; by: string;
  uploadedAt: string; mailedAt: string; remindedAt: string; hasFile: boolean; calls: { at: string; by: string; reached: boolean; note: string }[];
};
export type CData = { rows: CRow[]; summary: Record<string, number>; due: string };
const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const dt = (s: string) => { const d = new Date(s); return s && !isNaN(+d) ? d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—'; };
const stLabel: Record<string, string> = { '': 'Not uploaded', submitted: 'Uploaded — to check', verified: 'Verified', redo: 'Asked to upload again' };
const stTone: Record<string, string> = { '': 'text-slate-500', submitted: 'text-amber-600', verified: 'text-green-700', redo: 'text-red-600' };

/**
 * The consent tracking table, shared by Admin → Consent forms and the consent team page (/consent): who uploaded,
 * day scholar or hosteller, parent's name and phone (tap to call), the uploaded form (opened through the backend),
 * Verify / Ask again, and a log of calls to parents.
 */
export function ConsentBoard({ load, update, file, refreshEvery }: {
  load: () => Promise<CData | null>; update: (r: CRow, op: 'verify' | 'redo' | 'call', extra?: Record<string, unknown>) => Promise<boolean>;
  file: (r: CRow) => Promise<FileData | null>; refreshEvery?: number;
}) {
  const [d, setD] = useState<CData | null>(null); const [busy, setBusy] = useState(false); const [q, setQ] = useState(''); const [f, setF] = useState('all'); const [see, setSee] = useState<CRow | null>(null);
  const reload = useCallback(async () => { setBusy(true); const r = await load(); if (r) setD(r); setBusy(false); }, [load]);
  useEffect(() => { reload(); if (!refreshEvery) return; const t = setInterval(reload, refreshEvery * 1000); return () => clearInterval(t); }, [reload, refreshEvery]);
  const rows = useMemo(() => (d?.rows ?? []).filter((r) => (f === 'all' || (f === 'none' ? !r.state : f === 'nocall' ? !r.calls.length : f === 'hostel' ? r.type === 'hostel' : r.state === f))
    && (!q || `${r.teamId} ${r.team} ${r.name} ${r.roll} ${r.parentName} ${r.parentPhone} ${r.branch}`.toLowerCase().includes(q.toLowerCase()))), [d, q, f]);
  const act = async (r: CRow, op: 'verify' | 'redo' | 'call') => {
    let extra: Record<string, unknown> = {};
    if (op === 'redo') { const n = prompt(`Ask ${r.name} (${r.roll}) to upload the consent form again. Reason (shown to the student):`, 'The form is not fully signed or the photo is not clear.'); if (n === null) return; extra = { note: n }; }
    if (op === 'call') { const reached = confirm(`Call to ${r.relation || 'parent'} of ${r.name}: ${r.parentPhone || 'no number'}\n\nOK = spoke to the parent · Cancel = could not reach`); const n = prompt('Note about the call (optional):', reached ? 'Parent informed about the 24-hour event.' : 'Not reachable.'); if (n === null) return; extra = { reached, note: n }; }
    if (await update(r, op, extra)) await reload();
  };
  const csv = () => {
    const head = ['Team ID', 'Team', 'Name', 'Roll no', 'Branch', 'Year', 'Student phone', 'Type', 'Hostel', 'Room', 'Parent', 'Relation', 'Parent phone', 'Status', 'Checked by', 'Uploaded', 'Calls'];
    const body = (d?.rows ?? []).map((r) => [r.teamId, r.team, r.name, r.roll, r.branch, r.year, r.phone, r.type === 'hostel' ? 'Hosteller' : r.type === 'day' ? 'Day scholar' : '', r.hostel, r.room, r.parentName, r.relation, r.parentPhone, stLabel[r.state] ?? r.state, r.by, dt(r.uploadedAt), r.calls.map((c) => `${dt(c.at)} ${c.by} ${c.reached ? 'reached' : 'not reached'} ${c.note}`).join(' | ')]);
    const text = [head, ...body].map((l) => l.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv' })), download: 'sankalp-consent-forms.csv' }).click();
  };
  const s = d?.summary ?? {};
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {[['Students', s.students], ['Emailed', s.mailed], ['To check', s.submitted], ['Verified', s.verified], ['Upload again', s.redo], ['Not yet', s.notYet], ['Parents called', s.called]].map(([l, v]) => (
          <div key={String(l)} className="rounded-2xl border-2 border-ink bg-snow p-3"><p className="font-display text-2xl font-bold">{v ?? '–'}</p><p className="text-xs text-slate-500">{l}</p></div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input className={inp + ' max-w-xs'} placeholder="Search student, roll, parent, team…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={inp + ' !w-auto'} value={f} onChange={(e) => setF(e.target.value)} aria-label="Filter">
          <option value="all">All students</option><option value="none">Not uploaded</option><option value="submitted">To check</option><option value="redo">Asked to upload again</option><option value="verified">Verified</option><option value="nocall">Parent not called yet</option><option value="hostel">Hostellers</option>
        </select>
        <button onClick={reload} className="btn-ghost !py-2 text-xs"><RefreshCw size={12} className={busy ? 'animate-spin' : ''} /> Refresh</button>
        <button onClick={csv} disabled={!d?.rows.length} className="btn-ghost !py-2 text-xs disabled:opacity-40"><Download size={12} /> CSV</button>
        <span className="text-xs text-slate-500">Showing {rows.length}{d?.due ? ` · last date ${dt(d.due)}` : ''}</span>
      </div>
      <div className="mt-3 overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[1050px] text-left text-sm">
          <thead className="bg-white/5 text-xs uppercase tracking-wider text-slate-400"><tr>{['Student', 'Team', 'Day scholar / hosteller', 'Parent / guardian', 'Form', 'Calls', 'Actions'].map((h) => <th key={h} className="px-3 py-3">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-white/5">
            {rows.map((r) => (
              <tr key={r.teamId + r.index}>
                <td className="px-3 py-2"><b>{r.name}</b><div className="font-mono text-xs text-slate-400">{r.roll} · {r.branch} {r.year}</div>{r.phone && <a href={'tel:' + r.phone} className="text-xs underline">{r.phone}</a>}</td>
                <td className="px-3 py-2 text-xs"><span className="font-mono">{r.teamId}</span><div>{r.team}</div></td>
                <td className="px-3 py-2 text-xs">{r.type === 'hostel' ? <>Hosteller<div className="text-slate-400">{r.hostel} · room {r.room}</div></> : r.type === 'day' ? 'Day scholar' : '—'}</td>
                <td className="px-3 py-2 text-xs">{r.parentName ? <>{r.parentName} <span className="text-slate-400">({r.relation})</span></> : '—'}{r.parentPhone && <div><a href={'tel:' + r.parentPhone} className="inline-flex items-center gap-1 font-semibold underline"><Phone size={11} /> {r.parentPhone}</a></div>}</td>
                <td className={`px-3 py-2 text-xs font-semibold ${stTone[r.state] ?? ''}`}>{stLabel[r.state] ?? r.state}{r.by && <div className="font-normal text-slate-400">by {r.by}</div>}{r.uploadedAt && <div className="font-normal text-slate-400">{dt(r.uploadedAt)}</div>}{r.state === 'redo' && r.note && <div className="font-normal text-slate-400">{r.note}</div>}{!r.mailedAt && <div className="font-normal text-amber-600">form not emailed yet</div>}</td>
                <td className="px-3 py-2 text-xs">{r.calls.length ? r.calls.slice(-2).map((c, i) => <div key={i} className={c.reached ? 'text-green-700' : 'text-red-600'} title={c.note}>{dt(c.at)} · {c.reached ? 'reached' : 'no answer'} · {c.by.replace(/ \(.*\)$/, '')}</div>) : <span className="text-slate-400">not called</span>}</td>
                <td className="px-3 py-2"><div className="flex flex-wrap gap-1">
                  {r.hasFile && <button onClick={() => setSee(r)} className="btn-ghost !px-2 !py-1 text-xs"><Eye size={12} /> Form</button>}
                  {r.hasFile && r.state !== 'verified' && <button onClick={() => act(r, 'verify')} className="btn-primary !px-2 !py-1 text-xs"><CheckCircle2 size={12} /> Verify</button>}
                  {r.hasFile && <button onClick={() => act(r, 'redo')} className="btn-ghost !px-2 !py-1 text-xs"><RotateCcw size={12} /> Ask again</button>}
                  <button onClick={() => act(r, 'call')} className="btn-ghost !px-2 !py-1 text-xs"><PhoneCall size={12} /> Log call</button>
                </div></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={7} className="px-3 py-10 text-center text-slate-400">{busy && !d ? 'Loading…' : 'No students here. Consent forms are for students of shortlisted teams whose fee is paid.'}</td></tr>}
          </tbody>
        </table>
      </div>
      {see && <FileModal title={`Consent form · ${see.name} (${see.roll}) · ${see.teamId}`} load={() => file(see)} onClose={() => setSee(null)}>
        <span className="flex flex-wrap items-center gap-2 text-xs">{see.type === 'hostel' ? `Hosteller · ${see.hostel} · room ${see.room}` : 'Day scholar'} · {see.parentName} ({see.relation}) · {see.parentPhone}
          {see.state !== 'verified' && <button onClick={async () => { await act(see, 'verify'); setSee(null); }} className="rounded border border-green-600 px-2 py-0.5 text-green-700">Verify</button>}
          <button onClick={async () => { await act(see, 'redo'); setSee(null); }} className="rounded border border-red-500 px-2 py-0.5 text-red-600">Ask again</button></span>
      </FileModal>}
    </div>
  );
}

const TEXT_FIELDS: [string, string, number][] = [['title', 'Title', 1], ['intro', 'Line under the title (event and dates)', 2], ['body', 'Main text — placeholders: {studentName} {roll} {branch} {year} {teamId} {teamName}', 9], ['medical', 'Medicines and health box (help desk numbers are added below it on the form)', 3], ['hostel', 'Hosteller box', 2], ['parentContact', 'Parent mobile number line', 1], ['parentSign', 'Parent signature line', 2], ['wardenSign', 'Warden signature line', 2], ['studentSign', 'Student signature line', 1]];

/** Admin → Consent forms: the form text, emails to students, tracking, consent team logins. */
export function ConsentTab({ call, cfg, saveKey, saveSettings }: { call: Call; cfg: Cfg; saveKey: SaveKey; saveSettings: (s: Record<string, unknown>) => Promise<void> }) {
  const st = cfg.settings ?? {}; const on = st.consentEnabled === true || String(st.consentEnabled) === 'true';
  const [text, setText] = useState<Record<string, string>>(() => ({ ...((cfg.consentText as Record<string, string>) ?? {}) }));
  const [html, setHtml] = useState(''); const [msg, setMsg] = useState(''); const [tick, setTick] = useState(0);
  const [pv, setPv] = useState<{ key: 'consentForm' | 'consentReminder'; ids: string[] } | null>(null); const [rows, setRows] = useState<CRow[]>([]);
  const preview = async () => { const r = await call<{ html: string }>({ action: 'consentPreview' }); if (r) setHtml(r.html); };
  useEffect(() => { preview(); call<CData>({ action: 'consentList' }).then((r) => r && setRows(r.rows)); }, [tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async () => { const clean = Object.fromEntries(Object.entries(text).filter(([, v]) => String(v).trim())); if (await saveKey('consentText', clean)) { setMsg('Form text saved.'); setTick((x) => x + 1); } };
  const teamsNotMailed = [...new Set(rows.filter((r) => !r.mailedAt).map((r) => r.teamId))];
  const teamsPending = [...new Set(rows.filter((r) => r.state !== 'verified' && r.state !== 'submitted').map((r) => r.teamId))];
  const send = async (key: string, ids: string[]) => { const r = await call<{ sent: number; failed: number; quotaLeft: number }>({ action: 'sendTemplate', key, teamIds: ids }); if (r) setMsg(`Teams emailed: ${r.sent}${r.failed ? ` · not sent: ${r.failed}` : ''} · email quota left today: ${r.quotaLeft}.`); setTick((x) => x + 1); };
  const load = useCallback(async () => (await call<CData>({ action: 'consentList' })) as CData | null, [call, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xl font-semibold">Consent forms</p>
        <p className="mt-1 text-sm text-slate-400">For every student of a shortlisted team whose fee is paid. 1) Write the form text (preview on the right). 2) Email each student their own form (PDF attached) — you see the email first. 3) Students fill in day scholar / hosteller, the parent’s name and mobile, and upload the signed form on the website (Register → Team status). 4) You or the consent team (logins below, page /consent) check each form, ask again if needed, and call parents.</p>
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-sm">
          <span>Upload on website: <b className={on ? 'text-brand-lime' : 'text-amber-300'}>{on ? 'OPEN' : 'closed'}</b></span>
          <button onClick={() => saveSettings({ ...st, consentEnabled: !on })} className="btn-ghost !px-3 !py-1.5 text-xs">{on ? 'Close' : 'Open'}</button>
          <span className="hidden h-5 w-px bg-white/15 sm:block" />
          <button disabled={!teamsNotMailed.length} onClick={() => setPv({ key: 'consentForm', ids: teamsNotMailed })} className="btn-primary !px-3 !py-1.5 text-xs disabled:opacity-40"><Mail size={12} /> Email the form to students not emailed yet ({rows.filter((r) => !r.mailedAt).length})</button>
          <button disabled={!teamsPending.length} onClick={() => setPv({ key: 'consentReminder', ids: teamsPending })} className="btn-ghost !px-3 !py-1.5 text-xs disabled:opacity-40"><Mail size={12} /> Reminder to students without a form ({rows.filter((r) => r.state !== 'verified' && r.state !== 'submitted').length})</button>
          {msg && <span className="text-xs text-brand-lime">{msg}</span>}
        </div>
        {!on && <p className="mt-2 text-xs text-amber-600">Open the upload on the website before emailing the forms. Set the last date in Settings → Consent forms.</p>}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <p className="font-semibold">Form text</p>
          {TEXT_FIELDS.map(([k, l, rowsN]) => (
            <label key={k} className="block text-xs text-slate-400">{l}
              <textarea className={inp + ' mt-1 font-mono text-[12px]'} rows={rowsN} placeholder="(built-in text — type to change)" value={text[k] ?? ''} onChange={(e) => setText({ ...text, [k]: e.target.value })} /></label>
          ))}
          <div className="flex gap-2"><button onClick={save} className="btn-primary !py-2"><Save size={14} /> Save form text</button><button onClick={preview} className="btn-ghost !py-2"><Eye size={14} /> Refresh preview</button></div>
          <p className="text-xs text-slate-500">Leave a box empty to use the built-in text. The PDF is made for each student with their name, roll number, branch, year and team.</p>
        </div>
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-snow">
          <p className="border-b bg-navy-800 px-3 py-2 text-xs text-slate-500">Preview (the PDF looks like this)</p>
          {html ? <iframe title="Consent form preview" srcDoc={html} className="h-[640px] w-full bg-snow" sandbox="" /> : <p className="flex items-center gap-2 p-4 text-sm text-slate-500"><Loader2 size={14} className="animate-spin" /> Loading…</p>}
        </div>
      </div>

      <ConsentBoard key={tick} load={load} refreshEvery={120}
        update={async (r, op, extra) => !!(await call({ action: 'consentAdminUpdate', teamId: r.teamId, index: r.index, op, ...(extra ?? {}) }))}
        file={async (r) => (await call<FileData>({ action: 'adminFile', teamId: r.teamId, what: 'consent', index: r.index })) as FileData | null} />

      <Logins call={call} kind="consentTeam" title="Consent team logins" page="/consent" help="Organisers or coordinators chosen by you. They see the consent tracking table above at /consent: open uploaded forms, Verify / Ask again, call parents and log each call. They cannot change anything else." />

      {pv && <SendPreviewModal fresh call={call} saveKey={saveKey} note={pv.key === 'consentForm' ? 'One email to EACH student of these teams, with their own consent form attached as a PDF.' : 'Reminder to each student of these teams who has not uploaded the form yet.'}
        items={[{ key: pv.key, count: pv.ids.length, teamIds: pv.ids }]} onClose={(go) => { const x = pv; setPv(null); if (go) send(x.key, x.ids); }} />}
    </div>
  );
}

type U = { username: string; name: string; active: boolean; created: string };
/** Logins made by the admin for another team (passwords are stored only as salted hashes). */
export function Logins({ call, kind, title, page, help }: { call: Call; kind: string; title: string; page: string; help: string }) {
  const [users, setUsers] = useState<U[] | null>(null); const [n, setN] = useState({ name: '', username: '', password: '' }); const [msg, setMsg] = useState('');
  const load = useCallback(async () => { const r = await call<{ users: U[] }>({ action: 'listLogins', kind }); if (r) setUsers(r.users); }, [call, kind]);
  useEffect(() => { load(); }, [load]);
  const save = async (u: Partial<U> & { password?: string }) => { const r = await call({ action: 'saveLogin', kind, ...u }); if (r) { setMsg('Saved.'); await load(); return true; } return false; };
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <p className="flex items-center gap-2 font-display text-lg font-semibold"><KeyRound size={18} /> {title}</p>
      <p className="mt-1 text-xs text-slate-400">{help} Page: <b>{window.location.origin}{page}</b></p>
      <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-[1fr_1fr_1fr_auto]">
        <input className={inp} placeholder="Name" value={n.name} onChange={(e) => setN({ ...n, name: e.target.value })} />
        <input className={inp} placeholder="Username" value={n.username} onChange={(e) => setN({ ...n, username: e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, '') })} />
        <input className={inp} type="password" placeholder="Password (min 6)" value={n.password} onChange={(e) => setN({ ...n, password: e.target.value })} autoComplete="new-password" />
        <button disabled={!n.username || n.password.length < 6} onClick={async () => { if (await save(n)) setN({ name: '', username: '', password: '' }); }} className="btn-primary !py-2 disabled:opacity-40">Add login</button>
      </div>
      {msg && <p className="mt-2 text-xs text-brand-lime">{msg}</p>}
      <ul className="mt-3 divide-y divide-white/5 text-sm">
        {(users ?? []).map((u) => (
          <li key={u.username} className="flex flex-wrap items-center gap-3 py-2">
            <span className="font-semibold">{u.name}</span><span className="font-mono text-xs text-slate-400">{u.username}</span>
            <span className={`text-xs ${u.active ? 'text-brand-lime' : 'text-slate-500'}`}>{u.active ? 'Active' : 'Turned off'}</span><span className="flex-1" />
            <button onClick={() => save({ username: u.username, name: u.name, active: !u.active })} className="btn-ghost !px-3 !py-1 text-xs">{u.active ? 'Turn off' : 'Turn on'}</button>
            <button onClick={async () => { const pw = await askPassword(`New password for ${u.username} (min 6 characters):`); if (pw) await save({ username: u.username, name: u.name, active: u.active, password: pw }); }} className="btn-ghost !px-3 !py-1 text-xs">Reset password</button>
            <button onClick={async () => { if (confirm(`Remove the login ${u.username}?`)) { await call({ action: 'deleteLogin', kind, username: u.username }); await load(); } }} className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:text-red-300" title="Remove"><Trash2 size={14} /></button>
          </li>
        ))}
        {users && !users.length && <li className="py-3 text-xs text-slate-400">No logins yet.</li>}
      </ul>
    </div>
  );
}
