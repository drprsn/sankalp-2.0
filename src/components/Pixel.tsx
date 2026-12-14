import { motion, useInView } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { EVENT } from '../config/event';
import { t } from '../lib/time';

const reduce = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------ sprites */
/** Our original SANKALP coder hero (headphones, hoodie, laptop). */
export function HeroSprite({ size = 48, running = false, className = '' }: { size?: number; running?: boolean; className?: string }) {
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 16 20" className={`pixelated ${className}`} aria-hidden>
      <rect x="5" y="0" width="6" height="2" fill="#2C2C2A" /><rect x="4" y="1" width="8" height="2" fill="#2C2C2A" />
      <rect x="4" y="1" width="8" height="1" fill="#E24B4A" /><rect x="3" y="3" width="1" height="4" fill="#E24B4A" /><rect x="12" y="3" width="1" height="4" fill="#E24B4A" />
      <rect x="4" y="3" width="8" height="5" fill="#FAC775" /><rect x="6" y="5" width="1" height="1" fill="#042C53" /><rect x="9" y="5" width="1" height="1" fill="#042C53" /><rect x="7" y="7" width="2" height="1" fill="#854F0B" />
      <rect x="3" y="8" width="10" height="7" fill="#0C447C" /><rect x="7" y="8" width="2" height="3" fill="#378ADD" /><rect x="5" y="11" width="6" height="2" fill="#378ADD" />
      <rect x="13" y="9" width="3" height="3" fill="#5F5E5A" /><rect x="13.5" y="9.5" width="2" height="2" fill="#5DCAA5" />
      <rect x="2" y="9" width="1" height="5" fill="#0C447C" />
      <g className={running ? 'animate-[blink_0.3s_steps(1)_infinite]' : ''}>
        <rect x="4" y="15" width="3" height="4" fill="#444441" /><rect x="9" y="15" width="3" height="3" fill="#444441" />
        <rect x="3" y="19" width="4" height="1" fill="#E24B4A" /><rect x="9" y="18" width="4" height="1" fill="#E24B4A" />
      </g>
      {running && (
        <g className="animate-[blink_0.3s_steps(1)_infinite] [animation-delay:0.15s]">
          <rect x="4" y="15" width="3" height="3" fill="#444441" /><rect x="9" y="15" width="3" height="4" fill="#444441" />
          <rect x="3" y="18" width="4" height="1" fill="#E24B4A" /><rect x="9" y="19" width="4" height="1" fill="#E24B4A" />
        </g>
      )}
    </svg>
  );
}

/* --------------------------------------------------------------- decoration */
function Cloud({ w = 96 }: { w?: number }) {
  return (
    <svg width={w} height={w / 2} viewBox="0 0 24 12" className="pixelated" aria-hidden>
      <rect x="6" y="2" width="8" height="2" fill="#fff" /><rect x="4" y="4" width="16" height="2" fill="#fff" /><rect x="2" y="6" width="20" height="4" fill="#fff" /><rect x="14" y="3" width="4" height="1" fill="#fff" /><rect x="2" y="10" width="20" height="1" fill="#B5D4F4" />
    </svg>
  );
}
export function Clouds() {
  if (reduce()) return null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-40" aria-hidden>
      <div className="absolute top-[14%] animate-drift [animation-duration:70s]"><Cloud w={110} /></div>
      <div className="absolute top-[34%] animate-drift [animation-delay:-30s] [animation-duration:90s]"><Cloud w={70} /></div>
      <div className="absolute top-[58%] animate-drift [animation-delay:-55s] [animation-duration:80s]"><Cloud w={90} /></div>
    </div>
  );
}
export function Hills() {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0" aria-hidden>
      <svg viewBox="0 0 160 20" preserveAspectRatio="none" className="pixelated block h-16 w-full opacity-50">
        <path d="M0 20V14h8v-2h6v-2h8v2h6v2h10v-4h6V8h8v2h6v4h12v-2h8v-2h6v2h8v4h10v-6h6V6h8v2h6v6h12v6Z" fill="#0F2E1C" />
      </svg>
      <div className="pixel-ground h-4 w-full opacity-80" />
    </div>
  );
}

/** Hero sprite that runs along the bottom of the screen while you scroll, then steps away so it never covers content. */
export function Runner() {
  const [x, setX] = useState(0); const [run, setRun] = useState(false); const [left, setLeft] = useState(false); const [show, setShow] = useState(false);
  useEffect(() => {
    let last = window.scrollY; let t0 = 0; let t1 = 0;
    const on = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      setX(max > 0 ? scrollY / max : 0);
      setLeft(scrollY < last); last = scrollY;
      setRun(true); setShow(true);
      clearTimeout(t0); t0 = window.setTimeout(() => setRun(false), 220);
      clearTimeout(t1); t1 = window.setTimeout(() => setShow(false), 1200);
    };
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);
  if (reduce()) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-0" aria-hidden>
      <div className={`absolute bottom-1 transition-[left,opacity,transform] duration-300 ease-out ${show ? 'translate-y-0 opacity-100' : 'translate-y-16 opacity-0'}`} style={{ left: `calc(${x} * (100vw - 140px) + 10px)` }}>
        <div style={{ transform: left ? 'scaleX(-1)' : undefined }}><HeroSprite size={44} running={run} /></div>
      </div>
    </div>
  );
}

