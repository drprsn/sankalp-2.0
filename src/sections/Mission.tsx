import { motion } from 'framer-motion';
import { Bot, Brain, Lightbulb, Mic, Timer, Users } from 'lucide-react';
import { LINKS } from '../config/event';
import { Reveal } from '../components/ui';
import { ConvergeArt } from '../components/Pixel';

const BADGES = [
  { icon: Lightbulb, title: 'Idea → Solution', text: 'Turn your best idea into a proper, working solution.', color: '#F9FFA5' },
  { icon: Users, title: 'Every branch, one team', text: 'Students from all eight departments innovate and collaborate together.', color: '#FDE68A' },
  { icon: Brain, title: 'Understand first', text: 'Explore the problem deeply before you build.', color: '#E9E3FF' },
  { icon: Bot, title: 'Vibe coding allowed', text: 'Build with AI tools — every member must understand and explain the work.', color: '#C5EFFF' },
  { icon: Mic, title: 'Present with impact', text: 'The final jury carries 60 of 100 marks; presentation and explanation weigh most.', color: '#FFD3B6' },
  { icon: Timer, title: 'Real-world constraints', text: 'One working prototype, built on campus in 24 hours.', color: '#C8F5D8' },
];

export function Mission() {
  return (
    <section id="mission" className="relative py-20 sm:py-24">
      <div className="container-x">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="eyebrow">Mission · SANKALP 2.0</p>
          <h2 className="h2 mt-4">Our <span className="text-gradient">objective</span></h2>
          <p className="lead mx-auto">
            SANKALP began in 2025 to bring students together to innovate, collaborate and showcase their technical skills by building impactful solutions under real-world constraints{' '}
            (<a href={LINKS.previousEdition} target="_blank" rel="noopener noreferrer" className="text-brand-cyan underline underline-offset-4 hover:text-white">SANKALP 2025</a>).
            SANKALP 2.0 keeps that spirit and goes further: <b className="text-white">teams from every department</b> first understand a real problem, then turn their idea into a working solution —
            and with <b className="text-white">AI tools and vibe coding allowed</b>, students who are not strong coders get an equal chance, as long as every member can explain the work.
          </p>
        </Reveal>
        <Reveal className="mx-auto mt-10 w-full max-w-xl">
          <ConvergeArt className="h-auto w-full" />
          <p className="-mt-2 text-center font-head text-xs uppercase tracking-[0.18em] text-slate-500">Eight branches · one team · one working solution</p>
        </Reveal>
        <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-3">
          {BADGES.map((b, i) => (
            <motion.div key={b.title} initial={{ opacity: 0, rotateY: 90 }} whileInView={{ opacity: 1, rotateY: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ delay: i * 0.12, duration: 0.6 }}
              whileHover={{ y: -6, rotate: i % 2 ? 1 : -1 }} className="group relative rounded-3xl p-5 text-center text-ink shadow-[0_6px_0_rgba(0,0,0,0.35)]" style={{ background: b.color }}>
              <span className="absolute right-3 top-3 font-pixel text-[8px] text-ink/40 transition group-hover:text-ink">UNLOCKED</span>
              <span className="relative mx-auto grid h-16 w-16 place-items-center bg-ink" style={{ clipPath: 'polygon(25% 0,75% 0,100% 25%,100% 75%,75% 100%,25% 100%,0 75%,0 25%)' }}>
                <b.icon size={28} style={{ color: b.color }} />
              </span>
              <p className="mt-4 font-display text-base font-bold sm:text-lg">{b.title}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-ink/70 sm:text-sm">{b.text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
