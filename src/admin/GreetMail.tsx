import { CheckCircle2, Eye, ImagePlus, Loader2, Mail, Send, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { prepareIdCard, type Upload } from '../lib/api';

type Call = <T = Record<string, unknown>>(body: Record<string, unknown>) => Promise<(T & { ok: boolean; error?: string }) | null>;
type Group = { id: string; title: string; total: number; withEmail: number };
type Prev = { count: number; noEmail: number; quota: number; to: string; subject: string; html: string };
type Part = { sent: number; total: number; done: number; left: number; failed: string[]; quota: number };

const box = 'rounded-2xl border border-white/10 bg-white/[0.03] p-5';
const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const frame = (h: string) => '<!doctype html><html><head><meta name="color-scheme" content="light"><style>html,body{background:#fff;color:#0B1530;margin:0;padding:12px}</style></head><body>' + h + '</body></html>';
const SAMPLE = 'Dear {name},\n\nWishing you and your family a very **Happy New Year 2027**!\n\nThank you for being part of SANKALP 2.0. We look forward to seeing you on 8–9 January.\n\nWarm regards,\nTeam SANKALP 2.0\nMVGR College of Engineering (A)';

/** Admin writes their own email (with an optional picture) and sends it to the ticked groups, after a preview. */
export function GreetMail({ call }: { call: Call }) {
  const [groups, setGroups] = useState<Group[] | null>(null); const [quota, setQuota] = useState(0);
  const [pick, setPick] = useState<Record<string, boolean>>({});
  const [subject, setSubject] = useState('Happy New Year 2027 from Team SANKALP 2.0'); const [title, setTitle] = useState('Season’s greetings');
  const [body, setBody] = useState(SAMPLE); const [img, setImg] = useState<(Upload & { url: string }) | null>(null);
  const [pv, setPv] = useState<Prev | null>(null); const [busy, setBusy] = useState(''); const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const [test, setTest] = useState(''); const [prog, setProg] = useState<Part | null>(null); const stop = useRef(false);
  useEffect(() => { call<{ groups: Group[]; quota: number }>({ action: 'greetGroups' }).then((r) => { if (r) { setGroups(r.groups); setQuota(r.quota); } }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const chosen = Object.keys(pick).filter((k) => pick[k]);
  const reach = (groups ?? []).filter((g) => pick[g.id]).reduce((n, g) => n + g.withEmail, 0);
  const payload = () => ({ subject, title, body, groups: chosen, image: img ? { name: img.name, type: img.type, data: img.data } : undefined });
  const choose = async (f?: File | null) => { if (!f) return; if (!f.type.startsWith('image/')) { setErr('Choose a picture (JPG or PNG).'); return; } const u = await prepareIdCard(f); setImg({ ...u, url: `data:${u.type};base64,${u.data}` }); };
  const preview = async () => {
    setErr(''); setMsg(''); if (!chosen.length) { setErr('Tick at least one group.'); return; }
    setBusy('pv'); const r = await call<Prev>({ action: 'greetSend', preview: true, ...payload() }); setBusy('');
    if (r) setPv(r); else setErr('Could not make the preview.');
  };
  const sendTest = async () => { setBusy('test'); const r = await call<{ test: boolean }>({ action: 'greetSend', testTo: test.trim(), ...payload() }); setBusy(''); setMsg(r ? `Test email sent to ${test.trim()}.` : ''); if (!r) setErr('The test email could not be sent.'); };
  const sendAll = async () => {
    const runId = `g${Date.now()}`; stop.current = false; setBusy('send'); setErr('');
    for (let i = 0; i < 20 && !stop.current; i++) { // each call sends for up to about 3 minutes, then the next carries on
      const r = await call<Part>({ action: 'greetSend', runId, ...payload() });
      if (!r) { setErr('Sending stopped because of an error. Press Send again: nobody gets it twice.'); break; }
      setProg(r); setQuota(r.quota);
      if (!r.left || r.failed.some((f) => /limit/.test(f))) break;
    }
    setBusy('');
  };
  if (!groups) return <div className={box}><p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading groups…</p></div>;
  return (
    <div className={box}>
      <h3 className="flex items-center gap-2 font-display text-xl font-bold"><Mail size={18} /> Greeting email (write your own)</h3>
      <p className="mt-1 text-sm text-slate-400">For greetings, reminders and thank-you notes. Tick the groups, write the message, add a picture if you like, check the preview and send. Only people with an email address get it (add missing emails in Team &amp; faculty). Nobody gets it twice in one send. Emails left today: <b>{quota}</b>.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((g) => (
          <label key={g.id} className={`flex cursor-pointer items-start gap-2 rounded-xl border px-3 py-2 text-sm ${pick[g.id] ? 'border-brand-cyan bg-brand-cyan/10' : 'border-white/15'}`}>
            <input type="checkbox" className="mt-1" checked={!!pick[g.id]} onChange={(e) => setPick({ ...pick, [g.id]: e.target.checked })} />
            <span><b>{g.title}</b><span className={`block text-xs ${g.withEmail < g.total ? 'text-amber-300' : 'text-slate-400'}`}>{g.withEmail} of {g.total} have an email</span></span>
          </label>))}
      </div>
      <p className="mt-2 text-xs text-slate-400">Ticked: up to <b>{reach}</b> emails (people in two groups get only one).</p>
      <div className="mt-4 grid gap-3 md:grid-cols-[1fr_280px]">
        <div className="space-y-2">
          <input className={inp} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" />
          <input className={inp} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Heading inside the email (e.g. Season’s greetings)" />
          <textarea className={inp + ' h-56 font-mono text-xs'} value={body} onChange={(e) => setBody(e.target.value)} />
          <p className="text-[11px] text-slate-500"><b>{'{name}'}</b> becomes each person’s name. An empty line starts a new paragraph; **text** is bold; lines starting with “- ” become bullets.</p>
        </div>
        <div>
          <label className="flex h-40 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border border-dashed border-white/20 text-xs text-slate-400 hover:border-brand-cyan/60">
            {img ? <img src={img.url} alt="" className="h-full w-full object-contain" /> : <><ImagePlus size={20} /> Add a picture (optional)</>}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => choose(e.target.files?.[0])} />
          </label>
          {img && <button onClick={() => setImg(null)} className="mt-1 text-xs text-red-300">Remove picture</button>}
          <p className="mt-1 text-[11px] text-slate-500">Shown at the top of the email and also attached, so people can save it.</p>
        </div>
      </div>
      {err && <p className="mt-2 text-sm text-red-300">{err}</p>}{msg && <p className="mt-2 text-sm text-brand-lime">{msg}</p>}
      <button onClick={preview} disabled={!!busy} className="btn-primary mt-3 !py-2 text-sm">{busy === 'pv' ? <Loader2 size={14} className="animate-spin" /> : <Eye size={14} />} Preview and send</button>

      {pv && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-3" role="dialog" aria-modal="true">
          <div className="max-h-[94vh] w-full max-w-3xl overflow-auto rounded-2xl border border-white/15 bg-navy-900 p-5">
            <div className="flex items-start justify-between gap-3"><div><h3 className="font-display text-xl font-bold">Check before sending</h3>
              <p className="mt-1 text-sm text-slate-400">Goes to <b className="text-white">{pv.count}</b> people{pv.noEmail ? `; ${pv.noEmail} in these groups have no email and are left out` : ''}. Emails left today: {pv.quota}.</p></div>
              <button onClick={() => { if (busy !== 'send') { setPv(null); setProg(null); } }} className="btn-ghost !p-2" aria-label="Close"><X size={16} /></button></div>
            {pv.count > pv.quota && <p className="mt-2 rounded-lg bg-amber-500/15 px-3 py-2 text-xs text-amber-200">Only {pv.quota} emails are left for today. The rest can be sent tomorrow: press Send again then, and nobody gets it twice.</p>}
            <p className="mt-3 text-xs"><span className="text-slate-400">Subject:</span> {pv.subject} <span className="text-slate-400">· shown for</span> {pv.to || 'a sample person'}</p>
            <iframe title="Preview" srcDoc={frame(img ? pv.html.replace('about:blank', img.url) : pv.html)} className="mt-2 h-[380px] w-full rounded-lg bg-white" />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input className={inp + ' !w-64'} value={test} onChange={(e) => setTest(e.target.value)} placeholder="Your email, to test first" />
              <button onClick={sendTest} disabled={!!busy || !/@/.test(test)} className="btn-ghost !py-2 text-sm disabled:opacity-40">{busy === 'test' ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Send a test</button>
            </div>
            {prog && <div className="mt-3 rounded-xl border border-white/10 p-3 text-sm">
              <div className="h-2 overflow-hidden rounded bg-white/10"><div className="h-full bg-brand-lime" style={{ width: `${Math.round((prog.done / Math.max(1, prog.total)) * 100)}%` }} /></div>
              <p className="mt-2">{prog.left ? `Sent ${prog.done} of ${prog.total}…` : <span className="flex items-center gap-1 text-brand-lime"><CheckCircle2 size={14} /> Done: sent to {prog.done} people.</span>}{prog.failed.length ? <span className="text-amber-300"> Not sent: {prog.failed.slice(0, 8).join(', ')}{prog.failed.length > 8 ? '…' : ''}</span> : null}</p>
            </div>}
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              {busy === 'send' ? <button onClick={() => { stop.current = true; }} className="btn-ghost !py-2 text-sm">Stop after this part</button>
                : <button onClick={() => { setPv(null); setProg(null); }} className="btn-ghost !py-2 text-sm">Close</button>}
              {!(prog && !prog.left) && <button onClick={sendAll} disabled={!!busy || !pv.count} className="btn-primary !py-2 text-sm disabled:opacity-40">{busy === 'send' ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} {prog ? 'Send the rest' : `Send to ${pv.count} people`}</button>}
            </div>
          </div>
        </div>)}
    </div>
  );
}
