import { head, sec } from '../lib/texts';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowRight, Check, ChevronLeft, ChevronRight, Copy, FileDown, Lock, Search, Unlock, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { EVENT, LINKS } from '../config/event';
import { DAY_PER_TRACK, DAY_PROBLEMS, SCREENING_PROBLEMS, TRACKS, type Problem } from '../data/problems';
import { Reveal, SectionHead } from '../components/ui';
import { fmtDay, splitDuration, t } from '../lib/time';

const colorOf = (p: Problem) => TRACKS.find((x) => x.name === p.track)?.color ?? '#FDE68A';

function Detail({ p, onClose, eventDay }: { p: Problem; onClose: () => void; eventDay?: boolean }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', k); };
  }, [onClose]);
  const color = colorOf(p);
  return (
    <motion.div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" aria-labelledby="ps-title"
        className="relative max-h-[88svh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-white/10 bg-navy-900 p-6 sm:rounded-3xl sm:p-8"
        initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} transition={{ type: 'spring', damping: 26, stiffness: 260 }}
        onClick={(e) => e.stopPropagation()}>
        <div className="absolute inset-x-0 top-0 h-1 rounded-t-3xl" style={{ background: color }} />
        <button onClick={onClose} aria-label="Close" className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full border border-white/15 hover:bg-white/10"><X size={18} /></button>
        <div className="flex flex-wrap items-center gap-2 pr-12">
          <span className="rounded-lg bg-brand-yellow px-2.5 py-1 font-mono text-sm font-bold text-ink">{p.id}</span>
          <span className="chip" style={{ borderColor: color, background: color, color: '#0B1D30' }}>{p.track} track</span>
          <span className="chip">{p.theme}</span>
        </div>
        <h3 id="ps-title" className="mt-4 font-display text-2xl font-bold leading-tight sm:text-3xl">{p.title}</h3>
        <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-slate-400">The problem</p>
        <p className="mt-1.5 leading-relaxed text-slate-200">{p.problem}</p>
        <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-slate-400">{p.id.startsWith('SK-') ? 'What your presentation should explain (no coding needed in Round 1)' : 'What a good solution could include'}</p>
        <ul className="mt-2 space-y-2">{p.expected.map((e) => <li key={e} className="flex gap-3 text-slate-200"><Check size={18} className="mt-0.5 shrink-0" style={{ color }} />{e}</li>)}</ul>
        <div className="mt-8 flex flex-wrap gap-3 border-t border-white/10 pt-6">
          <button onClick={() => { navigator.clipboard?.writeText(`${p.id} — ${p.title}`); setCopied(true); setTimeout(() => setCopied(false), 1800); }} className="btn-primary">
            {copied ? <><Check size={16} /> Copied</> : <><Copy size={16} /> {eventDay ? 'Copy ID' : 'Copy ID for your PPT'}</>}
          </button>
          <button onClick={onClose} className="btn-ghost">Back to list</button>
        </div>
        <p className="mt-4 text-xs text-slate-500">Any team from any department can choose a problem statement from any track.</p>
      </motion.div>
    </motion.div>
  );
}

function Card({ p, onOpen }: { p: Problem; onOpen: () => void }) {
  const c = colorOf(p);
  return (
    <motion.button layout onClick={onOpen}
      initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.25 }}
      className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-left transition hover:-translate-y-1 hover:border-white/25 hover:bg-white/[0.07]">
      <span className="absolute inset-x-0 top-0 h-[5px] opacity-100 transition group-hover:opacity-100" style={{ background: c }} />
      <span className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-0 blur-3xl transition group-hover:opacity-30" style={{ background: c }} />
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-xs font-bold">{p.id}</span>
        <span className="truncate text-[11px] font-semibold uppercase tracking-wider" style={{ color: '#0B1D30' }}>{p.track}</span>
      </div>
      <h3 className="mt-4 font-display text-lg font-semibold leading-snug">{p.title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-400">{p.summary}</p>
      <div className="mt-5 flex items-end justify-between gap-3">
        <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-[11px] text-slate-300">{p.theme}</span>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 transition group-hover:border-transparent group-hover:bg-ink group-hover:text-snow"><ArrowRight size={16} /></span>
      </div>
    </motion.button>
  );
}

