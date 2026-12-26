/** Add-on workshops shown on the website. Edited in Admin → Content → Add-on workshops (empty = section hidden). */
export type Workshop = {
  title: string; tagline?: string; by?: string; status?: string; date?: string; time?: string; duration?: string; venue?: string; mode?: string;
  speaker?: string; speakerRole?: string; audience?: string; note?: string; fee?: string; seats?: string; prize?: string;
  about?: string; topics?: string[]; brochure?: string; pages?: string[]; poster?: string; register?: string; contact?: string; link?: string; hidden?: boolean; highlight?: boolean;
  whyTitle?: string; why?: string[];
};
/** Workshop speakers / resource persons, shown only in the Workshop section. Admin → Content → Workshop speakers. */
export type WorkshopSpeaker = { name: string; photo?: string; role?: string; org?: string; topic?: string; bio?: string; link?: string; hidden?: boolean };
export const WORKSHOP_SPEAKERS: WorkshopSpeaker[] = [];
export const WORKSHOPS: Workshop[] = [{
  title: 'GLITCH — Design Beyond Limits',
  tagline: 'Think beyond pixels. Break it. Rebuild it. Win it.',
  by: 'D&Dev and MVGR present',
  status: 'Part of the hackathon',
  date: '8 January 2027', time: '3:00 PM', duration: '2 hours, inside the 24 hours', venue: 'MVGR College of Engineering (A)', mode: 'Offline',
  audience: 'All paid and confirmed SANKALP 2.0 participants',
  note: 'No separate registration. The workshop is part of the 24-hour hackathon: every member of a paid and confirmed team attends.',
  prize: 'Win exciting gifts in the Live Design Battle',
  about: 'An AI UX design workshop. Spot what is broken in a real app and redesign it live with AI tools — from a user’s frustration to a working screen.',
  topics: ['User empathy', 'User interviews', 'UI trends', 'Crazy 8’s', 'SCAMPER', 'MoSCoW', 'Beat AI slop', 'Live AI demo', 'Live Design Battle'],
  brochure: '/workshop/glitch-brochure.pdf',
  pages: ['/workshop/glitch-1.webp', '/workshop/glitch-2.webp', '/workshop/glitch-3.webp', '/workshop/glitch-4.webp'],
  link: 'https://danddev.com', contact: '#GlitchMVGR · @danddev', highlight: true,
  whyTitle: 'Why this workshop?',
  why: [
    'Your idea wins only if people can use it — great UX is what judges notice first.',
    'Learn the tricks designers use to turn a messy screen into one users love, in just 2 hours.',
    'Use AI the smart way: make it design with you, not for you — and beat “AI slop”.',
    'Battle live, design live, and take home gifts — then use it all in your own hackathon project the same night.',
  ],
}];
