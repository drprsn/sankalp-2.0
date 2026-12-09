import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, CalendarPlus, ChevronDown, Clock, MapPin, Megaphone, Users } from 'lucide-react';
import { useRef } from 'react';
import { EVENT, LINKS } from '../config/event';
import { NetworkCanvas } from '../components/NetworkCanvas';
import { Clouds, CodeBlock, Coin, Hills } from '../components/Pixel';
import { RegisterButton } from '../components/RegisterButton';
import { UPDATES } from '../data/updates';
import { phaseOf } from '../lib/phase';
import { icsFor, inr, splitDuration, t } from '../lib/time';

const WORD = 'SANKALP';

function downloadIcs() {
  const ics = icsFor(
    'SANKALP 2.0 — 24-hour hackathon (MVGR)',
    EVENT.start,
    EVENT.end,
    'MVGR College of Engineering\\, Vizianagaram',
    `Reporting 11:00 AM on Fri 8 Jan. Hour 0 at 2:00 PM. Code freeze Sat 9 Jan 2:00 PM. Carry laptop\\, charger\\, college ID and consent letter. ${LINKS.email}`,
  );
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: 'sankalp-2-0.ics' });
  a.click();
  URL.revokeObjectURL(url);
}

function BadgeLogo({ size }: { size: string }) {
  return (
    <div className="relative animate-float">
      <div className="absolute -inset-3 rounded-3xl bg-brand-cyan/25 blur-2xl" />
      <div className={`relative rounded-2xl bg-white p-3 shadow-2xl shadow-brand-blue/40 ${size}`}>
        <img src={EVENT.logo} alt="SANKALP 2.0 Hackathon 2027 — organised by MVGR" className="h-auto w-full" width={900} height={559} />
      </div>
    </div>
  );
}

