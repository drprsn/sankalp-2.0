/**
 * ============================================================
 *  SANKALP 2.0 — SINGLE SOURCE OF TRUTH FOR ALL EVENT FACTS
 *  Edit this file (and src/data/team.ts) to update the site.
 *  All times are Indian Standard Time (IST, +05:30).
 * ============================================================
 */

/**
 * Google Apps Script web-app URL (see apps-script/README.md).
 * When set, the website registration form, status check, admin panel and
 * live settings all work. When empty, the site uses the values in this file.
 */
export const API_URL = 'https://script.google.com/macros/s/AKfycbyyPAN08n-4QSHOXmwj-4iVIln5aLP6lous8phcFYXriVpv6bKRf5yXqGPxilLMSwOB/exec';

export const LINKS = {
  /** Google Form for team registration + Round 1 PPT upload. Leave '' to show "Opening soon". */
  registration: '',
  /** Screening problem statements (PDF / Drive link). */
  problemStatements: '',
  /** Round 1 PPT template (put the file in /public/docs and use '/docs/round1-template.pptx'). */
  pptTemplate: '/docs/SANKALP-2.0-Round1-PPT-Template.pptx',
  /** Consent letter format for the overnight stay. */
  consentLetter: '',
  /** Rulebook PDF (optional). */
  rulebook: '',
  email: 'sankalpmvgrce@gmail.com',
  instagram: 'https://www.instagram.com/mvgr_sankalp/',
  /** Last edition's website. */
  previousEdition: 'https://sankalp2025.vercel.app/',
  map: 'https://www.google.com/maps/search/?api=1&query=MVGR+College+of+Engineering+Vizianagaram',
};

export const EVENT = {
  name: 'SANKALP 2.0',
  tagline: 'Build what matters.',
  format: '24-hour offline software hackathon',
  organiser: 'MVGRCE(A)',
  institution: 'Maharaj Vijayaram Gajapathi Raj College of Engineering (Autonomous)',
  short: 'MVGRCE(A)',
  heroLead: '24 hours. One problem. One team from any department. Build a working solution from scratch at MVGRCE(A)’s flagship offline software hackathon.',
  aboutLead: 'SANKALP is the 24-hour offline software hackathon of Maharaj Vijayaram Gajapathi Raj College of Engineering (Autonomous). It is not tied to any one branch: students from every department and year team up, mix their skills and build a working software solution to a real problem — from scratch, on campus, through the night.',
  changeRequestsCloseAt: '2027-01-05T23:59:59+05:30',
  city: 'Vizianagaram, Andhra Pradesh',
  partner: { name: 'HackerRank', logo: '/logos/hackerrank-logo-white.png', label: 'In collaboration with' },
  datesLabel: '8–9 January 2027',
  start: '2027-01-08T14:00:00+05:30', // Friday 2:00 PM — hour 0
  end: '2027-01-09T14:00:00+05:30', // Saturday 2:00 PM — hour 24 (code freeze)
  registrationOpens: '2026-11-30T00:00:00+05:30',
  registrationCloses: '2026-12-14T23:59:59+05:30',
  resultsPublishAt: '2026-12-18T10:00:00+05:30', // shortlist becomes visible
  dayRevealAt: '2027-01-08T13:40:00+05:30', // event-day problem statements revealed
  logo: '/logos/sankalp-logo.webp',
  logoSmall: '/logos/sankalp-logo-sm.webp',
  registrationPaused: false,
  introEnabled: true, // poster intro screen
  footerTagline: 'Twenty-four hours. One team. One idea. When we push the code, the bugs step aside. Mind it!',
  teamSize: { min: 2, max: 4 },
  feePerParticipant: 600, // Round 2 only, payable after shortlisting
  prizePool: 30000,
  prizeNote: 'The prize pool may increase depending on the number of participants.',
  eligibility: 'MVGR College of Engineering students — any year, any department',
  departments: ['CSE', 'DE', 'IECT', 'ECE', 'ME', 'EEE', 'Chemical Engineering', 'Civil Engineering'],
  venue: 'CSE laboratories, MVGR College of Engineering, Vizianagaram',
};