function EventDay({ now, onOpen }: { now: number; onOpen: (p: Problem) => void }) {
  const revealed = now >= t(EVENT.dayRevealAt) && DAY_PROBLEMS.length > 0;
  const d = splitDuration(t(EVENT.dayRevealAt) - now);
  return (
    <Reveal className="mt-20">
      <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-navy-800 via-navy-900 to-navy-800 p-6 sm:p-10">
        <div className="grid-bg absolute inset-0 opacity-50" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow flex items-center gap-2">{revealed ? <Unlock size={14} /> : <Lock size={14} />} Round 2 · Event-day problem statements</p>
            <h3 className="mt-3 font-display text-3xl font-bold sm:text-4xl">{revealed ? 'Revealed! Pick one — no changes after this.' : 'The real challenge is still locked'}</h3>
            <p className="mt-3 text-slate-300">
              Original problem statements are released only on <b className="text-white">{fmtDay(EVENT.dayRevealAt)} at 1:40 PM</b>, at the briefing.
              Every department gets the <b className="text-white">same number ({DAY_PER_TRACK} each, {DAY_PER_TRACK * TRACKS.length} in total)</b>. Your Round 1 problem is not reused.
            </p>
          </div>
          {!revealed && now < t(EVENT.dayRevealAt) && (
            <div className="flex gap-2 font-mono">
              {[['days', d.days], ['hrs', d.hours], ['min', d.minutes], ['sec', d.seconds]].map(([l, v]) => (
                <span key={l as string} className="min-w-[64px] rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-center">
                  <span className="block text-2xl font-bold">{String(v).padStart(2, '0')}</span><span className="text-[10px] uppercase text-slate-400">{l}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="relative mt-8 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
          {revealed
            ? DAY_PROBLEMS.map((p) => (
                <button key={p.id} onClick={() => onOpen(p)} className="rounded-2xl border bg-white/[0.05] p-4 text-left transition hover:-translate-y-1 hover:bg-white/10" style={{ borderColor: colorOf(p) + '66' }}>
                  <span className="font-mono text-[11px] font-bold" style={{ color: '#0B1D30' }}>{p.id}</span>
                  <p className="mt-2 line-clamp-3 text-sm font-semibold">{p.title}</p>
                </button>
              ))
            : TRACKS.map((tr, i) => (
                <div key={tr.name} className="space-y-3">
                  {Array.from({ length: DAY_PER_TRACK }, (_, k) => (
                    <motion.div key={k} initial={{ rotateY: 90, opacity: 0 }} whileInView={{ rotateY: 0, opacity: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.06 + k * 0.03, duration: 0.5 }}
                      className="group relative flex h-24 flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-white/15 bg-white/[0.03]">
                      <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 to-transparent transition duration-700 group-hover:translate-x-full" />
                      <Lock size={18} />
                      <span className="mt-2 font-mono text-[11px] font-bold">D-{tr.code}-0{k + 1}</span>
                      <span className="text-[10px] text-slate-500">{tr.name}</span>
                    </motion.div>
                  ))}
                </div>
              ))}
        </div>
      </div>
    </Reveal>
  );
}

export function Problems({ now }: { now: number }) {
  const [track, setTrack] = useState<number>(-1); // -1 = all tracks
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<{ p: Problem; day?: boolean } | null>(null);
  const current = track >= 0 ? TRACKS[track] : null;
  const step = (d: number) => setTrack((v) => (v < 0 ? (d > 0 ? 0 : TRACKS.length - 1) : (v + d + TRACKS.length) % TRACKS.length));

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return SCREENING_PROBLEMS.filter((p) => (!current || p.track === current.name) && (!s || `${p.id} ${p.title} ${p.summary} ${p.theme} ${p.track}`.toLowerCase().includes(s)));
  }, [current, q]);
  const perTrack = SCREENING_PROBLEMS.length / TRACKS.length;

  return (
    <section id="problems" className="section">
      <div className="glow-orb -left-32 top-32 h-80 w-80 bg-brand-cyan/30" />
      <div className="container-x relative">
        <SectionHead {...head('problems')} />

        <Reveal className="mt-10 grid gap-3 md:grid-cols-3">
          {[
            { n: '1', h: 'Round 1 · pick from this list', p: `Choose any one of the ${SCREENING_PROBLEMS.length} screening problem statements. No coding — present how your department’s knowledge and technology solve it, with its ID on slide 2.` },
            { n: '2', h: `Same count for every department`, p: `${perTrack} problem statements per track × ${TRACKS.length} tracks. Any team can choose from any track.` },
            { n: '3', h: 'Event day · new problems', p: 'Original problem statements are revealed on 8 Jan at 1:40 PM. Each team picks one and builds it in 24 hours.' },
          ].map((x) => (
            <div key={x.n} className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-cyan/15 font-mono text-sm font-bold text-brand-cyan">{x.n}</span>
              <div><p className="font-semibold">{x.h}</p><p className="mt-1 text-sm text-slate-400">{x.p}</p></div>
            </div>
          ))}
        </Reveal>

        <ProblemsNote />

        <Reveal className="mt-10">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => step(-1)} aria-label="Previous track" className="grid h-11 w-11 place-items-center rounded-full border border-white/15 hover:bg-white/10"><ChevronLeft size={18} /></button>
              <div className="min-w-0">
                <p className="font-mono text-xs text-slate-400">{current ? `Track ${track + 1} / ${TRACKS.length}` : `All ${TRACKS.length} tracks`}</p>
                <p className="truncate font-display text-xl font-semibold" style={{ color: current?.color }}>{current ? current.full : 'Every department'}</p>
              </div>
              <button onClick={() => step(1)} aria-label="Next track" className="grid h-11 w-11 place-items-center rounded-full border border-white/15 hover:bg-white/10"><ChevronRight size={18} /></button>
            </div>
            <div className="flex flex-wrap gap-3">
              <label className="relative min-w-0 flex-1 lg:w-72 lg:flex-none">
                <span className="sr-only">Search problem statements</span>
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ID or keyword…" className="w-full rounded-full border border-white/15 bg-white/5 py-3 pl-12 pr-4 text-sm placeholder:text-slate-500 focus:border-brand-cyan/60 focus:outline-none" />
              </label>
              {LINKS.problemStatements && <a href={LINKS.problemStatements} target="_blank" rel="noopener noreferrer" className="btn-ghost"><FileDown size={16} /> PDF</a>}
            </div>
          </div>
          <div className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
            <button onClick={() => setTrack(-1)} className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${track < 0 ? 'border-white bg-ink text-snow' : 'border-white/15 text-slate-300'}`}>All · {SCREENING_PROBLEMS.length}</button>
            {TRACKS.map((tr, i) => {
              const on = track === i;
              return (
                <button key={tr.name} onClick={() => setTrack(i)} className="shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition"
                  style={on ? { background: tr.color, borderColor: tr.color, color: '#0B1D30' } : { borderColor: tr.color, background: '#fff', color: '#0B1D30' }}>
                  {tr.name} · {SCREENING_PROBLEMS.filter((p) => p.track === tr.name).length}
                </button>
              );
            })}
          </div>
        </Reveal>

        <motion.div layout className={`mt-8 grid gap-4 ${current ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-4'}`}>
          <AnimatePresence mode="popLayout">
            {list.map((p) => <Card key={p.id} p={p} onOpen={() => setOpen({ p })} />)}
          </AnimatePresence>
        </motion.div>
        {list.length === 0 && <p className="py-16 text-center text-slate-400">No problem statement matches “{q}”.</p>}

        <EventDay now={now} onOpen={(p) => setOpen({ p, day: true })} />
      </div>

      <AnimatePresence>{open && <Detail p={open.p} eventDay={open.day} onClose={() => setOpen(null)} />}</AnimatePresence>
    </section>
  );
}

/** Highlighted note above the track tabs. Text: Admin → Content → Section headings & texts → "Problem statements · highlighted note". */
function ProblemsNote() {
  const n = sec('problemsNote');
  const points = (n.lead || '').split('\n').map((x) => x.trim()).filter(Boolean);
  if (!n.title && !points.length) return null;
  return (
    <Reveal className="mt-8">
      <div className="rounded-2xl border-2 border-ink bg-brand-yellow p-5 text-ink shadow-[5px_5px_0_#0B1D30] sm:p-6" role="note">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-head font-bold uppercase tracking-wide">
            <span className="grid h-9 w-9 place-items-center rounded-xl border-2 border-ink bg-snow"><AlertTriangle size={18} /></span>
            {n.title}
          </p>
          {LINKS.pptTemplate && <a href={LINKS.pptTemplate} download className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-snow px-4 py-2 text-sm font-semibold shadow-[3px_3px_0_#0B1D30] transition hover:-translate-y-0.5"><FileDown size={16} /> Download the official PPT template</a>}
        </div>
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {points.map((p, i) => (
            <li key={i} className="flex items-start gap-3 rounded-xl border-2 border-ink bg-snow/80 p-3 text-sm font-medium">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink font-mono text-xs font-bold text-brand-yellow">{i + 1}</span>
              <span>{p}</span>
            </li>
          ))}
        </ul>
      </div>
    </Reveal>
  );
}
