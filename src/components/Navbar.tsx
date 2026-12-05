import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NAV } from '../config/event';
import { RegisterButton } from './RegisterButton';

export function Logo({ className = 'h-11 w-11' }: { className?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-white p-[3px] shadow-lg shadow-black/40 ring-1 ring-white/20 ${className}`}>
      <img src="/logos/sankalp-logo-sm.webp" alt="SANKALP 2.0 logo" className="h-full w-full rounded-full object-contain" width={160} height={160} />
    </span>
  );
}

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

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${scrolled ? 'border-b border-white/10 bg-ink/85 backdrop-blur-xl' : 'bg-transparent'}`}>
        <motion.div style={{ scaleX: progress }} className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-brand-cyan via-brand-blue to-brand-lime" />
        <nav className="container-x flex h-[72px] items-center justify-between gap-4" aria-label="Main">
          <a href="#top" className="flex items-center gap-3" aria-label="SANKALP 2.0 home">
            <Logo />
            <span className="leading-tight">
              <span className="block font-display text-lg font-bold tracking-tight">SANKALP <span className="text-brand-cyan">2.0</span></span>
              <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">MVGR · 2027</span>
            </span>
          </a>

          <ul className="hidden items-center gap-0.5 xl:flex">
            {NAV.map((n) => (
              <li key={n.href}>
                <a href={n.href} className={`relative rounded-full px-3 py-2 text-sm transition ${active === n.href ? 'text-white' : 'text-slate-400 hover:text-white'}`}>
                  {active === n.href && <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-full bg-white/10" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
                  {n.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="hidden xl:block"><RegisterButton now={now} compact /></div>

          <button className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-ink/40 xl:hidden" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}>
            <Menu size={20} />
          </button>
        </nav>
      </header>

      {/* Mobile menu lives OUTSIDE the header so it always covers the full screen (fixes the overlap on phones). */}
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog" aria-modal="true" aria-label="Menu"
            className="fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-ink xl:hidden"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
          >
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,#12306b_0%,#050B1A_65%)]" />
            <div className="container-x relative flex h-[72px] shrink-0 items-center justify-between">
              <a href="#top" onClick={() => setOpen(false)} className="flex items-center gap-3"><Logo /><span className="font-display text-lg font-bold">SANKALP <span className="text-brand-cyan">2.0</span></span></a>
              <button className="grid h-11 w-11 place-items-center rounded-full border border-white/15" onClick={() => setOpen(false)} aria-label="Close menu"><X size={20} /></button>
            </div>
            <ul className="container-x relative mt-4 flex flex-col">
              {NAV.map((n, i) => (
                <motion.li key={n.href} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.03 * i }}>
                  <a href={n.href} onClick={() => setOpen(false)} className={`flex items-baseline gap-4 border-b border-white/10 py-3.5 font-display text-2xl font-semibold ${active === n.href ? 'text-brand-cyan' : 'text-white'}`}>
                    <span className="w-6 font-mono text-xs text-brand-cyan">{String(i + 1).padStart(2, '0')}</span>{n.label}
                  </a>
                </motion.li>
              ))}
            </ul>
            <div className="container-x relative my-8" onClick={() => setOpen(false)}><RegisterButton now={now} /></div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
