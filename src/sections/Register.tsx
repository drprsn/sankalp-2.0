import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, FileUp, Loader2, MessageCircle, Plus, Search, Trash2, Upload, Users, Wallet } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { EVENT, LINKS } from '../config/event';
import { SCREENING_PROBLEMS, TRACKS } from '../data/problems';
import { Reveal, SectionHead } from '../components/ui';
import { api, apiGet, apiReady, fileToBase64 } from '../lib/api';
import { fmtDay, t } from '../lib/time';

type Member = { name: string; roll: string; branch: string; batch: string; year: string; section: string; phone: string; email: string };
const blank = (): Member => ({ name: '', roll: '', branch: '', batch: '', year: '', section: '', phone: '', email: '' });
const BATCHES = ['2023–2027', '2024–2028', '2025–2029', '2026–2030', '2022–2026'];
const YEARS = ['I', 'II', 'III', 'IV'];
const MAX_MB = 10;
const STEPS = ['Team', 'Members', 'PPT', 'Review'];

const input = 'w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const label = 'mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400';

function Field({ l, children, hint }: { l: string; children: React.ReactNode; hint?: string }) {
  return <label className="block"><span className={label}>{l}</span>{children}{hint && <span className="mt-1 block text-[11px] text-slate-500">{hint}</span>}</label>;
}

function memberError(m: Member, i: number): string | null {
  if (!m.name.trim()) return `Member ${i + 1}: enter full name`;
  if (!m.roll.trim()) return `Member ${i + 1}: enter roll number`;
  if (!m.branch) return `Member ${i + 1}: choose branch`;
  if (!m.batch) return `Member ${i + 1}: choose batch`;
  if (!m.year) return `Member ${i + 1}: choose year`;
  if (!/^[6-9]\d{9}$/.test(m.phone)) return `Member ${i + 1}: enter a 10-digit mobile number`;
  if ((i === 0 || m.email) && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m.email)) return `Member ${i + 1}: enter a valid email`;
  return null;
}

