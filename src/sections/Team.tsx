import { AnimatePresence, motion } from 'framer-motion';
import { Globe, GraduationCap, Linkedin, Search, UserPlus, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { EVENT } from '../config/event';
import { FACULTY } from '../data/faculty';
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
  return <span className={className}>{text.slice(0, n)}{n < text.length && <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-brand-cyan" />}</span>;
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

const DEPT_COLOR: Record<string, string> = { CSE: '#C5EFFF', DE: '#A78BFA', IECT: '#9DB8FF', ECE: '#FF6B8B', ME: '#FF9F43', EEE: '#FFD166', CHEM: '#2DD4BF', CIVIL: '#E3F59A' };

function FacultyDirectory() {
  const depts = EVENT.departments;
  const [dept, setDept] = useState(depts[0]);
  const [q, setQ] = useState('');
  const c = DEPT_COLOR[dept] ?? '#FEAAC0';
  const list = useMemo(() => FACULTY.filter((f) => f.dept === dept && (!q || `${f.name} ${f.designation}`.toLowerCase().includes(q.toLowerCase()))), [dept, q]);
  return (
    <div>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {depts.map((d, i) => {
          const on = d === dept; const col = DEPT_COLOR[d] ?? '#FEAAC0';
          return (
            <motion.button key={d} onClick={() => { setDept(d); setQ(''); }} whileHover={{ y: -4 }} whileTap={{ y: 2 }}
              className="relative overflow-hidden rounded-xl border-2 px-2 py-3 text-center transition-colors"
              style={on ? { background: col, borderColor: col, color: '#121212', boxShadow: `0 6px 0 ${col}55` } : { borderColor: 'rgba(255,255,255,.12)', background: 'rgba(255,255,255,.03)' }}>
              <span className="block font-pixel text-[10px] leading-none opacity-70">W{i + 1}</span>
              <span className="mt-1.5 block font-display text-sm font-bold">{d}</span>
              <span className={`mt-1 block text-[10px] ${on ? 'opacity-80' : 'text-slate-500'}`}>{FACULTY.filter((f) => f.dept === d).length} faculty</span>
            </motion.button>
          );
        })}
      </div>
      <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
        <p className="flex items-center gap-2 font-display text-lg font-semibold"><GraduationCap size={20} style={{ color: c }} />{dept} <span className="text-sm font-normal text-slate-500">{list.length}</span></p>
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

const TIERS: { id: Tier | 'faculty-list'; short: string; title: string }[] = [
  { id: 'leadership', short: 'Leadership', title: 'Patrons and Convenors' },
  { id: 'faculty', short: 'Faculty team', title: 'Faculty organising team' },
  { id: 'students', short: 'Student team', title: 'Student organising team' },
  { id: 'faculty-list', short: 'All faculty', title: 'Faculty of MVGRCE(A)' },
];
const tierOf = (g: TeamGroup): Tier => g.tier ?? (/student|volunteer/.test(g.id) ? 'students' : /patron|convenor|leadership/.test(g.id) && g.id !== 'co-convenors' ? 'leadership' : 'faculty');
const gridFor = (n: number) => ({ 1: 'max-w-xs grid-cols-1', 2: 'max-w-xl grid-cols-2', 3: 'max-w-4xl grid-cols-2 sm:grid-cols-3', 4: 'max-w-5xl grid-cols-2 lg:grid-cols-4' } as Record<number, string>)[n] ?? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5';

function Group({ g, n, onOpen }: { g: TeamGroup; n: number; onOpen: (m: Member) => void }) {
  return (
    <div className="relative">
      <div className="mb-6 flex items-center justify-center gap-3 text-center">
        <span className="hidden h-px flex-1 bg-gradient-to-r from-transparent to-white/15 sm:block" />
        <div>
          <p className="font-pixel text-[9px] text-brand-cyan">LEVEL {String(n).padStart(2, '0')}</p>
          <h3 className="mt-2 font-display text-2xl font-semibold">{g.title}</h3>
          {g.subtitle && <p className="mt-1 text-sm text-slate-400">{g.subtitle}</p>}
        </div>
        <span className="hidden h-px flex-1 bg-gradient-to-l from-transparent to-white/15 sm:block" />
      </div>
      {g.members.length === 0 ? (
        <p className="mx-auto flex max-w-sm items-center justify-center gap-2 rounded-2xl border border-dashed border-white/20 bg-white/[0.02] px-5 py-4 text-sm text-slate-400"><UserPlus size={16} className="text-brand-cyan" /> Names will be added soon</p>
      ) : g.id === 'volunteers' ? <Volunteers members={g.members} /> : (
        <div className={`mx-auto grid gap-3 sm:gap-5 ${gridFor(g.members.length)}`}>
          {g.members.map((m, i) => <Card key={m.name + i} m={m} i={i} onOpen={() => onOpen(m)} />)}
        </div>
      )}
    </div>
  );
}

export function Team() {
  const [tab, setTab] = useState<(typeof TIERS)[number]['id']>('leadership');
  const [open, setOpen] = useState<Member | null>(null);
  const level = (g: TeamGroup) => TEAM.indexOf(g) + 1;
  const groups = TEAM.filter((g) => tierOf(g) === tab);
  const count = (id: string) => (id === 'faculty-list' ? FACULTY.length : TEAM.filter((g) => tierOf(g) === id).reduce((a, g) => a + g.members.length, 0));

  return (
    <section id="team" className="section">
      <div className="container-x">
        <SectionHead center eyebrow="The people" title={<>Meet the <span className="text-gradient">organising committee</span></>} lead="From the Chief Patron to the student volunteers — the people of MVGRCE(A) who make SANKALP happen. Tap a photo to know more." />

        <Reveal className="mx-auto mt-8 flex max-w-5xl flex-wrap justify-center gap-1.5">
          {TEAM.map((g, i) => (
            <span key={g.id} className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <span className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-1"><span className="font-mono text-brand-cyan">{i + 1}</span> {g.short}</span>
              {i < TEAM.length - 1 && <span className="text-slate-600">›</span>}
            </span>
          ))}
        </Reveal>

        <Reveal className="-mx-5 mt-8 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0 [&::-webkit-scrollbar]:hidden">
          {TIERS.map((g) => (
            <button key={g.id} onClick={() => setTab(g.id)} className={`relative shrink-0 rounded-full px-4 py-2.5 text-sm font-semibold transition ${tab === g.id ? 'text-ink' : 'border border-white/15 text-slate-300 hover:text-white'}`}>
              {tab === g.id && <motion.span layoutId="team-pill" className="absolute inset-0 rounded-full bg-brand-cyan" />}
              <span className="relative">{g.short}{count(g.id) > 0 && <span className="ml-1.5 opacity-60">{count(g.id)}</span>}</span>
            </button>
          ))}
        </Reveal>

        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-12">
            {tab === 'faculty-list' ? (
              <>
                <div className="mb-8 text-center"><h3 className="font-display text-2xl font-semibold">Faculty of MVGRCE(A)</h3><p className="mt-1 text-sm text-slate-400">Faculty from all eight departments supporting SANKALP 2.0</p></div>
                <FacultyDirectory />
              </>
            ) : (
              <div className="space-y-16">{groups.map((g) => <Group key={g.id} g={g} n={level(g)} onOpen={setOpen} />)}</div>
            )}
          </motion.div>
        </AnimatePresence>

        <Reveal className="mt-16">
          <p className="text-center font-mono text-xs uppercase tracking-[0.25em] text-slate-500">Nine function teams behind the scenes</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {FUNCTIONS.map((f, i) => <span key={f} className="chip"><span className="font-mono text-brand-cyan">F{i + 1}</span>{f}</span>)}
          </div>
        </Reveal>
      </div>
      <AnimatePresence>{open && <Profile m={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </section>
  );
}
