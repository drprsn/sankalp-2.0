import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Building2, Compass, Gavel, HelpCircle, Linkedin, Mail, MapPin, Timer, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { LINKS } from '../config/event';
import { JUDGES, MENTORS, PARTNERS, type Member } from '../data/team';
import { Reveal, SectionHead, TiltCard } from '../components/ui';

const EDITIONS = [
  { year: '2025', name: 'SANKALP', text: 'The first edition of MVGR’s 24-hour hackathon.', href: LINKS.previousEdition },
  { year: '2027', name: 'SANKALP 2.0', text: 'All departments, screening by industry experts, in collaboration with HackerRank.', href: '#top', current: true },
];
const GLYPHS = '01<>/{}[]#$%&*+=?ABCDEFGHJKLMNPQRSTUVWXYZ';

/** Text that "decrypts": random glyphs settle into the real letters from left to right. */
function Decrypt({ text, delay = 0 }: { text: string; delay?: number }) {
  const [out, setOut] = useState('');
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setOut(text); return; }
    let frame = 0; let id = 0;
    const start = window.setTimeout(() => {
      id = window.setInterval(() => {
        frame++;
        const fixed = Math.floor(frame / 2);
        setOut(text.split('').map((ch, i) => (i < fixed || ch === ' ' ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join(''));
        if (fixed >= text.length) clearInterval(id);
      }, 28);
    }, delay);
    return () => { clearTimeout(start); clearInterval(id); };
  }, [text, delay]);
  return <span>{out}</span>;
}

function Expert({ m, kind, onClose }: { m: Member; kind: 'judge' | 'mentor'; onClose: () => void }) {
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', k); };
  }, [onClose]);
  return (
    <motion.div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" aria-label={m.name} onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl overflow-hidden rounded-3xl border border-brand-lime/30 bg-[#141414] shadow-2xl"
        initial={{ scaleY: 0.02, opacity: 0 }} animate={{ scaleY: 1, opacity: 1 }} exit={{ scaleY: 0.02, opacity: 0 }} transition={{ duration: 0.35, ease: 'easeOut' }}>
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2 font-mono text-[11px] text-slate-500">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400" /><span className="h-2.5 w-2.5 rounded-full bg-amber-300" /><span className="h-2.5 w-2.5 rounded-full bg-brand-lime" />
          <span className="ml-2">sankalp://{kind}s/{m.name.toLowerCase().replace(/\s+/g, '-')}</span>
          <button onClick={onClose} aria-label="Close" className="ml-auto grid h-8 w-8 place-items-center rounded-full border border-white/15 text-slate-300 hover:bg-white/10"><X size={14} /></button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.25fr]">
          <div className="relative aspect-square overflow-hidden bg-navy-800 sm:aspect-auto sm:min-h-[360px]">
            {m.photo && <motion.img src={m.photo} alt={m.name} className="absolute inset-0 h-full w-full object-cover object-top" initial={{ filter: 'grayscale(1) contrast(1.4)', scale: 1.08 }} animate={{ filter: 'grayscale(0) contrast(1)', scale: 1 }} transition={{ duration: 1.1 }} />}
            <motion.div className="pointer-events-none absolute inset-x-0 h-16 bg-gradient-to-b from-transparent via-brand-lime/30 to-transparent" initial={{ top: '-20%' }} animate={{ top: '110%' }} transition={{ duration: 1.1, ease: 'easeInOut' }} />
          </div>
          <div className="p-6 font-mono sm:p-8">
            <p className="text-[11px] text-brand-lime"><Decrypt text={kind === 'judge' ? '> ACCESS GRANTED · JUDGE' : '> ACCESS GRANTED · MENTOR'} /></p>
            <h3 className="mt-3 font-display text-2xl font-bold leading-tight text-white sm:text-3xl"><Decrypt text={m.name} delay={250} /></h3>
            <div className="mt-5 space-y-2.5 text-sm text-slate-300">
              <p className="flex items-start gap-2"><Building2 size={15} className="mt-0.5 shrink-0 text-brand-cyan" /><Decrypt text={`${m.role}${m.dept ? ' · ' + m.dept : ''}`} delay={600} /></p>
              {m.location && <p className="flex items-start gap-2"><MapPin size={15} className="mt-0.5 shrink-0 text-brand-cyan" /><Decrypt text={m.location} delay={1100} /></p>}
              {m.rounds && <p className="flex items-start gap-2"><Timer size={15} className="mt-0.5 shrink-0 text-brand-cyan" /><Decrypt text={m.rounds} delay={1300} /></p>}
              {m.bio && <p className="pt-2 font-sans leading-relaxed text-slate-400"><Decrypt text={m.bio} delay={1400} /></p>}
            </div>
            {m.linkedin && <motion.a initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 }} href={m.linkedin} target="_blank" rel="noopener noreferrer" className="btn mt-8 !bg-[#0A66C2] !px-4 !py-2 font-sans text-xs text-white"><Linkedin size={14} /> View LinkedIn profile</motion.a>}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function PersonCard({ m, i, kind, onOpen }: { m: Member | null; i: number; kind: 'judge' | 'mentor'; onOpen: (m: Member) => void }) {
  return (
    <Reveal delay={i * 0.06}>
      <TiltCard className="h-full">
        {m ? (
          <button onClick={() => onOpen(m)} className="group card card-hover h-full w-full text-center" aria-label={`Open profile of ${m.name}`}>
            <span className="relative mx-auto block h-28 w-28">
              <span className={`absolute -inset-1 rounded-2xl opacity-50 blur-sm transition group-hover:opacity-100 ${kind === 'judge' ? 'bg-brand-cyan' : 'bg-brand-sky'}`} />
              {m.photo ? <img src={m.photo} alt={m.name} className="relative h-full w-full rounded-2xl border-2 border-white/20 object-cover object-top" loading="lazy" />
                : <span className="relative grid h-full w-full place-items-center rounded-2xl border-2 border-white/20 bg-navy-800 font-display text-3xl font-bold text-brand-cyan">{m.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>}
            </span>
            <p className="mt-4 font-display font-semibold">{m.name}</p>
            <p className="text-sm text-brand-cyan">{m.role}</p>
            {m.dept && <p className="text-xs text-slate-400">{m.dept}</p>}
            {m.rounds && <p className="mt-2 inline-block rounded-full border border-white/15 px-2.5 py-0.5 text-[10px] text-slate-300">{m.rounds}</p>}
            <p className="mt-2 font-mono text-[10px] text-brand-lime opacity-0 transition group-hover:opacity-100">&gt; open profile_</p>
          </button>
        ) : (
          <div className="card h-full text-center">
            <motion.span animate={{ rotate: [0, -8, 8, 0] }} transition={{ repeat: Infinity, duration: 3, delay: i * 0.4 }} className="mx-auto grid h-24 w-24 place-items-center rounded-full border-2 border-dashed border-white/20 bg-white/[0.03]"><HelpCircle size={34} className="text-brand-cyan" /></motion.span>
            <p className="mt-4 font-display font-semibold">{kind === 'judge' ? 'Judge' : 'Mentor'}</p>
            <p className="text-sm text-slate-400">To be announced</p>
          </div>
        )}
      </TiltCard>
    </Reveal>
  );
}

function Block({ kind, title, text, list, onOpen }: { kind: 'judge' | 'mentor'; title: string; text: string; list: Member[]; onOpen: (m: Member, k: 'judge' | 'mentor') => void }) {
  const Icon = kind === 'judge' ? Gavel : Compass;
  const items: (Member | null)[] = list.length ? list : Array.from({ length: 4 }, () => null);
  return (
    <div className="mt-14">
      <Reveal className={`flex flex-col gap-4 rounded-3xl p-6 text-ink sm:flex-row sm:items-center ${kind === 'judge' ? 'bg-brand-cyan' : 'bg-brand-sky'}`}>
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-ink text-brand-cream"><Icon size={22} /></span>
        <div>
          <h3 className="font-display text-2xl font-bold">{title}</h3>
          <p className="mt-1 text-sm text-ink/75">{text}</p>
        </div>
      </Reveal>
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map((m, i) => <PersonCard key={i} m={m} i={i} kind={kind} onOpen={(x) => onOpen(x, kind)} />)}
      </div>
    </div>
  );
}

