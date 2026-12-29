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
export const API_URL = 'https://script.google.com/macros/s/AKfycbxgsh-1eN-7bfVl0Y9OC_o-C5L6yXYUxbaLWoR31cKekoYwA1bNVzLTi4AgCEp-nkY9KA/exec';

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
  email: 'sankalp@mvgrce.edu.in',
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
  heroLead: 'A 24-hour offline hackathon where students from every department team up, pick a real-world problem and turn their idea into a working solution — with AI tools welcome.',
  aboutLead: 'SANKALP is the 24-hour offline software hackathon of Maharaj Vijayaram Gajapathi Raj College of Engineering (Autonomous). Teams of 2–4 students from any department and any year choose a problem, understand it deeply, and build a working prototype on campus through the night. Registration closes on {closes}.',
  changeRequestsCloseAt: '2027-01-05T23:59:59+05:30',
  city: 'Vizianagaram, Andhra Pradesh',
  partner: { name: 'HackerRank', logo: '/logos/hackerrank-logo.png', label: 'In collaboration with' },
  associate: { name: "Institution's Innovation Council (IIC)", logo: '/logos/iic-logo.png', label: 'In association with' },
  datesLabel: '8–9 January 2027',
  start: '2027-01-08T14:00:00+05:30', // Friday 2:00 PM — hour 0
  end: '2027-01-09T14:00:00+05:30', // Saturday 2:00 PM — hour 24 (code freeze)
  registrationOpens: '2026-12-10T00:00:00+05:30',
  registrationCloses: '2026-12-19T23:59:59+05:30',
  resultsPublishAt: '2026-12-21T10:00:00+05:30', // shortlist becomes visible
  dayRevealAt: '2027-01-08T14:00:00+05:30', // event-day problem statements open in the team dashboard
  daySelectMinutes: 50, // minutes the teams get to choose their event-day problem (admin can change)
  logo: '/logos/sankalp-logo.webp',
  logoSmall: '/logos/sankalp-logo-sm.webp',
  registrationPaused: false,
  registrationForceOpen: false, // admin switch: open the form now, ignoring dates (testing)
  mentorChoiceEnabled: true, // teams may pick an optional Round 1 mentor
  mentorCap: 2, // max teams per mentor (admin can change per person)
  showSubmissions: false, // admin switch: list submitted teams on the website
  showEventScores: false, // admin switch: show event-day marks (rounds 1–3) for shortlisted teams
  introEnabled: true, // poster intro screen
  footerTagline: 'Twenty-four hours. One team. One idea. When we push the code, the bugs step aside. Mind it!',
  teamSize: { min: 2, max: 4 },
  feePerParticipant: 600, // Round 2 only, payable after shortlisting
  prizePool: 30000,
  prizeNote: 'The prize pool may increase with the number of confirmed registrations (shortlisted teams that pay the fee). Your registration and seat are confirmed only after payment.',
  eligibility: 'MVGR College of Engineering students — any year, any department',
  departments: ['CSE', 'DE', 'IECT', 'ECE', 'ME', 'EEE', 'CHEM', 'CIVIL', 'MBA'] as string[], // admin: Settings → Departments (deptList) can replace this
  venue: 'CSE laboratories, MVGR College of Engineering, Vizianagaram',
  // Fee payment on the website (Admin → Settings → Fee payment). Shown only when the admin turns it on; manual verification.
  paymentEnabled: false as boolean | string,
  paymentShowQr: true as boolean | string,
  paymentQr: '', // QR code image uploaded by the admin
  paymentQrText: '', // what the uploaded QR says (read in the admin panel), drawn again sharp on the website
  paymentUpiId: '',
  paymentPayee: '',
  paymentShowBank: false, // show bank account details for net banking (NEFT / IMPS / RTGS)
  paymentBankName: '', paymentBankHolder: '', paymentBankAccount: '', paymentBankIfsc: '', paymentBankBranch: '',
  paymentUpiLabel: '', // e.g. PhonePe — shown above QR 1 when there is more than one QR
  paymentAccounts: [] as { payee: string; upiId: string; label?: string; qr?: string; asIs?: boolean }[], // more UPI accounts; each gets its own QR code on the website
  paymentNote: '',
  paymentClosesAt: '2026-12-28T23:59:59+05:30',
  /** Home-page countdown: end of the "waitlisted teams can pay" stage, and an optional custom countdown set by the admin. */
  waitlistClosesAt: '2026-12-28T23:59:59+05:30',
  countdownTo: '',
  countdownLabel: '',
  countdownStatus: '',
  paymentAllowWaitlisted: false as boolean | string,
  // One-time PPT re-upload after admin approval
  pptChangeEnabled: true as boolean | string,
  // Team leaders may ask to drop out (email OTP + admin approval)
  dropEnabled: false as boolean | string,
  pptChangeCloseAt: '2026-12-19T23:59:59+05:30',
  pptUploadCloseAt: '2026-12-20T09:00:00+05:30',
};

