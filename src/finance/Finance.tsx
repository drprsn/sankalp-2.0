import { Eye, EyeOff, Landmark, Loader2, LogOut, Send, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { EVENT } from '../config/event';
import { api } from '../lib/api';
import { PaymentBoard, type Extra, type Pay, type PayData } from '../admin/PaymentsTab';
import type { FileData } from '../components/FileView';

/* Finance team dashboard: logins are created by the admin (Admin → Payments → Finance team logins).
   Members verify fee payments; a verified team is marked paid at once everywhere (admin, website shortlist, help desk). */
const KEY = 'sankalp2-finance';
const inp = 'w-full rounded-lg border-2 border-ink/20 bg-snow px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-ink focus:outline-none';

function Login({ onIn }: { onIn: (t: string, name: string) => void }) {
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [show, setShow] = useState(false); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const r = await api<{ token: string; name: string }>({ action: 'financeLogin', username: u.trim(), password: p }); if (!r.ok) throw new Error(r.error); sessionStorage.setItem(KEY, r.token); sessionStorage.setItem(KEY + '-n', r.name); onIn(r.token, r.name); }
    catch (x) { setErr(x instanceof Error ? x.message : 'Login failed'); } finally { setBusy(false); }
  };
  return (
    <div className="grid min-h-screen place-items-center bg-paper p-5 text-ink">
      <form onSubmit={go} className="w-full max-w-sm rounded-3xl border-[3px] border-ink bg-snow p-8 shadow-[6px_6px_0_#0B1D30]">
        <img src={EVENT.logoSmall} alt="SANKALP 2.0" className="mx-auto h-14 w-auto" />
        <h1 className="mt-5 flex items-center justify-center gap-2 font-head text-2xl font-bold"><Landmark size={22} /> Finance team</h1>
        <p className="mt-1 text-center text-xs text-slate-500">Verify fee payments of shortlisted teams. Login details are given by the admin.</p>
        <label className="mt-6 block text-xs font-semibold">Username<input className={inp + ' mt-1'} value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" /></label>
        <label className="mt-4 block text-xs font-semibold">Password
          <span className="relative mt-1 block"><input className={inp + ' pr-10'} type={show ? 'text' : 'password'} value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500" aria-label="Show password">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></span></label>
        {err && <p className="mt-4 text-sm font-semibold text-red-600">{err}</p>}
        <button disabled={busy || !u || !p} className="btn-primary mt-6 w-full disabled:opacity-50">{busy && <Loader2 size={16} className="animate-spin" />} Log in</button>
      </form>
    </div>
  );
}

