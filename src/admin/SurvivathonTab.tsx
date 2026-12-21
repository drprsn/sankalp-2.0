import { askPassword } from '../lib/askPassword';
import { ArrowDown, ArrowUp, Brain, Copy, Keyboard, ListChecks, Download, Eye, Gamepad2, Image as ImageIcon, KeyRound, Loader2, MonitorPlay, Plus, RefreshCw, Save, Settings, Trash2, Trophy, Wand2, Zap } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { fileToBase64 } from '../lib/api';
import { Console } from '../survivathon/Console';
import { PuzzleCard } from '../survivathon/Stage';
import { SEED_PUZZLES } from '../survivathon/seed';
import { medal, roundColor, type BoardRow, type Live, type Puzzle, type Solver } from '../survivathon/lib';

type Call = <T = Record<string, unknown>>(body: Record<string, unknown>) => Promise<(T & { ok: boolean }) | null>;
type SaveKey = (key: string, value: unknown) => Promise<boolean>;
type SvSettings = { enabled: boolean; gameName: string; allow: 'shortlisted' | 'paid' | 'all'; maxAttempts: number; hintPenalty: number; rankPoints: number[]; othersPct: number; wrongPenalty: number; showBoard: boolean; boardTop: number };
type Host = { username: string; name: string; active: boolean; created: string };
type Bonus = { id: string; teamId: string; team: string; points: number; reason: string; at: string };
type AdminData = { settings: SvSettings; defaults: SvSettings; puzzles: Puzzle[]; hosts: Host[]; bonus: Bonus[] };

const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const lbl = 'block text-xs font-semibold text-slate-400';
const SECTIONS = [
  { id: 'run', l: 'Run the game', i: Gamepad2 }, { id: 'puzzles', l: 'Puzzles', i: Wand2 }, { id: 'points', l: 'Points & leaderboard', i: Trophy },
  { id: 'hosts', l: 'Organisers', i: KeyRound }, { id: 'settings', l: 'Settings', i: Settings },
] as const;

