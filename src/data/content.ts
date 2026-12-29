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
  { icon: 'team', title: 'Every branch, one team', text: 'Students from every department innovate and collaborate together.', color: '#FDE68A' },
  { icon: 'brain', title: 'Understand first', text: 'Explore the problem deeply before you build.', color: '#E9E3FF' },
  { icon: 'bot', title: 'Vibe coding allowed', text: 'Build with AI tools — every member must understand and explain the work.', color: '#C5EFFF' },
  { icon: 'mic', title: 'Present with impact', text: 'The final jury carries 60 of 100 marks; presentation and explanation weigh most.', color: '#FFD3B6' },
  { icon: 'timer', title: 'Real-world constraints', text: 'One working prototype, built on campus in 24 hours.', color: '#C8F5D8' },
];

export const ROUND_STEPS: Step[] = [
  { icon: 'form', title: 'Register', when: '10 – 19 Dec', text: 'Team leader fills the form, picks one screening problem statement, can choose an optional faculty mentor, and uploads the PPT made in the official template.' },
  { icon: 'presentation', title: 'Screening', when: '20 Dec', text: 'Judges evaluate every PPT. Shortlisted teams are announced on 21 Dec; the team leader gets the email.' },
  { icon: 'wallet', title: 'Confirm your seat', when: '21 – 25 Dec', text: 'Shortlisted teams pay {fee} per member in one payment by 25 Dec. After payment, your registration and seat are confirmed and you join the official WhatsApp group.' },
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

/** About section: the four number cards (admin-editable). */
export const ABOUT_STATS: { n: number; prefix?: string; suffix?: string; label: string }[] = [
  { n: 24, suffix: ' hrs', label: 'of non-stop building' },
  { n: 30000, prefix: '₹', suffix: '*', label: 'prize pool · grows with confirmed registrations' },
  { n: 3, suffix: '', label: 'evaluation stages on the day' },
  { n: 9, suffix: '', label: 'departments welcome' },
];
/** About section: "why join" cards. icon: rocket | sparkles | brain | shield | users | trophy */
export const WHY_CARDS: { icon: string; title: string; text: string }[] = [
  { icon: 'rocket', title: 'Prototype in 24 hours', text: 'Turn an idea into a working product with your team, start to finish, on campus.' },
  { icon: 'sparkles', title: 'Mentoring through the night', text: 'Faculty mentors review your concept and your build, and help you get unstuck.' },
  { icon: 'brain', title: 'Real problems', text: 'Fresh problem statements are released on the day, so every team starts equal.' },
  { icon: 'shield', title: 'Certificate + portfolio', text: 'Every participant gets a certificate and a GitHub project worth showing.' },
];
/** About section: domain chips. icon: globe | brain | cpu | shield | leaf | code */
export const DOMAINS: { icon: string; label: string }[] = [
  { icon: 'globe', label: 'Web & mobile apps' }, { icon: 'brain', label: 'AI / ML' }, { icon: 'cpu', label: 'Automation & tools' },
  { icon: 'shield', label: 'Security' }, { icon: 'leaf', label: 'Sustainability' }, { icon: 'code', label: 'Open innovation' },
];
/** How it works → "What happens on the day" list. */
export const DAY_FLOW: string[] = [
  'Report at 1:00 PM on Friday (have lunch before you come) with college ID and the signed consent letter.',
  'Original problem statements are revealed at 2:00 PM, at the start of the hackathon — same count for every department. Each team picks one; no changes after that.',
  'Hour 0 is 2:00 PM. All code must be written during the 24 hours.',
  'Three evaluation stages: 2A Concept Review (15, evening), 2B Build Review (5, midnight) and 2C Grand Finale before the jury (80 of 100 marks).',
  'Code freeze Saturday 2:00 PM. Submit source code + GitHub link + working prototype.',
  'Live demonstration to the judges, then results and valedictory.',
];

/** Register section → "Guidelines before you register". {closes} = registration closing date from Settings. */
export const GUIDELINES: string[] = [
  'SANKALP 2.0 is an internal hackathon: every member must be a current student of MVGR College of Engineering (A).',
  'Each team must have two to four members. Students from different departments and years may form a team.',
  'Every member must provide a roll number and upload a photograph of the college identity card.',
  'A student may be a member of only one team.',
  'Each team must select one screening problem statement. Round 1 needs no coding — only a presentation of your solution idea.',
  'Each team name can be used by only one team.',
  'Teams may take guidance from a faculty mentor of any department; this is optional.',
  'The presentation must use the official seven-slide template and must not exceed 10 MB.',
  'The team name or one member may be changed only once, after approval by the organisers.',
  'Registration closes on {closes}.',
];