export default function Finance() {
  const [token, setToken] = useState(() => sessionStorage.getItem(KEY) ?? ''); const [name, setName] = useState(() => sessionStorage.getItem(KEY + '-n') ?? '');
  const [err, setErr] = useState(''); const msg = ''; const [tick, setTick] = useState(0);
  const [rm, setRm] = useState<{ p: Pay; to?: string; subject?: string; html?: string; busy?: boolean; done?: string; error?: string } | null>(null);
  const openReject = async (p: Pay) => {
    setRm({ p, busy: true });
    const r = await api<{ to: string; subject: string; html: string }>({ action: 'financeSend', token, key: 'paymentRejected', teamId: p.teamId, preview: true });
    setRm(r.ok ? { p, to: r.to, subject: r.subject, html: r.html } : { p, error: r.error ?? 'Could not load the email' });
  };
  const sendReject = async () => {
    if (!rm) return; setRm({ ...rm, busy: true });
    const r = await api<{ sent: number }>({ action: 'financeSend', token, key: 'paymentRejected', teamId: rm.p.teamId });
    setRm({ ...rm, busy: false, done: r.ok && r.sent ? `Emailed to ${rm.to}.` : '', error: r.ok && r.sent ? '' : r.error ?? 'Not sent (daily email limit?)' }); if (r.ok) setTick((t) => t + 1);
  };
  const out = () => { sessionStorage.removeItem(KEY); sessionStorage.removeItem(KEY + '-n'); setToken(''); };
  useEffect(() => { document.title = 'Finance · SANKALP 2.0'; }, []);
  const load = useCallback(async () => {
    try {
      const r = await api<PayData & { name: string; canEmail: boolean; expired?: boolean }>({ action: 'financeData', token });
      if (!r.ok) { if (r.expired) out(); else setErr(r.error ?? 'Could not load'); return null; }
      setErr(''); if (r.name) setName(r.name); return r;
    } catch { setErr('Network error. Check your internet.'); return null; }
  }, [token, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const decide = async (p: Pay, approve: boolean, note: string, extra?: Extra) => {
    const r = await api({ action: 'financeDecide', token, teamId: p.teamId, approve, note, ...(extra ?? {}) });
    if (!r.ok) { setErr(r.error ?? 'Not saved'); if ((r as { expired?: boolean }).expired) out(); return false; }
    return true;
  };

  if (!token) return <Login onIn={(t, n) => { setToken(t); setName(n); }} />;
  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-40 border-b-2 border-ink bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
          <span className="rounded-lg border-2 border-ink bg-snow px-1.5 py-1 shadow-[0_3px_0_#0B1D30]"><img src={EVENT.logoSmall} alt="" className="h-9 w-auto" /></span>
          <div><p className="flex items-center gap-2 font-head text-lg font-bold leading-none"><Landmark size={18} /> Finance team · Fee payments</p><p className="mt-1 text-xs text-slate-500">SANKALP 2.0 · logged in as {name}</p></div>
          <button onClick={out} className="ml-auto grid h-9 w-9 place-items-center rounded-full border-2 border-ink bg-snow hover:bg-brand-yellow" aria-label="Log out"><LogOut size={16} /></button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        <p className="text-sm text-slate-400">For each team the amount to be received is worked out automatically (members × fee per person). Press <b>Verify</b>, open the screenshot, find the transaction ID in the bank statement, type the <b>amount received</b> and tick that the transaction ID was found. <b>Mark paid</b> works only when the amount matches; the team then shows as paid for the admin and the help desk, and a verified payment cannot be undone from here. Wrong ID or a different amount → <b>Reject</b> with the reason, then <b>email the reason</b> to the team leader from here (you see the email first). Only the admin sends the confirmation email with the WhatsApp group link, after your verification.</p>
        {err && <p className="mt-3 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-2 text-sm text-red-600">{err}</p>}
        {msg && <p className="mt-3 text-sm text-brand-cyan">{msg}</p>}
        <div className="mt-4"><PaymentBoard key={tick} load={load} decide={decide} refreshEvery={60} finance mailReject={openReject} shot={async (p: Pay) => { const r = await api<FileData>({ action: 'financeFile', token, teamId: p.teamId }); return r.ok ? r : null; }} /></div>
      </main>
      {rm && (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-2xl border-2 border-ink bg-snow p-5 text-ink">
            <div className="flex items-start gap-2">
              <div className="mr-auto"><p className="font-head text-lg font-bold">Email the reason to the team leader</p><p className="text-xs text-slate-500">{rm.p.teamId} · {rm.p.team} · to {rm.to ?? '…'}</p></div>
              <button onClick={() => setRm(null)} className="rounded-full border-2 border-ink p-1.5" aria-label="Close"><X size={14} /></button>
            </div>
            {rm.subject && <p className="mt-3 text-sm"><b>Subject:</b> {rm.subject}</p>}
            <div className="mt-2 min-h-[260px] flex-1 overflow-hidden rounded-xl border border-ink/20">{rm.html ? <iframe title="Email preview" srcDoc={rm.html} sandbox="" className="h-[50vh] w-full" /> : <p className="p-4 text-sm text-slate-500">{rm.busy ? 'Loading…' : ''}</p>}</div>
            {rm.error && <p className="mt-2 text-sm font-semibold text-red-600">{rm.error}</p>}
            {rm.done && <p className="mt-2 text-sm font-semibold text-green-700">{rm.done}</p>}
            <div className="mt-3 flex gap-2">
              {!rm.done && <button disabled={!rm.html || rm.busy} onClick={sendReject} className="btn-primary !py-2 text-sm disabled:opacity-40">{rm.busy ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Send to the team leader</button>}
              <button onClick={() => setRm(null)} className="btn-ghost !py-2 text-sm">{rm.done ? 'Close' : 'Not now'}</button>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">Only this email can be sent from the finance page. The confirmation email with the WhatsApp group link is sent by the admin.</p>
          </div>
        </div>)}
    </div>
  );
}
