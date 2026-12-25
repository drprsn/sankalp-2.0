import { head } from '../lib/texts';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Download, ExternalLink, Gift, Hourglass, MapPin, Mic, Sparkles, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { WORKSHOPS, type Workshop } from '../data/workshops';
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
                      <div className="-mx-2 flex snap-x items-start gap-3 overflow-x-auto px-2 pb-2 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded [&::-webkit-scrollbar-thumb]:bg-snow/30">
                        {pages.map((p, i) => (
                          <button key={p} type="button" onClick={() => setView({ w, i })} className="group relative shrink-0 snap-start overflow-hidden rounded-2xl border-2 border-snow/20 transition hover:border-brand-yellow" style={{ width: i === 0 ? 230 : 190 }}>
                            <img src={p} alt={`${w.title} brochure page ${i + 1}`} loading="lazy" className="h-auto w-full" />
                            <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold">{i + 1}/{pages.length}</span>
                          </button>
                        ))}
                      </div>
                    ) : w.brochure && isPdf(w.brochure) ? <iframe src={pdfView(w.brochure)} title={`${w.title} brochure`} className="h-[520px] w-full rounded-2xl bg-snow" /> : null}
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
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
