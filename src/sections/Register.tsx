import { GUIDELINES } from '../data/content';
import { VARS } from '../lib/texts';
import { InternalNotice } from '../components/InternalNotice';
import { head } from '../lib/texts';
import { registrationForced, registrationOpen } from '../lib/phase';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, Compass, FileUp, IdCard, Loader2, MessageCircle, Repeat2, Search, Upload, UserRound, Users, Wallet } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { EVENT, LINKS } from '../config/event';
import { SCREENING_PROBLEMS, TRACKS } from '../data/problems';
import { Reveal, SectionHead } from '../components/ui';
import { FeeCalc } from './Prizes';
import { api, apiGet, apiReady, fileToBase64, on, prepareIdCard, PUBLIC } from '../lib/api';
import { tLabel } from '../lib/labSheet';
import { fmtDay, t } from '../lib/time';
import { FACULTY, FACULTY_DEPTS } from '../data/faculty';
import { MENTOR_STATE, capOf, type MentorInfo } from '../lib/mentors';

type Member = { name: string; roll: string; branch: string; batch: string; year: string; section: string; phone: string; email: string; idCard: File | null };
const blank = (): Member => ({ name: '', roll: '', branch: '', batch: '', year: '', section: '', phone: '', email: '', idCard: null });
const BATCHES = ['2023–2027', '2024–2028', '2025–2029', '2026–2030', '2022–2026'];
const YEARS = ['I', 'II', 'III', 'IV'];
const MAX_MB = 10;
const STEPS = ['Team', 'Members', 'Mentor', 'PPT', 'Review'];

export const inputCls = 'w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const label = 'mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400';

function Field({ l, children, hint }: { l: string; children: React.ReactNode; hint?: string }) {
  return <label className="block"><span className={label}>{l}</span>{children}{hint && <span className="mt-1 block text-[11px] text-slate-500">{hint}</span>}</label>;
}

function memberError(m: Omit<Member, 'idCard'> & { idCard?: File | null }, who: string, needId = true): string | null {
  if (!m.name.trim()) return `${who}: enter full name`;
  if (!m.roll.trim()) return `${who}: enter roll number`;
  if (!m.branch) return `${who}: choose branch`;
  if (!m.batch) return `${who}: choose batch`;
  if (!m.year) return `${who}: choose year`;
  if (!/^[6-9]\d{9}$/.test(m.phone)) return `${who}: enter a 10-digit mobile number`;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m.email)) return `${who}: enter a valid email`;
  if (needId && !m.idCard) return `${who}: upload college ID card`;
  return null;
}

function IdUpload({ file, onPick }: { file: File | null; onPick: (f: File) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <button type="button" onClick={() => ref.current?.click()} className={`flex w-full items-center gap-3 rounded-xl border border-dashed px-4 py-3 text-left text-sm transition ${file ? 'border-brand-lime/60 bg-brand-lime/[0.06]' : 'border-white/20 hover:border-brand-cyan/60'}`}>
      <input ref={ref} type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onPick(f); }} />
      {file ? <CheckCircle2 size={18} className="shrink-0 text-brand-lime" /> : <IdCard size={18} className="shrink-0 text-brand-cyan" />}
      <span className="min-w-0 flex-1 truncate">{file ? file.name : 'Upload college ID card (photo or PDF)'}</span>
    </button>
  );
}

/** Change form: checks the new person against every registered team as soon as roll number / email are typed. */
function ClashCheck({ teamId, email, m, onReason }: { teamId: string; email: string; m: Member; onReason: (why: string) => void }) {
  const [why, setWhy] = useState(''); const [ok, setOk] = useState(false);
  const roll = m.roll.trim().toUpperCase(), mail = m.email.trim().toLowerCase();
  useEffect(() => {
    setOk(false); if (roll.length < 6 && !/@.+\./.test(mail)) { setWhy(''); onReason(''); return; }
    const t = setTimeout(async () => {
      try { const r = await api<{ free: boolean; reason: string }>({ action: 'checkNewMember', teamId: teamId.trim(), email: email.trim(), member: { roll, email: mail } });
        if (r.ok) { setWhy(r.reason || ''); setOk(!!r.free); onReason(r.reason || ''); } } catch { /* the server checks again on submit */ }
    }, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roll, mail, teamId, email]);
  if (why) return <p className="mt-2 rounded-xl border border-red-300/40 bg-red-500/10 p-3 text-sm text-red-300">{why}</p>;
  if (ok) return <p className="mt-2 text-xs text-brand-lime">✓ Roll number and email are not in any other team.</p>;
  return null;
}

function MemberFields({ m, set, who }: { m: Member; set: (k: keyof Member, v: string | File) => void; who: string }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <Field l="Full name"><input className={inputCls} value={m.name} onChange={(e) => set('name', e.target.value)} /></Field>
      <Field l="Roll number (proof)"><input className={inputCls + ' uppercase'} value={m.roll} onChange={(e) => set('roll', e.target.value)} placeholder="e.g. 23331A0501" /></Field>
      <Field l="Branch"><select className={inputCls + ' bg-navy-900'} value={m.branch} onChange={(e) => set('branch', e.target.value)}><option value="">Choose…</option>{EVENT.departments.map((d) => <option key={d}>{d}</option>)}</select></Field>
      <Field l="Batch"><select className={inputCls + ' bg-navy-900'} value={m.batch} onChange={(e) => set('batch', e.target.value)}><option value="">Choose…</option>{BATCHES.map((b) => <option key={b}>{b}</option>)}</select></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field l="Year"><select className={inputCls + ' bg-navy-900'} value={m.year} onChange={(e) => set('year', e.target.value)}><option value="">—</option>{YEARS.map((y) => <option key={y}>{y}</option>)}</select></Field>
        <Field l="Section"><input className={inputCls + ' uppercase'} maxLength={5} value={m.section} onChange={(e) => set('section', e.target.value)} placeholder="A" /></Field>
      </div>
      <Field l="Mobile (WhatsApp)"><input className={inputCls} inputMode="numeric" maxLength={10} value={m.phone} onChange={(e) => set('phone', e.target.value.replace(/\D/g, ''))} placeholder="10 digits" /></Field>
      <div className="sm:col-span-2"><Field l="Email (Team ID and results are sent here)"><input className={inputCls} type="email" value={m.email} onChange={(e) => set('email', e.target.value)} /></Field></div>
      <div className="sm:col-span-2"><Field l={`${who} · ID card proof`}><IdUpload file={m.idCard} onPick={(f) => set('idCard', f)} /></Field></div>
    </div>
  );
}

type MentorPick = { want: '' | 'yes' | 'no'; dept: string; name: string };

