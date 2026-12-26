import { ArrowDown, ArrowUp, ChevronDown, Code2, Copy, Image as ImageIcon, Loader2, Plus, RotateCcw, Save, Search, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { fileToBase64, isoToLocal, localToIso } from '../lib/api';
import { EVENT } from '../config/event';
import { TEXT_DEFAULTS, type SecText } from '../lib/texts';

/* Form-based editors for every "Content" list: add, edit, reorder and delete items with ordinary boxes — no code.
 * An "Edit as code" switch stays available for rare advanced changes. */

type Call = <T = Record<string, unknown>>(body: Record<string, unknown>) => Promise<(T & { ok: boolean }) | null>;
type FT = 'text' | 'long' | 'number' | 'bool' | 'select' | 'image' | 'date' | 'list' | 'color' | 'link' | 'doc';
export type Field = { k: string; l: string; t?: FT; opts?: string[]; free?: boolean; ph?: string; wide?: boolean };
export type Schema = { kind: 'strings'; itemLabel: string; ph?: string } | { kind: 'objects'; itemLabel: string; fields: Field[]; title: (x: Rec) => string };
type Rec = Record<string, unknown>;

const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const TRACKS = ['CSE', 'IECT', 'DE', 'ECE', 'EEE', 'ME', 'CIVIL', 'CHEM', 'MBA', 'MULTI'];
const problemFields: Field[] = [
  { k: 'id', l: 'Problem ID', ph: 'e.g. SK-CSE-05' }, { k: 'track', l: 'Track / department', t: 'select', opts: TRACKS, free: true },
  { k: 'theme', l: 'Theme', ph: 'e.g. Smart Campus' }, { k: 'title', l: 'Title', wide: true },
  { k: 'summary', l: 'One-line summary', t: 'long', wide: true }, { k: 'problem', l: 'Problem description', t: 'long', wide: true },
  { k: 'expected', l: 'Expected features', t: 'list', wide: true, ph: 'One feature' },
];
const s = (x: Rec, k: string) => String(x[k] ?? '');

export const SCHEMAS: Record<string, Schema> = {
  problems: { kind: 'objects', itemLabel: 'problem', fields: problemFields, title: (x) => `${s(x, 'id')} · ${s(x, 'title')}` },
  dayProblems: { kind: 'objects', itemLabel: 'problem', fields: problemFields, title: (x) => `${s(x, 'id')} · ${s(x, 'title')}` },
  keyDates: { kind: 'objects', itemLabel: 'date', title: (x) => `${isoToLocal(s(x, 'start')).replace('T', ' ')} · ${s(x, 'title')}`, fields: [
    { k: 'title', l: 'Title', wide: true }, { k: 'start', l: 'Starts', t: 'date' }, { k: 'end', l: 'Ends', t: 'date' },
    { k: 'detail', l: 'Detail (optional)', t: 'long', wide: true }, { k: 'highlight', l: 'Highlight this date', t: 'bool' }] },
  partners: { kind: 'objects', itemLabel: 'partner', title: (x) => s(x, 'name'), fields: [
    { k: 'name', l: 'Name' }, { k: 'note', l: 'Note (e.g. Collaboration partner)' }, { k: 'logo', l: 'Logo', t: 'image', wide: true }, { k: 'href', l: 'Website link', t: 'link', wide: true }] },
  workshopSpeakers: { kind: 'objects', itemLabel: 'speaker', title: (x) => `${s(x, 'name')}${s(x, 'org') ? ' · ' + s(x, 'org') : ''}${x.hidden ? ' (hidden)' : ''}`, fields: [
    { k: 'name', l: 'Name' }, { k: 'photo', l: 'Photo', t: 'image' }, { k: 'role', l: 'Designation', ph: 'e.g. Product Designer' }, { k: 'org', l: 'Organisation', ph: 'e.g. D&Dev' },
    { k: 'topic', l: 'Session / topic (optional)', wide: true }, { k: 'bio', l: 'Short note', t: 'long', wide: true }, { k: 'link', l: 'Profile link (optional)', t: 'link', wide: true }, { k: 'hidden', l: 'Hide', t: 'bool' }] },
  workshops: { kind: 'objects', itemLabel: 'workshop', title: (x) => `${s(x, 'title')}${x.hidden ? ' (hidden)' : ''}`, fields: [
    { k: 'title', l: 'Workshop title', wide: true }, { k: 'tagline', l: 'Tagline', wide: true }, { k: 'by', l: 'Presented by', ph: 'e.g. D&Dev and MVGR present' },
    { k: 'status', l: 'Status', t: 'select', opts: ['Part of the hackathon', 'Upcoming', 'Completed'], free: true }, { k: 'duration', l: 'Duration', ph: 'e.g. 2 hours, inside the 24 hours' },
    { k: 'mode', l: 'Mode', t: 'select', opts: ['Offline', 'Online', 'Hybrid'], free: true }, { k: 'date', l: 'Date(s)', ph: 'e.g. 6 – 7 January 2027' }, { k: 'time', l: 'Time', ph: 'e.g. 10:00 AM – 4:00 PM' },
    { k: 'venue', l: 'Venue', ph: 'e.g. Seminar Hall, CSE Block' }, { k: 'fee', l: 'Fee', ph: 'e.g. Free for SANKALP teams' }, { k: 'speaker', l: 'Resource person' }, { k: 'speakerRole', l: 'Designation / organisation' },
    { k: 'audience', l: 'Who attends', ph: 'e.g. All paid and confirmed participants' }, { k: 'prize', l: 'Prizes / gifts (optional)' }, { k: 'contact', l: 'Link text (e.g. @handle)' }, { k: 'link', l: 'Link (optional)', t: 'link' },
    { k: 'note', l: 'Highlighted note', t: 'long', wide: true }, { k: 'whyTitle', l: '“Why” heading', ph: 'Why this workshop?' }, { k: 'why', l: 'Why attend — short exciting lines', t: 'list', wide: true, ph: 'One line' },
    { k: 'about', l: 'About the workshop', t: 'long', wide: true }, { k: 'topics', l: 'What students will learn', t: 'list', wide: true, ph: 'One topic' },
    { k: 'brochure', l: 'Brochure (PDF or image) — for download', t: 'doc', wide: true }, { k: 'pages', l: 'Brochure pages as images (shown on the website, in order)', t: 'list', wide: true, ph: 'Image link, e.g. /workshop/glitch-1.webp' },
    { k: 'register', l: 'Registration link (leave empty when there is no registration)', t: 'link', wide: true }, { k: 'highlight', l: 'Highlight (green card + link in the top section)', t: 'bool' }, { k: 'hidden', l: 'Hide this workshop', t: 'bool' }] },
  gallery: { kind: 'objects', itemLabel: 'photo', title: (x) => s(x, 'caption') || s(x, 'src'), fields: [
    { k: 'src', l: 'Photo', t: 'image', wide: true }, { k: 'caption', l: 'Caption' }, { k: 'category', l: 'Category', t: 'select', opts: ['Moments', 'Winners', 'Evaluation', 'Teams at work', 'Organisers'], free: true }] },
  faq: { kind: 'objects', itemLabel: 'question', title: (x) => `${s(x, 'tag')} · ${s(x, 'q')}`, fields: [
    { k: 'tag', l: 'Group', t: 'select', opts: ['Registration', 'Round 1', 'Event day', 'Payment', 'After'], free: true }, { k: 'q', l: 'Question', wide: true }, { k: 'a', l: 'Answer', t: 'long', wide: true }] },
  winners: { kind: 'objects', itemLabel: 'winner', title: (x) => `${s(x, 'place')} · ${s(x, 'team')}`, fields: [
    { k: 'place', l: 'Place', ph: 'e.g. 1st' }, { k: 'team', l: 'Team name' }, { k: 'leader', l: 'Team leader' }, { k: 'prize', l: 'Prize', ph: 'e.g. ₹25,000' }] },
  missionBadges: { kind: 'objects', itemLabel: 'badge', title: (x) => s(x, 'title'), fields: [
    { k: 'title', l: 'Title' }, { k: 'icon', l: 'Icon', t: 'select', opts: ['idea', 'team', 'brain', 'bot', 'mic', 'timer', 'target', 'rocket'] },
    { k: 'text', l: 'Text', t: 'long', wide: true }, { k: 'color', l: 'Colour', t: 'color' }] },
  roundSteps: { kind: 'objects', itemLabel: 'step', title: (x) => `${s(x, 'when')} · ${s(x, 'title')}`, fields: [
    { k: 'title', l: 'Title' }, { k: 'when', l: 'When (e.g. 10 – 19 Dec)' }, { k: 'icon', l: 'Icon', t: 'select', opts: ['form', 'presentation', 'wallet', 'laptop', 'trophy', 'users', 'compass'] },
    { k: 'text', l: 'Text ({fee} = fee per member)', t: 'long', wide: true }] },
  partnerPerks: { kind: 'objects', itemLabel: 'extra', title: (x) => s(x, 'title'), fields: [
    { k: 'title', l: 'Title' }, { k: 'icon', l: 'Icon', t: 'select', opts: ['award', 'cert', 'sparkles', 'gift'] }, { k: 'text', l: 'Text', t: 'long', wide: true }] },
  editions: { kind: 'objects', itemLabel: 'edition', title: (x) => `${s(x, 'year')} · ${s(x, 'name')}`, fields: [
    { k: 'year', l: 'Year' }, { k: 'name', l: 'Name' }, { k: 'text', l: 'Text', t: 'long', wide: true },
    { k: 'href', l: 'Link ("#top" = this site, empty = SANKALP 2025 link)', wide: true }, { k: 'current', l: 'This is the current edition', t: 'bool' }] },
  rules: { kind: 'objects', itemLabel: 'rule group', title: (x) => s(x, 'title'), fields: [
    { k: 'title', l: 'Group title' }, { k: 'icon', l: 'Icon', t: 'select', opts: ['users', 'presentation', 'wallet', 'code', 'map', 'trophy', 'shield'] },
    { k: 'points', l: 'Rules in this group', t: 'list', wide: true, ph: 'One rule' }] },
  facilities: { kind: 'objects', itemLabel: 'facility', title: (x) => s(x, 'title'), fields: [
    { k: 'title', l: 'Title' }, { k: 'icon', l: 'Icon', t: 'select', opts: ['utensils', 'zap', 'bed', 'sparkles', 'heart', 'badge'] }, { k: 'text', l: 'Text', t: 'long', wide: true }] },
  checklist: { kind: 'strings', itemLabel: 'line' },
  marquee: { kind: 'strings', itemLabel: 'word' },
  bring: { kind: 'strings', itemLabel: 'item' },
  pptStructure: { kind: 'strings', itemLabel: 'slide title' },
  functionalities: { kind: 'strings', itemLabel: 'functionality' },
  labs: { kind: 'strings', itemLabel: 'location' },
  dayFlow: { kind: 'strings', itemLabel: 'line' },
  guidelines: { kind: 'strings', itemLabel: 'guideline' },
  aboutStats: { kind: 'objects', itemLabel: 'number card', title: (x) => `${s(x, 'prefix')}${s(x, 'n')}${s(x, 'suffix')} · ${s(x, 'label')}`, fields: [
    { k: 'n', l: 'Number', t: 'number' }, { k: 'label', l: 'Text under the number' }, { k: 'prefix', l: 'Before the number (e.g. ₹)' }, { k: 'suffix', l: 'After the number (e.g. hrs, +, *)' }] },
  whyCards: { kind: 'objects', itemLabel: 'card', title: (x) => s(x, 'title'), fields: [
    { k: 'title', l: 'Title' }, { k: 'icon', l: 'Icon', t: 'select', opts: ['rocket', 'sparkles', 'brain', 'shield', 'users', 'trophy'] }, { k: 'text', l: 'Text', t: 'long', wide: true }] },
  domains: { kind: 'objects', itemLabel: 'domain', title: (x) => s(x, 'label'), fields: [
    { k: 'label', l: 'Domain' }, { k: 'icon', l: 'Icon', t: 'select', opts: ['globe', 'brain', 'cpu', 'shield', 'leaf', 'code', 'rocket', 'sparkles'] }] },
};

/** Upload button for a brochure: a PDF (Drive file) or an image. */
function DocUpload({ call, onUrl }: { call: Call; onUrl: (u: string) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <span className="btn-ghost relative shrink-0 !px-3 !py-2 text-xs">{busy ? <Loader2 size={13} className="animate-spin" /> : <ImageIcon size={13} />} Upload
      <input type="file" accept="application/pdf,image/*" className="absolute inset-0 cursor-pointer opacity-0" onChange={async (e) => {
        const f = e.target.files?.[0]; if (!f) return; setBusy(true);
        const img = /^image\//.test(f.type);
        const r = await call<{ url: string }>({ action: img ? 'uploadImage' : 'uploadDoc', name: f.name, type: f.type, data: await fileToBase64(f) });
        setBusy(false); if (r) onUrl(r.url);
      }} />
    </span>
  );
}

/** Upload button that returns a Drive link for an image. */
function Upload({ call, onUrl }: { call: Call; onUrl: (u: string) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <span className="btn-ghost relative shrink-0 !px-3 !py-2 text-xs">{busy ? <Loader2 size={13} className="animate-spin" /> : <ImageIcon size={13} />} Upload
      <input type="file" accept="image/*" className="absolute inset-0 cursor-pointer opacity-0" onChange={async (e) => {
        const f = e.target.files?.[0]; if (!f) return; setBusy(true);
        const r = await call<{ url: string }>({ action: 'uploadImage', name: f.name, type: f.type, data: await fileToBase64(f) });
        setBusy(false); if (r) onUrl(r.url);
      }} />
    </span>
  );
}

function StringList({ v, set, ph }: { v: string[]; set: (v: string[]) => void; ph?: string }) {
  const mv = (i: number, d: number) => { const l = [...v]; const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; set(l); };
  return (
    <div className="space-y-1.5">
      {v.map((x, i) => (
        <div key={i} className="flex gap-1">
          <input className={inp} value={x} placeholder={ph} onChange={(e) => set(v.map((y, k) => (k === i ? e.target.value : y)))} />
          <button onClick={() => mv(i, -1)} className="rounded px-1.5 hover:bg-white/10" aria-label="Up"><ArrowUp size={13} /></button>
          <button onClick={() => mv(i, 1)} className="rounded px-1.5 hover:bg-white/10" aria-label="Down"><ArrowDown size={13} /></button>
          <button onClick={() => set(v.filter((_, k) => k !== i))} className="rounded px-1.5 text-red-500 hover:bg-white/10" aria-label="Remove"><X size={14} /></button>
        </div>
      ))}
      <button onClick={() => set([...v, ''])} className="text-xs font-semibold text-brand-cyan"><Plus size={12} className="inline" /> Add {ph ? ph.toLowerCase() : 'line'}</button>
    </div>
  );
}

function FieldBox({ f, x, set, call }: { f: Field; x: Rec; set: (k: string, v: unknown) => void; call: Call }) {
  const v = x[f.k]; const id = `dl-${f.k}`;
  const body = (() => {
    switch (f.t) {
      case 'long': return <textarea className={inp} rows={3} value={String(v ?? '')} placeholder={f.ph} onChange={(e) => set(f.k, e.target.value)} />;
      case 'number': return <input className={inp} type="number" value={v === undefined ? '' : String(v)} onChange={(e) => set(f.k, e.target.value === '' ? undefined : Number(e.target.value))} />;
      case 'bool': return <label className="flex items-center gap-2 py-2 text-sm"><input type="checkbox" checked={!!v} onChange={(e) => set(f.k, e.target.checked)} /> Yes</label>;
      case 'date': return <input className={inp} type="datetime-local" value={isoToLocal(String(v ?? ''))} onChange={(e) => set(f.k, localToIso(e.target.value))} />;
      case 'color': return <div className="flex gap-2"><input type="color" className="h-10 w-12 rounded border border-white/15 bg-transparent" value={/^#[0-9a-f]{6}$/i.test(String(v)) ? String(v) : '#F8B92A'} onChange={(e) => set(f.k, e.target.value.toUpperCase())} /><input className={inp} value={String(v ?? '')} onChange={(e) => set(f.k, e.target.value)} /></div>;
      case 'list': return <StringList v={Array.isArray(v) ? (v as string[]) : []} set={(l) => set(f.k, l)} ph={f.ph} />;
      case 'select': return f.free
        ? <><input className={inp} list={id} value={String(v ?? '')} onChange={(e) => set(f.k, e.target.value)} /><datalist id={id}>{f.opts!.map((o) => <option key={o} value={o} />)}</datalist></>
        : <select className={inp} value={String(v ?? '')} onChange={(e) => set(f.k, e.target.value)}><option value="">Choose…</option>{f.opts!.map((o) => <option key={o}>{o}</option>)}</select>;
      case 'doc': return (
        <div className="flex items-center gap-2">
          <input className={inp} value={String(v ?? '')} placeholder="Upload a PDF or image, or paste a link" onChange={(e) => set(f.k, e.target.value)} />
          {v ? <a href={String(v)} target="_blank" rel="noreferrer" className="btn-ghost shrink-0 !px-3 !py-2 text-xs">Open</a> : null}
          <DocUpload call={call} onUrl={(u) => set(f.k, u)} />
        </div>);
      case 'image': return (
        <div className="flex items-center gap-2">
          {v ? <img src={String(v)} alt="" className="h-12 w-12 shrink-0 rounded-lg border border-white/15 object-cover" /> : <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg border border-dashed border-white/20 text-[10px] text-slate-500">none</span>}
          <input className={inp} value={String(v ?? '')} placeholder="Upload, or paste a link / path" onChange={(e) => set(f.k, e.target.value)} />
          <Upload call={call} onUrl={(u) => set(f.k, u)} />
        </div>);
      default: return <input className={inp} value={String(v ?? '')} placeholder={f.ph} onChange={(e) => set(f.k, e.target.value)} />;
    }
  })();
  return <label className={`block text-xs font-semibold text-slate-300 ${f.wide || f.t === 'long' || f.t === 'list' ? 'sm:col-span-2' : ''}`}><span className="mb-1 block">{f.l}</span>{body}</label>;
}

/** Blank item with the same fields as the schema (lists start empty, booleans false). */
const blank = (sc: Extract<Schema, { kind: 'objects' }>): Rec => Object.fromEntries(sc.fields.map((f) => [f.k, f.t === 'list' ? [] : f.t === 'bool' ? false : '']));
const clean = (x: Rec): Rec => Object.fromEntries(Object.entries(x).filter(([, v]) => v !== '' && v !== undefined && !(Array.isArray(v) && !v.length) && v !== false).map(([k, v]) => [k, Array.isArray(v) ? v.filter((y) => String(y).trim()) : v]));

export function ListForm({ k, label, hint, value, def, onSave, call }: { k: string; label: string; hint: string; value: unknown; def: unknown; onSave: (v: unknown) => Promise<boolean>; call: Call }) {
  const sc = SCHEMAS[k];
  const [list, setList] = useState<unknown[]>(() => JSON.parse(JSON.stringify(Array.isArray(value) ? value : [])));
  const [open, setOpen] = useState<number | null>(null); const [q, setQ] = useState(''); const [msg, setMsg] = useState(''); const [code, setCode] = useState(false); const [text, setText] = useState(''); const [err, setErr] = useState('');
  useEffect(() => { setList(JSON.parse(JSON.stringify(Array.isArray(value) ? value : []))); }, [value]);
  const isObj = sc.kind === 'objects';
  const shown = useMemo(() => list.map((x, i) => ({ x, i })).filter(({ x }) => !q.trim() || JSON.stringify(x).toLowerCase().includes(q.trim().toLowerCase())), [list, q]);
  const setItem = (i: number, v: unknown) => setList((l) => l.map((y, j) => (j === i ? v : y)));
  const mv = (i: number, d: number) => setList((l) => { const n = [...l]; const j = i + d; if (j < 0 || j >= n.length) return l; [n[i], n[j]] = [n[j], n[i]]; setOpen((o) => (o === i ? j : o === j ? i : o)); return n; });
  const add = () => { setList((l) => [...l, isObj ? blank(sc) : '']); setOpen(list.length); setQ(''); setTimeout(() => document.getElementById(`item-${list.length}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); };
  const save = async () => {
    const out = isObj ? (list as Rec[]).map(clean).filter((x) => Object.keys(x).length) : (list as string[]).map((x) => String(x).trim()).filter(Boolean);
    if (await onSave(out)) { setList(out); setMsg(`Saved ${out.length} ${out.length === 1 ? sc.itemLabel : sc.itemLabel.replace(/y$/, 'ie') + 's'}. The website shows them on the next page load.`); }
  };
  const fields = isObj ? sc.fields : [];
  const extra = (x: Rec) => Object.keys(x).filter((kk) => !fields.some((f) => f.k === kk));

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><p className="font-display text-lg font-semibold">{label} <span className="text-sm font-normal text-slate-400">· {list.length}</span></p><p className="text-sm text-slate-400">{hint}</p></div>
        <button onClick={() => { setCode(!code); setText(JSON.stringify(list, null, 2)); setErr(''); }} className="btn-ghost !py-1.5 text-xs"><Code2 size={13} /> {code ? 'Back to form' : 'Edit as code (advanced)'}</button>
      </div>

      {code ? <>
        <textarea spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} className="mt-3 h-[55vh] w-full rounded-2xl border border-white/15 bg-snow p-4 font-mono text-xs text-ink focus:outline-none" />
        {err && <p className="mt-2 text-sm text-red-500">{err}</p>}
        <button onClick={() => { try { const v = JSON.parse(text); if (!Array.isArray(v)) throw new Error('Must be a list [ … ]'); setList(v); setCode(false); setErr(''); } catch (e) { setErr('Not valid: ' + (e instanceof Error ? e.message : '')); } }} className="btn-primary mt-3 !py-2">Apply to form</button>
      </> : <>
        {list.length > 8 && <label className="relative mt-3 block"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className={inp + ' pl-9'} placeholder={`Search ${sc.itemLabel.replace(/y$/, 'ie')}s…`} value={q} onChange={(e) => setQ(e.target.value)} /></label>}
        <ul className="mt-3 space-y-2">
          {!list.length && <li className="rounded-xl border border-dashed border-white/20 p-6 text-center text-sm text-slate-400">Nothing here yet. Press “Add {sc.itemLabel}”.</li>}
          {shown.map(({ x, i }) => {
            const isOpen = !isObj || open === i;
            return (
              <li key={i} id={`item-${i}`} className="rounded-xl border border-white/10 bg-white/[0.03]">
                <div className="flex items-center gap-1 px-3 py-2">
                  <span className="w-7 shrink-0 font-mono text-xs text-slate-400">{i + 1}</span>
                  {isObj
                    ? <button onClick={() => setOpen(isOpen ? null : i)} className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm font-semibold"><ChevronDown size={14} className={`shrink-0 transition ${isOpen ? 'rotate-180' : ''}`} /><span className="truncate">{sc.title(x as Rec).replace(/^ · | · $/g, '') || `New ${sc.itemLabel}`}</span></button>
                    : <input className={inp} value={String(x)} placeholder={sc.ph ?? sc.itemLabel} onChange={(e) => setItem(i, e.target.value)} />}
                  <button onClick={() => mv(i, -1)} className="rounded p-1.5 hover:bg-white/10" aria-label="Move up"><ArrowUp size={14} /></button>
                  <button onClick={() => mv(i, 1)} className="rounded p-1.5 hover:bg-white/10" aria-label="Move down"><ArrowDown size={14} /></button>
                  {isObj && <button onClick={() => { setList((l) => [...l.slice(0, i + 1), JSON.parse(JSON.stringify(x)), ...l.slice(i + 1)]); setOpen(i + 1); }} className="rounded p-1.5 hover:bg-white/10" aria-label="Duplicate" title="Duplicate"><Copy size={14} /></button>}
                  <button onClick={() => { if (!isObj || confirm(`Delete this ${sc.itemLabel}?`)) { setList((l) => l.filter((_, j) => j !== i)); setOpen(null); } }} className="rounded p-1.5 text-red-500 hover:bg-white/10" aria-label="Delete"><Trash2 size={14} /></button>
                </div>
                {isObj && isOpen && (
                  <div className="grid gap-3 border-t border-white/10 p-4 sm:grid-cols-2">
                    {fields.map((f) => <FieldBox key={f.k} f={f} x={x as Rec} call={call} set={(kk, v) => setItem(i, { ...(x as Rec), [kk]: v })} />)}
                    {extra(x as Rec).map((kk) => typeof (x as Rec)[kk] === 'string' && <FieldBox key={kk} f={{ k: kk, l: kk }} x={x as Rec} call={call} set={(k2, v) => setItem(i, { ...(x as Rec), [k2]: v })} />)}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </>}

      <div className="sticky bottom-0 mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 bg-paper/95 py-3 backdrop-blur">
        {!code && <button onClick={add} className="btn-ghost !py-2"><Plus size={14} /> Add {sc.itemLabel}</button>}
        <button onClick={save} disabled={code} className="btn-primary !py-2 disabled:opacity-50"><Save size={14} /> Save</button>
        <button onClick={() => { if (confirm('Replace this list with the original website content? (Not saved until you press Save.)')) { setList(JSON.parse(JSON.stringify(def ?? []))); setOpen(null); } }} className="btn-ghost !py-2"><RotateCcw size={14} /> Load website default</button>
        {msg && <span className="text-sm text-brand-lime">{msg}</span>}
      </div>
    </div>
  );
}

/* ---------------- Judging criteria: rounds → criteria with marks */
type Round = { label: string; items: [string, number][] };
const ROUND_NAMES: Record<string, string> = { round1: 'Round 1 · Online screening', day1: 'Round 2A · Concept Review', day2: 'Round 2B · Build Review', final: 'Round 2C · Grand Finale' };
export function CriteriaForm({ value, def, onSave }: { value: unknown; def: unknown; onSave: (v: unknown) => Promise<boolean> }) {
  const [c, setC] = useState<Record<string, Round>>(() => JSON.parse(JSON.stringify(value ?? def)));
  const [msg, setMsg] = useState('');
  const setR = (r: string, p: Partial<Round>) => setC((x) => ({ ...x, [r]: { ...x[r], ...p } }));
  const setI = (r: string, i: number, p: [string, number]) => setR(r, { items: c[r].items.map((y, k) => (k === i ? p : y)) });
  return (
    <div className="space-y-5">
      <div><p className="font-display text-lg font-semibold">Judging criteria</p><p className="text-sm text-slate-400">Criteria and maximum marks for each round. The jury portal uses these. Change them before judges start scoring.</p></div>
      {Object.keys(c).map((r) => { const total = c[r].items.reduce((a, [, m]) => a + (Number(m) || 0), 0); return (
        <div key={r} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex flex-wrap items-center gap-2"><span className="text-xs font-semibold text-slate-400">{ROUND_NAMES[r] ?? r}</span><span className="ml-auto rounded bg-brand-yellow px-2 py-0.5 text-xs font-bold text-ink">Total {total}</span></div>
          <input className={inp + ' mt-2'} value={c[r].label} onChange={(e) => setR(r, { label: e.target.value })} placeholder="Label shown to judges" />
          <div className="mt-3 space-y-1.5">
            {c[r].items.map(([n, m], i) => (
              <div key={i} className="flex gap-2">
                <input className={inp} value={n} placeholder="Criterion" onChange={(e) => setI(r, i, [e.target.value, m])} />
                <input className={inp + ' !w-24'} type="number" min={0} value={m} onChange={(e) => setI(r, i, [n, Number(e.target.value)])} aria-label="Max marks" />
                <button onClick={() => setR(r, { items: c[r].items.filter((_, k) => k !== i) })} className="rounded px-2 text-red-500 hover:bg-white/10" aria-label="Remove"><Trash2 size={14} /></button>
              </div>
            ))}
            <button onClick={() => setR(r, { items: [...c[r].items, ['', 0]] })} className="text-xs font-semibold text-brand-cyan"><Plus size={12} className="inline" /> Add criterion</button>
          </div>
        </div>); })}
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={async () => { const out = Object.fromEntries(Object.entries(c).map(([r, v]) => [r, { ...v, items: v.items.filter(([n]) => n.trim()) }])); if (await onSave(out)) setMsg('Saved.'); }} className="btn-primary !py-2"><Save size={14} /> Save</button>
        <button onClick={() => confirm('Load the original criteria? (Not saved until you press Save.)') && setC(JSON.parse(JSON.stringify(def)))} className="btn-ghost !py-2"><RotateCcw size={14} /> Load website default</button>
        {msg && <span className="text-sm text-brand-lime">{msg}</span>}
      </div>
    </div>
  );
}

/* ---------------- Section headings & texts of every website section */
export function TextsForm({ value, onSave }: { value: unknown; onSave: (v: unknown) => Promise<boolean> }) {
  // Every box opens with the text the website shows now (saved text, or the original when nothing is saved).
  const full = (saved: Record<string, SecText>) => Object.fromEntries(Object.keys(TEXT_DEFAULTS).map((k) => { const d = TEXT_DEFAULTS[k]; const v = saved[k] ?? {}; return [k, { eyebrow: v.eyebrow ?? d.eyebrow ?? '', title: v.title ?? d.title ?? '', lead: v.lead ?? (d.lead || (k === 'about' ? EVENT.aboutLead : '')) }]; })) as Record<string, SecText>;
  const [t, setT] = useState<Record<string, SecText>>(() => full((value as Record<string, SecText>) ?? {}));
  const [msg, setMsg] = useState(''); const [q, setQ] = useState('');
  const set = (k: string, f: keyof SecText, v: string) => setT((x) => ({ ...x, [k]: { ...(x[k] ?? {}), [f]: v } }));
  const save = async () => {
    const out: Record<string, SecText> = {};
    Object.entries(t).forEach(([k, v]) => { const c: SecText = {}; (['eyebrow', 'title', 'lead'] as const).forEach((f) => { if (v[f] && v[f]!.trim() && v[f]!.trim() !== ((f === 'lead' && k === 'about' ? EVENT.aboutLead : TEXT_DEFAULTS[k]?.[f]) ?? '').trim()) c[f] = v[f]!.trim(); }); if (Object.keys(c).length) out[k] = c; });
    if (await onSave(out)) { setT(full(out)); setMsg('Saved. The website shows the new texts on the next page load.'); }
  };
  const keys = Object.keys(TEXT_DEFAULTS).filter((k) => !q.trim() || (TEXT_DEFAULTS[k].label + JSON.stringify(TEXT_DEFAULTS[k]) + JSON.stringify(t[k] ?? {})).toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <p className="font-display text-lg font-semibold">Section headings &amp; texts</p>
      <p className="text-sm text-slate-400">The small label, the big heading and the short paragraph of every section of the website. Each box shows the text the website shows now — edit it and press Save. If you empty a box, the original text is used. In a heading, put words in <b>[square brackets]</b> to give them the yellow highlight. You can use <b>{'{closes}'}</b>, <b>{'{opens}'}</b>, <b>{'{prize}'}</b> and <b>{'{fee}'}</b>; they show the current values from Settings.</p>
      <label className="relative mt-3 block"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className={inp + ' pl-9'} placeholder="Search sections…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <ul className="mt-3 space-y-3">
        {keys.map((k) => { const d = TEXT_DEFAULTS[k]; const v = t[k] ?? {}; return (
          <li key={k} className={`rounded-xl border p-4 ${k === 'notice' ? 'border-brand-yellow' : 'border-white/10'} bg-white/[0.03]`}>
            <p className="text-sm font-semibold">{d.label}</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_2fr]">
              {k !== 'notice' && <input className={inp} placeholder={d.eyebrow ?? 'Small label'} value={v.eyebrow ?? ''} onChange={(e) => set(k, 'eyebrow', e.target.value)} aria-label={`${d.label} small label`} />}
              <input className={inp + (k === 'notice' ? ' sm:col-span-2' : '')} placeholder={d.title ?? 'Heading'} value={v.title ?? ''} onChange={(e) => set(k, 'title', e.target.value)} aria-label={`${d.label} heading`} />
              <textarea className={inp + ' sm:col-span-2'} rows={2} placeholder={d.lead || (k === 'about' ? 'Uses “About text” from Settings' : 'Short paragraph (optional)')} value={v.lead ?? ''} onChange={(e) => set(k, 'lead', e.target.value)} aria-label={`${d.label} paragraph`} />
            </div>
          </li>); })}
      </ul>
      <div className="sticky bottom-0 mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 bg-paper/95 py-3 backdrop-blur">
        <button onClick={save} className="btn-primary !py-2"><Save size={14} /> Save</button>
        <button onClick={() => { if (confirm('Put back the original texts in every box? (Not saved until you press Save.)')) setT(full({})); }} className="btn-ghost !py-2"><RotateCcw size={14} /> Load website default</button>
        {msg && <span className="text-sm text-brand-lime">{msg}</span>}
      </div>
    </div>
  );
}
