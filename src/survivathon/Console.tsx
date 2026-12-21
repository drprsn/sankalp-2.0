import { Brain, CheckCircle2, Keyboard, ListChecks, Eye, Hourglass, Loader2, MonitorPlay, Play, Plus, RefreshCw, Square, XCircle, Zap } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { medal, mmss, phaseOf, roundColor, useServerClock, type Live } from './lib';

type Send = (cmd: string, extra?: Record<string, unknown>) => Promise<boolean>;

/** Game control used by organisers (/survivathon/host) and the admin (Admin → Survivathon). */
export function Console({ load, send, isAdmin }: { load: () => Promise<Live | null>; send: Send; isAdmin: boolean }) {
  const [live, setLive] = useState<Live | null>(null); const [busy, setBusy] = useState(''); const [time, setTime] = useState('');
  const now = useServerClock(live?.now);
  const refresh = useCallback(async () => { const r = await load(); if (r) setLive(r); }, [load]);
  useEffect(() => { refresh(); const id = setInterval(refresh, 3000); return () => clearInterval(id); }, [refresh]);
  const go = async (cmd: string, extra?: Record<string, unknown>) => { setBusy(cmd + (extra?.puzzleId ?? '')); await send(cmd, extra); await refresh(); setBusy(''); };

  if (!live) return <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={14} className="animate-spin" /> Loading the game…</p>;
  const s = live.state; const p = s.puzzle; const ph = phaseOf(p, s.startedAt, s.endsAt, now, s.status);
  const rounds = Array.from(new Set(live.puzzles.map((x) => x.round)));
  const running = !!p && s.status !== 'idle';

  return (
    <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
      <div className="space-y-4">
        <div className="rounded-2xl border-[3px] border-ink bg-snow p-5 shadow-[4px_4px_0_#0B1D30]">
          <div className="flex flex-wrap items-center gap-3">
            <span className={`rounded-full border-2 border-ink px-3 py-1 font-head text-xs font-bold uppercase ${ph.phase === 'answer' || ph.phase === 'memorise' || ph.phase === 'ready' ? 'bg-brand-mint' : running ? 'bg-brand-peach' : 'bg-paper'}`}>
              {!running ? 'No puzzle on screen' : ph.phase === 'ready' ? 'Starting…' : ph.phase === 'memorise' ? 'Memorise phase' : ph.phase === 'answer' ? 'Open for answers' : s.revealed ? 'Answer revealed' : 'Closed'}
            </span>
            {running && (ph.phase === 'answer' || ph.phase === 'memorise' || ph.phase === 'ready') && <span className="flex items-center gap-1 font-head text-2xl font-bold"><Hourglass size={18} /> {mmss(ph.left)}</span>}
            <a href="/survivathon/screen" target="_blank" rel="noreferrer" className="btn-ghost ml-auto !px-3 !py-1.5 text-xs"><MonitorPlay size={13} /> Projector screen ↗</a>
          </div>
          {running && p ? (
            <>
              <p className="mt-3 text-xs font-bold uppercase tracking-wider text-slate-500">{p.round} · Puzzle {s.no}{s.total ? ` / ${s.total}` : ''} · {p.type === 'choice' ? 'Choice' : p.type === 'flash' ? 'Memory' : 'Typed answer'}{p.double ? ' · DOUBLE' : ''}</p>
              <p className="font-display text-2xl font-bold">{p.title}</p>
              <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-slate-500">{p.question}</p>
              {s.answer !== undefined ? <p className="mt-2 rounded-lg bg-brand-mint px-3 py-1.5 text-sm"><b>Answer:</b> {s.answer}{isAdmin && (p as { answer?: string }).answer ? <span className="text-slate-500"> (accepted: {(p as { answer?: string }).answer?.split('|').join(' · ')})</span> : null}</p>
                : <p className="mt-2 text-xs text-slate-500">The answer is shown here after you reveal it.</p>}
              <p className="mt-1 text-xs text-slate-500">Started by {s.by || '—'}</p>
            </>
          ) : <p className="mt-3 text-sm text-slate-500">Pick a puzzle from the list and press <b>Start</b>. Every team sees it at the same moment, after a 4-second countdown.</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <button disabled={!running || ph.phase === 'over' || !!busy} onClick={() => go('close')} className="btn-ghost !px-3 !py-1.5 text-sm disabled:opacity-40"><Square size={14} /> Close now</button>
            <button disabled={!running || s.revealed || !!busy} onClick={() => go('reveal')} className="btn-primary !px-3 !py-1.5 text-sm disabled:opacity-40"><Eye size={14} /> Reveal answer</button>
            <button disabled={!running || !!busy} onClick={() => go('extend', { sec: 30 })} className="btn-ghost !px-3 !py-1.5 text-sm disabled:opacity-40"><Plus size={14} /> 30 s</button>
            <button disabled={!running || !!busy} onClick={() => go('idle')} className="btn-ghost !px-3 !py-1.5 text-sm disabled:opacity-40"><XCircle size={14} /> Clear screen</button>
            {busy && <Loader2 size={16} className="mt-2 animate-spin" />}
          </div>
        </div>

        <div className="rounded-2xl border-[3px] border-ink bg-snow p-5">
          <p className="flex items-center gap-2 font-display text-lg font-bold"><CheckCircle2 size={18} /> Solved this puzzle ({live.solvers?.length ?? 0})</p>
          {!live.solvers?.length && <p className="mt-2 text-sm text-slate-500">Nobody yet.</p>}
          <ol className="mt-2 max-h-72 space-y-1 overflow-y-auto">
            {(live.solvers ?? []).map((x) => <li key={x.teamId} className="flex items-center gap-3 rounded-lg bg-paper px-3 py-1.5 text-sm"><span className="w-8 text-center">{medal(x.rank)}</span><span className="font-semibold">{x.team}</span><span className="font-mono text-xs text-slate-500">{x.teamId}</span><span className="ml-auto font-head">{x.secs}s · +{x.points}{x.hint ? ' 💡' : ''}</span></li>)}
          </ol>
        </div>

        <div className="rounded-2xl border-[3px] border-ink bg-snow p-5">
          <p className="font-display text-lg font-bold">Leaderboard (top 15)</p>
          <ol className="mt-2 space-y-1">
            {live.board.map((r) => <li key={r.teamId} className="flex items-center gap-3 text-sm"><span className="w-8 text-center">{medal(r.rank)}</span><span className="flex-1 font-semibold">{r.team}</span><span className="text-xs text-slate-500">{r.solved} solved · {r.firsts} first</span><span className="w-14 text-right font-head font-bold">{r.points}</span></li>)}
            {!live.board.length && <li className="text-sm text-slate-500">No points yet.</li>}
          </ol>
        </div>
      </div>

      <div className="rounded-2xl border-[3px] border-ink bg-snow p-5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-display text-lg font-bold">Puzzles</p>
          <label className="ml-auto flex items-center gap-2 text-xs">Time for the next start
            <input value={time} onChange={(e) => setTime(e.target.value.replace(/\D/g, ''))} placeholder="own" className="w-16 rounded-lg border-2 border-ink/30 bg-snow px-2 py-1 text-center text-sm" /> sec</label>
          <button onClick={refresh} className="grid h-8 w-8 place-items-center rounded-full border-2 border-ink bg-snow" title="Refresh"><RefreshCw size={14} /></button>
        </div>
        {!live.puzzles.length && <p className="mt-3 text-sm text-slate-500">No puzzles yet. {isAdmin ? 'Add them in the Puzzles section.' : 'The admin adds them.'}</p>}
        <div className="mt-3 max-h-[75vh] space-y-4 overflow-y-auto pr-1">
          {rounds.map((rd) => (
            <div key={rd}>
              <p className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-wider"><span className="h-3 w-3 rounded-full border-2 border-ink" style={{ background: roundColor(rd, rounds) }} /> {rd || 'No round'}</p>
              <ul className="space-y-1">
                {live.puzzles.filter((x) => x.round === rd).map((x) => {
                  const cur = running && s.puzzleId === x.id;
                  return (
                    <li key={x.id} className={`flex items-center gap-2 rounded-xl border-2 px-3 py-1.5 text-sm ${cur ? 'border-ink bg-brand-yellow' : 'border-ink/10 bg-paper'} ${x.active ? '' : 'opacity-40'}`}>
                      <span className="grid w-6 place-items-center text-slate-500">{x.type === 'choice' ? <ListChecks size={15} /> : x.type === 'flash' ? <Brain size={15} /> : <Keyboard size={15} />}</span>
                      <span className="min-w-0 flex-1 truncate font-semibold">{x.title}{x.double && <Zap size={12} className="ml-1 inline text-brand-red" />}</span>
                      <span className="hidden text-xs text-slate-500 sm:inline">{x.time}s · {x.points}</span>
                      {x.played && <span className="rounded-full bg-brand-mint px-2 text-[10px] font-bold uppercase">played</span>}
                      <button disabled={!x.active || !!busy} onClick={() => { if (x.played && !confirm(`"${x.title}" was already played. Start it again? Answers from the earlier run will no longer count for this puzzle.`)) return; if (running && ph.phase === 'answer' && !confirm('A puzzle is still open. Start this one instead?')) return; go('start', { puzzleId: x.id, time: Number(time) || undefined }); }}
                        className="btn-primary !px-2.5 !py-1 text-xs disabled:opacity-40">{busy === 'start' + x.id ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />} Start</button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
