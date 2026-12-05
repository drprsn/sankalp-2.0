import { EVENT } from '../config/event';
import { RESULTS_PUBLISH_AT } from '../data/results';
import { t } from './time';

export type Phase = 'before' | 'registration' | 'screening' | 'payment' | 'waitlist' | 'pre-event' | 'live' | 'judging' | 'over';

type Stage = { phase: Phase; until: string; label: string; targetLabel: string; tone: 'go' | 'wait' | 'live' };

/** Every stage of SANKALP 2.0 in order. Each lasts until `until`. The countdown targets the end of the current stage. */
const STAGES: Stage[] = [
  { phase: 'before', until: EVENT.registrationOpens, label: 'Registration opens 30 Nov', targetLabel: 'Registration opens in', tone: 'wait' },
  { phase: 'registration', until: EVENT.registrationCloses, label: 'Registrations open', targetLabel: 'Registration closes in', tone: 'go' },
  { phase: 'screening', until: RESULTS_PUBLISH_AT, label: 'Screening by industry experts', targetLabel: 'Shortlist announced in', tone: 'wait' },
  { phase: 'payment', until: '2026-12-23T23:59:59+05:30', label: 'Shortlist out · fee payment open', targetLabel: 'Fee payment closes in', tone: 'go' },
  { phase: 'waitlist', until: '2026-12-26T23:59:59+05:30', label: 'Waitlisted teams can pay now', targetLabel: 'Waitlist payment closes in', tone: 'go' },
  { phase: 'pre-event', until: EVENT.start, label: 'Teams confirmed · get ready', targetLabel: 'Hackathon starts in', tone: 'wait' },
  { phase: 'live', until: EVENT.end, label: 'LIVE · hacking now', targetLabel: 'Code freeze in', tone: 'live' },
  { phase: 'judging', until: '2027-01-09T17:30:00+05:30', label: 'Demos & judging', targetLabel: 'Valedictory ends in', tone: 'live' },
];

export function phaseOf(now: number): { phase: Phase; label: string; target: number | null; targetLabel: string; tone: Stage['tone']; progress: number } {
  let prev = t('2026-11-24T00:00:00+05:30');
  for (const s of STAGES) {
    const end = t(s.until);
    if (now < end) return { ...s, target: end, progress: Math.min(1, Math.max(0, (now - prev) / (end - prev))) };
    prev = end;
  }
  return { phase: 'over', label: 'SANKALP 2.0 has concluded', target: null, targetLabel: 'Thank you for building with us', tone: 'wait', progress: 1 };
}

export const registrationOpen = (now: number) => now >= t(EVENT.registrationOpens) && now <= t(EVENT.registrationCloses);
export const resultsOut = (now: number) => now >= t(RESULTS_PUBLISH_AT);
