import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { Camera, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { GALLERY, type Shot } from '../data/gallery';
import { Reveal, SectionHead } from '../components/ui';

const EXTS = ['jpg', 'jpeg', 'JPG', 'JPEG', 'png', 'webp'];
const ACCENT: Record<string, string> = { Winners: '#FFD166', Evaluation: '#FEAAC0', Moments: '#FF6B8B' };
const PAGE = 18;

/** Tries .jpg, .jpeg, .png … until the file loads; shows a placeholder if none exists. */
function Img({ shot, className = '', contain = false }: { shot: Shot; className?: string; contain?: boolean }) {
  const hasExt = /\.\w{3,4}$/.test(shot.src);
  const [k, setK] = useState(0);
  useEffect(() => setK(0), [shot.src]);
  const src = hasExt ? shot.src : `${shot.src}.${EXTS[k]}`;
  if (k >= (hasExt ? 1 : EXTS.length)) {
    return <div className={`grid place-items-center bg-gradient-to-br from-navy-700 to-ink ${className}`}><Camera className="text-slate-500" /></div>;
  }
  return <img src={src} alt={shot.caption} loading="lazy" draggable={false} onError={() => setK((x) => x + 1)} className={`${contain ? 'object-contain' : 'object-cover'} ${className}`} />;
}

export function Gallery() {
  const cats = useMemo(() => ['All', ...Array.from(new Set(GALLERY.map((g) => g.category)))], []);
  const [cat, setCat] = useState('All');
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<number | null>(null);
  const [dir, setDir] = useState(1);
  const list = useMemo(() => GALLERY.filter((g) => cat === 'All' || g.category === cat), [cat]);
  useEffect(() => setShown(PAGE), [cat]);

  const go = useCallback((d: number) => { setDir(d); setOpen((o) => (o === null ? o : (o + d + list.length) % list.length)); }, [list.length]);
  useEffect(() => {
    if (open === null) return;
    document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', k); };
  }, [open, go]);
  const onDragEnd = (_: unknown, i: PanInfo) => { if (i.offset.x < -60) go(1); else if (i.offset.x > 60) go(-1); };
  const cur = open !== null ? list[open] : null;

  return (
    <section id="gallery" className="section">
      <div className="container-x">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHead eyebrow="09 · Gallery" title={<>Moments from <span className="text-gradient">SANKALP 2025</span></>} lead="Winners, the jury at work and 24 hours of building — from the first edition." />
          <Reveal className="-mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
            {cats.map((c) => (
              <button key={c} onClick={() => setCat(c)} className={`relative shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${cat === c ? 'text-ink' : 'border border-white/15 text-slate-300 hover:text-white'}`}>
                {cat === c && <motion.span layoutId="gal-pill" className="absolute inset-0 rounded-full bg-white" />}
                <span className="relative">{c} <span className="opacity-60">{c === 'All' ? GALLERY.length : GALLERY.filter((g) => g.category === c).length}</span></span>
              </button>
            ))}
          </Reveal>
        </div>

        <motion.div layout className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {list.slice(0, shown).map((s, i) => (
              <motion.button layout key={s.src} onClick={() => { setDir(1); setOpen(i); }}
                initial={{ opacity: 0, scale: 0.9, y: 20 }} whileInView={{ opacity: 1, scale: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.45, delay: (i % PAGE) * 0.03 }}
                className={`group relative overflow-hidden rounded-2xl border border-white/10 bg-navy-900`}
                aria-label={`Open photo ${i + 1}`}>
                <Img shot={s} className={`h-full w-full transition duration-700 group-hover:scale-110 aspect-[4/3]`} />
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
                <span className="pointer-events-none absolute bottom-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink opacity-0 transition group-hover:opacity-100" style={{ background: ACCENT[s.category] ?? '#fff' }}>{s.category}</span>
              </motion.button>
            ))}
          </AnimatePresence>
        </motion.div>
        {shown < list.length && (
          <div className="mt-8 text-center"><button onClick={() => setShown((x) => x + PAGE)} className="btn-ghost">Show more photos ({list.length - shown} more)</button></div>
        )}
      </div>

      <AnimatePresence>
        {cur && open !== null && (
          <motion.div className="fixed inset-0 z-[70] flex flex-col bg-black/95 backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex items-center justify-between gap-3 p-4 text-sm text-slate-300">
              <span><span className="rounded-full px-2 py-0.5 text-[11px] font-bold text-ink" style={{ background: ACCENT[cur.category] ?? '#fff' }}>{cur.category}</span> <span className="ml-2 font-mono">{open + 1} / {list.length}</span></span>
              <button onClick={() => setOpen(null)} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full border border-white/20 hover:bg-white/10"><X size={18} /></button>
            </div>
            <div className="relative flex-1 overflow-hidden">
              <AnimatePresence initial={false} custom={dir} mode="popLayout">
                <motion.div key={cur.src} custom={dir} className="absolute inset-0 px-2 sm:px-20"
                  variants={{ enter: (d: number) => ({ x: d > 0 ? 120 : -120, opacity: 0 }), center: { x: 0, opacity: 1 }, exit: (d: number) => ({ x: d > 0 ? -120 : 120, opacity: 0 }) }}
                  initial="enter" animate="center" exit="exit" transition={{ duration: 0.3 }} drag="x" dragConstraints={{ left: 0, right: 0 }} onDragEnd={onDragEnd}>
                  <Img shot={cur} contain className="h-full w-full" />
                </motion.div>
              </AnimatePresence>
              <button onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/50 hover:bg-white/10"><ChevronLeft /></button>
              <button onClick={() => go(1)} aria-label="Next photo" className="absolute right-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/50 hover:bg-white/10"><ChevronRight /></button>
            </div>
            <p className="p-4 text-center text-sm text-slate-300">{cur.caption}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
