import { head, Hi } from '../lib/texts';
import { motion } from 'framer-motion';
import { Headset, Mail, Phone } from 'lucide-react';
import { HELPDESK } from '../lib/api';
import { Reveal, SectionHead } from '../components/ui';

const tel = (p: string) => 'tel:' + p.replace(/[^\d+]/g, '');
const wa = (p: string) => { const d = p.replace(/\D/g, ''); return 'https://wa.me/' + (d.length === 10 ? '91' + d : d); };

/** Help desk: students chosen by the admin from the student team. Names and contact details only, no photos. */
export function HelpDesk() {
  const people = HELPDESK.people;
  if (!people.length) return null;
  return (
    <section id="helpdesk" className="section">
      <div className="container-x max-w-5xl">
        <SectionHead center {...head('helpdesk')} title={HELPDESK.title ? <Hi text={HELPDESK.title} /> : head('helpdesk').title} />
        <Reveal className="mt-10">
          <div className="relative overflow-hidden rounded-3xl border-[3px] border-ink bg-brand-yellow p-5 shadow-[6px_6px_0_#0B1D30] sm:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl border-2 border-ink bg-snow"><Headset size={22} /></span>
              <p className="max-w-2xl text-sm font-medium text-ink sm:text-base">
                {HELPDESK.note || 'Questions about registration, problem statements, payment or the event? Contact any student below. They are part of the SANKALP 2.0 student team.'}
              </p>
            </div>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {people.map((p, i) => (
                <motion.li key={p.name + i} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.04 }}
                  className="rounded-2xl border-2 border-ink bg-snow p-4">
                  <p className="font-head text-base font-bold text-ink">{p.name}</p>
                  {(p.role || p.func) && <p className="mt-0.5 text-xs font-semibold text-brand-cyan">{[p.role, p.func].filter(Boolean).join(' · ')}</p>}
                  {(p.dept || p.roll) && <p className="mt-0.5 font-mono text-[11px] text-slate-500">{[p.dept, p.roll].filter(Boolean).join(' · ')}</p>}
                  {(p.phone || p.email) && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {p.phone && <a href={tel(p.phone)} className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-brand-yellow px-3 py-1.5 font-mono text-sm font-bold text-ink hover:-translate-y-0.5 transition"><Phone size={14} /> {p.phone}</a>}
                      {p.phone && <a href={wa(p.phone)} target="_blank" rel="noreferrer" className="inline-flex items-center rounded-full border-2 border-ink px-3 py-1.5 text-xs font-semibold text-ink hover:bg-paper">WhatsApp</a>}
                      {p.email && <a href={`mailto:${p.email}`} className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-3 py-1.5 text-xs font-semibold text-ink hover:bg-paper"><Mail size={13} /> Email</a>}
                    </div>
                  )}
                </motion.li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
