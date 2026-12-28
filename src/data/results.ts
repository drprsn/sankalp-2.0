/**
 * ============================================================
 *  ROUND 1 RESULTS, WAITLIST AND FINAL WINNERS
 *  Lists stay hidden until RESULTS_PUBLISH_AT, and only show when filled.
 *  Add only team name, team leader name, department and problem ID.
 *  Do NOT add phone numbers, emails or roll numbers.
 * ============================================================
 */
export type TeamRow = { team: string; teamId?: string; sno?: number; leader?: string; dept?: string; ps?: string; paid?: boolean; rank?: number; late?: 'unpaid' | 'moved'; lab?: string };

/* The time the shortlist becomes visible is EVENT.resultsPublishAt in src/config/event.ts (editable in the admin panel). */

export const SHORTLISTED: TeamRow[] = [
  // { team: 'Code Crusaders', leader: 'A. Student', dept: 'CSE', ps: 'SK-06' },
];

/** Teams with a confirmed seat (fee verified), filled from the admin panel. */
export const CONFIRMED: TeamRow[] = [];

export const WAITLISTED: TeamRow[] = [
  // { team: 'Byte Busters', leader: 'B. Student', dept: 'IT', ps: 'SK-02' },
];

/** Fill after the valedictory (9 Jan). */
export const WINNERS: { place: string; team: string; leader: string; prize?: string }[] = [
  // { place: 'Winner', team: 'Team name', leader: 'Leader name', prize: '₹15,000' },
  // { place: 'First runner-up', team: '…', leader: '…', prize: '₹10,000' },
];