/** Abstract art: every department (coloured blocks) sends its ideas along flowing lines into one solution. */
const BRANCH_COLORS: Record<string, string> = { CSE: '#C5EFFF', DE: '#E9E3FF', IECT: '#F9FFA5', ECE: '#FDBA74', ME: '#C8F5D8', EEE: '#FDE68A', CHEM: '#D9F99D', CIVIL: '#FFE0B8', MBA: '#BFDBFE' };
const SPARE_COLORS = ['#FECACA', '#DDD6FE', '#BBF7D0', '#FEF08A', '#FED7AA', '#CFFAFE'];
export function ConvergeArt({ className = '' }: { className?: string }) {
  const c = 300; const r = 250;
  const BRANCHES = EVENT.departments.map((d, i) => [d, BRANCH_COLORS[d] ?? SPARE_COLORS[i % SPARE_COLORS.length]] as const);
  return (
    <svg viewBox="0 0 600 600" className={`pointer-events-none ${className}`} aria-hidden>
      <circle cx={c} cy={c} r={r} fill="none" stroke="#0B1D30" strokeOpacity=".08" strokeDasharray="2 8" />
      <circle cx={c} cy={c} r={r * 0.62} fill="none" stroke="#0B1D30" strokeOpacity=".08" />
      {BRANCHES.map(([name, col], i) => {
        const a = (i / BRANCHES.length) * Math.PI * 2 - Math.PI / 2 + 0.2;
        const x = c + Math.cos(a) * r; const y = c + Math.sin(a) * r;
        const mx = c + Math.cos(a + 0.5) * r * 0.55; const my = c + Math.sin(a + 0.5) * r * 0.55;
        return (
          <g key={name}>
            <path d={`M${x} ${y} Q${mx} ${my} ${c} ${c}`} fill="none" stroke="#0B1D30" strokeOpacity=".35" strokeWidth="1.5" strokeDasharray="5 7" className="dashflow" style={{ animationDelay: `${-i * 0.3}s` }} />
            <g className="animate-float" style={{ animationDelay: `${-i * 0.7}s`, transformOrigin: `${x}px ${y}px` }}>
              <rect x={x - 26} y={y - 18} width="52" height="36" rx="6" fill={col} stroke="#0B1D30" strokeWidth="2" />
              <rect x={x - 26} y={y + 14} width="52" height="4" rx="2" fill="#0B1D30" />
              <text x={x} y={y + 5} textAnchor="middle" fontFamily="Roboto Mono, monospace" fontSize="12" fontWeight="700" fill="#0B1D30">{name}</text>
            </g>
          </g>
        );
      })}
      <g>
        <circle cx={c} cy={c} r="74" fill="#F8B92A" stroke="#0B1D30" strokeWidth="3" />
        <circle cx={c} cy={c} r="86" fill="none" stroke="#0B1D30" strokeOpacity=".25" strokeDasharray="3 6" className="dashflow" />
        <text x={c} y={c - 6} textAnchor="middle" fontFamily="Roboto Mono, monospace" fontSize="15" fontWeight="700" fill="#0B1D30">ONE TEAM</text>
        <text x={c} y={c + 16} textAnchor="middle" fontFamily="Roboto Mono, monospace" fontSize="15" fontWeight="700" fill="#0B1D30">ONE SOLUTION</text>
      </g>
    </svg>
  );
}

