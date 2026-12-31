import { Building2, CheckCircle2, Download, Eye, Hash, KeyRound, Loader2, Mail, Plus, Printer, RefreshCw, Save, Shuffle, Trash2, UserPlus, X } from 'lucide-react';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { FileModal, type FileData } from '../components/FileView';
import { askPassword } from '../lib/askPassword';
import { printLabSheets, tLabel } from '../lib/labSheet';
import { savePdf } from '../lib/savePdf';
import { DEFAULTS, mergeFaculty } from '../lib/api';
import { FACULTY_DEPTS } from '../data/faculty';
import { SlotEditor, cleanSlots, type Slot } from './SlotEditor';

type Call = <T = Record<string, unknown>>(body: Record<string, unknown>) => Promise<(T & { ok: boolean }) | null>;
type SaveKey = (key: string, value: unknown) => Promise<boolean>;
type Cfg = Record<string, unknown> & { settings?: Record<string, unknown> };
type Lab = { name: string; cap: number; note: string; tables: number; seats: number; extra?: number };
type Team = { teamId: string; team: string; size: number; paid: boolean; rank: number | null; score: number | null; lab: string; table: number; tableTo?: number; members?: { name: string; roll: string; branch: string }[] };
type FMember = { name: string; venue: string; slots: Slot[] };
type Fac = { username: string; name: string; dept: string; people: string; place: string; active: boolean; members?: FMember[] };
type FacPerson = { name: string; designation: string; dept: string };
type CRow = { roll: string; name: string; dept: string; level: string; phone: string; stay?: boolean; email?: string; formMailedAt?: string; confirmMailedAt?: string; type: string; parentName: string; relation: string; parentPhone: string; hostel: string; room: string; hostelFor: string; state: string; note: string; by: string; uploadedAt: string; hasFile: boolean };

const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-2 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const on = (v: unknown) => v === true || String(v) === 'true';
const stName: Record<string, string> = { '': 'Not uploaded', submitted: 'Uploaded · to check', collected: 'Collected', verified: 'Verified · confirmed', redo: 'Asked to upload again' };
const stTone: Record<string, string> = { '': 'text-slate-400', submitted: 'text-amber-300', collected: 'text-sky-300', verified: 'text-brand-lime', redo: 'text-red-300' };

const capOf = (l: Lab) => (l.tables || 0) * (l.seats || 4);
/** Share of a table a team needs: a team bigger than half a table takes a whole table (4 or 3 members);
 *  a team of half a table or less (2 members) can share a table with another such team. */
const need = (size: number, seats: number) => (size * 2 <= seats ? 0.5 : Math.ceil(size / seats));


/**
 * Table numbers inside each lab. Each table seats `seats` students (4). If the lab has enough tables, every team gets
 * its own table (two 2-member teams may share one) and nobody is split. If not, and span is allowed, seats are filled
 * in order so a team may sit side by side across two neighbouring tables: 4-member teams still get whole tables,
 * 2-member teams first look for two free seats at one table. keep = keep the numbers already given, fill the rest.
 */
export function numberTables(labs: Lab[], teams: Team[], assign: Record<string, string>, current: Record<string, number>, keep: boolean, span = true, currentTo: Record<string, number> = {}) {
  const out: Record<string, number> = {}; const outTo: Record<string, number> = {}; const left: string[] = []; let spanned = 0;
  labs.forEach((l) => {
    const mine = teams.filter((t) => assign[t.teamId] === l.name);
    const S = l.seats; const seat: (string | null)[] = Array(l.tables * S).fill(null);
    const tableOfSeat = (i: number) => Math.floor(i / S) + 1;
    const freeRun = (i: number, n: number) => { if (i + n > seat.length) return false; for (let k = i; k < i + n; k++) if (seat[k]) return false; return true; };
    const take = (id: string, from: number, n: number) => { for (let k = from; k < from + n; k++) seat[k] = id; const a = tableOfSeat(from), b = tableOfSeat(from + n - 1); out[id] = a; if (b > a) { outTo[id] = b; spanned++; } };
    const R = l.tables - Math.min(l.extra ?? 0, l.tables); // tables 1..R are the lab's own; R+1..tables are added (one 3-4 member team each)
    const fit = (n: number, oneTable: boolean, lim = seat.length) => { for (let i = 0; i + n <= lim; i++) { if (oneTable && tableOfSeat(i) !== tableOfSeat(i + n - 1)) continue; if (freeRun(i, n)) return i; } return -1; };
    const emptyTable = (n: number) => { const w = Math.ceil(n / S) * S; const order = [...Array.from({ length: l.tables - R }, (_, k) => R + k), ...Array.from({ length: R }, (_, k) => k)];
      for (const k of order) if (k * S + w <= seat.length && freeRun(k * S, w)) return k * S; return -1; };
    if (keep) mine.forEach((t) => { const a = current[t.teamId]; if (!a || a > l.tables) return; const b = Math.min(l.tables, currentTo[t.teamId] > a ? currentTo[t.teamId] : a);
      for (let x = (a - 1) * S; x + t.size <= b * S; x++) if (freeRun(x, t.size)) { take(t.teamId, x, t.size); break; } });
    const todo = mine.filter((t) => !out[t.teamId]).sort((a, b) => b.size - a.size || a.teamId.localeCompare(b.teamId));
    // can the remaining teams sit with nobody split? (whole free tables; two small teams per table)
    const freeTables = Array.from({ length: l.tables }, (_, k) => freeRun(k * S, S)).filter(Boolean).length;
    const needed = todo.filter((t) => t.size * 2 > S).reduce((a, t) => a + Math.ceil(t.size / S), 0) + Math.ceil(todo.filter((t) => t.size * 2 <= S).length / 2);
    const noSplit = !span || needed <= freeTables;
    todo.forEach((t) => {
      let i = -1;
      if (t.size * 2 <= S) { i = fit(t.size, true, R * S); // small team: share one of the lab's own tables
        for (let k = R; i < 0 && k < l.tables; k++) if (freeRun(k * S, S)) i = k * S; } // else alone on a free added table
      else if (noSplit || t.size % S === 0) i = emptyTable(t.size); // a table of its own
      if (i < 0 && !noSplit) i = fit(t.size, false, t.size * 2 <= S ? R * S : seat.length); // short of tables: fill seats side by side
      if (i < 0) { left.push(t.teamId); return; }
      take(t.teamId, i, t.size);
    });
  });
  return { tables: out, tableTo: outTo, left, spanned };
}

/** Teams in an over-full block of tables (tables joined by a team sitting across them count as one block). */
export function crowdedTeams(labs: Lab[], teams: Team[], assign: Record<string, string>, tbl: Record<string, number>, tblTo: Record<string, number>) {
  const bad = new Set<string>();
  labs.forEach((l) => {
    const iv = teams.filter((t) => assign[t.teamId] === l.name && tbl[t.teamId]).map((t) => ({ id: t.teamId, a: tbl[t.teamId], b: Math.max(tbl[t.teamId], tblTo[t.teamId] || 0), n: t.size })).sort((x, y) => x.a - y.a);
    const R = l.tables - Math.min(l.extra ?? 0, l.tables);
    const shared: Record<number, number> = {}; iv.forEach((x) => { if (x.a > R) shared[x.a] = (shared[x.a] ?? 0) + 1; }); iv.forEach((x) => { if (x.a > R && shared[x.a] > 1) bad.add(x.id); }); // added table holds one team
    let blk: typeof iv = []; let b = -1;
    const flush = () => { if (!blk.length) return; const a = blk[0].a; if (blk.reduce((s, x) => s + x.n, 0) > (b - a + 1) * l.seats) blk.forEach((x) => bad.add(x.id)); };
    iv.forEach((x) => { if (x.a > b) { flush(); blk = [x]; b = x.b; } else { blk.push(x); b = Math.max(b, x.b); } }); flush();
  });
  return bad;
}