function RegistrationForm({ now }: { now: number }) {
  const [step, setStep] = useState(0);
  const [teamName, setTeamName] = useState('');
  const [problemId, setProblemId] = useState('');
  const [members, setMembers] = useState<Member[]>([blank(), blank()]);
  const [file, setFile] = useState<File | null>(null);
  const [agree, setAgree] = useState(false);
  const [hp, setHp] = useState(''); // honeypot
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ teamId: string; team: string } | null>(null);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const open = now >= t(EVENT.registrationOpens) && now <= t(EVENT.registrationCloses) && !(EVENT as { registrationPaused?: boolean }).registrationPaused;
  const problem = SCREENING_PROBLEMS.find((p) => p.id === problemId);
  const setM = (i: number, k: keyof Member, v: string) => setMembers((ms) => ms.map((m, j) => (j === i ? { ...m, [k]: v } : m)));

  const stepError = (s: number): string | null => {
    if (s === 0) { if (!teamName.trim()) return 'Enter a team name'; if (!problemId) return 'Choose a screening problem statement'; }
    if (s === 1) {
      for (let i = 0; i < members.length; i++) { const e = memberError(members[i], i); if (e) return e; }
      const rolls = members.map((m) => m.roll.trim().toUpperCase());
      if (new Set(rolls).size !== rolls.length) return 'The same roll number is entered twice';
    }
    if (s === 2) { if (!file) return 'Upload your PPT'; }
    if (s === 3) { if (!agree) return 'Please accept the declaration'; }
    return null;
  };
  const next = () => { const e = stepError(step); if (e) { setErr(e); return; } setErr(''); setStep(step + 1); };

  const pick = (f?: File | null) => {
    if (!f) return;
    const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
    if (!['ppt', 'pptx', 'pdf'].includes(ext)) { setErr('Upload a .pptx, .ppt or .pdf file'); return; }
    if (f.size > MAX_MB * 1024 * 1024) { setErr(`File is larger than ${MAX_MB} MB`); return; }
    setErr(''); setFile(f);
  };

  const submit = async () => {
    for (let s = 0; s < 4; s++) { const e = stepError(s); if (e) { setErr(e); setStep(s); return; } }
    if (!apiReady()) { setErr('Online submission is not connected yet. Please try again later.'); return; }
    setBusy(true); setErr('');
    try {
      const data = await fileToBase64(file!);
      const res = await api<{ teamId: string; team: string }>({
        action: 'register', website: hp, teamName: teamName.trim(), problemId, problemTitle: problem?.title ?? '',
        members: members.map((m) => ({ ...m, roll: m.roll.trim().toUpperCase(), email: m.email.trim().toLowerCase() })),
        file: { name: file!.name, type: file!.type, data },
      });
      if (!res.ok) throw new Error(res.error);
      setDone({ teamId: res.teamId, team: res.team });
    } catch (e) {
      setErr(e instanceof Error && e.message ? e.message : 'Could not submit. Check your internet and try again.');
    } finally { setBusy(false); }
  };

  if (done) {
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center py-10 text-center">
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.2 }} className="grid h-20 w-20 place-items-center rounded-full bg-brand-lime text-ink"><Check size={40} strokeWidth={3} /></motion.span>
        <p className="mt-6 font-display text-3xl font-bold">You’re registered!</p>
        <p className="mt-2 text-slate-300">Team <b className="text-white">{done.team}</b></p>
        <p className="mt-6 text-xs uppercase tracking-widest text-slate-400">Your Team ID</p>
        <p className="mt-1 rounded-2xl border border-brand-cyan/40 bg-brand-cyan/10 px-6 py-3 font-mono text-3xl font-bold text-brand-cyan">{done.teamId}</p>
        <p className="mt-6 max-w-md text-sm text-slate-400">A confirmation email has been sent to the team leader. Keep the Team ID safe — use it with the leader’s email to check your status after {fmtDay(EVENT.resultsPublishAt)}.</p>
      </motion.div>
    );
  }

  if (!open) {
    const before = now < t(EVENT.registrationOpens);
    return (
      <div className="flex flex-col items-center py-14 text-center">
        <AlertCircle size={40} className="text-brand-cyan" />
        <p className="mt-5 font-display text-2xl font-semibold">{before ? `Registration opens ${fmtDay(EVENT.registrationOpens)}` : (EVENT as { registrationPaused?: boolean }).registrationPaused ? 'Registration is paused' : 'Registration is closed'}</p>
        <p className="mt-2 max-w-md text-sm text-slate-400">{before ? 'Come back then to register your team.' : 'Registered teams can check their status on the right using the Team ID and leader email.'}</p>
      </div>
    );
  }

  return (
    <div>
      <ol className="flex items-center gap-2">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-1 items-center gap-2">
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold transition ${i < step ? 'bg-brand-lime text-ink' : i === step ? 'bg-brand-cyan text-ink' : 'bg-white/10 text-slate-400'}`}>{i < step ? <Check size={14} /> : i + 1}</span>
            <span className={`hidden text-xs font-semibold sm:block ${i === step ? 'text-white' : 'text-slate-500'}`}>{s}</span>
            {i < STEPS.length - 1 && <span className={`h-px flex-1 ${i < step ? 'bg-brand-lime/60' : 'bg-white/10'}`} />}
          </li>
        ))}
      </ol>

      <input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} className="hidden" aria-hidden name="website" />

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }} className="mt-8">
          {step === 0 && (
            <div className="space-y-5">
              <Field l="Team name"><input className={input} value={teamName} maxLength={60} onChange={(e) => setTeamName(e.target.value)} placeholder="e.g. Code Crusaders" /></Field>
              <Field l="Screening problem statement (Round 1)" hint="This is only for screening. Event-day problem statements are different and revealed on 8 Jan.">
                <select className={input + ' appearance-none bg-navy-900'} value={problemId} onChange={(e) => setProblemId(e.target.value)}>
                  <option value="">Choose one…</option>
                  {TRACKS.map((tr) => (
                    <optgroup key={tr.name} label={tr.full}>
                      {SCREENING_PROBLEMS.filter((p) => p.track === tr.name).map((p) => <option key={p.id} value={p.id}>{p.id} — {p.title}</option>)}
                    </optgroup>
                  ))}
                </select>
              </Field>
              {problem && <p className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300">{problem.summary}</p>}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              {members.map((m, i) => (
                <div key={i} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <p className="font-display font-semibold">{i === 0 ? 'Team leader' : `Member ${i + 1}`}</p>
                    {i >= 2 && <button onClick={() => setMembers(members.filter((_, j) => j !== i))} className="flex items-center gap-1 text-xs text-slate-400 hover:text-red-300"><Trash2 size={14} /> Remove</button>}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field l="Full name"><input className={input} value={m.name} onChange={(e) => setM(i, 'name', e.target.value)} /></Field>
                    <Field l="Roll number"><input className={input + ' uppercase'} value={m.roll} onChange={(e) => setM(i, 'roll', e.target.value)} placeholder="e.g. 23331A0501" /></Field>
                    <Field l="Branch"><select className={input + ' bg-navy-900'} value={m.branch} onChange={(e) => setM(i, 'branch', e.target.value)}><option value="">Choose…</option>{EVENT.departments.map((d) => <option key={d}>{d}</option>)}</select></Field>
                    <Field l="Batch"><select className={input + ' bg-navy-900'} value={m.batch} onChange={(e) => setM(i, 'batch', e.target.value)}><option value="">Choose…</option>{BATCHES.map((b) => <option key={b}>{b}</option>)}</select></Field>
                    <div className="grid grid-cols-2 gap-3">
                      <Field l="Year"><select className={input + ' bg-navy-900'} value={m.year} onChange={(e) => setM(i, 'year', e.target.value)}><option value="">—</option>{YEARS.map((y) => <option key={y}>{y}</option>)}</select></Field>
                      <Field l="Section"><input className={input + ' uppercase'} maxLength={5} value={m.section} onChange={(e) => setM(i, 'section', e.target.value)} placeholder="A" /></Field>
                    </div>
                    <Field l="Mobile (WhatsApp)"><input className={input} inputMode="numeric" maxLength={10} value={m.phone} onChange={(e) => setM(i, 'phone', e.target.value.replace(/\D/g, ''))} placeholder="10 digits" /></Field>
                    <div className="sm:col-span-2"><Field l={i === 0 ? 'Email (results are sent here)' : 'Email (optional)'}><input className={input} type="email" value={m.email} onChange={(e) => setM(i, 'email', e.target.value)} /></Field></div>
                  </div>
                </div>
              ))}
              {members.length < EVENT.teamSize.max && (
                <button onClick={() => setMembers([...members, blank()])} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-white/20 py-4 text-sm text-slate-300 hover:border-brand-cyan/60 hover:text-white"><Plus size={16} /> Add member {members.length + 1} (optional)</button>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div
                onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
                onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }}
                onClick={() => fileRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 py-14 text-center transition ${drag ? 'border-brand-cyan bg-brand-cyan/10' : file ? 'border-brand-lime/60 bg-brand-lime/[0.06]' : 'border-white/20 hover:border-white/40'}`}
              >
                <input ref={fileRef} type="file" accept=".ppt,.pptx,.pdf" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
                {file ? <CheckCircle2 size={40} className="text-brand-lime" /> : <Upload size={40} className="text-brand-cyan" />}
                <p className="mt-4 font-semibold">{file ? file.name : 'Drop your PPT here or tap to choose'}</p>
                <p className="mt-1 text-xs text-slate-400">{file ? `${(file.size / 1048576).toFixed(1)} MB · tap to change` : `.pptx, .ppt or .pdf · up to ${MAX_MB} MB`}</p>
              </div>
              <p className="text-sm text-slate-400">Use the official template: 7 slides on your <b className="text-white">screening</b> problem statement.
                {LINKS.pptTemplate && <> <a className="font-semibold text-brand-cyan hover:underline" href={LINKS.pptTemplate} download>Download template</a></>}</p>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 text-sm">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <p className="text-xs uppercase tracking-wider text-slate-400">Team</p>
                <p className="mt-1 font-display text-xl font-semibold">{teamName}</p>
                <p className="mt-1 text-slate-300">{problem?.id} — {problem?.title}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <p className="text-xs uppercase tracking-wider text-slate-400">Members</p>
                <ul className="mt-2 space-y-2">{members.map((m, i) => <li key={i}><b>{m.name}</b> {i === 0 && <span className="text-brand-cyan">(leader)</span>} · {m.roll.toUpperCase()} · {m.branch} · {m.batch} · {m.year} {m.section} · {m.phone}</li>)}</ul>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5"><FileUp className="text-brand-lime" size={20} /> {file?.name}</div>
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 p-4">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-4 w-4 accent-cyan-400" />
                <span className="text-slate-300">We confirm all details are correct, the PPT is our own work, each member is in only one team, and we accept the rules of SANKALP 2.0. Team details cannot be changed after submission.</span>
              </label>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {err && <p className="mt-5 flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200"><AlertCircle size={16} />{err}</p>}

      <div className="mt-8 flex items-center justify-between gap-3">
        <button onClick={() => { setErr(''); setStep(Math.max(0, step - 1)); }} disabled={step === 0 || busy} className="btn-ghost disabled:opacity-30"><ArrowLeft size={16} /> Back</button>
        {step < 3 ? (
          <button onClick={next} className="btn-primary">Next <ArrowRight size={16} /></button>
        ) : (
          <button onClick={submit} disabled={busy} className="btn-primary disabled:opacity-60">{busy ? <><Loader2 size={16} className="animate-spin" /> Uploading… don’t close</> : <>Submit registration <Check size={16} /></>}</button>
        )}
      </div>
    </div>
  );
}

