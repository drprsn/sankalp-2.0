import { CheckCircle2, Eye, Loader2, Pencil, RotateCcw, Save, Search, Send, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ScoreMail } from './ScoreMail';

type Call = <T = Record<string, unknown>>(body: Record<string, unknown>) => Promise<(T & { ok: boolean }) | null>;
type SaveKey = (key: string, value: unknown) => Promise<boolean>;
export type Tpl = { key: string; label: string; defaultSubject: string; defaultBody: string; subject: string; body: string };
const frame = (h: string) => '<!doctype html><html><head><meta name="color-scheme" content="light"><style>html,body{background:#fff;color:#0B1530;margin:0;padding:12px}</style></head><body>' + h + '</body></html>';
type Recipient = { teamId: string; team: string; leader: string; email: string; members: number; emailed: boolean };
type Preview = { teamId: string; team?: string; to?: string; subject: string; html: string; recipients: { teams: number; notYetEmailed: number } | null; list?: Recipient[] };

const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const box = 'rounded-2xl border border-white/10 bg-white/[0.03] p-5';
const VAR_HELP: Record<string, string> = {
  teamId: 'Team ID', teamName: 'Team name', leaderName: 'Leader name', problemId: 'Screening problem ID', problemTitle: 'Problem title', mentor: 'Round 1 mentor',
  fee: 'Fee per member', teamFee: 'Fee for the whole team', payBy: 'Payment last date', paymentLink: 'Payment link (Settings)', whatsapp: 'WhatsApp link · shortlisted',
  waitlistWhatsapp: 'WhatsApp link · waitlisted', resultsDate: 'Result date', website: 'Website link', teamDetails: 'Team name + ID box', members: 'Member table', dashboardAccess: 'Dashboard code box',
  payQr: 'Amount box + link to pay on the website (no QR image in emails)', scoreLine: 'Round 1 marks (only if you tick “include marks”)', idList: 'Students whose ID card must be uploaded again', upiId: 'UPI ID',
  studentName: 'Student name (consent emails)', roll: 'Roll number (consent emails)', consentLink: 'Website link for the consent form', consentDue: 'Last date for the consent form',
  amount: 'Amount', memberCount: 'Number of members', transactionId: 'Transaction ID', receiptNo: 'Receipt number', paidAt: 'Paid on', receipt: 'Receipt table', adminNote: 'Note from the organisers',
};

/** Loads all templates once; returns them with a saver. Saved text is kept in Config → emailTemplates (never public). */
export function useTemplates(call: Call, saveKey: SaveKey) {
  const [list, setList] = useState<Tpl[] | null>(null); const [vars, setVars] = useState<string[]>([]);
  const load = async () => { const r = await call<{ templates: Tpl[]; vars: string[] }>({ action: 'emailTemplates' }); if (r) { setList(r.templates); setVars(r.vars); } };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async (key: string, subject: string, body: string) => {
    if (!list) return false;
    const next = list.map((t) => (t.key === key ? { ...t, subject, body } : t));
    const value: Record<string, { subject: string; body: string }> = {};
    next.forEach((t) => { if ((t.subject && t.subject !== t.defaultSubject) || (t.body && t.body !== t.defaultBody)) value[t.key] = { subject: t.subject || t.defaultSubject, body: t.body || t.defaultBody }; });
    const ok = await saveKey('emailTemplates', value);
    if (ok) setList(next);
    return ok;
  };
  return { list, vars, save, reload: load };
}