export type DateItem = { title: string; start: string; end: string; detail?: string; highlight?: boolean };

/** Key dates — taken from the approved schedule. */
export const KEY_DATES: DateItem[] = [
  { title: 'Registration opens; screening problem statements published', start: '2026-12-10T00:00:00+05:30', end: '2026-12-10T23:59:59+05:30' },
  { title: 'Registration and PPT submission', detail: 'Closes 19 Dec, 11:59 PM. Late entries are not accepted.', start: '2026-12-10T00:00:00+05:30', end: '2026-12-19T23:59:59+05:30', highlight: true },
  { title: 'Screening of presentations by industry experts', start: '2026-12-20T00:00:00+05:30', end: '2026-12-20T23:59:59+05:30' },
  { title: 'Shortlisted teams announced', detail: 'On this website, by email to the team leader, with the official WhatsApp group link.', start: '2026-12-21T00:00:00+05:30', end: '2026-12-21T23:59:59+05:30' },
  { title: 'Fee payment by shortlisted teams', detail: 'One combined payment per team. Closes 25 Dec, 11:59 PM.', start: '2026-12-21T00:00:00+05:30', end: '2026-12-25T23:59:59+05:30', highlight: true },
  { title: 'Unpaid places offered to waitlisted teams', start: '2026-12-26T00:00:00+05:30', end: '2026-12-28T23:59:59+05:30' },
  { title: 'Event confirmed (go / no-go)', start: '2026-12-29T00:00:00+05:30', end: '2026-12-29T23:59:59+05:30' },
  { title: 'Final team list, reporting instructions and consent forms sent', start: '2026-12-30T00:00:00+05:30', end: '2026-12-30T23:59:59+05:30' },
  { title: 'SANKALP 2.0 — the 24-hour hackathon', detail: 'Fri 8 Jan, 2:00 PM → Sat 9 Jan, 2:00 PM · Round 2A, 2B and the Grand Finale', start: '2027-01-08T14:00:00+05:30', end: '2027-01-09T14:00:00+05:30', highlight: true },
  { title: 'Round 2C Grand Finale, results and valedictory', start: '2027-01-09T14:00:00+05:30', end: '2027-01-09T17:30:00+05:30' },
  { title: 'E-certificates and social media release', start: '2027-01-16T00:00:00+05:30', end: '2027-01-16T23:59:59+05:30' },
];

export type Slot = { time: string; start: string; end: string; title: string; type?: 'milestone' | 'review' | 'food' | 'ceremony' | 'logistics' | 'workshop' };

/**
 * Event-day schedule. Anchor times (2:00 PM start, 2:00 PM code freeze) are fixed;
 * the rest are planned and may be fine-tuned by the organisers.
 */
