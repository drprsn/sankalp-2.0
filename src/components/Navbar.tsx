import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NAV } from '../config/event';
import { RegisterButton } from './RegisterButton';

export function Navbar({ now }: { now: number }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState('');
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive('#' + e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    NAV.forEach((n) => { const el = document.querySelector(n.href); if (el) io.observe(el); });
    return () => { window.removeEventListener('scroll', onScroll); io.disconnect(); };
  }, []);

  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; }, [open]);

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${scrolled ? 'border-b border-white/10 bg-ink/75 backdrop-blur-xl' : 'bg-transparent'}`}>
      <motion.div style={{ scaleX: progress }} className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-brand-cyan via-brand-blue to-brand-lime" />
      <nav className="container-x flex h-[72px] items-center justify-between gap-4" aria-label="Main">
        <a href="#top" className="flex items-center gap-3" aria-label="SANKALP 2.0 home">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-white p-1 shadow-lg shadow-black/30">
            <img src="/logos/mvgr-logo-sm.png" alt="MVGR College of Engineering logo" className="h-full w-full object-contain" />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-lg font-bold tracking-tight">SANKALP <span className="text-brand-cyan">2.0</span></span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">MVGR · 2027</span>
          </span>
        </a>

        <ul className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <li key={n.href}>
              <a href={n.href} className={`relative rounded-full px-3 py-2 text-sm transition ${active === n.href ? 'text-white' : 'text-slate-400 hover:text-white'}`}>
                {active === n.href && <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-full bg-white/10" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
                {n.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden lg:block"><RegisterButton now={now} compact /></div>

        <button className="grid h-11 w-11 place-items-center rounded-full border border-white/15 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
          <Menu size={20} />
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 flex flex-col bg-ink/95 backdrop-blur-xl lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="container-x flex h-[72px] items-center justify-end">
              <button className="grid h-11 w-11 place-items-center rounded-full border border-white/15" onClick={() => setOpen(false)} aria-label="Close menu"><X size={20} /></button>
            </div>
            <ul className="container-x mt-6 flex flex-col gap-2">
              {NAV.map((n, i) => (
                <motion.li key={n.href} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * i }}>
                  <a href={n.href} onClick={() => setOpen(false)} className="flex items-baseline gap-4 border-b border-white/10 py-4 font-display text-3xl font-semibold">
                    <span className="font-mono text-xs text-brand-cyan">0{i + 1}</span>{n.label}
                  </a>
                </motion.li>
              ))}
            </ul>
            <div className="container-x mt-8" onClick={() => setOpen(false)}><RegisterButton now={now} /></div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
