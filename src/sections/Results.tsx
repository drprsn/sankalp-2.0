import { motion } from 'framer-motion';
import { BellRing, CheckCircle2, Clock3, Search, Trophy, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EVENT } from '../config/event';
import { SHORTLISTED, WAITLISTED, type TeamRow } from '../data/results';
import { UPDATES } from '../data/updates';
import { Reveal, SectionHead } from '../components/ui';
import { resultsOut } from '../lib/phase';
import { fmtDay, splitDuration, t } from '../lib/time';

function Table({ rows, kind }: { rows: TeamRow[]; kind: 'Shortlisted' | 'Waitlisted' }) {
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.map((r, i) => ({ ...r, n: i + 1 })).filter((r) => !s || `${r.team} ${r.leader} ${r.dept ?? ''} ${r.ps ?? ''}`.toLowerCase().includes(s));
  }, [rows, q]);
  return (
    <div>
      <label className="relative block">
        <span className="sr-only">Search your team</span>
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your team or leader name…" className="w-full rounded-full border border-white/15 bg-white/5 py-3 pl-12 pr-4 text-sm placeholder:text-slate-500 focus:border-brand-cyan/60 focus:outline-none" />
      </label>
      <div className="mt-4 overflow-hidden rounded-2xl border border-white/10">
        <div className="hidden grid-cols-[3rem_1.3fr_1fr_6rem_6rem] gap-3 border-b border-white/10 bg-white/5 px-5 py-3 font-mono text-[11px] uppercase tracking-wider text-slate-400 md:grid">
          <span>#</span><span>Team name</span><span>Team leader</span><span>Dept</span><span>Problem</span>
        </div>
        <ul className="max-h-[520px] divide-y divide-white/5 overflow-y-auto">
          {list.map((r) => (
            <motion.li key={r.n} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="grid grid-cols-[2.5rem_1fr] gap-x-3 gap-y-1 px-5 py-4 text-sm transition hover:bg-white/[0.04] md:grid-cols-[3rem_1.3fr_1fr_6rem_6rem] md:items-center">
              <span className="row-span-2 font-mono text-slate-500 md:row-span-1">{String(r.n).padStart(2, '0')}</span>
              <span className="flex items-center gap-2 font-semibold text-white">
                {r.team}
                {kind === 'Shortlisted' && r.paid && <CheckCircle2 size={14} className="text-brand-lime" aria-label="Confirmed" />}
              </span>
              <span className="text-slate-300"><span className="text-slate-500 md:hidden">Leader: </span>{r.leader}</span>
              <span className="hidden text-slate-400 md:block">{r.dept ?? '—'}</span>
              <span className="hidden font-mono text-brand-cyan md:block">{r.ps ?? '—'}</span>
            </motion.li>
          ))}
          {list.length === 0 && <li className="px-5 py-10 text-center text-slate-400">No team matches “{q}”.</li>}
        </ul>
      </div>
      <p className="mt-3 text-xs text-slate-500">{rows.length} teams {kind.toLowerCase()} {kind === 'Shortlisted' && rows.some((r) => r.paid) && '· ✓ = fee paid, place confirmed'}</p>
    </div>
  );
}

export function Results({ now }: { now: number }) {
  const out = resultsOut(now) && SHORTLISTED.length > 0;
  const [tab, setTab] = useState<'Shortlisted' | 'Waitlisted'>('Shortlisted');
  const updates = UPDATES.filter((u) => t(u.date) <= now);
  const d = splitDuration(t(EVENT.resultsPublishAt) - now);

  return (
    <section id="results" className="section bg-gradient-to-b from-transparent via-navy-900/50 to-transparent">
      <div className="container-x">
        <SectionHead eyebrow="04 · Results & updates" title={<>Round 1 <span className="text-gradient">shortlist</span></>}
          lead="Shortlisted teams are listed here with team name and team leader. Official confirmation also comes by email." />

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
          <Reveal className="card">
            {out ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3"><Trophy className="text-brand-lime" /><p className="font-display text-xl font-semibold">Congratulations to the shortlisted teams!</p></div>
                  {WAITLISTED.length > 0 && (
                    <div className="flex rounded-full border border-white/10 bg-white/5 p-1 text-xs">
                      {(['Shortlisted', 'Waitlisted'] as const).map((k) => (
                        <button key={k} onClick={() => setTab(k)} className={`relative rounded-full px-4 py-2 font-semibold ${tab === k ? 'text-ink' : 'text-slate-300'}`}>
                          {tab === k && <motion.span layoutId="res-pill" className="absolute inset-0 rounded-full bg-brand-yellow" />}
                          <span className="relative">{k}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <p className="mt-2 text-sm text-slate-400">Shortlisted teams: pay the fee by <b className="text-white">23 Dec, 11:59 PM</b> and join the official WhatsApp group. Waitlisted teams may get places from 24–26 Dec.</p>
                <div className="mt-6"><Table key={tab} rows={tab === 'Shortlisted' ? SHORTLISTED : WAITLISTED} kind={tab} /></div>
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                <span className="relative grid h-20 w-20 place-items-center rounded-full bg-brand-cyan/10 text-brand-cyan">
                  <span className="absolute inset-0 animate-pulseRing rounded-full bg-brand-cyan/20" />
                  {now < t(EVENT.resultsPublishAt) ? <Clock3 size={34} /> : <Users size={34} />}
                </span>
                <p className="mt-6 font-display text-2xl font-semibold">
                  {now < t(EVENT.resultsPublishAt) ? 'Shortlisted teams will be announced here' : 'Shortlist is being updated'}
                </p>
                <p className="mt-2 text-slate-400">{fmtDay(EVENT.resultsPublishAt)} · team name and team leader will be listed</p>
                {now < t(EVENT.resultsPublishAt) && (
                  <div className="mt-6 flex gap-3 font-mono">
                    {[['d', d.days], ['h', d.hours], ['m', d.minutes]].map(([l, v]) => (
                      <span key={l as string} className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xl font-bold">{String(v).padStart(2, '0')}<span className="ml-1 text-xs text-slate-400">{l}</span></span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Reveal>

          <Reveal delay={0.1} className="card">
            <div className="flex items-center gap-3"><BellRing className="text-brand-cyan" size={20} /><p className="font-display text-xl font-semibold">Latest updates</p></div>
            <ol className="mt-6 space-y-5 border-l border-white/10 pl-5">
              {updates.map((u, i) => (
                <li key={u.date + u.title} className="relative">
                  <span className={`absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full ${i === 0 ? 'bg-brand-yellow shadow-[0_0_12px_#FDE68A]' : 'bg-white/30'}`} />
                  <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500">{fmtDay(u.date)}{i === 0 && <span className="ml-2 rounded bg-brand-yellow px-1.5 py-0.5 text-[10px] font-bold text-ink">NEW</span>}</p>
                  <p className={`mt-1 text-sm ${u.important ? 'font-semibold text-white' : 'text-slate-200'}`}>{u.title}</p>
                  {u.text && <p className="mt-1 text-xs text-slate-400">{u.text}</p>}
                  {u.link && <a href={u.link.href} className="mt-1.5 inline-block text-xs font-semibold text-brand-cyan hover:underline">{u.link.label} →</a>}
                </li>
              ))}
              {updates.length === 0 && <li className="text-sm text-slate-400">No updates yet.</li>}
            </ol>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
