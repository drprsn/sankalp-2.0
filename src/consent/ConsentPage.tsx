import { FileSignature, Loader2, LogOut } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { EVENT } from '../config/event';
import { api } from '../lib/api';
import { ConsentBoard, type CData } from '../admin/ConsentTab';
import type { FileData } from '../components/FileView';

/** /consent — the consent team (logins made by the admin) checks consent forms and calls parents. */
const KEY = 'sankalp2-consent';
const inp = 'w-full rounded-lg border-2 border-ink/20 bg-snow px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none';

export default function ConsentPage() {
  const [token, setToken] = useState(() => sessionStorage.getItem(KEY) ?? ''); const [name, setName] = useState('');
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { document.title = 'Consent forms · SANKALP 2.0'; }, []);
  const out = () => { sessionStorage.removeItem(KEY); setToken(''); };
  const load = useCallback(async () => {
    const r = await api<CData & { name: string; expired?: boolean }>({ action: 'consentData', token });
    if (!r.ok) { setErr(r.error ?? 'Error'); if (r.expired) out(); return null; }
    setName(r.name); setErr(''); return r;
  }, [token]);
  if (!token) {
    const go = async (e: React.FormEvent) => {
      e.preventDefault(); setBusy(true); setErr('');
      const r = await api<{ token: string; name: string }>({ action: 'ctLogin', username: u.trim(), password: p });
      setBusy(false); if (!r.ok) { setErr(r.error ?? 'Login failed'); return; }
      sessionStorage.setItem(KEY, r.token); setToken(r.token); setName(r.name);
    };
    return (
      <div className="grid min-h-screen place-items-center bg-paper p-5 text-ink">
        <form onSubmit={go} className="w-full max-w-sm rounded-3xl border-[3px] border-ink bg-snow p-8 shadow-[6px_6px_0_#0B1D30]">
          <img src={EVENT.logoSmall} alt="SANKALP 2.0" className="mx-auto h-14 w-auto" />
          <h1 className="mt-5 flex items-center justify-center gap-2 font-head text-2xl font-bold"><FileSignature size={22} /> Consent forms</h1>
          <p className="mt-1 text-center text-xs text-slate-500">For the consent team. Login details are given by the admin.</p>
          <label className="mt-6 block text-xs font-semibold">Username<input className={inp + ' mt-1'} value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" /></label>
          <label className="mt-4 block text-xs font-semibold">Password<input className={inp + ' mt-1'} type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" /></label>
          {err && <p className="mt-4 text-sm font-semibold text-red-600">{err}</p>}
          <button disabled={busy || !u || !p} className="btn-primary mt-6 w-full disabled:opacity-50">{busy && <Loader2 size={16} className="animate-spin" />} Log in</button>
        </form>
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-10 border-b-[3px] border-ink bg-snow">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
          <img src={EVENT.logoSmall} alt="" className="h-10 w-auto" />
          <div className="mr-auto"><p className="font-head text-lg font-bold">Consent forms · parents</p><p className="text-xs text-slate-500">{name} · consent team</p></div>
          <button onClick={out} className="btn-ghost !py-2"><LogOut size={14} /> Log out</button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        <p className="mb-4 text-sm text-slate-500">Open each uploaded form → <b>Verify</b> if it is fully signed and clear, or <b>Reject</b> with a reason (for example a wrong parent number — the student corrects it and uploads again, then you verify again). Call the parent / guardian (tap the number) to inform them about the 24-hour event, and <b>Log call</b> each time. Hostellers: the warden signs the form.</p>
        {err && <p className="mb-4 rounded-xl border-2 border-red-300 bg-red-50 p-3 text-sm text-red-700">{err}</p>}
        <ConsentBoard load={load} refreshEvery={90}
          update={async (r, op, extra) => { const x = await api({ action: 'consentUpdate', token, teamId: r.teamId, index: r.index, op, ...(extra ?? {}) }); if (!x.ok) setErr(x.error ?? 'Could not save'); return x.ok; }}
          file={async (r) => { const x = await api<FileData>({ action: 'consentFile', token, teamId: r.teamId, index: r.index }); if (!x.ok) throw new Error(x.error ?? 'Could not load'); return x; }} />
        <p className="mt-6 text-center text-xs text-slate-500">Please keep parents’ phone numbers private. Do not share them outside the organising team.</p>
      </main>
    </div>
  );
}
