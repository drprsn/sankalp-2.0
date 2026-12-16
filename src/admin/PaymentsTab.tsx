import { CheckCircle2, Download, ExternalLink, KeyRound, Loader2, Mail, RefreshCw, Send, Trash2, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { SendPreviewModal } from './EmailsTab';
import { DeadlineEdit } from './DeadlineEdit';

type Call = <T = Record<string, unknown>>(body: Record<string, unknown>) => Promise<(T & { ok: boolean }) | null>;
type Cfg = Record<string, unknown> & { settings?: Record<string, unknown> };
type SaveKey = (key: string, value: unknown) => Promise<boolean>;
export type Pay = {
  teamId: string; team: string; status: string; leader: string; email: string; phone: string; members: number; amount: number; paid: boolean;
  state: 'paid' | 'pending' | 'rejected' | 'unpaid'; payStatus: string; utr: string; payer: string; at: string; confirmedAt: string; by?: string; rejectedBy?: string;
  shot: string; receipt: boolean; history: { utr: string; at: string; note: string }[];
};
export type PayInfo = { open: boolean; closedWhy: string; closesAt: string; enabled: boolean };
export type PayData = PayInfo & { rows: Pay[] };

const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const tone: Record<Pay['state'], string> = { paid: 'text-brand-lime', pending: 'text-amber-300', rejected: 'text-red-300', unpaid: 'text-slate-400' };
const label: Record<Pay['state'], string> = { paid: 'Paid', pending: 'To verify', rejected: 'Rejected', unpaid: 'Not paid' };
const onv = (v: unknown) => v === true || String(v) === 'true';
const dt = (s: string) => { const d = new Date(s); return s && !isNaN(+d) ? d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—'; };
const rupee = (n: number) => '₹' + Number(n || 0).toLocaleString('en-IN');

/**
 * The payments table shared by Admin → Payments and the finance dashboard (/finance): counts, search, screenshot,
 * Verify (mark paid) / Reject, who verified, CSV for matching with the bank statement. onSend is optional.
 */
export function PaymentBoard({ load, decide, onSend, top, refreshEvery }: {
  load: () => Promise<PayData | null>; decide: (p: Pay, approve: boolean, note: string) => Promise<boolean>;
  onSend?: (ids: string[] | null, rows: Pay[]) => void; top?: (d: PayData | null, reload: () => Promise<void>) => React.ReactNode; refreshEvery?: number;
}) {
  const [d, setD] = useState<PayData | null>(null);
  const [busy, setBusy] = useState(''); const [msg, setMsg] = useState(''); const [f, setF] = useState<'all' | Pay['state']>('pending'); const [q, setQ] = useState('');
  const reload = useCallback(async () => { setBusy((b) => b || 'load'); const r = await load(); if (r) setD(r); setBusy((b) => (b === 'load' ? '' : b)); }, [load]);
  useEffect(() => { reload(); if (!refreshEvery) return; const t = setInterval(reload, refreshEvery * 1000); return () => clearInterval(t); }, [reload, refreshEvery]);
  const rows = d?.rows ?? [];

  const act = async (p: Pay, approve: boolean) => {
    let note = '';
    if (!approve) {
      const n = prompt(`${p.paid ? 'Cancel the payment of' : 'Reject the payment of'} ${p.teamId} · ${p.team}?\nThe fee is marked NOT paid and the leader is emailed to submit a correct transaction ID.\n\nReason for the team:`, 'The transaction ID could not be found in the account statement.');
      if (n === null) return; note = n;
    } else if (!confirm(`${p.utr ? `Transaction ${p.utr} (${rupee(p.amount)}) is in the account statement` : 'Fee received another way (no transaction ID)'} — mark ${p.teamId} · ${p.team} as PAID?\n\nIt shows at once as paid in the shortlist. The confirmation email is sent separately.`)) return;
    setBusy(p.teamId);
    const ok = await decide(p, approve, note);
    if (ok) setMsg(approve ? `${p.teamId} · ${p.team} marked PAID.` : `${p.teamId}: payment rejected; the leader was emailed.`);
    setBusy(''); await reload();
  };

  const count = (s: Pay['state']) => rows.filter((r) => r.state === s).length;
  const total = rows.filter((r) => r.paid).reduce((a, r) => a + r.amount, 0);
  const expected = rows.filter((r) => r.status === 'Shortlisted').reduce((a, r) => a + r.amount, 0);
  const toSend = rows.filter((r) => r.paid && !r.receipt);
  const list = rows.filter((r) => (f === 'all' || r.state === f) && (!q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase())));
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
        {onSend && <button disabled={!toSend.length} onClick={() => onSend(toSend.map((r) => r.teamId), rows)} className="btn-primary !px-3 !py-1.5 text-xs disabled:opacity-40"><Send size={12} /> Send confirmation to {toSend.length} paid team{toSend.length === 1 ? '' : 's'}</button>}
      </div>
      {top?.(d, reload)}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {([['pending', count('pending')], ['paid', count('paid')], ['rejected', count('rejected')], ['unpaid', count('unpaid')], ['all', rows.length]] as const).map(([k, n]) => (
          <button key={k} onClick={() => setF(k)} className={`rounded-2xl border p-4 text-left ${f === k ? 'border-brand-cyan bg-brand-cyan/10' : 'border-white/10 bg-white/[0.03]'}`}>
            <p className="font-display text-2xl font-bold">{n}</p><p className={`text-xs ${k === 'all' ? 'text-slate-300' : tone[k]}`}>{k === 'all' ? 'All teams' : label[k]}</p>
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm">Fee confirmed: <b className="text-brand-lime">{rupee(total)}</b> from {count('paid')} team(s) · expected from all shortlisted teams: {rupee(expected)}</p>
      <input className={inp + ' mt-3 max-w-xs'} placeholder="Search team, leader, transaction ID…" value={q} onChange={(e) => setQ(e.target.value)} />
      {msg && <p className="mt-3 text-sm text-brand-cyan">{msg}</p>}

      <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[1050px] text-left text-sm">
          <thead className="bg-white/5 text-xs uppercase tracking-wider text-slate-400">
            <tr>{['Team', 'Leader', 'Amount', 'Transaction ID · screenshot', 'Submitted', 'Payment', 'Actions'].map((h) => <th key={h} className="px-3 py-3">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {list.map((p) => (
              <tr key={p.teamId} className={p.state === 'pending' ? 'bg-amber-300/[0.05]' : ''}>
                <td className="px-3 py-2"><span className="font-mono text-xs">{p.teamId}</span><div className="font-semibold">{p.team}</div><div className="text-[11px] text-slate-500">{p.status}</div></td>
                <td className="px-3 py-2 text-xs">{p.leader}<div className="text-slate-400">{p.phone} · {p.email}</div></td>
                <td className="px-3 py-2 font-mono">{rupee(p.amount)}<div className="text-[11px] text-slate-500">{p.members} members</div></td>
                <td className="px-3 py-2 font-mono text-xs">{p.utr || '—'}{p.payer && <div className="font-sans text-slate-400">by {p.payer}</div>}
                  {p.shot && <div><a href={p.shot} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-flex items-center gap-1 font-sans text-brand-cyan hover:underline">Screenshot <ExternalLink size={11} /></a></div>}
                  {p.history.length > 0 && <div className="font-sans text-[11px] text-slate-500" title={p.history.map((h) => `${h.utr} · ${dt(h.at)} · ${h.note}`).join('\n')}>{p.history.length} earlier attempt(s)</div>}</td>
                <td className="px-3 py-2 text-xs text-slate-400">{dt(p.at)}{p.confirmedAt && <div>verified {dt(p.confirmedAt)}</div>}</td>
                <td className={`px-3 py-2 text-xs font-semibold ${tone[p.state]}`}>{label[p.state]}
                  {p.paid && p.by && <div className="font-normal text-slate-400">by {p.by}</div>}
                  {p.state === 'rejected' && p.rejectedBy && <div className="font-normal text-slate-400">by {p.rejectedBy}</div>}
                  {p.paid && <div className={p.receipt ? 'font-normal text-slate-500' : 'font-normal text-amber-300'}>{p.receipt ? 'Confirmation email sent' : 'Confirmation email not sent yet'}</div>}</td>
                <td className="px-3 py-2">
                  {busy === p.teamId ? <Loader2 size={16} className="animate-spin text-slate-400" /> : (
                    <div className="flex flex-wrap gap-1.5">
                      {!p.paid && (p.state === 'pending' || p.utr) && <button onClick={() => act(p, true)} className="btn-primary !px-3 !py-1 text-xs"><CheckCircle2 size={12} /> Verify · mark paid</button>}
                      {!p.paid && !p.utr && p.state !== 'pending' && <button onClick={() => act(p, true)} className="btn-ghost !px-3 !py-1 text-xs" title="For a fee received another way (cash, bank transfer)"><CheckCircle2 size={12} /> Mark paid</button>}
                      {p.paid && onSend && <button onClick={() => onSend([p.teamId], rows)} className={`${p.receipt ? 'btn-ghost' : 'btn-primary'} !px-3 !py-1 text-xs`}><Mail size={12} /> {p.receipt ? 'Send again' : 'Send confirmation email'}</button>}
                      {(p.state === 'pending' || p.paid) && <button onClick={() => act(p, false)} className="btn-ghost !border-red-300 !px-3 !py-1 text-xs !text-red-300"><XCircle size={12} /> {p.paid ? 'Cancel payment' : 'Reject'}</button>}
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {!list.length && <tr><td colSpan={7} className="px-3 py-10 text-center text-slate-400">{busy === 'load' && !d ? 'Loading…' : 'Nothing here.'}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Admin → Payments: settings strip, the shared board, confirmation emails (with preview), finance team logins. */
export function PaymentsTab({ call, cfg, saveSettings, saveKey }: { call: Call; cfg: Cfg; saveSettings: (s: Record<string, unknown>) => Promise<void>; saveKey: SaveKey }) {
  const [pv, setPv] = useState<string[] | null>(null); const [msg, setMsg] = useState(''); const [tick, setTick] = useState(0);
  const st = cfg.settings ?? {};
  const load = useCallback(async () => (await call<PayData>({ action: 'listPayments' })) as PayData | null, [call, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const decide = async (p: Pay, approve: boolean, note: string) => !!(await call({ action: 'decidePayment', teamId: p.teamId, approve, note }));
  const send = async (ids: string[] | null) => {
    const r = await call<{ sent: number; skipped: number; failed: number; quotaLeft: number }>({ action: 'sendPayConfirm', teamIds: ids ?? undefined });
    if (r) setMsg(`Confirmation emails sent: ${r.sent}.${r.skipped ? ` Already sent earlier: ${r.skipped}.` : ''}${r.failed ? ` Not sent: ${r.failed}.` : ''} Email quota left today: ${r.quotaLeft}.`);
    setTick((x) => x + 1);
  };
  return (
    <div>
      <p className="font-display text-xl font-semibold">Fee payments</p>
      <p className="mt-1 text-sm text-slate-400">Step 1: check each transaction ID and screenshot with the account statement → <b>Verify</b> (the team is marked paid — the finance team can do this on <a href="/finance" target="_blank" rel="noreferrer" className="text-brand-cyan underline">/finance</a>). Step 2: <b>Send confirmation email</b> (receipt + WhatsApp group link). QR code and other options: Settings → Fee payment.</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-sm">
        <span>Payment section on website: <b className={onv(st.paymentEnabled) ? 'text-brand-lime' : 'text-amber-300'}>{onv(st.paymentEnabled) ? 'SHOWN' : 'hidden'}</b></span>
        <button onClick={async () => { await saveSettings({ ...st, paymentEnabled: !onv(st.paymentEnabled) }); setTick((x) => x + 1); }} className="btn-ghost !px-3 !py-1.5 text-xs">{onv(st.paymentEnabled) ? 'Hide from website' : 'Show on website'}</button>
        <span className="hidden h-5 w-px bg-white/15 sm:block" />
        <DeadlineEdit label="Last date to pay" value={String(st.paymentClosesAt ?? '2026-12-28T23:59:59+05:30')} onSave={async (v) => { await saveSettings({ ...st, paymentClosesAt: v }); setTick((x) => x + 1); }} />
      </div>
      {msg && <p className="mt-3 text-sm text-brand-cyan">{msg}</p>}
      <div className="mt-4"><PaymentBoard key={tick} load={load} decide={decide} onSend={(ids) => setPv(ids)} refreshEvery={120} /></div>
      <FinanceLogins call={call} cfg={cfg} saveSettings={saveSettings} />
      {pv && <SendPreviewModal fresh={pv.length === 1} call={call} saveKey={saveKey} note={pv.length === 1 ? `Confirmation email for ${pv[0]} (sent to the team leader).` : 'Confirmation email (receipt + WhatsApp group link) to the team leader of every verified team that has not received it yet.'}
        items={[{ key: 'paymentReceipt', count: pv.length, teamIds: pv }]} onClose={(go) => { const ids = pv; setPv(null); if (go) send(ids.length === 1 ? ids : null); }} />}
    </div>
  );
}

type FinUser = { username: string; name: string; active: boolean; created: string };
/** Logins for the finance team dashboard (/finance). Passwords are stored only as salted hashes. */
function FinanceLogins({ call, cfg, saveSettings }: { call: Call; cfg: Cfg; saveSettings: (s: Record<string, unknown>) => Promise<void> }) {
  const [users, setUsers] = useState<FinUser[] | null>(null); const [n, setN] = useState({ name: '', username: '', password: '' });
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  const st = cfg.settings ?? {};
  const load = useCallback(async () => { const r = await call<{ users: FinUser[] }>({ action: 'listFinance' }); if (r) setUsers(r.users); }, [call]);
  useEffect(() => { load(); }, [load]);
  const save = async (u: Partial<FinUser> & { password?: string }) => { setBusy(true); const r = await call({ action: 'saveFinance', ...u }); setBusy(false); if (r) { setMsg('Saved.'); await load(); return true; } return false; };
  return (
    <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <p className="flex items-center gap-2 font-display text-lg font-semibold"><KeyRound size={18} /> Finance team logins</p>
      <p className="mt-1 text-xs text-slate-400">Each finance team member logs in at <b>{window.location.origin}/finance</b>, sees every team’s payment with the transaction ID and screenshot, and can <b>Verify · mark paid</b> or <b>Reject</b>. A verified team shows as paid at once — here, in the website shortlist (✓) and on the help desk. Every decision records who made it.</p>
      <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={onv(st.financeCanEmail)} onChange={(e) => saveSettings({ ...st, financeCanEmail: e.target.checked })} /> Finance team can also send the confirmation emails (otherwise only the admin sends them)</label>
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
            <button onClick={async () => { const pw = prompt(`New password for ${u.username} (min 6 characters):`); if (pw) await save({ username: u.username, name: u.name, active: u.active, password: pw }); }} className="btn-ghost !px-3 !py-1 text-xs">Reset password</button>
            <button onClick={async () => { if (confirm(`Remove the login ${u.username}? Decisions already made are kept.`)) { await call({ action: 'deleteFinance', username: u.username }); await load(); } }} className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-red-300/10 hover:text-red-300" title="Remove"><Trash2 size={14} /></button>
          </li>
        ))}
        {users && !users.length && <li className="py-3 text-xs text-slate-400">No finance logins yet.</li>}
        {!users && <li className="py-3 text-xs text-slate-400"><Loader2 size={12} className="inline animate-spin" /> Loading…</li>}
      </ul>
    </div>
  );
}