/** Optional Round 1 mentor: Yes/No → department → faculty of that department. Each mentor takes at most `cap` teams. */
function MentorStep({ v, set }: { v: MentorPick; set: (p: MentorPick) => void }) {
  const [info, setInfo] = useState<MentorInfo>({ ...MENTOR_STATE });
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState('');
  useEffect(() => {
    if (v.want !== 'yes' || !apiReady()) return;
    setLoading(true);
    apiGet<MentorInfo>({ action: 'mentors' }).then((r) => { if (r.ok) { setInfo(r); Object.assign(MENTOR_STATE, r); } }).catch(() => undefined).finally(() => setLoading(false));
  }, [v.want]);
  const list = FACULTY.filter((f) => f.dept === v.dept && capOf(info, f.name) > 0 && f.name.toLowerCase().includes(q.toLowerCase()));
  if (!info.enabled) {
    return <p className="rounded-2xl border-2 border-dashed border-white/20 p-6 text-center text-sm text-slate-400">Mentor selection is closed. Your team will continue without a Round 1 mentor.</p>;
  }
  return (
    <div className="space-y-6">
      <div>
        <p className="mb-4 rounded-xl border-2 border-ink/15 bg-brand-sky/40 px-4 py-3 text-sm">You can take guidance from a faculty mentor of <b>any department</b> while preparing your presentation. It is <b>optional</b> — teams without a mentor are evaluated the same way.</p>
        <span className={label}>Do you want a faculty mentor for Round 1? (optional)</span>
        <div className="grid grid-cols-2 gap-3">
          {([['yes', 'Yes, we want a mentor', 'Pick one faculty member to guide your PPT'], ['no', 'No mentor needed', 'Continue without a mentor']] as const).map(([k, title, sub]) => (
            <button key={k} type="button" onClick={() => set({ want: k, dept: k === 'no' ? '' : v.dept, name: k === 'no' ? '' : v.name })}
              className={`rounded-2xl border-2 p-4 text-left transition ${v.want === k ? 'border-ink bg-brand-yellow shadow-[0_4px_0_#0B1D30]' : 'border-white/15 bg-snow hover:border-white/40'}`}>
              <span className="flex items-center gap-2 font-semibold">{k === 'yes' ? <Compass size={16} /> : <ArrowRight size={16} />}{title}</span>
              <span className="mt-1 block text-xs text-slate-400">{sub}</span>
            </button>
          ))}
        </div>
      </div>
      <AnimatePresence>
        {v.want === 'yes' && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-4 overflow-hidden">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field l="Mentor's department">
                <select className={inputCls + ' bg-navy-900'} value={v.dept} onChange={(e) => set({ ...v, dept: e.target.value, name: '' })}>
                  <option value="">Choose department…</option>{FACULTY_DEPTS.map((d) => <option key={d}>{d}</option>)}
                </select>
              </Field>
              {v.dept && <Field l="Search"><input className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a name…" /></Field>}
            </div>
            {v.dept && (
              <div>
                <p className="mb-2 flex items-center gap-2 text-xs text-slate-500">{loading && <Loader2 size={12} className="animate-spin" />} Each mentor can guide at most {info.cap} teams. Full mentors cannot be chosen.</p>
                <div className="grid max-h-80 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {list.map((f, i) => {
                    const cap = capOf(info, f.name); const used = info.load[f.name] || 0; const full = used >= cap && v.name !== f.name; const on = v.name === f.name;
                    return (
                      <motion.button key={f.name} type="button" disabled={full} onClick={() => set({ ...v, name: f.name })}
                        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.02 }}
                        className={`flex items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-left text-sm transition ${on ? 'border-ink bg-brand-yellow' : full ? 'cursor-not-allowed border-white/10 bg-white/[0.03] opacity-50' : 'border-white/15 bg-snow hover:-translate-y-0.5 hover:border-ink'}`}>
                        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${on ? 'bg-ink text-snow' : 'bg-white/10'}`}>{on ? <Check size={14} /> : <UserRound size={14} />}</span>
                        <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{f.name}</span>{f.designation && <span className="block truncate text-[11px] text-slate-500">{f.designation}</span>}</span>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${full ? 'bg-red-300/15 text-red-300' : 'bg-white/5 text-slate-500'}`}>{full ? 'Full' : `${cap - used} of ${cap} free`}</span>
                      </motion.button>
                    );
                  })}
                  {!list.length && <p className="col-span-full py-6 text-center text-sm text-slate-500">No mentors available in this department.</p>}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function RegistrationForm({ now }: { now: number }) {
  const [step, setStep] = useState(0);
  const [teamName, setTeamName] = useState('');
  const [problemId, setProblemId] = useState('');
  const [size, setSize] = useState(0);
  const [members, setMembers] = useState<Member[]>([blank(), blank(), blank(), blank()]);
  const [file, setFile] = useState<File | null>(null);
  const [mentor, setMentor] = useState<MentorPick>({ want: '', dept: '', name: '' });
  // Live check: a team name can be used by only one team (capitals, spaces and symbols are ignored).
  const [nameState, setNameState] = useState<'' | 'checking' | 'free' | 'taken'>('');
  useEffect(() => {
    const n = teamName.trim();
    if (n.length < 2 || !apiReady()) { setNameState(''); return; }
    setNameState('checking');
    const id = window.setTimeout(() => {
      apiGet<{ taken: boolean }>({ action: 'checkName', name: n }).then((r) => setNameState(r.ok ? (r.taken ? 'taken' : 'free') : '')).catch(() => setNameState(''));
    }, 600);
    return () => window.clearTimeout(id);
  }, [teamName]);
  const [agree, setAgree] = useState(false);
  const [hp, setHp] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ teamId: string; team: string } | null>(null);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const team = members.slice(0, size);

  const paused = (EVENT as { registrationPaused?: boolean }).registrationPaused;
  const open = registrationOpen(now) && !paused;
  const problem = SCREENING_PROBLEMS.find((p) => p.id === problemId);
  const setM = (i: number, k: keyof Member, v: string | File) => setMembers((ms) => ms.map((m, j) => (j === i ? { ...m, [k]: v } : m)));
  const who = (i: number) => (i === 0 ? 'Team leader' : `Member ${i + 1}`);

  const stepError = (s: number): string | null => {
    if (s === 0) { if (!teamName.trim()) return 'Enter the team (batch) name'; if (nameState === 'taken') return 'This team name is already taken. Please choose a different name.'; if (!size) return 'Choose the number of members'; if (!problemId) return 'Choose a screening problem statement'; }
    if (s === 1) {
      for (let i = 0; i < size; i++) { const e = memberError(team[i], who(i)); if (e) return e; }
      const rolls = team.map((m) => m.roll.trim().toUpperCase());
      if (new Set(rolls).size !== rolls.length) return 'The same roll number is entered twice';
      const mails = team.map((m) => m.email.trim().toLowerCase());
      if (new Set(mails).size !== mails.length) return 'Each member needs a different email';
    }
    if (s === 2 && MENTOR_STATE.enabled) { if (!mentor.want) return 'Choose whether your team wants a mentor'; if (mentor.want === 'yes' && !mentor.name) return 'Choose a mentor, or select “No mentor needed”'; }
    if (s === 3 && !file) return 'Upload your PPT';
    if (s === 4 && !agree) return 'Please accept the declaration';
    return null;
  };
  const next = () => { const e = stepError(step); if (e) { setErr(e); return; } setErr(''); setStep(step + 1); };

  const pick = (f?: File | null) => {
    if (!f) return;
    const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
    if (!['ppt', 'pptx', 'pdf'].includes(ext)) { setErr('Upload a .pptx, .ppt or .pdf file'); return; }
    if (f.size > MAX_MB * 1048576) { setErr(`File is larger than ${MAX_MB} MB`); return; }
    setErr(''); setFile(f);
  };

  const submit = async () => {
    for (let s = 0; s < 5; s++) { const e = stepError(s); if (e) { setErr(e); setStep(s); return; } }
    if (!apiReady()) { setErr('Online submission is not connected yet.'); return; }
    setBusy(true); setErr('');
    try {
      const ids = await Promise.all(team.map((m) => prepareIdCard(m.idCard!)));
      const res = await api<{ teamId: string; team: string }>({
        action: 'register', website: hp, teamName: teamName.trim(), problemId, problemTitle: problem?.title ?? '',
        members: team.map((m, i) => ({ name: m.name, roll: m.roll.trim().toUpperCase(), branch: m.branch, batch: m.batch, year: m.year, section: m.section, phone: m.phone, email: m.email.trim().toLowerCase(), idCard: ids[i] })),
        file: { name: file!.name, type: file!.type, data: await fileToBase64(file!) },
        wantMentor: MENTOR_STATE.enabled && mentor.want === 'yes', mentor: mentor.want === 'yes' ? mentor.name : '', mentorDept: mentor.want === 'yes' ? mentor.dept : '',
      });
      if (!res.ok) { if (/team name/i.test(res.error ?? '')) { setNameState('taken'); setStep(0); } if (/mentor/i.test(res.error ?? '')) { setStep(2); setMentor((m) => ({ ...m, name: '' })); } throw new Error(res.error); }
      setDone({ teamId: res.teamId, team: res.team });
    } catch (e) { setErr(e instanceof Error && e.message ? e.message : 'Could not submit. Check your internet and try again.'); }
    finally { setBusy(false); }
  };

  if (done) {
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center py-10 text-center">
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.2 }} className="grid h-20 w-20 place-items-center rounded-full bg-brand-lime text-ink"><Check size={40} strokeWidth={3} /></motion.span>
        <p className="mt-6 font-display text-3xl font-bold">Round 1 PPT submitted!</p>
        <p className="mt-2 text-slate-300">Team <b className="text-white">{done.team}</b></p>
        <p className="mt-6 text-xs uppercase tracking-widest text-slate-400">Your Team ID</p>
        <p className="mt-1 rounded-2xl border border-brand-cyan/40 bg-brand-cyan/10 px-6 py-3 font-mono text-3xl font-bold text-brand-cyan">{done.teamId}</p>
        <p className="mt-6 max-w-md text-sm text-slate-400">A confirmation with the Team ID has been emailed to <b className="text-white">every team member</b>{mentor.want === 'yes' && mentor.name ? <> (mentor: <b className="text-white">{mentor.name}</b>)</> : null}. The shortlist result on {fmtDay(EVENT.resultsPublishAt)} is emailed to the <b className="text-white">team leader</b>.</p>
      </motion.div>
    );
  }

  if (!open) {
    const before = now < t(EVENT.registrationOpens) && !registrationForced();
    return (
      <div className="flex flex-col items-center py-14 text-center">
        <AlertCircle size={40} className="text-brand-cyan" />
        <p className="mt-5 font-display text-2xl font-semibold">{before ? `Registration opens ${fmtDay(EVENT.registrationOpens)}` : paused ? 'Registration is paused' : 'Registration is closed'}</p>
        <p className="mt-2 max-w-md text-sm text-slate-400">{before ? 'Come back then to register your team.' : 'Registered teams can check their status using the Team ID and email.'}</p>
      </div>
    );
  }

  return (
    <div>
      <ol className="flex items-center gap-2">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-1 items-center gap-2">
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold transition ${i < step ? 'bg-brand-lime text-ink' : i === step ? 'bg-brand-yellow text-ink' : 'bg-white/10 text-slate-400'}`}>{i < step ? <Check size={14} /> : i + 1}</span>
            <span className={`hidden text-xs font-semibold sm:block ${i === step ? 'text-white' : 'text-slate-500'}`}>{s}</span>
            {i < STEPS.length - 1 && <span className={`h-px flex-1 ${i < step ? 'bg-brand-lime/60' : 'bg-white/10'}`} />}
          </li>
        ))}
      </ol>
      <input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} className="hidden" aria-hidden name="website" />

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }} className="mt-8">
          {step === 0 && (
            <div className="space-y-6">
              <Field l="Team name (batch name)">
                <div className="relative">
                  <input className={inputCls + (nameState === 'taken' ? ' !border-red-300' : nameState === 'free' ? ' !border-brand-lime' : '')} value={teamName} maxLength={60} onChange={(e) => setTeamName(e.target.value)} placeholder="e.g. Code Crusaders" />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold">
                    {nameState === 'checking' && <Loader2 size={14} className="animate-spin text-slate-400" />}
                    {nameState === 'free' && <span className="flex items-center gap-1 text-brand-lime"><Check size={14} /> Available</span>}
                    {nameState === 'taken' && <span className="flex items-center gap-1 text-red-300"><AlertCircle size={14} /> Already taken</span>}
                  </span>
                </div>
                {nameState === 'taken' && <p className="mt-1.5 text-xs text-red-300">Another team already uses this name. Each team name can be used only once — please choose a different one.</p>}
              </Field>
              <div>
                <span className={label}>How many members?</span>
                <div className="grid grid-cols-3 gap-3">
                  {[2, 3, 4].map((n) => (
                    <button key={n} type="button" onClick={() => setSize(n)} className={`rounded-2xl border p-4 text-center transition ${size === n ? 'border-brand-cyan bg-brand-cyan/10' : 'border-white/15 hover:border-white/35'}`}>
                      <span className="flex justify-center gap-1">{Array.from({ length: n }, (_, k) => <Users key={k} size={14} className={size === n ? 'text-brand-cyan' : 'text-slate-500'} />)}</span>
                      <span className="mt-2 block font-display text-2xl font-bold">{n}</span>
                      <span className="text-[11px] text-slate-400">members</span>
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-slate-500">Students from different departments and years can team up.</p>
              </div>
              <Field l="Screening problem statement (Round 1 only)" hint="Event-day problem statements are completely different and revealed on 8 Jan.">
                <select className={inputCls + ' appearance-none bg-navy-900'} value={problemId} onChange={(e) => setProblemId(e.target.value)}>
                  <option value="">Choose one…</option>
                  {TRACKS.map((tr) => (
                    <optgroup key={tr.name} label={tr.full}>
                      {SCREENING_PROBLEMS.filter((p) => p.track === tr.name).map((p) => <option key={p.id} value={p.id}>{p.id} — {p.title}</option>)}
                    </optgroup>
                  ))}
                </select>
              </Field>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <p className="rounded-xl border-2 border-ink/15 bg-brand-yellow/20 px-4 py-3 text-sm">The first member is the <b>team leader</b>. Round 1 results (shortlist) are emailed to the team leader; the submission confirmation goes to every member.</p>
              {team.map((m, i) => (
                <div key={i} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
                  <p className="mb-4 font-display font-semibold">{who(i)} <span className="text-xs font-normal text-slate-500">· {i + 1} of {size}</span></p>
                  <MemberFields m={m} who={who(i)} set={(k, v) => setM(i, k, v)} />
                </div>
              ))}
            </div>
          )}

          {step === 2 && <MentorStep v={mentor} set={setMentor} />}

          {step === 3 && (
            <div className="space-y-4">
              <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }} onClick={() => fileRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 py-14 text-center transition ${drag ? 'border-brand-cyan bg-brand-cyan/10' : file ? 'border-brand-lime/60 bg-brand-lime/[0.06]' : 'border-white/20 hover:border-white/40'}`}>
                <input ref={fileRef} type="file" accept=".ppt,.pptx,.pdf" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
                {file ? <CheckCircle2 size={40} className="text-brand-lime" /> : <Upload size={40} className="text-brand-cyan" />}
                <p className="mt-4 font-semibold">{file ? file.name : 'Drop your PPT here or tap to choose'}</p>
                <p className="mt-1 text-xs text-slate-400">{file ? `${(file.size / 1048576).toFixed(1)} MB · tap to change` : `.pptx, .ppt or .pdf · up to ${MAX_MB} MB`}</p>
              </div>
              <p className="text-sm text-slate-400">Use <b className="text-white">only the official 7-slide template from this website</b> (not your own or any other template) about your <b className="text-white">screening</b> problem. Any team can pick any problem, whatever branch its members belong to.{LINKS.pptTemplate && <> <a className="font-semibold text-brand-cyan hover:underline" href={LINKS.pptTemplate} download>Download template</a></>}</p>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4 text-sm">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <p className="text-xs uppercase tracking-wider text-slate-400">Team</p>
                <p className="mt-1 font-display text-xl font-semibold">{teamName} <span className="text-sm font-normal text-slate-400">· {size} members</span></p>
                <p className="mt-1 text-slate-300">{problem?.id} — {problem?.title}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <ul className="space-y-2">{team.map((m, i) => <li key={i}><b>{m.name}</b> {i === 0 && <span className="text-brand-cyan">(leader)</span>} · {m.roll.toUpperCase()} · {m.branch} · {m.batch} · {m.year} {m.section} · {m.phone} · {m.email} · <span className="text-brand-lime">ID ✓</span></li>)}</ul>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"><p className="text-xs uppercase tracking-wider text-slate-400">Round 1 mentor</p><p className="mt-1">{mentor.want === 'yes' ? <><b>{mentor.name}</b> · {mentor.dept}</> : 'No mentor requested'}</p></div>
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5"><FileUp className="text-brand-lime" size={20} /> {file?.name}</div>
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 p-4">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-4 w-4" />
                <span className="text-slate-300">We confirm all details and ID cards are genuine, the PPT is our own work, each member is in only one team, and we accept the rules. The team name or one member can be changed only once, through a request approved by the organisers.</span>
              </label>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {err && <p className="mt-5 flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-700"><AlertCircle size={16} className="shrink-0" />{err}</p>}
      <div className="mt-8 flex items-center justify-between gap-3">
        <button onClick={() => { setErr(''); setStep(Math.max(0, step - 1)); }} disabled={step === 0 || busy} className="btn-ghost disabled:opacity-30"><ArrowLeft size={16} /> Back</button>
        {step < 4 ? <button onClick={next} className="btn-primary">Next <ArrowRight size={16} /></button>
          : <button onClick={submit} disabled={busy} className="btn-primary disabled:opacity-60">{busy ? <><Loader2 size={16} className="animate-spin" /> Uploading… don’t close</> : <>Submit Round 1 <Check size={16} /></>}</button>}
      </div>
    </div>
  );
}

