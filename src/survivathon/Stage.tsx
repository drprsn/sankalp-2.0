import { motion, AnimatePresence } from 'framer-motion';
import { Brain, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import { phaseOf, secs, type PubPuzzle } from './lib';

/** Countdown ring: green → yellow → red as time runs out. */
export function TimerRing({ left, total, size = 96, label }: { left: number; total: number; size?: number; label?: string }) {
  const r = size / 2 - 7; const c = 2 * Math.PI * r; const f = Math.max(0, Math.min(1, left / Math.max(1, total)));
  const col = f > 0.5 ? '#15803D' : f > 0.2 ? '#F8B92A' : '#E73427';
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#0B1D3022" strokeWidth={8} fill="#fff" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={col} strokeWidth={8} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - f)} style={{ transition: 'stroke-dashoffset .2s linear, stroke .3s' }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center leading-none">
        <span className={`font-head font-bold ${f <= 0.2 && left > 0 ? 'animate-pulse' : ''}`} style={{ fontSize: size * 0.3, color: '#0B1D30' }}>{secs(left)}</span>
        {label && <span className="absolute bottom-[22%] text-[10px] font-semibold uppercase tracking-wider text-slate-500">{label}</span>}
      </div>
    </div>
  );
}

type Props = { p: PubPuzzle; startedAt: number; endsAt: number; now: number; status: string; color?: string; big?: boolean; showOptions?: boolean; children?: ReactNode; corner?: ReactNode };

/** The puzzle itself: get-ready countdown, memorise phase (flash puzzles), then the question. */
export function PuzzleCard({ p, startedAt, endsAt, now, status, color = '#F8B92A', big = false, showOptions = false, children, corner }: Props) {
  const ph = phaseOf(p, startedAt, endsAt, now, status);
  const txt = big ? 'text-3xl md:text-5xl' : 'text-xl md:text-2xl';
  return (
    <div className="relative overflow-hidden rounded-3xl border-[3px] border-ink bg-snow shadow-[6px_6px_0_#0B1D30]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b-[3px] border-ink px-5 py-3" style={{ background: color }}>
        <span className="whitespace-nowrap rounded-full border-2 border-ink bg-snow px-3 py-0.5 font-head text-xs font-bold uppercase tracking-wider text-ink">{p.round || 'Puzzle'}</span>
        <span className={`font-display font-bold text-ink ${big ? 'text-2xl' : 'text-lg'}`}>{p.title}</span>
        {p.double && <span className="flex items-center gap-1 rounded-full border-2 border-ink bg-brand-red px-2.5 py-0.5 text-xs font-bold text-snow"><Zap size={12} /> DOUBLE POINTS</span>}
        <span className="ml-auto whitespace-nowrap font-head text-sm font-bold text-ink">{p.points * (p.double ? 2 : 1)} pts</span>
        {corner}
      </div>
      <div className={`px-5 py-6 md:px-8 ${big ? 'min-h-[52vh]' : 'min-h-[220px]'}`}>
        <AnimatePresence mode="wait">
          {ph.phase === 'ready' && (
            <motion.div key="ready" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 1.4, opacity: 0 }} className="grid h-full min-h-[200px] place-items-center text-center">
              <div><p className="font-head text-sm font-bold uppercase tracking-[0.3em] text-slate-500">Get ready</p>
                <motion.p key={secs(ph.left)} initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={`font-display font-black text-ink ${big ? 'text-[10rem]' : 'text-8xl'}`}>{secs(ph.left)}</motion.p></div>
            </motion.div>
          )}
          {ph.phase === 'memorise' && (
            <motion.div key="mem" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, filter: 'blur(12px)' }} className="text-center">
              <p className="flex items-center justify-center gap-2 font-head text-sm font-bold uppercase tracking-[0.25em] text-brand-cyan"><Brain size={16} /> Memorise! Hidden in {secs(ph.left)}s</p>
              {p.memorise && <p className={`mt-5 whitespace-pre-wrap font-display font-bold text-ink ${big ? 'text-5xl md:text-7xl' : 'text-3xl md:text-4xl'}`}>{p.memorise}</p>}
              {p.image && <img src={p.image} alt="" className="mx-auto mt-5 max-h-[45vh] rounded-2xl border-2 border-ink object-contain" />}
            </motion.div>
          )}
          {(ph.phase === 'answer' || ph.phase === 'over') && (
            <motion.div key="q" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              {p.type === 'flash' && <p className="mb-2 font-head text-xs font-bold uppercase tracking-[0.25em] text-slate-500">From memory</p>}
              <p className={`whitespace-pre-wrap font-display font-semibold leading-snug text-ink ${txt}`}>{p.question}</p>
              {p.image && p.type !== 'flash' && <img src={p.image} alt="" className={`mt-5 rounded-2xl border-2 border-ink object-contain ${big ? 'max-h-[40vh]' : 'max-h-72'}`} />}
              {showOptions && p.type === 'choice' && (
                <div className={`mt-6 grid gap-3 ${big ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
                  {p.options.map((o, i) => (
                    <div key={i} className={`flex items-center gap-3 rounded-2xl border-[3px] border-ink bg-paper px-4 py-3 font-semibold text-ink ${big ? 'text-3xl' : 'text-lg'}`}>
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-ink bg-brand-yellow font-head font-bold">{'ABCDEFGH'[i]}</span>{o}
                    </div>
                  ))}
                </div>
              )}
              {children}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Falling emoji confetti for a correct answer. */
export function Confetti({ show }: { show: boolean }) {
  if (!show) return null;
  const bits = ['🎉', '⭐', '✨', '🏆', '🔥', '💡', '🎊'];
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {Array.from({ length: 36 }).map((_, i) => (
        <motion.span key={i} className="absolute text-2xl" style={{ left: `${(i * 37) % 100}%`, top: -40 }}
          initial={{ y: -40, rotate: 0, opacity: 1 }} animate={{ y: '110vh', rotate: 360 * (i % 2 ? 1 : -1), opacity: [1, 1, 0] }} transition={{ duration: 1.8 + (i % 5) * 0.3, delay: (i % 9) * 0.05, ease: 'easeIn' }}>
          {bits[i % bits.length]}
        </motion.span>
      ))}
    </div>
  );
}
