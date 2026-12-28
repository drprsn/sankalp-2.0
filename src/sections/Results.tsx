import { head } from '../lib/texts';
import { motion } from 'framer-motion';
import { BarChart3, BellRing, CheckCircle2, Clock3, FileCheck2, Lock, MapPin, Search, Trophy, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EVENT } from '../config/event';
import { CONFIRMED, SHORTLISTED, WAITLISTED, type TeamRow } from '../data/results';
import { UPDATES } from '../data/updates';
import { Reveal, SectionHead } from '../components/ui';
import { resultsOut } from '../lib/phase';
import { PUBLIC } from '../lib/api';
import { fmtDay, splitDuration, t } from '../lib/time';

/** Shortlist / waitlist: serial number, team name and Team ID, in the order of the Round 1 marks (set by the server). */
type Kind = 'Confirmed' | 'Shortlisted' | 'Waitlisted';
function Table({ rows, kind }: { rows: TeamRow[]; kind: Kind }) {
  const [q, setQ] = useState('');
  const hasId = rows.some((r) => r.teamId);
  const hasRank = kind !== 'Confirmed' && rows.some((r) => r.rank);
  const hasLab = kind === 'Confirmed' && rows.some((r) => r.lab !== undefined);
  const narrow = typeof window !== 'undefined' && window.innerWidth < 640;
  const grid = { gridTemplateColumns: hasLab ? (narrow ? '2rem minmax(0,1fr) 7.2rem' : '4rem minmax(0,1fr) 9rem 11rem') : ['4rem', hasRank && '4.5rem', '1fr', hasId && '9rem'].filter(Boolean).join(' ') };
  const gc = '';
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.map((r, i) => ({ ...r, n: r.sno ?? i + 1 })).filter((r) => !s || `${r.team} ${r.teamId ?? ''}`.toLowerCase().includes(s));
  }, [rows, q]);
  return (
    <div>
      <label className="relative block">
        <span className="sr-only">Search your team</span>
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={hasId ? 'Search your team name or Team ID…' : 'Search your team name…'} className="w-full rounded-full border border-white/15 bg-white/5 py-3 pl-12 pr-4 text-sm placeholder:text-slate-500 focus:border-brand-cyan/60 focus:outline-none" />
      </label>
      <div className="mt-4 overflow-hidden rounded-2xl border border-white/10">
        <div style={grid} className={'grid gap-3 border-b border-white/10 bg-white/5 px-5 py-3 font-mono text-[11px] uppercase tracking-wider text-slate-400' + gc}>
          <span>S.No</span>{hasRank && <span>Rank</span>}<span>Team name</span>{hasId && <span>Team ID</span>}{hasLab && <span className="hidden sm:block">Venue (lab)</span>}
        </div>
        <ul className="max-h-[520px] divide-y divide-white/5 overflow-y-auto">
          {list.map((r) => (
            <motion.li key={r.n} initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={grid} className={`grid${gc} items-center gap-3 px-5 py-3.5 text-sm transition hover:bg-white/[0.04] ${r.late ? 'border-l-4 border-red-500 bg-red-500/10' : ''}`}>
              <span className="font-mono text-slate-500">{String(r.n).padStart(2, '0')}</span>
              {hasRank && <span className="font-mono text-sm font-semibold text-brand-yellow">{r.rank ? '#' + r.rank : '—'}</span>}
              <span className="flex min-w-0 items-center gap-2 font-semibold text-white">
                <span className="min-w-0 flex-1"><span className="block truncate">{r.team}</span>{hasLab && <span className="mt-0.5 block text-[11px] font-normal sm:hidden">{r.lab ? <span className="text-brand-lime">📍 {r.lab}</span> : <span className="text-slate-400">🔒 Lab after consent forms</span>}</span>}</span>
                {kind === 'Shortlisted' && r.paid && <CheckCircle2 size={14} className="shrink-0 text-brand-lime" aria-label="Confirmed" />}
                {r.late && <span className="shrink-0 rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">{r.late === 'moved' ? 'Fee not paid on time · moved to waitlist' : 'Fee not paid by last date'}</span>}
              </span>
              {hasId && <span className="flex items-center gap-1 font-mono text-xs text-slate-300 sm:text-sm">{kind === 'Confirmed' && <CheckCircle2 size={13} className="shrink-0 text-brand-lime" aria-label="Seat confirmed" />}{r.teamId}</span>}
              {hasLab && (r.lab ? <span className="hidden sm:flex items-center gap-1 text-xs font-semibold text-brand-lime"><MapPin size={12} /> {r.lab}</span> : <span className="hidden sm:flex items-center gap-1 text-[11px] text-slate-400"><Lock size={11} /> after consent forms</span>)}
            </motion.li>
          ))}
          {list.length === 0 && <li className="px-5 py-10 text-center text-slate-400">No team matches “{q}”.</li>}
        </ul>
      </div>
      {kind === 'Confirmed' ? <p className="mt-3 text-xs text-slate-500">{rows.length} teams with a confirmed seat (fee paid and verified).</p> :
      <p className="mt-3 text-xs text-slate-500">{rows.length} teams {kind.toLowerCase()}, in the order of Round 1 marks{kind === 'Waitlisted' ? ' — seats that become free go to waitlisted teams in this order' : ''}{kind === 'Shortlisted' && rows.some((r) => r.paid) ? ' · ✓ = fee paid, seat confirmed' : ''}{rows.some((r) => r.late === 'moved') ? ' · teams in red did not pay the fee by the last date, so they moved to the end of the waitlist and cannot pay now' : ''}{rows.some((r) => r.late === 'unpaid') ? ' · teams in red did not pay by the last date and will move to the waitlist' : ''}</p>}
    </div>
  );
}