/**
 * Place teams and number tables; any team left with no table in its lab (for example after earlier seat-only
 * placements) is taken out of that lab and placed again where a table is free. Repeats until nothing changes.
 */
export function settle(labs: Lab[], teams: Team[], assign: Record<string, string>, mode: 'unplaced' | 'all', onlyPaid: boolean, span: boolean, tbl: Record<string, number>, tblTo: Record<string, number>, keep: boolean) {
  let r = autoPlace(labs, teams, assign, mode, onlyPaid, span); let placed = r.placed;
  let t = numberTables(labs, teams, r.next, tbl, keep, span, tblTo); let moved = 0; const tried = new Set<string>();
  for (let round = 0; round < 6 && t.left.length; round++) {
    const out = t.left.filter((id) => !tried.has(id)); if (!out.length) break;
    const next = { ...r.next }; out.forEach((id) => { delete next[id]; tried.add(id); });
    const before = new Set(Object.keys(next));
    r = autoPlace(labs, teams, next, 'unplaced', onlyPaid, span);
    moved += out.filter((id) => r.next[id]).length; placed += [...Object.keys(r.next)].filter((id) => !before.has(id) && !out.includes(id)).length;
    t = numberTables(labs, teams, r.next, t.tables, true, span, t.tableTo);
  }
  const left = [...new Set([...r.left, ...t.left])];
  return { next: r.next, tables: t.tables, tableTo: t.tableTo, placed, moved, spanned: t.spanned, left };
}