export type DateItem = { title: string; start: string; end: string; detail?: string; highlight?: boolean };

/** Key dates — taken from the approved schedule. */
export const KEY_DATES: DateItem[] = [
  { title: 'Registration opens; screening problem statements published', start: '2026-11-30T00:00:00+05:30', end: '2026-11-30T23:59:59+05:30' },
  { title: 'Registration and PPT submission', detail: 'Closes 14 Dec, 11:59 PM. Late entries are not accepted.', start: '2026-11-30T00:00:00+05:30', end: '2026-12-14T23:59:59+05:30', highlight: true },
  { title: 'Screening of presentations by industry experts', start: '2026-12-15T00:00:00+05:30', end: '2026-12-17T23:59:59+05:30' },
  { title: 'Shortlisted teams announced', detail: 'By official email and in the official WhatsApp group.', start: '2026-12-18T00:00:00+05:30', end: '2026-12-18T23:59:59+05:30' },
  { title: 'Fee payment by shortlisted teams', detail: 'One combined payment per team. Closes 23 Dec, 11:59 PM.', start: '2026-12-18T00:00:00+05:30', end: '2026-12-23T23:59:59+05:30', highlight: true },
  { title: 'Unpaid places offered to waitlisted teams', start: '2026-12-24T00:00:00+05:30', end: '2026-12-26T23:59:59+05:30' },
  { title: 'Event confirmed (go / no-go)', start: '2026-12-28T00:00:00+05:30', end: '2026-12-28T23:59:59+05:30' },
  { title: 'Final team list, reporting instructions and consent forms sent', start: '2026-12-29T00:00:00+05:30', end: '2026-12-29T23:59:59+05:30' },
  { title: 'SANKALP 2.0 — the 24-hour hackathon', detail: 'Fri 8 Jan, 2:00 PM → Sat 9 Jan, 2:00 PM', start: '2027-01-08T14:00:00+05:30', end: '2027-01-09T14:00:00+05:30', highlight: true },
  { title: 'Demonstrations, results and valedictory', start: '2027-01-09T14:00:00+05:30', end: '2027-01-09T17:30:00+05:30' },
  { title: 'E-certificates and social media release', start: '2027-01-16T00:00:00+05:30', end: '2027-01-16T23:59:59+05:30' },
];

export type Slot = { time: string; start: string; end: string; title: string; type?: 'milestone' | 'review' | 'food' | 'ceremony' | 'logistics' };

/**
 * Event-day schedule. Anchor times (2:00 PM start, 2:00 PM code freeze) are fixed;
 * the rest are planned and may be fine-tuned by the organisers.
 */
