import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, Copy, FileDown, Layers, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { LINKS } from '../config/event';
import { PROBLEMS, THEME_COLOR, type Problem, type Theme } from '../data/problems';
import { Reveal, SectionHead } from '../components/ui';

const THEMES = ['All', ...Array.from(new Set(PROBLEMS.map((p) => p.theme)))] as const;
const DEPTS = ['All departments', ...Array.from(new Set(PROBLEMS.flatMap((p) => p.depts))).filter((d) => d !== 'All departments').sort()];

function Detail({ p, onClose }: { p: Problem; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', k); };
  }, [onClose]);
  const color = THEME_COLOR[p.theme];
  return (
    <motion.div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        role="dialog" aria-modal="true" aria-labelledby="ps-title"
        className="relative max-h-[88svh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-white/10 bg-navy-900 p-6 sm:rounded-3xl sm:p-8"
        initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} transition={{ type: 'spring', damping: 26, stiffness: 260 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute inset-x-0 top-0 h-1 rounded-t-3xl" style={{ background: color }} />
        <button onClick={onClose} aria-label="Close" className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full border border-white/15 hover:bg-white/10"><X size={18} /></button>
        <div className="flex flex-wrap items-center gap-2 pr-12">
          <span className="rounded-lg bg-white px-2.5 py-1 font-mono text-sm font-bold text-ink">{p.id}</span>
          <span className="chip" style={{ borderColor: color + '55', color }}>{p.theme}</span>
          <span className="chip">Software</span>
        </div>
        <h3 id="ps-title" className="mt-4 font-display text-2xl font-bold leading-tight sm:text-3xl">{p.title}</h3>
        <p className="mt-4 text-sm font-semibold uppercase tracking-wider text-slate-400">The problem</p>
        <p className="mt-1.5 leading-relaxed text-slate-200">{p.problem}</p>
        <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-slate-400">What a good solution could include</p>
        <ul className="mt-2 space-y-2">
          {p.expected.map((e) => <li key={e} className="flex gap-3 text-slate-200"><Check size={18} className="mt-0.5 shrink-0" style={{ color }} />{e}</li>)}
        </ul>
        <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-slate-400">Helpful backgrounds</p>
        <div className="mt-2 flex flex-wrap gap-2">{p.depts.map((d) => <span key={d} className="chip">{d}</span>)}</div>
        <div className="mt-8 flex flex-wrap gap-3 border-t border-white/10 pt-6">
          <button onClick={() => { navigator.clipboard?.writeText(`${p.id} — ${p.title}`); setCopied(true); setTimeout(() => setCopied(false), 1800); }} className="btn-primary">
            {copied ? <><Check size={16} /> Copied</> : <><Copy size={16} /> Copy ID for your PPT</>}
          </button>
          <button onClick={onClose} className="btn-ghost">Back to list</button>
        </div>
        <p className="mt-4 text-xs text-slate-500">Any team from any department can choose any problem statement.</p>
      </motion.div>
    </motion.div>
  );
}

export function Problems() {
  const [theme, setTheme] = useState<(typeof THEMES)[number]>('All');
  const [dept, setDept] = useState(DEPTS[0]);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Problem | null>(null);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return PROBLEMS.filter((p) =>
      (theme === 'All' || p.theme === theme) &&
      (dept === DEPTS[0] || p.depts.includes(dept) || p.depts.includes('All departments')) &&
      (!s || `${p.id} ${p.title} ${p.summary} ${p.theme} ${p.depts.join(' ')}`.toLowerCase().includes(s)));
  }, [theme, dept, q]);

  return (
    <section id="problems" className="section">
      <div className="glow-orb -left-32 top-32 h-80 w-80 bg-brand-cyan/30" />
      <div className="container-x relative">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHead eyebrow="03 · Problem statements" title={<>Pick a problem. <span className="text-gradient">Any discipline.</span></>}
            lead="Round 1 screening problem statements for all departments. Choose one, quote its ID in your PPT. Fresh problem statements for the 24-hour round are revealed on the event day." />
          <Reveal className="flex shrink-0 flex-wrap gap-3">
            {LINKS.problemStatements && <a href={LINKS.problemStatements} target="_blank" rel="noopener noreferrer" className="btn-ghost"><FileDown size={16} /> Download PDF</a>}
          </Reveal>
        </div>

        <Reveal className="mt-10 grid gap-3 sm:grid-cols-3">
          {[
            { n: PROBLEMS.length, l: 'problem statements' },
            { n: THEMES.length - 1, l: 'themes' },
            { n: DEPTS.length - 1, l: 'departments covered' },
          ].map((x) => (
            <div key={x.l} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4">
              <span className="font-display text-3xl font-bold text-brand-cyan">{x.n}</span><span className="text-sm text-slate-400">{x.l}</span>
            </div>
          ))}
        </Reveal>

        <Reveal className="mt-8 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">Search problem statements</span>
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by ID, title or keyword…" className="w-full rounded-full border border-white/15 bg-white/5 py-3 pl-12 pr-4 text-sm placeholder:text-slate-500 focus:border-brand-cyan/60 focus:outline-none" />
            </label>
            <label className="relative">
              <span className="sr-only">Filter by department</span>
              <select value={dept} onChange={(e) => setDept(e.target.value)} className="w-full appearance-none rounded-full border border-white/15 bg-navy-900 py-3 pl-5 pr-10 text-sm focus:border-brand-cyan/60 focus:outline-none sm:w-56">
                {DEPTS.map((d) => <option key={d}>{d}</option>)}
              </select>
              <Layers size={16} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" />
            </label>
          </div>
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
            {THEMES.map((th) => {
              const c = th === 'All' ? '#FFFFFF' : THEME_COLOR[th as Theme];
              const on = theme === th;
              return (
                <button key={th} onClick={() => setTheme(th)} className="shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition"
                  style={on ? { background: c, borderColor: c, color: '#050B1A' } : { borderColor: 'rgba(255,255,255,.15)', color: '#cbd5e1' }}>
                  {th}
                </button>
              );
            })}
          </div>
        </Reveal>

        <motion.div layout className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {list.map((p) => {
              const c = THEME_COLOR[p.theme];
              return (
                <motion.button
                  layout key={p.id} onClick={() => setOpen(p)}
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.25 }}
                  className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-left transition hover:-translate-y-1 hover:border-white/25 hover:bg-white/[0.07]"
                >
                  <span className="absolute inset-x-0 top-0 h-[3px] opacity-70 transition group-hover:opacity-100" style={{ background: c }} />
                  <span className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-0 blur-3xl transition group-hover:opacity-30" style={{ background: c }} />
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-xs font-bold">{p.id}</span>
                    <span className="truncate text-[11px] font-semibold uppercase tracking-wider" style={{ color: c }}>{p.theme}</span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold leading-snug">{p.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-400">{p.summary}</p>
                  <div className="mt-5 flex items-end justify-between gap-3">
                    <div className="flex flex-wrap gap-1.5">{p.depts.slice(0, 3).map((d) => <span key={d} className="rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-slate-300">{d}</span>)}</div>
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 transition group-hover:border-transparent group-hover:bg-white group-hover:text-ink">
                      <ArrowRight size={16} className="transition group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </motion.div>
        {list.length === 0 && <p className="py-16 text-center text-slate-400">No problem statement matches. Try another theme or department.</p>}
      </div>

      <AnimatePresence>{open && <Detail p={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </section>
  );
}
