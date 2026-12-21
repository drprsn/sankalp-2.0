import { BadgeCheck, Loader2, Search, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EVENT } from '../config/event';
import { api } from '../lib/api';

/** /verify?id=… — public check of a SANKALP 2.0 certificate (name, title, date; no email or phone is shown). */
type Res = { certId: string; name: string; title: string; line: string; teamId: string; issued: string };
export default function Verify() {
  const [id, setId] = useState(() => new URLSearchParams(location.search).get('id') ?? ''); const [r, setR] = useState<Res | null>(null);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const check = async (x = id) => { if (!x.trim()) return; setBusy(true); setErr(''); setR(null); const res = await api<Res>({ action: 'certVerify', id: x.trim() }); setBusy(false); if (res.ok) setR(res); else setErr(res.error ?? 'Not found'); };
  useEffect(() => { document.title = 'Certificate check · SANKALP 2.0'; if (id) check(id); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="grid min-h-screen place-items-center bg-paper p-5 text-ink">
      <div className="w-full max-w-xl rounded-3xl border-[3px] border-ink bg-snow p-8 shadow-[6px_6px_0_#0B1D30]">
        <img src={EVENT.logoSmall} alt="SANKALP 2.0" className="mx-auto h-14 w-auto" />
        <h1 className="mt-4 text-center font-head text-2xl font-bold">Certificate check</h1>
        <p className="mt-1 text-center text-sm text-slate-500">SANKALP 2.0 · MVGR College of Engineering (Autonomous), Vizianagaram</p>
        <div className="mt-6 flex gap-2">
          <input className="w-full rounded-lg border-2 border-ink/20 bg-snow px-3 py-2 font-mono uppercase text-ink focus:border-ink focus:outline-none" placeholder="Certificate ID (e.g. SK2-P-ABC1234)" value={id} onChange={(e) => setId(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && check()} />
          <button onClick={() => check()} disabled={busy || !id} className="btn-primary shrink-0 disabled:opacity-50">{busy ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />} Check</button>
        </div>
        {r && (
          <div className="mt-6 rounded-2xl border-2 border-green-600 bg-green-50 p-5">
            <p className="flex items-center gap-2 font-bold text-green-800"><BadgeCheck size={20} /> Valid certificate</p>
            <p className="mt-3 font-head text-2xl font-bold">{r.name}</p>
            <p className="font-semibold">{r.title}</p>
            {r.line && <p className="mt-2 text-sm text-slate-500">{r.line}</p>}
            <p className="mt-3 text-xs text-slate-500">Certificate ID <b className="font-mono">{r.certId}</b>{r.teamId ? ` · Team ${r.teamId}` : ''} · issued {new Date(r.issued).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
        )}
        {err && <p className="mt-6 flex items-center gap-2 rounded-2xl border-2 border-red-400 bg-red-50 p-4 text-sm font-semibold text-red-700"><XCircle size={18} /> {err}</p>}
        <a href="/" className="mt-6 block text-center text-xs text-slate-500 underline">sankalp2027.vercel.app</a>
      </div>
    </div>
  );
}