export const SCHEDULE: { day: string; date: string; slots: Slot[] }[] = [
  {
    day: 'Day 1',
    date: 'Friday, 8 January 2027',
    slots: [
      { time: '1:00 PM', start: '2027-01-08T13:00:00+05:30', end: '2027-01-08T13:30:00+05:30', title: 'Reporting, check-in, ID verification, consent forms, kits and lab allotment (please have lunch before reporting)', type: 'logistics' },
      { time: '1:30 PM', start: '2027-01-08T13:30:00+05:30', end: '2027-01-08T14:00:00+05:30', title: 'Inauguration (1:30 – 2:00 PM)', type: 'ceremony' },
      { time: '2:00 PM', start: '2027-01-08T14:00:00+05:30', end: '2027-01-08T14:10:00+05:30', title: 'Hour 0 — the 24-hour hackathon begins · short briefing on rules · problem statements released', type: 'milestone' },
      { time: '2:50 PM', start: '2027-01-08T14:50:00+05:30', end: '2027-01-08T15:00:00+05:30', title: 'Problem selection closes — each team picks one on the team dashboard', type: 'logistics' },
      { time: '3:00 PM', start: '2027-01-08T15:00:00+05:30', end: '2027-01-08T17:00:00+05:30', title: 'GLITCH workshop · AI UX Design by D&Dev (3:00 – 5:00 PM)', type: 'workshop' },
      { time: '5:00 PM', start: '2027-01-08T17:00:00+05:30', end: '2027-01-08T17:30:00+05:30', title: 'Evening tea and snacks', type: 'food' },
      { time: '6:00 PM', start: '2027-01-08T18:00:00+05:30', end: '2027-01-08T20:00:00+05:30', title: 'Round 2A · Concept Review (evaluation by mentors, 6:00 – 8:00 PM)', type: 'review' },
      { time: '8:30 PM', start: '2027-01-08T20:30:00+05:30', end: '2027-01-08T21:30:00+05:30', title: 'Dinner (in batches)', type: 'food' },
      { time: '11:30 PM', start: '2027-01-08T23:30:00+05:30', end: '2027-01-09T01:30:00+05:30', title: 'Round 2B · Build Review (evaluation by mentors, till 1:30 AM)', type: 'review' },
    ],
  },
  {
    day: 'Day 2',
    date: 'Saturday, 9 January 2027',
    slots: [
      { time: '12:30 AM', start: '2027-01-09T00:30:00+05:30', end: '2027-01-09T01:00:00+05:30', title: 'Midnight snacks and coffee', type: 'food' },
      { time: '4:00 AM', start: '2027-01-09T04:00:00+05:30', end: '2027-01-09T05:00:00+05:30', title: 'Mentor walk-around (no marks) — anyone stuck?', type: 'logistics' },
      { time: '7:30 AM', start: '2027-01-09T07:30:00+05:30', end: '2027-01-09T08:30:00+05:30', title: 'Breakfast (in batches)', type: 'food' },
      { time: '10:00 AM', start: '2027-01-09T10:00:00+05:30', end: '2027-01-09T10:30:00+05:30', title: 'Tea · final code push opens on the team dashboard', type: 'food' },
      { time: '10:30 AM', start: '2027-01-09T10:30:00+05:30', end: '2027-01-09T11:30:00+05:30', title: 'Mentor walk-around (no marks)', type: 'logistics' },
      { time: '12:30 PM', start: '2027-01-09T12:30:00+05:30', end: '2027-01-09T13:30:00+05:30', title: 'Lunch (in batches, building continues)', type: 'food' },
      { time: '2:00 PM', start: '2027-01-09T14:00:00+05:30', end: '2027-01-09T14:15:00+05:30', title: 'Hour 24 — code freeze · final GitHub link on the team dashboard', type: 'milestone' },
      { time: '2:15 PM', start: '2027-01-09T14:15:00+05:30', end: '2027-01-09T16:30:00+05:30', title: 'Round 2C · Grand Finale — pitch, live demo and Q&A before the jury', type: 'review' },
      { time: '4:30 PM', start: '2027-01-09T16:30:00+05:30', end: '2027-01-09T17:30:00+05:30', title: 'Valedictory and prize distribution', type: 'ceremony' },
    ],
  },
];

