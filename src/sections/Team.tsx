import { AnimatePresence, motion } from 'framer-motion';
import { Globe, GraduationCap, Linkedin, Search, UserPlus, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { FACULTY, FACULTY_DEPTS } from '../data/faculty';
import { FUNCTIONS, TEAM, type Member, type TeamGroup, type Tier } from '../data/team';
import { Reveal, SectionHead } from '../components/ui';

const initials = (name: string) => {
  const w = name.replace(/^(Dr|Mr|Ms|Mrs|Prof|Sri|Smt)\.?\s*/i, '').split(/[\s.]+/).filter(Boolean);
  return ((w[0]?.[0] ?? '') + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase();
};

function Photo({ m, className = '' }: { m: Member; className?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [m.photo]);
  return m.photo && !failed
    ? <img src={m.photo} alt={m.name} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className={`object-cover object-top ${className}`} />
    : <span className={`grid place-items-center bg-gradient-to-br from-navy-700 to-navy-900 font-display font-bold text-brand-cyan ${className}`}>{initials(m.name)}</span>;
}

/** Types text out character by character. */
function Typed({ text, delay = 0, speed = 22, className = '' }: { text: string; delay?: number; speed?: number; className?: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(text.length); return; }
    let id = 0;
    const start = window.setTimeout(() => { id = window.setInterval(() => setN((x) => { if (x >= text.length) { clearInterval(id); return x; } return x + 1; }), speed); }, delay);
    return () => { clearTimeout(start); clearInterval(id); };
  }, [text, delay, speed]);
  return <span className={className}>{text.slice(0, n)}{n < text.length && <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-brand-yellow" />}</span>;
}

function Profile({ m, onClose }: { m: Member; onClose: () => void }) {
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', k); };
  }, [onClose]);
  const lines = [m.role, m.dept].filter(Boolean) as string[];
  return (
    <motion.div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" aria-label={m.name} onClick={(e) => e.stopPropagation()}
        className="relative grid w-full max-w-3xl grid-cols-1 overflow-hidden rounded-3xl border border-white/10 bg-navy-900 shadow-2xl sm:grid-cols-[1fr_1.2fr]"
        initial={{ scale: 0.85, y: 30, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} transition={{ type: 'spring', damping: 24, stiffness: 260 }}>
        <div className="relative aspect-square bg-navy-800 sm:aspect-auto sm:min-h-[380px]">
          <Photo m={m} className="absolute inset-0 h-full w-full text-7xl" />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-900 via-transparent to-transparent sm:bg-gradient-to-r sm:from-transparent sm:to-navy-900/60" />
        </div>
        <div className="relative flex flex-col p-6 sm:p-8">
          <button onClick={onClose} aria-label="Close" className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full border border-white/15 hover:bg-white/10"><X size={18} /></button>
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-brand-cyan">SANKALP 2.0 · Team</p>
          <h3 className="mt-3 pr-10 font-display text-2xl font-bold leading-tight sm:text-3xl"><Typed text={m.name} speed={30} /></h3>
          <div className="mt-4 space-y-1.5 font-mono text-sm text-slate-300">
            {lines.map((l, i) => <p key={i}><span className="text-brand-cyan">&gt; </span><Typed text={l} delay={m.name.length * 30 + i * 450} /></p>)}
          </div>
          {m.bio && <p className="mt-5 text-sm leading-relaxed text-slate-300"><Typed text={m.bio} delay={m.name.length * 30 + lines.length * 450 + 200} speed={14} /></p>}
          <div className="mt-auto flex flex-wrap gap-2 pt-6">
            {m.website && <a href={m.website} target="_blank" rel="noopener noreferrer" className="btn-ghost !px-4 !py-2 text-xs"><Globe size={14} /> {m.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').slice(0, 34)}</a>}
            {m.linkedin && <a href={m.linkedin} target="_blank" rel="noopener noreferrer" className="btn !bg-[#0A66C2] !px-4 !py-2 text-xs text-white"><Linkedin size={14} /> LinkedIn</a>}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function Card({ m, i, onOpen }: { m: Member; i: number; onOpen: () => void }) {
  return (
    <motion.button onClick={onOpen} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.4) }}
      className="group card card-hover flex flex-col items-center !p-4 text-center sm:!p-6" aria-label={`Open profile of ${m.name}`}>
      <span className="relative mx-auto block h-28 w-28 sm:h-36 sm:w-36">
        <span className="absolute -inset-1 rounded-full bg-gradient-to-br from-brand-cyan via-brand-sky to-brand-lime opacity-50 blur-sm transition duration-500 group-hover:opacity-100 group-hover:blur-md" />
        <span className="relative block h-full w-full overflow-hidden rounded-full border-2 border-white/25"><Photo m={m} className="h-full w-full text-3xl transition duration-500 group-hover:scale-110" /></span>
      </span>
      <span className="mt-4 font-display text-base font-semibold leading-tight sm:text-lg">{m.name}</span>
      <span className="mt-1 text-xs text-brand-cyan sm:text-sm">{m.role}</span>
      {m.dept && <span className="mt-1 text-[11px] leading-snug text-slate-400 sm:text-xs">{m.dept}</span>}
      <span className="mt-3 text-[11px] text-slate-500 opacity-0 transition group-hover:opacity-100">Tap to view</span>
    </motion.button>
  );
}

/** Volunteers: two scrolling rows of photos; hover or tap shows name, department, roll number and contact. */
function Volunteers({ members }: { members: Member[] }) {
  const [hover, setHover] = useState<string | null>(null);
  const rows = [members, [...members].reverse()];
  return (
    <div className="-my-6">
      {rows.map((row, r) => (
        <div key={r} className={`group/row relative overflow-hidden ${r ? 'pb-4 pt-32' : 'pb-32 pt-4'} [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]`}>
          <div className={`flex w-max gap-6 group-hover/row:[animation-play-state:paused] ${r ? 'animate-[marquee_45s_linear_infinite_reverse]' : 'animate-[marquee_40s_linear_infinite]'}`}>
            {[...row, ...row, ...(row.length < 6 ? [...row, ...row] : [])].map((m, i) => {
              const key = `${r}-${i}`;
              return (
                <button key={key} onMouseEnter={() => setHover(key)} onMouseLeave={() => setHover(null)} onClick={() => setHover(hover === key ? null : key)} className="relative shrink-0" aria-label={m.name}>
                  <span className={`block h-24 w-24 overflow-hidden rounded-2xl border-2 transition-colors sm:h-28 sm:w-28 ${hover === key ? 'border-brand-cyan' : 'border-white/15'}`}><Photo m={m} className="h-full w-full text-2xl" /></span>
                  <AnimatePresence>
                    {hover === key && (
                      <motion.span initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        className={`absolute left-1/2 z-20 w-56 -translate-x-1/2 rounded-xl border border-white/15 bg-navy-900/95 p-3 text-left text-xs shadow-xl backdrop-blur ${r ? 'bottom-full mb-3' : 'top-full mt-3'}`}>
                        <span className="block font-display text-sm font-semibold text-white">{m.name}</span>
                        {m.dept && <span className="block text-slate-300">{m.dept}</span>}
                        {m.roll && <span className="block font-mono text-slate-400">{m.roll}</span>}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

const DEPT_COLOR: Record<string, string> = { CSE: '#C5EFFF', DE: '#E9E3FF', IECT: '#9DB8FF', ECE: '#FDBA74', ME: '#FF9F43', EEE: '#FFD166', CHEM: '#2DD4BF', CIVIL: '#E3F59A', MBA: '#C8F5D8' };

function FacultyDirectory() {
  const depts = FACULTY_DEPTS;
  const [dept, setDept] = useState(depts[0]);
  const [q, setQ] = useState('');
  const c = DEPT_COLOR[dept] ?? '#FDE68A';
  const list = useMemo(() => FACULTY.filter((f) => f.dept === dept && (!q || `${f.name} ${f.designation}`.toLowerCase().includes(q.toLowerCase()))), [dept, q]);
  return (
    <div>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {depts.map((d) => {
          const on = d === dept; const col = DEPT_COLOR[d] ?? '#FDE68A';
          return (
            <motion.button key={d} onClick={() => { setDept(d); setQ(''); }} whileHover={{ y: -4 }} whileTap={{ y: 2 }}
              className="relative overflow-hidden rounded-xl border-2 px-2 py-3 text-center transition-colors"
              style={on ? { background: col, borderColor: col, color: '#0B1D30', boxShadow: `0 6px 0 ${col}55` } : { borderColor: 'rgba(11,29,48,.15)', background: '#fff' }}>
                            <span className="mt-1.5 block font-display text-sm font-bold">{d}</span>
              <span className={`mt-1 block text-[10px] ${on ? 'opacity-80' : 'text-slate-500'}`}>{FACULTY.filter((f) => f.dept === d).length} faculty</span>
            </motion.button>
          );
        })}
      </div>
      <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
        <p className="flex items-center gap-2 font-display text-lg font-semibold"><GraduationCap size={20} />{dept} <span className="text-sm font-normal text-slate-500">{list.length}</span></p>
        <label className="relative w-full sm:ml-auto sm:w-72">
          <span className="sr-only">Search faculty</span>
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${dept} faculty…`} className="w-full rounded-full border border-white/15 bg-white/5 py-2.5 pl-11 pr-4 text-sm placeholder:text-slate-500 focus:border-brand-cyan/60 focus:outline-none" />
        </label>
      </div>
      <AnimatePresence mode="wait">
        <motion.ul key={dept} className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3" initial="h" animate="s" exit="h" variants={{ s: { transition: { staggerChildren: 0.025 } } }}>
          {list.map((f) => (
            <motion.li key={f.name} variants={{ h: { opacity: 0, y: 12 }, s: { opacity: 1, y: 0 } }}
              className="group relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 transition hover:-translate-y-0.5 hover:bg-white/[0.07]"
              style={{ ['--c' as string]: c }}>
              <span className="absolute inset-y-0 left-0 w-0 transition-all duration-300 group-hover:w-1" style={{ background: c }} />
              <p className="text-sm font-semibold text-white transition group-hover:translate-x-1">{f.name}</p>
              <p className="text-xs text-slate-400 transition group-hover:translate-x-1">{f.designation}</p>
            </motion.li>
          ))}
        </motion.ul>
      </AnimatePresence>
      {!list.length && <p className="py-10 text-center text-slate-400">No faculty match “{q}”.</p>}
    </div>
  );
}

const COLS: { id: Tier; title: string; hint: string }[] = [
  { id: 'leadership', title: 'Leadership', hint: 'Patrons and Convenors' },
  { id: 'faculty', title: 'Faculty team', hint: 'Co-convenors to faculty associates' },
  { id: 'students', title: 'Student team', hint: 'Organisers, coordinators and volunteers' },
];
const tierOf = (g: TeamGroup): Tier => g.tier ?? (/student|volunteer/.test(g.id) ? 'students' : /patron|convenor|leadership/.test(g.id) && g.id !== 'co-convenors' ? 'leadership' : 'faculty');
/** "Faculty Associates" are all faculty of MVGRCE(A): the level shows the faculty directory. */
const isFacultyLevel = (g: TeamGroup) => g.id === 'associates';
const FACULTY_AS_MEMBERS: Member[] = FACULTY.map((f) => ({ name: f.name, role: f.designation || 'Faculty', dept: f.dept }));
const peopleOf = (g: TeamGroup) => (isFacultyLevel(g) ? FACULTY_AS_MEMBERS : g.members);

/** Overlapping photo circles; each shows the name on hover. They spread out when the row is hovered. */
function AvatarStack({ list, max = 5 }: { list: Member[]; max?: number }) {
  const shown = list.slice(0, max); const more = list.length - shown.length;
  return (
    <div className="flex items-center -space-x-3 transition-all duration-300 group-hover:-space-x-1">
      {shown.map((m, i) => (
        <motion.span key={m.name + i} className="group/av relative" initial={{ opacity: 0, scale: 0.6 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
          <Photo m={m} className="h-10 w-10 rounded-full border-2 border-snow text-[11px] shadow-sm" />
          <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-[11px] text-snow opacity-0 transition group-hover/av:opacity-100">{m.name}</span>
        </motion.span>
      ))}
      {more > 0 && <span className="relative grid h-10 min-w-10 place-items-center rounded-full border-2 border-snow bg-brand-yellow px-1.5 text-[11px] font-bold text-ink">+{more}</span>}
    </div>
  );
}

function LevelRow({ g, i, onGroup, onPerson }: { g: TeamGroup; i: number; onGroup: () => void; onPerson: (m: Member) => void }) {
  const people = peopleOf(g);
  const single = people.length === 1 && !isFacultyLevel(g) ? people[0] : null;
  if (!people.length) {
    return (
      <Reveal delay={i * 0.04} className="rounded-2xl border-2 border-dashed border-ink/15 px-4 py-3">
        <p className="font-semibold">{g.title}</p>
        <p className="flex items-center gap-1.5 text-xs text-slate-500"><UserPlus size={12} /> {g.subtitle ? g.subtitle + ' · ' : ''}names coming soon</p>
      </Reveal>
    );
  }
  return (
    <Reveal delay={i * 0.04}>
      <button onClick={() => (single ? onPerson(single) : onGroup())}
        className="group flex w-full items-center gap-3 rounded-2xl border-2 border-ink bg-snow px-4 py-3 text-left shadow-[0_4px_0_#0B1D30] transition hover:-translate-y-0.5 hover:shadow-[0_6px_0_#0B1D30] active:translate-y-0.5 active:shadow-[0_2px_0_#0B1D30]">
        {single ? (
          <>
            <Photo m={single} className="h-14 w-14 shrink-0 rounded-xl border-2 border-ink/10 text-sm" />
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-brand-cyan">{g.title}</span>
              <span className="block truncate font-display font-semibold">{single.name}</span>
              {single.dept && <span className="block truncate text-xs text-slate-500">{single.dept}</span>}
            </span>
          </>
        ) : (
          <>
            <span className="min-w-0 flex-1">
              <span className="block font-display font-semibold">{g.title}</span>
              <span className="block truncate text-xs text-slate-500">{isFacultyLevel(g) ? 'Faculty of MVGRCE(A) · ' : g.subtitle ? g.subtitle + ' · ' : ''}{people.length}</span>
            </span>
            <AvatarStack list={people} max={isFacultyLevel(g) ? 4 : 5} />
          </>
        )}
        <span className="text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-ink">›</span>
      </button>
    </Reveal>
  );
}

/** Opens one level: photos and details of everyone in it. */
function GroupPanel({ g, onClose, onPerson }: { g: TeamGroup; onClose: () => void; onPerson: (m: Member) => void }) {
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', k); };
  }, [onClose]);
  const people = peopleOf(g);
  return (
    <motion.div className="fixed inset-0 z-[65] flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" aria-label={g.title} onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl border-2 border-ink bg-paper shadow-[0_10px_0_#0B1D30] sm:rounded-3xl"
        initial={{ y: 60, opacity: 0, scale: 0.97 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: 'spring', damping: 26, stiffness: 280 }}>
        <div className="flex items-center gap-4 border-b-2 border-ink bg-brand-yellow px-6 py-4">
          <div className="min-w-0 flex-1">
            <p className="font-head text-xl font-bold">{g.title}</p>
            <p className="text-sm text-ink/70">{isFacultyLevel(g) ? 'Faculty of MVGRCE(A)' : g.subtitle}{` · ${people.length}`}</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full border-2 border-ink bg-snow hover:bg-paper"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto p-5 sm:p-6">
          {isFacultyLevel(g) ? <FacultyDirectory />
            : g.id === 'volunteers' ? <Volunteers members={people} />
            : <div className={`mx-auto grid gap-3 sm:gap-5 ${gridFor(people.length)}`}>{people.map((m, i) => <Card key={m.name + i} m={m} i={i} onOpen={() => onPerson(m)} />)}</div>}
        </div>
      </motion.div>
    </motion.div>
  );
}

const gridFor = (n: number) => ({ 1: 'max-w-xs grid-cols-1', 2: 'max-w-xl grid-cols-2', 3: 'max-w-4xl grid-cols-2 sm:grid-cols-3' } as Record<number, string>)[n] ?? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4';

export function Team() {
  const [group, setGroup] = useState<TeamGroup | null>(null);
  const [open, setOpen] = useState<Member | null>(null);
  const total = (id: Tier) => TEAM.filter((g) => tierOf(g) === id).reduce((a, g) => a + peopleOf(g).length, 0);
  return (
    <section id="team" className="section">
      <div className="container-x">
        <SectionHead center eyebrow="The people" title={<>Meet the <span className="text-gradient">organising committee</span></>}
          lead="From the Chief Patron to the student volunteers. Hover a photo to see the name; tap a row to see everyone in it." />

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {COLS.map((c, ci) => (
            <div key={c.id} className="flex flex-col gap-3">
              <Reveal delay={ci * 0.08} className="flex items-end justify-between px-1">
                <div><p className="font-head text-lg font-bold">{c.title}</p><p className="text-xs text-slate-500">{c.hint}</p></div>
                <span className="chip">{total(c.id)}</span>
              </Reveal>
              {TEAM.filter((g) => tierOf(g) === c.id).map((g, i) => <LevelRow key={g.id} g={g} i={i} onGroup={() => setGroup(g)} onPerson={setOpen} />)}
            </div>
          ))}
        </div>

        <Reveal className="mt-16">
          <p className="text-center font-mono text-xs uppercase tracking-[0.25em] text-slate-500">Nine function teams behind the scenes</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {FUNCTIONS.map((f, i) => <span key={f} className="chip"><span className="font-mono text-brand-cyan">F{i + 1}</span>{f}</span>)}
          </div>
        </Reveal>
      </div>
      <AnimatePresence>{group && <GroupPanel g={group} onClose={() => setGroup(null)} onPerson={setOpen} />}</AnimatePresence>
      <AnimatePresence>{open && <Profile m={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </section>
  );
}
