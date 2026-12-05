import { motion } from 'framer-motion';
import { Linkedin } from 'lucide-react';
import { useState } from 'react';
import { FUNCTIONS, TEAM, type Member } from '../data/team';
import { Reveal, SectionHead } from '../components/ui';

const initials = (name: string) =>
  name.replace(/^(Dr|Mr|Ms|Mrs|Prof)\.?\s*/i, '').split(/\s+/).filter((w) => w.length > 1 || /[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

function Avatar({ m, size }: { m: Member; size: 'lg' | 'md' }) {
  const [failed, setFailed] = useState(false);
  const dim = size === 'lg' ? 'h-36 w-36 sm:h-40 sm:w-40' : 'h-28 w-28';
  return (
    <div className={`relative ${dim} mx-auto`}>
      <div className="absolute -inset-1 rounded-full bg-gradient-to-br from-brand-cyan via-brand-blue to-brand-lime opacity-60 blur-sm transition duration-500 group-hover:opacity-100 group-hover:blur-md" />
      <div className="relative h-full w-full overflow-hidden rounded-full border-2 border-white/20 bg-navy-800">
        {m.photo && !failed ? (
          <img src={m.photo} alt={m.name} loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover transition duration-500 group-hover:scale-110" />
        ) : (
          <span className="grid h-full w-full place-items-center bg-gradient-to-br from-navy-700 to-navy-900 font-display text-3xl font-bold text-brand-cyan">{initials(m.name)}</span>
        )}
      </div>
    </div>
  );
}

export function Team() {
  const groups = TEAM.filter((g) => g.members.length > 0);
  const [tab, setTab] = useState(groups.find((g) => g.id === 'faculty')?.id ?? groups[0]?.id);
  const active = groups.find((g) => g.id === tab) ?? groups[0];

  return (
    <section id="team" className="section">
      <div className="container-x">
        <SectionHead center eyebrow="08 · The people" title={<>Meet the <span className="text-gradient">organising team</span></>} lead="Faculty and students who make SANKALP happen. Reach out to them on the event day for any help." />

        <Reveal className="mt-10 flex flex-wrap justify-center gap-2">
          {groups.map((g) => (
            <button key={g.id} onClick={() => setTab(g.id)} className={`relative rounded-full px-5 py-2.5 text-sm font-semibold transition ${tab === g.id ? 'text-ink' : 'border border-white/15 text-slate-300 hover:text-white'}`}>
              {tab === g.id && <motion.span layoutId="team-pill" className="absolute inset-0 rounded-full bg-gradient-to-r from-brand-cyan to-brand-blue" />}
              <span className="relative">{g.title}</span>
            </button>
          ))}
        </Reveal>

        {active && (
          <motion.div key={active.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-12">
            {active.subtitle && <p className="mb-8 text-center text-sm text-slate-400">{active.subtitle}</p>}
            <div className={`grid justify-center gap-6 ${active.members.length <= 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'}`}>
              {active.members.map((m, i) => (
                <motion.div key={m.name + i} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="group card card-hover text-center">
                  <Avatar m={m} size={active.members.length <= 4 ? 'lg' : 'md'} />
                  <h3 className="mt-5 font-display text-lg font-semibold leading-tight">{m.name}</h3>
                  <p className="mt-1 text-sm text-brand-cyan">{m.role}</p>
                  {m.dept && <p className="mt-1 text-xs text-slate-400">{m.dept}</p>}
                  {m.linkedin && (
                    <a href={m.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${m.name} on LinkedIn`} className="mt-3 inline-flex text-slate-400 hover:text-white"><Linkedin size={18} /></a>
                  )}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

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
