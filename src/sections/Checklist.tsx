import { motion } from 'framer-motion';
import { Check, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Reveal, SectionHead } from '../components/ui';

const ITEMS = [
  'Formed a team of 2–4 members',
  'Chose one screening problem statement',
  'Prepared a 6–7 slide PPT',
  'Team leader submitted the registration form by 15 Dec',
  'Checked email on 19 Dec for shortlisting',
  'Paid the team fee by 23 Dec (if shortlisted)',
  'Joined the official WhatsApp group',
  'Got the consent letter signed by parent/guardian',
  'Every member has a GitHub account',
  'Packed laptop, charger, extension board and college ID',
];
const KEY = 'sankalp2-checklist';

function load(): boolean[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return ITEMS.map((_, i) => !!v[i]); } catch { return ITEMS.map(() => false); }
}

export function Checklist() {
  const [done, setDone] = useState<boolean[]>(load);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch { /* storage unavailable */ } }, [done]);
  const count = done.filter(Boolean).length;
  const pct = Math.round((count / ITEMS.length) * 100);
  const R = 52, C = 2 * Math.PI * R;

  return (
    <section id="checklist" className="section bg-gradient-to-b from-transparent via-navy-900/50 to-transparent">
      <div className="container-x grid grid-cols-1 items-center gap-12 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <SectionHead eyebrow="11 · Are you ready?" title={<>Your <span className="text-gradient">readiness</span> checklist</>} lead="Tick items as you finish them. Your progress is saved on this device." />
          <Reveal className="mt-10 flex items-center gap-6">
            <svg width="140" height="140" viewBox="0 0 140 140" className="-rotate-90" aria-hidden>
              <circle cx="70" cy="70" r={R} stroke="rgba(255,255,255,.1)" strokeWidth="10" fill="none" />
              <motion.circle cx="70" cy="70" r={R} stroke="url(#g)" strokeWidth="10" fill="none" strokeLinecap="round" strokeDasharray={C} animate={{ strokeDashoffset: C - (C * pct) / 100 }} transition={{ duration: 0.6 }} />
              <defs><linearGradient id="g"><stop offset="0" stopColor="#38E1FF" /><stop offset="1" stopColor="#B8FF5C" /></linearGradient></defs>
            </svg>
            <div>
              <p className="font-display text-5xl font-bold">{pct}%</p>
              <p className="text-sm text-slate-400">{count} of {ITEMS.length} done{pct === 100 && ' — you’re hackathon-ready! 🚀'}</p>
              {count > 0 && <button onClick={() => setDone(ITEMS.map(() => false))} className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"><RotateCcw size={12} /> Reset</button>}
            </div>
          </Reveal>
        </div>
        <Reveal delay={0.1}>
          <ul className="grid gap-2.5">
            {ITEMS.map((item, i) => (
              <li key={item}>
                <button
                  onClick={() => setDone((d) => d.map((v, j) => (j === i ? !v : v)))}
                  aria-pressed={done[i]}
                  className={`flex w-full items-center gap-4 rounded-2xl border px-5 py-4 text-left text-sm transition ${done[i] ? 'border-brand-lime/40 bg-brand-lime/[0.07] text-slate-300' : 'border-white/10 bg-white/[0.03] hover:border-white/25'}`}
                >
                  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 transition ${done[i] ? 'border-brand-lime bg-brand-lime text-ink' : 'border-white/30'}`}>
                    {done[i] && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}><Check size={14} strokeWidth={3} /></motion.span>}
                  </span>
                  <span className={done[i] ? 'line-through decoration-brand-lime/60' : ''}>{item}</span>
                </button>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
