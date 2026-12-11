import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { isStudentLevel, roleOf, type TeamGroup, type Tier } from '../data/team';

const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const COLS: [Tier, string][] = [['leadership', 'Leadership'], ['faculty', 'Faculty team'], ['students', 'Student team']];
const tierOf = (g: TeamGroup): Tier => g.tier ?? (/student|volunteer/.test(g.id) ? 'students' : /patron|convenor/.test(g.id) ? 'leadership' : 'faculty');

/** Admin: add, rename, reorder, hide or delete levels (categories) in each column of the Team section. */
export function LevelsPanel({ groups, setGroups, save }: { groups: TeamGroup[]; setGroups: (f: (g: TeamGroup[]) => TeamGroup[]) => void; save: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const set = (id: string, p: Partial<TeamGroup>) => setGroups((gs) => gs.map((g) => (g.id === id ? { ...g, ...p } : g)));
  const move = (id: string, d: number) => setGroups((gs) => {
    const i = gs.findIndex((g) => g.id === id); const t = tierOf(gs[i]);
    let j = i + d; while (j >= 0 && j < gs.length && tierOf(gs[j]) !== t) j += d; // jump to the next level in the same column
    if (j < 0 || j >= gs.length) return gs;
    const n = [...gs]; [n[i], n[j]] = [n[j], n[i]]; return n;
  });
  const add = (t: Tier) => setGroups((gs) => {
    const id = 'lvl-' + Date.now().toString(36);
    const g: TeamGroup = { id, tier: t, title: 'New level', short: 'New level', subtitle: '', members: [], custom: true, display: 'cards' };
    const last = gs.map(tierOf).lastIndexOf(t);
    const n = [...gs]; n.splice(last < 0 ? n.length : last + 1, 0, g); return n;
  });
  const del = (g: TeamGroup) => {
    if (g.custom) {
      if (!confirm(`Delete the level “${g.title}”${g.members.length ? ` and its ${g.members.length} people` : ''}? This cannot be undone after saving.`)) return;
      setGroups((gs) => gs.filter((x) => x.id !== g.id));
    } else set(g.id, { removed: !g.removed });
  };
  return (
    <div className="mt-5 space-y-4">
      <p className="text-sm text-slate-400">Levels are the categories inside each column of the Team section (for example Co-Convenors in the faculty team). Add a level, type its name, choose how its people appear, then press <b>Save levels</b>. Then add people to it in <b>Organising committee</b> or in the <b>Team</b> tab of the Google Sheet.</p>
      <div className="grid gap-4 lg:grid-cols-3">
        {COLS.map(([t, label]) => (
          <div key={t} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="font-display text-lg font-semibold">{label}</p>
            <ul className="mt-3 space-y-3">
              {groups.filter((g) => tierOf(g) === t).map((g) => (
                <li key={g.id} className={`rounded-xl border p-3 ${g.removed ? 'border-dashed border-white/15 opacity-60' : 'border-white/10'}`}>
                  <div className="flex items-center gap-1">
                    <input className={inp} value={g.title} disabled={g.removed} aria-label="Level name" onChange={(e) => set(g.id, { title: e.target.value, short: e.target.value })} />
                    <button onClick={() => move(g.id, -1)} className="rounded p-1.5 hover:bg-white/10" aria-label="Move up"><ArrowUp size={14} /></button>
                    <button onClick={() => move(g.id, 1)} className="rounded p-1.5 hover:bg-white/10" aria-label="Move down"><ArrowDown size={14} /></button>
                    {g.id !== 'associates' && <button onClick={() => del(g)} title={g.custom ? 'Delete level' : g.removed ? 'Show this level again' : 'Hide this level'} className={`rounded p-1.5 hover:bg-white/10 ${g.custom ? 'text-red-500' : ''}`} aria-label={g.custom ? 'Delete level' : g.removed ? 'Show level' : 'Hide level'}>
                      {g.custom ? <Trash2 size={14} /> : g.removed ? <Eye size={14} /> : <EyeOff size={14} />}</button>}
                  </div>
                  {g.removed ? <p className="mt-2 text-xs text-slate-400">Hidden on the website. Press the eye to show it again.</p> : <>
                    <input className={inp + ' mt-2'} value={g.subtitle ?? ''} placeholder="Subtitle (optional, e.g. Second-year students)" onChange={(e) => set(g.id, { subtitle: e.target.value })} />
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {g.id === 'associates' ? <p className="col-span-2 text-xs text-slate-400">Shows the full faculty list (Faculty list tab).</p> : <>
                        <select className={inp} value={g.display ?? 'cards'} onChange={(e) => set(g.id, { display: e.target.value as TeamGroup['display'] })} aria-label="How people appear">
                          <option value="cards">Photo cards</option><option value="scroll">Scrolling photos</option>
                        </select>
                        {isStudentLevel(g) ? <input className={inp} value={g.role ?? ''} placeholder={roleOf(g)} onChange={(e) => set(g.id, { role: e.target.value })} aria-label="Role shown for everyone in this level" title="Role shown for everyone in this level" />
                          : <span className="self-center text-xs text-slate-400">{g.members.length} people</span>}
                      </>}
                    </div>
                  </>}
                </li>
              ))}
            </ul>
            <button onClick={() => add(t)} className="btn-ghost mt-3 !py-2"><Plus size={14} /> Add a level</button>
          </div>
        ))}
      </div>
      <button disabled={busy} onClick={async () => { setBusy(true); await save(); setBusy(false); }} className="btn-primary !py-2 disabled:opacity-50"><Save size={14} /> Save levels</button>
    </div>
  );
}
