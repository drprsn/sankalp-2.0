import { Plus, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { BUILTIN, normFields, slugKey, type CustomField, type FieldType, type MemberFields, type Tier } from '../data/fields';
import { STUDENT_ROLE, type TeamGroup } from '../data/team';

type Cfg = Record<string, unknown>;
type SaveKey = (key: string, value: unknown) => Promise<boolean>;
const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const TYPES: [FieldType, string][] = [['text', 'Short text'], ['long', 'Long text'], ['link', 'Web link'], ['email', 'Email'], ['phone', 'Phone number']];
const TIERS: [Tier | 'all', string][] = [['faculty', 'Leadership & faculty'], ['students', 'Student team'], ['all', 'Everyone']];

/** Admin decides which details are asked for and shown, and can add fields of their own. */
export function FieldsPanel({ cfg, saveKey, groups, setGroups }: { cfg: Cfg; saveKey: SaveKey; groups: TeamGroup[]; setGroups: (g: TeamGroup[]) => void }) {
  const [mf, setMf] = useState<MemberFields>(() => normFields(cfg.memberFields, cfg.studentShow as Record<string, boolean>));
  const [msg, setMsg] = useState('');
  const setB = (t: Tier, k: string, p: Partial<{ use: boolean; show: boolean }>) => setMf((x) => ({ ...x, [t]: { ...x[t], [k]: { ...x[t][k], ...p } } }));
  const setC = (i: number, p: Partial<CustomField>) => setMf((x) => ({ ...x, custom: x.custom.map((c, k) => (k === i ? { ...c, ...p } : c)) }));
  const addC = () => setMf((x) => ({ ...x, custom: [...x.custom, { key: '', label: '', type: 'text', tier: 'faculty', show: true }] }));
  const save = async () => {
    const used = new Set<string>();
    const custom = mf.custom.filter((c) => c.label.trim()).map((c) => {
      let key = c.key || slugKey(c.label); while (used.has(key)) key += '_2'; used.add(key);
      return { ...c, key, label: c.label.trim() };
    });
    const next = { ...mf, custom };
    if (await saveKey('memberFields', next)) { setMf(next); setMsg('Saved. The editor and the website now use these fields.'); }
  };
  const studs = groups.filter((g) => g.id in STUDENT_ROLE);
  const total = studs.reduce((a, g) => a + g.members.length, 0);
  const phones = studs.reduce((a, g) => a + g.members.filter((m) => m.showPhone).length, 0);
  const bulkPhone = async (v: boolean) => {
    if (!confirm(v ? `Show the contact number of all ${total} students on the website? Do this only if every student agreed.` : 'Hide the contact number of all students on the website?')) return;
    const next = groups.map((g) => (g.id in STUDENT_ROLE ? { ...g, members: g.members.map((m) => ({ ...m, showPhone: v })) } : g));
    if (await saveKey('team', next)) { setGroups(next); setMsg(v ? 'Numbers switched on for every student.' : 'Numbers switched off for every student.'); }
  };

  return (
    <div className="mt-5 space-y-6">
      <p className="text-sm text-slate-400">Choose which details you fill in for each person (<b>Ask</b>) and which appear on the website (<b>Show</b>). Name, photo and role are always used. A detail that is not shown is never sent to the website.</p>
      <div className="grid gap-5 lg:grid-cols-2">
        {(['faculty', 'students'] as Tier[]).map((t) => (
          <div key={t} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <p className="font-display text-lg font-semibold">{t === 'faculty' ? 'Leadership & faculty' : 'Student team'}</p>
            <table className="mt-3 w-full text-sm">
              <thead className="text-xs text-slate-400"><tr><th className="py-1 text-left">Field</th><th className="w-16">Ask</th><th className="w-16">Show</th></tr></thead>
              <tbody className="divide-y divide-white/5">
                {BUILTIN[t].map((f) => { const s = mf[t][f.key]; return (
                  <tr key={f.key}>
                    <td className="py-2">{f.label}</td>
                    <td className="text-center"><input type="checkbox" aria-label={`Ask ${f.label}`} checked={s.use} onChange={(e) => setB(t, f.key, { use: e.target.checked, show: e.target.checked ? s.show : false })} /></td>
                    <td className="text-center"><input type="checkbox" aria-label={`Show ${f.label}`} checked={s.show && s.use} disabled={!s.use} onChange={(e) => setB(t, f.key, { show: e.target.checked })} /></td>
                  </tr>); })}
              </tbody>
            </table>
            {t === 'students' && <>
              <p className="mt-3 text-xs text-slate-400">A contact number appears only when <b>Show</b> is ticked <b>and</b> that student’s own “Show number on website” is ticked ({phones} of {total} now).</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button onClick={() => bulkPhone(true)} className="btn-ghost !py-1.5 text-xs">Tick “show number” for all students</button>
                <button onClick={() => bulkPhone(false)} className="btn-ghost !py-1.5 text-xs">Untick for all</button>
              </div>
            </>}
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-brand-yellow/60 bg-white/[0.03] p-5">
        <p className="font-display text-lg font-semibold">Your own fields</p>
        <p className="mt-1 text-xs text-slate-400">Add any detail you need, for example “Year”, “Hostel block”, “Google Scholar”. It appears as a new box in the editor for the people you choose, and in the profile pop-up on the website when “Show” is ticked.</p>
        <div className="mt-4 space-y-2">
          {!mf.custom.length && <p className="text-sm text-slate-400">No extra fields yet.</p>}
          {mf.custom.map((c, i) => (
            <div key={i} className="grid items-center gap-2 sm:grid-cols-[1.4fr_1fr_1fr_auto_auto]">
              <input className={inp} placeholder="Field name (e.g. Year)" value={c.label} onChange={(e) => setC(i, { label: e.target.value })} />
              <select className={inp} value={c.type} onChange={(e) => setC(i, { type: e.target.value as FieldType })}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              <select className={inp} value={c.tier} onChange={(e) => setC(i, { tier: e.target.value as CustomField['tier'] })}>{TIERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={c.show} onChange={(e) => setC(i, { show: e.target.checked })} /> Show</label>
              <button onClick={() => { if (confirm(`Remove the field “${c.label || 'new'}”? Values already typed stay saved but are no longer shown.`)) setMf((x) => ({ ...x, custom: x.custom.filter((_, k) => k !== i) })); }} className="rounded p-2 text-red-500 hover:bg-white/10" aria-label="Remove field"><Trash2 size={15} /></button>
            </div>
          ))}
        </div>
        <button onClick={addC} className="btn-ghost mt-3 !py-2"><Plus size={14} /> Add a field</button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button onClick={save} className="btn-primary !py-2"><Save size={14} /> Save fields</button>
        {msg && <span className="text-sm text-brand-lime">{msg}</span>}
      </div>
    </div>
  );
}