export function Mentors() {
  const [open, setOpen] = useState<{ m: Member; k: 'judge' | 'mentor' } | null>(null);
  const show = (m: Member, k: 'judge' | 'mentor') => setOpen({ m, k });
  return (
    <section id="experts" className="section">
      <div className="container-x">
        <SectionHead center eyebrow="Judges · Mentors · Partners" title={<>The people in <span className="text-gradient">your corner</span></>}
          lead="Judges evaluate your work. Mentors help you build it. Tap a person to know more." />

        <Block kind="judge" title="Judges" list={JUDGES} onOpen={show}
          text="Evaluate the Round 1 presentations (online screening) and the final jury round on 9 January. Judges award the marks." />
        <Block kind="mentor" title="Mentors" list={MENTORS} onOpen={show}
          text="Available throughout the 24 hours to guide teams, answer questions and help you get unstuck. Mentors do not award marks." />

        <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Reveal className="card">
            <p className="eyebrow">Partners</p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              {PARTNERS.map((p) => {
                const inner = <>{p.logo ? <img src={p.logo} alt={p.name} className="h-7 w-auto" /> : <span className="font-display font-semibold">{p.name}</span>}{p.note && <span className="mt-2 block text-[11px] text-slate-400">{p.note}</span>}</>;
                return p.href ? <a key={p.name} href={p.href} target="_blank" rel="noopener noreferrer" className="rounded-2xl border border-white/10 bg-white/5 px-6 py-4 transition hover:bg-white/10">{inner}</a>
                  : <span key={p.name} className="rounded-2xl border border-white/10 bg-white/5 px-6 py-4">{inner}</span>;
              })}
            </div>
            <p className="mt-5 text-sm text-slate-400">Would your organisation like to support student innovation at MVGRCE(A)?</p>
            <a href={`mailto:${LINKS.email}?subject=Partnering with SANKALP 2.0`} className="btn-ghost mt-4"><Mail size={16} /> Contact the organisers</a>
          </Reveal>
          <Reveal delay={0.1} className="card">
            <p className="eyebrow">Through the years</p>
            <ol className="mt-5 space-y-4">
              {EDITIONS.map((e) => (
                <li key={e.year}>
                  <a href={e.href} target={e.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className={`group flex items-center gap-5 rounded-2xl border p-4 transition hover:bg-white/[0.06] ${e.current ? 'border-brand-cyan/40 bg-brand-cyan/[0.06]' : 'border-white/10'}`}>
                    <span className="font-display text-3xl font-bold text-brand-cyan">{e.year}</span>
                    <span className="flex-1"><span className="block font-semibold">{e.name}</span><span className="block text-sm text-slate-400">{e.text}</span></span>
                    <ArrowUpRight size={18} className="text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
                  </a>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </div>
      <AnimatePresence>{open && <Expert m={open.m} kind={open.k} onClose={() => setOpen(null)} />}</AnimatePresence>
    </section>
  );
}
