import { Building2, CheckCircle2, Eye, KeyRound, Loader2, Plus, RefreshCw, Save, Shuffle, Trash2, UserPlus, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FileModal, type FileData } from '../components/FileView';
import { askPassword } from '../lib/askPassword';

type Call = <T = Record<string, unknown>>(body: Record<string, unknown>) => Promise<(T & { ok: boolean }) | null>;
type SaveKey = (key: string, value: unknown) => Promise<boolean>;
type Cfg = Record<string, unknown> & { settings?: Record<string, unknown> };
type Lab = { name: string; cap: number; note: string };
type Team = { teamId: string; team: string; size: number; paid: boolean; rank: number | null; score: number | null; lab: string };
type Fac = { username: string; name: string; dept: string; people: string; place: string; active: boolean };
type CRow = { roll: string; name: string; dept: string; level: string; phone: string; type: string; parentName: string; relation: string; parentPhone: string; hostel: string; room: string; hostelFor: string; state: string; note: string; by: string; uploadedAt: string; hasFile: boolean };

const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-2 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const on = (v: unknown) => v === true || String(v) === 'true';
const stName: Record<string, string> = { '': 'Not uploaded', submitted: 'To check', verified: 'Verified', redo: 'Asked again' };
const stTone: Record<string, string> = { '': 'text-slate-400', submitted: 'text-amber-300', verified: 'text-brand-lime', redo: 'text-red-300' };

/** Balanced auto-distribution: whole teams only, biggest teams first, each to the lab with the most free seats. */
export function autoPlace(labs: Lab[], teams: Team[], assign: Record<string, string>, mode: 'unplaced' | 'all', onlyPaid: boolean) {
  const next: Record<string, string> = mode === 'all' ? {} : { ...assign };
  const used: Record<string, number> = {}; labs.forEach((l) => { used[l.name] = 0; });
  teams.forEach((t) => { const l = next[t.teamId]; if (l && used[l] != null) used[l] += t.size; });
  const todo = teams.filter((t) => !next[t.teamId] && (!onlyPaid || t.paid)).sort((a, b) => b.size - a.size || (a.rank ?? 1e9) - (b.rank ?? 1e9) || a.teamId.localeCompare(b.teamId));
  let placed = 0; const left: string[] = [];
  const free = (n: string) => (labs.find((l) => l.name === n)?.cap ?? 0) - used[n];
  const sizeOf: Record<string, number> = {}; teams.forEach((t) => { sizeOf[t.teamId] = t.size; });
  todo.forEach((t) => {
    let best = labs.map((l) => ({ l, free: free(l.name) })).filter((x) => x.free >= t.size).sort((a, b) => b.free - a.free)[0];
    if (!best) {
      // Repair: move one team that was placed by this run to another lab, so that this team fits somewhere (teams are never split).
      outer: for (const x of labs) for (const y of labs) {
        if (x === y) continue;
        for (const id of Object.keys(next)) {
          if (next[id] !== x.name || (mode === 'unplaced' && !!assign[id])) continue;
          const s = sizeOf[id] ?? 0;
          if (free(y.name) >= s && free(x.name) + s >= t.size) { next[id] = y.name; used[x.name] -= s; used[y.name] += s; best = { l: x, free: free(x.name) }; break outer; }
        }
      }
    }
    if (!best) {
      // Repair 2: swap two placed teams of different sizes between two labs, so that one lab gets enough free seats.
      const movable = (id: string) => !(mode === 'unplaced' && assign[id]);
      outer2: for (const x of labs) for (const y of labs) {
        if (x === y) continue;
        for (const a of Object.keys(next)) {
          if (next[a] !== x.name || !movable(a)) continue;
          for (const b of Object.keys(next)) {
            if (next[b] !== y.name || !movable(b)) continue;
            const d = (sizeOf[a] ?? 0) - (sizeOf[b] ?? 0); // x gains d free seats, y loses d
            if (d > 0 && free(y.name) >= d && free(x.name) + d >= t.size) {
              next[a] = y.name; next[b] = x.name; used[x.name] -= d; used[y.name] += d; best = { l: x, free: free(x.name) }; break outer2;
            }
          }
        }
      }
    }
    if (!best) { left.push(t.teamId); return; }
    next[t.teamId] = best.l.name; used[best.l.name] += t.size; placed++;
  });
  return { next, placed, left };
}