/** Admin → Survivathon: the puzzle game for every branch. Only the admin can change puzzles, points and settings. */
export function SurvivathonTab({ call, saveKey }: { call: Call; saveKey: SaveKey }) {
  const [sec, setSec] = useState<(typeof SECTIONS)[number]['id']>('run');
  const [data, setData] = useState<AdminData | null>(null);
  const load = useCallback(async () => { const r = await call<AdminData>({ action: 'svAdminData' }); if (r) setData(r); }, [call]);
  useEffect(() => { load(); }, [load]);
  const origin = window.location.origin;
  return (
    <div>
      <p className="flex items-center gap-2 font-display text-xl font-semibold"><Gamepad2 size={20} /> Survivathon · puzzle game</p>
      <p className="mt-1 max-w-4xl text-sm text-slate-400">A side activity for all branches during the 24 hours: cinema, logic, word and memory puzzles. No coding. Teams play at <b>{origin}/survivathon</b> (team leader only: Team ID + the team dashboard access code), the hall projector shows <b>{origin}/survivathon/screen</b>, and organisers run the rounds at <b>{origin}/survivathon/host</b>. Puzzles and answers are kept in the tabs “Survivathon Puzzles” and “Survivathon Answers” of the Google Sheet; registrations are only read.</p>
      {data && <p className="mt-2 text-sm">Game for teams: <b className={data.settings.enabled ? 'text-brand-lime' : 'text-amber-300'}>{data.settings.enabled ? 'OPEN' : 'closed'}</b>
        <button onClick={async () => { if (await saveKey('survivathon', { ...data.settings, enabled: !data.settings.enabled })) load(); }} className="btn-ghost ml-3 !px-3 !py-1 text-xs">{data.settings.enabled ? 'Close for teams' : 'Open for teams'}</button></p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {SECTIONS.map((s) => <button key={s.id} onClick={() => setSec(s.id)} className={`flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-sm font-medium ${sec === s.id ? 'border-ink bg-brand-yellow text-ink' : 'border-ink/15 text-slate-400 hover:text-ink'}`}><s.i size={14} /> {s.l}</button>)}
      </div>
      <div className="mt-5">
        {!data && <p className="text-sm text-slate-400"><Loader2 size={14} className="inline animate-spin" /> Loading…</p>}
        {data && sec === 'run' && <Console isAdmin load={() => call<Live>({ action: 'svLive' })} send={async (cmd, extra) => !!(await call({ action: 'svControl', cmd, ...extra }))} />}
        {data && sec === 'puzzles' && <Puzzles call={call} initial={data.puzzles} onSaved={load} />}
        {data && sec === 'points' && <Points call={call} saveKey={saveKey} bonus={data.bonus} reload={load} />}
        {data && sec === 'hosts' && <Hosts call={call} hosts={data.hosts} reload={load} />}
        {data && sec === 'settings' && <SettingsForm saveKey={saveKey} s={data.settings} d={data.defaults} reload={load} />}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- puzzles */
const blank = (round: string, order: number): Puzzle => ({ id: '', round, order, type: 'text', title: 'New puzzle', question: '', memorise: '', image: '', options: [], answer: '', hint: '', explanation: '', time: 60, points: 100, showFor: 8, double: false, active: true });

function Puzzles({ call, initial, onSaved }: { call: Call; initial: Puzzle[]; onSaved: () => void }) {
  const [list, setList] = useState<Puzzle[]>(initial); const [open, setOpen] = useState<number | null>(null); const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(''); const [msg, setMsg] = useState(''); const [prev, setPrev] = useState<number | null>(null);
  useEffect(() => { setList(initial); setDirty(false); }, [initial]);
  const rounds = useMemo(() => Array.from(new Set(list.map((p) => p.round))), [list]);
  const set = (i: number, patch: Partial<Puzzle>) => { setList((l) => l.map((p, k) => (k === i ? { ...p, ...patch } : p))); setDirty(true); };
  const move = (i: number, d: number) => { setList((l) => { const t = i + d; if (t < 0 || t >= l.length) return l; const c = [...l]; [c[i], c[t]] = [c[t], c[i]]; return c; }); setDirty(true); setOpen(null); };
  const save = async () => {
    setBusy('save'); setMsg('');
    const r = await call<{ count: number }>({ action: 'svSavePuzzles', puzzles: list.map((p, i) => ({ ...p, order: i + 1 })) });
    setBusy(''); if (r) { setMsg(`Saved ${r.count} puzzles.`); setDirty(false); onSaved(); }
  };
  const starter = () => {
    const have = new Set(list.map((p) => p.title.toLowerCase()));
    const add = SEED_PUZZLES.filter((p) => !have.has(p.title.toLowerCase()));
    if (!add.length) { setMsg('The starter puzzles are already in the list.'); return; }
    if (!confirm(`Add ${add.length} starter puzzles (cinema emoji, guess the star, logic, word play, speed & memory)? You can edit or delete any of them. Press Save afterwards.`)) return;
    setList((l) => [...l, ...add.map((p) => ({ ...p }))]); setDirty(true);
  };
  const upload = async (i: number, f?: File) => { if (!f) return; setBusy('img' + i); const r = await call<{ url: string }>({ action: 'uploadImage', name: f.name, type: f.type, data: await fileToBase64(f) }); if (r) set(i, { image: r.url }); setBusy(''); };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => { setList((l) => [...l, blank(rounds[rounds.length - 1] || 'Round 1', l.length + 1)]); setOpen(list.length); setDirty(true); }} className="btn-ghost !py-2"><Plus size={14} /> Add puzzle</button>
        <button onClick={starter} className="btn-ghost !py-2"><Wand2 size={14} /> Add starter puzzles</button>
        <button onClick={save} disabled={!dirty || !!busy} className="btn-primary !py-2 disabled:opacity-40">{busy === 'save' ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save puzzles</button>
        {dirty && <span className="text-xs font-semibold text-amber-300">Unsaved changes</span>}
        {msg && <span className="text-xs text-brand-lime">{msg}</span>}
        <span className="ml-auto text-xs text-slate-400">{list.length} puzzles · {list.filter((p) => p.active).length} active</span>
      </div>
      <p className="mt-2 max-w-4xl text-xs text-slate-400"><b>Typed answer</b>: teams type it; give every accepted answer separated by <code>|</code> (e.g. <code>Baahubali|Bahubali</code>). Capitals, spaces and punctuation do not matter; numbers like “5 minutes” match 5. <b>Choice</b>: one option per line; the answer is the letter (A, B, C…). <b>Memory</b>: the “Memorise” text and picture are shown for the seconds you set, then hidden, and the question appears. Pictures: upload your own (for example, a still or photo you have the right to use).</p>
      <ul className="mt-4 space-y-2">
        {list.map((p, i) => (
          <li key={i} className={`rounded-2xl border-2 ${open === i ? 'border-ink' : 'border-ink/10'} bg-snow`}>
            <div className="flex flex-wrap items-center gap-2 px-3 py-2">
              <span className="h-3 w-3 shrink-0 rounded-full border-2 border-ink" style={{ background: roundColor(p.round, rounds) }} />
              <span className="w-6 text-center text-xs text-slate-400">{i + 1}</span>
              <span className="text-slate-400">{p.type === 'choice' ? <ListChecks size={15} /> : p.type === 'flash' ? <Brain size={15} /> : <Keyboard size={15} />}</span>
              <button onClick={() => setOpen(open === i ? null : i)} className={`min-w-0 flex-1 truncate text-left text-sm font-semibold ${p.active ? '' : 'line-through opacity-50'}`}>{p.title || '(no title)'} <span className="font-normal text-slate-400">· {p.round}</span>{p.double && <Zap size={12} className="ml-1 inline text-brand-red" />}</button>
              {!p.answer && <span className="text-xs font-semibold text-red-300">no answer</span>}
              <span className="hidden text-xs text-slate-400 md:inline">{p.time}s · {p.points} pts</span>
              <button onClick={() => setPrev(prev === i ? null : i)} className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-white/5" title="Preview"><Eye size={14} /></button>
              <button onClick={() => move(i, -1)} className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-white/5" title="Up"><ArrowUp size={14} /></button>
              <button onClick={() => move(i, 1)} className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-white/5" title="Down"><ArrowDown size={14} /></button>
              <button onClick={() => { setList((l) => [...l.slice(0, i + 1), { ...p, id: '', title: p.title + ' (copy)' }, ...l.slice(i + 1)]); setDirty(true); }} className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-white/5" title="Duplicate"><Copy size={14} /></button>
              <button onClick={() => { if (confirm(`Delete "${p.title}"?`)) { setList((l) => l.filter((_, k) => k !== i)); setDirty(true); setOpen(null); } }} className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-red-300/10 hover:text-red-300" title="Delete"><Trash2 size={14} /></button>
            </div>
            {prev === i && <div className="border-t-2 border-ink/10 p-3"><PuzzleCard p={{ ...p, hasHint: !!p.hint }} startedAt={0} endsAt={9e15} now={p.showFor * 1000 + 1} status="open" color={roundColor(p.round, rounds)} showOptions />
              {p.type === 'flash' && <p className="mt-2 rounded-lg bg-paper px-3 py-2 text-xs"><b>Shown first for {p.showFor}s:</b> {p.memorise}</p>}</div>}
            {open === i && (
              <div className="grid gap-3 border-t-2 border-ink/10 p-4 md:grid-cols-2">
                <label className={lbl}>Round<input list="sv-rounds" className={inp + ' mt-1'} value={p.round} onChange={(e) => set(i, { round: e.target.value })} /></label>
                <label className={lbl}>Type<select className={inp + ' mt-1'} value={p.type} onChange={(e) => set(i, { type: e.target.value as Puzzle['type'] })}><option value="text">Typed answer</option><option value="choice">Choice (A, B, C…)</option><option value="flash">Memory (show, hide, ask)</option></select></label>
                <label className={lbl + ' md:col-span-2'}>Title<input className={inp + ' mt-1'} value={p.title} onChange={(e) => set(i, { title: e.target.value })} /></label>
                {p.type === 'flash' && <label className={lbl + ' md:col-span-2'}>Memorise (shown first, then hidden)<textarea rows={3} className={inp + ' mt-1'} value={p.memorise} onChange={(e) => set(i, { memorise: e.target.value })} /></label>}
                <label className={lbl + ' md:col-span-2'}>Question<textarea rows={4} className={inp + ' mt-1'} value={p.question} onChange={(e) => set(i, { question: e.target.value })} /></label>
                {p.type === 'choice' && <label className={lbl + ' md:col-span-2'}>Options (one per line, up to 8)<textarea rows={4} className={inp + ' mt-1'} value={p.options.join('\n')} onChange={(e) => set(i, { options: e.target.value.split('\n').slice(0, 8) })} /></label>}
                <label className={lbl}>Answer {p.type === 'choice' ? '(letter, e.g. B)' : '(accepted answers separated by |)'}<input className={inp + ' mt-1'} value={p.answer} onChange={(e) => set(i, { answer: e.target.value })} /></label>
                <label className={lbl}>Hint (optional; costs points)<input className={inp + ' mt-1'} value={p.hint} onChange={(e) => set(i, { hint: e.target.value })} /></label>
                <label className={lbl + ' md:col-span-2'}>Explanation shown with the answer (optional)<input className={inp + ' mt-1'} value={p.explanation} onChange={(e) => set(i, { explanation: e.target.value })} /></label>
                <div className="md:col-span-2">
                  <span className={lbl}>Picture (optional)</span>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <input className={inp + ' flex-1'} placeholder="Image link, or upload →" value={p.image} onChange={(e) => set(i, { image: e.target.value })} />
                    <span className="btn-ghost relative !px-3 !py-2 text-xs">{busy === 'img' + i ? <Loader2 size={14} className="animate-spin" /> : <ImageIcon size={14} />} Upload<input type="file" accept="image/*" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => upload(i, e.target.files?.[0])} /></span>
                    {p.image && <img src={p.image} alt="" className="h-12 rounded border border-ink/20" />}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 md:col-span-2">
                  <label className={lbl}>Time to answer (sec)<input type="number" min={10} className={inp + ' mt-1'} value={p.time} onChange={(e) => set(i, { time: Number(e.target.value) })} /></label>
                  <label className={lbl}>Points (for 1st)<input type="number" min={0} className={inp + ' mt-1'} value={p.points} onChange={(e) => set(i, { points: Number(e.target.value) })} /></label>
                  {p.type === 'flash' ? <label className={lbl}>Show for (sec)<input type="number" min={2} className={inp + ' mt-1'} value={p.showFor} onChange={(e) => set(i, { showFor: Number(e.target.value) })} /></label> : <span />}
                </div>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={p.double} onChange={(e) => set(i, { double: e.target.checked })} /> Double points</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={p.active} onChange={(e) => set(i, { active: e.target.checked })} /> Active (can be started)</label>
              </div>
            )}
          </li>
        ))}
      </ul>
      <datalist id="sv-rounds">{rounds.map((r) => <option key={r} value={r} />)}</datalist>
      {!list.length && <p className="mt-4 text-sm text-slate-400">No puzzles yet. Press <b>Add starter puzzles</b> for a ready set of 50, or add your own.</p>}
      {dirty && <button onClick={save} disabled={!!busy} className="btn-primary mt-4 !py-2"><Save size={14} /> Save puzzles</button>}
    </div>
  );
}

/* ------------------------------------------------------- points & leaderboard */
type Full = { rows: (BoardRow & { hints: number; wrong: number; bonus: number })[]; perPuzzle: Record<string, Solver[]>; runs: Record<string, { title: string; round: string; startedAt: number; by?: string }> };
function Points({ call, saveKey, bonus, reload }: { call: Call; saveKey: SaveKey; bonus: Bonus[]; reload: () => void }) {
  const [full, setFull] = useState<Full | null>(null); const [busy, setBusy] = useState(false); const [teams, setTeams] = useState<{ id: string; name: string }[]>([]);
  const [b, setB] = useState({ teamId: '', points: '', reason: '' }); const [msg, setMsg] = useState(''); const [show, setShow] = useState('');
  const load = useCallback(async () => { setBusy(true); const r = await call<Full>({ action: 'svFullBoard' }); if (r) setFull(r); setBusy(false); }, [call]);
  useEffect(() => { load(); call<{ rows: Record<string, unknown>[] }>({ action: 'listRegs' }).then((r) => r && setTeams(r.rows.filter((x) => String(x['Team ID'] ?? '').trim()).map((x) => ({ id: String(x['Team ID']), name: String(x['Team name']) })))); }, [load, call]);
  const csv = () => {
    if (!full) return;
    const lines = [['Rank', 'Team ID', 'Team', 'Points', 'Solved', 'First to solve', 'Hints used', 'Wrong answers', 'Bonus'], ...full.rows.map((r) => [r.rank, r.teamId, r.team, r.points, r.solved, r.firsts, r.hints, r.wrong, r.bonus])];
    const blob = new Blob([lines.map((l) => l.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'survivathon-leaderboard.csv'; a.click();
  };
  const addBonus = async () => {
    const t = teams.find((x) => x.id === b.teamId); const pts = Number(b.points);
    if (!t || !pts) return;
    const next = [...bonus, { id: Math.random().toString(36).slice(2, 9), teamId: t.id, team: t.name, points: pts, reason: b.reason.trim(), at: new Date().toISOString() }];
    if (await saveKey('svBonus', next)) { setB({ teamId: '', points: '', reason: '' }); setMsg('Bonus saved.'); reload(); load(); }
  };
  const reset = async () => {
    const w = prompt('Start a fresh game? All answers so far are kept in a renamed tab of the sheet, and the leaderboard starts from zero.\n\nType RESET to confirm:');
    if (w !== 'RESET') return;
    const clearBonus = confirm('Also remove all bonus points? (OK = remove, Cancel = keep)');
    if (await call({ action: 'svReset', confirm: 'RESET', bonus: clearBonus })) { setMsg('Fresh game started.'); reload(); load(); }
  };
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="flex items-center gap-2 font-display text-lg font-semibold"><Trophy size={18} /> Leaderboard</p>
          <button onClick={load} className="btn-ghost ml-auto !py-1.5 text-xs"><RefreshCw size={12} className={busy ? 'animate-spin' : ''} /> Refresh</button>
          <button onClick={csv} className="btn-ghost !py-1.5 text-xs"><Download size={12} /> CSV</button>
          <a href="/survivathon/screen" target="_blank" rel="noreferrer" className="btn-ghost !py-1.5 text-xs"><MonitorPlay size={12} /> Projector ↗</a>
        </div>
        <p className="mt-1 text-xs text-slate-400">Points: the fastest correct teams get the most (see Settings). Ties: more “first to solve”, then more puzzles solved, then whoever reached the score earlier.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm"><thead><tr className="text-left text-xs text-slate-400"><th className="py-1">#</th><th>Team</th><th className="text-right">Points</th><th className="text-right">Solved</th><th className="text-right">First</th><th className="text-right">Hints</th><th className="text-right">Wrong</th><th className="text-right">Bonus</th></tr></thead>
            <tbody>{(full?.rows ?? []).map((r) => <tr key={r.teamId} className="border-t border-white/5"><td className="py-1.5">{medal(r.rank)}</td><td><b>{r.team}</b> <span className="font-mono text-xs text-slate-400">{r.teamId}</span></td><td className="text-right font-head font-bold">{r.points}</td><td className="text-right">{r.solved}</td><td className="text-right">{r.firsts}</td><td className="text-right">{r.hints}</td><td className="text-right">{r.wrong}</td><td className="text-right">{r.bonus || ''}</td></tr>)}</tbody></table>
          {full && !full.rows.length && <p className="py-3 text-sm text-slate-400">No points yet.</p>}
        </div>
        {full && Object.keys(full.perPuzzle).length > 0 && (
          <div className="mt-4"><p className="text-xs font-semibold text-slate-400">Who solved each puzzle</p>
            <div className="mt-1 flex flex-wrap gap-2">{Object.entries(full.runs).map(([pid, r]) => <button key={pid} onClick={() => setShow(show === pid ? '' : pid)} className={`rounded-full border px-3 py-1 text-xs ${show === pid ? 'border-ink bg-brand-yellow' : 'border-ink/20'}`}>{r.title} ({full.perPuzzle[pid]?.length ?? 0})</button>)}</div>
            {show && <ol className="mt-2 space-y-1 text-sm">{(full.perPuzzle[show] ?? []).map((s) => <li key={s.teamId}>{medal(s.rank)} {s.team} · {s.secs}s · +{s.points}{s.hint ? ' (hint)' : ''}</li>)}{!(full.perPuzzle[show] ?? []).length && <li className="text-slate-400">Nobody solved it.</li>}</ol>}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <p className="font-display text-lg font-semibold">Bonus points</p>
        <p className="mt-1 text-xs text-slate-400">For activities run off-screen (for example a physical Survivathon challenge) or a correction. Use a minus sign to take points away. Only the admin can do this.</p>
        <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-[2fr_100px_2fr_auto]">
          <select className={inp} value={b.teamId} onChange={(e) => setB({ ...b, teamId: e.target.value })}><option value="">Choose team…</option>{teams.map((t) => <option key={t.id} value={t.id}>{t.id} · {t.name}</option>)}</select>
          <input className={inp} placeholder="+50" value={b.points} onChange={(e) => setB({ ...b, points: e.target.value.replace(/[^\d-]/g, '') })} />
          <input className={inp} placeholder="Reason (e.g. Treasure hunt winner)" value={b.reason} onChange={(e) => setB({ ...b, reason: e.target.value })} />
          <button disabled={!b.teamId || !Number(b.points)} onClick={addBonus} className="btn-primary !py-2 disabled:opacity-40"><Plus size={14} /> Add</button>
        </div>
        {msg && <p className="mt-2 text-xs text-brand-lime">{msg}</p>}
        <ul className="mt-3 divide-y divide-white/5 text-sm">
          {bonus.map((x) => <li key={x.id} className="flex items-center gap-3 py-1.5"><b className={x.points < 0 ? 'text-red-300' : 'text-brand-lime'}>{x.points > 0 ? '+' : ''}{x.points}</b><span>{x.teamId} · {x.team}</span><span className="text-xs text-slate-400">{x.reason}</span><button onClick={async () => { if (confirm('Remove this bonus?') && (await saveKey('svBonus', bonus.filter((y) => y.id !== x.id)))) { reload(); load(); } }} className="ml-auto text-slate-400 hover:text-red-300"><Trash2 size={14} /></button></li>)}
          {!bonus.length && <li className="py-2 text-xs text-slate-400">No bonus points.</li>}
        </ul>
      </div>

      <div className="rounded-2xl border border-red-300/30 bg-red-400/5 p-5">
        <p className="font-display text-lg font-semibold">Fresh game</p>
        <p className="mt-1 text-xs text-slate-400">Use after a practice run. Every answer so far is kept in a renamed copy of the “Survivathon Answers” tab; the leaderboard starts from zero. Puzzles and organiser logins stay.</p>
        <button onClick={reset} className="btn-ghost mt-3 !border-red-300 !py-2 text-sm !text-red-300">Start a fresh game…</button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- organisers */
function Hosts({ call, hosts, reload }: { call: Call; hosts: Host[]; reload: () => void }) {
  const [n, setN] = useState({ name: '', username: '', password: '' }); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  const save = async (u: Partial<Host> & { password?: string }) => { setBusy(true); const r = await call({ action: 'svSaveHost', ...u }); setBusy(false); if (r) { setMsg('Saved.'); reload(); return true; } return false; };
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <p className="flex items-center gap-2 font-display text-lg font-semibold"><KeyRound size={18} /> Organiser logins</p>
      <p className="mt-1 text-xs text-slate-400">Student organisers log in at <b>{window.location.origin}/survivathon/host</b>. They can only <b>start, close, reveal and extend</b> puzzles. They cannot edit puzzles, points or settings, and they see an answer only after it is revealed. The admin can do everything from “Run the game”.</p>
      <div className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-[1fr_1fr_1fr_auto]">
        <input className={inp} placeholder="Name" value={n.name} onChange={(e) => setN({ ...n, name: e.target.value })} />
        <input className={inp} placeholder="Username" value={n.username} onChange={(e) => setN({ ...n, username: e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, '') })} />
        <input className={inp} type="password" placeholder="Password (min 6)" value={n.password} onChange={(e) => setN({ ...n, password: e.target.value })} autoComplete="new-password" />
        <button disabled={busy || !n.username || n.password.length < 6} onClick={async () => { if (await save(n)) setN({ name: '', username: '', password: '' }); }} className="btn-primary !py-2 disabled:opacity-40">Add login</button>
      </div>
      {msg && <p className="mt-2 text-xs text-brand-lime">{msg}</p>}
      <ul className="mt-4 divide-y divide-white/5 text-sm">
        {hosts.map((u) => (
          <li key={u.username} className="flex flex-wrap items-center gap-3 py-2">
            <span className="font-semibold">{u.name}</span><span className="font-mono text-xs text-slate-400">{u.username}</span>
            <span className={`text-xs ${u.active ? 'text-brand-lime' : 'text-slate-500'}`}>{u.active ? 'Active' : 'Turned off'}</span>
            <span className="flex-1" />
            <button onClick={() => save({ username: u.username, name: u.name, active: !u.active })} className="btn-ghost !px-3 !py-1 text-xs">{u.active ? 'Turn off' : 'Turn on'}</button>
            <button onClick={async () => { const pw = await askPassword(`New password for ${u.username} (min 6 characters):`); if (pw) await save({ username: u.username, name: u.name, active: u.active, password: pw }); }} className="btn-ghost !px-3 !py-1 text-xs">Reset password</button>
            <button onClick={async () => { if (confirm(`Remove the login ${u.username}?`)) { await call({ action: 'svDeleteHost', username: u.username }); reload(); } }} className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-red-300/10 hover:text-red-300" title="Remove"><Trash2 size={14} /></button>
          </li>
        ))}
        {!hosts.length && <li className="py-3 text-xs text-slate-400">No organiser logins yet.</li>}
      </ul>
    </div>
  );
}

/* ---------------------------------------------------------------- settings */
function SettingsForm({ saveKey, s, d, reload }: { saveKey: SaveKey; s: SvSettings; d: SvSettings; reload: () => void }) {
  const [f, setF] = useState<SvSettings>(s); const [rp, setRp] = useState((s.rankPoints ?? d.rankPoints).join(', ')); const [msg, setMsg] = useState('');
  const save = async () => {
    const rankPoints = rp.split(/[,\s]+/).map(Number).filter((x) => !isNaN(x) && x >= 0).slice(0, 20);
    if (await saveKey('survivathon', { ...f, rankPoints: rankPoints.length ? rankPoints : d.rankPoints })) { setMsg('Saved. Teams see the change within a few minutes.'); reload(); }
  };
  const num = (k: keyof SvSettings, v: string) => setF({ ...f, [k]: Number(v.replace(/[^\d]/g, '')) || 0 });
  return (
    <div className="max-w-3xl space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={f.enabled} onChange={(e) => setF({ ...f, enabled: e.target.checked })} /> <b>Game open for teams</b> (teams can log in at /survivathon)</label>
      <div className="grid gap-3 md:grid-cols-2">
        <label className={lbl}>Game name<input className={inp + ' mt-1'} value={f.gameName} onChange={(e) => setF({ ...f, gameName: e.target.value })} /></label>
        <label className={lbl}>Who can play<select className={inp + ' mt-1'} value={f.allow} onChange={(e) => setF({ ...f, allow: e.target.value as SvSettings['allow'] })}><option value="shortlisted">Shortlisted teams (and paid waitlisted)</option><option value="paid">Only teams whose fee is paid</option><option value="all">Every registered team</option></select></label>
        <label className={lbl}>Attempts per puzzle (0 = no limit)<input className={inp + ' mt-1'} value={f.maxAttempts} onChange={(e) => num('maxAttempts', e.target.value)} /></label>
        <label className={lbl}>Hint costs (% of the points)<input className={inp + ' mt-1'} value={f.hintPenalty} onChange={(e) => num('hintPenalty', e.target.value)} /></label>
        <label className={lbl + ' md:col-span-2'}>Points by finishing order (% of the puzzle’s points for 1st, 2nd, 3rd…)<input className={inp + ' mt-1'} value={rp} onChange={(e) => setRp(e.target.value)} /></label>
        <label className={lbl}>Everyone after that gets (%)<input className={inp + ' mt-1'} value={f.othersPct} onChange={(e) => num('othersPct', e.target.value)} /></label>
        <label className={lbl}>Points taken for each wrong answer<input className={inp + ' mt-1'} value={f.wrongPenalty} onChange={(e) => num('wrongPenalty', e.target.value)} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={f.showBoard} onChange={(e) => setF({ ...f, showBoard: e.target.checked })} /> Show the leaderboard to teams and on the projector</label>
        <label className={lbl}>Teams shown on the leaderboard<input className={inp + ' mt-1'} value={f.boardTop} onChange={(e) => num('boardTop', e.target.value)} /></label>
      </div>
      <p className="text-xs text-slate-400">Example with the default: a 100-point puzzle gives 100, 80, 65, 55, 50, 45, 40 points to the first seven correct teams and 30 to every later correct team. Double-points puzzles count twice. Hiding the leaderboard near the end keeps the suspense.</p>
      <div className="flex gap-2"><button onClick={save} className="btn-primary !py-2"><Save size={14} /> Save settings</button><button onClick={() => { setF({ ...d, enabled: f.enabled }); setRp(d.rankPoints.join(', ')); }} className="btn-ghost !py-2">Defaults</button></div>
      {msg && <p className="text-xs text-brand-lime">{msg}</p>}
    </div>
  );
}