export const SCHEDULE: { day: string; date: string; slots: Slot[] }[] = [
  {
    day: 'Day 1',
    date: 'Friday, 8 January 2027',
    slots: [
      { time: '11:00 AM', start: '2027-01-08T11:00:00+05:30', end: '2027-01-08T12:30:00+05:30', title: 'Reporting, check-in, ID verification, consent forms, kits and lab allotment', type: 'logistics' },
      { time: '12:30 PM', start: '2027-01-08T12:30:00+05:30', end: '2027-01-08T13:15:00+05:30', title: 'Lunch', type: 'food' },
      { time: '1:15 PM', start: '2027-01-08T13:15:00+05:30', end: '2027-01-08T13:40:00+05:30', title: 'Inauguration', type: 'ceremony' },
      { time: '1:40 PM', start: '2027-01-08T13:40:00+05:30', end: '2027-01-08T14:00:00+05:30', title: 'Briefing on rules · problem statements released · each team picks one', type: 'logistics' },
      { time: '2:00 PM', start: '2027-01-08T14:00:00+05:30', end: '2027-01-08T14:30:00+05:30', title: 'Hour 0 — development begins', type: 'milestone' },
      { time: '5:00 PM', start: '2027-01-08T17:00:00+05:30', end: '2027-01-08T17:30:00+05:30', title: 'Evening tea and snacks', type: 'food' },
      { time: '6:00 PM', start: '2027-01-08T18:00:00+05:30', end: '2027-01-08T19:00:00+05:30', title: 'Review 1 with mentoring', type: 'review' },
      { time: '8:30 PM', start: '2027-01-08T20:30:00+05:30', end: '2027-01-08T21:30:00+05:30', title: 'Dinner (in batches)', type: 'food' },
      { time: '11:00 PM', start: '2027-01-08T23:00:00+05:30', end: '2027-01-09T00:00:00+05:30', title: 'Review 2 with mentoring', type: 'review' },
    ],
  },
  {
    day: 'Day 2',
    date: 'Saturday, 9 January 2027',
    slots: [
      { time: '12:30 AM', start: '2027-01-09T00:30:00+05:30', end: '2027-01-09T01:00:00+05:30', title: 'Midnight snack', type: 'food' },
      { time: '4:00 AM', start: '2027-01-09T04:00:00+05:30', end: '2027-01-09T05:00:00+05:30', title: 'Review 3 with mentoring', type: 'review' },
      { time: '6:00 AM', start: '2027-01-09T06:00:00+05:30', end: '2027-01-09T06:30:00+05:30', title: 'Morning tea', type: 'food' },
      { time: '8:00 AM', start: '2027-01-09T08:00:00+05:30', end: '2027-01-09T09:00:00+05:30', title: 'Breakfast (in batches)', type: 'food' },
      { time: '10:00 AM', start: '2027-01-09T10:00:00+05:30', end: '2027-01-09T11:00:00+05:30', title: 'Review 4 — final progress check', type: 'review' },
      { time: '12:30 PM', start: '2027-01-09T12:30:00+05:30', end: '2027-01-09T13:30:00+05:30', title: 'Lunch (in batches, building continues)', type: 'food' },
      { time: '2:00 PM', start: '2027-01-09T14:00:00+05:30', end: '2027-01-09T14:15:00+05:30', title: 'Hour 24 — code freeze · GitHub links submitted', type: 'milestone' },
      { time: '2:15 PM', start: '2027-01-09T14:15:00+05:30', end: '2027-01-09T16:30:00+05:30', title: 'Final demonstrations and judging', type: 'review' },
      { time: '4:30 PM', start: '2027-01-09T16:30:00+05:30', end: '2027-01-09T17:30:00+05:30', title: 'Valedictory and prize distribution', type: 'ceremony' },
    ],
  },
];

export const CRITERIA = {
  round1: {
    label: 'Round 1 · Screening (PPT)',
    items: [
      ['Problem understanding', 25],
      ['Feasibility of the solution', 25],
      ['Technical approach and execution', 20],
      ['Innovation and originality', 20],
      ['Presentation', 10],
    ] as [string, number][],
  },
  final: {
    label: 'Final round · Working prototype',
    items: [
      ['Problem understanding', 15],
      ['Technical approach and execution', 25],
      ['Innovation and originality', 25],
      ['Functionality and usability', 20],
      ['Presentation and demonstration', 15],
    ] as [string, number][],
  },
};

export const PPT_STRUCTURE = [
  'Title · team name and members',
  'Problem statement chosen (ID + title)',
  'The problem and why it matters',
  'Our solution and key features',
  'Technology stack and architecture',
  'Feasibility and 24-hour build plan',
  'Innovation, impact, screenshots (optional)',
];

