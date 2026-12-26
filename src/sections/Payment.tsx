import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, BadgeCheck, Check, CheckCircle2, Clock, Download, Loader2, Maximize2, QrCode, Receipt, Search, Upload, Wallet, X } from 'lucide-react';
import { useState } from 'react';
import { EVENT } from '../config/event';
import { api, apiGet, apiReady, on, prepareIdCard } from '../lib/api';
import { head } from '../lib/texts';
import { t } from '../lib/time';
import { Reveal, SectionHead } from '../components/ui';
import { inputCls } from './Register';
import { Qr, qrSharp } from '../components/Qr';

type Team = { teamId: string; team: string; leader: string; members: number; fee: number; amount: number; state: 'paid' | 'pending' | 'rejected' | 'unpaid' | 'balance' | 'balancePending'; note: string; addedNames?: string[]; paidMembers?: number; totalMembers?: number; needShot?: boolean; closed?: string; seatClosed?: boolean; seatsLeft?: number | null; payBy?: string; lateRequest?: string; upi?: string };
type Done = { state: 'paid' | 'pending' | 'balancePending'; receiptNo?: string };

const rupee = (n: number) => '₹' + Number(n).toLocaleString('en-IN');
const when = (iso: string) => { const d = new Date(iso); return isNaN(+d) ? iso : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }); };

/**
 * Fee payment for shortlisted teams. Shown ONLY when the admin turns it on (Settings → Fee payment or Admin → Payments).
 * 1. Team ID → team name, leader, members, amount. 2. Pay with the QR code. 3. Transaction ID + screenshot →
 * the admin verifies, marks the team paid and sends the confirmation email (receipt + WhatsApp group link).
 */