/**
 * Admin → Venues & faculty. Labs and how many students each can hold; the lab of every shortlisted team (by hand or
 * auto-distribute, then Save); who can see the venues; one faculty coordinator login per department with the place
 * where those faculty stay; and the consent forms of the student crew (faculty coordinators check them at /faculty).
 */
export function VenuesTab({ call, cfg, saveKey, saveSettings }: { call: Call; cfg: Cfg; saveKey: SaveKey; saveSettings: (s: Record<string, unknown>) => Promise<void> }) {
  const st = cfg.settings ?? {};
  const [labs, setLabs] = useState<Lab[]>([]); const [teams, setTeams] = useState<Team[] | null>(null); const [assign, setAssign] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false); const [msg, setMsg] = useState(''); const [q, setQ] = useState(''); const [labF, setLabF] = useState('All'); const [paidOnly, setPaidOnly] = useState(false);
  const [mode, setMode] = useState<'unplaced' | 'all'>('unplaced'); const [autoPaid, setAutoPaid] = useState(false);
  const load = useCallback(async () => {
    const r = await call<{ labs: Lab[]; teams: Team[] }>({ action: 'venueAdmin' });
    if (r) { setLabs(r.labs); setTeams(r.teams); const a: Record<string, string> = {}; r.teams.forEach((t) => { if (t.lab) a[t.teamId] = t.lab; }); setAssign(a); setDirty(false); }
  }, [call]);
  useEffect(() => { load(); }, [load]);
  const toggle = (k: string) => saveSettings({ ...st, [k]: !on(st[k]) });
  const used = useMemo(() => { const u: Record<string, { teams: number; students: number }> = {}; labs.forEach((l) => { u[l.name] = { teams: 0, students: 0 }; });
    (teams ?? []).forEach((t) => { const l = assign[t.teamId]; if (l && u[l]) { u[l].teams++; u[l].students += t.size; } }); return u; }, [labs, teams, assign]);
  const totalCap = labs.reduce((a, l) => a + l.cap, 0); const placedSt = Object.values(used).reduce((a, x) => a + x.students, 0);
  const allSt = (teams ?? []).reduce((a, t) => a + t.size, 0); const paidSt = (teams ?? []).filter((t) => t.paid).reduce((a, t) => a + t.size, 0);
  const setLab = (i: number, p: Partial<Lab>) => { setLabs((ls) => ls.map((l, j) => (j === i ? { ...l, ...p } : l))); setDirty(true); };
  const removeLab = (i: number) => { const name = labs[i].name; if (used[name]?.teams && !confirm(`${used[name].teams} teams are placed in ${name}. Remove the lab? Those teams become "not placed".`)) return;
    setLabs((ls) => ls.filter((_, j) => j !== i)); setAssign((a) => { const n = { ...a }; Object.keys(n).forEach((k) => { if (n[k] === name) delete n[k]; }); return n; }); setDirty(true); };
  const auto = () => {
    if (!teams) return;
    if (mode === 'all' && Object.keys(assign).length && !confirm('Place ALL teams again from the start? Your current placements will be replaced (nothing is saved until you press Save).')) return;
    const r = autoPlace(labs, teams, assign, mode, autoPaid); setAssign(r.next); setDirty(true);
    setMsg(`Auto-distribute placed ${r.placed} teams.${r.left.length ? ` ${r.left.length} teams did not fit (${r.left.slice(0, 6).join(', ')}${r.left.length > 6 ? '…' : ''}) — add seats or a lab.` : ''} Check, then press Save.`);
  };
  const save = async () => {
    const r = await call<{ placed: number; over: { name: string; cap: number; students: number }[] }>({ action: 'venueSave', labs, assign });
    if (r) { setMsg(`Saved: ${r.placed} teams placed.${r.over.length ? ' Over capacity: ' + r.over.map((o) => `${o.name} ${o.students}/${o.cap}`).join(', ') : ''}`); await load(); }
  };
  const shown = (teams ?? []).filter((t) => (!paidOnly || t.paid) && (labF === 'All' || (labF === '—' ? !assign[t.teamId] : assign[t.teamId] === labF)) && (!q || `${t.teamId} ${t.team}`.toLowerCase().includes(q.toLowerCase())));
  const Sw = ({ k, label }: { k: string; label: string }) => (
    <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs">
      <input type="checkbox" checked={on(st[k])} onChange={() => toggle(k)} /> <span>{label}</span> <b className={on(st[k]) ? 'ml-auto text-brand-lime' : 'ml-auto text-slate-500'}>{on(st[k]) ? 'ON' : 'off'}</b>
    </label>);
  return (
    <div className="space-y-8">
      <div>
        <p className="flex items-center gap-2 font-display text-xl font-semibold"><Building2 size={20} /> Venues &amp; faculty coordinators</p>
        <p className="mt-1 text-sm text-slate-400">Only you decide the labs, the venue of every shortlisted team and where the faculty coordinators stay. Teams are never split across labs. Nothing here is shown to anyone until you switch it on below.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <Sw k="venueDesk" label="Help desk (/desk) sees each team's lab" />
          <Sw k="venueCrew" label="Student crew (/crew) sees each team's lab" />
          <Sw k="facultyEnabled" label="Faculty coordinator login (/faculty) open" />
          <Sw k="facultyTeams" label="Faculty see the teams in their lab" />
          <Sw k="facultyCrew" label="Faculty see the student crew list" />
          <Sw k="crewConsentEnabled" label="Crew consent forms open on /crew" />
        </div>
        <label className="mt-2 flex items-center gap-2 text-xs">Notice for faculty coordinators<input className={inp + ' flex-1'} defaultValue={String(st.facultyNotice ?? '')} onBlur={(e) => { if (e.target.value !== String(st.facultyNotice ?? '')) saveSettings({ ...st, facultyNotice: e.target.value }); }} placeholder="e.g. Please report at the seminar hall at 1 PM on 8 Jan" /></label>
      </div>

      {/* labs */}
      <section>
        <div className="flex flex-wrap items-center gap-2">
          <p className="mr-auto font-display text-lg font-semibold">Labs and seats</p>
          <span className="text-xs text-slate-400">Seats: <b className="text-white">{totalCap}</b> · placed students: <b className="text-white">{placedSt}</b> · shortlisted students: <b className="text-white">{allSt}</b> (fee paid: {paidSt})</span>
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {labs.map((l, i) => { const u = used[l.name] ?? { teams: 0, students: 0 }; const pct = l.cap ? Math.min(100, Math.round((u.students / l.cap) * 100)) : 0; const over = u.students > l.cap; return (
            <div key={i} className={`rounded-2xl border p-3 ${over ? 'border-red-400/60 bg-red-500/10' : 'border-white/10 bg-white/[0.03]'}`}>
              <div className="flex items-center gap-2">
                <input className={inp + ' !text-sm font-semibold'} value={l.name} onChange={(e) => { const old = l.name; const nv = e.target.value; setLab(i, { name: nv }); setAssign((a) => { const n = { ...a }; Object.keys(n).forEach((k) => { if (n[k] === old) n[k] = nv; }); return n; }); }} aria-label="Lab name" />
                <button onClick={() => removeLab(i)} className="rounded border border-white/15 p-1.5" title="Remove lab"><Trash2 size={12} /></button>
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs">Max students<input type="number" min={0} className={inp + ' !w-24'} value={l.cap} onChange={(e) => setLab(i, { cap: Math.max(0, Number(e.target.value) || 0) })} />
                <input className={inp} value={l.note} onChange={(e) => setLab(i, { note: e.target.value })} placeholder="Block / floor (optional)" /></div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className={`h-full ${over ? 'bg-red-400' : 'bg-brand-lime'}`} style={{ width: pct + '%' }} /></div>
              <p className={`mt-1 text-xs ${over ? 'text-red-300' : 'text-slate-400'}`}>{u.teams} team{u.teams === 1 ? '' : 's'} · <b>{u.students}</b> / {l.cap} students{over ? ' — over capacity' : ` · ${Math.max(0, l.cap - u.students)} free`}</p>
            </div>); })}
          <button onClick={() => { setLabs((ls) => [...ls, { name: `Lab ${ls.length + 1}`, cap: 80, note: '' }]); setDirty(true); }} className="grid place-items-center rounded-2xl border border-dashed border-white/20 p-6 text-sm text-slate-400"><span className="flex items-center gap-2"><Plus size={14} /> Add lab</span></button>
        </div>
      </section>

      {/* placements */}
      <section>
        <p className="font-display text-lg font-semibold">Venue of each shortlisted team</p>
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs">
          <span className="font-semibold">Auto-distribute:</span>
          <select className={inp + ' !w-auto'} value={mode} onChange={(e) => setMode(e.target.value as 'unplaced' | 'all')} aria-label="Which teams"><option value="unplaced">only teams not placed yet</option><option value="all">all teams again (replace)</option></select>
          <label className="flex items-center gap-1"><input type="checkbox" checked={autoPaid} onChange={(e) => setAutoPaid(e.target.checked)} /> only fee-paid teams</label>
          <button onClick={auto} disabled={!teams?.length || !labs.length} className="btn-ghost !px-3 !py-1.5 text-xs disabled:opacity-40"><Shuffle size={12} /> Distribute</button>
          <span className="text-slate-400">Whole teams only, bigger teams first, each to the lab with the most free seats. Nothing is saved until you press Save.</span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input className={inp + ' !w-56 !py-2 !text-sm'} placeholder="Search team or ID…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className={inp + ' !w-auto !py-2 !text-sm'} value={labF} onChange={(e) => setLabF(e.target.value)} aria-label="Lab filter"><option value="All">All labs</option><option value="—">Not placed</option>{labs.map((l) => <option key={l.name}>{l.name}</option>)}</select>
          <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={paidOnly} onChange={(e) => setPaidOnly(e.target.checked)} /> fee paid only</label>
          <button onClick={load} className="btn-ghost !py-2 text-xs"><RefreshCw size={12} /> Reload</button>
          <button onClick={() => { if (confirm('Remove every team from its lab? (Nothing is saved until you press Save.)')) { setAssign({}); setDirty(true); } }} className="btn-ghost !py-2 text-xs"><X size={12} /> Clear all</button>
          <button onClick={save} disabled={!dirty} className="btn-primary !py-2 text-xs disabled:opacity-40"><Save size={12} /> Save venues</button>
          {msg && <span className="text-xs text-brand-lime">{msg}</span>}
        </div>
        {!teams ? <p className="mt-3 flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading…</p> : (
          <div className="mt-3 max-h-[520px] overflow-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="sticky top-0 bg-[#0d2238] text-xs uppercase tracking-wider text-slate-400"><tr>{['Rank', 'Team ID', 'Team', 'Members', 'Fee', 'Lab'].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-white/5">
                {shown.map((t) => (
                  <tr key={t.teamId}>
                    <td className="px-3 py-1.5 text-xs text-slate-400">{t.rank ?? '—'}</td>
                    <td className="px-3 py-1.5 font-mono text-xs">{t.teamId}</td>
                    <td className="px-3 py-1.5 font-semibold">{t.team}</td>
                    <td className="px-3 py-1.5 text-xs">{t.size}</td>
                    <td className="px-3 py-1.5 text-xs">{t.paid ? <span className="text-brand-lime">paid</span> : <span className="text-slate-500">not yet</span>}</td>
                    <td className="px-3 py-1.5"><select className={inp + ' !w-48'} value={assign[t.teamId] ?? ''} onChange={(e) => { const v = e.target.value; setAssign((a) => { const n = { ...a }; if (v) n[t.teamId] = v; else delete n[t.teamId]; return n; }); setDirty(true); }} aria-label={`Lab for ${t.teamId}`}>
                      <option value="">— not placed —</option>{labs.map((l) => <option key={l.name} value={l.name}>{l.name} ({Math.max(0, l.cap - (used[l.name]?.students ?? 0))} free)</option>)}</select></td>
                  </tr>))}
                {!shown.length && <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-400">No shortlisted teams here. Save the Round 1 shortlist first (Registrations → Round 1 results).</td></tr>}
              </tbody>
            </table>
          </div>)}
      </section>

      <FacultyLogins call={call} labs={labs} />
      <CrewConsent call={call} saveKey={saveKey} />
    </div>
  );
}