/** Subject + body editor with placeholders and a live preview for a real team. */
export function TemplateEditor({ t, vars, call, save, compact }: { t: Tpl; vars: string[]; call: Call; save: (k: string, s: string, b: string) => Promise<boolean>; compact?: boolean }) {
  const [subject, setSubject] = useState(t.subject || t.defaultSubject); const [body, setBody] = useState(t.body || t.defaultBody);
  const [teamId, setTeamId] = useState(''); const [pv, setPv] = useState<Preview | null>(null); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  useEffect(() => { setSubject(t.subject || t.defaultSubject); setBody(t.body || t.defaultBody); setPv(null); setMsg(''); }, [t.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const preview = async () => { setBusy(true); const r = await call<Preview>({ action: 'emailPreview', key: t.key, teamId: teamId.trim().toUpperCase(), subject, body }); if (r) setPv(r); setBusy(false); };
  useEffect(() => { preview(); }, [t.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const changed = subject !== (t.subject || t.defaultSubject) || body !== (t.body || t.defaultBody);
  const doSave = async () => { setBusy(true); const ok = await save(t.key, subject, body); setMsg(ok ? 'Saved. New emails will use this text.' : ''); setBusy(false); };
  const reset = () => { if (confirm('Put back the original text for this email? (Click Save to keep it.)')) { setSubject(t.defaultSubject); setBody(t.defaultBody); } };
  const add = (v: string) => setBody((b) => b + (b.endsWith('\n') || !b ? '' : ' ') + '{' + v + '}');
  return (
    <div className={`grid gap-4 ${compact ? '' : 'lg:grid-cols-2'}`}>
      <div className="space-y-3">
        <label className="block text-xs text-slate-400">Subject<input className={inp + ' mt-1'} value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
        <label className="block text-xs text-slate-400">Message
          <textarea className={inp + ' mt-1 min-h-[260px] font-mono text-[13px] leading-relaxed'} value={body} onChange={(e) => setBody(e.target.value)} />
        </label>
        <p className="text-xs text-slate-500">Empty line = new paragraph · <b>**bold**</b> · lines starting “- ” = bullets · “1. ” = numbered. Click a placeholder to add it; it is filled for each team.</p>
        <div className="flex flex-wrap gap-1.5">
          {vars.map((v) => <button key={v} type="button" title={VAR_HELP[v] || v} onClick={() => add(v)} className="rounded-full border border-white/15 px-2 py-0.5 font-mono text-[11px] text-slate-300 hover:border-brand-cyan/60">{'{' + v + '}'}</button>)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={doSave} disabled={busy || !changed} className="btn-primary !py-2 disabled:opacity-40"><Save size={14} /> Save</button>
          <button onClick={reset} className="btn-ghost !py-2"><RotateCcw size={14} /> Original text</button>
          {msg && <span className="text-sm text-brand-lime">{msg}</span>}
          {changed && !msg && <span className="text-xs text-amber-300">Not saved yet</span>}
        </div>
      </div>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <input className={inp + ' !w-44'} placeholder="Team ID (optional)" value={teamId} onChange={(e) => setTeamId(e.target.value)} />
          <button onClick={preview} className="btn-ghost !py-2"><Eye size={14} /> {busy ? 'Loading…' : 'Preview'}</button>
          {pv && <span className="text-xs text-slate-400">Showing team {pv.teamId}{pv.recipients ? ` · ${pv.recipients.notYetEmailed} of ${pv.recipients.teams} teams not yet emailed` : ''}</span>}
        </div>
        {pv ? (
          <div className="overflow-hidden rounded-xl border border-white/10 bg-white">
            <div className="border-b bg-slate-50 px-3 py-2 text-xs text-slate-600"><b>Subject:</b> {pv.subject}</div>
            <iframe title="Email preview" srcDoc={frame(pv.html)} className="h-[460px] w-full bg-white" sandbox="" />
          </div>
        ) : <p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading preview…</p>}
        <p className="text-xs text-slate-500">Preview only — nothing is sent to teams. The dashboard code in the preview is a sample (123456); each team gets its own code.</p>
        <TestSend call={call} emailKey={t.key} teamId={pv?.teamId ?? teamId} />
      </div>
    </div>
  );
}

/** Admin → Emails: edit every automatic email. */
export function EmailsTab({ call, saveKey }: { call: Call; saveKey: SaveKey }) {
  const { list, vars, save } = useTemplates(call, saveKey); const [key, setKey] = useState('shortlisted');
  if (!list) return <p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading emails…</p>;
  const t = list.find((x) => x.key === key) || list[0];
  return (
    <div className={box}>
      <h3 className="font-display text-xl font-bold">Automatic emails</h3>
      <p className="mt-1 text-sm text-slate-400">Change the words of each email here. Only the admin can see or change these. Emails already sent are not affected.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {list.map((x) => (
          <button key={x.key} onClick={() => setKey(x.key)} className={`rounded-full border px-3 py-1.5 text-xs ${x.key === t.key ? 'border-brand-cyan bg-brand-cyan/10 text-white' : 'border-white/15 text-slate-300'}`}>
            {x.label}{x.subject || x.body ? ' · edited' : ''}
          </button>
        ))}
      </div>
      <div className="mt-5"><TemplateEditor t={t} vars={vars} call={call} save={save} /></div>
      <SendNow call={call} saveKey={saveKey} list={list} />
      <ScoreMail call={call} />
    </div>
  );
}

type RegLite = { id: string; name: string; status: string; paid: boolean; batch: string; email: string; emailed: string };
/** Send any email now — to one team, a few picked teams, or a whole group. Always opens the preview first. */
function SendNow({ call, saveKey, list }: { call: Call; saveKey: SaveKey; list: Tpl[] }) {
  const [key, setKey] = useState('shortlisted'); const [rows, setRows] = useState<RegLite[]>([]); const [group, setGroup] = useState('all');
  const [pick, setPick] = useState<Record<string, boolean>>({}); const [q, setQ] = useState(''); const [open, setOpen] = useState(false); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const [batch, setBatch] = useState(''); const [toAll, setToAll] = useState(false);
  useEffect(() => {
    call<{ rows: Record<string, unknown>[] }>({ action: 'listRegs' }).then((r) => r && setRows(r.rows.filter((x) => String(x['Team ID'] ?? '').trim()).map((x) => ({
      id: String(x['Team ID']), name: String(x['Team name'] || ''), status: String(x['Status'] || 'Submitted'), paid: /^(yes|true|paid)$/i.test(String(x['Fee paid'] ?? '')),
      batch: String(x['M1 Batch'] || x['M1 Year'] || ''), email: String(x['M1 Email'] || ''), emailed: String(x['Emailed'] || ''),
    }))));
  }, [call]);
  const groups: Record<string, (r: RegLite) => boolean> = {
    all: () => true, Shortlisted: (r) => r.status === 'Shortlisted', paid: (r) => r.status === 'Shortlisted' && r.paid, unpaid: (r) => r.status === 'Shortlisted' && !r.paid,
    Waitlisted: (r) => r.status === 'Waitlisted', 'Not shortlisted': (r) => r.status === 'Not shortlisted', Submitted: (r) => r.status === 'Submitted',
    noResult: (r) => ['Shortlisted', 'Waitlisted', 'Not shortlisted'].includes(r.status) && !r.emailed.includes(r.status + ' ✓') && !r.emailed.includes(({ Shortlisted: 'shortlisted', Waitlisted: 'waitlisted', 'Not shortlisted': 'notShortlisted' } as Record<string, string>)[r.status] + ' (sent by admin)'),
  };
  const batches = [...new Set(rows.map((r) => r.batch).filter(Boolean))].sort();
  const shown = rows.filter(groups[group] || groups.all).filter((r) => (!batch || r.batch === batch) && (!q || (r.id + ' ' + r.name + ' ' + r.email).toLowerCase().includes(q.toLowerCase())));
  const chosen = rows.filter((r) => pick[r.id]).map((r) => r.id);
  const setAll = (v: boolean) => setPick((p) => { const n = { ...p }; shown.forEach((r) => { n[r.id] = v; }); return n; });
  const done = async (send: boolean) => {
    setOpen(false); if (!send) return; setBusy(true); setMsg('');
    const r = await call<{ sent: number; failed: number; notChecked?: number }>({ action: 'sendAny', key, teamIds: chosen, toAll });
    setBusy(false); if (r) { setMsg(`Sent ${r.sent}${r.failed ? ` · ${r.failed} not sent` : ''}${r.notChecked ? ` · ${r.notChecked} skipped (payment not cross-checked by you)` : ''}.`); setPick({}); }
  };
  return (
    <div className="mt-8 border-t border-black/10 pt-6">
      <h4 className="flex items-center gap-2 font-display text-lg font-bold"><Send size={16} /> Send an email now</h4>
      <p className="mt-1 text-sm text-slate-500">Pick the email, then one team, a few teams or a whole group. You always see the exact email and the list of teams before anything is sent. The WhatsApp link email goes only to paid teams whose payment you cross-checked.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <select value={key} onChange={(e) => setKey(e.target.value)} className={inp}>{list.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select>
        <select value={group} onChange={(e) => setGroup(e.target.value)} className={inp}>
          <option value="all">All teams</option><option value="Shortlisted">Shortlisted</option><option value="paid">Shortlisted · paid</option><option value="unpaid">Shortlisted · not paid</option>
          <option value="Waitlisted">Waitlisted</option><option value="Not shortlisted">Not shortlisted</option><option value="Submitted">Submitted (no result yet)</option>
          <option value="noResult">Result email not sent yet</option>
        </select>
        <div className="relative"><Search size={14} className="absolute left-3 top-3 text-slate-500" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Team ID or name" className={inp + ' pl-8'} /></div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
        <select value={batch} onChange={(e) => setBatch(e.target.value)} className={inp + ' !w-auto !py-1.5'} aria-label="Batch of the team leader"><option value="">All batches</option>{batches.map((b) => <option key={b} value={b}>Batch {b}</option>)}</select>
        <label className="flex items-center gap-2"><input type="checkbox" checked={toAll} onChange={(e) => setToAll(e.target.checked)} /> Send to <b>every member</b> of the team, not only the leader (use when a leader’s email is wrong)</label>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
        <button onClick={() => setAll(true)} className="underline">Select all shown ({shown.length})</button><button onClick={() => setAll(false)} className="underline">Clear shown</button>
        <span>Selected: <b>{chosen.length}</b></span>
      </div>
      <div className="mt-2 max-h-64 overflow-auto rounded-lg border border-black/10">
        {shown.map((r) => (
          <label key={r.id} className="flex cursor-pointer items-center gap-3 border-b border-black/5 px-3 py-1.5 text-sm last:border-0">
            <input type="checkbox" checked={!!pick[r.id]} onChange={(e) => setPick((p) => ({ ...p, [r.id]: e.target.checked }))} />
            <span className="font-mono text-xs">{r.id}</span><span className="flex-1">{r.name}<span className="ml-2 text-xs text-slate-500">{r.email}{r.batch ? ` · ${r.batch}` : ''}</span></span><span className="text-xs text-slate-500">{r.status}{r.status === 'Shortlisted' ? (r.paid ? ' · paid' : ' · not paid') : ''}</span>
          </label>
        ))}
        {!shown.length && <p className="p-3 text-sm text-slate-500">No teams in this group.</p>}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button disabled={!chosen.length || busy} onClick={() => setOpen(true)} className="btn-primary !py-2 disabled:opacity-40">
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Eye size={14} />} Preview and send to {chosen.length} team{chosen.length === 1 ? '' : 's'}
        </button>
        {msg && <span className="text-sm text-green-700">{msg}</span>}
      </div>
      {open && <SendPreviewModal call={call} saveKey={saveKey} items={[{ key, count: chosen.length, teamIds: chosen }]} onClose={done} fresh extra={toAll ? { toAll: true } : undefined} note={toAll ? 'Sent to every member of each team (not only the leader).' : undefined} />}
    </div>
  );
}

/**
 * Shown before any result email goes out: for each email type, the list of every team that will receive it
 * (Team ID, team name, leader, email) and the exact email for the selected team. Edit text, then send.
 */
export function SendPreviewModal({ call, saveKey, items, note, onClose, fresh, extra }: { call: Call; saveKey: SaveKey; items: { key: string; count: number; teamIds?: string[] }[]; note?: string; onClose: (send: boolean) => void; fresh?: boolean; extra?: Record<string, unknown> }) {
  const { list, vars, save } = useTemplates(call, saveKey);
  const [idx, setIdx] = useState(0); const [edit, setEdit] = useState(false); const [pv, setPv] = useState<Preview | null>(null);
  const [who, setWho] = useState(''); const [rec, setRec] = useState<Record<string, Recipient[]>>({}); const [q, setQ] = useState('');
  const cur = items[idx]; const t = list?.find((x) => x.key === cur?.key);
  useEffect(() => {
    if (!cur || edit) return; setPv(null);
    call<Preview>({ ...(extra ?? {}), action: 'emailPreview', key: cur.key, teamId: who || cur.teamIds?.[0] || '', withList: !rec[cur.key], teamIds: cur.teamIds }).then((r) => {
      if (!r) return; setPv(r); if (r.list) setRec((x) => ({ ...x, [cur.key]: r.list! }));
    });
  }, [idx, edit, list, who]); // eslint-disable-line react-hooks/exhaustive-deps
  const people = rec[cur?.key ?? ''] ?? null;
  const shown = (people ?? []).filter((p) => !q || `${p.teamId} ${p.team} ${p.leader} ${p.email}`.toLowerCase().includes(q.toLowerCase()));
  const willGet = (people ?? []).filter((p) => fresh || !p.emailed).length;
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-3" role="dialog" aria-modal="true">
      <div className="max-h-[94vh] w-full max-w-6xl overflow-auto rounded-2xl border border-white/15 bg-navy-900 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold">Check the emails before sending</h3>
            <p className="mt-1 text-sm text-slate-400">{note || 'This is exactly what the team leaders will receive.'} Click a team on the left to see its own email. Click “Edit text” to change the words.</p>
          </div>
          <button onClick={() => onClose(false)} className="btn-ghost !p-2" aria-label="Close"><X size={16} /></button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {items.map((it, i) => (
            <button key={it.key} onClick={() => { setIdx(i); setEdit(false); setWho(''); setQ(''); }} className={`rounded-full border px-3 py-1.5 text-xs ${i === idx ? 'border-brand-cyan bg-brand-cyan/10 text-white' : 'border-white/15 text-slate-300'}`}>
              {list?.find((x) => x.key === it.key)?.label.replace(/ \(.*\)$/, '') || it.key} · {it.count} team{it.count === 1 ? '' : 's'}
            </button>
          ))}
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-[320px_1fr]">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{people ? `Sent to ${willGet} team leader${willGet === 1 ? '' : 's'}` : 'Recipients'}</p>
            {people && people.length > 6 && <label className="mt-2 flex items-center gap-2"><Search size={13} className="text-slate-500" /><input className={inp + ' !py-1.5 text-xs'} placeholder="Find a team…" value={q} onChange={(e) => setQ(e.target.value)} /></label>}
            <ul className="mt-2 max-h-[420px] space-y-1 overflow-auto pr-1">
              {!people ? <li className="flex items-center gap-2 text-xs text-slate-400"><Loader2 size={12} className="animate-spin" /> Loading…</li>
                : !people.length ? <li className="text-xs text-slate-400">No team has this status yet.</li>
                : shown.map((p) => (
                  <li key={p.teamId}>
                    <button onClick={() => { setEdit(false); setWho(p.teamId); }} className={`w-full rounded-lg border px-2.5 py-2 text-left text-xs ${pv?.teamId === p.teamId ? 'border-brand-cyan bg-brand-cyan/10' : 'border-transparent hover:border-white/15'}`}>
                      <span className="font-mono text-[11px] text-slate-400">{p.teamId}</span> <b className="text-white">{p.team}</b>
                      <span className="block text-slate-400">{p.leader} · {p.email || 'no email'}</span>
                      {!fresh && p.emailed && <span className="mt-0.5 block text-[11px] text-amber-300">Already emailed — will be skipped</span>}
                    </button>
                  </li>
                ))}
            </ul>
          </div>
          <div>
            {!list || !t ? <p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading…</p>
              : edit ? <TemplateEditor t={t} vars={vars} call={call} save={save} compact />
              : pv ? (
                <div className="overflow-hidden rounded-xl border border-white/10 bg-white">
                  <div className="space-y-0.5 border-b bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    <div><b>To:</b> {pv.to || '—'} <span className="ml-1 text-slate-400">({pv.teamId}{pv.team ? ' · ' + pv.team : ''})</span></div>
                    <div><b>Subject:</b> {pv.subject}</div>
                  </div>
                  <iframe title="Email preview" srcDoc={frame(pv.html)} className="h-[440px] w-full bg-white" sandbox="" />
                </div>
              ) : <p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading preview…</p>}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button onClick={() => setEdit((e) => !e)} className="btn-ghost !py-2">{edit ? <><Eye size={14} /> Back to preview</> : <><Pencil size={14} /> Edit text</>}</button>
          {cur && <TestSend call={call} emailKey={cur.key} teamId={pv?.teamId ?? cur.teamIds?.[0] ?? ''} extra={extra} />}
          <span className="flex-1" />
          <button onClick={() => onClose(false)} className="btn-ghost !py-2">Cancel</button>
          <button onClick={() => onClose(true)} disabled={!!people && !willGet && !fresh} className="btn-primary !py-2 disabled:opacity-40"><Send size={14} /> Looks good — send</button>
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500"><CheckCircle2 size={12} /> Save your edits before sending. Teams already emailed are skipped. The dashboard code shown is a sample; each team gets its own.</p>
      </div>
    </div>
  );
}

/** Sends one email, exactly as the team will get it (marked TEST), to any address the admin types. Nothing is recorded. */
export function TestSend({ call, emailKey, teamId, extra }: { call: Call; emailKey: string; teamId: string; extra?: Record<string, unknown> }) {
  const [to, setTo] = useState(() => localStorage.getItem('sankalp2-test-mail') ?? ''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true); setMsg(''); localStorage.setItem('sankalp2-test-mail', to);
    const r = await call<{ sentTo: string[]; teamId: string }>({ ...(extra ?? {}), action: 'emailTest', key: emailKey, teamId, to });
    if (r) setMsg(`Test sent to ${r.sentTo.join(', ')} (filled with ${r.teamId}).`); setBusy(false);
  };
  return (
    <span className="flex flex-wrap items-center gap-2">
      <input className={inp + ' !w-56 !py-1.5 text-xs'} type="email" placeholder="Send a test to (your email)" value={to} onChange={(e) => setTo(e.target.value)} />
      <button onClick={go} disabled={busy || !/@/.test(to)} className="btn-ghost !py-1.5 text-xs disabled:opacity-40">{busy ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />} Send test</button>
      {msg && <span className="text-xs text-brand-lime">{msg}</span>}
    </span>
  );
}
