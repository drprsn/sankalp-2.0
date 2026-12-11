/**
 * Small content blocks that the admin can edit (Admin → Content).
 * icon names — mission: idea | team | brain | bot | mic | timer | target | rocket
 *              steps:   form | presentation | wallet | laptop | trophy | users | compass
 * In step text, {fee} becomes the fee per member (e.g. ₹600).
 */
export type Badge = { icon: string; title: string; text: string; color: string };
export type Step = { icon: string; title: string; when: string; text: string };

export const MISSION_BADGES: Badge[] = [
  { icon: 'idea', title: 'Idea → Solution', text: 'Turn your best idea into a proper, working solution.', color: '#F9FFA5' },
  { icon: 'team', title: 'Every branch, one team', text: 'Students from all eight departments innovate and collaborate together.', color: '#FDE68A' },
  { icon: 'brain', title: 'Understand first', text: 'Explore the problem deeply before you build.', color: '#E9E3FF' },
  { icon: 'bot', title: 'Vibe coding allowed', text: 'Build with AI tools — every member must understand and explain the work.', color: '#C5EFFF' },
  { icon: 'mic', title: 'Present with impact', text: 'The final jury carries 60 of 100 marks; presentation and explanation weigh most.', color: '#FFD3B6' },
  { icon: 'timer', title: 'Real-world constraints', text: 'One working prototype, built on campus in 24 hours.', color: '#C8F5D8' },
];

export const ROUND_STEPS: Step[] = [
  { icon: 'form', title: 'Register', when: '10 – 19 Dec', text: 'Team leader fills the form, picks one screening problem statement, can choose an optional faculty mentor, and uploads the PPT made in the official template.' },
  { icon: 'presentation', title: 'Screening', when: '20 Dec', text: 'Judges evaluate every PPT. Shortlisted teams are announced on 21 Dec; the team leader gets the email.' },
  { icon: 'wallet', title: 'Confirm your place', when: '21 – 25 Dec', text: 'Shortlisted teams pay {fee} per member in one payment and join the official WhatsApp group.' },
  { icon: 'laptop', title: 'Hack for 24 hours', when: '8 – 9 Jan', text: 'Original problem statements revealed on the day — same count for every department. Build from scratch, with Concept Review, Build Review and the Grand Finale.' },
  { icon: 'trophy', title: 'Demo & win', when: '9 Jan', text: 'Code freeze at 2:00 PM, submit the GitHub link, present to the final jury, celebrate at the valedictory.' },
];

/** Words scrolling under the hero. */
export const MARQUEE: string[] = ['Build', 'Break', 'Debug', 'Ship', 'Present', 'Win', '24 hours', 'Zero to prototype', 'All departments', 'Free Round 1', 'Mentoring', 'Midnight snacks'];

/** "Are you ready?" checklist (each visitor ticks items on their own device). */
export const CHECKLIST: string[] = [
  'Formed a team of 2–4 members',
  'Chose one screening problem statement',
  'Decided whether we want a Round 1 faculty mentor',
  'Prepared a 6–7 slide PPT',
  'Team leader submitted the registration form by 19 Dec',
  'Team leader checked email on 21 Dec for shortlisting',
  'Paid the team fee by 25 Dec (if shortlisted)',
  'Joined the official WhatsApp group',
  'Got the consent letter signed by parent/guardian',
  'Every member has a GitHub account',
  'Packed laptop, charger, extension board and college ID',
];

/** "Through the years" editions. href "#top" = this site; "2025" link comes from Settings → previous edition link if empty. */
export const EDITIONS: { year: string; name: string; text: string; href: string; current?: boolean }[] = [
  { year: '2025', name: 'SANKALP', text: 'The first edition of MVGR’s 24-hour hackathon.', href: '' },
  { year: '2027', name: 'SANKALP 2.0', text: 'All departments, screening by judges, in collaboration with HackerRank.', href: '#top', current: true },
];

/** Extras provided by the partner (shown under the prize pool). icon: award | cert | sparkles | gift */
export const PARTNER_PERKS: { icon: string; title: string; text: string }[] = [
  { icon: 'award', title: 'SkillUp certifications', text: 'Original HackerRank SkillUp certifications for the top three winning teams.' },
  { icon: 'cert', title: 'Certificates for all', text: 'Participation certificates for every participant.' },
  { icon: 'sparkles', title: '1,000+ AI tools', text: 'Access to 1,000+ AI tools for the winners.' },
];