const fmtDt = (v: string) => { const d = new Date(v); return v && !isNaN(+d) ? d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—'; };
type Status = { team: string; teamId: string; problem: string; status: string; paid: boolean; published: boolean; whatsapp?: string; paymentLink?: string; members: { index: number; name: string; roll: string; branch: string; change?: string }[]; modification: string; changePending?: boolean; memberNote?: string;
  dropped?: { reason: string; at: string }; movedBack?: { at: string; closedAt: string }; balance?: { due: number; names: string[]; pending: boolean }; payBy?: string; payLate?: boolean;
  leader?: boolean; pptChange?: string; pptRequestOpen?: boolean; pptUploadOpen?: boolean; pptUploadUntil?: string; payState?: string; payOnSite?: boolean;
  idResubmit?: { index: number; name: string; roll: string; note: string }[]; memberChangeOpen?: boolean; consent?: Consent | null; venue?: { lab?: string; table?: number | null; tableTo?: number | null; note?: string; locked?: boolean; done?: number; total?: number; waiting?: string[]; notYet?: boolean; balance?: number; names?: string[] } | null;
  waitlistPosition?: number; rank?: number; rankOf?: number; marks?: { total: number; max: number; criteria: { label: string; max: number; score: number | null }[] | null } };
type Consent = { index: number; name: string; roll: string; type: string; parentName: string; relation: string; parentPhone: string; parentPhone2?: string; parentEdit?: boolean; hostel: string; room: string; hostelFor?: string; state: string; note: string; uploadedAt: string; due: string; hostelSingle?: boolean; done?: boolean };

/** Round 1 marks in Team status (shown only if the admin allows: total, and optionally criteria-wise). */
function Marks({ m }: { m: NonNullable<Status['marks']> }) {
  return (
    <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Your Round 1 marks (average of the judges)</p>
      {m.criteria && (
        <table className="mt-2 w-full text-sm">
          <tbody>{m.criteria.map((c) => <tr key={c.label} className="border-b border-white/5"><td className="py-1.5 pr-3 text-slate-300">{c.label}</td><td className="py-1.5 text-right font-mono"><b className="text-white">{c.score ?? '—'}</b> / {c.max}</td></tr>)}</tbody>
        </table>
      )}
      <p className="mt-2 flex items-baseline justify-between text-sm"><span className="font-semibold">Total</span><span className="font-mono"><b className="font-display text-xl text-white">{m.total}</b> / {m.max}</span></p>
    </div>
  );
}

function TeamDesk() {
  const [mode, setMode] = useState<'status' | 'change' | 'ppt'>('status');
  const [ppt, setPpt] = useState<File | null>(null);
  const [id, setId] = useState(''); const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false); const [res, setRes] = useState<Status | null>(null); const [err, setErr] = useState(''); const [msg, setMsg] = useState('');
  const [type, setType] = useState<'name' | 'member' | 'remove' | 'multi' | 'add' | 'drop'>('name');
  const [adds, setAdds] = useState<Member[]>([blank()]);
  const [otp, setOtp] = useState(''); const [otpMsg, setOtpMsg] = useState(''); const [otpBusy, setOtpBusy] = useState(false);
  const dropOn = on((EVENT as Record<string, unknown>).dropEnabled);
  const [clash, setClash] = useState<Record<number, string>>({});
  const [acts, setActs] = useState<Record<number, 'keep' | 'remove' | 'replace'>>({}); const [news, setNews] = useState<Record<number, Member>>({});
  // The highlighted banner above (“Team member change? Click here”) opens a tab of this box.
  useEffect(() => { const h = (e: Event) => { const m = (e as CustomEvent).detail; if (m === 'status' || m === 'change' || m === 'ppt') { setMode(m); setErr(''); setMsg(''); setRes(null); } }; window.addEventListener('sankalp-teamdesk', h); return () => window.removeEventListener('sankalp-teamdesk', h); }, []);
  const [newName, setNewName] = useState(''); const [idx, setIdx] = useState(0); const [nm, setNm] = useState<Member>(blank()); const [reason, setReason] = useState('');

  const check = async () => {
    setBusy(true); setErr(''); setRes(null); setMsg('');
    try { const r = await apiGet<Status>({ action: 'status', teamId: id.trim(), email: email.trim() }); if (!r.ok) throw new Error(r.error); setRes(r); }
    catch (e) { setErr(e instanceof Error && e.message ? e.message : 'Could not check. Try again.'); } finally { setBusy(false); }
  };
  const sendChange = async () => {
    setErr(''); if (!reason.trim()) { setErr('Give a reason'); return; }
    if (type === 'name' && !newName.trim()) { setErr('Enter the new team name'); return; }
    if (type === 'member') { if (!idx) { setErr('Choose the member to replace'); return; } const e = memberError(nm, 'New member'); if (e) { setErr(e); return; } }
    if (type === 'remove' && !idx) { setErr('Choose the member to remove'); return; }
    if (type === 'drop' && reason.trim().length < 10) { setErr('Write the reason for not attending in a few words'); return; }
    if (type === 'drop' && !/^\d{6}$/.test(otp.trim())) { setErr('Enter the 6-digit code sent to the team leader’s email'); return; }
    if (type === 'drop' && !confirm('Drop your team from SANKALP 2.0? Your team will not attend the hackathon. The organisers decide on your request.')) return;
    if (type === 'add') { for (let i = 0; i < adds.length; i++) { const e = memberError(adds[i], 'New member ' + (i + 1)); if (e) { setErr(e); return; } if (clash[100 + i]) { setErr(clash[100 + i]); return; } } }
    const bad = type === 'member' ? clash[0] : type === 'multi' ? Object.entries(clash).find(([k, v]) => v && Number(k) > 0 && acts[Number(k)] === 'replace')?.[1] : '';
    if (bad) { setErr(bad); return; }
    const picked = Object.entries(acts).filter(([, a]) => a !== 'keep').map(([i, a]) => ({ i: Number(i), a }));
    if (type === 'multi') {
      if (!picked.length) { setErr('Choose at least one member to remove or replace'); return; }
      const left = (res?.members.length ?? 0) - picked.filter((x) => x.a === 'remove').length;
      if (left < 2) { setErr(`A team needs at least 2 members. With these removals only ${left} would remain.`); return; }
      for (const x of picked) if (x.a === 'replace') { const e = memberError(news[x.i] ?? blank(), 'New member in place of ' + (res?.members.find((m) => m.index === x.i)?.name ?? '')); if (e) { setErr(e); return; } }
    }
    setBusy(true);
    try {
      const changes = type === 'multi' ? await Promise.all(picked.map(async (x) => (x.a === 'remove' ? { memberIndex: x.i, action: 'remove' }
        : { memberIndex: x.i, action: 'replace', member: { ...news[x.i], idCard: undefined }, idCard: await prepareIdCard(news[x.i].idCard!) }))) : undefined;
      const addList = type === 'add' ? await Promise.all(adds.map(async (m) => ({ member: { ...m, idCard: undefined }, idCard: await prepareIdCard(m.idCard!) }))) : undefined;
      const r = await api<{ requestId: string }>({ action: 'requestChange', teamId: id.trim(), email: email.trim(), type, reason, newName, changes, adds: addList, otp: type === 'drop' ? otp.trim() : undefined,
        memberIndex: idx, member: { ...nm, idCard: undefined }, idCard: type === 'member' && nm.idCard ? await prepareIdCard(nm.idCard) : undefined });
      if (!r.ok) throw new Error(r.error);
      setMsg(`Request ${r.requestId} sent. All members get an email; the change applies only after approval.`); setRes(null);
    } catch (e) { setErr(e instanceof Error && e.message ? e.message : 'Could not send. Try again.'); } finally { setBusy(false); }
  };
  const askPpt = async () => {
    setErr(''); if (!reason.trim()) { setErr('Give a reason for changing the PPT'); return; }
    setBusy(true);
    try { const r = await api<{ requestId: string }>({ action: 'requestPpt', teamId: id.trim(), email: email.trim(), reason }); if (!r.ok) throw new Error(r.error);
      setMsg(`Request ${r.requestId} sent. If the organisers approve it, you can upload the new PPT once — you will get an email.`); setRes(null); setReason(''); }
    catch (e) { setErr(e instanceof Error && e.message ? e.message : 'Could not send. Try again.'); } finally { setBusy(false); }
  };
  const sendPpt = async () => {
    setErr(''); if (!ppt) { setErr('Choose the new PPT file'); return; }
    if (!/\.(pptx?|pdf)$/i.test(ppt.name)) { setErr('Upload a .pptx, .ppt or .pdf file'); return; }
    if (ppt.size > MAX_MB * 1048576) { setErr(`File is larger than ${MAX_MB} MB`); return; }
    if (!confirm('Upload this file as your new Round 1 PPT?\n\nIt replaces your current PPT, which will be deleted. This can be done only once.')) return;
    setBusy(true);
    try { const r = await api<{ at: string }>({ action: 'uploadPpt', teamId: id.trim(), email: email.trim(), file: { name: ppt.name, type: ppt.type, data: await fileToBase64(ppt) } }); if (!r.ok) throw new Error(r.error);
      setMsg(`New PPT uploaded (${r.at}). It replaced the earlier PPT, which has been deleted. All members get an email.`); setRes(null); setPpt(null); }
    catch (e) { setErr(e instanceof Error && e.message ? e.message : 'Could not upload. Try again.'); } finally { setBusy(false); }
  };
  const tone: Record<string, string> = { Shortlisted: 'text-brand-lime', Waitlisted: 'text-amber-300', 'Not shortlisted': 'text-slate-300', Dropped: 'text-red-400' };

  return (
    <div>
      <div className="flex rounded-full border border-white/10 bg-white/5 p-1 text-xs">
        {([['status', 'Check status', Search], ['change', 'Request a change', Repeat2], ['ppt', 'Change PPT', FileUp]] as const).map(([k, l, I]) => (
          <button key={k} onClick={() => { setMode(k); setErr(''); setMsg(''); setRes(null); }} className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 font-semibold ${mode === k ? 'bg-ink text-snow' : 'text-slate-300'}`}><I size={14} />{l}</button>
        ))}
      </div>
      <p className="mt-4 text-sm text-slate-400">{mode === 'status' ? 'Any member: Team ID + your email. Shortlisted teams who pay and confirm their slot for the 24-hour hackathon get the WhatsApp group link here and by email.' : mode === 'change' ? 'Team leader only: change the team name, replace a member or remove a member — or several members together in one request. Nothing changes until the organisers approve it.' : 'Team leader only, and only once: ask to replace the Round 1 PPT. If the organisers approve, you can upload the new PPT one time.'}</p>
      <div className="mt-4 space-y-3">
        <input className={inputCls + ' uppercase'} placeholder="Team ID (e.g. SANKALP214)" value={id} onChange={(e) => setId(e.target.value)} />
        <input className={inputCls} type="email" placeholder={mode === 'status' ? 'Your email' : 'Team leader email'} value={email} onChange={(e) => setEmail(e.target.value)} />
        {!res && <button onClick={check} disabled={busy || !id || !email || !apiReady()} className="btn-primary w-full disabled:opacity-50">{busy ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />} {mode === 'status' ? 'Check status' : 'Find my team'}</button>}
        {!apiReady() && <p className="text-xs text-slate-500">Available once registrations are online.</p>}
      </div>
      {err && <p className="mt-4 text-sm text-red-300">{err}</p>}
      {msg && <p className="mt-4 rounded-xl border border-brand-lime/30 bg-brand-lime/10 p-3 text-sm text-brand-lime">{msg}</p>}

      {res && mode === 'status' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
          <p className="text-xs uppercase tracking-wider text-slate-400">{res.teamId} · {res.problem}</p>
          <p className="mt-1 font-display text-lg font-semibold">{res.team}</p>
          <p className="mt-1 text-xs text-slate-400">{res.members.map((m, i) => <span key={m.index}>{i ? ' · ' : ''}{m.name}{m.change ? <span className="ml-1 text-amber-400">({m.change})</span> : null}</span>)}</p>
          <p className={`mt-3 font-display text-2xl font-bold ${tone[res.status] ?? 'text-brand-cyan'}`}>{res.published || res.status === 'Dropped' ? res.status : 'Registration received'}</p>
          {!res.published && <p className="mt-1 text-sm text-slate-400">{PUBLIC.resultsOut ? <>Round 1 results are out. See the <a href="#results" className="font-semibold text-brand-cyan underline">Results</a> section; the team leader also gets the result by email.</> : <>Results appear here on {fmtDay(EVENT.resultsPublishAt)}.</>}</p>}
          {res.status === 'Shortlisted' && <p className="mt-2 text-sm text-slate-300">{res.paid ? '✓ Fee received — your registration and seat for SANKALP 2.0 are confirmed.' : res.payState === 'pending' ? 'Payment details received — waiting for verification. The WhatsApp group link comes with the receipt.' : 'Your registration and seat are confirmed only after the fee is paid. The WhatsApp group link is shared after the payment is checked.'}</p>}
          {res.published && !!res.rank && <p className="mt-2 text-sm text-slate-300">Round 1 rank: <b className="text-white">{res.rank}</b>{res.rankOf ? <> of {res.rankOf} teams</> : null}</p>}
          {res.status === 'Shortlisted' && !res.paid && res.payState !== 'pending' && res.payBy && (res.payLate
            ? <p className="mt-2 rounded-xl border-2 border-red-500 bg-red-500/10 p-3 text-sm font-semibold text-red-300">The last date to pay ({fmtDt(res.payBy)}) is over and the fee is not received. Your team will be moved to the waitlist. If you already paid, contact the help desk with the transaction ID now.</p>
            : <p className="mt-2 text-sm text-slate-300">Last date to pay: <b className="text-white">{fmtDt(res.payBy)}</b></p>)}
          {res.dropped && <p className="mt-2 rounded-xl border-2 border-red-500 bg-red-500/10 p-3 text-sm text-red-700"><b>Your team has dropped out of SANKALP 2.0</b> (not attending){res.dropped.reason ? ` — reason: ${res.dropped.reason}` : ''}. If this is a mistake, contact the help desk.</p>}
          {res.balance && res.balance.due > 0 && <p className="mt-2 rounded-xl border-2 border-amber-400 bg-amber-300/10 p-3 text-sm text-amber-900"><b>Balance fee ₹{res.balance.due} pending</b> for the added member{res.balance.names.length === 1 ? '' : 's'}{res.balance.names.length ? `: ${res.balance.names.join(', ')}` : ''}. {res.balance.pending ? 'Your balance payment is waiting for verification.' : 'Pay it on the Pay fee page with your Team ID. The added members’ seats are confirmed after this payment is checked.'}</p>}
          {res.movedBack && <p className="mt-2 rounded-xl border-2 border-red-500 bg-red-500/10 p-3 text-sm text-red-300"><b>Moved to the waitlist — fee not paid on time.</b> The last date to pay was {fmtDt(res.movedBack.closedAt)}. Your team was moved to the end of the waitlist on {fmtDt(res.movedBack.at)} and the seat went to the next team in the order of Round 1 marks. Payment is closed for your team. If a seat is offered to your team again, the team leader will get an email.</p>}
          {res.published && res.status === 'Waitlisted' && !!res.waitlistPosition && <p className="mt-2 text-sm text-slate-300">Waitlist position: <b className="text-white">{res.waitlistPosition}</b>. Seats that become free go to waitlisted teams in this order.</p>}
          {res.marks && <Marks m={res.marks} />}
          {res.status === 'Seat released' && <p className="mt-2 text-sm text-slate-300">The fee was not paid by the last date, so the seat was offered to a team on the waitlist.</p>}
          {res.pptChange && <p className="mt-2 text-xs text-slate-400">PPT change: {res.pptChange}</p>}
          {res.modification && <p className="mt-2 text-xs text-slate-400">Change request: {res.modification}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {res.whatsapp && <a href={res.whatsapp} target="_blank" rel="noopener noreferrer" className="btn !bg-[#25D366] !text-ink"><MessageCircle size={16} /> Join WhatsApp group</a>}
            {res.paymentLink && !res.paid && !res.payLate && (res.payOnSite ? <a href="#payment" className="btn-ghost"><Wallet size={16} /> Pay fee</a> : <a href={res.paymentLink} target="_blank" rel="noopener noreferrer" className="btn-ghost"><Wallet size={16} /> Pay fee</a>)}
          </div>
          {res.idResubmit && res.idResubmit.length > 0 && <IdAgain teamId={res.teamId} email={email} list={res.idResubmit} onDone={check} />}
          {res.venue && (res.venue.lab
            ? <div className="mt-5 rounded-xl border-2 border-brand-lime/60 bg-brand-lime/10 p-4 text-sm"><p className="text-xs font-semibold uppercase tracking-wider text-brand-lime">Your venue for the 24-hour hackathon</p><p className="mt-1 font-display text-2xl font-bold text-white">{res.venue.lab}{res.venue.table ? <span className="ml-3 rounded-lg bg-brand-lime px-2 py-0.5 text-lg text-ink">{tLabel(res.venue.table, res.venue.tableTo ?? undefined)}</span> : null}</p>{res.venue.note && <p className="mt-1 text-xs text-slate-300">{res.venue.note}</p>}<p className="mt-1 text-xs text-slate-400">All consent forms of your team are verified. Report at this lab on 8 January{res.venue.table ? ' and sit at your table number' : ''}.</p></div>
            : res.venue.balance ? <div className="mt-5 rounded-xl border border-amber-300/40 bg-amber-300/10 p-4 text-sm"><p className="font-semibold text-amber-300">🔒 Venue (lab) — not confirmed yet</p><p className="mt-1 text-xs text-slate-300">Your lab is confirmed only after the <b>balance fee of ₹{res.venue.balance.toLocaleString('en-IN')}</b>{res.venue.names?.length ? <> for {res.venue.names.join(', ')}</> : null} is paid and checked. Pay it in the Fee payment section with your Team ID.</p></div>
            : <div className="mt-5 rounded-xl border border-amber-300/40 bg-amber-300/10 p-4 text-sm"><p className="font-semibold text-amber-300">🔒 Venue (lab) — shown after consent forms are verified</p><p className="mt-1 text-xs text-slate-300">{res.venue.notYet ? 'All consent forms are verified. Your lab will appear here once the organisers assign it.' : <>Your lab is shown here only after <b>every member’s</b> consent form is uploaded and verified: <b>{res.venue.done} of {res.venue.total}</b> done.{res.venue.waiting?.length ? <> Waiting for: {res.venue.waiting.join(', ')}.</> : null}</>}</p></div>)}
          {res.consent && <ConsentPanel teamId={res.teamId} email={email} c={res.consent} onDone={check} />}
          {!res.consent && res.paid && <div className="mt-5 rounded-xl border border-brand-lime/40 bg-brand-lime/10 p-4 text-sm"><p className="font-semibold text-brand-lime">✓ Fee paid — your seat is confirmed.</p><p className="mt-1 text-xs text-slate-300"><b>Next step: consent form.</b> When consent forms open, every member logs in here (Team status) with <b>their own email</b>, downloads their form, gets it signed by a parent / guardian and uploads it. Each member also gets an email with the form.</p></div>}
        </motion.div>
      )}

      {res && mode === 'ppt' && <PptPanel res={res} reason={reason} setReason={setReason} ppt={ppt} setPpt={setPpt} busy={busy} askPpt={askPpt} sendPpt={sendPpt} />}

      {res && mode === 'change' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 space-y-3 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
          <p className="font-display text-lg font-semibold">{res.team} <span className="text-xs font-normal text-slate-400">{res.teamId}</span></p>
          {res.memberChangeOpen === false ? <p className="text-sm text-amber-300">Change requests are closed now.</p> : res.changePending ? <p className="text-sm text-amber-300">Your team has a change request waiting for approval ({res.modification}). You can raise another one after it is decided.</p> : !res.leader ? <p className="text-sm text-amber-300">Only the team leader can raise a change request. Use the team leader’s email.</p> : (
            <>
              <div className="flex gap-2 text-xs">
                {([['name', 'Change team name'], ['member', 'Replace a member'], ['remove', 'Remove a member'], ['multi', 'Several members'], ...(res.status === 'Shortlisted' && res.members.length < 4 ? [['add', 'Add members']] as const : []), ...(res.status !== 'Dropped' && dropOn ? [['drop', 'Drop out (not attending)']] as const : [])] as const).map(([k, l]) => <button key={k} onClick={() => setType(k)} className={`flex-1 rounded-xl border px-3 py-2 font-semibold ${type === k ? 'border-brand-cyan bg-brand-cyan/10 text-white' : 'border-white/15 text-slate-300'}`}>{l}</button>)}
              </div>
              {type === 'drop' ? (
                <div className="rounded-xl border-2 border-red-400/60 bg-red-500/10 p-3 text-sm text-red-800">
                  <p className="font-semibold">Drop out — your team will not attend SANKALP 2.0</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button type="button" disabled={otpBusy} onClick={async () => { setOtpBusy(true); setOtpMsg(''); try { const r = await api<{ sentTo: string }>({ action: 'dropOtp', teamId: id.trim(), email: email.trim() }); setOtpMsg(r.ok ? `Code sent to ${r.sentTo}. It works for 10 minutes.` : r.error || 'Could not send the code'); } catch { setOtpMsg('Could not send the code. Try again.'); } setOtpBusy(false); }} className="rounded-lg border border-red-300/60 px-3 py-1.5 text-xs font-semibold text-red-800 disabled:opacity-50">{otpBusy ? 'Sending…' : 'Send code to leader’s email'}</button>
                    <input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder="6-digit code" className="w-40 rounded-lg border border-red-300/50 bg-snow px-3 py-1.5 font-mono tracking-wider text-ink" />
                  </div>
                  {otpMsg && <p className="mt-1 text-xs text-red-700">{otpMsg}</p>}
                  <p className="mt-2 text-red-700">Write the reason below, enter the code, and send. The organisers decide on it. After approval your team is moved to the list of dropped teams and its seat goes to the next team.{res.paid ? ' Your team has paid: any refund is the organisers’ decision.' : ''} If you change your mind, contact the help desk.</p>
                </div>
              ) : type === 'add' ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-400">Your team has <b className="text-white">{res.members.length}</b> members, so <b className="text-white">{4 - res.members.length}</b> place(s) are free. A new member must not be in any other team (for example, a student removed from another team can join). Nothing changes until the organisers approve.</p>
                  {res.paid && <p className="rounded-xl border border-amber-300/40 bg-amber-300/10 p-3 text-sm text-amber-800">Your team has already paid. After approval, the <b>balance fee of ₹{(Number(EVENT.feePerParticipant) || 600) * adds.length}</b> ({adds.length} × ₹{Number(EVENT.feePerParticipant) || 600}) is to be paid on the <b>Pay fee</b> page with your Team ID. The team leader gets an email.</p>}
                  <div className="flex items-center gap-2 text-xs text-slate-300">Members to add:
                    {Array.from({ length: 4 - res.members.length }, (_, i) => i + 1).map((n) => <button key={n} type="button" onClick={() => setAdds((a) => Array.from({ length: n }, (_, i) => a[i] ?? blank()))} className={`rounded-lg border px-3 py-1 font-semibold ${adds.length === n ? 'border-brand-yellow bg-brand-yellow/20 text-white' : 'border-white/15'}`}>{n}</button>)}
                  </div>
                  {adds.map((m, i) => (
                    <div key={i} className="rounded-xl border border-white/10 p-3">
                      <MemberFields m={m} who={'New member ' + (i + 1)} set={(k, v) => setAdds((a) => a.map((x, j) => (j === i ? { ...x, [k]: v } : x)))} />
                      <ClashCheck teamId={id} email={email} m={m} onReason={(w) => setClash((c) => ({ ...c, [100 + i]: w }))} />
                    </div>
                  ))}
                </div>
              ) : type === 'multi' ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-400">Choose what to do for each member, all in one request. The leader stays. At least 2 members must remain in the team.</p>
                  {res.members.filter((m) => m.index > 1).map((m) => {
                    const a = acts[m.index] ?? 'keep';
                    return (
                      <div key={m.index} className="rounded-xl border border-white/10 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold">{m.name} <span className="font-normal text-slate-400">({m.roll})</span></span>
                          <div className="flex gap-1 text-xs">
                            {(['keep', 'remove', 'replace'] as const).map((k) => <button key={k} type="button" onClick={() => setActs((x) => ({ ...x, [m.index]: k }))} className={`rounded-lg border px-2.5 py-1 font-semibold capitalize ${a === k ? 'border-brand-yellow bg-brand-yellow/20 text-white' : 'border-white/15 text-slate-300'}`}>{k}</button>)}
                          </div>
                        </div>
                        {a === 'replace' && <div className="mt-3"><MemberFields m={news[m.index] ?? blank()} who={'New member in place of ' + m.name} set={(k, v) => setNews((x) => ({ ...x, [m.index]: { ...(x[m.index] ?? blank()), [k]: v } }))} />
                          <ClashCheck teamId={id} email={email} m={news[m.index] ?? blank()} onReason={(w) => setClash((c) => ({ ...c, [m.index]: w }))} /></div>}
                      </div>
                    );
                  })}
                  {(() => { const left = res.members.length - Object.values(acts).filter((v) => v === 'remove').length; return <p className={`text-xs ${left < 2 ? 'text-red-300' : 'text-slate-400'}`}>Team size after the change: {left} {left < 2 ? '— a team needs at least 2 members' : ''}</p>; })()}
                </div>
              ) : type === 'remove' ? (
                res.members.length <= 2 ? <p className="text-sm text-amber-300">A team needs at least 2 members, so no one can be removed.</p> : (
                  <>
                    <select className={inputCls + ' bg-navy-900'} value={idx} onChange={(e) => setIdx(Number(e.target.value))}>
                      <option value={0}>Member to remove…</option>
                      {res.members.filter((m) => m.index > 1).map((m) => <option key={m.index} value={m.index}>{m.name} ({m.roll})</option>)}
                    </select>
                    <p className="text-xs text-slate-400">{res.paid ? 'Your fee is already paid for the current team. A refund for a removed member, if any, is decided by the organisers.' : 'The fee is worked out again for the smaller team.'}</p>
                  </>
                )
              ) : type === 'name' ? <input className={inputCls} placeholder="New team name" value={newName} onChange={(e) => setNewName(e.target.value)} /> : (
                <>
                  <select className={inputCls + ' bg-navy-900'} value={idx} onChange={(e) => setIdx(Number(e.target.value))}>
                    <option value={0}>Member to replace…</option>
                    {res.members.filter((m) => m.index > 1).map((m) => <option key={m.index} value={m.index}>{m.name} ({m.roll})</option>)}
                  </select>
                  <MemberFields m={nm} who="New member" set={(k, v) => setNm((x) => ({ ...x, [k]: v }))} />
                  <ClashCheck teamId={id} email={email} m={nm} onReason={(w) => setClash((c) => ({ ...c, 0: w }))} />
                </>
              )}
              <textarea className={inputCls} rows={2} placeholder="Reason for the change" value={reason} onChange={(e) => setReason(e.target.value)} />
              <button onClick={sendChange} disabled={busy} className="btn-primary w-full disabled:opacity-60">{busy ? <Loader2 size={16} className="animate-spin" /> : <Repeat2 size={16} />} Send request</button>
              <p className="text-xs text-slate-500">Nothing changes until the organisers approve it. All members get an email.</p>
            </>
          )}
        </motion.div>
      )}
    </div>
  );
}

/** One-time PPT change: ask → admin approves → upload the new file once. */
function PptPanel({ res, reason, setReason, ppt, setPpt, busy, askPpt, sendPpt }: { res: Status; reason: string; setReason: (v: string) => void; ppt: File | null; setPpt: (f: File | null) => void; busy: boolean; askPpt: () => void; sendPpt: () => void }) {
  const st = res.pptChange || '';
  const until = res.pptUploadUntil ? new Date(res.pptUploadUntil).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '';
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 space-y-3 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
      <p className="font-display text-lg font-semibold">{res.team} <span className="text-xs font-normal text-slate-400">{res.teamId}</span></p>
      {!res.leader ? <p className="text-sm text-amber-300">Only the team leader can change the PPT. Use the team leader’s email.</p>
        : /^Re-uploaded/.test(st) ? <p className="flex items-center gap-2 text-sm text-brand-lime"><CheckCircle2 size={16} /> {st}. The PPT can be changed only once.</p>
        : /^Rejected/.test(st) ? <p className="text-sm text-red-300">Your PPT change request was not approved. Your earlier PPT stays as the submission.</p>
        : /^Requested/.test(st) ? <p className="text-sm text-amber-300">Your request is waiting for approval ({st}). You will get an email when the organisers decide.</p>
        : /^Approved/.test(st) ? (res.pptUploadOpen ? (
          <>
            <p className="text-sm text-brand-lime">Approved. Upload the new PPT <b>once</b>{until ? <> before <b>{until}</b></> : null}. Use the official template. It replaces your current PPT, which is then deleted.</p>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-white/20 px-4 py-3 text-sm text-slate-300 hover:border-brand-cyan/60">
              <Upload size={16} /> {ppt ? `${ppt.name} · ${(ppt.size / 1048576).toFixed(1)} MB` : `.pptx, .ppt or .pdf · up to ${MAX_MB} MB`}
              <input type="file" accept=".ppt,.pptx,.pdf" className="hidden" onChange={(e) => setPpt(e.target.files?.[0] ?? null)} />
            </label>
            <button onClick={sendPpt} disabled={busy || !ppt} className="btn-primary w-full disabled:opacity-60">{busy ? <><Loader2 size={16} className="animate-spin" /> Uploading… don’t close</> : <><FileUp size={16} /> Upload new PPT (one time only)</>}</button>
          </>
        ) : <p className="text-sm text-slate-400">The time to upload the new PPT is over.</p>)
        : !res.pptRequestOpen ? <p className="text-sm text-slate-400">PPT change requests are closed.</p> : (
          <>
            <textarea className={inputCls} rows={2} placeholder="Why do you want to change the PPT?" value={reason} onChange={(e) => setReason(e.target.value)} />
            <button onClick={askPpt} disabled={busy} className="btn-primary w-full disabled:opacity-60">{busy ? <Loader2 size={16} className="animate-spin" /> : <Repeat2 size={16} />} Ask to change the PPT (one time only)</button>
            <p className="text-xs text-slate-500">The organisers approve or reject the request once. Your current PPT stays until a new one is uploaded.</p>
          </>
        )}
    </motion.div>
  );
}

export function Register({ now }: { now: number }) {
  return (
    <section id="register" className="section">
      <div className="glow-orb right-0 top-20 h-96 w-96 bg-brand-blue/40" />
      <div className="container-x relative">
        <SectionHead {...head('register')} />
        <div className="mt-8"><InternalNotice /></div>
        <TeamDeskBanner />
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
          <Reveal className="card !p-5 sm:!p-8"><RegistrationForm now={now} /></Reveal>
          <Reveal delay={0.1} className="space-y-6">
            <div id="team-desk" className="card scroll-mt-28"><TeamDesk /></div>
            <div className="card">
              <div className="flex items-center gap-3"><Users size={20} className="text-brand-cyan" /><p className="font-display text-lg font-semibold">Guidelines before you register</p></div>
              <ul className="mt-4 space-y-2 text-sm text-slate-300">
                {[...GUIDELINES.map((g) => g.replace(/\{closes\}/g, VARS.closes))].map((x) => <li key={x} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-brand-lime" />{x}</li>)}
              </ul>
            </div>
            <FeeCalc />
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/** A student whose ID card the help desk could not verify uploads it again (own email or the leader's). */
function IdAgain({ teamId, email, list, onDone }: { teamId: string; email: string; list: { index: number; name: string; roll: string; note: string }[]; onDone: () => void }) {
  const [file, setFile] = useState<Record<number, File | null>>({}); const [busy, setBusy] = useState(0); const [err, setErr] = useState('');
  const send = async (i: number) => {
    const f = file[i]; if (!f) return; setErr(''); setBusy(i);
    try { const r = await api({ action: 'reuploadId', teamId, email: email.trim(), index: i, file: await prepareIdCard(f) }); if (!r.ok) throw new Error(r.error); onDone(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Could not upload.'); } finally { setBusy(0); }
  };
  return (
    <div className="mt-5 rounded-xl border border-red-300/40 bg-red-400/10 p-4">
      <p className="font-semibold text-red-700">Upload the college ID card again</p>
      <p className="mt-1 text-xs text-slate-500">The help desk could not verify these ID cards. Upload a clear photo of the front side (name and roll number readable).</p>
      {list.map((m) => (
        <div key={m.index} className="mt-3 rounded-lg bg-white/[0.04] p-3 text-sm">
          <p><b>{m.name}</b> ({m.roll}){m.note && <span className="text-xs text-slate-400"> — {m.note}</span>}</p>
          <IdUpload file={file[m.index] ?? null} onPick={(f) => setFile((x) => ({ ...x, [m.index]: f }))} />
          <button onClick={() => send(m.index)} disabled={!file[m.index] || !!busy} className="btn-primary mt-2 !py-1.5 text-xs disabled:opacity-50">{busy === m.index ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} Upload ID card</button>
        </div>
      ))}
      {err && <p className="mt-2 text-xs text-red-700">{err}</p>}
    </div>
  );
}

/** Each student of a paid team: download the personal consent form, fill in the details and upload the signed form. */
function ConsentPanel({ teamId, email, c, onDone }: { teamId: string; email: string; c: Consent; onDone: () => void }) {
  const [f, setF] = useState({ type: c.type || '', parentName: c.parentName, relation: c.relation || 'Father', parentPhone: c.parentPhone, parentPhone2: c.parentPhone2 || '', hostel: c.hostel, room: c.room, hostelFor: c.hostelFor || '' });
  const [file, setFile] = useState<File | null>(null); const [busy, setBusy] = useState(''); const [err, setErr] = useState(''); const [ok, setOk] = useState('');
  const done = c.state === 'verified' || !!c.done; const sent = c.state === 'submitted'; const covered = c.state === 'hostel';
  const single = f.type === 'hostel' && c.hostelSingle !== false; // hostellers: one undertaking from the hostel in-charge
  const download = async () => {
    setBusy('dl'); setErr('');
    try { const r = await api<{ name: string; data: string }>({ action: 'consentDownload', teamId, email: email.trim() }); if (!r.ok) throw new Error(r.error);
      const bin = atob(r.data); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
      Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([a], { type: 'application/pdf' })), download: r.name }).click(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Could not download.'); } finally { setBusy(''); }
  };
  const submit = async () => {
    setErr(''); setOk('');
    if (!f.type) { setErr('Choose day scholar or hosteller.'); return; }
    if (!f.parentName.trim()) { setErr('Enter your parent’s / guardian’s name.'); return; }
    if (!/^[6-9]\d{9}$/.test(f.parentPhone.replace(/\D/g, ''))) { setErr('Enter a valid 10-digit mobile number of your parent / guardian.'); return; }
    if (f.parentPhone2.trim() && !/^[6-9]\d{9}$/.test(f.parentPhone2.replace(/\D/g, ''))) { setErr('The second number is not a valid 10-digit mobile number. Leave it empty if there is none.'); return; }
    if (f.type === 'hostel' && (!f.hostelFor || !f.hostel.trim() || !f.room.trim())) { setErr('Choose boys or girls hostel and enter the hostel name and room number.'); return; }
    if (!file && !single) { setErr('Choose the photo or scan of the signed form.'); return; }
    setBusy('up');
    try { const r = await api({ action: 'consentSubmit', teamId, email: email.trim(), ...f, file: file ? await prepareIdCard(file) : undefined }); if (!r.ok) throw new Error(r.error); setOk(file ? 'Consent form uploaded. The organisers will check it.' : 'Details saved. Your hostel in-charge signs one undertaking for all SANKALP hostellers — nothing more to upload.'); onDone(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Could not upload.'); } finally { setBusy(''); }
  };
  return (
    <div className="mt-5 rounded-xl border border-white/15 bg-white/[0.04] p-4 text-sm">
      {!done && <p className="mb-2 rounded-lg bg-brand-lime/15 px-3 py-2 text-xs font-semibold text-brand-lime">✓ Your team’s fee is paid. Next step: each member fills in and uploads their own consent form here.</p>}
      <p className="font-semibold">Consent form · {c.name} ({c.roll})</p>
      <p className={`mt-1 text-xs ${done ? 'text-brand-lime' : c.state === 'redo' ? 'text-red-300' : 'text-slate-400'}`}>
        {done ? (c.type === 'hostel' && c.state !== 'verified' ? '✓ Covered by the undertaking signed by your hostel in-charge.' : '✓ Verified by the organisers. Bring the signed paper form on 8 January.') : covered ? 'Details saved (hosteller). Your hostel in-charge signs one undertaking for all SANKALP hostellers; you need not upload a form.' : sent ? 'Uploaded — waiting for the organisers to check it.' : c.state === 'redo' ? `Please upload again: ${c.note}` : `Not uploaded yet.${c.due ? ` Last date: ${new Date(c.due).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}.` : ''}`}
      </p>
      {!done && (
        <>
          <button onClick={download} disabled={!!busy} className="btn-ghost mt-3 !py-1.5 text-xs">{busy === 'dl' ? <Loader2 size={14} className="animate-spin" /> : null} Download my consent form (PDF)</button>
          <div className="mt-3 flex gap-2 text-xs">
            {([['day', 'Day scholar — parent signs'], ['hostel', 'Hosteller — hostel in-charge signs one undertaking']] as const).map(([k, l]) => <button key={k} onClick={() => setF({ ...f, type: k })} className={`flex-1 rounded-xl border px-3 py-2 font-semibold ${f.type === k ? 'border-brand-cyan bg-brand-cyan/10 text-white' : 'border-white/15 text-slate-300'}`}>{l}</button>)}
          </div>
          <p className="mt-3 text-xs font-semibold text-slate-300">Parent / guardian details <span className="text-red-300">(* required)</span></p>
          <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input className={inputCls} placeholder="Parent / guardian name *" value={f.parentName} onChange={(e) => setF({ ...f, parentName: e.target.value })} />
            <select className={inputCls + ' bg-navy-900'} value={f.relation} onChange={(e) => setF({ ...f, relation: e.target.value })}>{['Father', 'Mother', 'Guardian'].map((x) => <option key={x}>{x}</option>)}</select>
            <input className={inputCls} inputMode="numeric" placeholder="Parent mobile number *" value={f.parentPhone} onChange={(e) => setF({ ...f, parentPhone: e.target.value })} />
            <input className={inputCls} inputMode="numeric" placeholder="Second mobile number (optional)" value={f.parentPhone2} onChange={(e) => setF({ ...f, parentPhone2: e.target.value })} />
          </div>
          {f.type === 'hostel' && <>
            <div className="mt-2 flex gap-2 text-xs">{([['boys', 'Boys hostel'], ['girls', 'Girls hostel']] as const).map(([k, l]) => <button key={k} onClick={() => setF({ ...f, hostelFor: k })} className={`flex-1 rounded-xl border px-3 py-2 font-semibold ${f.hostelFor === k ? 'border-brand-cyan bg-brand-cyan/10 text-white' : 'border-white/15 text-slate-300'}`}>{l}</button>)}</div>
            <div className="mt-2 grid grid-cols-2 gap-2"><input className={inputCls} placeholder="Hostel name / block" value={f.hostel} onChange={(e) => setF({ ...f, hostel: e.target.value })} /><input className={inputCls} placeholder="Room number" value={f.room} onChange={(e) => setF({ ...f, room: e.target.value })} /></div>
          </>}
          <p className="mt-2 text-xs text-slate-400">{f.type === 'hostel' ? (single ? 'Hostellers: you do not need to upload a form. The organisers take ONE undertaking from the hostel in-charge (boys and girls separately) for all SANKALP hostellers. Fill your details and parent’s number and save. We may also inform your parent.' : 'Hostellers: the hostel warden signs the form. We may also inform your parent.') : 'Day scholars: your parent or guardian signs the form. Our team may call them.'}</p>
          <p className="mt-2 rounded-lg bg-white/[0.05] px-3 py-2 text-xs text-slate-300"><b>Parent’s mobile number is required.</b> Our organising team calls parents to inform them about the 24-hour event. <b>Medicines:</b> if you take any medicines, it is your parent’s responsibility to make sure you carry them. For any help, contact the help desk (numbers on the website and on the form).</p>
          <label className="mt-2 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-white/20 px-4 py-3 text-sm text-slate-300 hover:border-brand-cyan/60"><Upload size={16} /> {file ? file.name : single ? 'Signed form (optional for hostellers)' : 'Photo or scan of the signed form (image or PDF)'}
            <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
          {single && <p className="mt-1 text-[11px] text-slate-500">Optional for hostellers.</p>}
          <button onClick={submit} disabled={!!busy} className="btn-primary mt-3 w-full !py-2 disabled:opacity-60">{busy === 'up' ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} {single && !file ? 'Save my details' : 'Upload signed consent form'}</button>
        </>
      )}
      {(done || sent || covered) && c.parentEdit && <ParentEdit teamId={teamId} email={email} c={c} onDone={onDone} />}
      {err && <p className="mt-2 text-xs text-red-300">{err}</p>}
      {ok && <p className="mt-2 text-xs text-brand-lime">{ok}</p>}
    </div>
  );
}
/** After submitting: correct the parent / guardian details (only while the admin allows it). */
function ParentEdit({ teamId, email, c, onDone }: { teamId: string; email: string; c: Consent; onDone: () => void }) {
  const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  const [f, setF] = useState({ parentName: c.parentName, relation: c.relation || 'Father', parentPhone: c.parentPhone, parentPhone2: c.parentPhone2 || '' });
  const save = async () => {
    setMsg(''); if (!f.parentName.trim() || !/^[6-9]\d{9}$/.test(f.parentPhone.replace(/\D/g, ''))) { setMsg('Enter the parent’s name and a valid 10-digit mobile number.'); return; }
    setBusy(true);
    try { const r = await api({ action: 'consentParentEdit', teamId, email: email.trim(), ...f }); if (!r.ok) throw new Error(r.error); setMsg('Saved. The organisers can see the new details.'); setOpen(false); onDone(); }
    catch (e) { setMsg(e instanceof Error ? e.message : 'Could not save.'); } finally { setBusy(false); }
  };
  return (
    <div className="mt-3 border-t border-white/10 pt-3 text-xs">
      <p className="text-slate-400">Parent: <b className="text-white">{c.parentName}</b> ({c.relation}) · {c.parentPhone}{c.parentPhone2 ? ` / ${c.parentPhone2}` : ''}</p>
      {!open ? <button onClick={() => setOpen(true)} className="btn-ghost mt-2 !py-1 text-xs">Correct parent details</button> : (
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input className={inputCls} placeholder="Parent / guardian name *" value={f.parentName} onChange={(e) => setF({ ...f, parentName: e.target.value })} />
          <select className={inputCls + ' bg-navy-900'} value={f.relation} onChange={(e) => setF({ ...f, relation: e.target.value })}>{['Father', 'Mother', 'Guardian'].map((x) => <option key={x}>{x}</option>)}</select>
          <input className={inputCls} inputMode="numeric" placeholder="Parent mobile number *" value={f.parentPhone} onChange={(e) => setF({ ...f, parentPhone: e.target.value })} />
          <input className={inputCls} inputMode="numeric" placeholder="Second mobile number (optional)" value={f.parentPhone2} onChange={(e) => setF({ ...f, parentPhone2: e.target.value })} />
          <button onClick={save} disabled={busy} className="btn-primary !py-1.5 text-xs sm:col-span-2">{busy ? <Loader2 size={14} className="animate-spin" /> : null} Save parent details</button>
        </div>
      )}
      {msg && <p className="mt-1 text-brand-lime">{msg}</p>}
    </div>
  );
}

/** Highlighted links to the Team status box: students were not sure where to change members or fill the consent form. */
function TeamDeskBanner() {
  const go = (m: 'status' | 'change') => { window.dispatchEvent(new CustomEvent('sankalp-teamdesk', { detail: m })); document.getElementById('team-desk')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-2">
      <button onClick={() => go('change')} className="flex items-center gap-3 rounded-2xl border-[3px] border-ink bg-brand-yellow px-4 py-3 text-left text-ink shadow-[0_5px_0_#0B1D30] transition hover:-translate-y-0.5">
        <Repeat2 size={26} className="shrink-0" />
        <span><b className="block font-display text-lg leading-tight">Team member change? Click here</b><span className="text-sm">Team leader: replace or remove a member, or change the team name (Team status → Request a change).</span></span>
      </button>
      <button onClick={() => go('status')} className="flex items-center gap-3 rounded-2xl border-[3px] border-ink bg-brand-mint px-4 py-3 text-left text-ink shadow-[0_5px_0_#0B1D30] transition hover:-translate-y-0.5">
        <FileUp size={26} className="shrink-0" />
        <span><b className="block font-display text-lg leading-tight">Fee paid? Fill your consent form here</b><span className="text-sm">Each member: Team status → your Team ID and <b>your own email</b> → download, sign and upload the form.</span></span>
      </button>
    </div>
  );
}