export const RULE_GROUPS: { title: string; icon: string; points: string[] }[] = [
  {
    title: 'Team and registration',
    icon: 'users',
    points: [
      'Teams have 2 to 4 members. Cross-department and cross-year teams are allowed.',
      'Only the team leader registers. Proof for every member: roll number and college ID card.',
      'Each participant can be in only one team. The team name or one member can be changed only once, through a request by the team leader approved by the organisers.',
    ],
  },
  {
    title: 'Round 1 — online screening (free)',
    icon: 'presentation',
    points: [
      'Pick one screening problem statement from the website and submit a PPT (6–7 slides, official template) by 14 Dec, 11:59 PM.',
      'A working project is not needed for screening. Plagiarised or copied content is rejected.',
      'Industry experts evaluate the PPTs. Results come by official email. Shortlisting decisions are final.',
    ],
  },
  {
    title: 'Round 2 — payment',
    icon: 'wallet',
    points: [
      'Only shortlisted teams pay, through the official link, as one combined payment by the team leader.',
      'A team’s place is confirmed only after payment. Unpaid places go to waitlisted teams.',
      'Once the event is confirmed, fees are not refundable. If the event is cancelled, fees are refunded in full.',
      'Shortlisted teams must join the official WhatsApp group.',
    ],
  },
  {
    title: 'Building during the 24 hours',
    icon: 'code',
    points: [
      'Original problem statements are released only on the event day (8 Jan, 1:40 PM) — the same number for every department. Each team picks one and cannot change it.',
      'All code must be written during the 24 hours. The Round 1 project, past projects and pre-built systems are not allowed.',
      'Any language or framework is allowed. Open-source libraries are allowed with credit.',
      'AI tools are allowed, but every member must understand and be able to explain the work.',
    ],
  },
  {
    title: 'At the venue',
    icon: 'map',
    points: [
      'At least half of each team must be present at all times. The whole team may not leave the venue together.',
      'Carry your college ID card and a consent letter signed by a parent or guardian for the overnight stay.',
      'Movement is limited to allotted areas. No food or drinks inside laboratories.',
      'Organisers are not responsible for personal belongings.',
    ],
  },
  {
    title: 'Submission and judging',
    icon: 'trophy',
    points: [
      'Submit source code, a GitHub repository link (mandatory) and a working prototype at code freeze (Sat, 2:00 PM).',
      'Give a final demonstration with explanation. Code ownership stays with the team.',
      'Decisions of the judges and organisers are final and binding.',
    ],
  },
  {
    title: 'Conduct',
    icon: 'shield',
    points: [
      'Misconduct, damage to property, misrepresenting work or trying to influence judges leads to disqualification.',
      'Professionalism, respect, inclusivity and ethical behaviour are expected from everyone.',
      'The organising committee may modify rules if needed.',
    ],
  },
];

export const FACILITIES = [
  { title: 'All meals covered', text: 'Lunch, evening tea, dinner, midnight snack, morning tea, breakfast and lunch again.', icon: 'utensils' },
  { title: 'Power and internet', text: 'Continuous power with generator backup and a backup internet connection.', icon: 'zap' },
  { title: 'Rest areas', text: 'Classroom rest areas through the night, with separate rooms for women.', icon: 'bed' },
  { title: 'Mentoring', text: 'Four reviews where judges also mentor your team.', icon: 'sparkles' },
  { title: 'Safety', text: 'First aid at the help desk, ambulance on call, and a woman faculty member on duty all night.', icon: 'heart' },
  { title: 'Kit and certificate', text: 'ID card with lanyard, notepad, pen and a participation certificate.', icon: 'badge' },
];

export const BRING_LIST = [
  'Laptop and charger (every member)',
  'Extension board (recommended)',
  'College ID card',
  'Signed parent/guardian consent letter',
  'Water bottle and personal items',
  'A GitHub account ready before the event',
];

