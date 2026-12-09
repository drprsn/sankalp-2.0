/**
 * Intro posters shown before the website opens (random order, once per visit).
 * Files: /public/posters/poster-1.jpeg … poster-8.jpeg
 * Editable in Admin → Content → Intro posters. Turn the intro off in Admin → Settings.
 */
export type Poster = { src: string; title: string; text: string; cta?: { label: string; href: string } };

const T: [string, string, string, string][] = [
  ['SANKALP 2.0 is here', '24-hour offline software hackathon at MVGRCE(A) on 8–9 January 2027.', 'See key dates', '#timeline'],
  ['Register your team', 'Free Round 1: pick a screening problem, upload your PPT, get your Team ID by email.', 'Register now', '#register'],
  ['Mix branches. Build bold.', 'CSE, DE, IECT, ECE, ME, EEE, CHEM and CIVIL — the best ideas come from mixed teams.', 'Problem statements', '#problems'],
  ['Vibe coding allowed', 'Use AI tools to build. Just make sure every member can explain the work.', 'Read the rules', '#rules'],
  ['₹30,000* prize pool', 'Win big and walk away with a project worth showing.', 'See prizes', '#prizes'],
  ['Three rounds. One night.', 'Problem understanding, a midnight checkpoint and the final jury — 100 marks.', 'See the schedule', '#schedule'],
  ['Industry experts in your corner', 'Mentoring and judging by engineers from leading companies.', 'Meet the experts', '#judges'],
  ['Press start', 'Gather your team of 2–4 and start your quest.', 'Register now', '#register'],
];
export const POSTERS: Poster[] = T.map(([title, text, label, href], i) => ({ src: `/posters/poster-${i + 1}.png`, title, text, cta: { label, href } }));
