import { CheckCircle2, Eye, Loader2, Pencil, RotateCcw, Save, Send, X } from 'lucide-react';
import { useEffect, useState } from 'react';

type Call = <T = Record<string, unknown>>(body: Record<string, unknown>) => Promise<(T & { ok: boolean }) | null>;
type SaveKey = (key: string, value: unknown) => Promise<boolean>;
export type Tpl = { key: string; label: string; defaultSubject: string; defaultBody: string; subject: string; body: string };
const frame = (h: string) => '<!doctype html><html><head><meta name="color-scheme" content="light"><style>html,body{background:#fff;color:#0B1530;margin:0;padding:12px}</style></head><body>' + h + '</body></html>';
type Preview = { teamId: string; subject: string; html: string; recipients: { teams: number; notYetEmailed: number } | null };

const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const box = 'rounded-2xl border border-white/10 bg-white/[0.03] p-5';
const VAR_HELP: Record<string, string> = {
  teamId: 'Team ID', teamName: 'Team name', leaderName: 'Leader name', problemId: 'Screening problem ID', problemTitle: 'Problem title', mentor: 'Round 1 mentor',
  fee: 'Fee per member', teamFee: 'Fee for the whole team', payBy: 'Payment last date', paymentLink: 'Payment link (Settings)', whatsapp: 'WhatsApp link · shortlisted',
  waitlistWhatsapp: 'WhatsApp link · waitlisted', resultsDate: 'Result date', website: 'Website link', teamDetails: 'Team name + ID box', members: 'Member table', dashboardAccess: 'Dashboard code box',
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
        <p className="text-xs text-slate-500">Preview only — nothing is sent. The dashboard code in the preview is a sample (123456); each team gets its own code.</p>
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
    </div>
  );
}

/** Shown before any result email goes out: one preview per email type, with Edit. Resolves true to send. */
export function SendPreviewModal({ call, saveKey, items, note, onClose, fresh }: { call: Call; saveKey: SaveKey; items: { key: string; count: number }[]; note?: string; onClose: (send: boolean) => void; fresh?: boolean }) {
  const { list, vars, save } = useTemplates(call, saveKey);
  const [idx, setIdx] = useState(0); const [edit, setEdit] = useState(false); const [pv, setPv] = useState<Preview | null>(null);
  const cur = items[idx]; const t = list?.find((x) => x.key === cur?.key);
  useEffect(() => { if (!cur || edit) return; setPv(null); call<Preview>({ action: 'emailPreview', key: cur.key }).then((r) => r && setPv(r)); }, [idx, edit, list]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-3" role="dialog" aria-modal="true">
      <div className="max-h-[94vh] w-full max-w-5xl overflow-auto rounded-2xl border border-white/15 bg-navy-900 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold">Check the emails before sending</h3>
            <p className="mt-1 text-sm text-slate-400">{note || 'This is exactly what the team leaders will receive (shown for one team).'} Click “Edit text” to change the words.</p>
          </div>
          <button onClick={() => onClose(false)} className="btn-ghost !p-2" aria-label="Close"><X size={16} /></button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {items.map((it, i) => (
            <button key={it.key} onClick={() => { setIdx(i); setEdit(false); }} className={`rounded-full border px-3 py-1.5 text-xs ${i === idx ? 'border-brand-cyan bg-brand-cyan/10 text-white' : 'border-white/15 text-slate-300'}`}>
              {list?.find((x) => x.key === it.key)?.label.replace(/ \(.*\)$/, '') || it.key} · {it.count} team{it.count === 1 ? '' : 's'}
            </button>
          ))}
        </div>
        <div className="mt-4">
          {!list || !t ? <p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading…</p>
            : edit ? <TemplateEditor t={t} vars={vars} call={call} save={save} />
            : pv ? (
              <div className="overflow-hidden rounded-xl border border-white/10 bg-white">
                <div className="border-b bg-slate-50 px-3 py-2 text-xs text-slate-600"><b>Subject:</b> {pv.subject} <span className="ml-2 text-slate-400">(sample team {pv.teamId})</span>
                  {pv.recipients && !fresh && <span className={`ml-2 font-semibold ${pv.recipients.notYetEmailed ? 'text-emerald-700' : 'text-red-600'}`}>{pv.recipients.notYetEmailed ? `Will be sent to ${pv.recipients.notYetEmailed} team leader${pv.recipients.notYetEmailed === 1 ? '' : 's'}` : 'All these teams were already emailed — nothing new will be sent'}</span>}</div>
                <iframe title="Email preview" srcDoc={frame(pv.html)} className="h-[440px] w-full bg-white" sandbox="" />
              </div>
            ) : <p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading preview…</p>}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button onClick={() => setEdit((e) => !e)} className="btn-ghost !py-2">{edit ? <><Eye size={14} /> Back to preview</> : <><Pencil size={14} /> Edit text</>}</button>
          <span className="flex-1" />
          <button onClick={() => onClose(false)} className="btn-ghost !py-2">Cancel</button>
          <button onClick={() => onClose(true)} className="btn-primary !py-2"><Send size={14} /> Looks good — send</button>
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500"><CheckCircle2 size={12} /> Save your edits before sending. Teams already emailed are skipped.</p>
      </div>
    </div>
  );
}