type Status = { team: string; teamId: string; problem: string; status: string; paid: boolean; published: boolean; whatsapp?: string; paymentLink?: string };

function StatusCheck() {
  const [id, setId] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Status | null>(null);
  const [err, setErr] = useState('');
  const check = async () => {
    setBusy(true); setErr(''); setRes(null);
    try {
      const r = await apiGet<Status>({ action: 'status', teamId: id.trim(), email: email.trim() });
      if (!r.ok) throw new Error(r.error); setRes(r);
    } catch (e) { setErr(e instanceof Error && e.message ? e.message : 'Could not check. Try again.'); } finally { setBusy(false); }
  };
  const tone = useMemo(() => ({ Shortlisted: 'text-brand-lime', Waitlisted: 'text-amber-300', 'Not shortlisted': 'text-slate-300' } as Record<string, string>), []);
  return (
    <div>
      <div className="flex items-center gap-3"><Search size={20} className="text-brand-cyan" /><p className="font-display text-xl font-semibold">Check your team status</p></div>
      <p className="mt-2 text-sm text-slate-400">Shortlisted teams get the official WhatsApp group link here and by email.</p>
      <div className="mt-5 space-y-3">
        <input className={input + ' uppercase'} placeholder="Team ID (e.g. SK27-014)" value={id} onChange={(e) => setId(e.target.value)} />
        <input className={input} type="email" placeholder="Team leader email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button onClick={check} disabled={busy || !id || !email || !apiReady()} className="btn-primary w-full disabled:opacity-50">{busy ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />} Check status</button>
        {!apiReady() && <p className="text-xs text-slate-500">Available once registrations are online.</p>}
      </div>
      {err && <p className="mt-4 text-sm text-red-300">{err}</p>}
      {res && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
          <p className="text-xs uppercase tracking-wider text-slate-400">{res.teamId} · {res.problem}</p>
          <p className="mt-1 font-display text-lg font-semibold">{res.team}</p>
          <p className={`mt-3 font-display text-2xl font-bold ${tone[res.status] ?? 'text-brand-cyan'}`}>{res.published ? res.status : 'Registration received'}</p>
          {!res.published && <p className="mt-1 text-sm text-slate-400">Results will appear here on {fmtDay(EVENT.resultsPublishAt)}.</p>}
          {res.status === 'Shortlisted' && <p className="mt-2 text-sm text-slate-300">{res.paid ? '✓ Fee received — your place is confirmed.' : 'Pay the fee by 23 Dec, 11:59 PM to confirm your place.'}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {res.whatsapp && <a href={res.whatsapp} target="_blank" rel="noopener noreferrer" className="btn !bg-[#25D366] !text-ink"><MessageCircle size={16} /> Join WhatsApp group</a>}
            {res.paymentLink && !res.paid && <a href={res.paymentLink} target="_blank" rel="noopener noreferrer" className="btn-ghost"><Wallet size={16} /> Pay fee</a>}
          </div>
        </motion.div>
      )}
    </div>
  );
}

export function Register({ now }: { now: number }) {
  return (
    <section id="register" className="section">
      <div className="glow-orb right-0 top-20 h-96 w-96 bg-brand-blue/40" />
      <div className="container-x relative">
        <SectionHead eyebrow="Register · Round 1" title={<>Register your team &amp; <span className="text-gradient">upload your PPT</span></>}
          lead="Takes about 5 minutes. Only the team leader fills this. Keep roll numbers, batch details, mobile numbers and the PPT ready." />
        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
          <Reveal className="card !p-5 sm:!p-8"><RegistrationForm now={now} /></Reveal>
          <Reveal delay={0.1} className="space-y-6">
            <div className="card"><StatusCheck /></div>
            <div className="card">
              <div className="flex items-center gap-3"><Users size={20} className="text-brand-cyan" /><p className="font-display text-lg font-semibold">Before you start</p></div>
              <ul className="mt-4 space-y-2 text-sm text-slate-300">
                {['2–4 members; any year, any department', 'Each student can be in only one team', 'One screening problem statement per team', 'PPT in the official 7-slide template (≤ 10 MB)', `Deadline: ${fmtDay(EVENT.registrationCloses)}, 11:59 PM`].map((x) => <li key={x} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-brand-lime" />{x}</li>)}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
