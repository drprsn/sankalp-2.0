import { Eye, EyeOff, Gamepad2, Loader2, LogOut } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { EVENT } from '../config/event';
import { api } from '../lib/api';
import { Console } from './Console';
import type { Live } from './lib';

/* Organiser console: logins are made by the admin (Admin → Survivathon → Organisers). Organisers can start, close,
   reveal and extend puzzles. They cannot edit puzzles or points, and they see an answer only after it is revealed. */
const KEY = 'sankalp2-svhost';
const inp = 'w-full rounded-lg border-2 border-ink/20 bg-snow px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-ink focus:outline-none';

function Login({ onIn }: { onIn: (t: string, n: string) => void }) {
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [show, setShow] = useState(false); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const r = await api<{ token: string; name: string }>({ action: 'svHostLogin', username: u.trim(), password: p }); if (!r.ok) throw new Error(r.error); sessionStorage.setItem(KEY, r.token); sessionStorage.setItem(KEY + '-n', r.name); onIn(r.token, r.name); }
    catch (x) { setErr(x instanceof Error ? x.message : 'Login failed'); } finally { setBusy(false); }
  };
  return (
    <div className="grid min-h-screen place-items-center bg-paper p-5 text-ink">
      <form onSubmit={go} className="w-full max-w-sm rounded-3xl border-[3px] border-ink bg-snow p-8 shadow-[6px_6px_0_#0B1D30]">
        <img src={EVENT.logoSmall} alt="SANKALP 2.0" className="mx-auto h-14 w-auto" />
        <h1 className="mt-5 flex items-center justify-center gap-2 font-head text-2xl font-bold"><Gamepad2 size={22} /> Survivathon organisers</h1>
        <p className="mt-1 text-center text-xs text-slate-500">Run the puzzle rounds. Login details are given by the admin.</p>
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

export default function Host() {
  const [token, setToken] = useState(() => sessionStorage.getItem(KEY) ?? ''); const [name, setName] = useState(() => sessionStorage.getItem(KEY + '-n') ?? '');
  const [err, setErr] = useState('');
  const out = () => { sessionStorage.removeItem(KEY); sessionStorage.removeItem(KEY + '-n'); setToken(''); };
  useEffect(() => { document.title = 'Survivathon · Organisers'; }, []);
  const load = useCallback(async () => {
    try { const r = await api<Live>({ action: 'svHostData', token }); if (!r.ok) { if (r.expired) out(); else setErr(r.error ?? 'Could not load'); return null; } setErr(''); return r; }
    catch { setErr('Network problem. Retrying…'); return null; }
  }, [token]);
  const send = async (cmd: string, extra?: Record<string, unknown>) => {
    const r = await api({ action: 'svHostControl', token, cmd, ...extra });
    if (!r.ok) { setErr(r.error ?? 'Not done'); if ((r as { expired?: boolean }).expired) out(); return false; }
    return true;
  };
  if (!token) return <Login onIn={(t, n) => { setToken(t); setName(n); }} />;
  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-40 border-b-2 border-ink bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
          <span className="rounded-lg border-2 border-ink bg-snow px-1.5 py-1 shadow-[0_3px_0_#0B1D30]"><img src={EVENT.logoSmall} alt="" className="h-9 w-auto" /></span>
          <div><p className="flex items-center gap-2 font-head text-lg font-bold leading-none"><Gamepad2 size={18} /> Survivathon · Game control</p><p className="mt-1 text-xs text-slate-500">Logged in as {name} (organiser)</p></div>
          <button onClick={out} className="ml-auto grid h-9 w-9 place-items-center rounded-full border-2 border-ink bg-snow hover:bg-brand-yellow" aria-label="Log out"><LogOut size={16} /></button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        {err && <p className="mb-3 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-2 text-sm text-red-600">{err}</p>}
        <Console load={load} send={send} isAdmin={false} />
      </main>
    </div>
  );
}
