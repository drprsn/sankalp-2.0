import { CheckCircle2, Eye, Loader2, RotateCcw, Save, Search, Send, X } from 'lucide-react';
import { useEffect, useState } from 'react';

type Call = <T = Record<string, unknown>>(body: Record<string, unknown>) => Promise<(T & { ok: boolean }) | null>;
type Show = { total: boolean; criteria: boolean; comments: boolean; rank: boolean; result: boolean };
type RoundCfg = { key: 'round1' | 'round2'; subject: string; intro: string; closing: string; show: Show; defaults: { subject: string; intro: string; closing: string; show: Show } };
type Row = { teamId: string; team: string; status: string; leader: string; email: string; members: number; emailed: boolean };
type Pv = { ok: boolean; list: Row[]; quotaLeft: number; preview: { teamId: string; team: string; to: string; subject: string; html: string } | null };

const inp = 'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-brand-cyan/70 focus:outline-none';
const frame = (h: string) => '<!doctype html><html><head><meta name="color-scheme" content="light"><style>html,body{background:#fff;color:#0B1530;margin:0;padding:12px}</style></head><body>' + h + '</body></html>';
const ROUND_LABEL = { round1: 'Round 1 · online screening', round2: 'Round 2 · 24-hour hackathon (2A + 2B + 2C)' };
const SHOW_LABEL: Record<keyof Show, string> = { total: 'Total marks', criteria: 'Criteria-wise marks', comments: 'Judges’ remarks', rank: 'Position among all teams', result: 'Round 1 result (shortlisted, waitlisted…)' };
const BATCH = 25;

/** Admin → Emails: send each team its marks, criteria and the judges' remarks, for Round 1 or Round 2, when the admin wants. */
export function ScoreMail({ call }: { call: Call }) {
  const [cfgs, setCfgs] = useState<RoundCfg[] | null>(null); const [round, setRound] = useState<'round1' | 'round2'>('round1');
  const [open, setOpen] = useState(false); const [msg, setMsg] = useState('');
  const load = () => call<{ rounds: RoundCfg[] }>({ action: 'scoreMailGet' }).then((r) => r && setCfgs(r.rounds));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = cfgs?.find((c) => c.key === round);
  const patch = (p: Partial<RoundCfg>) => setCfgs((l) => l && l.map((c) => (c.key === round ? { ...c, ...p } : c)));
  const save = async () => { if (!cur) return; setMsg('Saving…'); const r = await call({ action: 'scoreMailSave', round, subject: cur.subject, intro: cur.intro, closing: cur.closing, show: cur.show }); setMsg(r ? 'Saved.' : ''); };
  return (
    <div className="mt-8 rounded-2xl border border-brand-yellow/30 bg-brand-yellow/[0.04] p-5">
      <h3 className="font-display text-xl font-bold">Send marks to teams</h3>
      <p className="mt-1 text-sm text-slate-400">For transparency: each team gets one email, to every member, with the marks and remarks you choose below. Judges’ names are never shown. Nothing is sent until you check the emails and press send.</p>
      {!cur ? <p className="mt-3 flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading…</p> : (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            {(['round1', 'round2'] as const).map((k) => (
              <button key={k} onClick={() => { setRound(k); setMsg(''); }} className={`rounded-full border px-3 py-1.5 text-xs ${k === round ? 'border-brand-cyan bg-brand-cyan/10 text-white' : 'border-white/15 text-slate-300'}`}>{ROUND_LABEL[k]}</button>
            ))}
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="space-y-3">
              <label className="block text-xs text-slate-400">Subject<input className={inp + ' mt-1'} value={cur.subject} onChange={(e) => patch({ subject: e.target.value })} /></label>
              <label className="block text-xs text-slate-400">Opening text<textarea rows={7} className={inp + ' mt-1'} value={cur.intro} onChange={(e) => patch({ intro: e.target.value })} /></label>
              <label className="block text-xs text-slate-400">Closing text<textarea rows={4} className={inp + ' mt-1'} value={cur.closing} onChange={(e) => patch({ closing: e.target.value })} /></label>
              <p className="text-[11px] text-slate-500">You can use {'{teamName}'}, {'{teamId}'} and {'{leaderName}'}. An empty line starts a new paragraph; **text** is bold.</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">What goes in the email</p>
              <div className="mt-2 space-y-2">
                {(Object.keys(SHOW_LABEL) as (keyof Show)[]).filter((k) => !(k === 'result' && round === 'round2')).map((k) => (
                  <label key={k} className="flex items-center gap-2 text-sm text-slate-200">
                    <input type="checkbox" checked={!!cur.show[k]} onChange={(e) => patch({ show: { ...cur.show, [k]: e.target.checked } })} /> <span>{SHOW_LABEL[k]}</span>
                  </label>
                ))}
              </div>
              {round === 'round2' && <p className="mt-3 text-xs text-slate-400">Round 2 shows each review that has marks (2A Concept Review, 2B Build Review, 2C Grand Finale) and the Round 2 total.</p>}
              <div className="mt-5 flex flex-wrap gap-2">
                <button onClick={save} className="btn-ghost !py-2"><Save size={14} /> Save text and choices</button>
                <button onClick={() => patch({ subject: cur.defaults.subject, intro: cur.defaults.intro, closing: cur.defaults.closing, show: cur.defaults.show })} className="btn-ghost !py-2"><RotateCcw size={14} /> Default text</button>
                <button onClick={() => setOpen(true)} className="btn-primary !py-2"><Eye size={14} /> Check emails and send…</button>
              </div>
              {msg && <p className="mt-2 text-xs text-slate-400">{msg}</p>}
            </div>
          </div>
        </>
      )}
      {open && cur && <ScoreMailModal call={call} cfg={cur} onClose={() => setOpen(false)} />}
    </div>
  );
}

