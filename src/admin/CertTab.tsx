import { Award, CheckCircle2, ExternalLink, Eye, Loader2, Mail, Plus, RefreshCw, Save, Trash2, Upload, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fileToBase64 } from '../lib/api';
import { DESIGNS, H, W, canvasToPdfBase64, drawCert, loadImg, type CertInput, type Signer } from './certDraw';

type Call = <T = Record<string, unknown>>(body: Record<string, unknown>) => Promise<(T & { ok: boolean }) | null>;
type SaveKey = (key: string, value: unknown) => Promise<boolean>;
type Rec = { key: string; name: string; email: string; roll?: string; branch?: string; year?: string; teamId?: string; team?: string; role?: string; position?: string; photo?: string; certId: string; issued: boolean; emailed: boolean; fileUrl: string };
type Cat = { id: string; code: string; title: string; source: string; design: string; photo: boolean; body: string; roles?: Record<string, string>; winners?: { teamId: string; position: string }[];
  people?: { name: string; email: string; roll?: string; branch?: string; role?: string }[]; emailSubject?: string; emailBody?: string; recipients?: Rec[] };
type Admin = { categories: Cat[]; defaults: Cat[]; signers: Signer[]; site: string };

const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const SOURCES: [string, string][] = [['registered', 'Every student who registered for Round 1'], ['finalists', 'Students who cleared Round 1 and took part in Round 2 (shortlisted + paid)'], ['winners', 'Winners (you pick the teams and positions)'], ['crew', 'Student organisers, coordinators, volunteers (Team & faculty)'], ['faculty', 'Faculty coordinators (Team & faculty)'], ['custom', 'A list you type here']];
const fill = (t: string, r: Rec) => t.replace(/\{(\w+)\}/g, (m, k) => String(({ name: r.name, roll: r.roll, branch: r.branch, year: r.year, team: r.team, teamId: r.teamId, position: r.position, role: r.role } as Record<string, unknown>)[k] ?? '').trim() || m).replace(/\s*\(\s*,?\s*\)/g, '').replace(/ \(, /g, ' (');
const today = () => new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
const frame = (h: string) => '<!doctype html><html><head><style>html,body{background:#fff;margin:0;padding:12px}</style></head><body>' + h + '</body></html>';

/**
 * Admin → Certificates. Categories (editable, new ones can be added), six designs to pick from, a live preview,
 * Principal's and Director's signatures, photos for organisers and faculty, then: make the PDFs → check the email →
 * send. Each certificate gets an ID, a QR code to the online check page, and an "Add to LinkedIn" link in the email.
 */
export function CertTab({ call, saveKey }: { call: Call; saveKey: SaveKey }) {
  const [d, setD] = useState<Admin | null>(null); const [cats, setCats] = useState<Cat[]>([]); const [ci, setCi] = useState(0); const [dirty, setDirty] = useState(false);
  const [sel, setSel] = useState<Set<string>>(new Set()); const [cur, setCur] = useState<Rec | null>(null); const [q, setQ] = useState(''); const [date, setDate] = useState(today());
  const [busy, setBusy] = useState(''); const [msg, setMsg] = useState(''); const [mailPv, setMailPv] = useState<{ subject: string; html: string; to: string; count: number; notYet: number } | null>(null);
  const big = useRef<HTMLCanvasElement>(null); const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const photos = useRef(new Map<string, Promise<HTMLImageElement | null>>());
  const load = useCallback(async () => {
    const r = await call<Admin>({ action: 'certAdmin' });
    if (r) { setD(r); setCats(r.categories); setDirty(false); }
  }, [call]);
  useEffect(() => { load(); }, [load]);
  const cat = cats[ci]; const recs = useMemo(() => cat?.recipients ?? [], [cat]);
  const shown = recs.filter((r) => !q || `${r.name} ${r.roll} ${r.email} ${r.teamId} ${r.team} ${r.certId}`.toLowerCase().includes(q.toLowerCase()));
  useEffect(() => { setSel(new Set()); setCur(recs[0] ?? null); }, [ci, d]); // eslint-disable-line react-hooks/exhaustive-deps
  const setCat = (p: Partial<Cat>) => { setCats((l) => l.map((c, i) => (i === ci ? { ...c, ...p } : c))); setDirty(true); };

  const photoOf = (r: Rec) => {
    if (!cat?.photo || !r.photo) return Promise.resolve(null);
    if (!photos.current.has(r.photo)) photos.current.set(r.photo, call<{ mime: string; data: string }>({ action: 'certPreview', url: r.photo }).then((x) => (x ? loadImg(`data:${x.mime};base64,${x.data}`) : null)));
    return photos.current.get(r.photo)!;
  };
  const input = async (r: Rec, design?: string): Promise<CertInput> => {
    const [sankalp, mvgr, hr, iic, photo, ...sig] = await Promise.all([loadImg('/logos/sankalp-logo.png'), loadImg('/logos/mvgr-logo.png'), loadImg('/logos/hackerrank-logo.png'), loadImg('/logos/iic-logo.png'), photoOf(r), ...(d?.signers ?? []).map((s) => loadImg(s.image))]);
    return { design: design ?? cat.design, title: cat.title, text: fill(cat.body, r), name: r.name, certId: r.certId, verifyUrl: `${d?.site ?? location.origin}/verify?id=${r.certId}`, date,
      photo, signers: (d?.signers ?? []).map((s, i) => ({ name: s.name, title: s.title, img: sig[i] ?? null })), logos: { sankalp, mvgr, hr, iic } };
  };
  // big preview
  useEffect(() => { if (!cur || !cat || !big.current) return; let stop = false; input(cur).then((x) => { if (!stop && big.current) drawCert(big.current, x); }); return () => { stop = true; }; }, [cur, cat?.design, cat?.title, cat?.body, cat?.photo, d, date]); // eslint-disable-line react-hooks/exhaustive-deps
  // design thumbnails for the shown person
  useEffect(() => {
    if (!cur || !cat) return; let stop = false;
    (async () => { const out: Record<string, string> = {}; const cv = document.createElement('canvas');
      for (const ds of DESIGNS) { if (stop) return; await drawCert(cv, await input(cur, ds.id)); const sm = document.createElement('canvas'); sm.width = 400; sm.height = 283; sm.getContext('2d')!.drawImage(cv, 0, 0, 400, 283); out[ds.id] = sm.toDataURL('image/jpeg', 0.8); }
      if (!stop) setThumbs(out); })();
    return () => { stop = true; };
  }, [cur?.certId, cat?.title, cat?.body, cat?.photo, d]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveCats = async () => {
    const clean = cats.map(({ recipients: _r, ...c }) => c); // eslint-disable-line @typescript-eslint/no-unused-vars
    if (await saveKey('certs', clean)) { setMsg('Categories saved.'); await load(); }
  };
  const make = async (list: Rec[]) => {
    if (dirty) { alert('Save the category first.'); return; }
    if (!(d?.signers ?? []).some((s) => s.image)) { if (!confirm('No signature image is uploaded yet (Principal / Director). Make the certificates anyway?')) return; }
    if (!confirm(`Make ${list.length} certificate PDF(s) for “${cat.title}” in the “${DESIGNS.find((x) => x.id === cat.design)?.label}” design?\n\nThey are saved in Drive (folder “SANKALP 2.0 — Certificates”). Nothing is emailed yet.`)) return;
    const cv = document.createElement('canvas'); let done = 0;
    for (let i = 0; i < list.length; i += 6) {
      const items = [];
      for (const r of list.slice(i, i + 6)) { setBusy(`Drawing ${done + items.length + 1} of ${list.length}…`); await drawCert(cv, await input(r)); items.push({ certId: r.certId, line: fill(cat.body, r).slice(0, 300), data: await canvasToPdfBase64(cv, `${d?.site}/verify?id=${r.certId}`, `${cat.title} — ${r.name}`) }); }
      setBusy(`Saving ${done + 1}–${done + items.length} of ${list.length}…`);
      const res = await call<{ saved: number }>({ action: 'certIssue', category: cat.id, items }); if (!res) { setBusy(''); return; }
      done += items.length;
    }
    setBusy(''); setMsg(`${done} certificate(s) made and saved. Next: Email certificates.`); await load();
  };
  const previewMail = async () => {
    const r = await call<{ subject: string; html: string; to: string; count: number; notYet: number }>({ action: 'certSend', category: cat.id, preview: true, certIds: [...sel] });
    if (r) setMailPv(r);
  };
  const sendMail = async () => {
    setMailPv(null); let total = 0;
    for (let k = 0; k < 10; k++) {
      setBusy(`Sending emails… ${total} sent`);
      const r = await call<{ sent: number; skipped: number; failed: number; quotaLeft: number }>({ action: 'certSend', category: cat.id, certIds: [...sel] });
      if (!r) break; total += r.sent; setMsg(`Certificates emailed: ${total}${r.failed ? ` · not sent: ${r.failed}` : ''} · email quota left today: ${r.quotaLeft}.`);
      if (!r.sent || !r.skipped) break;
    }
    setBusy(''); await load();
  };
  if (!d || !cat) return <p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading certificates…</p>;
  const issued = recs.filter((r) => r.issued).length; const mailed = recs.filter((r) => r.emailed).length;
  const pick = sel.size ? recs.filter((r) => sel.has(r.certId)) : recs.filter((r) => !r.issued);
  return (
    <div className="space-y-6">
      <div>
        <p className="flex items-center gap-2 font-display text-xl font-semibold"><Award size={20} /> Certificates</p>
        <p className="mt-1 text-sm text-slate-400">Pick a category → check the text and the design on the preview → <b>Make certificates</b> (PDFs saved in Drive) → <b>Email certificates</b> (you see the email first). Every certificate has an ID and a QR code to <b>{d.site}/verify</b>, and the email has an “Add to LinkedIn” link. Signed by the Principal and the Director only.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {d.signers.map((s) => <SignerCard key={s.key} s={s} call={call} onDone={load} />)}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {cats.map((c, i) => <button key={c.id} onClick={() => { if (dirty && !confirm('Leave without saving the changes to this category?')) return; setCi(i); setDirty(false); }} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${i === ci ? 'border-ink bg-brand-yellow text-ink' : 'border-white/15 text-slate-300'}`}>{c.title}{c.source === 'crew' ? ' · crew' : c.source === 'faculty' ? ' · faculty' : c.source === 'winners' ? ' · winners' : c.source === 'finalists' ? ' · finalists' : c.source === 'registered' ? ' · Round 1' : ''}</button>)}
        <button onClick={() => { const id = 'c' + Date.now().toString(36); setCats((l) => [...l, { id, code: 'X', title: 'Certificate of Appreciation', source: 'custom', design: 'classic', photo: false, body: 'This is to certify that {name} ...', people: [], recipients: [] }]); setCi(cats.length); setDirty(true); }} className="btn-ghost !px-3 !py-1.5 text-xs"><Plus size={12} /> Add category</button>
        <span className="flex-1" />
        <button onClick={load} className="btn-ghost !px-3 !py-1.5 text-xs"><RefreshCw size={12} /> Reload</button>
      </div>

      <div className="grid gap-5 xl:grid-cols-[440px_1fr]">
        <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <label className="block text-xs text-slate-400">Title on the certificate<input className={inp + ' mt-1'} value={cat.title} onChange={(e) => setCat({ title: e.target.value })} /></label>
          <label className="block text-xs text-slate-400">Who gets it
            <select className={inp + ' mt-1 bg-navy-900'} value={cat.source} onChange={(e) => setCat({ source: e.target.value })}>{SOURCES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label className="block text-xs text-slate-400">Text — placeholders: {'{name} {roll} {branch} {year} {team} {teamId} {position} {role}'}
            <textarea className={inp + ' mt-1'} rows={6} value={cat.body} onChange={(e) => setCat({ body: e.target.value })} /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cat.photo} onChange={(e) => setCat({ photo: e.target.checked })} /> Show the person’s photo (from Team &amp; faculty)</label>
          {cat.source === 'crew' && (
            <div className="rounded-xl border border-white/10 p-3 text-xs">
              <p className="font-semibold">Role written on each certificate ({'{role}'})</p>
              {[['student-organisers', 'Student organisers'], ['student-coordinators', 'Student coordinators'], ['volunteers', 'Volunteers']].map(([k, l]) => (
                <label key={k} className="mt-1 grid grid-cols-[140px_1fr] items-center gap-2">{l}<input className={inp + ' !py-1 text-xs'} value={cat.roles?.[k] ?? ''} placeholder={l.replace(/s$/, '')} onChange={(e) => setCat({ roles: { ...(cat.roles ?? {}), [k]: e.target.value } })} /></label>
              ))}
            </div>
          )}
          {cat.source === 'winners' && (
            <div className="rounded-xl border border-white/10 p-3 text-xs">
              <p className="font-semibold">Winning teams ({'{position}'})</p>
              {(cat.winners ?? []).map((w, i) => (
                <div key={i} className="mt-1 grid grid-cols-[130px_1fr_auto] gap-2">
                  <input className={inp + ' !py-1 text-xs uppercase'} placeholder="Team ID" value={w.teamId} onChange={(e) => setCat({ winners: (cat.winners ?? []).map((x, k) => (k === i ? { ...x, teamId: e.target.value.toUpperCase() } : x)) })} />
                  <input className={inp + ' !py-1 text-xs'} placeholder="e.g. the First Prize" value={w.position} onChange={(e) => setCat({ winners: (cat.winners ?? []).map((x, k) => (k === i ? { ...x, position: e.target.value } : x)) })} />
                  <button onClick={() => setCat({ winners: (cat.winners ?? []).filter((_, k) => k !== i) })} className="text-slate-400 hover:text-red-300" aria-label="Remove"><Trash2 size={13} /></button>
                </div>
              ))}
              <button onClick={() => setCat({ winners: [...(cat.winners ?? []), { teamId: '', position: 'the First Prize' }] })} className="btn-ghost mt-2 !px-2 !py-1 text-xs"><Plus size={11} /> Add team</button>
            </div>
          )}
          {cat.source === 'custom' && (
            <div className="rounded-xl border border-white/10 p-3 text-xs">
              <p className="font-semibold">People (name, email, roll, branch, role)</p>
              <textarea className={inp + ' mt-1 font-mono text-[11px]'} rows={5} placeholder={'One per line, separated by commas:\nName, email, roll no, branch, role'} value={(cat.people ?? []).map((p) => [p.name, p.email, p.roll, p.branch, p.role].join(', ')).join('\n')}
                onChange={(e) => setCat({ people: e.target.value.split('\n').map((l) => l.split(',').map((x) => x.trim())).filter((x) => x[0]).map(([name, email, roll, branch, role]) => ({ name, email: email ?? '', roll, branch, role })) })} />
            </div>
          )}
          <details className="rounded-xl border border-white/10 p-3 text-xs">
            <summary className="cursor-pointer font-semibold">Email text (optional)</summary>
            <label className="mt-2 block">Subject<input className={inp + ' mt-1 !py-1 text-xs'} placeholder="SANKALP 2.0 — Your {title} · {certId}" value={cat.emailSubject ?? ''} onChange={(e) => setCat({ emailSubject: e.target.value })} /></label>
            <label className="mt-2 block">Message — {'{name} {title} {certId} {verifyLink} {linkedinLink} {team} {role}'}<textarea className={inp + ' mt-1 text-xs'} rows={6} placeholder="(built-in text)" value={cat.emailBody ?? ''} onChange={(e) => setCat({ emailBody: e.target.value })} /></label>
          </details>
          <div className="flex flex-wrap gap-2">
            <button onClick={saveCats} disabled={!dirty} className="btn-primary !py-2 disabled:opacity-40"><Save size={14} /> Save category</button>
            {!['participation', 'finalist', 'winner', 'crew', 'faculty'].includes(cat.id) && <button onClick={async () => { if (!confirm(`Delete the category “${cat.title}”? Certificates already made stay in Drive.`)) return; const next = cats.filter((_, i) => i !== ci).map(({ recipients: _r, ...c }) => c); if (await saveKey('certs', next)) { setCi(0); await load(); } }} className="btn-ghost !py-2 text-xs"><Trash2 size={13} /> Delete</button>}
            {dirty && <span className="self-center text-xs text-amber-300">Not saved yet — the people list updates after saving</span>}
          </div>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {DESIGNS.map((ds) => (
              <button key={ds.id} onClick={() => setCat({ design: ds.id })} className={`overflow-hidden rounded-xl border-2 text-left ${cat.design === ds.id ? 'border-ink ring-4 ring-brand-yellow' : 'border-white/15'}`} title={ds.note}>
                {thumbs[ds.id] ? <img src={thumbs[ds.id]} alt={ds.label} className="block w-full" /> : <span className="grid aspect-[1.414] w-full place-items-center bg-white/5"><Loader2 size={14} className="animate-spin text-slate-400" /></span>}
                <span className="block px-2 py-1 text-xs font-semibold">{cat.design === ds.id ? '✓ ' : ''}{ds.label}<span className="block font-normal text-slate-500">{ds.note}</span></span>
              </button>
            ))}
          </div>
          <div className="rounded-xl border border-white/10 p-2" style={{ background: '#ffffff' }}>
            <canvas ref={big} width={W} height={H} className="block h-auto w-full" aria-label="Certificate preview" />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            Preview for: <b className="text-ink">{cur?.name ?? '—'}</b> (click a name below) · Date on certificate <input className={inp + ' !w-48 !py-1 text-xs'} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border-2 border-ink bg-snow p-4 shadow-[0_4px_0_#0B1D30]">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold">People in this category: {recs.length}</p>
          <span className="text-xs text-slate-500">made {issued} · emailed {mailed}{cat.photo ? ` · with photo ${recs.filter((r) => r.photo).length}` : ''}</span>
          <span className="flex-1" />
          <input className={inp + ' !w-56 !py-1.5 text-xs !text-ink'} placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
          <button disabled={!!busy || !pick.length || dirty} onClick={() => make(pick)} className="btn-primary !px-3 !py-1.5 text-xs disabled:opacity-40"><CheckCircle2 size={12} /> Make certificates ({sel.size ? `${sel.size} selected` : `${pick.length} not made yet`})</button>
          <button disabled={!!busy || !issued} onClick={previewMail} className="btn-ghost !px-3 !py-1.5 text-xs disabled:opacity-40"><Mail size={12} /> Email certificates…</button>
        </div>
        {busy && <p className="mt-2 flex items-center gap-2 text-sm text-brand-cyan"><Loader2 size={14} className="animate-spin" /> {busy} (keep this page open)</p>}
        {msg && !busy && <p className="mt-2 text-sm text-green-700">{msg}</p>}
        <div className="mt-3 max-h-[420px] overflow-auto rounded-xl border border-black/10">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-navy-800 uppercase text-slate-500"><tr><th className="px-2 py-2"><input type="checkbox" aria-label="Select all" checked={shown.length > 0 && shown.every((r) => sel.has(r.certId))} onChange={(e) => setSel(e.target.checked ? new Set(shown.map((r) => r.certId)) : new Set())} /></th>{['Name', 'Roll · branch', 'Team / role', 'Email', 'Certificate ID', 'Status', ''].map((h) => <th key={h} className="px-2 py-2">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-black/10">
              {shown.map((r) => (
                <tr key={r.certId} className={cur?.certId === r.certId ? 'bg-brand-yellow/30' : ''}>
                  <td className="px-2 py-1.5"><input type="checkbox" checked={sel.has(r.certId)} onChange={(e) => { const n = new Set(sel); if (e.target.checked) n.add(r.certId); else n.delete(r.certId); setSel(n); }} aria-label={`Select ${r.name}`} /></td>
                  <td className="px-2 py-1.5"><button onClick={() => setCur(r)} className="font-semibold underline-offset-2 hover:underline">{r.name}</button></td>
                  <td className="px-2 py-1.5 font-mono">{r.roll} {r.branch}</td>
                  <td className="px-2 py-1.5">{r.team ? `${r.teamId} · ${r.team}` : r.role}{r.position ? ` · ${r.position}` : ''}</td>
                  <td className={`px-2 py-1.5 ${r.email ? '' : 'font-semibold text-red-600'}`}>{r.email || 'no email'}</td>
                  <td className="px-2 py-1.5 font-mono">{r.certId}</td>
                  <td className="px-2 py-1.5">{r.emailed ? <span className="text-green-700">emailed</span> : r.issued ? <span className="text-amber-600">made</span> : <span className="text-slate-400">not made</span>}</td>
                  <td className="px-2 py-1.5">{r.fileUrl && <a href={r.fileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand-cyan underline">PDF <ExternalLink size={10} /></a>}</td>
                </tr>
              ))}
              {!shown.length && <tr><td colSpan={8} className="px-3 py-8 text-center text-slate-400">Nobody in this category yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {mailPv && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-3" role="dialog" aria-modal="true">
          <div className="max-h-[94vh] w-full max-w-3xl overflow-auto rounded-2xl border-2 border-ink bg-snow p-5 text-ink">
            <div className="flex items-start justify-between gap-3"><div><p className="font-display text-xl font-bold">Check the email before sending</p>
              <p className="mt-1 text-sm text-slate-500">{sel.size ? `${sel.size} selected` : `${mailPv.notYet} of ${mailPv.count} certificates not emailed yet`} · each person gets their own certificate PDF attached. Example to: <b>{mailPv.to}</b></p></div>
              <button onClick={() => setMailPv(null)} className="btn-ghost !p-2" aria-label="Close"><X size={16} /></button></div>
            <div className="mt-3 overflow-hidden rounded-xl border border-black/20"><div className="border-b bg-navy-800 px-3 py-2 text-xs"><b>Subject:</b> {mailPv.subject}</div><iframe title="Email preview" srcDoc={frame(mailPv.html)} className="h-[420px] w-full bg-snow" sandbox="" /></div>
            <div className="mt-4 flex justify-end gap-2"><button onClick={() => setMailPv(null)} className="btn-ghost !py-2">Cancel</button><button onClick={sendMail} className="btn-primary !py-2"><Mail size={14} /> Looks good — send</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Principal / Director: name, designation and signature image (kept private in Drive, shown only here and on certificates). */
function SignerCard({ s, call, onDone }: { s: Signer; call: Call; onDone: () => void }) {
  const [name, setName] = useState(s.name); const [title, setTitle] = useState(s.title); const [busy, setBusy] = useState(false);
  const save = async (file?: File | null, remove?: boolean) => {
    setBusy(true);
    const body: Record<string, unknown> = { action: 'certSigner', key: s.key, name, title };
    if (file) { if (file.size > 1048576) { alert('The signature image must be under 1 MB.'); setBusy(false); return; } body.image = await fileToBase64(file); body.mime = file.type; }
    if (remove) body.removeImage = true;
    if (await call(body)) onDone(); setBusy(false);
  };
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Signing authority · {s.key === 'principal' ? 'Principal' : 'Director'}</p>
      <div className="mt-2 grid grid-cols-[1fr_160px] gap-3">
        <div className="space-y-2">
          <input className={inp} placeholder="Name (e.g. Dr. ...)" value={name} onChange={(e) => setName(e.target.value)} />
          <input className={inp} placeholder="Designation" value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <button onClick={() => save()} disabled={busy} className="btn-primary !px-3 !py-1.5 text-xs"><Save size={12} /> Save</button>
            <label className="btn-ghost cursor-pointer !px-3 !py-1.5 text-xs"><Upload size={12} /> {s.image ? 'Replace signature' : 'Upload signature'}<input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => save(e.target.files?.[0])} /></label>
            {s.image && <button onClick={() => { if (confirm('Remove the signature image?')) save(null, true); }} className="btn-ghost !px-3 !py-1.5 text-xs"><Trash2 size={12} /></button>}
          </div>
        </div>
        <div className="grid place-items-center rounded-xl border border-dashed border-white/20 p-2" style={{ background: '#ffffff' }}>{s.image ? <img src={s.image} alt={`Signature of the ${s.title}`} className="max-h-24 w-auto" /> : <span className="text-center text-[11px] text-slate-500"><Eye size={14} className="mx-auto" /> No signature yet. Use a PNG with a transparent or white background.</span>}</div>
      </div>
    </div>
  );
}
