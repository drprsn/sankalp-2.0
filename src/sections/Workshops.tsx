import { head } from '../lib/texts';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Download, ExternalLink, Gift, Hourglass, Linkedin, MapPin, Mic, Sparkles, Users, X, Zap, Brain, Palette, Trophy } from 'lucide-react';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { WORKSHOPS, WORKSHOP_SPEAKERS, type Workshop } from '../data/workshops';
import { Reveal, SectionHead } from '../components/ui';

const driveId = (u: string) => (u.match(/[?&]id=([\w-]{10,})/) || u.match(/\/d\/([\w-]{10,})/) || [])[1] || '';
const isImg = (u: string) => /lh3\.googleusercontent\.com|\.(png|jpe?g|webp|gif|svg)(\?|$)/i.test(u);
const isPdf = (u: string) => /\.pdf(\?|$)/i.test(u) || !!driveId(u);
const pdfView = (u: string) => (driveId(u) ? `https://drive.google.com/file/d/${driveId(u)}/preview` : u);

export const visibleWorkshops = () => WORKSHOPS.filter((w) => w && w.title && !w.hidden);

/** Pages of the brochure: the page images if given, else the brochure itself when it is an image. */
const pagesOf = (w: Workshop) => (w.pages?.filter(Boolean).length ? w.pages!.filter(Boolean) : w.brochure && isImg(w.brochure) ? [w.brochure] : w.poster ? [w.poster] : []);

