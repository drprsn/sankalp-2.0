import { motion, AnimatePresence } from 'framer-motion';
import { Crown, Hourglass, Maximize } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { EVENT } from '../config/event';
import { api } from '../lib/api';
import { medal, phaseOf, useServerClock, type Board, type GameState } from './lib';
import { PuzzleCard, TimerRing } from './Stage';
import { BoardCard } from './Play';

/* Projector view for the hall: the current puzzle with a big timer, then the answer and the fastest teams, and the
   live leaderboard. No login needed: it shows only what every team already sees. */
export default function Screen() {
  const [st, setSt] = useState<GameState | null>(null); const [board, setBoard] = useState<Board | null>(null);
  const now = useServerClock(st?.now);
  const poll = useCallback(async () => { try { const r = await api<GameState>({ action: 'svState' }); if (r.ok) setSt(r); } catch { /* next time */ } }, []);
  const loadBoard = useCallback(async () => { try { const b = await api<Board>({ action: 'svBoard' }); if (b.ok) setBoard(b); } catch { /* next time */ } }, []);
  useEffect(() => { document.title = 'Survivathon · Screen'; poll(); const id = setInterval(poll, 2500); return () => clearInterval(id); }, [poll]);
  useEffect(() => { loadBoard(); const id = setInterval(loadBoard, 8000); return () => clearInterval(id); }, [loadBoard, st?.v]);
  const p = st?.puzzle; const ph = phaseOf(p, st?.startedAt ?? 0, st?.endsAt ?? 0, now, st?.status ?? 'idle');
  const live = !!p && ph.phase !== 'idle';

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="flex items-center gap-4 border-b-4 border-ink bg-brand-yellow px-8 py-3">
        <span className="rounded-xl border-2 border-ink bg-snow px-2 py-1"><img src={EVENT.logoSmall} alt="" className="h-12 w-auto" /></span>
        <p className="font-display text-4xl font-black tracking-tight">{(st?.name || 'Survivathon').toUpperCase()}</p>
        {live && <span className="rounded-full border-2 border-ink bg-snow px-4 py-1 font-head text-lg font-bold">Puzzle {st?.no}{st?.total ? ` / ${st.total}` : ''}</span>}
        {live && !!st?.solved && <span className="rounded-full border-2 border-ink bg-brand-mint px-4 py-1 text-lg font-bold">✅ {st.solved} solved</span>}
        <span className="ml-auto" />
        {live && (ph.phase === 'answer' || ph.phase === 'memorise') && <TimerRing left={ph.left} total={ph.total} size={110} label={ph.phase === 'memorise' ? 'look' : 'left'} />}
        {live && ph.phase === 'over' && <span className="flex items-center gap-2 rounded-full border-2 border-ink bg-brand-red px-5 py-2 text-2xl font-bold text-snow"><Hourglass size={24} /> Time's up</span>}
        <button onClick={() => document.documentElement.requestFullscreen?.()} className="grid h-11 w-11 place-items-center rounded-full border-2 border-ink bg-snow" title="Full screen"><Maximize size={18} /></button>
      </header>

      {!live && (
        <main className="mx-auto grid max-w-6xl gap-8 px-8 py-10 lg:grid-cols-[1fr_1.1fr]">
          <div className="flex flex-col justify-center">
            <motion.p animate={{ rotate: [0, 6, -6, 0] }} transition={{ duration: 3, repeat: Infinity }} className="text-8xl">🧩</motion.p>
            <p className="mt-6 font-display text-6xl font-black leading-none">{st?.enabled ? 'Next puzzle coming up…' : 'Get ready!'}</p>
            <p className="mt-5 text-2xl text-slate-500">Open <b className="text-ink">{window.location.host}/survivathon</b> and log in with your Team ID.</p>
            <p className="mt-3 text-xl text-slate-500">Faster correct answers win more points.</p>
          </div>
          <BoardCard board={board} big />
        </main>
      )}

      {live && p && st && (
        <main className="grid gap-6 px-8 py-6 xl:grid-cols-[1fr_420px]">
          <div className="space-y-5">
            <PuzzleCard p={p} startedAt={st.startedAt} endsAt={st.endsAt} now={now} status={st.status} big showOptions />
            <AnimatePresence>
              {st.revealed && (
                <motion.div initial={{ y: 30, opacity: 0, scale: 0.95 }} animate={{ y: 0, opacity: 1, scale: 1 }} className="rounded-3xl border-[3px] border-ink bg-brand-mint p-6 shadow-[6px_6px_0_#0B1D30]">
                  <p className="font-head text-lg font-bold uppercase tracking-[0.25em]">Answer</p>
                  <p className="font-display text-6xl font-black">{st.answer}</p>
                  {st.explanation && <p className="mt-2 text-2xl text-slate-500">{st.explanation}</p>}
                  {!!st.top?.length && <div className="mt-4 flex flex-wrap gap-3"><span className="flex items-center gap-1 text-xl font-bold"><Crown size={20} /> Fastest:</span>
                    {st.top.map((s) => <span key={s.teamId} className="rounded-full border-2 border-ink bg-snow px-4 py-1 text-xl font-semibold">{medal(s.rank)} {s.team} <span className="font-head text-base text-slate-500">{s.secs}s</span></span>)}</div>}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <BoardCard board={board} big />
        </main>
      )}
    </div>
  );
}
