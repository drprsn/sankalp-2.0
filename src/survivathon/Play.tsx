import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Crown, Gamepad2, Hourglass, Lightbulb, Loader2, LogOut, Send, Sparkles, Trophy, Volume2, VolumeX, XCircle } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { EVENT } from '../config/event';
import { api } from '../lib/api';
import { beep, medal, phaseOf, type Board, type GameState } from './lib';
import { Confetti, PuzzleCard, TimerRing } from './Stage';
import { useServerClock } from './lib';

/* Survivathon for teams: only the team leader logs in, with the Team ID and the 6-digit team dashboard code emailed to the leader.
   Puzzles open for everyone at the same moment; the fastest correct teams get the most points. */
const KEY = 'sankalp2-sv';
const inp = 'w-full rounded-xl border-[3px] border-ink bg-snow px-4 py-3 text-base text-ink placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-brand-yellow/60';

function Login({ onIn }: { onIn: (t: string) => void }) {
  const [id, setId] = useState(''); const [code, setCode] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const r = await api<{ token: string }>({ action: 'svTeamLogin', teamId: id.trim(), code }); if (!r.ok) throw new Error(r.error); localStorage.setItem(KEY, r.token); onIn(r.token); }
    catch (x) { setErr(x instanceof Error ? x.message : 'Login failed'); } finally { setBusy(false); }
  };
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-paper p-5 text-ink">
      <Floaters />
      <motion.form initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} onSubmit={go} className="relative w-full max-w-md rounded-3xl border-[3px] border-ink bg-snow p-8 shadow-[8px_8px_0_#0B1D30]">
        <img src={EVENT.logoSmall} alt="SANKALP 2.0" className="mx-auto h-14 w-auto" />
        <h1 className="mt-4 text-center font-display text-4xl font-black tracking-tight">SURVIVATHON</h1>
        <p className="mt-1 text-center text-sm text-slate-500">Puzzle battle · every branch · no coding · fastest wins</p>
        <label className="mt-6 block text-xs font-bold uppercase tracking-wider">Team ID<input className={inp + ' mt-1 font-head uppercase'} placeholder="SANKALP201" value={id} onChange={(e) => setId(e.target.value)} autoCapitalize="characters" /></label>
        <label className="mt-4 block text-xs font-bold uppercase tracking-wider">Access code (team dashboard code)<input className={inp + ' mt-1 text-center font-mono text-xl tracking-[0.4em]'} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="••••••" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} /></label>
        <p className="mt-2 text-xs text-slate-500">Team leader only. Use the same 6-digit code that opens your team dashboard (emailed to the team leader). Lost it? Ask the help desk.</p>
        {err && <p className="mt-4 rounded-xl border-2 border-brand-red bg-red-50 px-3 py-2 text-sm font-semibold text-brand-red">{err}</p>}
        <button disabled={busy || !id || code.length !== 6} className="btn-primary mt-6 w-full !py-3 text-lg disabled:opacity-50">{busy ? <Loader2 size={18} className="animate-spin" /> : <Gamepad2 size={20} />} Enter the arena</button>
      </motion.form>
    </div>
  );
}

function Floaters() {
  const icons = ['🧩', '🎬', '🧠', '⚡', '🏆', '⏱️', '💡', '🎯', '🔢', '🔤'];
  return (
    <div className="pointer-events-none absolute inset-0">
      {icons.map((x, i) => <motion.span key={i} className="absolute text-4xl opacity-30" style={{ left: `${(i * 23 + 5) % 95}%`, top: `${(i * 41 + 8) % 90}%` }} animate={{ y: [0, -18, 0], rotate: [0, i % 2 ? 12 : -12, 0] }} transition={{ duration: 4 + (i % 4), repeat: Infinity }}>{x}</motion.span>)}
    </div>
  );
}

