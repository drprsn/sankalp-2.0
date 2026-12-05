import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { Camera, ChevronLeft, ChevronRight, Expand, Pause, Play, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { GALLERY, type Shot } from '../data/gallery';
import { Reveal, SectionHead } from '../components/ui';

const CATS = ['All', ...Array.from(new Set(GALLERY.map((g) => g.category)))];
const ACCENT: Record<string, string> = { Winners: '#FFD166', 'Teams at work': '#38E1FF', Organisers: '#B8FF5C', Moments: '#FF6B8B' };

/** Shows the photo, or a styled placeholder until the file is added to /public/gallery. */
function Photo({ shot, className = '', cover = true }: { shot: Shot; className?: string; cover?: boolean }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [shot.src]);
  if (failed) {
    const c = ACCENT[shot.category] ?? '#38E1FF';
    return (
      <div className={`relative grid place-items-center overflow-hidden bg-gradient-to-br from-navy-700 via-navy-900 to-ink ${className}`}>
        <div className="grid-bg absolute inset-0 opacity-70" />
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full opacity-30 blur-3xl" style={{ background: c }} />
        <div className="relative flex flex-col items-center gap-3 px-6 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-2xl border border-white/15 bg-white/5"><Camera size={28} style={{ color: c }} /></span>
          <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-slate-400">Photo coming soon</span>
        </div>
      </div>
    );
  }
  return <img src={shot.src} alt={shot.caption} loading="lazy" draggable={false} onError={() => setFailed(true)} className={`${cover ? 'object-cover' : 'object-contain'} ${className}`} />;
}

export function Gallery() {
  const [cat, setCat] = useState('All');
  const shots = useMemo(() => GALLERY.filter((g) => cat === 'All' || g.category === cat), [cat]);
  const [[i, dir], setI] = useState<[number, number]>([0, 1]);
  const [playing, setPlaying] = useState(true);
  const [hover, setHover] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const idx = shots.length ? ((i % shots.length) + shots.length) % shots.length : 0;
  const go = useCallback((d: number) => setI(([n]) => [n + d, d]), []);

  useEffect(() => setI([0, 1]), [cat]);
  useEffect(() => {
    if (!playing || hover || lightbox || shots.length < 2) return;
    const id = window.setInterval(() => go(1), 4500);
    return () => window.clearInterval(id);
  }, [playing, hover, lightbox, shots.length, go]);
  useEffect(() => {
    if (!lightbox) return;
    document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setLightbox(false); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', k); };
  }, [lightbox, go]);

  const onDragEnd = (_: unknown, info: PanInfo) => { if (info.offset.x < -60) go(1); else if (info.offset.x > 60) go(-1); };
  const shot = shots[idx];
  if (!shot) return null;

  return (
    <section id="gallery" className="section overflow-hidden">
      <div className="container-x">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHead eyebrow="09 · Gallery" title={<>Moments from <span className="text-gradient">SANKALP</span></>} lead="Winners, teams at work, organisers and the energy of 24 hours — from past editions." />
          <Reveal className="-mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
            {CATS.map((c) => (
              <button key={c} onClick={() => setCat(c)} className={`relative shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${cat === c ? 'text-ink' : 'border border-white/15 text-slate-300 hover:text-white'}`}>
                {cat === c && <motion.span layoutId="gal-pill" className="absolute inset-0 rounded-full bg-white" />}
                <span className="relative">{c}</span>
              </button>
            ))}
          </Reveal>
        </div>

        <Reveal className="mt-10">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-white/10 bg-navy-900 sm:aspect-[16/9]" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
            <AnimatePresence initial={false} custom={dir} mode="popLayout">
              <motion.div
                key={cat + idx} custom={dir} className="absolute inset-0 cursor-grab active:cursor-grabbing"
                variants={{ enter: (d: number) => ({ x: d > 0 ? '100%' : '-100%', opacity: 0.4 }), center: { x: 0, opacity: 1 }, exit: (d: number) => ({ x: d > 0 ? '-30%' : '30%', opacity: 0 }) }}
                initial="enter" animate="center" exit="exit" transition={{ type: 'spring', stiffness: 260, damping: 32 }}
                drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.2} onDragEnd={onDragEnd}
              >
                <Photo shot={shot} className="h-full w-full" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-ink via-ink/60 to-transparent" />
              </motion.div>
            </AnimatePresence>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-8">
              <motion.div key={'c' + cat + idx} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                <span className="rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-ink" style={{ background: ACCENT[shot.category] }}>{shot.category}</span>
                <p className="mt-2 font-display text-xl font-semibold sm:text-3xl">{shot.caption}</p>
              </motion.div>
              <span className="shrink-0 font-mono text-xs text-slate-300">{String(idx + 1).padStart(2, '0')} / {String(shots.length).padStart(2, '0')}</span>
            </div>

            <div className="absolute right-4 top-4 flex gap-2">
              <button onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause slideshow' : 'Play slideshow'} className="grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-ink/60 backdrop-blur hover:bg-ink/80">{playing ? <Pause size={16} /> : <Play size={16} />}</button>
              <button onClick={() => setLightbox(true)} aria-label="View full screen" className="grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-ink/60 backdrop-blur hover:bg-ink/80"><Expand size={16} /></button>
            </div>
            {shots.length > 1 && (
              <>
                <button onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-ink/60 backdrop-blur transition hover:scale-105 hover:bg-ink/80 sm:left-5"><ChevronLeft /></button>
                <button onClick={() => go(1)} aria-label="Next photo" className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-ink/60 backdrop-blur transition hover:scale-105 hover:bg-ink/80 sm:right-5"><ChevronRight /></button>
              </>
            )}
            {playing && !hover && shots.length > 1 && (
              <motion.div key={'p' + cat + idx} className="absolute inset-x-0 top-0 h-[3px] origin-left bg-gradient-to-r from-brand-cyan to-brand-lime" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 4.5, ease: 'linear' }} />
            )}
          </div>

          <div className="-mx-5 mt-4 flex gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
            {shots.map((s, n) => (
              <button key={s.src} onClick={() => setI([n, n > idx ? 1 : -1])} aria-label={`Show ${s.caption}`}
                className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition sm:h-20 sm:w-32 ${n === idx ? 'border-brand-cyan' : 'border-transparent opacity-50 hover:opacity-90'}`}>
                <Photo shot={s} className="h-full w-full" />
              </button>
            ))}
          </div>
        </Reveal>
      </div>

      <AnimatePresence>
        {lightbox && (
          <motion.div className="fixed inset-0 z-[70] flex flex-col bg-black/95" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex items-center justify-between p-4 text-sm text-slate-300">
              <span>{shot.caption}</span>
              <button onClick={() => setLightbox(false)} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full border border-white/20"><X size={18} /></button>
            </div>
            <motion.div className="relative flex-1" drag="x" dragConstraints={{ left: 0, right: 0 }} onDragEnd={onDragEnd}>
              <Photo key={shot.src} shot={shot} cover={false} className="absolute inset-0 h-full w-full" />
            </motion.div>
            <div className="flex justify-center gap-3 p-4">
              <button onClick={() => go(-1)} aria-label="Previous" className="grid h-12 w-12 place-items-center rounded-full border border-white/20"><ChevronLeft /></button>
              <button onClick={() => go(1)} aria-label="Next" className="grid h-12 w-12 place-items-center rounded-full border border-white/20"><ChevronRight /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