/** The SANKALP journey as a pixel path. The hero stands at today's stage and walks there when the page opens. */
const QUEST = () => [
  { k: 'REGISTER', m: 'REG', s: '10–19 Dec', at: EVENT.registrationOpens },
  { k: 'SCREENING', m: 'SCREEN', s: '20 Dec', at: EVENT.registrationCloses },
  { k: 'SHORTLIST', m: 'LIST', s: '21 Dec', at: EVENT.resultsPublishAt },
  { k: 'HACKATHON', m: 'HACK', s: '8–9 Jan', at: EVENT.start },
  { k: 'RESULTS', m: 'RESULT', s: '9 Jan', at: EVENT.end },
];
export function questPos(now: number) {
  const q = QUEST(); const ts = q.map((x) => t(x.at));
  if (now < ts[0]) return { pos: 0, idx: -1 };
  for (let i = 0; i < ts.length - 1; i++) if (now < ts[i + 1]) return { pos: i + (now - ts[i]) / (ts[i + 1] - ts[i]), idx: i };
  return { pos: ts.length - 1, idx: ts.length - 1 };
}
export function QuestPath({ now, className = '' }: { now: number; className?: string }) {
  const q = QUEST(); const { pos, idx } = questPos(now);
  const pct = (p: number) => 6 + (p / (q.length - 1)) * 88;
  return (
    <div className={`pointer-events-none relative h-32 ${className}`} aria-label={`SANKALP journey: now at ${idx < 0 ? 'start' : q[idx].k.toLowerCase()}`}>
      <div className="absolute inset-x-[6%] bottom-10 h-1 rounded bg-white/15" />
      <motion.div className="absolute bottom-10 left-[6%] h-1 rounded bg-brand-lime" initial={{ width: 0 }} animate={{ width: `${pct(pos) - 6}%` }} transition={{ duration: 2.2, ease: 'easeOut', delay: 0.6 }} />
      {q.map((x, i) => {
        const done = i <= idx;
        return (
          <div key={x.k}>
            <svg width="18" height="22" viewBox="0 0 9 11" className="pixelated absolute bottom-10 -translate-x-[2px]" style={{ left: `${pct(i)}%` }} aria-hidden>
              <rect x="1" y="0" width="1" height="11" fill="#0B1D30" />
              <rect x="2" y="0" width="6" height="4" fill={done ? '#15803D' : '#F8B92A'} /><rect x="2" y="4" width="4" height="1" fill={done ? '#15803D' : '#F8B92A'} />
            </svg>
            <div className="absolute bottom-0 flex h-8 -translate-x-1/2 flex-col items-center justify-start" style={{ left: `${pct(i)}%` }}>
              <span className={`whitespace-nowrap font-pixel text-[7px] md:text-[8px] ${done ? 'text-brand-lime' : 'text-ink'}`}><span className="sm:hidden">{x.m}</span><span className="hidden sm:inline">{x.k}</span></span>
              <span className="mt-1 hidden whitespace-nowrap text-[10px] text-slate-500 sm:block">{x.s}</span>
            </div>
          </div>
        );
      })}
      <motion.div className="absolute bottom-[2.75rem] -translate-x-[calc(100%+6px)]" initial={{ left: '6%' }} animate={{ left: `${pct(pos)}%` }} transition={{ duration: 2.2, ease: 'easeOut', delay: 0.6 }}>
        <motion.div animate={reduce() ? {} : { y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 0.5, delay: 2.8 }}>
          <HeroSprite size={56} running />
        </motion.div>
      </motion.div>
    </div>
  );
}

function CoinSvg({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 8 8" className="pixelated" aria-hidden>
      <rect x="2" y="0" width="4" height="8" fill="#F8B92A" /><rect x="1" y="1" width="6" height="6" fill="#F8B92A" /><rect x="0" y="2" width="8" height="4" fill="#F8B92A" />
      <rect x="3" y="2" width="2" height="4" fill="#B45309" /><rect x="2" y="1" width="1" height="1" fill="#FFF3D6" />
      <rect x="2" y="0" width="4" height="1" fill="#0B1D30" opacity=".35" />
    </svg>
  );
}
function CodeBlockSvg({ hit }: { hit: boolean }) {
  return (
    <svg width="40" height="40" viewBox="0 0 10 10" className="pixelated" aria-hidden>
      <rect width="10" height="10" fill={hit ? '#B45309' : '#F8B92A'} /><rect width="10" height="1" fill={hit ? '#D97706' : '#FDE68A'} />
      <rect y="9" width="10" height="1" fill="#0B1D30" /><rect x="9" width="1" height="10" fill="#0B1D30" /><rect width="1" height="10" fill="#0B1D30" opacity=".5" />
      {[[3, 3], [2, 4], [2, 5], [3, 6], [6, 2], [6, 3], [5, 4], [5, 5], [4, 6], [4, 7], [7, 3], [8, 4], [8, 5], [7, 6]].map(([x, y]) => <rect key={`${x}-${y}`} x={x - 0.5} y={y} width="1" height="1" fill="#0B1D30" />)}
    </svg>
  );
}

