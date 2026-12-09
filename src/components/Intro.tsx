import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Maximize2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { EVENT } from '../config/event';
import { POSTERS } from '../data/posters';

const KEY = 'sankalp2-intro-seen';

export function Intro() {
  const enabled = (EVENT as { introEnabled?: boolean }).introEnabled !== false && POSTERS.length > 0;
  const [show, setShow] = useState(() => { try { return enabled && !sessionStorage.getItem(KEY); } catch { return enabled; } });
  const order = useMemo(() => [...POSTERS].sort(() => Math.random() - 0.5), []);
  const [active, setActive] = useState(0);
  const [touched, setTouched] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const list = order.filter((p) => !failed.has(p.src));

  const close = (href?: string) => {
    try { sessionStorage.setItem(KEY, '1'); } catch { /* ignore */ }
    setShow(false);
    if (href) setTimeout(() => document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' }), 350);
  };

  useEffect(() => { if (show && order.length && failed.size >= order.length) close(); }, [failed, show, order.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!show) return;
    document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') (zoom ? setZoom(false) : close()); if (e.key === 'ArrowRight') { setTouched(true); setActive((a) => (a + 1) % Math.max(1, list.length)); } if (e.key === 'ArrowLeft') { setTouched(true); setActive((a) => (a - 1 + list.length) % Math.max(1, list.length)); } };
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', k); };
  }, [show, zoom, list.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!show || touched || list.length < 2) return;
    const id = setInterval(() => setActive((a) => (a + 1) % list.length), 4500);
    return () => clearInterval(id);
  }, [show, touched, list.length]);

  const cur = list[active % Math.max(1, list.length)];
  const pick = (i: number) => { setTouched(true); if (i === active) setZoom(true); else setActive(i); };

  return (
    <AnimatePresence>
      {show && cur && (
        <motion.div className="fixed inset-0 z-[90] overflow-y-auto bg-ink" initial={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.04 }} transition={{ duration: 0.45 }} role="dialog" aria-label="SANKALP 2.0 posters">
          <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,#12306b_0%,#050B1A_65%)]" />
          <div className="grid-bg pointer-events-none fixed inset-0 opacity-60" />
          <div className="relative mx-auto flex min-h-full max-w-7xl flex-col px-5 py-5 sm:px-8">
            <div className="flex items-center justify-between">
              <span className="rounded-xl bg-white px-2 py-1"><img src={EVENT.logoSmall} alt="SANKALP 2.0" className="h-9 w-auto" /></span>
              <button onClick={() => close()} className="flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-sm font-semibold hover:bg-white/10">Skip <X size={16} /></button>
            </div>

            <div className="grid flex-1 grid-cols-1 items-center gap-8 py-6 lg:grid-cols-[1fr_1.15fr] lg:gap-14">
              <div className="order-2 lg:order-1">
                <AnimatePresence mode="wait">
                  <motion.div key={cur.src} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.35 }}>
                    <p className="font-mono text-xs uppercase tracking-[0.25em] text-brand-cyan">Poster {active + 1} of {list.length}</p>
                    <h2 className="mt-4 font-display text-4xl font-bold leading-[1.05] sm:text-6xl">{cur.title}</h2>
                    <p className="mt-5 max-w-lg text-base text-slate-300 sm:text-lg">{cur.text}</p>
                  </motion.div>
                </AnimatePresence>
                <div className="mt-8 flex flex-wrap gap-3">
                  <button onClick={() => close()} className="btn-primary">Enter website <ArrowRight size={16} /></button>
                  {cur.cta && <button onClick={() => close(cur.cta!.href)} className="btn-ghost">{cur.cta.label}</button>}
                </div>
                <div className="mt-8 flex gap-2">
                  {list.map((p, i) => <button key={p.src} onClick={() => { setTouched(true); setActive(i); }} aria-label={`Poster ${i + 1}`} className={`h-1.5 rounded-full transition-all ${i === active ? 'w-10 bg-brand-cyan' : 'w-4 bg-white/25 hover:bg-white/50'}`} />)}
                </div>
              </div>

              <div className="relative order-1 h-[56svh] min-h-[340px] lg:order-2 lg:h-[72svh]">
                {list.map((p, i) => {
                  const off = ((i - active + list.length) % list.length);
                  const pos = off === 0 ? 0 : off === 1 ? 1 : off === list.length - 1 ? -1 : 2;
                  if (pos === 2 && list.length > 3) return null;
                  return (
                    <motion.button key={p.src} onClick={() => pick(i)} aria-label={i === active ? 'Open poster' : 'Show this poster'}
                      className="group absolute left-1/2 top-1/2 h-full max-w-[86%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-3xl border border-white/15 bg-navy-900 shadow-2xl shadow-black/60"
                      style={{ zIndex: 10 - Math.abs(pos), aspectRatio: '3 / 4' }}
                      animate={{ x: `calc(-50% + ${pos * 46}%)`, y: '-50%', scale: pos === 0 ? 1 : 0.78, rotate: pos * 7, opacity: pos === 0 ? 1 : 0.55, filter: pos === 0 ? 'blur(0px)' : 'blur(1px)' }}
                      transition={{ type: 'spring', stiffness: 220, damping: 28 }}>
                      <img src={p.src} alt={p.title} className="h-full w-full object-cover" onError={() => setFailed((f) => new Set(f).add(p.src))} />
                      {pos === 0 && <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs opacity-0 backdrop-blur transition group-hover:opacity-100"><Maximize2 size={12} /> Tap to view</span>}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>

          <AnimatePresence>
            {zoom && (
              <motion.div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/95 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setZoom(false)}>
                <motion.img src={cur.src} alt={cur.title} className="max-h-full max-w-full rounded-2xl object-contain" initial={{ scale: 0.85 }} animate={{ scale: 1 }} exit={{ scale: 0.85 }} />
                <button onClick={() => setZoom(false)} aria-label="Close" className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-black/50"><X size={18} /></button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
