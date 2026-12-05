import { EVENT } from '../config/event';
import { t } from './time';

export type Phase = 'before' | 'registration' | 'screening' | 'pre-event' | 'live' | 'judging' | 'over';

const JUDGING_END = '2027-01-09T17:30:00+05:30';

export function phaseOf(now: number): { phase: Phase; label: string; target: number | null; targetLabel: string } {
  if (now < t(EVENT.registrationOpens)) return { phase: 'before', label: 'Registration opens 30 Nov 2026', target: t(EVENT.registrationOpens), targetLabel: 'Registration opens in' };
  if (now <= t(EVENT.registrationCloses)) return { phase: 'registration', label: 'Registrations open', target: t(EVENT.registrationCloses), targetLabel: 'Registration closes in' };
  if (now < t('2026-12-18T00:00:00+05:30')) return { phase: 'screening', label: 'Screening in progress', target: t(EVENT.start), targetLabel: 'Hackathon starts in' };
  if (now < t(EVENT.start)) return { phase: 'pre-event', label: 'Shortlist announced · get ready', target: t(EVENT.start), targetLabel: 'Hackathon starts in' };
  if (now < t(EVENT.end)) return { phase: 'live', label: 'LIVE · hacking now', target: t(EVENT.end), targetLabel: 'Code freeze in' };
  if (now < t(JUDGING_END)) return { phase: 'judging', label: 'Demos & judging', target: t(JUDGING_END), targetLabel: 'Valedictory ends in' };
  return { phase: 'over', label: 'SANKALP 2.0 has concluded', target: null, targetLabel: 'Thank you for building with us' };
}

export const registrationOpen = (now: number) => now >= t(EVENT.registrationOpens) && now <= t(EVENT.registrationCloses);