function ScoreMailModal({ call, cfg, onClose }: { call: Call; cfg: RoundCfg; onClose: () => void }) {
  const [pv, setPv] = useState<Pv | null>(null); const [who, setWho] = useState(''); const [q, setQ] = useState('');
  const [pick, setPick] = useState<'notSent' | 'all' | 'chosen'>('notSent'); const [chosen, setChosen] = useState<string[]>([]);
  const [busy, setBusy] = useState(''); const [done, setDone] = useState<string | null>(null); const [sure, setSure] = useState(false);
  const body = { round: cfg.key, subject: cfg.subject, intro: cfg.intro, closing: cfg.closing, show: cfg.show };
  useEffect(() => { call<Pv>({ action: 'scoreMailPreview', ...body, teamId: who }).then((r) => r && setPv(r)); }, [who]); // eslint-disable-line react-hooks/exhaustive-deps
  const list = pv?.list ?? [];
  const targets = list.filter((r) => (pick === 'chosen' ? chosen.includes(r.teamId) : pick === 'notSent' ? !r.emailed : true));
  const people = targets.reduce((a, r) => a + r.members, 0);
  const shown = list.filter((r) => !q || `${r.teamId} ${r.team} ${r.leader} ${r.status}`.toLowerCase().includes(q.toLowerCase()));
  const send = async () => {
    setSure(false); let sent = 0, failed = 0; const ids = targets.map((r) => r.teamId); let left = [...ids];
    while (left.length) {
      setBusy(`Sending… ${ids.length - left.length} of ${ids.length} teams done`);
      const r = await call<{ sent: number; failed: number; done: string[]; quotaLeft: number }>({ action: 'scoreMailSend', ...body, teamIds: left.slice(0, BATCH), again: pick !== 'notSent' });
      if (!r) break; sent += r.sent; failed += r.failed;
      left = left.filter((x) => !r.done.includes(x));
      if (!r.done.length || r.quotaLeft <= 0) break;
    }
    setBusy(''); setDone(`${sent} team${sent === 1 ? '' : 's'} emailed${failed ? `, ${failed} could not be sent (no email address or daily email limit)` : ''}${left.length ? `. ${left.length} not sent yet — open this again to send the rest` : ''}.`);
    const r2 = await call<Pv>({ action: 'scoreMailPreview', ...body, teamId: who }); if (r2) setPv(r2);
  };
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-3" role="dialog" aria-modal="true">
      <div className="max-h-[94vh] w-full max-w-6xl overflow-auto rounded-2xl border border-white/15 bg-navy-900 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold">Check the marks emails · {ROUND_LABEL[cfg.key]}</h3>
            <p className="mt-1 text-sm text-slate-400">This is exactly what each team will receive. Click a team on the left to see its own email.</p>
          </div>
          <button onClick={onClose} className="btn-ghost !p-2" aria-label="Close"><X size={16} /></button>
        </div>
        {!pv ? <p className="mt-4 flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading…</p> : !list.length ? (
          <p className="mt-4 text-sm text-amber-300">No team has marks for this round yet.</p>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400">Send to:</span>
              {([['notSent', `Teams not emailed yet (${list.filter((r) => !r.emailed).length})`], ['all', `All teams with marks (${list.length})`], ['chosen', `Only teams I tick (${chosen.length})`]] as const).map(([k, l]) => (
                <button key={k} onClick={() => setPick(k)} className={`rounded-full border px-3 py-1.5 ${pick === k ? 'border-brand-cyan bg-brand-cyan/10 text-white' : 'border-white/15 text-slate-300'}`}>{l}</button>
              ))}
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-[320px_1fr]">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <label className="flex items-center gap-2"><Search size={13} className="text-slate-500" /><input className={inp + ' !py-1.5 text-xs'} placeholder="Find a team…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
                <ul className="mt-2 max-h-[420px] space-y-1 overflow-auto pr-1">
                  {shown.map((r) => (
                    <li key={r.teamId} className={`flex items-start gap-2 rounded-lg border px-2 py-1.5 text-xs ${pv.preview?.teamId === r.teamId ? 'border-brand-cyan bg-brand-cyan/10' : 'border-transparent hover:border-white/15'}`}>
                      {pick === 'chosen' && <input type="checkbox" className="mt-1" checked={chosen.includes(r.teamId)} onChange={(e) => setChosen((c) => (e.target.checked ? [...c, r.teamId] : c.filter((x) => x !== r.teamId)))} />}
                      <button onClick={() => setWho(r.teamId)} className="flex-1 text-left">
                        <span className="font-mono text-[11px] text-slate-400">{r.teamId}</span> <b className="text-white">{r.team}</b>
                        <span className="block text-slate-400">{r.members} member{r.members === 1 ? '' : 's'} · {r.status || '—'}</span>
                        {r.emailed && <span className="block text-[11px] text-emerald-300">Marks already emailed</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                {pv.preview ? (
                  <div className="overflow-hidden rounded-xl border border-white/10 bg-white">
                    <div className="space-y-0.5 border-b bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      <div><b>To:</b> {pv.preview.to || '—'} <span className="ml-1 text-slate-400">({pv.preview.teamId} · {pv.preview.team})</span></div>
                      <div><b>Subject:</b> {pv.preview.subject}</div>
                    </div>
                    <iframe title="Email preview" srcDoc={frame(pv.preview.html)} className="h-[460px] w-full bg-white" sandbox="" />
                  </div>
                ) : <p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading preview…</p>}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400">{targets.length} team{targets.length === 1 ? '' : 's'} · {people} student{people === 1 ? '' : 's'} · emails left today: {pv.quotaLeft}</span>
              <span className="flex-1" />
              <button onClick={onClose} className="btn-ghost !py-2">Close</button>
              {!sure ? <button onClick={() => setSure(true)} disabled={!targets.length || !!busy} className="btn-primary !py-2 disabled:opacity-40"><Send size={14} /> Looks good — send</button>
                : <button onClick={send} className="btn-primary !py-2"><Send size={14} /> Yes, send to {targets.length} team{targets.length === 1 ? '' : 's'} now</button>}
            </div>
            {people > pv.quotaLeft && <p className="mt-2 text-xs text-amber-300">The daily email limit is lower than the number of students. The rest can be sent tomorrow with “Teams not emailed yet”.</p>}
            {busy && <p className="mt-2 flex items-center gap-2 text-xs text-slate-300"><Loader2 size={12} className="animate-spin" /> {busy}</p>}
            {done && <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-300"><CheckCircle2 size={12} /> {done}</p>}
          </>
        )}
      </div>
    </div>
  );
}