export default function Play() {
  const [token, setToken] = useState(() => localStorage.getItem(KEY) ?? '');
  const [st, setSt] = useState<GameState | null>(null); const [board, setBoard] = useState<Board | null>(null);
  const [err, setErr] = useState(''); const [ans, setAns] = useState(''); const [busy, setBusy] = useState(false);
  const [fb, setFb] = useState<{ ok: boolean; text: string } | null>(null); const [wrong, setWrong] = useState<number[]>([]);
  const [party, setParty] = useState(false); const [hint, setHint] = useState('');
  const [sound, setSound] = useState(() => localStorage.getItem(KEY + '-snd') === '1');
  const runRef = useRef(''); const now = useServerClock(st?.now);
  const out = () => { localStorage.removeItem(KEY); setToken(''); setSt(null); };
  const snd = (k: Parameters<typeof beep>[0]) => { if (sound) beep(k); };

  const poll = useCallback(async () => {
    if (!token) return;
    try {
      const r = await api<GameState>({ action: 'svState', token });
      if (!r.ok) { if (r.expired) out(); else setErr(r.error ?? 'Could not load'); return; }
      setErr('');
      if (r.run !== runRef.current) { runRef.current = r.run; setAns(''); setFb(null); setWrong([]); setHint(r.me?.hint ?? ''); if (r.status === 'open' && r.run) snd('start'); }
      else if (r.me?.hint) setHint(r.me.hint);
      setSt(r);
    } catch { setErr('Network problem. Retrying…'); }
  }, [token, sound]); // eslint-disable-line react-hooks/exhaustive-deps
  const loadBoard = useCallback(async () => { if (!token) return; try { const b = await api<Board>({ action: 'svBoard', token }); if (b.ok) setBoard(b); } catch { /* next time */ } }, [token]);
  useEffect(() => { document.title = 'Survivathon · SANKALP 2.0'; }, []);
  useEffect(() => { poll(); const id = setInterval(poll, st?.status === 'open' ? 3000 : 4000); return () => clearInterval(id); }, [poll, st?.status]);
  useEffect(() => { loadBoard(); const id = setInterval(loadBoard, 15000); return () => clearInterval(id); }, [loadBoard, st?.v]);

  const p = st?.puzzle; const ph = phaseOf(p, st?.startedAt ?? 0, st?.endsAt ?? 0, now, st?.status ?? 'idle');
  const me = st?.me; const solved = !!me?.solved; const left = st?.maxAttempts ? st.maxAttempts - (me?.attempts ?? 0) : null;
  const canAnswer = ph.phase === 'answer' && !solved && (left === null || left > 0);
  const lastTick = useRef(0);
  useEffect(() => { const s = Math.ceil(ph.left / 1000); if (ph.phase === 'answer' && s <= 5 && s > 0 && s !== lastTick.current) { lastTick.current = s; snd('tick'); } }); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (value: string) => {
    if (!st || !canAnswer || busy) return;
    setBusy(true); setFb(null);
    try {
      const r = await api<{ correct: boolean; rank: number; attemptsLeft: number | null; closed?: boolean; noMore?: boolean }>({ action: 'svAnswer', token, run: st.run, answer: value });
      if (!r.ok) { setFb({ ok: false, text: r.error ?? 'Not accepted' }); if (r.closed) poll(); return; }
      if (r.correct) {
        setFb({ ok: true, text: `Correct! You are ${medal(r.rank)} to solve it.` }); setParty(true); setTimeout(() => setParty(false), 2600); snd('good');
        setSt((s) => (s ? { ...s, me: { attempts: (s.me?.attempts ?? 0) + 1, solved: true, rank: r.rank, hint: s.me?.hint ?? '' } } : s));
      } else {
        snd('bad'); if (p?.type === 'choice') setWrong((w) => [...w, Number(value)]);
        setFb({ ok: false, text: `Not quite.${r.attemptsLeft !== null ? ` Attempts left: ${r.attemptsLeft}.` : ' Try again!'}` });
        setSt((s) => (s ? { ...s, me: { attempts: (s.me?.attempts ?? 0) + 1, solved: false, rank: 0, hint: s.me?.hint ?? '' } } : s));
      }
    } catch { setFb({ ok: false, text: 'Network problem. Try again.' }); } finally { setBusy(false); }
  };
  const getHint = async () => {
    if (!st || !confirm(`Open the hint? Points for this puzzle go down by ${st.hintPenalty}%.`)) return;
    const r = await api<{ hint: string }>({ action: 'svHint', token, run: st.run });
    if (r.ok) setHint(r.hint); else setFb({ ok: false, text: r.error ?? 'No hint' });
  };

  if (!token) return <Login onIn={setToken} />;
  return (
    <div className="min-h-screen bg-paper text-ink">
      <Confetti show={party} />
      <header className="sticky top-0 z-40 border-b-[3px] border-ink bg-brand-yellow">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          <span className="rounded-lg border-2 border-ink bg-snow px-1.5 py-1"><img src={EVENT.logoSmall} alt="" className="h-8 w-auto" /></span>
          <div className="min-w-0"><p className="font-display text-xl font-black leading-none tracking-tight">{(st?.name || 'Survivathon').toUpperCase()}</p><p className="truncate text-xs font-semibold">{st?.team ? `${st.team} · ${st.teamId}` : 'Loading…'}</p></div>
          {board?.me && <div className="ml-auto flex items-center gap-2 rounded-full border-2 border-ink bg-snow px-3 py-1 font-head text-sm font-bold"><Trophy size={15} /> {board.me.points} pts · {medal(board.me.rank)}</div>}
          <button onClick={() => { const v = !sound; setSound(v); localStorage.setItem(KEY + '-snd', v ? '1' : '0'); if (v) beep('good'); }} className={`${board?.me ? '' : 'ml-auto'} grid h-9 w-9 place-items-center rounded-full border-2 border-ink bg-snow`} aria-label="Sound">{sound ? <Volume2 size={16} /> : <VolumeX size={16} />}</button>
          <button onClick={() => confirm('Log out of the game?') && out()} className="grid h-9 w-9 place-items-center rounded-full border-2 border-ink bg-snow" aria-label="Log out"><LogOut size={16} /></button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[1fr_300px]">
        <section>
          {err && <p className="mb-3 rounded-xl border-2 border-brand-red bg-red-50 px-3 py-2 text-sm font-semibold text-brand-red">{err}</p>}
          {!st && <p className="flex items-center gap-2 text-slate-500"><Loader2 size={16} className="animate-spin" /> Connecting…</p>}
          {st && !st.enabled && <Lobby title="The game is not open yet" text="Stay on this page. It will start when the organisers open it." />}
          {st?.enabled && (!p || ph.phase === 'idle') && <Lobby title="Waiting for the next puzzle…" text={`Keep this page open. The puzzle appears here on its own.${st.maxAttempts ? ` You get ${st.maxAttempts} attempts per puzzle.` : ''} Hints cost ${st.hintPenalty}% of the points.`} />}
          {st?.enabled && p && ph.phase !== 'idle' && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="rounded-full border-2 border-ink bg-snow px-3 py-1 font-head text-xs font-bold">Puzzle {st.no}{st.total ? ` / ${st.total}` : ''}</span>
                {!!st.solved && <span className="rounded-full border-2 border-ink bg-brand-mint px-3 py-1 text-xs font-bold">{st.solved} team{st.solved === 1 ? '' : 's'} solved it</span>}
                <span className="ml-auto" />
                {(ph.phase === 'answer' || ph.phase === 'memorise') && <TimerRing left={ph.left} total={ph.total} size={78} label={ph.phase === 'memorise' ? 'look' : 'left'} />}
                {ph.phase === 'over' && <span className="flex items-center gap-1 rounded-full border-2 border-ink bg-brand-red px-3 py-1 text-sm font-bold text-snow"><Hourglass size={14} /> Time's up</span>}
              </div>
              <PuzzleCard p={p} startedAt={st.startedAt} endsAt={st.endsAt} now={now} status={st.status}>
                {ph.phase === 'answer' && !solved && p.type === 'choice' && (
                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {p.options.map((o, i) => (
                      <motion.button key={i} whileTap={{ scale: 0.97 }} disabled={!canAnswer || busy || wrong.includes(i)} onClick={() => submit(String(i))}
                        className={`flex items-center gap-3 rounded-2xl border-[3px] border-ink px-4 py-3 text-left text-lg font-semibold shadow-[0_4px_0_#0B1D30] transition hover:-translate-y-0.5 disabled:translate-y-0 disabled:shadow-none ${wrong.includes(i) ? 'bg-red-100 line-through opacity-50' : 'bg-snow hover:bg-brand-lemon'}`}>
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-ink bg-brand-yellow font-head font-bold">{'ABCDEFGH'[i]}</span>{o}
                      </motion.button>
                    ))}
                  </div>
                )}
                {ph.phase === 'answer' && !solved && p.type !== 'choice' && (
                  <form onSubmit={(e) => { e.preventDefault(); if (ans.trim()) submit(ans.trim()); }} className="mt-6 flex gap-2">
                    <input autoFocus className={inp + ' text-lg'} placeholder="Type your answer" value={ans} onChange={(e) => setAns(e.target.value)} disabled={!canAnswer || busy} maxLength={200} />
                    <button disabled={!canAnswer || busy || !ans.trim()} className="btn-primary shrink-0 !px-5 disabled:opacity-50">{busy ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}</button>
                  </form>
                )}
              </PuzzleCard>

              <AnimatePresence>{fb && !solved && <motion.p key={fb.text} initial={{ x: -10, opacity: 0 }} animate={{ x: [0, -8, 8, -4, 0], opacity: 1 }} className="flex items-center gap-2 rounded-xl border-2 border-brand-red bg-red-50 px-4 py-2 font-semibold text-brand-red"><XCircle size={18} /> {fb.text}</motion.p>}</AnimatePresence>
              {solved && <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex items-center gap-3 rounded-2xl border-[3px] border-ink bg-brand-mint px-5 py-4 shadow-[4px_4px_0_#0B1D30]"><CheckCircle2 size={28} className="text-brand-lime" /><div><p className="font-display text-xl font-bold">Solved! {me?.rank ? `${medal(me.rank)} to crack it` : ''}</p><p className="text-sm text-slate-500">Final points are worked out by the exact order the server received the answers.</p></div></motion.div>}
              {canAnswer && p.hasHint && !hint && <button onClick={getHint} className="btn-ghost !py-2 text-sm"><Lightbulb size={16} /> Show hint (−{st.hintPenalty}% points)</button>}
              {hint && !solved && ph.phase === 'answer' && <p className="flex items-start gap-2 rounded-xl border-2 border-ink bg-brand-lemon px-4 py-2 text-sm font-semibold"><Lightbulb size={16} className="mt-0.5 shrink-0" /> Hint: {hint}</p>}
              {!solved && left === 0 && ph.phase === 'answer' && <p className="rounded-xl border-2 border-ink bg-snow px-4 py-2 text-sm font-semibold">No attempts left for this puzzle. Get ready for the next one!</p>}

              {ph.phase === 'over' && !st.revealed && <p className="rounded-2xl border-2 border-dashed border-ink bg-snow px-5 py-4 text-center font-semibold">⏳ Time's up! The answer will be shown soon.</p>}
              {st.revealed && (
                <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="rounded-3xl border-[3px] border-ink bg-snow p-5 shadow-[6px_6px_0_#0B1D30]">
                  <p className="font-head text-xs font-bold uppercase tracking-[0.25em] text-slate-500">Answer</p>
                  <p className="mt-1 font-display text-3xl font-black">{st.answer}</p>
                  {st.explanation && <p className="mt-2 text-slate-500">{st.explanation}</p>}
                  {!!st.top?.length && <div className="mt-4"><p className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider"><Crown size={14} /> Fastest teams</p>
                    <ol className="mt-2 space-y-1">{st.top.map((s) => <li key={s.teamId} className={`flex items-center gap-3 rounded-xl px-3 py-1.5 ${s.teamId === st.teamId ? 'bg-brand-yellow' : 'bg-paper'}`}><span className="w-8 text-center">{medal(s.rank)}</span><span className="font-semibold">{s.team}</span><span className="ml-auto font-head text-sm">{s.secs}s · +{s.points}</span></li>)}</ol></div>}
                </motion.div>
              )}
            </div>
          )}
        </section>
        <aside><BoardCard board={board} myId={st?.teamId} /></aside>
      </main>
    </div>
  );
}

function Lobby({ title, text }: { title: string; text: string }) {
  const tips = ['Faster correct answers earn more points.', 'Spelling is flexible: capitals and spaces do not matter.', 'Double-points puzzles can change the leaderboard!', 'Memory puzzles hide the clue after a few seconds. Look closely!', 'Every branch, every year: it is all about logic and speed.'];
  const [i, setI] = useState(0);
  useEffect(() => { const id = setInterval(() => setI((x) => (x + 1) % tips.length), 4500); return () => clearInterval(id); }, [tips.length]);
  return (
    <div className="relative overflow-hidden rounded-3xl border-[3px] border-ink bg-snow p-10 text-center shadow-[6px_6px_0_#0B1D30]">
      <motion.div animate={{ rotate: [0, 8, -8, 0], scale: [1, 1.08, 1] }} transition={{ duration: 2.4, repeat: Infinity }} className="text-7xl">🧩</motion.div>
      <p className="mt-4 font-display text-3xl font-black">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-slate-500">{text}</p>
      <AnimatePresence mode="wait"><motion.p key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="mx-auto mt-6 flex max-w-md items-center justify-center gap-2 rounded-full border-2 border-ink bg-brand-lemon px-4 py-2 text-sm font-semibold"><Sparkles size={14} /> {tips[i]}</motion.p></AnimatePresence>
    </div>
  );
}

export function BoardCard({ board, myId, big = false }: { board: Board | null; myId?: string; big?: boolean }) {
  return (
    <div className="overflow-hidden rounded-3xl border-[3px] border-ink bg-snow shadow-[6px_6px_0_#0B1D30]">
      <p className={`flex items-center gap-2 border-b-[3px] border-ink bg-ink px-5 py-3 font-display font-bold text-snow ${big ? 'text-2xl' : 'text-lg'}`}><Trophy size={big ? 24 : 18} className="text-brand-yellow" /> Leaderboard</p>
      {!board && <p className="p-5 text-sm text-slate-500"><Loader2 size={14} className="inline animate-spin" /> Loading…</p>}
      {board && !board.show && <p className="p-5 text-sm text-slate-500">The leaderboard is hidden for now. It will be shown at the end!</p>}
      {board?.show && !board.rows.length && <p className="p-5 text-sm text-slate-500">No points yet. Be the first!</p>}
      {board?.show && !!board.rows.length && (
        <ol className="divide-y-2 divide-ink/10">
          {board.rows.map((r) => (
            <motion.li layout key={r.teamId} className={`flex items-center gap-3 px-4 ${big ? 'py-3 text-xl' : 'py-2 text-sm'} ${r.teamId === myId ? 'bg-brand-yellow' : ''}`}>
              <span className={`text-center font-head font-bold ${big ? 'w-12' : 'w-8'}`}>{medal(r.rank)}</span>
              <span className="min-w-0 flex-1 truncate font-semibold">{r.team}</span>
              <span className="font-head font-bold">{r.points}</span>
            </motion.li>
          ))}
        </ol>
      )}
      {board?.me && !board.rows.some((r) => r.teamId === board.me?.teamId) && <p className="border-t-2 border-ink/10 bg-brand-yellow px-4 py-2 text-sm font-semibold">You: {medal(board.me.rank)} · {board.me.points} pts</p>}
    </div>
  );
}
