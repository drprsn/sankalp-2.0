import { askPassword } from '../lib/askPassword';
import { MovesView, type Moves } from '../components/MovesView';
import { ArrowUpCircle, CheckCircle2, Download, Eye, KeyRound, Loader2, Mail, RefreshCw, Send, ShieldCheck, Trash2, UserMinus, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { SendPreviewModal } from './EmailsTab';
import { DeadlineEdit } from './DeadlineEdit';
import { MemberNote } from '../components/MemberChange';
import { FileModal, type FileData } from '../components/FileView';

type Call = <T = Record<string, unknown>>(body: Record<string, unknown>) => Promise<(T & { ok: boolean }) | null>;
type Cfg = Record<string, unknown> & { settings?: Record<string, unknown> };
type SaveKey = (key: string, value: unknown) => Promise<boolean>;
export type Pay = {
  teamId: string; team: string; status: string; leader: string; email: string; phone: string; members: number; amount: number; paid: boolean;
  fee?: number; got?: number; submittedAmount?: number | null; received?: number | null; receivedNote?: string; depts?: string[]; memberNote?: string; feeNote?: string; offerPending?: boolean; movedBack?: string; moveMail?: string;
  state: 'paid' | 'pending' | 'rejected' | 'unpaid'; payStatus: string; utr: string; method?: string; payer: string; at: string; confirmedAt: string; by?: string; rejectedBy?: string;
  shot: string; receipt: boolean; history: { utr: string; at: string; note: string }[];
  adminChecked?: boolean; checkedAt?: string; payBy?: string; rejectMail?: string; lateRequest?: { state: string; reason: string; at: string } | null; rank?: number | null; released?: boolean; windowOpen?: boolean;
  origRank?: number | null; score?: number | null; late?: boolean; extended?: number;
  shotRequired?: boolean; balance?: number; balancePending?: boolean; balanceMail?: string; addedNames?: string[];
  extra?: { utr: string; amount: number; at: string; shot?: string; state: 'pending' | 'paid' | 'rejected'; note?: string; received?: number; method?: string; for?: string[] }[];
};
export type PayInfo = { open: boolean; closedWhy: string; closesAt: string; enabled: boolean; deadlinePassed?: boolean };
export type PayData = PayInfo & { rows: Pay[]; seats?: { cap: number; max: number; booked: number; free: number; full: boolean; stopped: boolean; waiting: number; fcfs: boolean; venue: number }; share?: { desk: boolean; crew: boolean }; moves?: Moves; auto?: { move: boolean; offersLeft: number; hours: number; last: { at: string; moved: string[]; offered: string[] } | null; tie?: { at: string; score: number; teams: string[] } | null } };
export type Extra = { received?: number; utrChecked?: boolean };

const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const tone: Record<Pay['state'], string> = { paid: 'text-brand-lime', pending: 'text-amber-300', rejected: 'text-red-300', unpaid: 'text-slate-400' };
const label: Record<Pay['state'], string> = { paid: 'Paid', pending: 'To verify', rejected: 'Rejected', unpaid: 'Not paid' };
const onv = (v: unknown) => v === true || String(v) === 'true';
const dt = (s: string) => { const d = new Date(s); return s && !isNaN(+d) ? d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—'; };
type Filter = 'shortlisted' | 'paid' | 'pending' | 'left' | 'balance' | 'rejected' | 'late' | 'dropped' | 'all';
/** Only shortlisted teams pay: “left to pay” counts shortlisted teams that have not paid and have nothing waiting for the check. */
const FILTERS: [Filter, string, string, (r: Pay) => boolean][] = [
  ['shortlisted', 'Shortlisted', 'text-slate-300', (r) => r.status === 'Shortlisted' && !r.offerPending],
  ['paid', 'Paid', 'text-brand-lime', (r) => r.paid && r.status !== 'Dropped'],
  ['pending', 'To verify', 'text-amber-300', (r) => r.state === 'pending'],
  ['left', 'Left to pay (shortlisted)', 'text-orange-400', (r) => r.status === 'Shortlisted' && !r.offerPending && !r.paid && r.state !== 'pending'],
  ['balance', 'Balance due (added members)', 'text-amber-300', (r) => (r.balance ?? 0) > 0],
  ['rejected', 'Rejected', 'text-red-300', (r) => r.state === 'rejected'],
  ['late', 'Not paid on time', 'text-red-400', (r) => !!r.late || (r.status === 'Waitlisted' && !!r.movedBack)],
  ['dropped', 'Dropped (not attending)', 'text-red-400', (r) => r.status === 'Dropped'],
  ['all', 'All teams', 'text-slate-400', () => true],
];
const rupee = (n: number) => '₹' + Number(n || 0).toLocaleString('en-IN');

/**
 * The payments table shared by Admin → Payments and the finance dashboard (/finance): counts, search, screenshot,
 * Verify (mark paid) / Reject, who verified, CSV for matching with the bank statement. onSend is optional.
 */
export function PaymentBoard({ load, decide, onSend, top, refreshEvery, check, shot, finance, mailReject, balance, balanceMail }: {
  /** admin only: verify / reject the balance payment of members added later */
  balance?: (p: Pay, approve: boolean, note: string, received?: number) => Promise<boolean>;
  load: () => Promise<PayData | null>; decide: (p: Pay, approve: boolean, note: string, extra?: Extra) => Promise<boolean>;
  onSend?: (ids: string[] | null, rows: Pay[]) => void; balanceMail?: (p: Pay) => void; top?: (d: PayData | null, reload: () => Promise<void>) => React.ReactNode; refreshEvery?: number;
  /** admin only: cross-check a payment verified by the finance team before the WhatsApp link is emailed */
  check?: (ids: string[], checked: boolean) => Promise<boolean>;
  /** opens the payment screenshot through the backend (no Drive permission needed) */
  shot?: (p: Pay) => Promise<FileData | null>;
  /** the finance team cannot undo a confirmed payment */
  finance?: boolean;
  /** finance only: email the reason of a rejected payment to the team leader (preview first) */
  mailReject?: (p: Pay) => void;
}) {
  const [see, setSee] = useState<Pay | null>(null);
  const [d, setD] = useState<PayData | null>(null);
  const [busy, setBusy] = useState(''); const [msg, setMsg] = useState(''); const [f, setF] = useState<Filter>('pending'); const [q, setQ] = useState('');
  const reload = useCallback(async () => { setBusy((b) => b || 'load'); const r = await load(); if (r) setD(r); setBusy((b) => (b === 'load' ? '' : b)); }, [load]);
  useEffect(() => { reload(); if (!refreshEvery) return; const t = setInterval(reload, refreshEvery * 1000); return () => clearInterval(t); }, [reload, refreshEvery]);
  const rows = d?.rows ?? [];

  const [chk, setChk] = useState<Pay | null>(null);
  const act = async (p: Pay, approve: boolean, extra?: Extra, reason = '') => {
    let note = reason;
    if (approve && !extra) { setChk(p); return; } // open the amount check first
    if (!approve && !note) {
      const n = prompt(`${p.paid ? 'Cancel the payment of' : 'Reject the payment of'} ${p.teamId} · ${p.team}?\nThe fee is marked NOT paid. Next you can email this reason to the team leader (you see the email first).\n\nReason for the team:`, 'The transaction ID could not be found in the account statement.');
      if (n === null) return; note = n;
    }
    setBusy(p.teamId); setChk(null);
    const ok = await decide(p, approve, note, extra);
    if (ok) setMsg(approve ? `${p.teamId} · ${p.team} marked PAID.${finance ? ' The admin cross-checks it and sends the confirmation with the WhatsApp group link.' : ''}` : `${p.teamId}: payment rejected.${mailReject ? ' Now email the reason to the team leader.' : ''}`);
    setBusy(''); await reload();
    if (ok && !approve && mailReject) mailReject({ ...p, state: 'rejected' });
  };

  const count = (s: Pay['state']) => rows.filter((r) => r.state === s).length;
  const total = rows.filter((r) => r.paid).reduce((a, r) => a + (r.got ?? r.amount), 0); // money actually received (first payment + verified balance)
  const expected = rows.filter((r) => r.status === 'Shortlisted').reduce((a, r) => a + r.amount, 0);
  const owe = rows.filter((r) => r.status === 'Shortlisted' && !r.paid); const oweAmt = owe.reduce((a, r) => a + r.amount, 0);
  const toSend = rows.filter((r) => r.paid && !r.receipt && (!check || r.adminChecked));
  const toCheck = rows.filter((r) => r.paid && !r.adminChecked);
  const fOk = (FILTERS.find((x) => x[0] === f) ?? FILTERS[FILTERS.length - 1])[3];
  const list = rows.filter((r) => fOk(r) && (!q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase())));
  const csv = () => {
    const head = ['Team ID', 'Team', 'Status', 'Leader', 'Email', 'Phone', 'Members', 'Amount', 'Payment', 'Transaction ID', 'Payer', 'Submitted', 'Verified', 'Verified by', 'Confirmation email sent'];
    const lines = rows.map((r) => [r.teamId, r.team, r.status, r.leader, r.email, r.phone, r.members, r.amount, label[r.state], r.utr, r.payer, dt(r.at), dt(r.confirmedAt), r.by ?? '', r.receipt ? 'yes' : 'no']);
    const text = [head, ...lines].map((l) => l.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv' })), download: 'sankalp-payments.csv' }).click();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        {d && <span className={`rounded-full px-3 py-1 text-xs ${d.open ? 'bg-brand-lime/15 text-brand-lime' : 'bg-white/10 text-slate-300'}`}>{d.open ? 'Payment open on website' : `Payment on website: ${d.closedWhy}`}</span>}
        <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-300">Manual verification</span>
        <button onClick={reload} className="btn-ghost !py-1.5 text-xs"><RefreshCw size={12} className={busy === 'load' ? 'animate-spin' : ''} /> Refresh</button>
        <button onClick={csv} disabled={!rows.length} className="btn-ghost !py-1.5 text-xs disabled:opacity-40"><Download size={12} /> Export CSV</button>
        {check && toCheck.length > 0 && <button onClick={async () => { if (confirm(`Mark ${toCheck.length} payment(s) verified by the finance team as cross-checked by you?\n${toCheck.map((r) => `${r.teamId} · ${r.utr || 'no transaction ID'} · ${rupee(r.amount)}`).slice(0, 20).join('\n')}`)) { await check(toCheck.map((r) => r.teamId), true); await reload(); } }} className="btn-ghost !px-3 !py-1.5 text-xs"><ShieldCheck size={12} /> Cross-check {toCheck.length} verified payment{toCheck.length === 1 ? '' : 's'}</button>}
        {onSend && <button disabled={!toSend.length} onClick={() => onSend(toSend.map((r) => r.teamId), rows)} className="btn-primary !px-3 !py-1.5 text-xs disabled:opacity-40"><Send size={12} /> Send confirmation + WhatsApp link to {toSend.length} team{toSend.length === 1 ? '' : 's'}</button>}
      </div>
      {top?.(d, reload)}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5 lg:grid-cols-9">
        {FILTERS.map(([k, l, t, ok]) => { const n = rows.filter(ok).length; return (
          <button key={k} onClick={() => setF(k)} className={`rounded-2xl border p-4 text-left ${f === k ? 'border-brand-cyan bg-brand-cyan/10' : k === 'late' && n ? 'border-red-400/50 bg-red-500/5' : 'border-white/10 bg-white/[0.03]'}`}>
            <p className="font-display text-2xl font-bold">{n}</p><p className={`text-xs ${t}`}>{l}</p>
            {k === 'shortlisted' && <p className="text-[10px] text-slate-500">{rows.filter(ok).reduce((a, r) => a + r.members, 0)} students</p>}
            {k === 'left' && <p className="text-[10px] text-slate-500">{rows.filter(ok).reduce((a, r) => a + r.members, 0)} students</p>}
          </button>); })}
      </div>
      <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
        <p className="rounded-xl border border-emerald-400/30 bg-emerald-400/5 px-3 py-2">Fee confirmed<br /><b className="text-lg text-brand-lime">{rupee(total)}</b> <span className="text-xs text-slate-400">from {count('paid')} team{count('paid') === 1 ? '' : 's'}</span></p>
        <p className="rounded-xl border border-amber-400/40 bg-amber-400/5 px-3 py-2">Yet to receive from shortlisted teams<br /><b className="text-lg text-amber-500">{rupee(oweAmt)}</b> <span className="text-xs text-slate-400">from {owe.length} team{owe.length === 1 ? '' : 's'} · {owe.reduce((a, r) => a + r.members, 0)} students{owe.filter((r) => r.state === 'pending').length ? ` (${owe.filter((r) => r.state === 'pending').length} paid, waiting for the check)` : ''}</span></p>
        <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">Expected from all shortlisted teams<br /><b className="text-lg">{rupee(expected)}</b></p>
      </div>
      <DeptCounts rows={rows} />
      <input className={inp + ' mt-3 max-w-xs'} placeholder="Search team, leader, transaction ID…" value={q} onChange={(e) => setQ(e.target.value)} />
      {msg && <p className="mt-3 text-sm text-brand-cyan">{msg}</p>}

      <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[1050px] text-left text-sm">
          <thead className="bg-white/5 text-xs uppercase tracking-wider text-slate-400">
            <tr>{['Team', 'Leader', 'Amount', 'Transaction ID · screenshot', 'Submitted', 'Payment', 'Actions'].map((h) => <th key={h} className="px-3 py-3">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {list.map((p) => (
              <tr key={p.teamId} className={p.late || (p.status === 'Waitlisted' && p.movedBack) ? 'bg-red-500/[0.06]' : p.state === 'pending' ? 'bg-amber-300/[0.05]' : ''}>
                <td className="px-3 py-2"><span className="font-mono text-xs">{p.teamId}</span><div className="font-semibold">{p.team}</div><div className="text-[11px] text-slate-500">{p.offerPending ? 'Waitlisted → seat offered (email not sent)' : p.status}{p.origRank ? ` · rank ${p.origRank}` : ''}</div>{p.late && <div className="text-[11px] font-semibold text-red-400">Not paid by the last date</div>}{p.status === 'Waitlisted' && p.movedBack && <div className="text-[11px] font-semibold text-red-400">Moved to waitlist {dt(p.movedBack)} · fee not paid on time</div>}<MemberNote note={p.memberNote} fee={p.feeNote} /></td>
                <td className="px-3 py-2 text-xs">{p.leader}<div className="text-slate-400">{p.phone} · {p.email}</div></td>
                <td className="px-3 py-2 font-mono">{rupee(p.amount)}
                  {(p.balance ?? 0) > 0 && <div className="mt-1 rounded-lg border border-amber-400/50 bg-amber-300/10 px-2 py-1 font-sans text-[11px] text-amber-200">Balance due {rupee(p.balance!)}{p.addedNames?.length ? ` · added: ${p.addedNames.join(', ')}` : ''}{p.balanceMail === 'sent' ? ' · emailed' : ' · email not sent'}{balanceMail && !p.balancePending && <div><button onClick={() => balanceMail(p)} className="mt-1 inline-flex items-center gap-1 rounded-md border border-amber-500 bg-snow px-2 py-0.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"><Send size={10} /> {p.balanceMail === 'sent' ? 'Email again…' : 'Email balance due…'}</button></div>}</div>}
                  {(p.extra ?? []).filter((x) => x.state === 'pending').map((x) => <div key={x.utr} className="mt-1 rounded-lg border border-sky-400/50 bg-sky-400/10 px-2 py-1 font-sans text-[11px]">Balance paid {rupee(x.amount)} · <span className="font-mono">{x.utr}</span>{x.shot && <> · <a href={x.shot} target="_blank" rel="noreferrer" className="text-brand-cyan underline">screenshot</a></>}
                    {balance && <div className="mt-1 flex gap-1"><button onClick={async () => { const v = prompt(`Amount received for the balance of ${p.teamId} (₹${x.amount} expected):`, String(x.amount)); if (v === null) return; const note = Number(v) !== x.amount ? prompt('The amount is different. Reason to accept it:') ?? '' : ''; if (await balance(p, true, note, Number(v))) reload(); }} className="btn-primary !px-2 !py-0.5 text-[10px]">Verify balance</button>
                      <button onClick={async () => { const n = prompt(`Reject the balance payment of ${p.teamId}? Reason for the team:`, 'The transaction could not be found.'); if (n === null) return; if (await balance(p, false, n)) reload(); }} className="btn-ghost !px-2 !py-0.5 text-[10px]">Reject</button></div>}</div>)}
                  {(p.extra ?? []).filter((x) => x.state === 'paid').map((x) => <div key={x.utr} className="mt-1 font-sans text-[11px] text-brand-lime">+ balance {rupee(x.received ?? x.amount)} verified ({x.utr})</div>)}<div className="text-[11px] text-slate-500">{p.members} × {rupee(p.fee ?? p.amount / Math.max(1, p.members))}</div>
                  {p.received != null && <div className={`font-sans text-[11px] ${p.received === p.amount ? 'text-brand-lime' : 'text-amber-300'}`}>received {rupee(p.received)}{p.received === p.amount ? ' ✓' : ` · ${p.receivedNote}`}</div>}</td>
                <td className="px-3 py-2 font-mono text-xs">{p.utr || '—'}{p.method === 'bank' && <span className="ml-1 rounded bg-sky-400/15 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-sky-500">Net banking</span>}{p.payer && <div className="font-sans text-slate-400">by {p.payer}</div>}
                  {!p.shot && p.state === 'pending' && p.shotRequired && <div className="mt-0.5 font-sans text-[11px] font-semibold text-red-400">No screenshot — cannot verify</div>}
                  {p.shot && <div><button onClick={() => setSee(p)} className="mt-0.5 inline-flex items-center gap-1 font-sans text-brand-cyan hover:underline"><Eye size={11} /> Screenshot</button></div>}
                  {p.history.length > 0 && <div className="font-sans text-[11px] text-slate-500" title={p.history.map((h) => `${h.utr} · ${dt(h.at)} · ${h.note}`).join('\n')}>{p.history.length} earlier attempt(s)</div>}</td>
                <td className="px-3 py-2 text-xs text-slate-400">{dt(p.at)}{p.confirmedAt && <div>verified {dt(p.confirmedAt)}</div>}
                  {p.payBy && !p.paid && <div className="text-amber-300">own time to pay until {dt(p.payBy)}</div>}
                  {p.lateRequest && <div className="text-slate-400" title={p.lateRequest.reason}>late request: {p.lateRequest.state}</div>}</td>
                <td className={`px-3 py-2 text-xs font-semibold ${tone[p.state]}`}>{label[p.state]}
                  {p.paid && p.by && <div className="font-normal text-slate-400">by {p.by}</div>}
                  {p.state === 'rejected' && p.rejectedBy && <div className="font-normal text-slate-400">by {p.rejectedBy}</div>}
                  {p.paid && check && <div className={p.adminChecked ? 'font-normal text-brand-lime' : 'font-normal text-amber-300'}>{p.adminChecked ? '✓ cross-checked by admin' : 'not cross-checked by admin yet'}</div>}
                  {p.paid && <div className={p.receipt ? 'font-normal text-slate-500' : 'font-normal text-amber-300'}>{p.receipt ? 'Confirmation email sent' : 'Confirmation email not sent yet'}</div>}
                  {p.state === 'rejected' && <div className={p.rejectMail === 'sent' ? 'font-normal text-slate-500' : 'font-normal text-amber-300'}>{p.rejectMail === 'sent' ? 'reason emailed to the leader' : 'reason not emailed yet'}</div>}
                  {p.state === 'rejected' && mailReject && p.rejectMail !== 'sent' && <button onClick={() => mailReject(p)} className="mt-1 inline-flex items-center gap-1 font-normal text-brand-cyan underline"><Send size={11} /> Email the reason</button>}
                  {p.offerPending && <div className="font-normal text-amber-300">seat offered — email not sent yet</div>}
                  {p.released && <div className="font-normal text-red-300">seat released</div>}</td>
                <td className="px-3 py-2">
                  {busy === p.teamId ? <Loader2 size={16} className="animate-spin text-slate-400" /> : (
                    <div className="flex flex-wrap gap-1.5">
                      {!p.paid && (p.state === 'pending' || p.utr) && <button onClick={() => act(p, true)} className="btn-primary !px-3 !py-1 text-xs"><CheckCircle2 size={12} /> Verify · mark paid</button>}
                      {!p.paid && !p.utr && p.state !== 'pending' && <button onClick={() => act(p, true)} className="btn-ghost !px-3 !py-1 text-xs" title="For a fee received another way (cash, bank transfer)"><CheckCircle2 size={12} /> Mark paid</button>}
                      {p.paid && check && !p.adminChecked && <button onClick={async () => { await check([p.teamId], true); await reload(); }} className="btn-primary !px-3 !py-1 text-xs"><ShieldCheck size={12} /> Cross-checked</button>}
                      {p.paid && onSend && (!check || p.adminChecked) && <button onClick={() => onSend([p.teamId], rows)} className={`${p.receipt ? 'btn-ghost' : 'btn-primary'} !px-3 !py-1 text-xs`}><Mail size={12} /> {p.receipt ? 'Send again' : 'Send confirmation email'}</button>}
                      {(p.state === 'pending' || (p.paid && !finance)) && <button onClick={() => act(p, false)} className="btn-ghost !border-red-300 !px-3 !py-1 text-xs !text-red-300"><XCircle size={12} /> {p.paid ? 'Cancel payment' : 'Reject'}</button>}
                      {p.paid && finance && <span className="text-[11px] text-slate-500">Confirmed — only the admin can change it</span>}
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {!list.length && <tr><td colSpan={7} className="px-3 py-10 text-center text-slate-400">{busy === 'load' && !d ? 'Loading…' : 'Nothing here.'}</td></tr>}
          </tbody>
        </table>
      </div>
      {chk && <AmountCheck p={chk} finance={!!finance} onClose={() => setChk(null)} onShot={shot ? () => setSee(chk) : undefined}
        onVerify={(rec, utrOk, reason) => act(chk, true, { received: rec, utrChecked: utrOk }, reason)}
        onReject={(reason) => act(chk, false, undefined, reason)} />}
      {see && shot && <FileModal title={`${see.teamId} · ${see.team} · payment screenshot · ${see.utr}`} load={() => shot(see)} onClose={() => setSee(null)} />}
    </div>
  );
}

/** Students of the shortlisted teams by department, and how many of them have paid. */
function DeptCounts({ rows }: { rows: Pay[] }) {
  const sl = rows.filter((r) => r.status === 'Shortlisted');
  const c: Record<string, { s: number; p: number }> = {};
  sl.forEach((r) => (r.depts ?? []).forEach((d) => { c[d] = c[d] ?? { s: 0, p: 0 }; c[d].s++; if (r.paid) c[d].p++; }));
  const list = Object.entries(c).sort((a, b) => b[1].s - a[1].s); if (!list.length) return null;
  const tot = list.reduce((a, [, v]) => a + v.s, 0), totP = list.reduce((a, [, v]) => a + v.p, 0);
  return (
    <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
      <p className="text-xs font-semibold">Shortlisted students by department <span className="font-normal text-slate-400">· {tot} students, {totP} in teams that have paid</span></p>
      <div className="mt-2 flex flex-wrap gap-2">{list.map(([d, v]) => (
        <span key={d} className="rounded-xl border border-white/15 px-3 py-1.5 text-xs"><b className="font-display text-base">{v.s}</b> {d}<span className="ml-1 text-brand-lime">· {v.p} paid</span></span>))}</div>
    </div>
  );
}

/** Verify window: the amount worked out for the team vs the amount received in the bank statement. */
function AmountCheck({ p, finance, onClose, onVerify, onReject, onShot }: { p: Pay; finance: boolean; onClose: () => void; onVerify: (received: number, utrOk: boolean, reason: string) => void; onReject: (reason: string) => void; onShot?: () => void }) {
  const [rec, setRec] = useState(''); const [utrOk, setUtrOk] = useState(false); const [reason, setReason] = useState('');
  const n = rec.trim() === '' ? NaN : Number(rec.replace(/[,₹\s]/g, ''));
  const has = isFinite(n); const match = has && Math.round(n) === p.amount; const diff = has ? Math.round(n) - p.amount : 0;
  const canVerify = has && (!p.utr || utrOk) && (match || (!finance && reason.trim().length > 3));
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-black/60 p-4" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl border-2 border-ink bg-snow p-5 text-ink shadow-[6px_6px_0_#0B1D30]" onClick={(e) => e.stopPropagation()}>
        <p className="font-mono text-xs text-slate-500">{p.teamId}</p>
        <p className="font-head text-xl font-bold">{p.team}</p><MemberNote note={p.memberNote} fee={p.feeNote} />
        <div className="mt-3 rounded-xl border-2 border-ink bg-brand-yellow/30 p-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">Amount to be received (worked out for this team)</p>
          <p className="font-head text-3xl font-bold">{rupee(p.amount)}</p>
          <p className="text-xs text-slate-600">{p.members} members × {rupee(p.fee ?? p.amount / Math.max(1, p.members))} per person{p.submittedAmount && p.submittedAmount !== p.amount ? ` · the team saw ${rupee(p.submittedAmount)} when they paid` : ''}</p>
        </div>
        <div className="mt-3 text-sm">
          <p>Transaction ID given by the team: <b className="font-mono">{p.utr || '— (none)'}</b>{p.payer && <> · paid by {p.payer}</>}</p>
          {p.shot && onShot && <button onClick={onShot} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold underline"><Eye size={12} /> Open the payment screenshot</button>}
        </div>
        <label className="mt-4 block text-xs font-semibold">Amount received in the bank statement (₹)
          <input autoFocus inputMode="numeric" className="mt-1 w-full rounded-lg border-2 border-ink/30 px-3 py-2 font-mono text-lg focus:border-ink focus:outline-none" value={rec} onChange={(e) => setRec(e.target.value)} placeholder={String(p.amount)} /></label>
        {has && <p className={`mt-2 rounded-lg px-3 py-2 text-sm font-semibold ${match ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'}`}>
          {match ? `✓ Matches the amount ${rupee(p.amount)}` : `Does not match: received ${rupee(Math.round(n))}, expected ${rupee(p.amount)} (${diff > 0 ? 'more' : 'less'} by ${rupee(Math.abs(diff))})`}</p>}
        {p.utr && <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 shrink-0" checked={utrOk} onChange={(e) => setUtrOk(e.target.checked)} /> <span>Transaction ID <b className="font-mono">{p.utr}</b> is in the bank statement, with this amount, credited to our account.</span></label>}
        {has && !match && (finance
          ? <p className="mt-3 text-xs text-slate-600">The finance team cannot mark a different amount as paid. Reject it with the reason (the admin checks and emails the team), or ask the admin.</p>
          : <label className="mt-3 block text-xs font-semibold">Reason to accept a different amount (admin only)<input className="mt-1 w-full rounded-lg border-2 border-ink/30 px-3 py-2 text-sm" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. balance ₹600 paid in cash, receipt no. 12" /></label>)}
        <div className="mt-5 flex flex-wrap gap-2">
          <button disabled={!canVerify} onClick={() => onVerify(Math.round(n), utrOk, match ? '' : reason)} className="btn-primary !py-2 text-sm disabled:opacity-40"><CheckCircle2 size={14} /> Verify · mark paid</button>
          {p.state === 'pending' && <button onClick={() => onReject(has && !match ? `Amount received ${rupee(Math.round(n))} does not match the fee ${rupee(p.amount)} for ${p.members} members.` : 'The transaction ID could not be found in the account statement.')} className="btn-ghost !border-red-400 !py-2 text-sm !text-red-600"><XCircle size={14} /> Reject</button>}
          <button onClick={onClose} className="btn-ghost !py-2 text-sm">Cancel</button>
        </div>
        <p className="mt-3 text-[11px] text-slate-500">Mark paid only after you see this credit in the bank statement. The team shows as paid at once; {finance ? 'the admin cross-checks it before the WhatsApp link is emailed.' : 'the confirmation email is sent separately.'}</p>
      </div>
    </div>
  );
}

/** Admin → Payments: settings strip, the shared board, confirmation emails (with preview), finance team logins. */
export function PaymentsTab({ call, cfg, saveSettings, saveKey }: { call: Call; cfg: Cfg; saveSettings: (s: Record<string, unknown>) => Promise<void>; saveKey: SaveKey }) {
  const [pv, setPv] = useState<string[] | null>(null); const [balPv, setBalPv] = useState<string | null>(null); const [msg, setMsg] = useState(''); const [tick, setTick] = useState(0);
  const st = cfg.settings ?? {};
  const load = useCallback(async () => (await call<PayData>({ action: 'listPayments' })) as PayData | null, [call, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const decide = async (p: Pay, approve: boolean, note: string, extra?: Extra) => !!(await call({ action: 'decidePayment', teamId: p.teamId, approve, note, ...(extra ?? {}) }));
  const send = async (ids: string[] | null) => {
    const r = await call<{ sent: number; skipped: number; failed: number; notChecked: number; quotaLeft: number }>({ action: 'sendPayConfirm', teamIds: ids ?? undefined });
    if (r) setMsg(`Confirmation emails sent: ${r.sent}.${r.skipped ? ` Already sent earlier: ${r.skipped}.` : ''}${r.notChecked ? ` Not cross-checked yet (not sent): ${r.notChecked}.` : ''}${r.failed ? ` Not sent: ${r.failed}.` : ''} Email quota left today: ${r.quotaLeft}.`);
    setTick((x) => x + 1);
  };
  const check = async (ids: string[], checked: boolean) => !!(await call({ action: 'adminCheckPay', teamIds: ids, checked }));
  const decideBal = async (p: Pay, approve: boolean, note: string, received?: number) => { const ok = !!(await call({ action: 'decideBalance', teamId: p.teamId, approve, note, received })); if (ok) setMsg(`${p.teamId}: balance payment ${approve ? 'verified' : 'rejected'}.`); return ok; };
  const shot = async (p: Pay) => (await call<FileData>({ action: 'adminFile', teamId: p.teamId, what: 'pay' })) as FileData | null;
  return (
    <div>
      <p className="font-display text-xl font-semibold">Fee payments</p>
      <p className="mt-1 text-sm text-slate-400">Step 1: the finance team (<a href="/finance" target="_blank" rel="noreferrer" className="text-brand-cyan underline">/finance</a>) or you check each transaction ID and screenshot with the account statement → <b>Verify</b>. A verified payment cannot be undone by the finance team. Step 2: you <b>cross-check</b> payments verified by the finance team. Step 3: <b>Send confirmation email</b> (receipt + “seat confirmed” + WhatsApp group link), after the preview. QR code and UPI ID: Settings → Fee payment.</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-sm">
        <span>Payment section on website: <b className={onv(st.paymentEnabled) ? 'text-brand-lime' : 'text-amber-300'}>{onv(st.paymentEnabled) ? 'SHOWN' : 'hidden'}</b></span>
        <button onClick={async () => { await saveSettings({ ...st, paymentEnabled: !onv(st.paymentEnabled) }); setTick((x) => x + 1); }} className="btn-ghost !px-3 !py-1.5 text-xs">{onv(st.paymentEnabled) ? 'Hide from website' : 'Show on website'}</button>
        <span className="hidden h-5 w-px bg-white/15 sm:block" />
        <DeadlineEdit label="Last date to pay" value={String(st.paymentClosesAt ?? '2026-12-28T23:59:59+05:30')} onSave={async (v) => { await saveSettings({ ...st, paymentClosesAt: v }); setTick((x) => x + 1); }} />
      </div>
      {msg && <p className="mt-3 text-sm text-brand-cyan">{msg}</p>}
      <WaitingEmails call={call} saveKey={saveKey} tick={tick} onDone={() => setTick((x) => x + 1)} />
      <SeatsPanel call={call} saveKey={saveKey} cfg={cfg} tick={tick} onDone={() => setTick((x) => x + 1)} />
      <DroppedPanel call={call} tick={tick} onDone={() => setTick((x) => x + 1)} />
      <div className="mt-4"><PaymentBoard load={load} decide={decide} balance={decideBal} balanceMail={(p) => setBalPv(p.teamId)} onSend={(ids) => setPv(ids)} refreshEvery={120} check={check} shot={shot} /></div>
      <FinanceLogins call={call} cfg={cfg} saveSettings={saveSettings} />
      {balPv && <SendPreviewModal fresh call={call} saveKey={saveKey} note={`Balance fee email for ${balPv}: goes to the team leader and the added member(s). It says the added member's seat and the team's lab are confirmed only after the balance is paid.`}
        items={[{ key: 'balanceDue', count: 1, teamIds: [balPv] }]} onClose={async (go) => { const id = balPv; setBalPv(null); if (!go) return; const r = await call<{ sent: number; failed: number }>({ action: 'sendTemplate', key: 'balanceDue', teamIds: [id] }); if (r) setMsg(r.sent ? `${id}: balance fee email sent to the team leader and the added member(s).` : `${id}: email not sent (no email address found).`); setTick((x) => x + 1); }} />}
      {pv && <SendPreviewModal fresh={pv.length === 1} call={call} saveKey={saveKey} note={pv.length === 1 ? `Confirmation email for ${pv[0]} (sent to the team leader).` : 'Confirmation email (receipt + WhatsApp group link) to the team leader of every verified team that has not received it yet.'}
        items={[{ key: 'paymentReceipt', count: pv.length, teamIds: pv }]} onClose={(go) => { const ids = pv; setPv(null); if (go) send(ids.length === 1 ? ids : null); }} />}
    </div>
  );
}

type FinUser = { username: string; name: string; active: boolean; created: string };
/** Logins for the finance team dashboard (/finance). Passwords are stored only as salted hashes. */
function FinanceLogins({ call }: { call: Call; cfg: Cfg; saveSettings: (s: Record<string, unknown>) => Promise<void> }) {
  const [users, setUsers] = useState<FinUser[] | null>(null); const [n, setN] = useState({ name: '', username: '', password: '' });
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  const load = useCallback(async () => { const r = await call<{ users: FinUser[] }>({ action: 'listFinance' }); if (r) setUsers(r.users); }, [call]);
  useEffect(() => { load(); }, [load]);
  const save = async (u: Partial<FinUser> & { password?: string }) => { setBusy(true); const r = await call({ action: 'saveFinance', ...u }); setBusy(false); if (r) { setMsg('Saved.'); await load(); return true; } return false; };
  return (
    <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <p className="flex items-center gap-2 font-display text-lg font-semibold"><KeyRound size={18} /> Finance team logins</p>
      <p className="mt-1 text-xs text-slate-400">Each finance team member logs in at <b>{window.location.origin}/finance</b>, sees every team’s payment with the transaction ID and screenshot, and can <b>Verify · mark paid</b> or <b>Reject</b>. A verified team shows as paid at once — here, in the website shortlist (✓) and on the help desk. Every decision records who made it.</p>
      <p className="mt-3 text-xs text-slate-500">Confirmation emails with the WhatsApp group link are sent only by the admin, after a cross-check. The finance team cannot cancel a payment once it is verified.</p>
      <div className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-[1fr_1fr_1fr_auto]">
        <input className={inp} placeholder="Name (e.g. Dr. N. Gopi Chand)" value={n.name} onChange={(e) => setN({ ...n, name: e.target.value })} />
        <input className={inp} placeholder="Username" value={n.username} onChange={(e) => setN({ ...n, username: e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, '') })} />
        <input className={inp} type="password" placeholder="Password (min 6)" value={n.password} onChange={(e) => setN({ ...n, password: e.target.value })} autoComplete="new-password" />
        <button disabled={busy || !n.username || n.password.length < 6} onClick={async () => { if (await save(n)) setN({ name: '', username: '', password: '' }); }} className="btn-primary !py-2 disabled:opacity-40">Add login</button>
      </div>
      {msg && <p className="mt-2 text-xs text-brand-lime">{msg}</p>}
      <ul className="mt-4 divide-y divide-white/5 text-sm">
        {(users ?? []).map((u) => (
          <li key={u.username} className="flex flex-wrap items-center gap-3 py-2">
            <span className="font-semibold">{u.name}</span><span className="font-mono text-xs text-slate-400">{u.username}</span>
            <span className={`text-xs ${u.active ? 'text-brand-lime' : 'text-slate-500'}`}>{u.active ? 'Active' : 'Turned off'}</span>
            <span className="flex-1" />
            <button onClick={() => save({ username: u.username, name: u.name, active: !u.active })} className="btn-ghost !px-3 !py-1 text-xs">{u.active ? 'Turn off' : 'Turn on'}</button>
            <button onClick={async () => { const pw = await askPassword(`New password for ${u.username} (min 6 characters):`); if (pw) await save({ username: u.username, name: u.name, active: u.active, password: pw }); }} className="btn-ghost !px-3 !py-1 text-xs">Reset password</button>
            <button onClick={async () => { if (confirm(`Remove the login ${u.username}? Decisions already made are kept.`)) { await call({ action: 'deleteFinance', username: u.username }); await load(); } }} className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-red-300/10 hover:text-red-300" title="Remove"><Trash2 size={14} /></button>
          </li>
        ))}
        {users && !users.length && <li className="py-3 text-xs text-slate-400">No finance logins yet.</li>}
        {!users && <li className="py-3 text-xs text-slate-400"><Loader2 size={12} className="inline animate-spin" /> Loading…</li>}
      </ul>
    </div>
  );
}

type RegRow = Record<string, string | number | boolean> & { 'Team ID': string };
/** Emails that wait for the admin: payment rejections made by the finance team, and ID cards marked "upload again" by the help desk. */
function WaitingEmails({ call, saveKey, tick, onDone }: { call: Call; saveKey: SaveKey; tick: number; onDone: () => void }) {
  const [rows, setRows] = useState<RegRow[] | null>(null); const [pv, setPv] = useState<{ key: string; ids: string[] } | null>(null); const [msg, setMsg] = useState('');
  useEffect(() => { call<{ rows: RegRow[] }>({ action: 'listRegs' }).then((r) => r && setRows(r.rows)); }, [tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const js = (v: unknown) => { try { return JSON.parse(String(v || '{}')) || {}; } catch { return {}; } };
  const rej = (rows ?? []).filter((r) => js(r['Payment (JSON)']).rejectMail === 'pending').map((r) => r['Team ID']);
  const ids = (rows ?? []).filter((r) => Object.values(js(r['ID check (JSON)']) as Record<string, { state: string; mailed?: string }>).some((x) => x.state === 'resubmit' && !x.mailed)).map((r) => r['Team ID']);
  const send = async (key: string, teamIds: string[]) => { const r = await call<{ sent: number; failed: number }>({ action: 'sendTemplate', key, teamIds }); if (r) setMsg(`Sent: ${r.sent}${r.failed ? ` · not sent: ${r.failed}` : ''}.`); onDone(); };
  if (!rows || (!rej.length && !ids.length)) return msg ? <p className="mt-3 text-sm text-brand-lime">{msg}</p> : null;
  return (
    <div className="mt-4 rounded-2xl border-2 border-amber-500 bg-amber-50 p-4 text-sm text-ink">
      <p className="font-semibold">Emails waiting for you</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {rej.length > 0 && <button onClick={() => setPv({ key: 'paymentRejected', ids: rej })} className="btn-ghost !px-3 !py-1.5 text-xs"><Mail size={12} /> Payment not verified · {rej.length} team{rej.length === 1 ? '' : 's'}</button>}
        {ids.length > 0 && <button onClick={() => setPv({ key: 'idResubmit', ids })} className="btn-ghost !px-3 !py-1.5 text-xs"><Mail size={12} /> ID card to upload again · {ids.length} team{ids.length === 1 ? '' : 's'}</button>}
        {msg && <span className="self-center text-xs text-green-700">{msg}</span>}
      </div>
      {pv && <SendPreviewModal fresh call={call} saveKey={saveKey} note={pv.key === 'idResubmit' ? 'Sent to the students whose ID card the help desk marked “upload again”, and to the team leader.' : 'Sent to the team leader. The team can submit a correct transaction ID on the website.'}
        items={[{ key: pv.key, count: pv.ids.length, teamIds: pv.ids }]} onClose={(go) => { const x = pv; setPv(null); if (go) send(x.key, x.ids); }} />}
    </div>
  );
}

/**
 * Seats after the last date to pay: unpaid shortlisted teams cannot pay any more (automatic). The admin releases their
 * seats and offers seats to the next waitlisted teams in Round 1 order. Every step asks first and shows the emails.
 */
function SeatsPanel({ call, saveKey, cfg, tick, onDone }: { call: Call; saveKey: SaveKey; cfg: Cfg; tick: number; onDone: () => void }) {
  const [d, setD] = useState<PayData | null>(null); const [n, setN] = useState(0); const [hours, setHours] = useState(48); const [msg, setMsg] = useState('');
  const [pv, setPv] = useState<{ key: 'seatReleased' | 'promoted' | 'balanceDue'; ids: string[]; mailOnly?: boolean } | null>(null); const [wl, setWl] = useState<Pay[]>([]);
  const [autoN, setAutoN] = useState<string>(''); const [autoH, setAutoH] = useState<string>('');
  const [capIn, setCapIn] = useState(''); const [shareL, setShareL] = useState<{ desk?: boolean; crew?: boolean }>({}); const [sel, setSel] = useState<Record<string, boolean>>({}); const [touched, setTouched] = useState(false);
  const [mode, setMode] = useState<'hours' | 'date'>('date'); const [until, setUntil] = useState(''); const [tieOk, setTieOk] = useState('');
  const [ext, setExt] = useState<Record<string, boolean>>({}); const [extUntil, setExtUntil] = useState('');
  useEffect(() => {
    call<PayData>({ action: 'listPayments' }).then((r) => { if (r) { setD(r); setShareL({}); setWl(r.rows.filter((x) => x.status === 'Waitlisted').sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9))); } });
  }, [tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const sl = (d?.rows ?? []).filter((r) => r.status === 'Shortlisted');
  const unpaid = sl.filter((r) => !r.paid && r.state !== 'pending' && !r.windowOpen && !r.offerPending);
  useEffect(() => { const o: Record<string, boolean> = {}; unpaid.forEach((r) => { o[r.teamId] = true; }); setSel(o); }, [d]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return null;
  const sum = (l: Pay[]) => l.reduce((a, r) => a + r.members, 0);
  const paid = sl.filter((r) => r.paid); const pending = sl.filter((r) => !r.paid && r.state === 'pending');
  const open = sl.filter((r) => !r.paid && r.state !== 'pending' && (r.windowOpen || r.offerPending)); // may still pay (before the last date, own time, or offer email still to send)
  const offered = open.filter((r) => r.payBy);
  const released = d.rows.filter((r) => r.status === 'Seat released');
  const seats = d.seats?.cap ?? 400; const sb = d.seats;
  const chosen = unpaid.filter((r) => sel[r.teamId]);
  const held = sum(paid) + sum(pending) + sum(open) + sum(unpaid.filter((r) => !sel[r.teamId])); // seats still taken if the chosen unpaid teams are released
  const free = seats - held;
  // suggestion: the next waitlisted teams in Round 1 order, whole teams only, while they fit in the free seats
  const suggest: Pay[] = []; { let left = free; for (const r of wl) { if (r.members > left) break; suggest.push(r); left -= r.members; } }
  const k = touched ? n : suggest.length; const next = wl.slice(0, Math.max(0, k));
  // equal Round 1 marks at the cut-off: the admin decides whether all tied teams come in, or none of them
  const lastIn = next[next.length - 1]; const tied = lastIn && lastIn.score != null && !lastIn.movedBack ? wl.filter((r) => r.score === lastIn.score && !r.movedBack) : [];
  const tiedOut = tied.filter((r) => !next.includes(r)); const tieKey = `${k}:${lastIn?.score}`;
  const takeAll = tied.length ? wl.indexOf(tied[tied.length - 1]) + 1 : k; const leaveAll = tied.length ? wl.indexOf(tied[0]) : k;
  const tieOpen = tiedOut.length > 0 && tieOk !== tieKey;
  const iso = (v: string) => (v ? `${v}:00+05:30` : '');
  const byArg = () => (mode === 'date' ? { payBy: iso(until) } : { hours });
  const byText = mode === 'date' ? (until ? `until ${dt(iso(until))}` : '(choose the date and time)') : `${hours} hours from when you send the email`;
  const canPayBy = mode === 'hours' || (!!until && new Date(iso(until)).getTime() > Date.now());
  const extList = sl.filter((r) => !r.paid && r.state !== 'pending' && !r.offerPending);
  const extChosen = extList.filter((r) => ext[r.teamId]);
  const extend = async () => {
    const r = await call<{ extended: number; skipped: string[]; payBy: string }>({ action: 'extendPayBy', teamIds: extChosen.map((x) => x.teamId), payBy: iso(extUntil) });
    if (r) { setMsg(`${r.extended} team(s) can now pay until ${dt(r.payBy)}.${r.skipped.length ? ` Skipped: ${r.skipped.join(', ')}` : ''}`); setExt({}); onDone(); }
  };
  const auto = d.auto ?? { move: true, offersLeft: 0, hours: 48, last: null };
  const saveAuto = async (o: Record<string, unknown>) => { if (await call({ action: 'saveAutoSeats', ...o })) { setMsg('Saved.'); onDone(); } };
  const runNow = async () => { const r = await call<{ moved: string[]; offered: string[] }>({ action: 'autoSeatsRun' }); if (r) { setMsg(`Checked now: ${r.moved.length} team(s) moved to the waitlist${r.moved.length ? ` (${r.moved.join(', ')})` : ''}; ${r.offered.length} team(s) moved up from the waitlist${r.offered.length ? ` (${r.offered.join(', ')})` : ''}. Send their emails below.`); onDone(); } };
  const movedMail = d.rows.filter((r) => r.status === 'Waitlisted' && r.moveMail === 'pending');
  const balMail = d.rows.filter((r) => (r.balance ?? 0) > 0 && r.balanceMail === 'pending');
  const offerMail = d.rows.filter((r) => r.status === 'Shortlisted' && r.offerPending);
  const sendOnly = async (key: 'seatReleased' | 'promoted' | 'balanceDue', ids: string[]) => { const r = await call<{ sent: number; failed: number }>({ action: 'sendTemplate', key, teamIds: ids, ...(key === 'promoted' && mode === 'date' && until ? { payBy: iso(until) } : {}) }); if (r) { setMsg(`Emails sent: ${r.sent}${r.failed ? ` · not sent: ${r.failed}` : ''}.`); onDone(); } };
  const release = async (email: boolean) => {
    const r = await call<{ released: number; skipped: string[] }>({ action: 'releaseSeats', teamIds: chosen.map((x) => x.teamId), email });
    if (r) { setMsg(`${r.released} seat(s) released${email ? ' and the leaders emailed' : ''}.${r.skipped.length ? ` Skipped: ${r.skipped.join(', ')}` : ''} Now offer the free seats to the waitlist.`); setTouched(false); onDone(); }
  };
  const promote = async () => {
    const r = await call<{ promoted: number; payBy: string; mail: { sent: number } | null }>({ action: 'promoteWaitlist', teamIds: next.map((x) => x.teamId), ...byArg(), email: true, fcfs: sum(next) > free });
    if (r) { setMsg(`${r.promoted} team(s) moved from the waitlist to Shortlisted; they can pay until ${dt(r.payBy)}. Emails sent: ${r.mail?.sent ?? 0}.`); setTouched(false); onDone(); }
  };
  const Box = ({ l, t, st, tone2 }: { l: string; t: number; st: number; tone2: string }) => (
    <div className="rounded-xl border-2 border-ink/15 p-3"><p className={`text-xs font-semibold ${tone2}`}>{l}</p><p className="font-head text-2xl font-bold">{t} <span className="text-sm font-normal text-slate-500">teams</span></p><p className="text-xs text-slate-500">{st} students</p></div>);
  return (
    <div className="mt-4 rounded-2xl border-2 border-ink bg-snow p-4 shadow-[0_4px_0_#0B1D30]">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto font-display text-lg font-semibold">Seats and waitlist</p>
        <label className="flex items-center gap-2 text-xs">Seat limit (students, at most 400)<input type="number" min={0} max={400} value={capIn === '' ? seats : capIn} onChange={(e) => setCapIn(e.target.value)} className="w-20 rounded-lg border border-black/20 px-2 py-1" /></label>
        {capIn !== '' && <button onClick={() => { const v = Math.max(0, Math.min(400, Number(capIn) || 0)); if (confirm(`Set the seat limit to ${v} students?`)) { saveAuto({ seatCap: v }); setCapIn(''); } }} className="btn-ghost !px-3 !py-1 text-xs">Save limit</button>}
      </div>
      <p className="mt-1 text-xs text-slate-500">Only shortlisted teams can pay. Waitlisted teams pay only after you offer them a seat here (they become Shortlisted with their own time to pay). Last date to pay: <b>{dt(d.closesAt)}</b> {d.deadlinePassed ? <b className="text-red-600">— passed: unpaid shortlisted teams cannot pay any more.</b> : '— still open.'} Nothing happens by itself: each step asks you first and shows the emails.</p>
      <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-6">
        <Box l="Shortlisted" t={sl.length} st={sum(sl)} tone2="text-slate-600" />
        <Box l="Paid · seat confirmed" t={paid.length} st={sum(paid)} tone2="text-green-700" />
        <Box l="Paid, to verify" t={pending.length} st={sum(pending)} tone2="text-amber-700" />
        <Box l={d.deadlinePassed ? 'Offered, can still pay' : 'Not paid yet (can pay)'} t={open.length} st={sum(open)} tone2="text-slate-600" />
        <Box l="Did not pay in time" t={unpaid.length} st={sum(unpaid)} tone2="text-red-600" />
        <Box l="Waitlist" t={wl.length} st={sum(wl)} tone2="text-slate-600" />
      </div>
      {sb && <div className={`mt-3 rounded-xl border-2 p-3 text-xs ${sb.stopped ? 'border-slate-500 bg-slate-100 text-slate-800' : sb.full ? 'border-red-400 bg-red-50 text-red-900' : 'border-green-500 bg-green-50 text-green-900'}`}>
        <div className="flex flex-wrap items-center gap-3">
          <p className="mr-auto text-sm"><b>Seats booked: {sb.booked} of {sb.cap}</b> (paid + being checked) · {sb.free} free · first pay, first seat.{' '}
            {sb.stopped ? <b>New payments are STOPPED by you.</b> : sb.full ? <b>All seats are booked — payment is closed automatically for teams that have not paid.</b> : <>Payment closes automatically when {sb.cap} is reached.</>}</p>
          <button onClick={() => { if (confirm(sb.stopped ? 'Open new payments again? Teams that have not paid can pay while seats are free.' : 'Stop new payments now? Teams that have not paid cannot pay until you open it again. Paid teams and teams being checked are not affected.')) saveAuto({ payStop: !sb.stopped }); }} className={sb.stopped ? 'btn-primary !px-3 !py-1 text-xs' : 'btn-ghost !px-3 !py-1 text-xs'}>{sb.stopped ? 'Open new payments again' : 'Stop new payments now'}</button>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/10"><div className={`h-full ${sb.full ? 'bg-red-600' : 'bg-green-600'}`} style={{ width: `${Math.min(100, sb.cap ? (sb.booked / sb.cap) * 100 : 100)}%` }} /></div>
        {sb.fcfs && !sb.full && <p className="mt-1 font-semibold text-amber-900">Teams allowed to pay have {sb.waiting} students but only {sb.free} seats are free: whoever pays first gets the seat; payment closes for the rest when {sb.cap} is reached.</p>}
        {sb.venue > 0 && sb.venue < sb.cap && <p className="mt-1 text-slate-700">Note: the labs in Venues hold {sb.venue} students, less than the seat limit. Automatic offers stop at {sb.venue}.</p>}
      </div>}
      <div className="mt-3 rounded-xl border border-black/10 bg-slate-50 p-3 text-xs">
        <p className="font-semibold">Automatic (checked every 15 minutes; you decide how many)</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2"><input type="checkbox" checked={auto.move} onChange={(e) => saveAuto({ autoMoveUnpaid: e.target.checked })} /> When the time to pay is over, move unpaid shortlisted teams to the <b>end of the waitlist</b> at once</label>
          <label className="flex items-center gap-1">Automatic offers left <input type="number" min={0} max={100} value={autoN === '' ? auto.offersLeft : autoN} onChange={(e) => setAutoN(e.target.value)} className="w-16 rounded-lg border border-black/20 px-2 py-1" /> team(s)</label>
          <label className="flex items-center gap-1">time to pay <input type="number" min={1} max={168} value={autoH === '' ? auto.hours : autoH} onChange={(e) => setAutoH(e.target.value)} className="w-16 rounded-lg border border-black/20 px-2 py-1" /> hours</label>
          <button onClick={() => { saveAuto({ autoOfferLeft: Math.max(0, Number(autoN === '' ? auto.offersLeft : autoN) || 0), autoOfferHours: Math.max(1, Number(autoH === '' ? auto.hours : autoH) || 48) }); setAutoN(''); setAutoH(''); }} className="btn-ghost !px-3 !py-1 text-xs">Save</button>
          <button onClick={runNow} className="btn-ghost !px-3 !py-1 text-xs"><RefreshCw size={11} /> Run now</button>
        </div>
        <p className="mt-1 text-slate-500">With “automatic offers left” above 0, the next waitlisted teams (Round 1 order, whole teams, only while seats are free) move to the shortlist automatically, up to that number. Teams moved back for not paying are not offered again automatically. <b>No email goes by itself</b>: their emails wait for you below, and an offered team's time to pay starts when you send its email.{auto.last ? ` Last change: ${dt(auto.last.at)} — moved ${auto.last.moved.length}, offered ${auto.last.offered.length}.` : ''}</p>
        {auto.tie && <p className="mt-1 rounded-lg bg-amber-100 px-2 py-1 font-semibold text-amber-800">Automatic offers stopped at equal marks ({auto.tie.score}): {auto.tie.teams.join(', ')} have the same marks and not all of them fit. Decide in step 2 below.</p>}
      </div>
      {balMail.length > 0 && <div className="mt-3 rounded-xl border-2 border-amber-400 bg-amber-50 p-3 text-xs"><p className="font-semibold">Members added to paid teams — balance fee email not sent yet ({balMail.length})</p><p className="mt-1 text-slate-600">{balMail.map((r) => `${r.teamId} · ₹${r.balance} (${(r.addedNames ?? []).join(', ')})`).join(' · ')}</p>
        <button onClick={() => setPv({ key: 'balanceDue', ids: balMail.map((r) => r.teamId), mailOnly: true })} className="btn-primary mt-2 !px-3 !py-1 text-xs"><Send size={11} /> Check and send…</button></div>}
      {(movedMail.length > 0 || offerMail.length > 0) && <div className="mt-3 grid gap-3 md:grid-cols-2">
        {movedMail.length > 0 && <div className="rounded-xl border-2 border-amber-400 bg-amber-50 p-3 text-xs"><p className="font-semibold">Moved to the waitlist — email not sent yet ({movedMail.length})</p><p className="mt-1 text-slate-600">{movedMail.map((r) => r.teamId).join(', ')}</p>
          <button onClick={() => setPv({ key: 'seatReleased', ids: movedMail.map((r) => r.teamId), mailOnly: true })} className="btn-ghost mt-2 !px-3 !py-1 text-xs"><Send size={11} /> Check and send…</button></div>}
        {offerMail.length > 0 && <div className="rounded-xl border-2 border-green-500 bg-green-50 p-3 text-xs"><p className="font-semibold">Moved up from the waitlist — email not sent yet ({offerMail.length})</p><p className="mt-1 text-slate-600">{offerMail.map((r) => `${r.teamId} (${r.members})`).join(', ')}</p>
          <button onClick={() => setPv({ key: 'promoted', ids: offerMail.map((r) => r.teamId), mailOnly: true })} className="btn-primary mt-2 !px-3 !py-1 text-xs"><Send size={11} /> Check and send…</button><p className="mt-1 text-slate-500">They can pay only after this email; their time to pay starts when you send it.</p></div>}
      </div>}
      <p className={`mt-3 rounded-xl px-3 py-2 text-sm ${free > 0 ? 'bg-green-50 text-green-900' : free < 0 ? 'bg-amber-50 text-amber-900' : 'bg-slate-50 text-slate-700'}`}>
        Seat limit: <b>{seats}</b> · students of paid, to-verify and still-allowed teams{chosen.length ? ' (after releasing the ticked teams below)' : ''}: <b>{held}</b> → <b>{free > 0 ? `${free} seats not yet offered` : free < 0 ? `${-free} more students allowed to pay than seats — first pay, first seat; no one can pay beyond ${seats}` : 'every seat is offered'}</b>.
        {free > 0 && wl.length > 0 && <> Suggested: offer seats to the next <b>{suggest.length}</b> waitlisted team{suggest.length === 1 ? '' : 's'} ({sum(suggest)} students){suggest.length < wl.length && wl[suggest.length] ? `; the next team (${wl[suggest.length].teamId}, ${wl[suggest.length].members} members) does not fit` : ''}.</>}
        {released.length > 0 && <span className="text-slate-500"> · seats released so far: {released.length} team(s)</span>}</p>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div>
          <p className="text-sm font-semibold">1 · Move to the end of the waitlist: teams that did not pay in time ({chosen.length} of {unpaid.length} ticked)</p>
          <ul className="mt-1 max-h-40 overflow-auto text-xs text-slate-600">{unpaid.map((r) => <li key={r.teamId}><label className="flex items-center gap-2"><input type="checkbox" checked={!!sel[r.teamId]} onChange={(e) => { setSel({ ...sel, [r.teamId]: e.target.checked }); setTouched(false); }} /> {r.teamId} · {r.team} · {r.members} members{r.payBy ? ' · was offered a seat' : ''}{r.lateRequest ? ` · late request: ${r.lateRequest.state}` : ''}</label></li>)}</ul>
          <button disabled={!d.deadlinePassed && !unpaid.some((r) => r.payBy) || !chosen.length} onClick={() => { if (confirm(`Release the seats of ${chosen.length} team(s) that did not pay?\n\n${chosen.map((r) => `${r.teamId} · ${r.team}`).join('\n')}\n\nThey are moved to the END of the waitlist. Next you see the email to their leaders.`)) setPv({ key: 'seatReleased', ids: chosen.map((r) => r.teamId) }); }} className="btn-ghost mt-2 !px-3 !py-1.5 text-xs disabled:opacity-40"><UserMinus size={12} /> Move to the waitlist…</button>
          {!unpaid.length && <p className="mt-1 text-[11px] text-slate-400">{d.deadlinePassed ? 'Every shortlisted team has paid or is being checked.' : 'Teams appear here after the last date to pay (or when the time given to an offered team is over).'}</p>}
        </div>
        <div>
          <p className="text-sm font-semibold">2 · Offer seats to the waitlist (in Round 1 order) · {wl.length} waiting</p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
            Offer to the next <input type="number" min={0} max={wl.length} value={k} onChange={(e) => { setTouched(true); setN(Math.max(0, Number(e.target.value) || 0)); }} className="w-16 rounded-lg border border-black/20 px-2 py-1" /> team(s) ({sum(next)} students)
            {touched && <button onClick={() => setTouched(false)} className="underline">use suggestion ({suggest.length})</button>}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
            Last date to pay for these teams:
            <label className="flex items-center gap-1"><input type="radio" checked={mode === 'date'} onChange={() => setMode('date')} /> date and time</label>
            {mode === 'date' && <input type="datetime-local" value={until} onChange={(e) => setUntil(e.target.value)} className="rounded-lg border border-black/20 px-2 py-1" />}
            <label className="flex items-center gap-1"><input type="radio" checked={mode === 'hours'} onChange={() => setMode('hours')} /> hours</label>
            {mode === 'hours' && <><input type="number" min={1} max={720} value={hours} onChange={(e) => setHours(Number(e.target.value))} className="w-16 rounded-lg border border-black/20 px-2 py-1" /> hours</>}
          </div>
          {tiedOut.length > 0 && <div className={`mt-2 rounded-xl border-2 p-3 text-xs ${tieOpen ? 'border-amber-400 bg-amber-50' : 'border-green-400 bg-green-50'}`}>
            <p><b>Equal marks at the cut-off.</b> {tied.length} waitlisted teams have <b>{lastIn?.score}</b> marks, but only {tied.length - tiedOut.length} of them are inside the next {k}. Left out with the same marks: {tiedOut.map((r) => `${r.teamId} (${r.members})`).join(', ')}. So that tied teams get an equal chance, choose:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button onClick={() => { setTouched(true); setN(takeAll); }} className="btn-primary !px-3 !py-1 text-xs">Take in all tied teams → {takeAll} teams ({sum(wl.slice(0, takeAll))} students){sum(wl.slice(0, takeAll)) > free ? ' · first pay, first seat' : ''}</button>
              <button onClick={() => { setTouched(true); setN(leaveAll); }} className="btn-ghost !px-3 !py-1 text-xs">Leave out all tied teams → {leaveAll} teams</button>
              <button onClick={() => setTieOk(tieKey)} className="btn-ghost !px-3 !py-1 text-xs">Keep {k} as it is (my decision)</button>
            </div>
            {!tieOpen && <p className="mt-1 text-green-800">You chose to keep {k}. The tied teams left out stay on the waitlist.</p>}
          </div>}
          {sum(next) > free && next.length > 0 && <p className="mt-1 rounded-lg bg-amber-100 px-2 py-1 text-[11px] font-semibold text-amber-900">These teams have {sum(next)} students but only {Math.max(0, free)} seats are free. You can still offer to all of them: seats go to the teams that pay first, and payment closes by itself when {seats} students have paid. Shortlisted teams that have not paid yet also need these seats.</p>}
          <ol className="mt-1 max-h-40 list-decimal overflow-auto pl-5 text-xs text-slate-600">{next.map((r) => <li key={r.teamId} className={tied.includes(r) ? 'font-semibold text-amber-700' : ''}>{r.teamId} · {r.team} · {r.members} members{r.score != null ? ` · ${r.score} marks` : ''}{r.movedBack ? ' · moved back (did not pay)' : ''}</li>)}</ol>
          <button disabled={!next.length || tieOpen || !canPayBy} onClick={() => { if (confirm(`Offer a seat to these ${next.length} waitlisted team(s)?\n\n${next.map((r, i) => `${i + 1}. ${r.teamId} · ${r.team} · ${r.members} members${r.score != null ? ` · ${r.score} marks` : ''}${r.movedBack ? ' · was moved back for not paying' : ''}`).join('\n')}\n\nThey become Shortlisted and can pay ${byText}. They show in the shortlist on the website only after you send the email. Next you see the email (amount and link to pay on the website; no QR in the email).`)) setPv({ key: 'promoted', ids: next.map((r) => r.teamId) }); }} className="btn-primary mt-2 !px-3 !py-1.5 text-xs disabled:opacity-40"><ArrowUpCircle size={12} /> Offer seats…</button>
          {offered.length > 0 && <p className="mt-2 text-[11px] text-amber-600">Waiting for payment from teams offered a seat: {offered.map((r) => `${r.teamId} (until ${dt(r.payBy!)})`).join(', ')}</p>}
        </div>
      </div>
      <div className="mt-4 rounded-xl border border-black/10 bg-slate-50 p-3 text-xs">
        <p className="text-sm font-semibold">3 · Extend the last date to pay for chosen shortlisted teams ({extChosen.length} of {extList.length} ticked)</p>
        <p className="mt-1 text-slate-500">For every team at once, change “Last date to pay” at the top of this page. Here you give chosen teams their own last date (for example a team that asked for time, or teams just moved up from the waitlist). A team already moved to the waitlist gets its seat back only through step 2.</p>
        <ul className="mt-2 max-h-44 overflow-auto">{extList.map((r) => <li key={r.teamId}><label className={`flex items-center gap-2 ${r.late ? 'text-red-600' : 'text-slate-700'}`}><input type="checkbox" checked={!!ext[r.teamId]} onChange={(e) => setExt({ ...ext, [r.teamId]: e.target.checked })} /> {r.teamId} · {r.team} · {r.members} members · pay by {dt(r.payBy || d.closesAt)}{r.late ? ' · last date over' : ''}{r.extended ? ` · extended ${r.extended}×` : ''}</label></li>)}</ul>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button onClick={() => { const o: Record<string, boolean> = {}; extList.forEach((r) => { o[r.teamId] = true; }); setExt(o); }} className="underline">tick all</button>
          <button onClick={() => setExt({})} className="underline">clear</button>
          New last date <input type="datetime-local" value={extUntil} onChange={(e) => setExtUntil(e.target.value)} className="rounded-lg border border-black/20 px-2 py-1" />
          <button disabled={!extChosen.length || !extUntil || new Date(iso(extUntil)).getTime() <= Date.now()} onClick={() => { if (confirm(`Give these ${extChosen.length} team(s) time to pay until ${dt(iso(extUntil))}?\n\n${extChosen.map((r) => `${r.teamId} · ${r.team}`).join('\n')}`)) extend(); }} className="btn-primary !px-3 !py-1 text-xs disabled:opacity-40">Set new last date</button>
        </div>
      </div>
      {msg && <p className="mt-3 text-sm text-green-700">{msg}</p>}
      {pv && <SendPreviewModal fresh call={call} saveKey={saveKey} note={pv.key === 'promoted' ? `These teams are moved from the waitlist to the shortlist and can pay ${pv.mailOnly && mode !== 'date' ? `${auto.hours} hours from now` : byText}. They show in the shortlist on the website after this email. The preview shows this last date.${!pv.mailOnly && sum(next) > free ? ' These teams have more students than the free seats, so the email clearly says seats go first come, first served.' : ''}` : pv.key === 'balanceDue' ? 'Balance fee email to the team leader and the added member(s) of each team: the balance amount to pay on the website; the added member\'s seat and the team\'s lab are confirmed only after it is paid.' : 'These teams are moved to the end of the waitlist.'}
        items={[{ key: pv.key, count: pv.ids.length, teamIds: pv.ids }]}
        extra={pv.key === 'promoted' ? { payBy: mode === 'date' && until ? iso(until) : new Date(Date.now() + (pv.mailOnly ? auto.hours : hours) * 3600000).toISOString(), ...(!pv.mailOnly && sum(next) > free ? { fcfs: true } : {}) } : undefined}
        onClose={(go) => { const x = pv; setPv(null); if (!go) return; if (x.mailOnly) sendOnly(x.key, x.ids); else if (x.key === 'promoted') promote(); else release(true); }} />}
      {pv === null && cfg && null}
      {d.moves && <div className="mt-5 border-t-2 border-ink/10 pt-4">
        <div className="flex flex-wrap items-center gap-3">
          <p className="mr-auto font-display text-lg font-semibold">Dropped and moved teams</p>
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={shareL.desk ?? !!d.share?.desk} onChange={(e) => { const v = e.target.checked; setShareL({ ...shareL, desk: v }); saveAuto({ movesDesk: v }).then(() => setMsg(v ? 'Saved: the help desk now sees these lists (they press Refresh).' : 'Saved: hidden from the help desk.')); }} /> Show to the help desk (/desk)</label>
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={shareL.crew ?? !!d.share?.crew} onChange={(e) => { const v = e.target.checked; setShareL({ ...shareL, crew: v }); saveAuto({ movesCrew: v }).then(() => setMsg(v ? 'Saved: the student crew now sees these lists (they press Refresh).' : 'Saved: hidden from the student crew.')); }} /> Show to the student crew (/crew)</label>
        </div>
        <p className="mt-1 text-xs text-slate-600">The help desk and the crew see these lists only when ticked, without the reasons for dropping, and without offers whose email you have not sent yet.</p>
        <div className="mt-3"><MovesView m={d.moves} admin /></div>
      </div>}
    </div>
  );
}

type DropRow = { teamId: string; team: string; leader: string; members: number; from: string; reason: string; at: string; by: string; paid: boolean; amount: number };
/** Teams that are not attending: dropped on the team's request (approved in Change requests) or by the admin. Kept as a separate list; undo gives back the earlier status. */
function DroppedPanel({ call, tick, onDone }: { call: Call; tick: number; onDone: () => void }) {
  const [rows, setRows] = useState<DropRow[] | null>(null); const [ids, setIds] = useState(''); const [reason, setReason] = useState(''); const [msg, setMsg] = useState('');
  useEffect(() => { call<{ rows: DropRow[] }>({ action: 'listDropped' }).then((r) => r && setRows(r.rows)); }, [tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const list = ids.toUpperCase().split(/[\s,;]+/).filter(Boolean);
  const drop = async () => {
    if (!confirm(`Drop ${list.length} team(s) from SANKALP 2.0 (not attending)?\n\n${list.join(', ')}\n\nReason: ${reason}\n\nThey move to the dropped list and their seats become free. Their fee details stay; any refund is your decision. You can undo it.`)) return;
    const r = await call<{ dropped: number }>({ action: 'dropTeams', teamIds: list, reason }); if (r) { setMsg(`${r.dropped} team(s) dropped.`); setIds(''); setReason(''); onDone(); }
  };
  const undo = async (x: DropRow) => { if (!confirm(`Undo the drop of ${x.teamId} · ${x.team}? The team goes back to "${x.from || 'Waitlisted'}".`)) return; const r = await call<{ status: string }>({ action: 'undoDrop', teamId: x.teamId }); if (r) { setMsg(`${x.teamId} is back as ${r.status}.`); onDone(); } };
  return (
    <div className="mt-4 rounded-2xl border-2 border-red-400/60 bg-red-500/[0.04] p-4">
      <p className="font-display text-lg font-semibold">Dropped teams — not attending ({rows?.length ?? 0})</p>
      <p className="mt-1 text-xs text-slate-400">A team leader can ask to drop out with a reason (Request a change → Drop out); you approve it in <b>Change requests</b>. You can also drop teams here. Dropped teams leave the shortlist and the seat count, and stay in this separate list. Undo gives back the earlier status.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <input value={ids} onChange={(e) => setIds(e.target.value)} placeholder="Team ID(s), e.g. SANKALP214, SANKALP233" className="min-w-[260px] flex-1 rounded-lg border border-white/15 bg-white/5 px-3 py-2" />
        <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (kept with the team)" className="min-w-[260px] flex-[2] rounded-lg border border-white/15 bg-white/5 px-3 py-2" />
        <button disabled={!list.length || !reason.trim()} onClick={drop} className="btn-ghost !px-3 !py-2 text-xs disabled:opacity-40">Drop team(s)…</button>
      </div>
      {msg && <p className="mt-2 text-sm text-brand-cyan">{msg}</p>}
      {!!rows?.length && <div className="mt-3 overflow-x-auto"><table className="w-full text-left text-xs"><thead className="text-slate-400"><tr><th className="py-1 pr-3">Team</th><th className="pr-3">Was</th><th className="pr-3">Reason</th><th className="pr-3">Dropped</th><th className="pr-3">Fee</th><th /></tr></thead>
        <tbody className="divide-y divide-white/5">{rows.map((x) => <tr key={x.teamId}><td className="py-1.5 pr-3"><span className="font-mono">{x.teamId}</span> · <b>{x.team}</b><div className="text-slate-400">{x.leader} · {x.members} members</div></td><td className="pr-3">{x.from}</td><td className="pr-3">{x.reason}</td><td className="pr-3 text-slate-400">{dt(x.at)}<div>{x.by}</div></td><td className="pr-3">{x.paid ? <span className="text-amber-300">paid {rupee(x.amount)} · refund?</span> : '—'}</td><td><button onClick={() => undo(x)} className="btn-ghost !px-2 !py-1 text-[11px]">Undo</button></td></tr>)}</tbody></table></div>}
    </div>
  );
}
