import { AnimatePresence, motion } from 'framer-motion';
import { Mail, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { FAQ, LINKS } from '../config/event';
import { Reveal, SectionHead } from '../components/ui';

const TAGS = ['All', ...Array.from(new Set(FAQ.map((f) => f.tag)))];

export function Faq() {
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('All');
  const [open, setOpen] = useState<string | null>(null);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return FAQ.filter((f) => (tag === 'All' || f.tag === tag) && (!s || (f.q + ' ' + f.a).toLowerCase().includes(s)));
  }, [q, tag]);

  return (
    <section id="faq" className="section">
      <div className="container-x max-w-4xl">
        <SectionHead center eyebrow="10 · FAQ" title={<>Questions? <span className="text-gradient">Answered.</span></>} />

        <Reveal className="mt-10">
          <label className="relative block">
            <Search size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" />
            <span className="sr-only">Search questions</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search — e.g. fee, team, AI, food…" className="w-full rounded-full border border-white/15 bg-white/5 py-4 pl-14 pr-5 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/60 focus:outline-none" />
          </label>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {TAGS.map((t) => (
              <button key={t} onClick={() => setTag(t)} className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${tag === t ? 'bg-white text-ink' : 'border border-white/15 text-slate-300 hover:text-white'}`}>{t}</button>
            ))}
          </div>
        </Reveal>

        <ul className="mt-8 space-y-3">
          {list.map((f) => {
            const isOpen = open === f.q;
            return (
              <motion.li layout key={f.q} className={`rounded-2xl border transition ${isOpen ? 'border-brand-cyan/40 bg-white/[0.06]' : 'border-white/10 bg-white/[0.03] hover:border-white/25'}`}>
                <button onClick={() => setOpen(isOpen ? null : f.q)} aria-expanded={isOpen} className="flex w-full items-center gap-4 p-5 text-left">
                  <span className="flex-1 font-medium">{f.q}</span>
                  <motion.span animate={{ rotate: isOpen ? 45 : 0 }} className="text-brand-cyan"><Plus size={20} /></motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden px-5 pb-5 text-sm leading-relaxed text-slate-300">
                      {f.a}
                    </motion.p>
                  )}
                </AnimatePresence>
              </motion.li>
            );
          })}
          {list.length === 0 && <li className="py-10 text-center text-slate-400">No matching question. Write to us — we’ll answer.</li>}
        </ul>

        <Reveal className="mt-10 text-center text-sm text-slate-400">
          Still have a question? <a href={`mailto:${LINKS.email}`} className="inline-flex items-center gap-1.5 font-semibold text-brand-cyan hover:underline"><Mail size={14} />{LINKS.email}</a>
        </Reveal>
      </div>
    </section>
  );
}
