import { motion, useScroll, useSpring } from 'framer-motion';
import { Check } from 'lucide-react';
import { useRef } from 'react';
import { KEY_DATES } from '../config/event';
import { Reveal, SectionHead } from '../components/ui';
import { fmtDay, sameDay, statusOf } from '../lib/time';

export function Timeline({ now }: { now: number }) {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 70%', 'end 60%'] });
  const line = useSpring(scrollYProgress, { stiffness: 90, damping: 25 });

  return (
    <section id="timeline" className="section">
      <div className="glow-orb right-0 top-40 h-80 w-80 bg-brand-blue/50" />
      <div className="container-x">
        <SectionHead eyebrow="02 · Key dates" title={<>Mark your <span className="text-gradient">calendar</span></>} lead="Every deadline from registration to certificates. Deadlines close at 11:59 PM IST on the date shown." />

        <ol ref={ref} className="relative mt-16 space-y-6 pl-10 sm:pl-14">
          <div className="absolute bottom-2 left-[15px] top-2 w-[2px] bg-white/10 sm:left-[23px]" aria-hidden />
          <motion.div style={{ scaleY: line }} className="absolute bottom-2 left-[15px] top-2 w-[2px] origin-top bg-gradient-to-b from-brand-cyan via-brand-sky to-brand-lime sm:left-[23px]" aria-hidden />
          {KEY_DATES.map((k, i) => {
            const s = statusOf(now, k.start, k.end);
            const when = sameDay(k.start, k.end) ? fmtDay(k.start) : `${fmtDay(k.start)} → ${fmtDay(k.end)}`;
            return (
              <Reveal key={k.title} delay={Math.min(i * 0.03, 0.2)} y={20}>
                <li className="relative">
                  <span className={`absolute -left-10 top-5 grid h-8 w-8 place-items-center rounded-full border-2 sm:-left-14 sm:h-12 sm:w-12 ${
                    s === 'done' ? 'border-brand-lime/60 bg-brand-lime/15 text-brand-lime' : s === 'live' ? 'border-brand-cyan bg-brand-yellow text-ink' : 'border-white/20 bg-navy-900 text-slate-400'
                  }`}>
                    {s === 'live' && <span className="absolute inset-0 animate-pulseRing rounded-full bg-brand-yellow" />}
                    {s === 'done' ? <Check size={16} /> : <span className="font-mono text-[11px] font-bold sm:text-xs">{String(i + 1).padStart(2, '0')}</span>}
                  </span>
                  <div className={`card card-hover flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between ${k.highlight ? 'border-brand-cyan/30 bg-brand-cyan/[0.06]' : ''} ${s === 'done' ? 'opacity-60' : ''}`}>
                    <div>
                      <p className="font-display text-lg font-semibold sm:text-xl">{k.title}</p>
                      {k.detail && <p className="mt-1 text-sm text-slate-400">{k.detail}</p>}
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="font-mono text-sm text-slate-200">{when}</span>
                      {s === 'live' && <span className="rounded-full bg-brand-yellow px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-ink">Now</span>}
                      {s === 'done' && <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-slate-300">Done</span>}
                    </div>
                  </div>
                </li>
              </Reveal>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
