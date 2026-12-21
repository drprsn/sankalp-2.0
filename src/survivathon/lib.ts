import { useEffect, useRef, useState } from 'react';

export type PuzzleType = 'text' | 'choice' | 'flash';
/** A puzzle as the admin edits it (the answer is never sent to teams). */
export type Puzzle = {
  id: string; round: string; order: number; type: PuzzleType; title: string; question: string; memorise: string; image: string;
  options: string[]; answer: string; hint: string; explanation: string; time: number; points: number; showFor: number; double: boolean; active: boolean;
};
/** What a team or the projector sees. */
export type PubPuzzle = Pick<Puzzle, 'id' | 'round' | 'type' | 'title' | 'question' | 'memorise' | 'image' | 'options' | 'time' | 'points' | 'showFor' | 'double'> & { hasHint: boolean };
export type Solver = { teamId: string; team: string; rank: number; points: number; secs: number; hint?: boolean };
export type GameState = {
  ok: boolean; now: number; enabled: boolean; name: string; v: number; status: 'idle' | 'open' | 'closed'; run: string; startedAt: number; endsAt: number;
  revealed: boolean; no: number; total: number; solved?: number; maxAttempts: number; hintPenalty: number; puzzle?: PubPuzzle; answer?: string; explanation?: string; top?: Solver[];
  teamId?: string; team?: string; me?: { attempts: number; solved: boolean; rank: number; hint: string }; error?: string; expired?: boolean;
};
export type BoardRow = { rank: number; teamId: string; team: string; points: number; solved: number; firsts: number; hints?: number; wrong?: number; bonus?: number };
export type Board = { ok: boolean; show: boolean; rows: BoardRow[]; me: BoardRow | null; teams: number };
export type Live = {
  ok: boolean; now: number; name?: string; error?: string; expired?: boolean;
  state: { status: GameState['status']; run: string; startedAt: number; endsAt: number; revealed: boolean; by: string; no: number; total: number; puzzleId: string; puzzle?: Puzzle | PubPuzzle; answer?: string };
  puzzles: (Partial<Puzzle> & PubPuzzle & { active: boolean; played: boolean })[]; board: BoardRow[]; solvers?: Solver[];
};

/** Server-synced clock: the server's time is used for every countdown, so all screens agree. */
export function useServerClock(serverNow: number | undefined, tickMs = 200) {
  const off = useRef(0);
  useEffect(() => { if (serverNow) off.current = serverNow - Date.now(); }, [serverNow]);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), tickMs); return () => clearInterval(id); }, [tickMs]);
  return now + off.current;
}

/** Phases of a running puzzle at a given (server) time. */
export function phaseOf(p: { type: PuzzleType; showFor: number } | undefined, startedAt: number, endsAt: number, now: number, status: string) {
  if (!p || status === 'idle') return { phase: 'idle' as const, left: 0, total: 1 };
  if (status === 'closed' || now >= endsAt) return { phase: 'over' as const, left: 0, total: 1 };
  if (now < startedAt) return { phase: 'ready' as const, left: startedAt - now, total: 4000 };
  const memEnd = p.type === 'flash' ? startedAt + p.showFor * 1000 : startedAt;
  if (now < memEnd) return { phase: 'memorise' as const, left: memEnd - now, total: p.showFor * 1000 };
  return { phase: 'answer' as const, left: endsAt - now, total: Math.max(1, endsAt - memEnd) };
}

export const secs = (ms: number) => Math.max(0, Math.ceil(ms / 1000));
export const mmss = (ms: number) => { const s = secs(ms); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/** Small sounds made in the browser (no files). Off until the player turns them on. */
let ctx: AudioContext | null = null;
export function beep(kind: 'tick' | 'good' | 'bad' | 'start' | 'end') {
  try {
    ctx = ctx ?? new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const notes: Record<typeof kind, [number, number][]> = { tick: [[880, 0.05]], good: [[660, 0.1], [880, 0.1], [1320, 0.18]], bad: [[220, 0.2]], start: [[523, 0.12], [784, 0.2]], end: [[392, 0.15], [262, 0.3]] };
    let t = ctx.currentTime;
    for (const [f, d] of notes[kind]) {
      const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = kind === 'bad' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d + 0.02); t += d;
    }
  } catch { /* sound not available */ }
}

export const ROUND_COLORS = ['#F8B92A', '#2563EB', '#E73427', '#15803D', '#7C3AED', '#0891B2', '#DB2777'];
export const roundColor = (round: string, rounds: string[]) => ROUND_COLORS[Math.max(0, rounds.indexOf(round)) % ROUND_COLORS.length];
export const medal = (rank: number) => (rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`);
