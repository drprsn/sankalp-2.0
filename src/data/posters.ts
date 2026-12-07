/**
 * Intro posters shown before the website opens (random order, once per visit).
 * Files: /public/posters/poster-1.jpeg, poster-2.jpeg, poster-3.jpeg
 * Editable in Admin → Content → Intro posters. Turn the intro off in Admin → Settings.
 */
export type Poster = { src: string; title: string; text: string; cta?: { label: string; href: string } };

export const POSTERS: Poster[] = [
  { src: '/posters/poster-1.jpeg', title: 'SANKALP 2.0 is here', text: '24-hour offline software hackathon at MVGRCE(A) on 8–9 January 2027. Teams of 2–4 from any department.', cta: { label: 'See key dates', href: '#timeline' } },
  { src: '/posters/poster-2.jpeg', title: 'Register your team', text: 'Free Round 1: pick a screening problem, upload your PPT, and get your Team ID by email.', cta: { label: 'Register now', href: '#register' } },
  { src: '/posters/poster-3.jpeg', title: 'Mix branches. Build bold.', text: 'CSE, DE, IECT, ECE, ME, EEE, Chemical and Civil Engineering — the best ideas come from mixed teams.', cta: { label: 'Problem statements', href: '#problems' } },
];
