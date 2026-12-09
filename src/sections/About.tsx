import { motion } from 'framer-motion';
import { Brain, Code2, Cpu, Globe, Leaf, Rocket, ShieldCheck, Sparkles } from 'lucide-react';
import { EVENT } from '../config/event';
import { CountUp, Reveal, SectionHead, TiltCard } from '../components/ui';

const MARQUEE = ['Build', 'Break', 'Debug', 'Ship', 'Present', 'Win', '24 hours', 'Zero to prototype', 'All departments', 'Free Round 1', 'Mentoring', 'Midnight snacks'];

const WHY = [
  { icon: Rocket, title: 'Prototype in 24 hours', text: 'Turn an idea into a working product with your team, start to finish, on campus.' },
  { icon: Sparkles, title: 'Mentoring all night', text: 'Three rounds where judges check progress and help you get unstuck.' },
  { icon: Brain, title: 'Real problems', text: 'Fresh problem statements are released on the day, so every team starts equal.' },
  { icon: ShieldCheck, title: 'Certificate + portfolio', text: 'Every participant gets a certificate and a GitHub project worth showing.' },
];

const DOMAINS = [
  { icon: Globe, label: 'Web & mobile apps' },
  { icon: Brain, label: 'AI / ML' },
  { icon: Cpu, label: 'Automation & tools' },
  { icon: ShieldCheck, label: 'Security' },
  { icon: Leaf, label: 'Sustainability' },
  { icon: Code2, label: 'Open innovation' },
];


function Collab() {
  const depts = EVENT.departments;
  return (
    <Reveal className="mt-20">
      <div className="relative overflow-hidden rounded-[2rem] border border-brand-cyan/30 bg-gradient-to-br from-navy-700/70 via-navy-900 to-navy-800 p-6 sm:p-12">
        <div className="grid-bg absolute inset-0 opacity-60" />
        <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="eyebrow">One campus. All departments. One massive event. for all</p>
            <h3 className="mt-4 font-display text-3xl font-bold leading-tight sm:text-5xl">Best ideas come from <span className="text-gradient">mixed teams.</span></h3>
            <p className="mt-5 text-slate-300">SANKALP is not tied to any single programme. A CIV student who knows roads, an ME student who knows machines, a CHEM student who knows materials, an ECE student who knows sensors and a CSE student who writes code — together they build what none could alone. With AI tools allowed, everyone can build.</p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {['Any branch, any year', 'Cross-department teams welcome', 'Problem tracks for all 8 departments', 'Domain knowledge + code = real impact'].map((x) => (
                <li key={x} className="flex items-center gap-2 text-sm"><span className="grid h-6 w-6 place-items-center rounded-full bg-brand-lime/15 text-brand-lime">✓</span>{x}</li>
              ))}
            </ul>
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-[420px]">
            <motion.div className="absolute inset-[12%] rounded-full border border-dashed border-white/15" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 60, ease: 'linear' }} />
            <div className="absolute inset-[30%] grid place-items-center rounded-full bg-gradient-to-br from-brand-cyan to-brand-blue text-center text-ink shadow-[0_0_60px_-5px_rgba(11,29,48,0.7)]">
              <span className="font-display text-lg font-bold leading-tight sm:text-2xl">Your<br />team</span>
            </div>
            <motion.div className="absolute inset-0" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 60, ease: 'linear' }}>
              {depts.map((d, i) => {
                const a = (i / depts.length) * Math.PI * 2 - Math.PI / 2;
                return (
                  <motion.span key={d} animate={{ rotate: -360 }} transition={{ repeat: Infinity, duration: 60, ease: 'linear' }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-white/15 bg-navy-900/90 px-3 py-1.5 text-[11px] font-semibold sm:text-xs"
                    style={{ left: `${50 + 40 * Math.cos(a)}%`, top: `${50 + 40 * Math.sin(a)}%` }}>{d}</motion.span>
                );
              })}
            </motion.div>
          </div>
        </div>
      </div>
    </Reveal>
  );
}

export function About() {
  return (
    <section id="about" className="relative">
      <div className="relative overflow-hidden border-y border-white/10 bg-navy-900/60 py-5" aria-hidden>
        <div className="flex w-max animate-marquee gap-10 whitespace-nowrap font-display text-2xl font-semibold text-slate-500 sm:text-3xl">
          {[...MARQUEE, ...MARQUEE].map((w, i) => (
            <span key={i} className="flex items-center gap-10">{w}<span className="text-brand-cyan">✦</span></span>
          ))}
        </div>
      </div>

      <div className="section container-x">
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-[1.1fr_1fr]">
          <SectionHead
            eyebrow="01 · About"
            title={<>Your idea. <span className="text-gradient">Your code.</span> 24 hours.</>}
            lead={<>{EVENT.aboutLead}</>}
          />
          <Reveal delay={0.15} className="grid grid-cols-2 gap-4">
            {[
              { n: 24, s: ' hrs', l: 'of non-stop building' },
              { n: 30000, p: '₹', s: '*', l: 'prize pool and growing' },
              { n: 4, s: '', l: 'mentoring reviews' },
              { n: 8, s: '', l: 'departments welcome' },
            ].map((x) => (
              <div key={x.l} className="card">
                <p className="font-display text-4xl font-bold text-white sm:text-5xl"><CountUp to={x.n} prefix={x.p} suffix={x.s} /></p>
                <p className="mt-2 text-sm text-slate-400">{x.l}</p>
              </div>
            ))}
          </Reveal>
        </div>

        <div className="mt-20 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {WHY.map((w, i) => (
            <Reveal key={w.title} delay={i * 0.08}>
              <TiltCard className="card card-hover h-full">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-brand-cyan/20 to-brand-blue/20 text-brand-cyan"><w.icon size={22} /></span>
                <h3 className="mt-5 font-display text-xl font-semibold">{w.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{w.text}</p>
              </TiltCard>
            </Reveal>
          ))}
        </div>

        <Collab />

        <Reveal className="mt-16">
          <p className="text-center font-mono text-xs uppercase tracking-[0.25em] text-slate-500">Build in any domain · problem statements announced on the day</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {DOMAINS.map((d) => (
              <span key={d.label} className="chip !px-4 !py-2 !text-sm transition hover:border-brand-cyan/50 hover:text-white"><d.icon size={16} className="text-brand-cyan" />{d.label}</span>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-slate-400">
            <span className="font-semibold text-white">Who can join?</span> {EVENT.eligibility}: {EVENT.departments.join(' · ')}.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
