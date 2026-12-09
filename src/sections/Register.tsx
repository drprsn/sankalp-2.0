import { registrationForced, registrationOpen } from '../lib/phase';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, FileUp, IdCard, Loader2, MessageCircle, Repeat2, Search, Upload, Users, Wallet } from 'lucide-react';
import { useRef, useState } from 'react';
import { EVENT, LINKS } from '../config/event';
import { SCREENING_PROBLEMS, TRACKS } from '../data/problems';
import { Reveal, SectionHead } from '../components/ui';
import { FeeCalc } from './Prizes';
import { api, apiGet, apiReady, fileToBase64, prepareIdCard } from '../lib/api';
import { fmtDay, t } from '../lib/time';

type Member = { name: string; roll: string; branch: string; batch: string; year: string; section: string; phone: string; email: string; idCard: File | null };
const blank = (): Member => ({ name: '', roll: '', branch: '', batch: '', year: '', section: '', phone: '', email: '', idCard: null });
const BATCHES = ['2023–2027', '2024–2028', '2025–2029', '2026–2030', '2022–2026'];
const YEARS = ['I', 'II', 'III', 'IV'];
const MAX_MB = 10;
const STEPS = ['Team', 'Members', 'PPT', 'Review'];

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

function RegistrationForm({ now }: { now: number }) {
  const [step, setStep] = useState(0);
  const [teamName, setTeamName] = useState('');
  const [problemId, setProblemId] = useState('');
  const [size, setSize] = useState(0);
  const [members, setMembers] = useState<Member[]>([blank(), blank(), blank(), blank()]);
  const [file, setFile] = useState<File | null>(null);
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
    if (s === 0) { if (!teamName.trim()) return 'Enter the team (batch) name'; if (!size) return 'Choose the number of members'; if (!problemId) return 'Choose a screening problem statement'; }
    if (s === 1) {
      for (let i = 0; i < size; i++) { const e = memberError(team[i], who(i)); if (e) return e; }
      const rolls = team.map((m) => m.roll.trim().toUpperCase());
      if (new Set(rolls).size !== rolls.length) return 'The same roll number is entered twice';
      const mails = team.map((m) => m.email.trim().toLowerCase());
      if (new Set(mails).size !== mails.length) return 'Each member needs a different email';
    }
    if (s === 2 && !file) return 'Upload your PPT';
    if (s === 3 && !agree) return 'Please accept the declaration';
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
    for (let s = 0; s < 4; s++) { const e = stepError(s); if (e) { setErr(e); setStep(s); return; } }
    if (!apiReady()) { setErr('Online submission is not connected yet.'); return; }
    setBusy(true); setErr('');
    try {
      const ids = await Promise.all(team.map((m) => prepareIdCard(m.idCard!)));
      const res = await api<{ teamId: string; team: string }>({
        action: 'register', website: hp, teamName: teamName.trim(), problemId, problemTitle: problem?.title ?? '',
        members: team.map((m, i) => ({ name: m.name, roll: m.roll.trim().toUpperCase(), branch: m.branch, batch: m.batch, year: m.year, section: m.section, phone: m.phone, email: m.email.trim().toLowerCase(), idCard: ids[i] })),
        file: { name: file!.name, type: file!.type, data: await fileToBase64(file!) },
      });
      if (!res.ok) throw new Error(res.error);
      setDone({ teamId: res.teamId, team: res.team });
    } catch (e) { setErr(e instanceof Error && e.message ? e.message : 'Could not submit. Check your internet and try again.'); }
    finally { setBusy(false); }
  };

  if (done) {
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center py-10 text-center">
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.2 }} className="grid h-20 w-20 place-items-center rounded-full bg-brand-lime text-ink"><Check size={40} strokeWidth={3} /></motion.span>
        <p className="mt-6 font-display text-3xl font-bold">You’re registered!</p>
        <p className="mt-2 text-slate-300">Team <b className="text-white">{done.team}</b></p>
        <p className="mt-6 text-xs uppercase tracking-widest text-slate-400">Your Team ID</p>
        <p className="mt-1 rounded-2xl border border-brand-cyan/40 bg-brand-cyan/10 px-6 py-3 font-mono text-3xl font-bold text-brand-cyan">{done.teamId}</p>
        <p className="mt-6 max-w-md text-sm text-slate-400">The Team ID and team details have been emailed to <b className="text-white">every team member</b>. Any member can check the status after {fmtDay(EVENT.resultsPublishAt)} using the Team ID and their own email.</p>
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
              <Field l="Team name (batch name)"><input className={inputCls} value={teamName} maxLength={60} onChange={(e) => setTeamName(e.target.value)} placeholder="e.g. Code Crusaders" /></Field>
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
              {team.map((m, i) => (
                <div key={i} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
                  <p className="mb-4 font-display font-semibold">{who(i)} <span className="text-xs font-normal text-slate-500">· {i + 1} of {size}</span></p>
                  <MemberFields m={m} who={who(i)} set={(k, v) => setM(i, k, v)} />
                </div>
              ))}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }} onClick={() => fileRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 py-14 text-center transition ${drag ? 'border-brand-cyan bg-brand-cyan/10' : file ? 'border-brand-lime/60 bg-brand-lime/[0.06]' : 'border-white/20 hover:border-white/40'}`}>
                <input ref={fileRef} type="file" accept=".ppt,.pptx,.pdf" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
                {file ? <CheckCircle2 size={40} className="text-brand-lime" /> : <Upload size={40} className="text-brand-cyan" />}
                <p className="mt-4 font-semibold">{file ? file.name : 'Drop your PPT here or tap to choose'}</p>
                <p className="mt-1 text-xs text-slate-400">{file ? `${(file.size / 1048576).toFixed(1)} MB · tap to change` : `.pptx, .ppt or .pdf · up to ${MAX_MB} MB`}</p>
              </div>
              <p className="text-sm text-slate-400">Use the official 7-slide template about your <b className="text-white">screening</b> problem.{LINKS.pptTemplate && <> <a className="font-semibold text-brand-cyan hover:underline" href={LINKS.pptTemplate} download>Download template</a></>}</p>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 text-sm">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <p className="text-xs uppercase tracking-wider text-slate-400">Team</p>
                <p className="mt-1 font-display text-xl font-semibold">{teamName} <span className="text-sm font-normal text-slate-400">· {size} members</span></p>
                <p className="mt-1 text-slate-300">{problem?.id} — {problem?.title}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <ul className="space-y-2">{team.map((m, i) => <li key={i}><b>{m.name}</b> {i === 0 && <span className="text-brand-cyan">(leader)</span>} · {m.roll.toUpperCase()} · {m.branch} · {m.batch} · {m.year} {m.section} · {m.phone} · {m.email} · <span className="text-brand-lime">ID ✓</span></li>)}</ul>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5"><FileUp className="text-brand-lime" size={20} /> {file?.name}</div>
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 p-4">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-4 w-4 accent-cyan-400" />
                <span className="text-slate-300">We confirm all details and ID cards are genuine, the PPT is our own work, each member is in only one team, and we accept the rules. The team name or one member can be changed only once, through a request approved by the organisers.</span>
              </label>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {err && <p className="mt-5 flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200"><AlertCircle size={16} className="shrink-0" />{err}</p>}
      <div className="mt-8 flex items-center justify-between gap-3">
        <button onClick={() => { setErr(''); setStep(Math.max(0, step - 1)); }} disabled={step === 0 || busy} className="btn-ghost disabled:opacity-30"><ArrowLeft size={16} /> Back</button>
        {step < 3 ? <button onClick={next} className="btn-primary">Next <ArrowRight size={16} /></button>
          : <button onClick={submit} disabled={busy} className="btn-primary disabled:opacity-60">{busy ? <><Loader2 size={16} className="animate-spin" /> Uploading… don’t close</> : <>Submit registration <Check size={16} /></>}</button>}
      </div>
    </div>
  );
}

type Status = { team: string; teamId: string; problem: string; status: string; paid: boolean; published: boolean; whatsapp?: string; paymentLink?: string; members: { index: number; name: string; roll: string; branch: string }[]; modification: string };

function TeamDesk() {
  const [mode, setMode] = useState<'status' | 'change'>('status');
  const [id, setId] = useState(''); const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false); const [res, setRes] = useState<Status | null>(null); const [err, setErr] = useState(''); const [msg, setMsg] = useState('');
  const [type, setType] = useState<'name' | 'member'>('name');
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
    setBusy(true);
    try {
      const r = await api<{ requestId: string }>({ action: 'requestChange', teamId: id.trim(), email: email.trim(), type, reason, newName,
        memberIndex: idx, member: { ...nm, idCard: undefined }, idCard: type === 'member' && nm.idCard ? await prepareIdCard(nm.idCard) : undefined });
      if (!r.ok) throw new Error(r.error);
      setMsg(`Request ${r.requestId} sent. All members get an email; the change applies only after approval.`); setRes(null);
    } catch (e) { setErr(e instanceof Error && e.message ? e.message : 'Could not send. Try again.'); } finally { setBusy(false); }
  };
  const tone: Record<string, string> = { Shortlisted: 'text-brand-lime', Waitlisted: 'text-amber-300', 'Not shortlisted': 'text-slate-300' };

  return (
    <div>
      <div className="flex rounded-full border border-white/10 bg-white/5 p-1 text-xs">
        {([['status', 'Check status', Search], ['change', 'Request a change', Repeat2]] as const).map(([k, l, I]) => (
          <button key={k} onClick={() => { setMode(k); setErr(''); setMsg(''); setRes(null); }} className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 font-semibold ${mode === k ? 'bg-ink text-snow' : 'text-slate-300'}`}><I size={14} />{l}</button>
        ))}
      </div>
      <p className="mt-4 text-sm text-slate-400">{mode === 'status' ? 'Any member: Team ID + your email. Shortlisted teams get the WhatsApp group link here and by email.' : 'Team leader only, and only once: change the team name or replace one member. Applies after admin approval.'}</p>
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
          <p className="mt-1 text-xs text-slate-400">{res.members.map((m) => m.name).join(' · ')}</p>
          <p className={`mt-3 font-display text-2xl font-bold ${tone[res.status] ?? 'text-brand-cyan'}`}>{res.published ? res.status : 'Registration received'}</p>
          {!res.published && <p className="mt-1 text-sm text-slate-400">Results appear here on {fmtDay(EVENT.resultsPublishAt)}.</p>}
          {res.status === 'Shortlisted' && <p className="mt-2 text-sm text-slate-300">{res.paid ? '✓ Fee received — your place is confirmed.' : 'Pay the fee by 23 Dec, 11:59 PM to confirm your place.'}</p>}
          {res.modification && <p className="mt-2 text-xs text-slate-400">Change request: {res.modification}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {res.whatsapp && <a href={res.whatsapp} target="_blank" rel="noopener noreferrer" className="btn !bg-[#25D366] !text-ink"><MessageCircle size={16} /> Join WhatsApp group</a>}
            {res.paymentLink && !res.paid && <a href={res.paymentLink} target="_blank" rel="noopener noreferrer" className="btn-ghost"><Wallet size={16} /> Pay fee</a>}
          </div>
        </motion.div>
      )}

      {res && mode === 'change' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 space-y-3 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
          <p className="font-display text-lg font-semibold">{res.team} <span className="text-xs font-normal text-slate-400">{res.teamId}</span></p>
          {res.modification ? <p className="text-sm text-amber-300">This team has already used its change request ({res.modification}).</p> : (
            <>
              <div className="flex gap-2 text-xs">
                {([['name', 'Change team name'], ['member', 'Replace a member']] as const).map(([k, l]) => <button key={k} onClick={() => setType(k)} className={`flex-1 rounded-xl border px-3 py-2 font-semibold ${type === k ? 'border-brand-cyan bg-brand-cyan/10 text-white' : 'border-white/15 text-slate-300'}`}>{l}</button>)}
              </div>
              {type === 'name' ? <input className={inputCls} placeholder="New team name" value={newName} onChange={(e) => setNewName(e.target.value)} /> : (
                <>
                  <select className={inputCls + ' bg-navy-900'} value={idx} onChange={(e) => setIdx(Number(e.target.value))}>
                    <option value={0}>Member to replace…</option>
                    {res.members.filter((m) => m.index > 1).map((m) => <option key={m.index} value={m.index}>{m.name} ({m.roll})</option>)}
                  </select>
                  <MemberFields m={nm} who="New member" set={(k, v) => setNm((x) => ({ ...x, [k]: v }))} />
                </>
              )}
              <textarea className={inputCls} rows={2} placeholder="Reason for the change" value={reason} onChange={(e) => setReason(e.target.value)} />
              <button onClick={sendChange} disabled={busy} className="btn-primary w-full disabled:opacity-60">{busy ? <Loader2 size={16} className="animate-spin" /> : <Repeat2 size={16} />} Send request (one time only)</button>
            </>
          )}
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
          lead="About 5 minutes. Only the team leader fills this. Keep each member’s roll number, batch details, mobile, email, college ID card (photo) and the PPT ready." />
        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
          <Reveal className="card !p-5 sm:!p-8"><RegistrationForm now={now} /></Reveal>
          <Reveal delay={0.1} className="space-y-6">
            <div className="card"><TeamDesk /></div>
            <div className="card">
              <div className="flex items-center gap-3"><Users size={20} className="text-brand-cyan" /><p className="font-display text-lg font-semibold">Guidelines before you register</p></div>
              <ul className="mt-4 space-y-2 text-sm text-slate-300">
                {['Each team must have two to four members. Students from different departments and years may form a team.', 'Every member must provide a roll number and upload a photograph of the college identity card.', 'A student may be a member of only one team.', 'Each team must select one screening problem statement.', 'The presentation must use the official seven-slide template and must not exceed 10 MB.', 'The team name or one member may be changed only once, after approval by the organisers.', `Registration closes on ${fmtDay(EVENT.registrationCloses)} at 11:59 PM.`].map((x) => <li key={x} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-brand-lime" />{x}</li>)}
              </ul>
            </div>
            <FeeCalc />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