export const FAQ: { q: string; a: string; tag: string }[] = [
  { tag: 'Registration', q: 'Is registration free?', a: 'Yes. Registration and Round 1 screening are free. Only shortlisted teams pay ₹600 per participant for Round 2.' },
  { tag: 'Registration', q: 'Who can participate?', a: 'Students of MVGR College of Engineering from any year and any department.' },
  { tag: 'Registration', q: 'How many members can a team have?', a: 'Each team must have 2 to 4 members.' },
  { tag: 'Registration', q: 'Can students from different departments or years form a team?', a: 'Yes. Cross-department and cross-year teams are allowed.' },
  { tag: 'Registration', q: 'Can one student be in more than one team?', a: 'No. Each participant can be in only one team.' },
  { tag: 'Registration', q: 'Can we change team members after registering?', a: 'Only once. The team leader can request to change the team name or replace one member (Register → Request a change). The change applies only after the organisers approve it; if rejected, nothing changes.' },
  { tag: 'Registration', q: 'What proof is needed?', a: 'The roll number and a photo of the college ID card for every member. The Team ID (like SANKALP214) is emailed to all members after registration.' },
  { tag: 'Round 1', q: 'Do we choose the Round 1 problem from the list?', a: 'Yes. Choose one of the screening problem statements in the Problems section and write its ID (for example SK-CSE-01) on slide 2 of the official PPT template.' },
  { tag: 'Round 1', q: 'Does Round 1 need a working project?', a: 'No. A clear idea, approach and plan in the 7-slide template is enough. Screenshots or links are optional.' },
  { tag: 'Event day', q: 'Will the event-day problem be the same as our Round 1 problem?', a: 'No. Original problem statements are revealed only on 8 January at 1:40 PM, with the same number for every department. Each team picks one fresh problem.' },
  { tag: 'Round 1', q: 'Can a CSE team pick a Civil or Mechanical problem statement?', a: 'Yes. Any team from any department can choose any problem statement. Department tags only show which backgrounds may help.' },
  { tag: 'Round 1', q: 'Where can I see if my team is shortlisted?', a: 'In the Results section of this website from 18 December (team name and team leader), and by official email.' },
  { tag: 'Round 1', q: 'Who evaluates the PPTs?', a: 'Industry experts screen the presentations from 15 to 17 December 2026.' },
  { tag: 'Round 1', q: 'When are results announced?', a: 'Shortlisted teams are announced on 18 December 2026 by official email.' },
  { tag: 'Payment', q: 'How do we pay?', a: 'The team leader pays one combined amount (₹600 × members) through the official payment link between 18 and 23 December.' },
  { tag: 'Payment', q: 'What if we miss the payment deadline?', a: 'Unpaid places are offered to waitlisted teams between 24 and 26 December.' },
  { tag: 'Payment', q: 'Is the fee refundable?', a: 'Only if the event is cancelled. Once the event is confirmed on 28 December, fees are not refundable.' },
  { tag: 'Event day', q: 'When does the hackathon start and end?', a: 'Hour 0 is Friday 8 January at 2:00 PM. Code freeze is Saturday 9 January at 2:00 PM. Reporting starts at 11:00 AM on Friday.' },
  { tag: 'Event day', q: 'Can we reuse our Round 1 project?', a: 'No. All code must be written during the 24 hours on a new problem statement.' },
  { tag: 'Event day', q: 'Can we use AI tools?', a: 'Yes, but every member must understand and be able to explain the work.' },
  { tag: 'Event day', q: 'Can the team leave the venue?', a: 'At least half the team must be present at all times. The whole team may not leave together.' },
  { tag: 'Event day', q: 'Is food provided?', a: 'Yes. All meals and snacks are provided through the event.' },
  { tag: 'Event day', q: 'Where do we sleep?', a: 'Classroom rest areas are available, with separate rooms for women.' },
  { tag: 'Event day', q: 'What must we submit?', a: 'Source code, a GitHub repository link, a working prototype, and a live demonstration with explanation.' },
  { tag: 'After', q: 'Will we get certificates?', a: 'Yes. E-certificates are released by 16 January 2027.' },
];

export const NAV = [
  { label: 'About', href: '#about' },
  { label: 'Dates', href: '#timeline' },
  { label: 'Problems', href: '#problems' },
  { label: 'Register', href: '#register' },
  { label: 'Results', href: '#results' },
  { label: 'Schedule', href: '#schedule' },
  { label: 'Prizes', href: '#prizes' },
  { label: 'Gallery', href: '#gallery' },
  { label: 'Team', href: '#team' },
  { label: 'FAQ', href: '#faq' },
];