/** One login per department for the faculty coordinators (several faculty of a department share it). */
function FacultyLogins({ call, labs }: { call: Call; labs: Lab[] }) {
  const [rows, setRows] = useState<Fac[] | null>(null); const [msg, setMsg] = useState('');
  const [f, setF] = useState({ username: '', name: '', dept: '', people: '', place: '' });
  const load = useCallback(async () => { const r = await call<{ users: Fac[] }>({ action: 'listLogins', kind: 'facultyCo' }); if (r) setRows(r.users); }, [call]);
  useEffect(() => { load(); }, [load]);
  const save = async (v: Partial<Fac> & { username: string; password?: string }) => { const r = await call({ action: 'saveLogin', kind: 'facultyCo', ...v }); if (r) { setMsg('Saved.'); await load(); return true; } return false; };
  const add = async () => {
    if (!f.username || !f.dept) { setMsg('Give a username and the department.'); return; }
    if (rows?.some((x) => x.username === f.username.toLowerCase())) { setMsg('That username is already used.'); return; }
    const pw = await askPassword(`Password for ${f.username} (shared by the ${f.dept} faculty coordinators) — at least 6 characters:`); if (!pw) return;
    if (await save({ ...f, name: f.name || `${f.dept} faculty coordinators`, password: pw, active: true })) setF({ username: '', name: '', dept: '', people: '', place: '' });
  };
  return (
    <section>
      <p className="font-display text-lg font-semibold">Faculty coordinator logins (one per department)</p>
      <p className="mt-1 text-sm text-slate-400">Make one login for each department; if a department has 2 or 3 faculty coordinators, they share it. Department <b>ALL</b> sees every department (for the convener). Choose where they stay (lab / place). They log in at <b>{location.origin}/faculty</b> once you switch the login on above. Passwords are saved only as a secure code and are never shown again.</p>
      <datalist id="fac-places">{labs.map((l) => <option key={l.name} value={l.name} />)}</datalist>
      <div className="mt-3 grid gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 md:grid-cols-6">
        <input className={inp} placeholder="Username e.g. cse.faculty" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, '') })} />
        <input className={inp} placeholder="Department e.g. CSE (or ALL)" value={f.dept} onChange={(e) => setF({ ...f, dept: e.target.value.toUpperCase() })} />
        <input className={inp} placeholder="Label e.g. CSE faculty coordinators" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input className={inp + ' md:col-span-2'} placeholder="Faculty names (comma separated)" value={f.people} onChange={(e) => setF({ ...f, people: e.target.value })} />
        <input className={inp} list="fac-places" placeholder="Place / lab" value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} />
        <button onClick={add} className="btn-primary !py-1.5 text-xs md:col-span-6 md:justify-self-start"><UserPlus size={12} /> Create login</button>
      </div>
      {msg && <p className="mt-2 text-xs text-brand-lime">{msg}</p>}
      <div className="mt-3 overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-white/5 text-xs uppercase tracking-wider text-slate-400"><tr>{['Username', 'Department', 'Label', 'Faculty', 'Stays at (place / lab)', 'Login'].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-white/5">
            {(rows ?? []).map((x) => (
              <tr key={x.username}>
                <td className="px-3 py-1.5 font-mono text-xs">{x.username}</td>
                <td className="px-3 py-1.5"><input className={inp + ' !w-24'} defaultValue={x.dept} onBlur={(e) => { if (e.target.value.toUpperCase() !== x.dept) save({ ...x, dept: e.target.value.toUpperCase() }); }} /></td>
                <td className="px-3 py-1.5"><input className={inp} defaultValue={x.name} onBlur={(e) => { if (e.target.value !== x.name) save({ ...x, name: e.target.value }); }} /></td>
                <td className="px-3 py-1.5"><input className={inp} defaultValue={x.people} onBlur={(e) => { if (e.target.value !== x.people) save({ ...x, people: e.target.value }); }} /></td>
                <td className="px-3 py-1.5"><input className={inp} list="fac-places" defaultValue={x.place} onBlur={(e) => { if (e.target.value !== x.place) save({ ...x, place: e.target.value }); }} placeholder="not decided" /></td>
                <td className="px-3 py-1.5 text-xs">
                  <span className={x.active ? 'text-brand-lime' : 'text-red-300'}>{x.active ? 'Active' : 'Blocked'}</span>
                  <div className="mt-1 flex gap-1">
                    <button onClick={async () => { const pw = await askPassword(`New password for ${x.username}:`); if (pw) save({ ...x, password: pw }); }} className="rounded border border-white/15 px-1.5 py-0.5" title="New password"><KeyRound size={11} /></button>
                    <button onClick={() => save({ ...x, active: !x.active })} className="rounded border border-white/15 px-1.5 py-0.5">{x.active ? 'Block' : 'Allow'}</button>
                    <button onClick={async () => { if (confirm(`Delete the login ${x.username}?`) && await call({ action: 'deleteLogin', kind: 'facultyCo', username: x.username })) load(); }} className="rounded border border-white/15 px-1.5 py-0.5" title="Delete"><Trash2 size={11} /></button>
                  </div>
                </td>
              </tr>))}
            {rows && !rows.length && <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-400">No faculty coordinator logins yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Consent forms of the student crew: faculty coordinators check them at /faculty; the admin can too. */
function CrewConsent({ call, saveKey }: { call: Call; saveKey: SaveKey }) {
  const [rows, setRows] = useState<CRow[] | null>(null); const [body, setBody] = useState(''); const [def, setDef] = useState(''); const [f, setF] = useState('all'); const [see, setSee] = useState<CRow | null>(null); const [msg, setMsg] = useState('');
  const load = useCallback(async () => { const r = await call<{ rows: CRow[]; body: string; defaultBody: string }>({ action: 'crewConsentAdmin' }); if (r) { setRows(r.rows); setBody(r.body); setDef(r.defaultBody); } }, [call]);
  useEffect(() => { load(); }, [load]);
  const act = async (x: CRow, op: 'verify' | 'redo') => { let note = ''; if (op === 'redo') { const n = prompt(`Ask ${x.name} to upload again. Reason:`, 'Please upload a clear photo of the fully signed form.'); if (n === null) return; note = n; }
    if (await call({ action: 'crewConsentAdminUpdate', roll: x.roll, op, note })) { setMsg(`${op === 'verify' ? 'Verified' : 'Asked again'}: ${x.name}`); load(); } };
  const preview = async () => { const r = await call<{ html: string }>({ action: 'crewConsentPreview' }); if (r) { const w = window.open('', '_blank'); if (w) { w.document.write(r.html); w.document.close(); } } };
  const count = (s: string) => (rows ?? []).filter((x) => x.state === s).length;
  const shown = (rows ?? []).filter((x) => f === 'all' || x.state === (f === 'none' ? '' : f));
  return (
    <section>
      <p className="font-display text-lg font-semibold">Consent forms of the student crew</p>
      <p className="mt-1 text-sm text-slate-400">Every student organiser, coordinator and volunteer downloads a personal form on /crew, fills in parent details and uploads the signed form (switch “Crew consent forms open” on above). The faculty coordinators of each department verify them at /faculty; you can verify here as well.</p>
      <div className="mt-2 flex flex-wrap gap-3 text-xs">{[['all', `All ${rows?.length ?? 0}`], ['submitted', `To check ${count('submitted')}`], ['verified', `Verified ${count('verified')}`], ['redo', `Asked again ${count('redo')}`], ['none', `Not uploaded ${count('')}`]].map(([k, l]) =>
        <button key={k} onClick={() => setF(k)} className={`rounded-full border px-3 py-1 ${f === k ? 'border-brand-cyan text-white' : 'border-white/15 text-slate-400'}`}>{l}</button>)}
        {msg && <span className="text-brand-lime">{msg}</span>}</div>
      <div className="mt-3 max-h-[420px] overflow-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="sticky top-0 bg-[#0d2238] text-xs uppercase tracking-wider text-slate-400"><tr>{['Student', 'Level', 'Parent / guardian', 'Stay', 'Status', ''].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-white/5">
            {shown.map((x) => (
              <tr key={x.roll}>
                <td className="px-3 py-1.5"><b>{x.name}</b><div className="font-mono text-[11px] text-slate-400">{x.roll} · {x.dept}</div></td>
                <td className="px-3 py-1.5 text-xs">{x.level}</td>
                <td className="px-3 py-1.5 text-xs">{x.parentName ? <>{x.parentName} ({x.relation})<div className="font-mono">{x.parentPhone}</div></> : '—'}</td>
                <td className="px-3 py-1.5 text-xs">{x.type === 'hostel' ? `Hosteller (${x.hostelFor}) · ${x.hostel} ${x.room}` : x.type === 'day' ? 'Day scholar' : '—'}</td>
                <td className={`px-3 py-1.5 text-xs font-semibold ${stTone[x.state] ?? ''}`}>{stName[x.state] ?? x.state}{x.by && <div className="font-normal text-slate-400">{x.by}</div>}{x.state === 'redo' && x.note && <div className="font-normal text-slate-400">{x.note}</div>}</td>
                <td className="px-3 py-1.5 text-xs">{x.hasFile && <div className="flex gap-1">
                  <button onClick={() => setSee(x)} className="rounded border border-white/15 px-1.5 py-0.5" title="View form"><Eye size={11} /></button>
                  {x.state !== 'verified' && <button onClick={() => act(x, 'verify')} className="rounded border border-white/15 px-1.5 py-0.5 text-brand-lime" title="Verify"><CheckCircle2 size={11} /></button>}
                  <button onClick={() => act(x, 'redo')} className="rounded border border-white/15 px-1.5 py-0.5">Ask again</button></div>}</td>
              </tr>))}
            {rows && !shown.length && <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-400">Nothing here. The list comes from Team &amp; faculty (student levels with roll numbers).</td></tr>}
          </tbody>
        </table>
      </div>
      <details className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs">
        <summary className="cursor-pointer font-semibold">Text of the crew consent form</summary>
        <p className="mt-2 text-slate-400">Placeholders: {'{studentName} {roll} {branch} {role}'}. The logos, medicines note, hostel lines, signatures and help desk numbers are the same as the participants’ form (Consent forms tab).</p>
        <textarea className={inp + ' mt-2 h-40'} value={body} onChange={(e) => setBody(e.target.value)} />
        <div className="mt-2 flex gap-2">
          <button onClick={async () => { if (await saveKey('crewConsentText', { body })) setMsg('Form text saved.'); }} className="btn-primary !py-1.5 text-xs"><Save size={12} /> Save text</button>
          <button onClick={() => setBody(def)} className="btn-ghost !py-1.5 text-xs">Default text</button>
          <button onClick={preview} className="btn-ghost !py-1.5 text-xs"><Eye size={12} /> Preview</button>
        </div>
      </details>
      {see && <FileModal title={`Crew consent · ${see.name} (${see.roll})`} load={async () => (await call<FileData>({ action: 'crewConsentAdminFile', roll: see.roll })) as FileData | null} onClose={() => setSee(null)} />}
    </section>
  );
}
