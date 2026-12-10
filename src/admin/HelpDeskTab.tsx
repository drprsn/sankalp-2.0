import { ArrowDown, ArrowUp, ExternalLink, KeyRound, Plus, Save, Trash2, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DEFAULTS, mergeTeam, type HelpPerson } from '../lib/api';
import { STUDENT_ROLE, type Member, type TeamGroup } from '../data/team';

type Cfg = Record<string, unknown>;
type Call = <T = Record<string, unknown>>(body: Record<string, unknown>) => Promise<(T & { ok: boolean }) | null>;
type SaveKey = (key: string, value: unknown) => Promise<boolean>;
const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const box = 'rounded-2xl border border-white/10 bg-white/[0.03] p-5';

type HD = { enabled: boolean; title: string; note: string; fields: Record<string, boolean>; people: HelpPerson[] };
const HD_FIELDS: [string, string][] = [['role', 'Role'], ['func', 'Functionality'], ['dept', 'Department'], ['roll', 'Roll number'], ['phone', 'Contact number'], ['email', 'Email']];
const ST_FIELDS: [string, string][] = [['roll', 'Roll number'], ['dept', 'Department'], ['func', 'Functionality'], ['phone', 'Contact number*'], ['linkedin', 'LinkedIn'], ['website', 'Website'], ['bio', 'Description']];
const PICK_FROM = ['student-organisers', 'student-coordinators', 'volunteers'];

/** 1. Help desk on the website  2. Student details shown on the website (bulk)  3. View-only logins for /desk */
export function HelpDeskTab({ cfg, saveKey, call }: { cfg: Cfg; saveKey: SaveKey; call: Call }) {
  const team: TeamGroup[] = mergeTeam(DEFAULTS.team, cfg.team);
  return (
    <div className="space-y-8">
      <HelpPanel cfg={cfg} saveKey={saveKey} team={team} />
      <ShowPanel cfg={cfg} saveKey={saveKey} team={team} />
      <Viewers call={call} />
    </div>
  );
}