/** Round 1 submissions (admin switch). Team, problem and departments only — never marks. */
function Submissions() {
  const rows = PUBLIC.submissions ?? [];
  const [q, setQ] = useState('');
  const list = rows.filter((r) => `${r.team} ${r.ps} ${r.depts}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Reveal className="card mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3"><FileCheck2 className="text-brand-cyan" /><p className="font-display text-xl font-semibold">Round 1 submissions</p><span className="chip">{rows.length} teams</span></div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search team or problem…" className="w-full max-w-xs rounded-full border border-white/15 bg-snow px-4 py-2 text-sm focus:outline-none" />
      </div>
      <div className="mt-5 grid max-h-[420px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((r, i) => (
          <motion.div key={r.team + i} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: Math.min(i, 15) * 0.03 }}
            className="flex items-center gap-3 rounded-xl border border-white/10 bg-snow px-4 py-3 text-sm">
            <CheckCircle2 size={16} className="shrink-0 text-brand-lime" />
            <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{r.team}</span><span className="block truncate text-xs text-slate-500">{r.depts}</span></span>
            <span className="shrink-0 rounded-md bg-brand-yellow px-2 py-0.5 font-mono text-[11px] font-bold">{r.ps}</span>
          </motion.div>
        ))}
        {!list.length && <p className="col-span-full py-6 text-center text-sm text-slate-500">No team matches.</p>}
      </div>
    </Reveal>
  );
}

/** Event-day marks of shortlisted teams (admin switch). Round 1 screening marks are never published. */
function Leaderboard() {
  const rows = PUBLIC.leaderboard ?? [];
  const top = Math.max(1, ...rows.map((r) => r.total ?? 0));
  return (
    <Reveal className="card mt-6">
      <div className="flex items-center gap-3"><BarChart3 className="text-brand-cyan" /><p className="font-display text-xl font-semibold">Event-day scoreboard</p><span className="chip">out of 100</span></div>
      <p className="mt-1 text-xs text-slate-500">2A Concept Review (evening, 15) · 2B Build Review (midnight, 5) · 2C Grand Finale (80). Updated as judges submit marks.</p>
      <ol className="mt-5 space-y-2">
        {rows.map((r, i) => (
          <motion.li key={r.team} initial={{ opacity: 0, x: -16 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: Math.min(i, 15) * 0.04 }}
            className="relative overflow-hidden rounded-xl border border-white/10 bg-snow px-4 py-3">
            <motion.span className="absolute inset-y-0 left-0 bg-brand-yellow/25" initial={{ width: 0 }} whileInView={{ width: `${((r.total ?? 0) / top) * 100}%` }} viewport={{ once: true }} transition={{ duration: 1, delay: 0.2 + Math.min(i, 15) * 0.04 }} />
            <div className="relative flex flex-wrap items-center gap-3 text-sm">
              <span className={`grid h-8 w-8 place-items-center rounded-full font-mono text-xs font-bold ${i < 3 ? 'bg-ink text-snow' : 'bg-white/10'}`}>{i + 1}</span>
              <span className="min-w-0 flex-1 font-semibold">{r.team} <span className="font-mono text-xs font-normal text-slate-500">{r.ps}</span></span>
              <span className="hidden gap-3 font-mono text-xs text-slate-500 sm:flex">{r.parts.map((p, k) => <span key={k}>R{k + 1} {p ?? '—'}</span>)}</span>
              <span className="font-mono text-lg font-bold">{r.total ?? '—'}</span>
            </div>
          </motion.li>
        ))}
      </ol>
    </Reveal>
  );
}

export function Results({ now }: { now: number }) {
  // Shown as soon as the admin publishes (step 2), even before the countdown time.
  const out = (PUBLIC.resultsOut || resultsOut(now)) && (CONFIRMED.length > 0 || SHORTLISTED.length > 0 || WAITLISTED.length > 0);
  const tabs = ([CONFIRMED.length > 0 && 'Confirmed', SHORTLISTED.length > 0 && 'Shortlisted', WAITLISTED.length > 0 && 'Waitlisted'].filter(Boolean)) as Kind[];
  const [tab, setTab] = useState<Kind>(tabs[0] ?? 'Shortlisted');
  const updates = UPDATES.filter((u) => t(u.date) <= now);
  const d = splitDuration(t(EVENT.resultsPublishAt) - now);

  return (
    <section id="results" className="section bg-gradient-to-b from-transparent via-navy-900/50 to-transparent">
      <div className="container-x">
        <SectionHead {...head('results')} />

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
          <Reveal className="card">
            {out ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3"><Trophy className="text-brand-lime" /><p className="font-display text-xl font-semibold">Congratulations to the shortlisted teams!</p></div>
                  {tabs.length > 1 && (
                    <div className="flex rounded-full border border-white/10 bg-white/5 p-1 text-xs">
                      {tabs.map((k) => (
                        <button key={k} onClick={() => setTab(k)} className={`relative rounded-full px-4 py-2 font-semibold ${tab === k ? 'text-ink' : 'text-slate-300'}`}>
                          {tab === k && <motion.span layoutId="res-pill" className="absolute inset-0 rounded-full bg-brand-yellow" />}
                          <span className="relative">{k === 'Confirmed' ? 'Seat confirmed' : k}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {tab === 'Confirmed' ? (
                  <div className="mt-3 rounded-xl border border-brand-lime/40 bg-brand-lime/10 p-3 text-sm text-slate-200">
                    <p><b className="text-white">These teams have a confirmed seat at SANKALP 2.0</b> — fee paid and verified.</p>
                    <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-300"><Lock size={13} className="mt-0.5 shrink-0 text-brand-yellow" /> The venue (lab) of each team is released only after the consent forms of all its members are submitted and verified. Check it in Register → Team status.</p>
                  </div>
                ) : <p className="mt-2 text-sm text-slate-400">A seat is confirmed only after the fee is paid and verified. Waitlisted teams get places in this order when seats become free.</p>}
                <div className="mt-6"><Table key={tab} rows={tab === 'Confirmed' ? CONFIRMED : tab === 'Shortlisted' ? SHORTLISTED : WAITLISTED} kind={tab} /></div>
              </>
            ) : PUBLIC.resultsOut ? (
              <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                <Trophy size={40} className="text-brand-lime" />
                <p className="mt-4 font-display text-2xl font-semibold">Round 1 results are out</p>
                <p className="mt-2 max-w-md text-slate-400">{PUBLIC.teamStatus ? <>Check your team’s result in <a href="#register" className="font-semibold text-brand-cyan underline">Register → Team status</a> with your Team ID and email. The team leader also gets an email from the organisers.</> : <>The team leader of each team gets the result by email from the organisers. Please check the inbox (and spam folder).</>}</p>
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                <span className="relative grid h-20 w-20 place-items-center rounded-full bg-brand-cyan/10 text-brand-cyan">
                  <span className="absolute inset-0 animate-pulseRing rounded-full bg-brand-cyan/20" />
                  {now < t(EVENT.resultsPublishAt) ? <Clock3 size={34} /> : <Users size={34} />}
                </span>
                <p className="mt-6 font-display text-2xl font-semibold">
                  {now < t(EVENT.resultsPublishAt) ? 'Shortlisted teams will be announced here' : 'Shortlist is being updated'}
                </p>
                <p className="mt-2 text-slate-400">{fmtDay(EVENT.resultsPublishAt)} · team name and Team ID will be listed</p>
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
        {PUBLIC.leaderboard && PUBLIC.leaderboard.length > 0 && <Leaderboard />}
        {PUBLIC.submissions && PUBLIC.submissions.length > 0 && <Submissions />}
      </div>
    </section>
  );
}
