import { AnimatePresence, motion } from 'framer-motion';
import { Globe, Linkedin, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { FUNCTIONS, TEAM, type Member } from '../data/team';
import { Reveal, SectionHead } from '../components/ui';

const initials = (name: string) => {
  const w = name.replace(/^(Dr|Mr|Ms|Mrs|Prof|Sri|Smt)\.?\s*/i, '').split(/[\s.]+/).filter(Boolean);
  return ((w[0]?.[0] ?? '') + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase();
};

function Avatar({ m }: { m: Member }) {
  const [failed, setFailed] = useState(false);
  const link = m.website || m.linkedin;
  const inner = (
    <div className="relative mx-auto h-28 w-28 sm:h-36 sm:w-36">
      <div className="absolute -inset-1 rounded-full bg-gradient-to-br from-brand-cyan via-brand-blue to-brand-lime opacity-50 blur-sm transition duration-500 group-hover:opacity-100 group-hover:blur-md" />
      <div className="relative h-full w-full overflow-hidden rounded-full border-2 border-white/25 bg-navy-800">
        {m.photo && !failed ? (
          <img src={m.photo} alt={m.name} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-110" />
        ) : (
          <span className="grid h-full w-full place-items-center bg-gradient-to-br from-navy-700 to-navy-900 font-display text-3xl font-bold text-brand-cyan">{initials(m.name)}</span>
        )}
      </div>
    </div>
  );
  return link ? <a href={link} target="_blank" rel="noopener noreferrer" aria-label={`${m.name} — profile`}>{inner}</a> : inner;
}

function Card({ m, i }: { m: Member; i: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.4) }}
      className="group card card-hover flex flex-col items-center !p-4 text-center sm:!p-6">
      <Avatar m={m} />
      <h3 className="mt-4 font-display text-base font-semibold leading-tight sm:text-lg">{m.name}</h3>
      <p className="mt-1 text-xs text-brand-cyan sm:text-sm">{m.role}</p>
      {m.dept && <p className="mt-1 text-[11px] leading-snug text-slate-400 sm:text-xs">{m.dept}</p>}
      {(m.linkedin || m.website) && (
        <div className="mt-auto flex gap-2 pt-3">
          {m.linkedin && <a href={m.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${m.name} on LinkedIn`} className="grid h-8 w-8 place-items-center rounded-full border border-white/15 text-slate-300 transition hover:border-[#0A66C2] hover:bg-[#0A66C2] hover:text-white"><Linkedin size={14} /></a>}
          {m.website && <a href={m.website} target="_blank" rel="noopener noreferrer" aria-label={`${m.name} — website`} className="grid h-8 w-8 place-items-center rounded-full border border-white/15 text-slate-300 transition hover:border-brand-cyan hover:bg-brand-cyan hover:text-ink"><Globe size={14} /></a>}
        </div>
      )}
    </motion.div>
  );
}

export function Team() {
  const [tab, setTab] = useState(TEAM[0].id);
  const active = TEAM.find((g) => g.id === tab) ?? TEAM[0];

  return (
    <section id="team" className="section">
      <div className="container-x">
        <SectionHead center eyebrow="10 · The people" title={<>Meet the <span className="text-gradient">organising team</span></>} lead="Leadership, faculty and students who make SANKALP happen. Tap a photo to open their profile." />

        <Reveal className="-mx-5 mt-10 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0 [&::-webkit-scrollbar]:hidden">
          {TEAM.map((g) => (
            <button key={g.id} onClick={() => setTab(g.id)} className={`relative shrink-0 rounded-full px-4 py-2.5 text-sm font-semibold transition ${tab === g.id ? 'text-ink' : 'border border-white/15 text-slate-300 hover:text-white'}`}>
              {tab === g.id && <motion.span layoutId="team-pill" className="absolute inset-0 rounded-full bg-gradient-to-r from-brand-cyan to-brand-blue" />}
              <span className="relative">{g.short}{g.members.length > 0 && <span className="ml-1.5 opacity-60">{g.members.length}</span>}</span>
            </button>
          ))}
        </Reveal>

        <AnimatePresence mode="wait">
          <motion.div key={active.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-10">
            <div className="mb-8 text-center">
              <h3 className="font-display text-2xl font-semibold">{active.title}</h3>
              {active.subtitle && <p className="mt-1 text-sm text-slate-400">{active.subtitle}</p>}
            </div>
            {active.members.length > 0 ? (
              <div className={`mx-auto grid gap-3 sm:gap-5 ${({ 1: 'max-w-xs grid-cols-1', 2: 'max-w-xl grid-cols-2', 3: 'max-w-4xl grid-cols-2 sm:grid-cols-3', 4: 'max-w-5xl grid-cols-2 lg:grid-cols-4' } as Record<number, string>)[active.members.length] ?? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'}`}>
                {active.members.map((m, i) => <Card key={m.name + i} m={m} i={i} />)}
              </div>
            ) : (
              <div className="mx-auto max-w-md rounded-3xl border border-dashed border-white/20 bg-white/[0.02] p-10 text-center">
                <UserPlus className="mx-auto text-brand-cyan" size={36} />
                <p className="mt-4 font-display text-lg font-semibold">Team being finalised</p>
                <p className="mt-1 text-sm text-slate-400">Names and photos will be added here soon.</p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <Reveal className="mt-16">
          <p className="text-center font-mono text-xs uppercase tracking-[0.25em] text-slate-500">Nine function teams behind the scenes</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {FUNCTIONS.map((f, i) => <span key={f} className="chip"><span className="font-mono text-brand-cyan">F{i + 1}</span>{f}</span>)}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