function Digit({ value, label }: { value: number; label: string }) {
  const v = String(value).padStart(2, '0');
  return (
    <div className="flex flex-col items-center">
      <div className="relative grid h-16 w-16 place-items-center overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06] font-display text-3xl font-bold tabular-nums sm:h-20 sm:w-20 sm:text-4xl">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={v} initial={{ y: '-100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '100%', opacity: 0 }} transition={{ duration: 0.35, ease: 'easeOut' }}>
            {v}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className="mt-2 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">{label}</span>
    </div>
  );
}

export function Hero({ now }: { now: number }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 160]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const p = phaseOf(now);
  const d = p.target ? splitDuration(p.target - now) : null;
  const live = p.tone === 'live';
  const latest = UPDATES.find((u) => t(u.date) <= now);

  return (
    <section id="top" ref={ref} className="relative flex min-h-[100svh] items-center overflow-hidden pb-20 pt-28">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#12306b_0%,#050B1A_60%)]" />
      <div className="grid-bg absolute inset-0" />
      <NetworkCanvas className="absolute inset-0 h-full w-full" />
      <Clouds />
      <Hills />
      <CodeBlock id="h-b1" className="left-[6%] top-[18%] hidden md:block" />
      <CodeBlock id="h-b2" className="left-[calc(6%+40px)] top-[18%] hidden md:block" />
      <Coin id="h-c1" className="left-[8%] top-[11%] hidden md:block" />
      <Coin id="h-c2" className="right-[4%] top-[30%]" />
      <Coin id="h-c3" className="bottom-24 left-[46%]" />
      <div className="glow-orb -left-40 top-10 h-[28rem] w-[28rem] bg-brand-blue" />
      <div className="glow-orb -right-40 bottom-0 h-[26rem] w-[26rem] bg-brand-cyan/70" />

      <motion.div style={{ y, opacity: fade }} className="container-x relative z-10">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <motion.div initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7 }} className="mb-6 lg:hidden">
              <BadgeLogo size="w-60" />
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="flex flex-wrap items-center gap-3">
              <span className="chip">
                <span className="relative flex h-2 w-2">
                  <span className={`absolute inline-flex h-full w-full animate-pulseRing rounded-full ${live ? 'bg-brand-red' : 'bg-brand-lime'}`} />
                  <span className={`relative inline-flex h-2 w-2 rounded-full ${live ? 'bg-brand-red' : 'bg-brand-lime'}`} />
                </span>
                {p.label}
              </span>
              <span className="chip">
                {EVENT.partner.label}
                <img src={EVENT.partner.logo} alt="HackerRank" className="h-3.5 w-auto" />
              </span>
            </motion.div>
            {latest && (
              <motion.a href={latest.link?.href ?? '#results'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
                className="group mt-3 inline-flex max-w-full items-center gap-2 rounded-full border border-brand-cyan/30 bg-brand-cyan/[0.08] py-1.5 pl-3 pr-4 text-xs text-slate-200 transition hover:border-brand-cyan/60">
                <Megaphone size={14} className="shrink-0 text-brand-cyan" />
                <span className="truncate">{latest.title}</span>
                <ArrowRight size={14} className="shrink-0 transition group-hover:translate-x-0.5" />
              </motion.a>
            )}

            <h1 className="mt-7 font-display font-bold leading-[0.9] tracking-tight">
              <span className="sr-only">SANKALP 2.0</span>
              <span aria-hidden className="flex flex-wrap items-end gap-x-4">
                <span className="flex text-[17vw] sm:text-[12vw] lg:text-[8.5rem]">
                  {WORD.split('').map((c, i) => (
                    <motion.span key={i} initial={{ opacity: 0, y: 60, rotateX: -80 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ delay: 0.15 + i * 0.06, duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="inline-block">
                      {c}
                    </motion.span>
                  ))}
                </span>
                <motion.span initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.7, type: 'spring', stiffness: 200 }} className="text-gradient animate-shine pb-2 text-[12vw] sm:text-[8vw] lg:text-[5.5rem]">
                  2.0
                </motion.span>
              </span>
            </h1>

            <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="mt-6 max-w-xl text-lg text-slate-300 sm:text-xl">
              {EVENT.heroLead}
            </motion.p>

            <motion.ul initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.05 }} className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-300">
              <li className="flex items-center gap-2"><Clock size={16} className="text-brand-cyan" /> Fri 8 Jan, 2 PM → Sat 9 Jan, 2 PM</li>
              <li className="flex items-center gap-2"><MapPin size={16} className="text-brand-cyan" /> MVGR, Vizianagaram</li>
              <li className="flex items-center gap-2"><Users size={16} className="text-brand-cyan" /> Teams of 2–4</li>
            </motion.ul>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }} className="mt-9 flex flex-wrap gap-3">
              <RegisterButton now={now} />
              <button onClick={downloadIcs} className="btn-ghost"><CalendarPlus size={16} /> Add to calendar</button>
              <span className="hidden self-center font-pixel text-[10px] text-amber-200 sm:inline animate-blink">▶ PRESS START</span>
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.8 }} className="relative">
            <div className="relative z-10 mx-auto -mb-16 hidden w-max lg:block"><BadgeLogo size="w-72" /></div>
            <div className="relative">
            <div className="absolute -inset-px rounded-[2rem] bg-gradient-to-br from-brand-cyan/50 via-transparent to-brand-blue/50" />
            <div className="relative rounded-[2rem] border border-white/10 bg-navy-900/80 p-6 backdrop-blur-xl sm:p-8 lg:pt-20">
              <div className="flex items-center justify-between">
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-slate-400">{p.targetLabel}</p>
                <span className="font-mono text-xs text-slate-500">IST</span>
              </div>
              {d ? (
                <div className="mt-5 flex justify-between gap-2" aria-live="polite">
                  <Digit value={d.days} label="Days" />
                  <Digit value={d.hours} label="Hrs" />
                  <Digit value={d.minutes} label="Min" />
                  <Digit value={d.seconds} label="Sec" />
                </div>
              ) : (
                <p className="mt-6 font-display text-2xl font-semibold">See you at SANKALP 3.0 ✨</p>
              )}
              <div className="mt-7 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-white/[0.03] text-center">
                <div className="p-3"><p className="font-display text-xl font-bold text-brand-cyan">{inr(EVENT.prizePool)}*</p><p className="text-[11px] text-slate-400">Prize pool</p></div>
                <div className="p-3"><p className="font-display text-xl font-bold">Free</p><p className="text-[11px] text-slate-400">Round 1 entry</p></div>
                <div className="p-3"><p className="font-display text-xl font-bold">24 h</p><p className="text-[11px] text-slate-400">Non-stop</p></div>
              </div>
              <div className="mt-5">
                <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-brand-cyan to-brand-lime transition-all duration-1000" style={{ width: `${p.progress * 100}%` }} /></div>
                <p className="mt-2 text-center text-xs text-slate-400">Now: <span className="font-semibold text-white">{p.label}</span></p>
              </div>
            </div>
            </div>
          </motion.div>
        </div>
      </motion.div>

      <a href="#about" aria-label="Scroll to about" className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 animate-float text-slate-400 hover:text-white">
        <ChevronDown />
      </a>
    </section>
  );
}