/** Add-on workshops with their brochure. Hidden when the admin has added none. */
export function Workshops() {
  const list = visibleWorkshops();
  const [view, setView] = useState<{ w: Workshop; i: number } | null>(null);
  useEffect(() => {
    if (!view) return; document.body.style.overflow = 'hidden';
    const n = pagesOf(view.w).length;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setView(null); if (e.key === 'ArrowRight' && n) setView((v) => v && { ...v, i: (v.i + 1) % n }); if (e.key === 'ArrowLeft' && n) setView((v) => v && { ...v, i: (v.i - 1 + n) % n }); };
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', k); };
  }, [view]);
  if (!list.length) return null;
  const info = (Icon: typeof Clock, label: string, v?: string) => (v ? <div className="rounded-2xl border border-snow/15 bg-snow/[0.06] p-3"><p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-200/80"><Icon size={13} /> {label}</p><p className="mt-1 font-semibold text-snow">{v}</p></div> : null);
  return (
    <section id="workshops" className="section">
      <div className="container-x">
        <SectionHead {...head('workshops')} />
        <div className="mt-12 space-y-10">
          {list.map((w, wi) => {
            const pages = pagesOf(w);
            return (
              <Reveal key={w.title + wi}>
                <article className={`relative overflow-hidden rounded-[28px] border-[3px] border-ink p-6 text-snow shadow-[8px_8px_0_#0B1D30] sm:p-9 ${w.highlight !== false ? 'bg-gradient-to-br from-[#0E5A43] via-[#0B4636] to-[#082F25]' : 'bg-navy-800'}`}>
                  <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-orange-400/20 blur-3xl" />
                  <div className="relative grid gap-8 lg:grid-cols-[1.05fr_1fr]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {w.status && <span className="rounded-full bg-orange-500 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-snow">{w.status}</span>}
                        {w.mode && <span className="rounded-full border border-snow/25 px-3 py-1 text-[11px] font-semibold">{w.mode}</span>}
                        {w.by && <span className="text-xs text-emerald-100/80">{w.by}</span>}
                      </div>
                      <h3 className="mt-4 font-head text-4xl font-bold leading-tight sm:text-5xl">{w.title}</h3>
                      {w.tagline && <p className="mt-2 inline-block -rotate-1 rounded-md bg-orange-500 px-3 py-1 font-semibold text-snow">{w.tagline}</p>}
                      {w.about && <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-emerald-50/90">{w.about}</p>}
                      {w.note && <p className="mt-4 flex items-start gap-2 rounded-2xl border-2 border-brand-yellow bg-brand-yellow/15 p-3 text-sm font-semibold text-brand-yellow"><Sparkles size={16} className="mt-0.5 shrink-0" />{w.note}</p>}
                      <div className="mt-5 grid grid-cols-2 gap-3">
                        {info(CalendarDays, 'Date', w.date)}{info(Clock, 'Time', w.time)}{info(Hourglass, 'Duration', w.duration)}{info(MapPin, 'Venue', w.venue)}
                      </div>
                      {w.audience && <p className="mt-4 flex items-center gap-2 text-sm text-emerald-50"><Users size={15} className="text-brand-yellow" /> {w.audience}</p>}
                      {w.speaker && <p className="mt-2 flex items-center gap-2 text-sm text-emerald-50"><Mic size={15} className="text-brand-yellow" /> <b>{w.speaker}</b>{w.speakerRole ? <span className="opacity-80">· {w.speakerRole}</span> : null}</p>}
                      {w.prize && <p className="mt-2 flex items-center gap-2 text-sm text-emerald-50"><Gift size={15} className="text-brand-yellow" /> {w.prize}</p>}
                      {!!w.topics?.length && <ul className="mt-5 flex flex-wrap gap-2">{w.topics.map((t, i) => <li key={t} className="rounded-full bg-snow/10 px-3 py-1 text-xs font-semibold"><span className="mr-1 font-mono text-orange-300">{String(i + 1).padStart(2, '0')}</span>{t}</li>)}</ul>}
                      <div className="mt-6 flex flex-wrap gap-2">
                        {pages.length > 0 && <button type="button" onClick={() => setView({ w, i: 0 })} className="rounded-xl border-2 border-ink bg-brand-yellow px-4 py-2 text-sm font-bold text-ink shadow-[3px_3px_0_#0B1D30]">View brochure</button>}
                        {w.brochure && <a href={w.brochure} target="_blank" rel="noreferrer" download className="inline-flex items-center gap-1.5 rounded-xl border-2 border-snow/40 px-4 py-2 text-sm font-semibold"><Download size={15} /> Download brochure</a>}
                        {w.register && <a href={w.register} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border-2 border-snow/40 px-4 py-2 text-sm font-semibold"><ExternalLink size={15} /> Register</a>}
                        {w.link && <a href={w.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl px-2 py-2 text-sm text-emerald-100 underline">{w.contact || w.link}</a>}
                      </div>
                    </div>
                    {pages.length > 0 ? (
                      <BrochureDeck pages={pages} title={w.title} onOpen={(i) => setView({ w, i })} />
                    ) : w.brochure && isPdf(w.brochure) ? <iframe src={pdfView(w.brochure)} title={`${w.title} brochure`} className="h-[520px] w-full rounded-2xl bg-snow" /> : null}
                  </div>
                </article>
                {!!w.why?.length && <WhyBand title={w.whyTitle || 'Why this workshop?'} lines={w.why} />}
              </Reveal>
            );
          })}
        </div>
        <Speakers />
      </div>
      {view && (() => {
        const pages = pagesOf(view.w); const n = pages.length;
        return (
          <div className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-black/85 p-3" role="dialog" aria-modal="true" onClick={() => setView(null)}>
            <div className="flex w-full max-w-md items-center justify-between pb-2 text-snow" onClick={(e) => e.stopPropagation()}>
              <p className="text-sm font-semibold">{view.w.title} · page {view.i + 1} of {n}</p>
              <div className="flex gap-2">{view.w.brochure && <a href={view.w.brochure} download target="_blank" rel="noreferrer" className="rounded-full bg-snow/15 px-3 py-1.5 text-xs font-semibold"><Download size={13} className="inline" /> PDF</a>}
                <button onClick={() => setView(null)} className="rounded-full bg-snow/15 p-1.5" aria-label="Close"><X size={16} /></button></div>
            </div>
            <div className="relative flex min-h-0 flex-1 items-center" onClick={(e) => e.stopPropagation()}>
              {n > 1 && <button onClick={() => setView({ ...view, i: (view.i - 1 + n) % n })} className="absolute -left-2 z-10 rounded-full bg-snow/20 p-2 text-snow sm:-left-14" aria-label="Previous page"><ChevronLeft /></button>}
              <img src={pages[view.i]} alt={`Brochure page ${view.i + 1}`} className="max-h-[86vh] w-auto rounded-xl" />
              {n > 1 && <button onClick={() => setView({ ...view, i: (view.i + 1) % n })} className="absolute -right-2 z-10 rounded-full bg-snow/20 p-2 text-snow sm:-right-14" aria-label="Next page"><ChevronRight /></button>}
            </div>
          </div>
        );
      })()}
    </section>
  );
}

/** Small highlighted link to the workshop, for the hero. */
export function WorkshopCallout() {
  const w = visibleWorkshops().find((x) => x.highlight !== false);
  if (!w) return null;
  return (
    <a href="#workshops" className="group inline-flex max-w-full items-center gap-3 rounded-2xl border-[3px] border-ink bg-[#0E5A43] py-2 pl-2 pr-4 text-snow shadow-[4px_4px_0_#0B1D30] transition hover:-translate-y-0.5">
      {w.pages?.[0] && <img src={w.pages[0]} alt="" className="h-12 w-8 rounded-md object-cover object-top" />}
      <span className="min-w-0 text-left">
        <span className="block text-[10px] font-bold uppercase tracking-widest text-orange-300">Workshop · part of the hackathon</span>
        <span className="block truncate text-sm font-semibold">{w.title.split(' — ')[0]} · {[w.date, w.time].filter(Boolean).join(', ')}</span>
      </span>
      <ChevronRight size={16} className="shrink-0 transition group-hover:translate-x-0.5" />
    </a>
  );
}

/** Brochure pages as a fanned 3D deck: the front page in the middle, the rest tilted behind; turns by itself, swipe or tap to move, tap the front page to open it. */
function BrochureDeck({ pages, title, onOpen }: { pages: string[]; title: string; onOpen: (i: number) => void }) {
  const n = pages.length; const [i, setI] = useState(0); const [hold, setHold] = useState(false);
  const [narrow, setNarrow] = useState(typeof window !== 'undefined' && window.innerWidth < 640);
  useEffect(() => { const f = () => setNarrow(window.innerWidth < 640); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  useEffect(() => { if (hold || n < 2) return; const t = setInterval(() => setI((x) => (x + 1) % n), 3200); return () => clearInterval(t); }, [hold, n]);
  const go = (d: number) => { setHold(true); setI((x) => (x + d + n) % n); };
  return (
    <div className="relative select-none" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <div className="relative mx-auto h-[440px] w-full max-w-[520px] sm:h-[500px]" style={{ perspective: 1300 }}>
        {pages.map((p, k) => {
          let o = k - i; if (o > n / 2) o -= n; if (o < -n / 2) o += n; const a = Math.abs(o);
          return (
            <motion.button key={p} type="button" aria-label={o === 0 ? `Open brochure page ${k + 1}` : `Show brochure page ${k + 1}`}
              onClick={() => (o === 0 ? onOpen(k) : go(o))}
              drag={o === 0 ? 'x' : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.4}
              onDragEnd={(_, info) => { if (info.offset.x < -50) go(1); else if (info.offset.x > 50) go(-1); }}
              className="absolute left-1/2 top-1/2 overflow-hidden rounded-2xl border-[3px] border-ink bg-snow shadow-[0_24px_50px_rgba(0,0,0,.45)]"
              style={{ width: 236, marginLeft: -118, marginTop: -210, transformStyle: 'preserve-3d' }}
              animate={{ x: o * (narrow ? 64 : 128), rotateY: -o * 32, rotateZ: o * 3, scale: 1 - a * 0.15, zIndex: 20 - a, opacity: a > 2 ? 0 : 1 - a * 0.18, filter: a ? 'brightness(.75)' : 'brightness(1)' }}
              transition={{ type: 'spring', stiffness: 170, damping: 22 }}>
              <img src={p} alt={`${title} brochure page ${k + 1}`} draggable={false} className="block h-auto w-full" />
              {o === 0 && <span className="absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/65 px-3 py-1 text-[10px] font-semibold text-snow">Tap to open · {k + 1}/{n}</span>}
            </motion.button>
          );
        })}
      </div>
      {n > 1 && <div className="mt-1 flex items-center justify-center gap-3">
        <button type="button" onClick={() => go(-1)} className="rounded-full border-2 border-snow/40 p-1.5 text-snow" aria-label="Previous page"><ChevronLeft size={16} /></button>
        {pages.map((_, k) => <button key={k} type="button" onClick={() => { setHold(true); setI(k); }} aria-label={`Page ${k + 1}`} className={`h-2 rounded-full transition-all ${k === i ? 'w-7 bg-orange-400' : 'w-2 bg-snow/40'}`} />)}
        <button type="button" onClick={() => go(1)} className="rounded-full border-2 border-snow/40 p-1.5 text-snow" aria-label="Next page"><ChevronRight size={16} /></button>
      </div>}
    </div>
  );
}

const WHY_ICONS = [Zap, Palette, Brain, Trophy];
/** “Why this workshop?” — short lines to build excitement. */
function WhyBand({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="mt-8">
      <h3 className="text-center font-head text-3xl font-bold sm:text-4xl">{title.replace(/\?$/, '')}<span className="text-orange-500">?</span></h3>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {lines.map((l, k) => { const I = WHY_ICONS[k % WHY_ICONS.length]; return (
          <motion.div key={k} initial={{ opacity: 0, y: 24, rotate: k % 2 ? 2 : -2 }} whileInView={{ opacity: 1, y: 0, rotate: k % 2 ? 1 : -1 }} viewport={{ once: true, margin: '-40px' }} transition={{ delay: k * 0.1, type: 'spring', stiffness: 140, damping: 16 }}
            whileHover={{ rotate: 0, y: -4 }}
            className={`rounded-2xl border-[3px] border-ink p-5 shadow-[5px_5px_0_#0B1D30] ${['bg-brand-yellow', 'bg-[#BDF5D9]', 'bg-[#FFD9C2]', 'bg-[#CFE6FF]'][k % 4]}`}>
            <div className="flex items-center justify-between"><span className="grid h-11 w-11 place-items-center rounded-xl border-2 border-ink bg-snow"><I size={20} className="text-ink" /></span><span className="font-head text-4xl font-bold text-ink/20">{String(k + 1).padStart(2, '0')}</span></div>
            <p className="mt-3 font-semibold leading-snug text-ink">{l}</p>
          </motion.div>); })}
      </div>
    </div>
  );
}

/** Workshop speakers (Admin → Content → Workshop speakers). Shown only here. */
function Speakers() {
  const list = WORKSHOP_SPEAKERS.filter((x) => x && x.name && !x.hidden);
  if (!list.length) return null;
  return (
    <div className="mt-14">
      <p className="text-center text-xs font-bold uppercase tracking-[.25em] text-orange-600">Meet the speaker{list.length === 1 ? '' : 's'}</p>
      <h3 className="mt-2 text-center font-head text-3xl font-bold sm:text-4xl">Learn from the people who design for a living</h3>
      <div className={`mx-auto mt-8 grid gap-6 ${list.length === 1 ? 'max-w-md' : list.length === 2 ? 'max-w-3xl sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
        {list.map((x, k) => (
          <Reveal key={x.name + k} delay={k * 0.08}>
            <article className="card h-full text-center">
              <div className="relative mx-auto h-36 w-36">
                <div className="absolute inset-0 rotate-6 rounded-[28px] bg-orange-400" />
                <div className="absolute inset-0 -rotate-3 overflow-hidden rounded-[28px] border-[3px] border-ink bg-[#0E5A43]">
                  {x.photo ? <img src={x.photo} alt={x.name} loading="lazy" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center font-head text-5xl font-bold text-snow">{x.name.split(/\s+/).map((y) => y[0]).slice(0, 2).join('')}</span>}
                </div>
              </div>
              <h4 className="mt-5 font-head text-xl font-bold">{x.name}</h4>
              {(x.role || x.org) && <p className="text-sm text-slate-500">{[x.role, x.org].filter(Boolean).join(' · ')}</p>}
              {x.topic && <p className="mx-auto mt-3 inline-block rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-800">{x.topic}</p>}
              {x.bio && <p className="mt-3 text-sm leading-relaxed text-slate-600">{x.bio}</p>}
              {x.link && <a href={x.link} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-cyan underline">{/linkedin/i.test(x.link) ? <Linkedin size={14} /> : <ExternalLink size={14} />} Profile</a>}
            </article>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
