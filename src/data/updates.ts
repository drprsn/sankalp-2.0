/**
 * ============================================================
 *  ANNOUNCEMENTS — newest first. Each shows only after its `date`.
 *  The newest visible one also appears in the bar at the top.
 * ============================================================
 */
export type Update = { date: string; title: string; text?: string; link?: { label: string; href: string }; important?: boolean };

export const UPDATES: Update[] = [
  { date: '2027-01-09T17:30:00+05:30', title: 'Results announced — congratulations to all teams!', text: 'See the winners in the Prizes section. E-certificates by 16 Jan.', link: { label: 'View winners', href: '#prizes' } },
  { date: '2027-01-08T14:00:00+05:30', title: 'SANKALP 2.0 is LIVE — Hour 0 has begun', link: { label: 'Live schedule', href: '#schedule' }, important: true },
  { date: '2026-12-29T10:00:00+05:30', title: 'Final team list, reporting instructions and consent forms sent by email', text: 'Report at 11:00 AM on Fri 8 Jan with college ID and the signed consent letter.' },
  { date: '2026-12-24T00:00:00+05:30', title: 'Unpaid places now offered to waitlisted teams (24–26 Dec)', link: { label: 'Check waitlist', href: '#results' } },
  { date: '2026-12-18T10:00:00+05:30', title: 'Round 1 results are out — shortlisted teams announced', text: 'Shortlisted teams: pay the fee by 23 Dec, 11:59 PM, and join the official WhatsApp group.', link: { label: 'See shortlist', href: '#results' }, important: true },
  { date: '2026-12-15T00:00:00+05:30', title: 'Registrations closed. Industry experts are screening presentations (15–17 Dec).' },
  { date: '2026-11-30T00:00:00+05:30', title: 'Registrations open — screening problem statements published', text: 'Pick one problem statement and submit your 6–7 slide PPT by 14 Dec, 11:59 PM.', link: { label: 'Problem statements', href: '#problems' }, important: true },
];
