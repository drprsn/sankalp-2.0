import { AnimatePresence, motion } from 'framer-motion';
import { BadgeCheck, Bed, Code2, Heart, Map, Plus, Presentation, Shield, Sparkles, Trophy, Users, Utensils, Wallet, Zap } from 'lucide-react';
import { useState } from 'react';
import { BRING_LIST, FACILITIES, RULE_GROUPS } from '../config/event';
import { Reveal, SectionHead } from '../components/ui';

const ICONS = { users: Users, presentation: Presentation, wallet: Wallet, code: Code2, map: Map, trophy: Trophy, shield: Shield, utensils: Utensils, zap: Zap, bed: Bed, sparkles: Sparkles, heart: Heart, badge: BadgeCheck } as const;
type IconKey = keyof typeof ICONS;

export function Rules() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="rules" className="section bg-gradient-to-b from-transparent via-navy-900/50 to-transparent">
      <div className="container-x">
        <SectionHead eyebrow="08 · Rules" title={<>Play fair. <span className="text-gradient">Build bold.</span></>} lead="Read these before you register. Breaking them can lead to disqualification." />

        <div className="mt-14 grid gap-4 lg:grid-cols-2">
          {RULE_GROUPS.map((g, i) => {
            const Icon = ICONS[g.icon as IconKey] ?? Shield;
            const isOpen = open === i;
            return (
              <Reveal key={g.title} delay={(i % 2) * 0.08} className={i === RULE_GROUPS.length - 1 && RULE_GROUPS.length % 2 ? 'lg:col-span-2' : ''}>
                <div className={`rounded-2xl border transition ${isOpen ? 'border-brand-cyan/40 bg-white/[0.06]' : 'border-white/10 bg-white/[0.03] hover:border-white/25'}`}>
                  <button onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen} className="flex w-full items-center gap-4 p-5 text-left">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-cyan/10 text-brand-cyan"><Icon size={20} /></span>
                    <span className="flex-1 font-display text-lg font-semibold">{g.title}</span>
                    <motion.span animate={{ rotate: isOpen ? 45 : 0 }} className="text-slate-400"><Plus size={20} /></motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }} className="overflow-hidden">
                        <ul className="space-y-2.5 px-5 pb-5 pl-[84px] text-sm leading-relaxed text-slate-300">
                          {g.points.map((p) => <li key={p} className="list-disc marker:text-brand-cyan">{p}</li>)}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function Facilities() {
  return (
    <section id="facilities" className="section">
      <div className="container-x">
        <SectionHead eyebrow="08 · On campus" title={<>We’ve got you <span className="text-gradient">covered</span></>} lead="Everything you need to stay focused for 24 hours." />
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FACILITIES.map((f, i) => {
            const Icon = ICONS[f.icon as IconKey] ?? Sparkles;
            return (
              <Reveal key={f.title} delay={i * 0.06}>
                <div className="card card-hover h-full">
                  <Icon className="text-brand-cyan" size={26} />
                  <h3 className="mt-4 font-display text-lg font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm text-slate-400">{f.text}</p>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal className="mt-10">
          <div className="rounded-3xl border border-amber-300/25 bg-amber-300/[0.05] p-6 sm:p-8">
            <p className="font-display text-xl font-semibold text-amber-200">🎒 What to bring</p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {BRING_LIST.map((b) => <li key={b} className="flex items-center gap-2 text-sm text-slate-200"><span className="h-1.5 w-1.5 rounded-full bg-amber-300" />{b}</li>)}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