export const CRITERIA = {
  round1: {
    label: 'Round 1 · Online screening · 50',
    items: [
      ['Problem understanding', 12],
      ['Feasibility of the solution', 12],
      ['Use of technology in the solution', 10],
      ['Innovation and originality', 10],
      ['Presentation quality', 6],
    ] as [string, number][],
  },
  day1: {
    label: 'Round 2A · Concept Review · 15',
    items: [
      ['Problem understanding and domain insight', 6],
      ['Scope: the one feature (MVC) to build', 5],
      ['Team roles and plan, incl. AI tools', 4],
    ] as [string, number][],
  },
  day2: {
    label: 'Round 2B · Build Review · 5',
    items: [
      ['Core flow working (even roughly)', 3],
      ['Progress against the plan', 2],
    ] as [string, number][],
  },
  final: {
    label: 'Round 2C · Grand Finale · 80',
    items: [
      ['Presentation and pitch clarity', 15],
      ['Explanation and Q&A by every member (incl. AI use)', 15],
      ['Problem–solution fit and impact', 15],
      ['Innovation and usefulness', 15],
      ['Working prototype and demo', 20],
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
      'Pick one screening problem statement from the website and submit a PPT (6–7 slides, official template) by 19 Dec, 11:59 PM.',
      'A working project is not needed for screening. Plagiarised or copied content is rejected.',
      'Industry experts evaluate the PPTs. Results come by official email. Shortlisting decisions are final.',
    ],
  },
  {
    title: 'Round 2 — payment',
    icon: 'wallet',
    points: [
      'Only shortlisted teams pay, through the official link, as one combined payment by the team leader.',
      'Your registration and seat for SANKALP 2.0 are confirmed only after the fee is paid. Unpaid seats are offered to waitlisted teams in the order of Round 1 marks.',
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
      'Vibe coding is allowed: AI tools (Copilot, Claude, ChatGPT, Cursor and others) are welcome, but every member must understand and be able to explain the work. Judges may ask you to walk through or change the working code.',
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
  { title: 'Food covered', text: '8 Jan: evening tea and snacks, dinner, midnight snacks and coffee. 9 Jan: breakfast, tea and lunch. (Have lunch before reporting on 8 Jan.)', icon: 'utensils' },
  { title: 'Power and internet', text: 'Continuous power with generator backup and a backup internet connection.', icon: 'zap' },
  { title: 'Rest areas', text: 'Classroom rest areas through the night, with separate rooms for women.', icon: 'bed' },
  { title: 'Mentoring', text: 'Three evaluation rounds with mentoring, plus mentor walk-arounds through the night.', icon: 'sparkles' },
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
  { tag: 'Registration', q: 'Who can take part? Can students from other colleges join?', a: 'SANKALP 2.0 is an internal hackathon. It is open only to current students of MVGR College of Engineering (A), from any department and any year. Students of other colleges cannot take part, and every team member must show a valid MVGR college ID card.' },
  { tag: 'Registration', q: 'Is registration free?', a: 'Yes. Registration and Round 1 screening are free. Only shortlisted teams pay ₹600 per participant for Round 2.' },
  { tag: 'Registration', q: 'How many members can a team have?', a: 'Each team must have 2 to 4 members.' },
  { tag: 'Registration', q: 'Can students from different departments or years form a team?', a: 'Yes. Cross-department and cross-year teams are allowed.' },
  { tag: 'Registration', q: 'Can one student be in more than one team?', a: 'No. Each participant can be in only one team.' },
  { tag: 'Registration', q: 'Can we change team members after registering?', a: 'Only once. The team leader can request to change the team name or replace one member (Register → Request a change). The change applies only after the organisers approve it; if rejected, nothing changes.' },
  { tag: 'Registration', q: 'What proof is needed?', a: 'The roll number and a photo of the college ID card for every member. The Team ID (like SANKALP214) is emailed to all members after registration.' },
  { tag: 'Round 1', q: 'Do we choose the Round 1 problem from the list?', a: 'Yes. Choose one of the screening problem statements in the Problems section and write its ID (for example SK-CSE-01) on slide 2 of the official PPT template.' },
  { tag: 'Round 1', q: 'Does Round 1 need a working project?', a: 'No. Round 1 needs no coding at all. Each screening problem joins a department’s field with technology; explain your solution idea, approach and plan in the 7-slide template. Screenshots or links are optional. You may take help from a faculty mentor of any department, but it is not mandatory.' },
  { tag: 'Event day', q: 'Will the event-day problem be the same as our Round 1 problem?', a: 'No. Original problem statements are revealed only on 8 January at 1:40 PM, with the same number for every department. Each team picks one fresh problem.' },
  { tag: 'Round 1', q: 'Can a CSE team pick a Civil or Mechanical problem statement?', a: 'Yes. Any team from any department can choose any problem statement. Department tags only show which backgrounds may help.' },
  { tag: 'Round 1', q: 'Where can I see if my team is shortlisted?', a: 'In the Results section of this website from 21 December (team name and team leader), and by official email.' },
  { tag: 'Round 1', q: 'Who evaluates the PPTs?', a: 'Industry experts screen the presentations on 20 December 2026, after registration closes on 19 December 2026 at 11:59 PM.' },
  { tag: 'Round 1', q: 'When are results announced?', a: 'Shortlisted teams are announced on 21 December 2026 on this website and by email to the team leader, with the WhatsApp group link.' },
  { tag: 'Event day', q: 'Is vibe coding allowed?', a: 'Yes. AI tools are allowed and welcome, so students who are not strong coders get an equal chance. Every member must understand the solution — judges may ask you to explain or change the working code. Most marks in the final round go to presentation, explanation and impact.' },
  { tag: 'Event day', q: 'How are teams evaluated on the event day?', a: 'Round 2 has three parts, 100 marks: 2A Concept Review (15, evening, by faculty mentors), 2B Build Review (5, midnight, by faculty mentors) and 2C Grand Finale (80, before the expert jury). Teams also post progress updates and the final GitHub link on the team dashboard.' },
  { tag: 'Payment', q: 'How do we pay?', a: 'The team leader pays one combined amount (₹600 × members) through the official payment link between 21 and 25 December.' },
  { tag: 'Payment', q: 'What if we miss the payment deadline?', a: 'Unpaid places are offered to waitlisted teams between 26 and 28 December.' },
  { tag: 'Payment', q: 'Is the fee refundable?', a: 'Only if the event is cancelled. Once the event is confirmed on 28 December, fees are not refundable.' },
  { tag: 'Event day', q: 'When does the hackathon start and end?', a: 'Hour 0 is Friday 8 January at 2:00 PM. Code freeze is Saturday 9 January at 2:00 PM. Reporting starts at 1:00 PM on Friday (please have lunch before you come).' },
  { tag: 'Event day', q: 'Can we reuse our Round 1 project?', a: 'No. All code must be written during the 24 hours on a new problem statement.' },
  { tag: 'Event day', q: 'Can we use AI tools?', a: 'Yes, but every member must understand and be able to explain the work.' },
  { tag: 'Event day', q: 'Can the team leave the venue?', a: 'At least half the team must be present at all times. The whole team may not leave together.' },
  { tag: 'Event day', q: 'Is food provided?', a: 'Yes. On 8 Jan: evening tea and snacks, dinner, and midnight snacks with coffee. On 9 Jan: breakfast, tea and lunch. Lunch is not provided on 8 Jan, so please eat before reporting at 1:00 PM.' },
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
  { label: 'Judges', href: '#experts' },
  { label: 'Team', href: '#team' },
  { label: 'FAQ', href: '#faq' },
];
