import { EVENT } from '../config/event';
import { t } from './time';

export type Phase = 'before' | 'registration' | 'screening' | 'payment' | 'waitlist' | 'pre-event' | 'live' | 'judging' | 'over';

type Stage = { phase: Phase; until: string; label: string; targetLabel: string; tone: 'go' | 'wait' | 'live' };

/** Every stage of SANKALP 2.0 in order. Each lasts until `until`. The countdown targets the end of the current stage. */
const ev = () => EVENT as unknown as Record<string, string>;
const stages = (): Stage[] => [
  { phase: 'before', until: EVENT.registrationOpens, label: 'Registration opens 10 Dec', targetLabel: 'Registration opens in', tone: 'wait' },
  { phase: 'registration', until: EVENT.registrationCloses, label: 'Registrations open', targetLabel: 'Registration closes in', tone: 'go' },
  { phase: 'screening', until: EVENT.resultsPublishAt, label: 'Screening by industry experts', targetLabel: 'Shortlist announced in', tone: 'wait' },
  { phase: 'payment', until: ev().paymentClosesAt || '2026-12-25T23:59:59+05:30', label: 'Shortlist out · fee payment open', targetLabel: 'Fee payment closes in', tone: 'go' },
  { phase: 'waitlist', until: ev().waitlistClosesAt || '2026-12-28T23:59:59+05:30', label: 'Waitlisted teams can pay now', targetLabel: 'Waitlist payment closes in', tone: 'go' },
  { phase: 'pre-event', until: EVENT.start, label: 'Teams confirmed · get ready', targetLabel: 'Hackathon starts in', tone: 'wait' },
  { phase: 'live', until: EVENT.end, label: 'LIVE · hacking now', targetLabel: 'Code freeze in', tone: 'live' },
  { phase: 'judging', until: '2027-01-09T17:30:00+05:30', label: 'Demos & judging', targetLabel: 'Valedictory ends in', tone: 'live' },
];

const forced = () => !!(EVENT as { registrationForceOpen?: unknown }).registrationForceOpen && String((EVENT as { registrationForceOpen?: unknown }).registrationForceOpen) !== 'false';
export const registrationForced = forced;

export function phaseOf(now: number): { phase: Phase; label: string; target: number | null; targetLabel: string; tone: Stage['tone']; progress: number } {
  if (forced() && now < t(EVENT.registrationCloses)) return { phase: 'registration', label: 'Registrations open', target: t(EVENT.registrationCloses), targetLabel: 'Registration closes in', tone: 'go', progress: 0.5 };
  // custom countdown from the admin (Settings → Dates and times), used until its time is reached, except during the hackathon itself
  const cTo = ev().countdownTo ? t(ev().countdownTo) : 0;
  if (cTo && now < cTo && now < t(EVENT.start)) return { phase: now < t(EVENT.registrationCloses) ? 'registration' : 'pre-event', label: ev().countdownStatus || 'Get ready', target: cTo, targetLabel: ev().countdownLabel || 'Countdown', tone: 'go', progress: 0.5 };
  let prev = t('2026-11-24T00:00:00+05:30');
  for (const s of stages()) {
    const end = t(s.until);
    if (now < end) return { ...s, target: end, progress: Math.min(1, Math.max(0, (now - prev) / (end - prev))) };
    prev = end;
  }
  return { phase: 'over', label: 'SANKALP 2.0 has concluded', target: null, targetLabel: 'Thank you for building with us', tone: 'wait', progress: 1 };
}

export const registrationOpen = (now: number) => (forced() || now >= t(EVENT.registrationOpens)) && now <= t(EVENT.registrationCloses);
export const resultsOut = (now: number) => now >= t(EVENT.resultsPublishAt);
