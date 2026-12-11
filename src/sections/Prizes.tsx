import { motion } from 'framer-motion';
import { Award, BadgeCheck, Gift, Medal, Minus, Plus, ScrollText, Sparkles, Trophy } from 'lucide-react';
import { useState } from 'react';
import { CRITERIA, EVENT } from '../config/event';
import { WINNERS } from '../data/results';
import { CountUp, Reveal, SectionHead, TiltCard } from '../components/ui';
import { PARTNER_PERKS } from '../data/content';
import { inr } from '../lib/time';

function Criteria() {
  const [k, setK] = useState<keyof typeof CRITERIA>('final');
  const c = CRITERIA[k];
  return (
    <Reveal className="card">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">How you are judged</p>
          <h3 className="mt-2 font-display text-2xl font-semibold">Evaluation criteria</h3>
        </div>
        <div className="flex rounded-full border border-white/10 bg-white/5 p-1 text-xs">
          {(Object.keys(CRITERIA) as (keyof typeof CRITERIA)[]).map((key) => (
            <button key={key} onClick={() => setK(key)} className={`relative rounded-full px-4 py-2 font-semibold ${k === key ? 'text-ink' : 'text-slate-300'}`}>
              {k === key && <motion.span layoutId="crit-pill" className="absolute inset-0 rounded-full bg-brand-yellow" />}
              <span className="relative">{({ round1: 'Round 1', day1: 'Round 2A', day2: 'Round 2B', final: 'Round 2C' } as Record<string, string>)[key] ?? key}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="mt-2 text-sm text-slate-400">{c.label}</p>
      <ul className="mt-6 space-y-4">
        {c.items.map(([label, pct], i) => (
          <li key={k + label}>
            <div className="flex justify-between text-sm"><span>{label}</span><span className="font-mono text-brand-cyan">{pct} marks</span></div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
              <motion.div key={k} className="h-full rounded-full bg-gradient-to-r from-brand-cyan to-brand-sky" initial={{ width: 0 }} animate={{ width: `${(pct / Math.max(...c.items.map((x) => x[1]))) * 100}%` }} transition={{ duration: 0.8, delay: i * 0.08, ease: 'easeOut' }} />
            </div>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}

export function FeeCalc() {
  const [n, setN] = useState(4);
  const { min, max } = EVENT.teamSize;
  return (
    <Reveal delay={0.1} className="card flex flex-col">
      <p className="eyebrow">Fee calculator</p>
      <h3 className="mt-2 font-display text-2xl font-semibold">What does your team pay?</h3>
      <p className="mt-2 text-sm text-slate-400">Only after you are shortlisted. Round 1 is free.</p>
      <div className="mt-8 flex items-center justify-center gap-6">
        <button aria-label="Fewer members" disabled={n <= min} onClick={() => setN(n - 1)} className="grid h-12 w-12 place-items-center rounded-full border border-white/20 transition hover:bg-white/10 disabled:opacity-30"><Minus size={18} /></button>
        <div className="text-center">
          <motion.p key={n} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="font-display text-6xl font-bold">{n}</motion.p>
          <p className="text-xs uppercase tracking-widest text-slate-400">members</p>
        </div>
        <button aria-label="More members" disabled={n >= max} onClick={() => setN(n + 1)} className="grid h-12 w-12 place-items-center rounded-full border border-white/20 transition hover:bg-white/10 disabled:opacity-30"><Plus size={18} /></button>
      </div>
      <div className="mt-8 rounded-2xl border border-brand-cyan/30 bg-brand-cyan/[0.06] p-5 text-center">
        <p className="font-mono text-sm text-slate-400">{n} × {inr(EVENT.feePerParticipant)}</p>
        <motion.p key={'t' + n} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mt-1 font-display text-4xl font-bold text-brand-cyan">{inr(n * EVENT.feePerParticipant)}</motion.p>
        <p className="mt-2 text-xs text-slate-400">One combined payment by the team leader · 21–25 Dec</p>
      </div>
      <p className="mt-5 text-xs leading-relaxed text-slate-400">Covers all meals, kit, ID card, rest areas and certificate. Refunded in full only if the event is cancelled.</p>
    </Reveal>
  );
}

export function Prizes() {
  return (
    <section id="prizes" className="section overflow-hidden">
      <div className="glow-orb left-1/2 top-20 h-96 w-96 -translate-x-1/2 bg-brand-blue/50" />
      <div className="container-x relative">
        <SectionHead center eyebrow="07 · Prizes" title={<>Win from a <span className="text-gradient">{inr(EVENT.prizePool)}*</span> pool</>} />

        <Reveal className="mx-auto mt-14 max-w-4xl">
          <TiltCard className="relative overflow-hidden rounded-[2rem] border border-brand-cyan/30 bg-gradient-to-br from-navy-700/60 via-navy-900 to-navy-800 p-10 text-center sm:p-14">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(248,185,42,0.35),transparent_60%)]" />
            <Trophy className="relative mx-auto text-brand-cyan" size={56} strokeWidth={1.5} />
            <p className="relative mt-4 font-mono text-xs uppercase tracking-[0.3em] text-slate-400">Total prize pool</p>
            <p className="relative mt-2 font-display text-6xl font-bold sm:text-8xl"><CountUp to={EVENT.prizePool} prefix="₹" />*</p>
            <p className="relative mx-auto mt-4 max-w-lg text-sm text-slate-300">*{EVENT.prizeNote} Prize split for winners and runners-up will be announced before the event.</p>
            <div className="relative mt-8 flex flex-wrap justify-center gap-3">
              <span className="chip"><Trophy size={14} className="text-amber-300" /> Winners</span>
              <span className="chip"><Medal size={14} className="text-slate-200" /> Runners-up</span>
              <span className="chip"><Award size={14} className="text-brand-cyan" /> Certificates for all</span>
            </div>
          </TiltCard>
        </Reveal>

        {PARTNER_PERKS.length > 0 && (
          <Reveal className="mx-auto mt-8 max-w-4xl">
            <div className="flex items-center justify-center gap-3">
              <span className="h-px flex-1 bg-ink/15" />
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Provided by <img src={EVENT.partner.logo} alt={EVENT.partner.name} className="h-5 w-auto" /></span>
              <span className="h-px flex-1 bg-ink/15" />
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {PARTNER_PERKS.map((p, i) => {
                const Icon = ({ award: BadgeCheck, cert: ScrollText, sparkles: Sparkles, gift: Gift } as Record<string, typeof Gift>)[p.icon] ?? Gift;
                return (
                  <motion.div key={p.title + i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }} whileHover={{ y: -6 }}
                    className="rounded-2xl border-2 border-ink bg-snow p-5 text-center shadow-[0_5px_0_#0B1D30]">
                    <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-[#2EC866] text-snow"><Icon size={22} /></span>
                    <p className="mt-3 font-display text-lg font-bold">{p.title}</p>
                    <p className="mt-1 text-sm text-slate-400">{p.text}</p>
                  </motion.div>
                );
              })}
            </div>
          </Reveal>
        )}

        {WINNERS.length > 0 && (
          <Reveal className="mx-auto mt-10 max-w-4xl">
            <p className="text-center font-mono text-xs uppercase tracking-[0.25em] text-amber-300">🏆 SANKALP 2.0 winners</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {WINNERS.map((w, i) => (
                <div key={w.place} className={`card text-center ${i === 0 ? 'border-amber-300/50 bg-amber-300/[0.08] sm:-translate-y-3' : ''}`}>
                  <p className="text-3xl">{['🥇', '🥈', '🥉'][i] ?? '🏅'}</p>
                  <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-slate-400">{w.place}</p>
                  <p className="mt-1 font-display text-xl font-bold">{w.team}</p>
                  <p className="text-sm text-slate-300">Lead: {w.leader}</p>
                  {w.prize && <p className="mt-2 font-semibold text-brand-cyan">{w.prize}</p>}
                </div>
              ))}
            </div>
          </Reveal>
        )}

        <div className="mx-auto mt-10 max-w-4xl">
          <Criteria />
          <p className="mt-4 text-center text-sm text-slate-400">Round 1 (online screening, PPT) is marked out of 50. Round 2 (24 hours): 2A Concept Review (20) + 2B Build Review (20) + 2C Grand Finale (60) = 100 marks. Presentation and explanation carry the most weight, so non-coders using AI tools get an equal chance.</p>
        </div>
      </div>
    </section>
  );
}