/** Balanced auto-distribution: whole teams only, biggest teams first, each to the lab with the most free seats. */
export function autoPlace(labs: Lab[], teams: Team[], assign: Record<string, string>, mode: 'unplaced' | 'all', onlyPaid: boolean, span = true) {
  const next: Record<string, string> = mode === 'all' ? {} : { ...assign };
  const used: Record<string, number> = {}; const units: Record<string, number> = {}; labs.forEach((l) => { used[l.name] = 0; units[l.name] = 0; });
  const lab = (n: string) => labs.find((l) => l.name === n);
  teams.forEach((t) => { const l = next[t.teamId]; if (l && used[l] != null) { used[l] += t.size; units[l] += need(t.size, lab(l)?.seats ?? 4); } });
  const todo = teams.filter((t) => !next[t.teamId] && (!onlyPaid || t.paid)).sort((a, b) => b.size - a.size || (a.rank ?? 1e9) - (b.rank ?? 1e9) || a.teamId.localeCompare(b.teamId));
  let placed = 0; const left: string[] = [];
  // free seats, limited by free tables: a lab is full when its tables are taken even if a few chairs are empty
  const sz: Record<string, number> = {}; teams.forEach((t) => { sz[t.teamId] = t.size; });
  // whole tables only: big teams (3-4) one table each, added tables first; 2-member teams in pairs on the lab's own tables
  const fits = (l: Lab, size: number) => {
    let big = 0, small = 0; Object.keys(next).forEach((id) => { if (next[id] === l.name) { if ((sz[id] ?? 0) * 2 > l.seats) big++; else small++; } });
    if (size * 2 > l.seats) big++; else small++;
    const X = Math.min(l.extra ?? 0, l.tables), R = l.tables - X;
    // added tables: one team each (any size) — 3-4 member teams first; a spare added table can take one 2-member team alone
    const ba = Math.min(big, X), br = big - ba, smallAlone = Math.min(small, X - ba);
    return br + Math.ceil((small - smallAlone) / 2) <= R;
  };
  const free = (n: string, size?: number) => { const l = lab(n); if (!l) return 0; if (span) return capOf(l) - used[n];
    if (size) return fits(l, size) ? capOf(l) - used[n] : -1;
    let u = 0; Object.keys(next).forEach((id) => { if (next[id] === n) u += need(sz[id] ?? 0, l.seats); });
    const tablesFree = l.tables - Math.ceil(u); const halfFree = u % 1 ? l.seats / 2 : 0; // a half-used table still takes one small team
    return Math.min(capOf(l) - used[n], tablesFree * l.seats + halfFree); };
  const sizeOf: Record<string, number> = {}; teams.forEach((t) => { sizeOf[t.teamId] = t.size; });
  todo.forEach((t) => {
    let best: { l: Lab; free: number } | undefined = labs.map((l) => ({ l, free: free(l.name, t.size) })).filter((x) => x.free >= t.size).sort((a, b) => b.free - a.free)[0];
    if (!best) {
      // Repair: move one team that was placed by this run to another lab, so that this team fits somewhere (teams are never split).
      outer: for (const x of labs) for (const y of labs) {
        if (x === y) continue;
        for (const id of Object.keys(next)) {
          if (next[id] !== x.name || (mode === 'unplaced' && !!assign[id])) continue;
          const s = sizeOf[id] ?? 0;
          if (free(y.name, s) >= s && free(x.name) + s >= t.size) { next[id] = y.name; used[x.name] -= s; used[y.name] += s; best = { l: x, free: free(x.name) }; break outer; }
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
    if (best && !span && free(best.l.name, t.size) < t.size) best = undefined;
    if (!best) { left.push(t.teamId); return; }
    next[t.teamId] = best.l.name; used[best.l.name] += t.size; units[best.l.name] += need(t.size, best.l.seats); placed++;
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
  const [tbl, setTbl] = useState<Record<string, number>>({}); const [tblTo, setTblTo] = useState<Record<string, number>>({}); const [span, setSpan] = useState(false); const [printLab, setPrintLab] = useState('All');
  const load = useCallback(async () => {
    const r = await call<{ labs: Lab[]; teams: Team[]; span?: boolean }>({ action: 'venueAdmin' });
    if (r) { setLabs(r.labs.map((l) => ({ ...l, tables: l.tables ?? Math.ceil((l.cap || 80) / 4), seats: l.seats ?? 4 }))); setTeams(r.teams);
      const a: Record<string, string> = {}; const tb: Record<string, number> = {}; const to: Record<string, number> = {}; r.teams.forEach((t) => { if (t.lab) a[t.teamId] = t.lab; if (t.lab && t.table) tb[t.teamId] = t.table; if (t.lab && t.tableTo) to[t.teamId] = t.tableTo; });
      setAssign(a); setTbl(tb); setTblTo(to); setSpan(r.span === true); setDirty(false); }
  }, [call]);
  useEffect(() => { load(); }, [load]);
  const toggle = (k: string) => saveSettings({ ...st, [k]: !on(st[k]) });
  const used = useMemo(() => { const u: Record<string, { teams: number; students: number }> = {}; labs.forEach((l) => { u[l.name] = { teams: 0, students: 0 }; });
    (teams ?? []).forEach((t) => { const l = assign[t.teamId]; if (l && u[l]) { u[l].teams++; u[l].students += t.size; } }); return u; }, [labs, teams, assign]);
  const totalCap = labs.reduce((a, l) => a + capOf(l), 0); const placedSt = Object.values(used).reduce((a, x) => a + x.students, 0);
  const allSt = (teams ?? []).reduce((a, t) => a + t.size, 0); const paidSt = (teams ?? []).filter((t) => t.paid).reduce((a, t) => a + t.size, 0);
  const setLab = (i: number, p: Partial<Lab>) => { setLabs((ls) => ls.map((l, j) => (j === i ? { ...l, ...p } : l))); setDirty(true); };
  const removeLab = (i: number) => { const name = labs[i].name; if (used[name]?.teams && !confirm(`${used[name].teams} teams are placed in ${name}. Remove the lab? Those teams become "not placed".`)) return;
    setLabs((ls) => ls.filter((_, j) => j !== i)); setAssign((a) => { const n = { ...a }; Object.keys(n).forEach((k) => { if (n[k] === name) delete n[k]; }); return n; }); setDirty(true); };
  const auto = () => {
    if (!teams) return;
    if (mode === 'all' && Object.keys(assign).length && !confirm('Place ALL teams again from the start? Your current placements will be replaced (nothing is saved until you press Save).')) return;
    const r = settle(labs, teams, assign, mode, autoPaid, span, tbl, tblTo, mode === 'unplaced');
    setAssign(r.next); setTbl(r.tables); setTblTo(r.tableTo); setDirty(true);
    setMsg(`Placed ${r.placed} more teams and gave table numbers${r.moved ? `; ${r.moved} teams had no table in their lab and were moved to a lab with a free table` : ''}${r.spanned ? ` (${r.spanned} teams sit across two neighbouring tables)` : ''}.${r.left.length ? ` ${r.left.length} teams did not fit (${r.left.slice(0, 6).join(', ')}${r.left.length > 6 ? '…' : ''}) — add tables or a lab.` : ''} Check, then press Save.`);
  };
  const renumber = () => { if (!teams) return; const r = settle(labs, teams, assign, 'unplaced', false, span, tbl, tblTo, false);
    setAssign(r.next); setTbl(r.tables); setTblTo(r.tableTo); setDirty(true);
    setMsg(`Table numbers given again in every lab${r.moved ? `; ${r.moved} teams had no table in their lab and were moved to a lab with a free table` : ''}${r.spanned ? ` (${r.spanned} teams sit across two neighbouring tables)` : ''}.${r.left.length ? ` ${r.left.length} teams still have no table: ${r.left.slice(0, 6).join(', ')} — add tables or a lab.` : ''} Check, then press Save.`); };
  const save = async () => {
    const tables: Record<string, number> = {}; const tableTo: Record<string, number> = {}; Object.keys(tbl).forEach((k) => { if (assign[k] && tbl[k]) { tables[k] = tbl[k]; if (tblTo[k] > tbl[k]) tableTo[k] = tblTo[k]; } });
    const r = await call<{ placed: number; tabled: number; over: { name: string; cap: number; students: number }[]; crowded: string[] }>({ action: 'venueSave', labs: labs.map((l) => ({ ...l, cap: capOf(l) })), assign, tables, tableTo, span });
    if (r) { setMsg(`Saved: ${r.placed} teams placed, ${r.tabled} with a table number.${r.over.length ? ' Over capacity: ' + r.over.map((o) => `${o.name} ${o.students}/${o.cap}`).join(', ') + '.' : ''}${r.crowded?.length ? ' Too many at: ' + r.crowded.join(', ') : ''}`); await load(); }
  };
  // students at each table, to warn on a crowded table while editing
  // crowded tables: tables joined by a team sitting across them are one block; a block over its seats marks its teams
  const crowdedIds = useMemo(() => crowdedTeams(labs, teams ?? [], assign, tbl, tblTo), [labs, teams, assign, tbl, tblTo]);
  const sorted = (list: Team[]) => list.slice().sort((a, b) => (tbl[a.teamId] ?? 999) - (tbl[b.teamId] ?? 999) || a.teamId.localeCompare(b.teamId));
  const printSheets = (which: string) => printLabSheets(labs.filter((l) => which === 'All' || l.name === which).map((l) => ({ lab: l, teams: sorted((teams ?? []).filter((t) => assign[t.teamId] === l.name)), tbl, tblTo })));
  const csv = () => {
    const rows = [['Lab', 'Table', 'Team ID', 'Team name', 'Members', 'Member names']];
    labs.forEach((l) => sorted((teams ?? []).filter((t) => assign[t.teamId] === l.name)).forEach((t) => rows.push([l.name, tLabel(tbl[t.teamId], tblTo[t.teamId]).replace(/^Tables? /, ''), t.teamId, t.team, String(t.size), (t.members ?? []).map((m) => m.name).join('; ')])));
    const blob = new Blob(['\ufeff' + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'SANKALP2-lab-allocation.csv'; a.click(); URL.revokeObjectURL(a.href);
  };
  const shown0 = (teams ?? []).filter((t) => (!paidOnly || t.paid) && (labF === 'All' || (labF === '—' ? !assign[t.teamId] : assign[t.teamId] === labF)) && (!q || `${t.teamId} ${t.team}`.toLowerCase().includes(q.toLowerCase())));
  const shown = labF !== 'All' && labF !== '—' ? sorted(shown0) : shown0;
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
          {labs.map((l, i) => { const u = used[l.name] ?? { teams: 0, students: 0 }; const cap = capOf(l); const pct = cap ? Math.min(100, Math.round((u.students / cap) * 100)) : 0; const over = u.students > cap;
            const tUsed = new Set((teams ?? []).filter((t) => assign[t.teamId] === l.name && tbl[t.teamId]).flatMap((t) => { const a = tbl[t.teamId]; const b = tblTo[t.teamId] > a ? tblTo[t.teamId] : a; return Array.from({ length: b - a + 1 }, (_, k) => a + k); })).size; return (
            <div key={i} className={`rounded-2xl border p-3 ${over ? 'border-red-400/60 bg-red-500/10' : 'border-white/10 bg-white/[0.03]'}`}>
              <div className="flex items-center gap-2">
                <input className={inp + ' !text-sm font-semibold'} value={l.name} onChange={(e) => { const old = l.name; const nv = e.target.value; setLab(i, { name: nv }); setAssign((a) => { const n = { ...a }; Object.keys(n).forEach((k) => { if (n[k] === old) n[k] = nv; }); return n; }); }} aria-label="Lab name" />
                <button onClick={() => removeLab(i)} className="rounded border border-white/15 p-1.5" title="Remove lab"><Trash2 size={12} /></button>
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs">Tables<input type="number" min={0} max={200} className={inp + ' !w-16'} value={l.tables} onChange={(e) => setLab(i, { tables: Math.max(0, Math.min(200, Number(e.target.value) || 0)) })} />
                × seats<input type="number" min={1} max={12} className={inp + ' !w-14'} value={l.seats} onChange={(e) => setLab(i, { seats: Math.max(1, Math.min(12, Number(e.target.value) || 4)) })} />
                <span className="whitespace-nowrap text-slate-400">= {cap}</span></div>
              <div className="mt-2 flex items-center gap-2 text-xs" title="Tables added later, at the end of the numbering. Each takes one team only (2, 3 or 4 members), never two teams.">Added tables<input type="number" min={0} max={l.tables} className={inp + ' !w-16'} value={l.extra ?? 0} onChange={(e) => setLab(i, { extra: Math.max(0, Math.min(l.tables, Number(e.target.value) || 0)) })} />
                <span className="text-slate-400">{l.extra ? `Tables ${String(l.tables - l.extra + 1).padStart(2, '0')}${l.extra > 1 ? '–' + String(l.tables).padStart(2, '0') : ''}: one team each, no sharing` : 'none'}</span></div>
              <div className="mt-2 flex items-center gap-2 text-xs">
                <input className={inp} value={l.note} onChange={(e) => setLab(i, { note: e.target.value })} placeholder="Block / floor (optional)" /></div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className={`h-full ${over ? 'bg-red-400' : 'bg-brand-lime'}`} style={{ width: pct + '%' }} /></div>
              <p className={`mt-1 text-xs ${over ? 'text-red-300' : 'text-slate-400'}`}>{u.teams} team{u.teams === 1 ? '' : 's'} · <b>{u.students}</b> / {cap} students{over ? ' — over capacity' : ` · ${Math.max(0, cap - u.students)} free`} · tables used {tUsed}/{l.tables}</p>
              <button onClick={() => printSheets(l.name)} disabled={!u.teams} className="mt-2 flex items-center gap-1 rounded border border-white/15 px-2 py-1 text-xs disabled:opacity-40"><Printer size={12} /> Print entrance sheet</button>
            </div>); })}
          <button onClick={() => { setLabs((ls) => [...ls, { name: `Lab ${ls.length + 1}`, cap: 80, tables: 20, seats: 4, note: '' }]); setDirty(true); }} className="grid place-items-center rounded-2xl border border-dashed border-white/20 p-6 text-sm text-slate-400"><span className="flex items-center gap-2"><Plus size={14} /> Add lab</span></button>
        </div>
      </section>

      {/* placements */}
      <section>
        <p className="font-display text-lg font-semibold">Venue of each shortlisted team</p>
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs">
          <span className="font-semibold">Auto-distribute:</span>
          <select className={inp + ' !w-auto'} value={mode} onChange={(e) => setMode(e.target.value as 'unplaced' | 'all')} aria-label="Which teams"><option value="unplaced">only teams not placed yet</option><option value="all">all teams again (replace)</option></select>
          <label className="flex items-center gap-1" title="Tables are side by side in rows, so a team can take the last seats of one table and the first of the next. Used only when a lab is short of tables."><input type="checkbox" checked={span} onChange={(e) => { setSpan(e.target.checked); setDirty(true); }} /> teams may sit across two neighbouring tables</label>
          <label className="flex items-center gap-1"><input type="checkbox" checked={autoPaid} onChange={(e) => setAutoPaid(e.target.checked)} /> only fee-paid teams</label>
          <button onClick={auto} disabled={!teams?.length || !labs.length} className="btn-ghost !px-3 !py-1.5 text-xs disabled:opacity-40"><Shuffle size={12} /> Distribute</button>
          <button onClick={renumber} disabled={!teams?.length} className="btn-ghost !px-3 !py-1.5 text-xs disabled:opacity-40"><Hash size={12} /> Give table numbers again</button>
          <span className="text-slate-400">Teams stay together in one lab. Every 3 or 4 member team gets a full table; two 2-member teams share one table. If a lab is short of tables, add tables, or tick "sit across two neighbouring tables" so a few 3-member teams sit side by side (e.g. Tables 05–06). Nothing is saved until you press Save.</span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input className={inp + ' !w-56 !py-2 !text-sm'} placeholder="Search team or ID…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className={inp + ' !w-auto !py-2 !text-sm'} value={labF} onChange={(e) => setLabF(e.target.value)} aria-label="Lab filter"><option value="All">All labs</option><option value="—">Not placed</option>{labs.map((l) => <option key={l.name}>{l.name}</option>)}</select>
          <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={paidOnly} onChange={(e) => setPaidOnly(e.target.checked)} /> fee paid only</label>
          <button onClick={load} className="btn-ghost !py-2 text-xs"><RefreshCw size={12} /> Reload</button>
          <button onClick={() => { if (confirm('Remove every team from its lab? (Nothing is saved until you press Save.)')) { setAssign({}); setDirty(true); } }} className="btn-ghost !py-2 text-xs"><X size={12} /> Clear all</button>
          <select className={inp + ' !w-auto !py-2 !text-sm'} value={printLab} onChange={(e) => setPrintLab(e.target.value)} aria-label="Lab to print"><option value="All">Print: all labs</option>{labs.map((l) => <option key={l.name} value={l.name}>Print: {l.name}</option>)}</select>
          <button onClick={() => printSheets(printLab)} className="btn-ghost !py-2 text-xs"><Printer size={12} /> Print</button>
          <button onClick={csv} className="btn-ghost !py-2 text-xs"><Download size={12} /> CSV</button>
          <button onClick={save} disabled={!dirty} className="btn-primary !py-2 text-xs disabled:opacity-40"><Save size={12} /> Save venues</button>
          {msg && <span className="text-xs text-brand-lime">{msg}</span>}
        </div>
        {!teams ? <p className="mt-3 flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading…</p> : (
          <div className="mt-3 max-h-[520px] overflow-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="sticky top-0 bg-[#0d2238] text-xs uppercase tracking-wider text-slate-400"><tr>{['Rank', 'Team ID', 'Team', 'Members', 'Fee', 'Lab', 'Table'].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-white/5">
                {shown.map((t) => (
                  <tr key={t.teamId}>
                    <td className="px-3 py-1.5 text-xs text-slate-400">{t.rank ?? '—'}</td>
                    <td className="px-3 py-1.5 font-mono text-xs">{t.teamId}</td>
                    <td className="px-3 py-1.5 font-semibold">{t.team}</td>
                    <td className="px-3 py-1.5 text-xs">{t.size}</td>
                    <td className="px-3 py-1.5 text-xs">{t.paid ? <span className="text-brand-lime">paid</span> : <span className="text-slate-500">not yet</span>}</td>
                    <td className="px-3 py-1.5"><select className={inp + ' !w-48'} value={assign[t.teamId] ?? ''} onChange={(e) => { const v = e.target.value; setAssign((a) => { const n = { ...a }; if (v) n[t.teamId] = v; else delete n[t.teamId]; return n; }); setDirty(true); }} aria-label={`Lab for ${t.teamId}`}>
                      <option value="">— not placed —</option>{labs.map((l) => <option key={l.name} value={l.name}>{l.name} ({Math.max(0, capOf(l) - (used[l.name]?.students ?? 0))} free)</option>)}</select></td>
                    <td className="px-3 py-1.5">{assign[t.teamId] ? (() => { const L = labs.find((l) => l.name === assign[t.teamId]); const n = tbl[t.teamId]; const crowd = crowdedIds.has(t.teamId); return (<span className="flex items-center gap-1">
                      <input type="number" min={1} max={L?.tables ?? 200} className={inp + ' !w-16' + (crowd ? ' !border-red-400' : '')} value={n ?? ''} placeholder="—" title={crowd ? 'Not allowed here: too many students, or two teams on an added table' : ''}
                        onChange={(e) => { const v = Math.floor(Number(e.target.value) || 0); setTbl((m) => { const x = { ...m }; if (v > 0) x[t.teamId] = v; else delete x[t.teamId]; return x; }); setDirty(true); }} />
                      <span className="text-xs text-slate-500">to</span>
                      <input type="number" min={0} max={L?.tables ?? 200} className={inp + ' !w-14'} value={tblTo[t.teamId] ?? ''} placeholder="—" title="Only if the team sits across two neighbouring tables"
                        onChange={(e) => { const v = Math.floor(Number(e.target.value) || 0); setTblTo((m) => { const x = { ...m }; if (v > 0) x[t.teamId] = v; else delete x[t.teamId]; return x; }); setDirty(true); }} />
                      </span>); })() : <span className="text-xs text-slate-500">—</span>}</td>
                  </tr>))}
                {!shown.length && <tr><td colSpan={7} className="px-3 py-8 text-center text-slate-400">No shortlisted teams here. Save the Round 1 shortlist first (Registrations → Round 1 results).</td></tr>}
              </tbody>
            </table>
          </div>)}
      </section>

      <FacultyLogins call={call} labs={labs} faculty={(Array.isArray(cfg.faculty) ? mergeFaculty(DEFAULTS.faculty, cfg.faculty as FacPerson[]) : DEFAULTS.faculty) as FacPerson[]} />
      <CrewConsent call={call} saveKey={saveKey} />
    </div>
  );
}

/** One login per department for the faculty coordinators (several faculty of a department share it). */
function FacultyLogins({ call, labs, faculty }: { call: Call; labs: Lab[]; faculty: FacPerson[] }) {
  const [rows, setRows] = useState<Fac[] | null>(null); const [msg, setMsg] = useState('');
  const [f, setF] = useState({ username: '', name: '', dept: '', place: '' });
  const load = useCallback(async () => { const r = await call<{ users: Fac[] }>({ action: 'listLogins', kind: 'facultyCo' }); if (r) setRows(r.users); }, [call]);
  useEffect(() => { load(); }, [load]);
  const save = async (v: Partial<Fac> & { username: string; password?: string }) => { const r = await call({ action: 'saveLogin', kind: 'facultyCo', ...v }); if (r) { setMsg('Saved.'); await load(); return true; } return false; };
  const add = async () => {
    if (!f.username || !f.dept) { setMsg('Give a username and the department.'); return; }
    if (rows?.some((x) => x.username === f.username.toLowerCase())) { setMsg('That username is already used.'); return; }
    const pw = await askPassword(`Password for ${f.username} (shared by the ${f.dept} faculty coordinators) — at least 6 characters:`); if (!pw) return;
    if (await save({ ...f, name: f.name || `${f.dept} faculty coordinators`, password: pw, active: true, members: [] })) setF({ username: '', name: '', dept: '', place: '' });
  };
  return (
    <section>
      <p className="font-display text-lg font-semibold">Faculty coordinator logins (one per department)</p>
      <p className="mt-1 text-sm text-slate-400">Make one login for each department; all the faculty coordinators of that department share it. Department <b>ALL</b> sees every department (for the convener). Under each login, pick each faculty member from the faculty list and give their own <b>time slots</b> (date and time, as many as needed) and <b>venue</b>; each of them sees their slot and venue on the department’s /faculty page. They log in at <b>{location.origin}/faculty</b> once you switch the login on above. Passwords are saved only as a secure code and are never shown again.</p>
      <datalist id="fac-places">{labs.map((l) => <option key={l.name} value={l.name} />)}</datalist>
      <div className="mt-3 grid gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 md:grid-cols-6">
        <input className={inp} placeholder="Username e.g. cse.faculty" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, '') })} />
        <select className={inp} value={f.dept} onChange={(e) => setF({ ...f, dept: e.target.value })} aria-label="Department"><option value="">Department…</option>{[...FACULTY_DEPTS, 'ALL'].map((d) => <option key={d}>{d}</option>)}</select>
        <input className={inp} placeholder="Label e.g. CSE faculty coordinators" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input className={inp + ' md:col-span-2'} list="fac-places" placeholder="Department’s lab / place (optional)" value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} />
        <button onClick={add} className="btn-primary !py-1.5 text-xs md:col-span-6 md:justify-self-start"><UserPlus size={12} /> Create login</button>
      </div>
      {msg && <p className="mt-2 text-xs text-brand-lime">{msg}</p>}
      <div className="mt-3 overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-white/5 text-xs uppercase tracking-wider text-slate-400"><tr>{['Username', 'Department', 'Label', 'Department’s lab / place', 'Login'].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-white/5">
            {(rows ?? []).map((x) => (
              <Fragment key={x.username}><tr>
                <td className="px-3 py-1.5 font-mono text-xs">{x.username}</td>
                <td className="px-3 py-1.5"><select className={inp + ' !w-24'} value={x.dept} onChange={(e) => save({ ...x, dept: e.target.value })} aria-label="Department">{[...new Set([...FACULTY_DEPTS, 'ALL', x.dept])].map((d) => <option key={d}>{d}</option>)}</select></td>
                <td className="px-3 py-1.5"><input className={inp} defaultValue={x.name} onBlur={(e) => { if (e.target.value !== x.name) save({ ...x, name: e.target.value }); }} /></td>
                <td className="px-3 py-1.5"><input className={inp} list="fac-places" defaultValue={x.place} onBlur={(e) => { if (e.target.value !== x.place) save({ ...x, place: e.target.value }); }} placeholder="not decided" /></td>
                <td className="px-3 py-1.5 text-xs">
                  <span className={x.active ? 'text-brand-lime' : 'text-red-300'}>{x.active ? 'Active' : 'Blocked'}</span>
                  <div className="mt-1 flex gap-1">
                    <button onClick={async () => { const pw = await askPassword(`New password for ${x.username}:`); if (pw) save({ ...x, password: pw }); }} className="rounded border border-white/15 px-1.5 py-0.5" title="New password"><KeyRound size={11} /></button>
                    <button onClick={() => save({ ...x, active: !x.active })} className="rounded border border-white/15 px-1.5 py-0.5">{x.active ? 'Block' : 'Allow'}</button>
                    <button onClick={async () => { if (confirm(`Delete the login ${x.username}?`) && await call({ action: 'deleteLogin', kind: 'facultyCo', username: x.username })) load(); }} className="rounded border border-white/15 px-1.5 py-0.5" title="Delete"><Trash2 size={11} /></button>
                  </div>
                </td>
              </tr>
              <tr className="bg-white/[0.02]"><td colSpan={5} className="px-3 pb-3 pt-1"><FacMembers row={x} faculty={faculty} onSave={(members) => save({ ...x, members })} /></td></tr></Fragment>))}
            {rows && !rows.length && <tr><td colSpan={5} className="px-3 py-6 text-center text-slate-400">No faculty coordinator logins yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/**
 * Consent forms of the student crew. The admin ticks who stays for the 24 hours; only they need a form. The admin (or the
 * faculty coordinator of the department at /faculty) prints the filled-in forms, collects the signed paper forms and verifies them.
 */
function CrewConsent({ call, saveKey }: { call: Call; saveKey: SaveKey }) {
  const [rows, setRows] = useState<CRow[] | null>(null); const [body, setBody] = useState(''); const [def, setDef] = useState(''); const [f, setF] = useState('all'); const [see, setSee] = useState<CRow | null>(null); const [msg, setMsg] = useState('');
  const [mailOpen, setMailOpen] = useState(false); const [okFor, setOkFor] = useState<CRow | null>(null);
  const [stay, setStay] = useState<Record<string, boolean>>({}); const [dirty, setDirty] = useState(false); const [dept, setDept] = useState('All'); const [lvl, setLvl] = useState('All'); const [q, setQ] = useState(''); const [busy, setBusy] = useState('');
  const load = useCallback(async () => { const r = await call<{ rows: CRow[]; body: string; defaultBody: string }>({ action: 'crewConsentAdmin' }); if (r) { setRows(r.rows); setBody(r.body); setDef(r.defaultBody); const m: Record<string, boolean> = {}; r.rows.forEach((x) => { if (x.stay) m[x.roll] = true; }); setStay(m); setDirty(false); } }, [call]);
  useEffect(() => { load(); }, [load]);
  const act = async (x: CRow, op: 'verify' | 'redo' | 'collect' | 'reset') => { let note = ''; if (op === 'redo') { const n = prompt(`Ask ${x.name} to upload again. Reason:`, 'Please upload a clear photo of the fully signed form.'); if (n === null) return; note = n; }
    if (await call({ action: 'crewConsentAdminUpdate', roll: x.roll, op, note })) { setMsg(`${{ verify: 'Verified', redo: 'Asked again', collect: 'Collected', reset: 'Status cleared' }[op]}: ${x.name}`); load(); } };
  const preview = async () => { const r = await call<{ html: string }>({ action: 'crewConsentPreview' }); if (r) { const w = window.open('', '_blank'); if (w) { w.document.write(r.html); w.document.close(); } } };
  const depts = [...new Set((rows ?? []).map((x) => x.dept).filter(Boolean))].sort(); const levels = [...new Set((rows ?? []).map((x) => x.level).filter(Boolean))];
  const ticked = (rows ?? []).filter((x) => stay[x.roll]);
  const count = (s: string) => ticked.filter((x) => x.state === s).length;
  const shown = (rows ?? []).filter((x) => (dept === 'All' || x.dept === dept) && (lvl === 'All' || x.level === lvl) && (!q || `${x.name} ${x.roll}`.toLowerCase().includes(q.toLowerCase()))
    && (f === 'all' || (f === 'stay' ? stay[x.roll] : f === 'nostay' ? !stay[x.roll] : stay[x.roll] && x.state === (f === 'none' ? '' : f))));
  const tickAll = (v: boolean) => { setStay((m) => { const n = { ...m }; shown.forEach((x) => { if (v) n[x.roll] = true; else delete n[x.roll]; }); return n; }); setDirty(true); };
  const saveStay = async () => { const r = await call<{ count: number }>({ action: 'crewStaySave', stay }); if (r) { setMsg(`Saved: ${r.count} students stay for the 24 hours.`); load(); } };
  const forms = async (which: string, rolls?: string[]) => {
    if (dirty) { setMsg('Save the ticks first.'); return; }
    setBusy(which); const r = await call<{ name: string; data: string; count: number }>({ action: 'crewConsentForms', dept: which === 'All' || which === 'one' ? '' : which, rolls }); setBusy('');
    if (r) { savePdf(r.name, r.data); setMsg(`Downloaded ${r.count} filled-in form${r.count === 1 ? '' : 's'}.`); } };
  return (
    <section>
      <p className="font-display text-lg font-semibold">Consent forms of the student crew</p>
      <p className="mt-1 text-sm text-slate-400">Only the organisers, coordinators and volunteers who <b>stay for the 24 hours</b> need a consent form. <b>1.</b> Tick them and press Save ticks. <b>2.</b> Press <b>Email consent forms</b>: each student gets their own filled-in form as a PDF (you check the email first). <b>3.</b> The student gets it signed by the parent and by the faculty coordinator of their department, and uploads it at /crew. <b>4.</b> Open each upload, then press <b>Verify</b>: the student gets an email that their place is confirmed (you see it first). Email addresses come from Team &amp; faculty.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <select className={inp + ' !w-auto !py-1.5'} value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Department"><option value="All">All departments</option>{depts.map((d) => <option key={d}>{d}</option>)}</select>
        <select className={inp + ' !w-auto !py-1.5'} value={lvl} onChange={(e) => setLvl(e.target.value)} aria-label="Level"><option value="All">All levels</option>{levels.map((d) => <option key={d}>{d}</option>)}</select>
        <input className={inp + ' !w-48 !py-1.5'} placeholder="Name or roll number" value={q} onChange={(e) => setQ(e.target.value)} />
        <button onClick={() => tickAll(true)} className="btn-ghost !px-3 !py-1.5 text-xs">Tick all shown</button>
        <button onClick={() => tickAll(false)} className="btn-ghost !px-3 !py-1.5 text-xs">Untick all shown</button>
        <button onClick={saveStay} disabled={!dirty} className="btn-primary !py-1.5 text-xs disabled:opacity-40"><Save size={12} /> Save ticks</button>
        <span className="text-slate-400">Staying: <b className="text-white">{ticked.length}</b> of {rows?.length ?? 0}</span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        <button onClick={() => { if (dirty) { setMsg('Save the ticks first.'); return; } setMailOpen(true); }} disabled={!ticked.length} className="btn-primary !py-1.5 text-xs disabled:opacity-40"><Mail size={12} /> Email consent forms</button>
        <span className="text-slate-400">{ticked.filter((x) => x.formMailedAt).length} of {ticked.length} emailed · {ticked.filter((x) => !x.email).length} without email</span>
        <span className="text-slate-400">· Download filled-in forms:</span>
        <button onClick={() => forms('All')} disabled={!!busy || !ticked.length} className="btn-ghost !px-3 !py-1.5 text-xs disabled:opacity-40">{busy === 'All' ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />} All ({ticked.length})</button>
        {depts.map((d) => { const n = ticked.filter((x) => x.dept === d).length; return n ? <button key={d} onClick={() => forms(d)} disabled={!!busy} className="btn-ghost !px-3 !py-1.5 text-xs disabled:opacity-40">{busy === d ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />} {d} ({n})</button> : null; })}
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-xs">{[['all', `All ${rows?.length ?? 0}`], ['stay', `Staying ${ticked.length}`], ['nostay', `Not staying ${(rows?.length ?? 0) - ticked.length}`], ['none', `Not uploaded ${count('')}`], ['submitted', `To check ${count('submitted')}`], ['redo', `Asked again ${count('redo')}`], ['verified', `Verified ${count('verified')}`]].map(([k, l]) =>
        <button key={k} onClick={() => setF(k)} className={`rounded-full border px-3 py-1 ${f === k ? 'border-brand-cyan text-white' : 'border-white/15 text-slate-400'}`}>{l}</button>)}
        {msg && <span className="text-brand-lime">{msg}</span>}</div>
      <div className="mt-3 max-h-[480px] overflow-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="sticky top-0 z-10 bg-[#0d2238] text-xs uppercase tracking-wider text-slate-400"><tr>{['Stays 24 h', 'Student', 'Level', 'Parent / guardian', 'Stay', 'Status', ''].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-white/5">
            {shown.map((x) => { const on = !!stay[x.roll]; return (
              <tr key={x.roll} className={on ? '' : 'opacity-60'}>
                <td className="px-3 py-1.5"><input type="checkbox" checked={on} aria-label={`Stays 24 hours: ${x.name}`} onChange={(e) => { const v = e.target.checked; setStay((m) => { const n = { ...m }; if (v) n[x.roll] = true; else delete n[x.roll]; return n; }); setDirty(true); }} /></td>
                <td className="px-3 py-1.5"><b>{x.name}</b><div className="font-mono text-[11px] text-slate-400">{x.roll} · {x.dept}</div><div className={`text-[11px] ${x.email ? 'text-slate-400' : 'text-amber-300'}`}>{x.email || 'no email in Team & faculty'}{on && x.formMailedAt ? ' · form emailed' : ''}</div></td>
                <td className="px-3 py-1.5 text-xs">{x.level}</td>
                <td className="px-3 py-1.5 text-xs">{x.parentName ? <>{x.parentName} ({x.relation})<div className="font-mono">{x.parentPhone}</div></> : '—'}</td>
                <td className="px-3 py-1.5 text-xs">{x.type === 'hostel' ? `Hosteller (${x.hostelFor}) · ${x.hostel} ${x.room}` : x.type === 'day' ? 'Day scholar' : '—'}</td>
                <td className={`px-3 py-1.5 text-xs font-semibold ${on ? stTone[x.state] ?? '' : 'text-slate-500'}`}>{on ? stName[x.state] ?? x.state : 'Not staying'}{on && x.by && <div className="font-normal text-slate-400">{x.by}</div>}{on && x.state === 'redo' && x.note && <div className="font-normal text-slate-400">{x.note}</div>}</td>
                <td className="px-3 py-1.5 text-xs">{on && x.stay && <div className="flex flex-wrap gap-1">
                  <button onClick={() => forms('one', [x.roll])} disabled={!!busy} className="rounded border border-white/15 px-1.5 py-0.5" title="Download this student's filled-in form"><Download size={11} /></button>
                  {x.hasFile && <button onClick={() => setSee(x)} className="rounded border border-white/15 px-1.5 py-0.5" title="View uploaded photo"><Eye size={11} /></button>}
                  {x.hasFile && x.state !== 'verified' && <button onClick={() => setOkFor(x)} className="rounded border border-white/15 px-1.5 py-0.5 text-brand-lime" title="Verify and confirm"><CheckCircle2 size={11} /> Verify</button>}
                  {x.hasFile && x.state === 'submitted' && <button onClick={() => act(x, 'redo')} className="rounded border border-white/15 px-1.5 py-0.5 text-red-300">Ask again</button>}
                  {x.state && <button onClick={() => act(x, 'reset')} className="rounded border border-white/15 px-1.5 py-0.5 text-slate-400" title="Clear the status">Undo</button>}</div>}
                  {on && !x.stay && <span className="text-amber-300">Save ticks</span>}</td>
              </tr>); })}
            {rows && !shown.length && <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-400">Nothing here. The list comes from Team &amp; faculty (student levels with roll numbers).</td></tr>}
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
      {mailOpen && <CrewMailModal call={call} onClose={(m) => { setMailOpen(false); if (m) { setMsg(m); load(); } }} />}
      {okFor && <CrewConfirmModal call={call} row={okFor} onClose={(m) => { setOkFor(null); if (m) { setMsg(m); load(); } }} />}
      {see && <FileModal title={`Crew consent · ${see.name} (${see.roll})`} load={async () => (await call<FileData>({ action: 'crewConsentAdminFile', roll: see.roll })) as FileData | null} onClose={() => setSee(null)} />}
    </section>
  );
}


/** Admin checks the consent-form email (with its PDF) before it goes to the ticked crew members. */
function CrewMailModal({ call, onClose }: { call: Call; onClose: (msg?: string) => void }) {
  type L = { roll: string; name: string; dept: string; email: string; mailed: string };
  const [again, setAgain] = useState(false); const [roll, setRoll] = useState(''); const [busy, setBusy] = useState(false);
  const [pv, setPv] = useState<{ list: L[]; roll: string; to: string; subject: string; attachment: string; html: string } | null>(null); const [err, setErr] = useState('');
  useEffect(() => { setErr(''); call<{ list: L[]; roll: string; to: string; subject: string; attachment: string; html: string }>({ action: 'crewFormMail', preview: true, again, roll }).then((r) => { if (r) setPv(r); else setPv(null); }); }, [again, roll]); // eslint-disable-line react-hooks/exhaustive-deps
  const withMail = (pv?.list ?? []).filter((x) => x.email);
  const send = async () => {
    setBusy(true); const r = await call<{ sent: number; noEmail: string[]; failed: string[]; left: number }>({ action: 'crewFormMail', again }); setBusy(false);
    if (!r) { setErr('Could not send.'); return; }
    onClose(`Consent forms emailed to ${r.sent} student${r.sent === 1 ? '' : 's'}.${r.noEmail.length ? ` No email for: ${r.noEmail.join(', ')}.` : ''}${r.failed.length ? ` Not sent: ${r.failed.join(', ')}.` : ''}${r.left ? ` ${r.left} still to send: press Email consent forms again.` : ''}`);
  };
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-3" role="dialog" aria-modal="true">
      <div className="max-h-[94vh] w-full max-w-5xl overflow-auto rounded-2xl border border-white/15 bg-navy-900 p-5">
        <div className="flex items-start justify-between gap-3"><div><h3 className="font-display text-xl font-bold">Check the consent-form email before sending</h3>
          <p className="mt-1 text-sm text-slate-400">Each student gets this email with their own filled-in form attached. Click a name to see their email.</p></div>
          <button onClick={() => onClose()} className="btn-ghost !p-2" aria-label="Close"><X size={16} /></button></div>
        <label className="mt-3 flex items-center gap-2 text-xs"><input type="checkbox" checked={again} onChange={(e) => { setAgain(e.target.checked); setRoll(''); }} /> also send again to students who already got it</label>
        {err && <p className="mt-2 text-sm text-red-300">{err}</p>}
        {!pv ? <p className="mt-6 text-sm text-slate-400">Nobody is waiting for this email. Tick “also send again” to send it again.</p> : (
          <div className="mt-3 grid gap-4 md:grid-cols-[300px_1fr]">
            <div className="max-h-[60vh] overflow-auto rounded-xl border border-white/10">
              {pv.list.map((x) => <button key={x.roll} onClick={() => setRoll(x.roll)} className={`block w-full border-b border-white/5 px-3 py-2 text-left text-xs ${x.roll === pv.roll ? 'bg-brand-cyan/10' : ''}`}><b>{x.name}</b> <span className="text-slate-400">{x.roll} · {x.dept}</span><div className={x.email ? 'text-slate-400' : 'text-amber-300'}>{x.email || 'no email: will be skipped'}{x.mailed ? ' · sent before' : ''}</div></button>)}
            </div>
            <div className="rounded-xl border border-white/10 p-3 text-xs">
              <p><span className="text-slate-400">To:</span> {pv.to}</p><p className="mt-1"><span className="text-slate-400">Subject:</span> {pv.subject}</p><p className="mt-1"><span className="text-slate-400">Attachment:</span> {pv.attachment} (filled-in form)</p>
              <iframe title="Email preview" srcDoc={pv.html} className="mt-2 h-[420px] w-full rounded-lg bg-white" />
            </div>
          </div>)}
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          <button onClick={() => onClose()} className="btn-ghost !py-2 text-sm">Cancel</button>
          <button onClick={send} disabled={busy || !withMail.length} className="btn-primary !py-2 text-sm disabled:opacity-40">{busy ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />} Send to {withMail.length} student{withMail.length === 1 ? '' : 's'}</button>
        </div>
      </div>
    </div>
  );
}

/** Admin verifies an uploaded form and, after seeing it, sends the "place confirmed" email. */
function CrewConfirmModal({ call, row, onClose }: { call: Call; row: CRow; onClose: (msg?: string) => void }) {
  const [pv, setPv] = useState<{ to: string; subject: string; html: string } | null>(null); const [busy, setBusy] = useState(false);
  useEffect(() => { call<{ to: string; subject: string; html: string }>({ action: 'crewConfirm', roll: row.roll, preview: true }).then((r) => { if (r) setPv(r); else onClose(); }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const go = async (send: boolean) => { setBusy(true); const r = await call<{ mailed: boolean; noEmail: boolean }>({ action: 'crewConfirm', roll: row.roll, send }); setBusy(false);
    if (r) onClose(`Verified: ${row.name}.${send ? (r.mailed ? ' Confirmation email sent.' : r.noEmail ? ' No email on file, so no email was sent.' : ' The email could not be sent.') : ''}`); };
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-3" role="dialog" aria-modal="true">
      <div className="max-h-[94vh] w-full max-w-2xl overflow-auto rounded-2xl border border-white/15 bg-navy-900 p-5">
        <div className="flex items-start justify-between gap-3"><div><h3 className="font-display text-xl font-bold">Verify {row.name}</h3>
          <p className="mt-1 text-sm text-slate-400">Check the uploaded form has the parent’s and the faculty coordinator’s signatures. This email goes to the student when you verify.</p></div>
          <button onClick={() => onClose()} className="btn-ghost !p-2" aria-label="Close"><X size={16} /></button></div>
        {!pv ? <Loader2 size={18} className="mt-4 animate-spin" /> : <div className="mt-3 text-xs"><p><span className="text-slate-400">To:</span> {pv.to}</p><p className="mt-1"><span className="text-slate-400">Subject:</span> {pv.subject}</p>
          <iframe title="Email preview" srcDoc={pv.html} className="mt-2 h-[320px] w-full rounded-lg bg-white" /></div>}
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button onClick={() => onClose()} className="btn-ghost !py-2 text-sm">Cancel</button>
          <button onClick={() => go(false)} disabled={busy || !pv} className="btn-ghost !py-2 text-sm disabled:opacity-40">Verify without email</button>
          <button onClick={() => go(true)} disabled={busy || !pv || !row.email} className="btn-primary !py-2 text-sm disabled:opacity-40">{busy ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />} Verify and send email</button>
        </div>
      </div>
    </div>
  );
}

/** The faculty members of one department login: each picked from the faculty list, with their own slots and venue. */
function FacMembers({ row, faculty, onSave }: { row: Fac; faculty: FacPerson[]; onSave: (m: FMember[]) => Promise<boolean> }) {
  const start = (): FMember[] => (row.members?.length ? row.members : (row.people || '').split(',').map((n) => n.trim()).filter(Boolean).map((name) => ({ name, venue: '', slots: [] })));
  const [list, setList] = useState<FMember[]>(start); const [dirty, setDirty] = useState(false); const [busy, setBusy] = useState(false);
  useEffect(() => { setList(start()); setDirty(false); }, [row]); // eslint-disable-line react-hooks/exhaustive-deps
  const pool = faculty.filter((p) => row.dept === 'ALL' || p.dept === row.dept).sort((a, b) => a.name.localeCompare(b.name));
  const put = (i: number, p: Partial<FMember>) => { setList((l) => l.map((m, j) => (j === i ? { ...m, ...p } : m))); setDirty(true); };
  const save = async () => { setBusy(true); const ok = await onSave(list.filter((m) => m.name.trim()).map((m) => ({ ...m, name: m.name.trim(), slots: cleanSlots(m.slots) }))); setBusy(false); if (ok) setDirty(false); };
  return (
    <div className="rounded-xl border border-white/10 p-2">
      <div className="mb-1 flex items-center gap-2 text-xs"><b>Faculty coordinators of {row.dept}</b><span className="text-slate-400">({list.length}) · slots and venue are seen by them on /faculty</span></div>
      {list.map((m, i) => { const known = pool.some((p) => p.name === m.name); return (
        <div key={i} className="mb-1 grid items-start gap-2 border-t border-white/5 pt-1 md:grid-cols-[260px_200px_1fr_auto]">
          <div>
            <select className={inp} value={known ? m.name : m.name ? '__other' : ''} onChange={(e) => put(i, { name: e.target.value === '__other' ? (known ? '' : m.name) || ' ' : e.target.value })} aria-label="Faculty">
              <option value="">Choose faculty…</option>
              {pool.map((p) => <option key={p.name} value={p.name}>{p.name}{p.designation ? ` · ${p.designation}` : ''}</option>)}
              <option value="__other">Other (type the name)</option>
            </select>
            {!known && m.name !== '' && <input className={inp + ' mt-1'} value={m.name.trim() ? m.name : ''} onChange={(e) => put(i, { name: e.target.value || ' ' })} placeholder="Faculty name" />}
          </div>
          <input className={inp} list="fac-places" value={m.venue} onChange={(e) => put(i, { venue: e.target.value })} placeholder="Venue (type, e.g. Turing Lab)" />
          <SlotEditor value={m.slots} onChange={(v) => put(i, { slots: v })} addLabel="Add slot" />
          <button onClick={() => { setList((l) => l.filter((_, j) => j !== i)); setDirty(true); }} className="rounded border border-white/15 p-1 text-slate-300 hover:text-red-300" title="Remove" aria-label="Remove faculty"><Trash2 size={11} /></button>
        </div>); })}
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <button onClick={() => { setList((l) => [...l, { name: '', venue: '', slots: [] }]); setDirty(true); }} className="btn-ghost !px-2 !py-1 text-xs"><Plus size={11} /> Add faculty</button>
        <button onClick={save} disabled={!dirty || busy} className="btn-primary !px-3 !py-1 text-xs disabled:opacity-40">{busy ? <Loader2 size={11} className="animate-spin" /> : <Save size={11} />} Save faculty &amp; slots</button>
        {dirty && <span className="text-[11px] text-amber-300">Not saved yet</span>}
      </div>
    </div>
  );
}