function HelpPanel({ cfg, saveKey, team }: { cfg: Cfg; saveKey: SaveKey; team: TeamGroup[] }) {
  const saved = (cfg.helpdesk ?? {}) as Partial<HD>;
  const [h, setH] = useState<HD>({ enabled: saved.enabled !== false, title: saved.title ?? '', note: saved.note ?? '', fields: { role: true, func: true, dept: false, roll: false, phone: true, email: false, ...(saved.fields ?? {}) }, people: saved.people ?? [] });
  const [msg, setMsg] = useState(''); const [pickG, setPickG] = useState(PICK_FROM[0]);
  const set = (p: Partial<HD>) => setH((x) => ({ ...x, ...p }));
  const setP = (i: number, p: Partial<HelpPerson>) => set({ people: h.people.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  const move = (i: number, d: number) => { const l = [...h.people]; const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; set({ people: l }); };
  const group = team.find((g) => g.id === pickG);
  const inList = (m: Member) => h.people.some((p) => p.name.trim().toLowerCase() === m.name.trim().toLowerCase() && (!p.roll || !m.roll || p.roll === m.roll));
  const add = (m: Member) => set({ people: [...h.people, { name: m.name, phone: m.phone ?? '', role: STUDENT_ROLE[pickG], func: m.func ?? '', dept: m.dept ?? '', roll: m.roll ?? '', email: '' }] });
  const save = async () => {
    const people = h.people.filter((p) => p.name.trim());
    if (await saveKey('helpdesk', { ...h, people })) setMsg(`Saved. ${h.enabled && people.length ? `${people.length} people shown on the website.` : 'The help desk section is hidden on the website.'}`);
  };
  return (
    <div className={box + ' border-brand-yellow/60'}>
      <p className="font-display text-lg font-semibold">Help desk on the website</p>
      <p className="mt-1 text-xs text-slate-400">A highlighted section with names and contact numbers, no photos. Pick students from the student team, or add a person by hand. Only what you tick below is shown. The section and its menu link appear only when the list has at least one person.</p>
      <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={h.enabled} onChange={(e) => set({ enabled: e.target.checked })} /> Show the help desk section on the website</label>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <input className={inp} placeholder="Heading (default: Need help? Call us.)" value={h.title} onChange={(e) => set({ title: e.target.value })} />
        <input className={inp} placeholder="Short note (e.g. Available 9 AM – 6 PM)" value={h.note} onChange={(e) => set({ note: e.target.value })} />
      </div>
      <p className="mt-4 text-xs font-semibold text-slate-300">Details to show for each person (name is always shown)</p>
      <div className="mt-2 flex flex-wrap gap-4 text-sm">
        {HD_FIELDS.map(([k, l]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={!!h.fields[k]} onChange={(e) => set({ fields: { ...h.fields, [k]: e.target.checked } })} /> {l}</label>)}
      </div>

      <div className="mt-5 rounded-xl border border-white/10 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold">Add from the student team</p>
          <select className={inp + ' !w-auto'} value={pickG} onChange={(e) => setPickG(e.target.value)}>{PICK_FROM.map((g) => <option key={g} value={g}>{team.find((x) => x.id === g)?.title ?? g}</option>)}</select>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {!group?.members.length && <p className="text-xs text-slate-400">No one in this group yet. Add them in Team &amp; faculty first.</p>}
          {group?.members.filter((m) => m.name).map((m, i) => (
            <button key={m.name + i} disabled={inList(m)} onClick={() => add(m)} className="rounded-full border border-white/15 px-3 py-1.5 text-xs hover:border-brand-cyan disabled:opacity-40" title={inList(m) ? 'Already in the help desk' : 'Add'}>
              <UserPlus size={12} className="mr-1 inline" />{m.name}{m.func ? ` · ${m.func}` : ''}
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-4 space-y-2">
        {h.people.map((p, i) => (
          <li key={i} className="grid gap-2 rounded-xl border border-white/10 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
            <input className={inp} placeholder="Name" value={p.name} onChange={(e) => setP(i, { name: e.target.value })} />
            <input className={inp} inputMode="tel" placeholder="Contact number" value={p.phone ?? ''} onChange={(e) => setP(i, { phone: e.target.value })} />
            <input className={inp} placeholder="Role" value={p.role ?? ''} onChange={(e) => setP(i, { role: e.target.value })} />
            <div className="row-span-2 flex items-start gap-1">
              <button onClick={() => move(i, -1)} className="rounded p-1.5 hover:bg-white/10" aria-label="Move up"><ArrowUp size={14} /></button>
              <button onClick={() => move(i, 1)} className="rounded p-1.5 hover:bg-white/10" aria-label="Move down"><ArrowDown size={14} /></button>
              <button onClick={() => set({ people: h.people.filter((_, k) => k !== i) })} className="rounded p-1.5 text-red-500 hover:bg-white/10" aria-label="Remove"><Trash2 size={14} /></button>
            </div>
            <div className="grid gap-2 sm:col-span-3 sm:grid-cols-4">
              <input className={inp} placeholder="Functionality" value={p.func ?? ''} onChange={(e) => setP(i, { func: e.target.value })} />
              <input className={inp} placeholder="Department" value={p.dept ?? ''} onChange={(e) => setP(i, { dept: e.target.value })} />
              <input className={inp} placeholder="Roll number" value={p.roll ?? ''} onChange={(e) => setP(i, { roll: e.target.value.toUpperCase() })} />
              <input className={inp} type="email" placeholder="Email (optional)" value={p.email ?? ''} onChange={(e) => setP(i, { email: e.target.value })} />
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button onClick={() => set({ people: [...h.people, { name: '', phone: '', role: 'Help desk' }] })} className="btn-ghost !py-2"><Plus size={14} /> Add a person by hand</button>
        <button onClick={save} className="btn-primary !py-2"><Save size={14} /> Save help desk</button>
        {msg && <span className="text-xs text-brand-lime">{msg}</span>}
      </div>
    </div>
  );
}

function ShowPanel({ cfg, saveKey, team }: { cfg: Cfg; saveKey: SaveKey; team: TeamGroup[] }) {
  const [show, setShow] = useState<Record<string, boolean>>({ roll: true, dept: true, func: true, phone: true, linkedin: true, website: true, bio: true, ...((cfg.studentShow as Record<string, boolean>) ?? {}) });
  const [msg, setMsg] = useState('');
  const stud = team.filter((g) => g.id in STUDENT_ROLE);
  const phones = stud.reduce((a, g) => a + g.members.filter((m) => m.showPhone).length, 0);
  const total = stud.reduce((a, g) => a + g.members.length, 0);
  const saveShow = async () => { if (await saveKey('studentShow', show)) setMsg('Saved. The website shows only the ticked details for the student team.'); };
  const bulkPhone = async (on: boolean) => {
    if (!confirm(on ? `Show the contact number of all ${total} students on the website? Do this only if every student agreed.` : 'Hide the contact number of all students on the website?')) return;
    const next = team.map((g) => (g.id in STUDENT_ROLE ? { ...g, members: g.members.map((m) => ({ ...m, showPhone: on })) } : g));
    if (await saveKey('team', next)) setMsg(on ? 'Contact numbers switched on for every student.' : 'Contact numbers switched off for every student.');
  };
  return (
    <div className={box}>
      <p className="font-display text-lg font-semibold">Student team details on the website (all at once)</p>
      <p className="mt-1 text-xs text-slate-400">Applies to Student Organisers, Student Coordinators and Volunteers. Name, photo and role are always shown. Unticked details are not sent to the website at all.</p>
      <div className="mt-3 flex flex-wrap gap-4 text-sm">
        {ST_FIELDS.map(([k, l]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={!!show[k]} onChange={(e) => setShow({ ...show, [k]: e.target.checked })} /> {l}</label>)}
      </div>
      <p className="mt-2 text-xs text-slate-400">* A contact number appears only when this box is ticked <b>and</b> the person’s “Show number on website” is ticked ({phones} of {total} now).</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button onClick={saveShow} className="btn-primary !py-2"><Save size={14} /> Save</button>
        <button onClick={() => bulkPhone(true)} className="btn-ghost !py-2">Tick “show number” for all students</button>
        <button onClick={() => bulkPhone(false)} className="btn-ghost !py-2">Untick for all</button>
        {msg && <span className="text-xs text-brand-lime">{msg}</span>}
      </div>
    </div>
  );
}

type V = { username: string; name: string; active: boolean; created?: string };
function Viewers({ call }: { call: Call }) {
  const [list, setList] = useState<V[]>([]); const [f, setF] = useState({ username: '', name: '', password: '' }); const [msg, setMsg] = useState('');
  const load = useCallback(async () => { const r = await call<{ viewers: V[] }>({ action: 'listViewers' }); if (r) setList(r.viewers); }, [call]);
  useEffect(() => { load(); }, [load]);
  const add = async () => { const r = await call({ action: 'saveViewer', ...f }); if (r) { setMsg(`Login created for ${f.username}. Share the username and password privately.`); setF({ username: '', name: '', password: '' }); load(); } };
  const reset = async (v: V) => { const pw = prompt(`New password for ${v.username} (at least 6 characters):`); if (!pw) return; if (await call({ action: 'saveViewer', username: v.username, name: v.name, password: pw, active: v.active })) setMsg('Password changed.'); };
  const toggle = async (v: V) => { if (await call({ action: 'saveViewer', username: v.username, name: v.name, active: !v.active })) load(); };
  const del = async (v: V) => { if (confirm(`Delete the login ${v.username}?`) && (await call({ action: 'deleteViewer', username: v.username }))) load(); };
  const url = location.origin + '/desk';
  return (
    <div className={box}>
      <p className="font-display text-lg font-semibold">Help desk logins (view only)</p>
      <p className="mt-1 text-xs text-slate-400">People with these logins open <a href="/desk" target="_blank" rel="noreferrer" className="text-brand-cyan underline">{url} <ExternalLink size={11} className="inline" /></a> and see every registered team with full details (members, phone numbers, emails, PPT and ID card links). They cannot change anything. Switch a login off after the event.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
        <input className={inp} placeholder="Username (e.g. helpdesk1)" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} />
        <input className={inp} placeholder="Name (e.g. Help desk — Block A)" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input className={inp} placeholder="Password (min 6)" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <button onClick={add} disabled={f.username.length < 3 || f.password.length < 6} className="btn-primary !py-2 disabled:opacity-50"><Plus size={14} /> Create login</button>
      </div>
      {msg && <p className="mt-2 text-xs text-brand-lime">{msg}</p>}
      <table className="mt-4 w-full text-left text-sm">
        <thead className="text-xs text-slate-400"><tr><th className="py-2">Username</th><th>Name</th><th>Status</th><th /></tr></thead>
        <tbody className="divide-y divide-white/5">
          {!list.length && <tr><td colSpan={4} className="py-4 text-xs text-slate-400">No help desk logins yet.</td></tr>}
          {list.map((v) => (
            <tr key={v.username}>
              <td className="py-2 font-mono">{v.username}</td><td>{v.name}</td>
              <td><span className={`rounded px-2 py-0.5 text-xs font-semibold ${v.active ? 'bg-green-100 text-green-800' : 'bg-[#E2E8F0] text-[#334155]'}`}>{v.active ? 'Active' : 'Off'}</span></td>
              <td className="space-x-3 text-right text-xs">
                <button onClick={() => reset(v)} className="text-brand-cyan underline"><KeyRound size={12} className="inline" /> New password</button>
                <button onClick={() => toggle(v)} className="underline">{v.active ? 'Switch off' : 'Switch on'}</button>
                <button onClick={() => del(v)} className="text-red-500 underline">Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