/** Platform divider: when it scrolls into view the code blocks bump and coins jump out on their own. */
export function PixelDivider({ id }: { id: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.6 });
  const [round, setRound] = useState(0);
  useEffect(() => { if (inView) setRound((r) => r + 1); }, [inView]);
  const still = reduce();
  return (
    <div ref={ref} className="relative mx-auto flex h-36 max-w-7xl items-end justify-center px-5 pb-6 sm:px-8" aria-hidden data-id={id}>
      <div className="flex items-end">
        {[0, 1, 2, 3, 4].map((i) => {
          const block = i % 2 === 1;
          if (!block) return <Bricks key={i} n={i === 2 ? 1 : 2} />;
          const delay = i === 1 ? 0 : 0.35;
          return (
            <div key={i} className="relative">
              <motion.div key={`b${round}`} initial={{ y: 0 }} animate={round && !still ? { y: [0, -12, 0] } : {}} transition={{ delay, duration: 0.25 }}>
                <CodeBlockSvg hit={round > 0} />
              </motion.div>
              {[0, 1, 2].map((k) => (
                <motion.div key={`c${round}-${k}`} className="absolute left-1/2 top-0 -translate-x-1/2"
                  initial={{ y: 0, opacity: 0, rotateY: 0 }}
                  animate={round && !still ? { y: [0, -70 - k * 14, -40 - k * 6], x: [(k - 1) * 4, (k - 1) * 26, (k - 1) * 34], opacity: [0, 1, 0], rotateY: [0, 360, 720] } : {}}
                  transition={{ delay: delay + 0.08 + k * 0.12, duration: 0.9, ease: 'easeOut' }}>
                  <CoinSvg />
                </motion.div>
              ))}
              {round > 0 && !still && (
                <motion.span key={`p${round}`} className="absolute -top-16 left-1/2 -translate-x-1/2 font-pixel text-[10px] text-brand-cyan" initial={{ opacity: 0, y: 0 }} animate={{ opacity: [0, 1, 0], y: -18 }} transition={{ delay: delay + 0.4, duration: 1 }}>+3</motion.span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
function Bricks({ n }: { n: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <svg key={i} width="32" height="32" viewBox="0 0 8 8" className="pixelated" aria-hidden>
          <rect width="8" height="8" fill="#993C1D" /><rect y="0" width="8" height="1" fill="#D85A30" />
          <rect y="3" width="8" height="1" fill="#4A1B0C" /><rect y="7" width="8" height="1" fill="#4A1B0C" />
          <rect x="3" y="0" width="1" height="3" fill="#4A1B0C" /><rect x="6" y="4" width="1" height="3" fill="#4A1B0C" /><rect x="1" y="4" width="1" height="3" fill="#4A1B0C" />
        </svg>
      ))}
    </>
  );
}

/** Course-clear finish line at the end of the page. */
export function FinishLine() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });
  return (
    <div ref={ref} className="relative mx-auto max-w-7xl overflow-hidden px-5 pt-10 sm:px-8">
      <div className="relative flex min-h-[220px] items-end justify-between gap-6">
        <div className="pb-10">
          <motion.p className="font-pixel text-lg leading-relaxed text-amber-300 sm:text-2xl" initial={{ opacity: 0, y: 20 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.9 }}>COURSE CLEAR!</motion.p>
          <motion.p className="mt-3 max-w-md text-sm text-slate-300" initial={{ opacity: 0 }} animate={inView ? { opacity: 1 } : {}} transition={{ delay: 1.2 }}>
            That's the whole journey. The hackathon starts on <b className="text-white">8 January 2027</b>, 2:00 PM, at MVGR.
          </motion.p>
          <motion.a href="#register" className="btn-primary mt-5" initial={{ opacity: 0 }} animate={inView ? { opacity: 1 } : {}} transition={{ delay: 1.4 }}>Continue → Register</motion.a>
        </div>
        <div className="relative h-[220px] w-40 shrink-0">
          <motion.div className="absolute bottom-0 left-0" initial={{ x: -140 }} animate={inView ? { x: [-140, 30, 60], y: [0, -60, 0] } : {}} transition={{ duration: 1, times: [0, 0.6, 1] }}><HeroSprite size={56} /></motion.div>
          <div className="absolute bottom-0 right-8 h-[200px] w-1.5 bg-ink" />
          <div className="absolute right-[26px] top-0 h-4 w-4 rounded-full bg-brand-lime" />
          <motion.div className="absolute right-[38px]" initial={{ bottom: 10 }} animate={inView ? { bottom: 160 } : {}} transition={{ delay: 0.6, duration: 0.8, ease: 'easeOut' }}>
            <svg width="44" height="30" viewBox="0 0 11 8" className="pixelated" aria-hidden>
              {Array.from({ length: 4 }).map((_, r) => Array.from({ length: 5 }).map((__, c) => <rect key={`${r}${c}`} x={c * 2 + 1} y={r * 2} width="2" height="2" fill={(r + c) % 2 ? '#121212' : '#fff'} />))}
            </svg>
          </motion.div>
        </div>
      </div>
      <div className="pixel-ground -mx-5 h-6 sm:-mx-8" />
    </div>
  );
}
