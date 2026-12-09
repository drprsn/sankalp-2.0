import { AnimatePresence, motion, useInView } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

/* ---------------------------------------------------------------- coin store */
const KEY = 'sankalp2-coins';
const ids = new Set<string>();
let got: Set<string> = (() => { try { return new Set<string>(JSON.parse(sessionStorage.getItem(KEY) || '[]')); } catch { return new Set<string>(); } })();
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
function collect(id: string) {
  if (got.has(id)) return false;
  got = new Set(got).add(id);
  try { sessionStorage.setItem(KEY, JSON.stringify([...got])); } catch { /* ignore */ }
  emit();
  return true;
}
export function useCoins() {
  const [, set] = useState(0);
  useEffect(() => { const f = () => set((x) => x + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return { count: got.size, total: Math.max(ids.size, got.size) };
}
const reduce = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------ sprites */
export function CoinIcon({ size = 16, spin = true }: { size?: number; spin?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 8 8" className={`pixelated inline-block ${spin ? 'animate-coin' : ''}`} aria-hidden>
      <rect x="2" y="0" width="4" height="8" fill="#FAC775" /><rect x="1" y="1" width="6" height="6" fill="#FAC775" /><rect x="0" y="2" width="8" height="4" fill="#FAC775" />
      <rect x="3" y="2" width="2" height="4" fill="#EF9F27" /><rect x="2" y="1" width="1" height="1" fill="#FFF3D6" />
    </svg>
  );
}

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

/* ------------------------------------------------------------ interactive bits */
function Pop({ show }: { show: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.span className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 font-pixel text-[10px] text-amber-300" initial={{ y: 0, opacity: 1 }} animate={{ y: -34, opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>+1</motion.span>
      )}
    </AnimatePresence>
  );
}

/** A collectable coin. Tap or hover to collect. */
export function Coin({ id, className = '' }: { id: string; className?: string }) {
  ids.add(id);
  const { count } = useCoins();
  const [pop, setPop] = useState(false);
  const has = got.has(id);
  void count;
  const take = () => { if (collect(id)) { setPop(true); setTimeout(() => setPop(false), 800); } };
  return (
    <button onMouseEnter={take} onClick={take} aria-label="Collect coin" className={`absolute z-[5] ${className}`} tabIndex={-1}>
      <motion.span className="block" animate={has ? { y: -16, opacity: 0, scale: 0.6 } : reduce() ? {} : { y: [0, -5, 0] }} transition={has ? { duration: 0.35 } : { repeat: Infinity, duration: 1.6 }}>
        <CoinIcon size={20} />
      </motion.span>
      <Pop show={pop} />
    </button>
  );
}

/** A `</>` code block. Tap it once to bump it and release a coin. */
export function CodeBlock({ id, className = '' }: { id: string; className?: string }) {
  ids.add(id);
  useCoins();
  const used = got.has(id);
  const [bump, setBump] = useState(0);
  const hit = () => { setBump((b) => b + 1); collect(id); };
  return (
    <button onClick={hit} aria-label="Code block — tap for a coin" className={`absolute z-[5] ${className}`}>
      <motion.span key={bump} className="relative block" animate={bump ? { y: [0, -10, 0] } : {}} transition={{ duration: 0.25 }}>
        <svg width="40" height="40" viewBox="0 0 10 10" className="pixelated" aria-hidden>
          <rect width="10" height="10" fill={used ? '#5F5E5A' : '#EF9F27'} /><rect x="0" y="0" width="10" height="1" fill={used ? '#888780' : '#FAC775'} />
          <rect x="0" y="9" width="10" height="1" fill={used ? '#2C2C2A' : '#854F0B'} /><rect x="9" y="0" width="1" height="10" fill={used ? '#2C2C2A' : '#854F0B'} />
          {!used && <>{[[3, 3], [2, 4], [2, 5], [3, 6], [6, 2], [6, 3], [5, 4], [5, 5], [4, 6], [4, 7], [7, 3], [8, 4], [8, 5], [7, 6]].map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#412402" />)}</>}
        </svg>
        {bump > 0 && !reduce() && (
          <motion.span className="absolute left-1/2 top-0 -translate-x-1/2" initial={{ y: 0, opacity: 1 }} animate={{ y: -36, opacity: 0 }} transition={{ duration: 0.6 }}><CoinIcon size={18} /></motion.span>
        )}
      </motion.span>
    </button>
  );
}

/** Coin counter shown in the navbar. */
export function CoinHUD() {
  const { count, total } = useCoins();
  return (
    <span className="hidden items-center gap-1.5 rounded-lg border border-white/10 bg-black/30 px-2.5 py-1.5 font-pixel text-[10px] text-amber-200 sm:flex" title="Coins collected — tap coins and </> blocks around the site">
      <CoinIcon size={14} /> ×{String(count).padStart(2, '0')}<span className="text-slate-500">/{total}</span>
    </span>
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
    <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.14]" aria-hidden>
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

/** Hero sprite that runs along the bottom of the screen as you scroll. */
export function Runner() {
  const [x, setX] = useState(0); const [run, setRun] = useState(false); const [left, setLeft] = useState(false);
  useEffect(() => {
    let last = window.scrollY; let t = 0;
    const on = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      setX(max > 0 ? scrollY / max : 0);
      setLeft(scrollY < last); last = scrollY;
      setRun(true); clearTimeout(t); t = window.setTimeout(() => setRun(false), 180);
    };
    on(); addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);
  if (reduce()) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-0" aria-hidden>
      <div className="absolute bottom-1 transition-[left] duration-150 ease-linear" style={{ left: `calc(${x} * (100vw - 92px) + 8px)` }}>
        <div style={{ transform: left ? 'scaleX(-1)' : undefined }} className={run ? '' : 'animate-bob'}>
          <HeroSprite size={26} running={run} />
        </div>
      </div>
    </div>
  );
}

/** Platform divider between sections, with a code block and coins. */
export function PixelDivider({ id }: { id: string }) {
  return (
    <div className="relative mx-auto h-28 max-w-7xl px-5 sm:px-8" aria-hidden>
      <div className="absolute bottom-6 left-[12%] flex"><Bricks n={4} /></div>
      <div className="absolute bottom-12 right-[14%] flex"><Bricks n={3} /></div>
      <CodeBlock id={`${id}-b`} className="bottom-[4.5rem] left-[calc(12%+40px)]" />
      <Coin id={`${id}-c1`} className="bottom-[5rem] right-[calc(14%+10px)]" />
      <Coin id={`${id}-c2`} className="bottom-[5rem] right-[calc(14%+44px)]" />
      <Coin id={`${id}-c3`} className="bottom-10 left-1/2" />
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
  const { count, total } = useCoins();
  return (
    <div ref={ref} className="relative mx-auto max-w-7xl overflow-hidden px-5 pt-10 sm:px-8">
      <div className="relative flex min-h-[220px] items-end justify-between gap-6">
        <div className="pb-10">
          <motion.p className="font-pixel text-lg leading-relaxed text-amber-300 sm:text-2xl" initial={{ opacity: 0, y: 20 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.9 }}>COURSE CLEAR!</motion.p>
          <motion.p className="mt-3 max-w-md text-sm text-slate-300" initial={{ opacity: 0 }} animate={inView ? { opacity: 1 } : {}} transition={{ delay: 1.2 }}>
            You reached the end of this level. Coins collected: <span className="font-pixel text-xs text-amber-200">{count}/{total}</span>{count > 0 && count >= total ? ' — perfect run! 🏆' : ''}. Next level: <b className="text-white">8 January 2027</b>.
          </motion.p>
          <motion.a href="#register" className="btn-primary mt-5" initial={{ opacity: 0 }} animate={inView ? { opacity: 1 } : {}} transition={{ delay: 1.4 }}>Continue → Register</motion.a>
        </div>
        <div className="relative h-[220px] w-40 shrink-0">
          <motion.div className="absolute bottom-0 left-0" initial={{ x: -140 }} animate={inView ? { x: [-140, 30, 60], y: [0, -60, 0] } : {}} transition={{ duration: 1, times: [0, 0.6, 1] }}><HeroSprite size={36} /></motion.div>
          <div className="absolute bottom-0 right-8 h-[200px] w-1.5 bg-slate-300" />
          <div className="absolute right-[26px] top-0 h-4 w-4 rounded-full bg-brand-lime" />
          <motion.div className="absolute right-[38px]" initial={{ bottom: 10 }} animate={inView ? { bottom: 160 } : {}} transition={{ delay: 0.6, duration: 0.8, ease: 'easeOut' }}>
            <svg width="44" height="30" viewBox="0 0 11 8" className="pixelated" aria-hidden>
              {Array.from({ length: 4 }).map((_, r) => Array.from({ length: 5 }).map((__, c) => <rect key={`${r}${c}`} x={c * 2 + 1} y={r * 2} width="2" height="2" fill={(r + c) % 2 ? '#0B1530' : '#fff'} />))}
            </svg>
          </motion.div>
        </div>
      </div>
      <div className="pixel-ground -mx-5 h-6 sm:-mx-8" />
    </div>
  );
}