export function Payment({ now }: { now: number }) {
  const ev = EVENT as Record<string, unknown>;
  if (!on(ev.paymentEnabled)) return null;
  const closesAt = t(String(ev.paymentClosesAt || ''));
  // after the last date the section stays: a team given its own time by the organisers can still pay, others can ask for a late payment
  const state = closesAt && now > closesAt + 30 * 24 * 3600000 ? 'closed' : 'open';
  return (
    <section id="payment" className="section">
      <div className="container-x max-w-5xl">
        <SectionHead center {...head('payment')} />
        <Reveal className="mt-10">
          {state === 'open' ? <PayDesk /> : (
            <div className="card text-center">
              <Clock className="mx-auto text-brand-cyan" />
              <p className="mt-3 font-display text-lg font-semibold">Fee payment is closed</p>
              <p className="mt-1 text-sm text-slate-400">Contact the help desk if you have a question about your payment.</p>
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}

type Acct = { payee: string; upiId: string; label?: string; upi?: string; qr?: string; asIs?: boolean };
const UPI_RE = /^[\w.\-]{2,}@[\w.\-]{2,}$/;
/** Every UPI account the admin gave: the main one first, then the extra ones. */
function accounts(): Acct[] {
  const ev = EVENT as Record<string, unknown>;
  const main: Acct = { payee: String(ev.paymentPayee || ''), upiId: String(ev.paymentUpiId || '').trim(), label: String(ev.paymentUpiLabel || '') };
  const extra = (Array.isArray(ev.paymentAccounts) ? ev.paymentAccounts : []) as Acct[];
  return [main, ...extra.map((a) => ({ payee: String(a?.payee || '').trim(), upiId: String(a?.upiId || '').trim(), label: String(a?.label || '').trim(), qr: String(a?.qr || ''), asIs: !!a?.asIs && /^upi:\/\//i.test(String(a?.qr || '')) }))].filter((a) => a.asIs || UPI_RE.test(a.upiId));
}
/** UPI link for one account, with the team's exact amount when known. */
const upiLink = (a: Acct, amount?: number, teamId?: string) => a.asIs && a.qr ? a.qr : 'upi://pay?pa=' + a.upiId + '&pn=' + encodeURIComponent((a.payee || 'SANKALP 2.0').slice(0, 40)) +
  (amount ? '&am=' + amount.toFixed(2) : '') + '&cu=INR' + (teamId ? '&tn=' + encodeURIComponent('SANKALP2 ' + teamId) : '');

function PayDesk() {
  const ev = EVENT as Record<string, unknown>;
  const staticQr = on(ev.paymentShowQr) && String(ev.paymentQr || '') ? String(ev.paymentQr) : '';
  const [id, setId] = useState(''); const [team, setTeam] = useState<Team | null>(null);
  const [email, setEmail] = useState(''); const [utr, setUtr] = useState(''); const [payer, setPayer] = useState(''); const [shot, setShot] = useState<File | null>(null);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [done, setDone] = useState<Done | null>(null);
  const bank = on(ev.paymentShowBank) && String(ev.paymentBankAccount || '') && String(ev.paymentBankIfsc || '') ? { holder: String(ev.paymentBankHolder || ''), account: String(ev.paymentBankAccount), ifsc: String(ev.paymentBankIfsc).toUpperCase(), name: String(ev.paymentBankName || ''), branch: String(ev.paymentBankBranch || '') } : null;
  const [method, setMethod] = useState<'upi' | 'bank'>('upi');
  const [big, setBig] = useState<null | { text?: string; img?: string; payee?: string }>(null);
  const qrText = String(ev.paymentQrText || '');
  const accts = accounts(); const acct = accts[0];
  const multi = accts.length > 1;
  /** One QR card per account; with a team, its exact amount and note are inside the QR. */
  const cards = (amount?: number, teamId?: string, mainLink?: string) => (
    <div className={`grid w-full gap-4 ${multi ? 'sm:grid-cols-2' : ''}`}>
      {accts.map((a, i) => { const link = i === 0 && mainLink ? mainLink : upiLink(a, amount, teamId); const title = a.label || (multi ? `QR ${i + 1}` : ''); return (
        <div key={i} className="flex flex-col items-center rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-center">
          {title && <p className="mb-2 rounded-full bg-brand-yellow px-3 py-0.5 text-xs font-bold text-ink">{title}</p>}
          <button type="button" onClick={() => setBig({ text: link, payee: a.payee })} className="group relative rounded-2xl border-[3px] border-ink p-2" style={{ background: '#ffffff' }} title="Tap to enlarge">
            <Qr text={link} size={multi ? 196 : 300} label={`UPI QR code${title ? ' ' + title : ''}${amount ? ' to pay ' + rupee(amount) : ''}`} />
            <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-ink text-snow opacity-80 group-hover:opacity-100"><Maximize2 size={13} /></span>
          </button>
          {a.asIs && amount ? <p className="mt-2 rounded-lg bg-amber-300/15 px-2 py-1 text-xs font-semibold text-amber-500">Type the amount yourself: {rupee(amount)}</p> : null}
          {a.payee && <p className="mt-2 text-sm text-slate-300">Name: <b>{a.payee}</b></p>}
          {a.upiId && <p className="mt-0.5 break-all text-sm text-slate-300">UPI ID: <b className="font-mono">{a.upiId}</b></p>}
          <div className="mt-2 flex flex-wrap justify-center gap-1.5">
            <button type="button" onClick={() => setBig({ text: link, payee: a.payee })} className="btn-ghost !px-2.5 !py-1 text-[11px]"><Maximize2 size={11} /> Enlarge</button>
            <a href={qrSharp(link, 720).src} download={`SANKALP2-pay${teamId ? '-' + teamId : ''}${title ? '-' + title.replace(/\W+/g, '') : ''}.gif`} className="btn-ghost !px-2.5 !py-1 text-[11px]"><Download size={11} /> Download</a>
            {amount ? <a href={link} className="btn-primary !px-2.5 !py-1 text-[11px] md:hidden">Pay {rupee(amount)}</a> : null}
          </div>
        </div>
      ); })}
    </div>
  );

  const find = async () => {
    setErr(''); setTeam(null); setDone(null); setBusy(true);
    try { const r = await apiGet<Team>({ action: 'payLookup', teamId: id.trim() }); if (!r.ok) throw new Error(r.error); setTeam(r); }
    catch (e) { setErr(e instanceof Error && e.message ? e.message : 'Could not find the team. Try again.'); } finally { setBusy(false); }
  };
  const submit = async () => {
    setErr('');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) { setErr('Enter the team leader’s email.'); return; }
    if (!/^[A-Za-z0-9\s-]{10,26}$/.test(utr.trim())) { setErr(method === 'bank' ? 'Enter the UTR / reference number of the bank transfer.' : 'Enter the transaction ID / UTR from your payment app (usually 12 digits).'); return; }
    if (!shot) { setErr('Upload the payment screenshot (image or PDF).'); return; }
    if (shot.size > 3 * 1048576 && shot.type === 'application/pdf') { setErr('The screenshot PDF must be under 3 MB.'); return; }
    setBusy(true);
    try {
      const r = await api<Done>({ action: 'paySubmit', teamId: team!.teamId, email: email.trim(), utr: utr.trim(), method, payer: payer.trim(), shot: await prepareIdCard(shot) });
      if (!r.ok) throw new Error(r.error);
      setDone(r);
    } catch (e) { setErr(e instanceof Error && e.message ? e.message : 'Could not submit. Try again.'); } finally { setBusy(false); }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.1fr]">
      {/* step 1: team */}
      <div className="card">
        <div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-yellow text-ink"><Search size={18} /></span><p className="font-display text-lg font-semibold">1 · Find your team</p></div>
        <p className="mt-2 text-sm text-slate-400">Team leader: enter your Team ID. One payment for the whole team.</p>
        <div className="mt-4 flex gap-2">
          <input className={inputCls + ' uppercase'} placeholder="Team ID (e.g. SANKALP214)" value={id} onChange={(e) => setId(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && id && find()} />
          <button onClick={find} disabled={busy || !id.trim() || !apiReady()} className="btn-primary shrink-0 disabled:opacity-50">{busy && !team ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />} Find</button>
        </div>
        <AnimatePresence>{team && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-5 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
            <p className="text-xs uppercase tracking-wider text-slate-400">{team.teamId}</p>
            <p className="mt-1 font-display text-xl font-semibold">{team.team}</p>
            <dl className="mt-3 grid grid-cols-2 gap-y-2 text-sm">
              <dt className="text-slate-400">Team leader</dt><dd className="font-semibold">{team.leader}</dd>
              <dt className="text-slate-400">{team.state === 'balance' || team.state === 'balancePending' ? 'Added members' : 'Members'}</dt><dd className="font-semibold">{team.members} × {rupee(team.fee)}</dd>
              <dt className="text-slate-400">{team.state === 'balance' || team.state === 'balancePending' ? 'Balance to pay' : 'Amount to pay'}</dt><dd className="font-display text-2xl font-bold text-brand-lime">{rupee(team.amount)}</dd>
            </dl>
            {(team.state === 'balance' || team.state === 'balancePending') && <p className="mt-4 rounded-xl border-2 border-amber-400 bg-amber-300/10 p-3 text-sm text-amber-900">Your team already paid for {team.paidMembers} member{team.paidMembers === 1 ? '' : 's'}. New member{(team.addedNames?.length ?? 0) === 1 ? '' : 's'} added with the organisers’ approval: <b>{team.addedNames?.join(', ')}</b>. {team.state === 'balance' ? <>Pay only the <b>balance {rupee(team.amount)}</b> now.</> : <>Your balance payment is <b>waiting for verification</b>.</>}{team.note && team.state === 'balance' ? <span className="mt-1 block text-red-700">The last balance payment could not be verified: {team.note}</span> : null}</p>}
            {team.state === 'paid' && <p className="mt-4 flex items-center gap-2 rounded-xl bg-brand-lime/10 p-3 text-sm text-brand-lime"><CheckCircle2 size={16} /> Payment verified — your team is marked paid. The confirmation email (receipt + WhatsApp group link) is sent to the team leader.</p>}
            {team.state === 'pending' && <p className="mt-4 flex items-center gap-2 rounded-xl bg-amber-300/10 p-3 text-sm text-amber-200"><Clock size={16} /> Payment details received — waiting for verification by the organisers. The confirmation email comes after verification.</p>}
            {team.state === 'rejected' && <p className="mt-4 flex items-start gap-2 rounded-xl bg-red-400/10 p-3 text-sm text-red-200"><AlertCircle size={16} className="mt-0.5 shrink-0" /> The last payment could not be verified{team.note ? `: ${team.note}` : ''}. Check your payment app and submit the correct transaction ID below.</p>}
            {(team.state === 'unpaid' || team.state === 'rejected') && !team.closed && team.payBy && <p className="mt-4 text-sm">Pay by <b>{when(team.payBy)}</b>. <b>Your registration and seat are confirmed only after payment.</b></p>}
            {(team.state === 'unpaid' || team.state === 'rejected') && !team.closed && team.seatsLeft != null && <p className="mt-3 rounded-xl border-2 border-amber-400 bg-amber-50 p-3 text-sm text-amber-900"><b>Only {team.seatsLeft} seat{team.seatsLeft === 1 ? ' is' : 's are'} left</b> and more teams can pay now. Seats go to the teams that pay first; payment closes when all seats are booked.</p>}
            {team.closed && team.state !== 'paid' && team.state !== 'pending' && (team.seatClosed ? <p className="mt-4 rounded-xl border-2 border-red-300 bg-red-50 p-3 text-sm font-semibold text-red-800">{team.closed}</p> : <LateRequest team={team} />)}
          </motion.div>
        )}</AnimatePresence>
        {err && <p className="mt-4 flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200"><AlertCircle size={16} className="shrink-0" />{err}</p>}
      </div>

      {/* steps 2–3: pay and confirm */}
      <div className="card">
        {done ? (
          <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
            {done.state === 'balancePending' ? <>
              <Clock size={44} className="mx-auto text-amber-300" />
              <p className="mt-3 font-display text-2xl font-bold">Balance submitted for verification</p>
              <p className="mt-1 text-sm text-slate-300">Thank you. The organisers will check the balance payment with the account statement. After that, the seats of the added members are confirmed.</p>
            </> : done.state === 'paid' ? <>
              <CheckCircle2 size={44} className="mx-auto text-brand-lime" />
              <p className="mt-3 font-display text-2xl font-bold">Already marked paid</p>
              <p className="mt-1 text-sm text-slate-300">Your team’s payment is verified (receipt <b className="font-mono">{done.receiptNo}</b>). The confirmation email with the WhatsApp group link is sent to the team leader.</p>
            </> : <>
              <Clock size={44} className="mx-auto text-amber-300" />
              <p className="mt-3 font-display text-2xl font-bold">Submitted for verification</p>
              <p className="mt-1 text-sm text-slate-300">Thank you. The organisers will check your transaction ID and screenshot with the account statement. After verification your team is marked <b>paid</b> and the team leader gets a <b>confirmation email</b> with the receipt and the <b>WhatsApp group link</b>. You can check here again with your Team ID.</p>
            </>}
          </motion.div>
        ) : (
          <>
            <div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-yellow text-ink"><QrCode size={18} /></span><p className="font-display text-lg font-semibold">2 · Pay with the QR code</p></div>
            {team?.closed && team.state !== 'paid' ? <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-400">{team.closed}</p>
            : team && acct && on(ev.paymentShowQr) ? (
              <div className="mt-4 space-y-4">
                <div className="text-center text-sm text-slate-300">
                  <p>Amount (filled in when you scan): <b className="font-display text-2xl text-brand-lime">{rupee(team.amount)}</b></p>
                  <p className="mt-1 text-xs text-slate-400">{team.members} members × {rupee(team.fee)} · note: SANKALP2 {team.teamId}</p>
                  {multi && <p className="mt-2 text-xs text-amber-300">Scan <b>any one</b> QR code below and pay <b>only once</b>.</p>}
                </div>
                {cards(team.amount, team.teamId, team.upi)}
                <p className="text-center text-xs text-slate-400">Scan with any UPI app (GPay, PhonePe, Paytm, bank app). Hold the phone 20–30 cm from the screen; if it does not scan, tap <b>Enlarge</b>. One payment by the team leader for the whole team.</p>
                <PayeeCheck amount={team.amount} name={[...new Set(accts.map((a) => a.payee).filter(Boolean))].join(' / ')} />
              </div>
            ) : !team && multi && on(ev.paymentShowQr) ? (
              <div className="mt-4 space-y-3">
                <p className="text-center text-xs text-amber-300">Scan <b>any one</b> QR code and pay <b>only once</b>.</p>
                {cards()}
                <p className="text-center text-xs text-slate-400">Find your team in step 1 to get the QR codes with your exact amount filled in.</p>
              </div>
            ) : staticQr ? (
              <div className="mt-4 flex flex-col items-center gap-4">
                {/* The uploaded QR is drawn again from what it says (read in the admin panel): large, sharp, with a white border. */}
                <button type="button" onClick={() => setBig(qrText ? { text: qrText } : { img: staticQr })} className="group relative w-full max-w-[340px] shrink-0 rounded-2xl border-[3px] border-ink p-2" style={{ background: '#ffffff' }} title="Tap to enlarge">
                  {qrText ? <Qr text={qrText} size={300} label="UPI payment QR code" />
                    : <img src={staticQr} alt="Payment QR code" className="mx-auto h-auto w-full object-contain" />}
                  <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-ink text-snow opacity-80 group-hover:opacity-100"><Maximize2 size={14} /></span>
                </button>
                <div className="w-full text-center text-sm text-slate-300">
                  {team ? <p>Pay exactly <b className="font-display text-2xl text-brand-lime">{rupee(team.amount)}</b></p> : <p className="text-slate-400">Find your team first to see the exact amount.</p>}
                  {String(ev.paymentPayee || '') && <p className="mt-2">Payee: <b>{String(ev.paymentPayee)}</b></p>}
                  {String(ev.paymentUpiId || '') && <p className="mt-1">UPI ID: <b className="font-mono">{String(ev.paymentUpiId)}</b></p>}
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    <button type="button" onClick={() => setBig(qrText ? { text: qrText } : { img: staticQr })} className="btn-ghost !px-3 !py-1.5 text-xs"><Maximize2 size={12} /> Enlarge QR</button>
                    {qrText && <a href={qrSharp(qrText, 720).src} download="SANKALP2-payment-QR.gif" className="btn-ghost !px-3 !py-1.5 text-xs"><Download size={12} /> Download QR</a>}
                    {/^upi:/i.test(qrText) && <a href={qrText} className="btn-primary !px-3 !py-1.5 text-xs md:hidden">Pay with a UPI app</a>}
                  </div>
                  <p className="mt-3 text-xs text-slate-400">Scan with any UPI app (GPay, PhonePe, Paytm, bank app). Hold the phone 20–30 cm from the screen; if it does not scan, tap <b>Enlarge QR</b>. One payment by the team leader for the whole team.</p>
                </div>
              </div>
            ) : <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-400">{team ? 'The payment QR code is not shown right now. Please check again later or contact the help desk.' : 'Find your team in step 1 to see the QR code with your exact amount.'}</p>}
            {bank && !(team?.closed && team.state !== 'paid') && <BankBox bank={bank} amount={team?.amount} teamId={team?.teamId} />}
            {String(ev.paymentNote || '') && <p className="mt-3 text-xs text-slate-400">{String(ev.paymentNote)}</p>}
            {String(ev.paymentClosesAt || '') && <p className="mt-2 text-xs text-slate-500">Last date to pay: <b className="text-slate-300">{when(String(ev.paymentClosesAt))}</b></p>}

            <div className="mt-6 flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-yellow text-ink"><Receipt size={18} /></span><p className="font-display text-lg font-semibold">3 · Enter the transaction ID</p></div>
            {!team ? <p className="mt-3 text-sm text-slate-400">Find your team in step 1 first.</p>
              : team.state === 'paid' ? <><p className="mt-3 text-sm text-slate-400">Nothing more to pay for {team.teamId}.</p><NextStep /></>
              : team.state === 'balancePending' ? <p className="mt-3 text-sm text-slate-400">Nothing more to do here for {team.teamId}. The balance payment is waiting for verification.</p>
              : team.state === 'pending' && team.needShot ? <ShotFix teamId={team.teamId} onDone={() => setTeam({ ...team, needShot: false })} />
              : team.state === 'pending' ? <p className="mt-3 text-sm text-slate-400">Nothing more to do here for {team.teamId}. Once the payment is verified, the next step is the consent form.</p>
              : team.closed ? <p className="mt-3 text-sm text-slate-400">Payment is closed for this team.</p> : (
              <div className="mt-4 space-y-3">
                <input className={inputCls} type="email" placeholder="Team leader email (receipt is sent here)" value={email} onChange={(e) => setEmail(e.target.value)} />
                {bank && (
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="self-center text-slate-400">I paid by:</span>
                    {([['upi', 'UPI / QR code'], ['bank', 'Net banking (NEFT / IMPS)']] as const).map(([k, l]) => (
                      <button key={k} type="button" onClick={() => setMethod(k)} className={`rounded-full border px-3 py-1.5 ${method === k ? 'border-brand-yellow bg-brand-yellow/15 font-semibold' : 'border-white/15 text-slate-300'}`}>{l}</button>
                    ))}
                  </div>
                )}
                <input className={inputCls + ' font-mono uppercase tracking-wider'} placeholder={method === 'bank' ? 'Bank UTR / reference number' : 'Transaction ID / UTR (12 digits)'} value={utr} onChange={(e) => setUtr(e.target.value)} />
                <input className={inputCls} placeholder="Name of the person who paid (optional)" value={payer} onChange={(e) => setPayer(e.target.value)} />
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-white/20 px-4 py-3 text-sm text-slate-300 hover:border-brand-cyan/60">
                  <Upload size={16} /> {shot ? shot.name : method === 'bank' ? 'Screenshot of the bank transfer (required · image or PDF)' : 'Payment screenshot (required · image or PDF)'}
                  <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setShot(e.target.files?.[0] ?? null)} />
                </label>
                <button onClick={submit} disabled={busy} className="btn-primary w-full disabled:opacity-60">{busy ? <Loader2 size={16} className="animate-spin" /> : <Wallet size={16} />} Submit payment details</button>
                <p className="flex items-start gap-1.5 text-xs text-slate-500"><Check size={12} className="mt-0.5 shrink-0" /> The organisers verify every payment with the account statement. After verification your team is marked paid and the confirmation email (receipt + WhatsApp group link) is sent to the team leader.</p>
              </div>
            )}
          </>
        )}
      </div>
      {big && (
        <div className="fixed inset-0 z-[80] flex flex-col items-center justify-center gap-4 p-4" style={{ background: '#ffffff' }} role="dialog" aria-modal="true" onClick={() => setBig(null)}>
          <button className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full border-2 border-ink text-ink" aria-label="Close"><X size={20} /></button>
          <p className="text-center font-display text-xl font-bold text-ink">{team ? `Scan to pay ${rupee(team.amount)} · ${team.teamId}` : 'Scan to pay'}</p>
          {big.text ? <img src={qrSharp(big.text, 720).src} alt="UPI payment QR code" style={{ width: 'min(88vw, 72vh)', height: 'min(88vw, 72vh)', imageRendering: 'pixelated' }} />
            : <img src={big.img} alt="Payment QR code" style={{ maxWidth: '92vw', maxHeight: '78vh', width: 'auto', height: 'auto', objectFit: 'contain' }} />}
          {(big.payee ?? String(ev.paymentPayee || '')) && <p className="text-center text-sm text-ink">Your UPI app must show the name <b>{big.payee ?? String(ev.paymentPayee || '')}</b> before you pay.</p>}
        </div>
      )}
    </div>
  );
}

/** After scanning, the UPI app shows the name of the account holder. Teams pay only if it matches. */
function PayeeCheck({ amount, name }: { amount: number; name: string }) {
  if (!name) return null;
  return (
    <div className="flex items-start gap-3 rounded-2xl border-2 border-brand-lime/60 bg-brand-lime/10 p-4 text-sm">
      <BadgeCheck size={22} className="mt-0.5 shrink-0 text-brand-lime" />
      <div>
        <p className="font-semibold">After scanning, your UPI app shows the account holder’s name:</p>
        <p className="mt-1 font-display text-xl font-bold">{name}</p>
        <p className="mt-1 text-xs text-slate-400">This confirms the QR code is the official SANKALP 2.0 one. Pay {rupee(amount)} only if this exact name appears. If you see a different name, do not pay — contact the help desk.</p>
      </div>
    </div>
  );
}

/** After the last date: the team leader can ask the organisers once, with a reason, to pay late. Only the admin approves. */
function LateRequest({ team }: { team: Team }) {
  const [email, setEmail] = useState(''); const [reason, setReason] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [done, setDone] = useState(false);
  if (team.lateRequest) return <p className="mt-4 rounded-xl bg-white/[0.05] p-3 text-sm text-slate-300">Late payment request: <b>{team.lateRequest}</b>. {team.lateRequest === 'pending' ? 'The organisers will decide and email the team leader.' : ''}</p>;
  if (done) return <p className="mt-4 flex items-center gap-2 rounded-xl bg-brand-lime/10 p-3 text-sm text-brand-lime"><CheckCircle2 size={16} /> Request sent. The organisers will decide and email the team leader.</p>;
  const send = async () => {
    setErr(''); setBusy(true);
    try { const r = await api({ action: 'payLateRequest', teamId: team.teamId, email: email.trim(), reason: reason.trim() }); if (!r.ok) throw new Error(r.error); setDone(true); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Could not send.'); } finally { setBusy(false); }
  };
  return (
    <div className="mt-4 rounded-xl border border-amber-300/40 bg-amber-300/10 p-4 text-sm">
      <p className="font-semibold text-amber-800">{team.closed}</p>
      <p className="mt-1 text-xs text-slate-500">Team leader only, one request per team. Give a valid reason; the organisers decide.</p>
      <input className={inputCls + ' mt-3'} type="email" placeholder="Team leader email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <textarea className={inputCls + ' mt-2'} rows={3} placeholder="Reason for the late payment" value={reason} onChange={(e) => setReason(e.target.value)} />
      {err && <p className="mt-2 text-xs text-red-700">{err}</p>}
      <button onClick={send} disabled={busy || !/@/.test(email) || reason.trim().length < 10} className="btn-primary mt-3 !py-2 disabled:opacity-50">{busy ? <Loader2 size={14} className="animate-spin" /> : null} Ask for a late payment</button>
    </div>
  );
}

/** Net banking: the bank account with copy buttons, for teams whose UPI payment fails. */
function BankBox({ bank, amount, teamId }: { bank: { holder: string; account: string; ifsc: string; name: string; branch: string }; amount?: number; teamId?: string }) {
  const [copied, setCopied] = useState('');
  const copy = (k: string, v: string) => { navigator.clipboard?.writeText(v).then(() => { setCopied(k); setTimeout(() => setCopied(''), 1500); }).catch(() => {}); };
  const row = (k: string, l: string, v: string, mono = false) => v ? (
    <div className="flex items-center justify-between gap-3 border-b border-white/10 py-1.5 last:border-0">
      <span className="text-slate-400">{l}</span>
      <span className="flex items-center gap-2 text-right"><b className={mono ? 'font-mono tracking-wide' : ''}>{v}</b>
        <button type="button" onClick={() => copy(k, v)} className="rounded border border-white/15 px-1.5 py-0.5 text-[10px] text-slate-300">{copied === k ? 'Copied' : 'Copy'}</button></span>
    </div>
  ) : null;
  return (
    <details className="mt-5 rounded-2xl border border-sky-400/40 bg-sky-400/5 p-4 text-sm">
      <summary className="cursor-pointer font-semibold">UPI not working? Quick transfer (IMPS / NEFT / RTGS) to our bank account</summary>
      <div className="mt-3">
        {row('holder', 'Account holder', bank.holder)}
        {row('acc', 'Account number', bank.account, true)}
        {row('ifsc', 'IFSC', bank.ifsc, true)}
        {row('bank', 'Bank', bank.name + (bank.branch ? ', ' + bank.branch : ''))}
        {amount ? row('amt', 'Amount', String(amount)) : null}
        {teamId ? row('rem', 'Remarks / note', 'SANKALP2 ' + teamId) : null}
      </div>
      <p className="mt-3 text-xs text-slate-400">{amount ? <>Transfer exactly <b>{rupee(amount)}</b> once for the whole team, with the note above. </> : 'Find your team in step 1 to see your exact amount. '}Use your bank app’s <b>quick transfer / IMPS</b> (add the account as a beneficiary if your bank asks). Then, in step 3, choose <b>Net banking</b> and enter the <b>UTR / reference number</b> your bank shows, with a screenshot.</p>
    </details>
  );
}

/** After the fee is verified: what the students do next (consent form). */
function NextStep() {
  const go = () => { const el = document.getElementById('team-desk'); if (!el) { location.href = '/#register'; return; } window.dispatchEvent(new CustomEvent('sankalp-teamdesk', { detail: 'status' })); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  return (
    <div className="mt-4 rounded-2xl border-2 border-brand-lime/60 bg-brand-lime/10 p-4 text-sm">
      <p className="font-display text-lg font-semibold text-brand-lime">✓ Fee paid successfully. Next step: consent form</p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-slate-300">
        <li>Every member opens <b>Register → Team status</b> with the Team ID and <b>their own email</b>.</li>
        <li>Download your consent form (PDF), get it signed by your parent / guardian.</li>
        <li>Fill in your parent’s name and mobile number, and upload a clear photo of the signed form.</li>
        <li>When <b>all members’</b> forms are verified, your <b>venue (lab)</b> appears in Team status.</li>
      </ol>
      <button onClick={go} className="btn-primary mt-3 !py-1.5 text-xs">Go to Team status</button>
    </div>
  );
}

/** A payment waiting for verification has no screenshot: the team leader adds it here (verification needs it). */
function ShotFix({ teamId, onDone }: { teamId: string; onDone: () => void }) {
  const [email, setEmail] = useState(''); const [f, setF] = useState<File | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const send = async () => {
    setErr(''); if (!email.trim()) { setErr('Enter the team leader’s email.'); return; } if (!f) { setErr('Choose the payment screenshot.'); return; }
    setBusy(true); try { const r = await api({ action: 'payShot', teamId, email: email.trim(), shot: await prepareIdCard(f) }); if (r.ok) onDone(); else setErr(r.error || 'Could not upload.'); } catch { setErr('Could not upload. Try again.'); }
    setBusy(false);
  };
  return (
    <div className="mt-3 rounded-xl border-2 border-red-400 bg-red-50 p-3 text-sm text-red-800">
      <p className="font-semibold">Payment screenshot is missing — it is required.</p>
      <p className="mt-1">Your payment cannot be verified without the screenshot. Upload it here (team leader only).</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Team leader email" className="min-w-[220px] flex-1 rounded-lg border border-red-300 bg-snow px-3 py-2 text-ink" />
        <label className="cursor-pointer rounded-lg border border-red-300 bg-snow px-3 py-2 text-xs font-semibold">{f ? f.name : 'Choose screenshot (image or PDF)'}<input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => setF(e.target.files?.[0] ?? null)} /></label>
        <button disabled={busy} onClick={send} className="rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-snow disabled:opacity-50">{busy ? 'Uploading…' : 'Upload screenshot'}</button>
      </div>
      {err && <p className="mt-1 text-xs">{err}</p>}
    </div>
  );
}
