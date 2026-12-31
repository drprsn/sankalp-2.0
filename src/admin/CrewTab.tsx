import { askPassword } from '../lib/askPassword';
import { KeyRound, Loader2, RefreshCw, Save, ShieldOff } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { SlotEditor, cleanSlots, fmtSlots, type Slot } from './SlotEditor';

type Call = <T = Record<string, unknown>>(body: Record<string, unknown>) => Promise<(T & { ok: boolean }) | null>;
type SaveKey = (key: string, value: unknown) => Promise<boolean>;
type Cfg = Record<string, unknown> & { settings?: Record<string, unknown> };
type Person = { roll: string; name: string; dept: string; phone: string; level: string; role: string; func: string; custom: boolean; blocked: boolean };
export type Duty = { duty?: string; place?: string; shift?: string; shifts?: Slot[]; note?: string; calls?: string };
const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-2 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';

/**
 * Admin → Crew & duties: hackathon-day duties of every student organiser, coordinator and volunteer (from Team &
 * faculty, with roll numbers). Each person logs in at /crew with their roll number (password = roll number unless you
 * set another one) and sees their own duty, place and shift, plus the contact list of the whole crew (view only).
 */
export function CrewTab({ call, cfg, saveKey, saveSettings }: { call: Call; cfg: Cfg; saveKey: SaveKey; saveSettings: (s: Record<string, unknown>) => Promise<void> }) {
  const st = cfg.settings ?? {}; const on = st.crewEnabled === true || String(st.crewEnabled) === 'true';
  const [people, setPeople] = useState<Person[] | null>(null); const [duty, setDuty] = useState<Record<string, Duty>>({});
  const [msg, setMsg] = useState(''); const [q, setQ] = useState(''); const [lvl, setLvl] = useState('All'); const [dirty, setDirty] = useState(false);
  const load = useCallback(async () => { const r = await call<{ people: Person[]; duty: Record<string, Duty> }>({ action: 'crewAdmin' }); if (r) { setPeople(r.people); setDuty(r.duty ?? {}); setDirty(false); } }, [call]);
  useEffect(() => { load(); }, [load]);
  const set = (roll: string, p: Duty) => { setDuty((d) => ({ ...d, [roll]: { ...(d[roll] ?? {}), ...p } })); setDirty(true); };
  const save = async () => { const clean: Record<string, Duty> = {}; Object.entries(duty).forEach(([k, v0]) => { const shifts = cleanSlots(v0.shifts); const v: Duty = { ...v0, shifts, shift: shifts.length ? fmtSlots(shifts) : v0.shifts ? '' : v0.shift || '' }; if (!shifts.length) delete v.shifts; if (v.duty || v.place || v.shift || v.note || v.calls) clean[k] = v; }); if (await saveKey('crewDuty', clean)) { setMsg('Duties saved. Each person sees them at /crew.'); setDirty(false); } };
  const auth = async (p: Person, body: Record<string, unknown>) => { if (await call({ action: 'crewSetAuth', roll: p.roll, ...body })) { await load(); setMsg('Saved.'); } };
  const levels = ['All', ...new Set((people ?? []).map((p) => p.level))];
  const shown = useMemo(() => (people ?? []).filter((p) => (lvl === 'All' || p.level === lvl) && (!q || `${p.name} ${p.roll} ${p.dept} ${duty[p.roll]?.duty ?? ''} ${duty[p.roll]?.place ?? ''}`.toLowerCase().includes(q.toLowerCase()))), [people, lvl, q, duty]);
  const byLevel = useMemo(() => { const m: Record<string, number> = {}; (people ?? []).forEach((p) => { m[p.level] = (m[p.level] ?? 0) + 1; }); return m; }, [people]);
  const withDuty = (people ?? []).filter((p) => duty[p.roll]?.duty).length;
  const places = [...new Set(Object.values(duty).map((d) => d.place).filter(Boolean))] as string[];
  const duties = [...new Set(Object.values(duty).map((d) => d.duty).filter(Boolean))] as string[];
  return (
    <div className="space-y-5">
      <div>
        <p className="font-display text-xl font-semibold">Crew &amp; duties (student organisers, coordinators, volunteers)</p>
        <p className="mt-1 text-sm text-slate-400">The list comes from Team &amp; faculty (people in the student levels <b>with a roll number</b>). Give each person a duty, a place (lab / desk / room) and a shift for the hackathon day. They log in at <b>{location.origin}/crew</b> with their <b>roll number</b> as username; the password is also the roll number unless you set another one. They can only view: their own duty and the crew contact list (name, roll number, department, phone — no photos). A person can have more than one shift: press <b>Add shift</b> and pick the date and the times.</p>
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-sm">
          <span>Crew login: <b className={on ? 'text-brand-lime' : 'text-amber-300'}>{on ? 'OPEN' : 'closed'}</b></span>
          <button onClick={() => saveSettings({ ...st, crewEnabled: !on })} className="btn-ghost !px-3 !py-1.5 text-xs">{on ? 'Close' : 'Open'}</button>
          <span className="hidden h-5 w-px bg-white/15 sm:block" />
          <span>Shortlisted teams &amp; venues on /crew: <b className={st.crewTeams === true || String(st.crewTeams) === 'true' ? 'text-brand-lime' : 'text-amber-300'}>{st.crewTeams === true || String(st.crewTeams) === 'true' ? 'SHOWN' : 'hidden'}</b></span>
          <button onClick={() => saveSettings({ ...st, crewTeams: !(st.crewTeams === true || String(st.crewTeams) === 'true') })} className="btn-ghost !px-3 !py-1.5 text-xs">{st.crewTeams === true || String(st.crewTeams) === 'true' ? 'Hide' : 'Show'}</button>
          <span className="hidden h-5 w-px bg-white/15 sm:block" />
          <label className="flex flex-1 items-center gap-2 text-xs">Notice for the crew<input className={inp + ' !w-auto flex-1'} defaultValue={String(st.crewNotice ?? '')} onBlur={(e) => { if (e.target.value !== String(st.crewNotice ?? '')) saveSettings({ ...st, crewNotice: e.target.value }); }} placeholder="e.g. Report at the seminar hall at 12 noon on 8 Jan" /></label>
        </div>
      </div>
      {people && <div className="flex flex-wrap items-center gap-2 text-xs">
        <button onClick={() => setLvl('All')} className={`rounded-full border px-3 py-1 ${lvl === 'All' ? 'border-brand-cyan bg-brand-cyan/15 text-white' : 'border-white/15 text-slate-300'}`}>Total student crew <b>{people.length}</b></button>
        {Object.entries(byLevel).map(([l, n]) => <button key={l} onClick={() => setLvl(l)} className={`rounded-full border px-3 py-1 ${lvl === l ? 'border-brand-cyan bg-brand-cyan/15 text-white' : 'border-white/15 text-slate-300'}`}>{l} <b>{n}</b></button>)}
        <span className="text-slate-400">· duty given to {withDuty} of {people.length}</span>
      </div>}
      <div className="flex flex-wrap items-center gap-2">
        <input className={inp + ' !w-64 !py-2 !text-sm'} placeholder="Search name, roll, duty, place…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={inp + ' !w-auto !py-2 !text-sm'} value={lvl} onChange={(e) => setLvl(e.target.value)} aria-label="Level">{levels.map((l) => <option key={l}>{l}</option>)}</select>
        <button onClick={load} className="btn-ghost !py-2 text-xs"><RefreshCw size={12} /> Reload</button>
        <button onClick={save} disabled={!dirty} className="btn-primary !py-2 text-xs disabled:opacity-40"><Save size={12} /> Save duties</button>
        {msg && <span className="text-xs text-brand-lime">{msg}</span>}
      </div>
      <datalist id="crew-places">{places.map((p) => <option key={p} value={p} />)}</datalist>
      <datalist id="crew-duties">{duties.map((p) => <option key={p} value={p} />)}</datalist>
      {!people ? <p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading…</p> : (
        <div className="overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full min-w-[1250px] text-left text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-wider text-slate-400"><tr>{['Person', 'Level', 'Duty on hackathon day', 'Place / seat', 'Shifts (date and time)', 'Note', 'Login'].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-white/5">
              {shown.map((p) => { const d = duty[p.roll] ?? {}; return (
                <tr key={p.roll}>
                  <td className="px-3 py-1.5"><b>{p.name}</b><div className="font-mono text-[11px] text-slate-400">{p.roll} · {p.dept} · {p.phone}</div></td>
                  <td className="px-3 py-1.5 text-xs">{p.level}{p.func && <div className="text-slate-400">{p.func}</div>}</td>
                  <td className="px-3 py-1.5"><input className={inp} list="crew-duties" value={d.duty ?? ''} onChange={(e) => set(p.roll, { duty: e.target.value })} placeholder="e.g. Registration desk" /></td>
                  <td className="px-3 py-1.5"><input className={inp} list="crew-places" value={d.place ?? ''} onChange={(e) => set(p.roll, { place: e.target.value })} placeholder="e.g. Turing Lab" /></td>
                  <td className="min-w-[300px] px-3 py-1.5">{!d.shifts?.length && d.shift && <div className="mb-1 text-[11px] text-slate-400">Earlier: {d.shift}</div>}<SlotEditor value={d.shifts} onChange={(v) => set(p.roll, { shifts: v })} /></td>
                  <td className="px-3 py-1.5"><input className={inp} value={d.note ?? ''} onChange={(e) => set(p.roll, { note: e.target.value })} /></td>
                  <td className="px-3 py-1.5 text-xs">
                    <span className={p.blocked ? 'text-red-300' : p.custom ? 'text-brand-lime' : 'text-slate-400'}>{p.blocked ? 'Blocked' : p.custom ? 'Own password' : 'Password = roll no.'}</span>
                    <div className="mt-1 flex gap-1">
                      <button onClick={async () => { const pw = await askPassword(`New password for ${p.name} (${p.roll}) — at least 6 characters:`); if (pw) auth(p, { password: pw }); }} className="rounded border border-white/15 px-1.5 py-0.5" title="Set a password"><KeyRound size={11} /></button>
                      {p.custom && <button onClick={() => { if (confirm(`Reset the password of ${p.roll} back to the roll number?`)) auth(p, { reset: true }); }} className="rounded border border-white/15 px-1.5 py-0.5">Reset</button>}
                      <button onClick={() => auth(p, { blocked: !p.blocked })} className="rounded border border-white/15 px-1.5 py-0.5" title={p.blocked ? 'Allow login' : 'Block login'}><ShieldOff size={11} /></button>
                    </div>
                  </td>
                </tr>); })}
              {!shown.length && <tr><td colSpan={7} className="px-3 py-8 text-center text-slate-400">No student organisers with a roll number yet. Add them in Team &amp; faculty (student levels) with the roll number filled in.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
