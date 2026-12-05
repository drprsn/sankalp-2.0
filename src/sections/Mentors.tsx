import { motion } from 'framer-motion';
import { ArrowUpRight, HelpCircle, Linkedin, Mail } from 'lucide-react';
import { EVENT, LINKS } from '../config/event';
import { JUDGES } from '../data/team';
import { Reveal, SectionHead, TiltCard } from '../components/ui';

const EDITIONS = [
  { year: '2025', name: 'SANKALP', text: 'The first edition of MVGR’s 24-hour hackathon.', href: LINKS.previousEdition },
  { year: '2027', name: 'SANKALP 2.0', text: 'All departments, screening by industry experts, in collaboration with HackerRank.', href: '#top', current: true },
];

export function Mentors() {
  return (
    <section id="judges" className="section">
      <div className="container-x">
        <SectionHead center eyebrow="Judges · Mentors · Partners" title={<>The people in <span className="text-gradient">your corner</span></>}
          lead="Industry experts screen Round 1 and mentor your team through four reviews on the event day." />

        <div className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {(JUDGES.length ? JUDGES : Array.from({ length: 4 }, () => null)).map((j, i) => (
            <Reveal key={i} delay={i * 0.06}>
              <TiltCard className="card card-hover h-full text-center">
                {j ? (
                  <>
                    <img src={j.photo} alt={j.name} className="mx-auto h-24 w-24 rounded-full border-2 border-white/20 object-cover" loading="lazy" />
                    <p className="mt-4 font-display font-semibold">{j.name}</p>
                    <p className="text-sm text-brand-cyan">{j.role}</p>
                    {j.dept && <p className="text-xs text-slate-400">{j.dept}</p>}
                    {j.linkedin && <a href={j.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${j.name} on LinkedIn`} className="mt-3 inline-grid h-8 w-8 place-items-center rounded-full border border-white/15 hover:bg-[#0A66C2]"><Linkedin size={14} /></a>}
                  </>
                ) : (
                  <>
                    <motion.span animate={{ rotate: [0, -8, 8, 0] }} transition={{ repeat: Infinity, duration: 3, delay: i * 0.4 }} className="mx-auto grid h-24 w-24 place-items-center rounded-full border-2 border-dashed border-white/20 bg-white/[0.03]">
                      <HelpCircle size={34} className="text-brand-cyan" />
                    </motion.span>
                    <p className="mt-4 font-display font-semibold">Industry expert</p>
                    <p className="text-sm text-slate-400">To be announced</p>
                  </>
                )}
              </TiltCard>
            </Reveal>
          ))}
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Reveal className="card">
            <p className="eyebrow">Partners</p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <span className="rounded-2xl border border-white/10 bg-white/5 px-6 py-4"><img src={EVENT.partner.logo} alt="HackerRank" className="h-7 w-auto" /></span>
            </div>
            <p className="mt-5 text-sm text-slate-400">Want to support student innovation at MVGR?</p>
            <a href={`mailto:${LINKS.email}?subject=Partnering with SANKALP 2.0`} className="btn-ghost mt-4"><Mail size={16} /> Become a partner</a>
          </Reveal>
          <Reveal delay={0.1} className="card">
            <p className="eyebrow">Through the years</p>
            <ol className="mt-5 space-y-4">
              {EDITIONS.map((e) => (
                <li key={e.year}>
                  <a href={e.href} target={e.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer"
                    className={`group flex items-center gap-5 rounded-2xl border p-4 transition hover:bg-white/[0.06] ${e.current ? 'border-brand-cyan/40 bg-brand-cyan/[0.06]' : 'border-white/10'}`}>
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
    </section>
  );
}
