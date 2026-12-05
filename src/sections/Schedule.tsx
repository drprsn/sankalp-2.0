import { AnimatePresence, motion } from 'framer-motion';
import { Coffee, Flag, Mic, Search, Settings2 } from 'lucide-react';
import { useState } from 'react';
import { EVENT, SCHEDULE, type Slot } from '../config/event';
import { Reveal, SectionHead } from '../components/ui';
import { statusOf, t } from '../lib/time';

const ICON: Record<NonNullable<Slot['type']>, typeof Coffee> = { food: Coffee, review: Search, milestone: Flag, ceremony: Mic, logistics: Settings2 };
const COLOR: Record<NonNullable<Slot['type']>, string> = {
  food: 'text-amber-300 bg-amber-300/10',
  review: 'text-brand-cyan bg-brand-cyan/10',
  milestone: 'text-brand-lime bg-brand-lime/10',
  ceremony: 'text-pink-300 bg-pink-300/10',
  logistics: 'text-slate-300 bg-white/10',
};

export function Schedule({ now }: { now: number }) {
  const [tab, setTab] = useState(now >= t('2027-01-09T00:00:00+05:30') ? 1 : 0);
  const day = SCHEDULE[tab];
  const elapsed = Math.min(1, Math.max(0, (now - t(EVENT.start)) / (t(EVENT.end) - t(EVENT.start))));

  return (
    <section id="schedule" className="section">
      <div className="container-x">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHead eyebrow="04 · Event schedule" title={<>24 hours, <span className="text-gradient">hour by hour</span></>} lead="Start and code-freeze times are fixed. Other timings are planned and may shift slightly on the day." />
          <Reveal className="flex rounded-full border border-white/10 bg-white/5 p-1" >
            {SCHEDULE.map((d, i) => (
              <button key={d.day} onClick={() => setTab(i)} className={`relative rounded-full px-5 py-2.5 text-sm font-semibold transition ${tab === i ? 'text-ink' : 'text-slate-300 hover:text-white'}`}>
                {tab === i && <motion.span layoutId="day-pill" className="absolute inset-0 rounded-full bg-gradient-to-r from-brand-cyan to-brand-blue" />}
                <span className="relative">{d.day} · {i === 0 ? 'Fri 8' : 'Sat 9'}</span>
              </button>
            ))}
          </Reveal>
        </div>

        <Reveal className="mt-10">
          <div className="flex items-center justify-between font-mono text-xs text-slate-400"><span>Hour 0 · Fri 2:00 PM</span><span>Hour 24 · Sat 2:00 PM</span></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
            <motion.div className="h-full rounded-full bg-gradient-to-r from-brand-cyan via-brand-blue to-brand-lime" initial={{ width: 0 }} whileInView={{ width: `${elapsed * 100}%` }} viewport={{ once: true }} transition={{ duration: 1.2 }} />
          </div>
          <p className="mt-2 text-right font-mono text-xs text-slate-500">{elapsed === 0 ? 'Not started' : elapsed === 1 ? 'Completed' : `${Math.floor(elapsed * 24)} h elapsed`}</p>
        </Reveal>

        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.35 }} className="mt-8">
            <p className="mb-4 font-display text-lg text-slate-300">{day.date}</p>
            <ul className="grid gap-3">
              {day.slots.map((s) => {
                const st = statusOf(now, s.start, s.end);
                const type = s.type ?? 'logistics';
                const Icon = ICON[type];
                return (
                  <li key={s.start} className={`group flex items-center gap-4 rounded-2xl border p-4 transition sm:gap-6 sm:p-5 ${
                    st === 'live' ? 'border-brand-cyan bg-brand-cyan/10 shadow-[0_0_40px_-10px_rgba(56,225,255,0.6)]' : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
                  } ${st === 'done' ? 'opacity-50' : ''}`}>
                    <span className="w-20 shrink-0 font-mono text-sm font-semibold text-white sm:w-24 sm:text-base">{s.time}</span>
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${COLOR[type]}`}><Icon size={18} /></span>
                    <span className={`flex-1 text-sm sm:text-base ${type === 'milestone' ? 'font-display text-lg font-semibold text-brand-lime' : 'text-slate-200'}`}>{s.title}</span>
                    {st === 'live' && <span className="hidden rounded-full bg-brand-cyan px-2.5 py-0.5 text-[11px] font-bold uppercase text-ink sm:inline">Now</span>}
                  </li>
                );
              })}
            </ul>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
