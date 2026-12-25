import type { ReactNode } from 'react';

/**
 * Headings and short texts of every website section, editable in Admin → Content → Section headings & texts.
 * In a title, put the words to highlight in [square brackets], e.g. "Questions? [Answered.]".
 * {prize} {fee} {closes} {opens} {depts} {deptCount} are replaced with the current values from Settings ({depts} = number of departments in words, e.g. Nine).
 */
export type SecText = { eyebrow?: string; title?: string; lead?: string };
export const TEXT_DEFAULTS: Record<string, SecText & { label: string }> = {
  notice: { label: 'Internal hackathon notice (shown on the top banner, hero and register form)', title: 'MVGR students only', lead: 'SANKALP 2.0 is an internal hackathon, open only to students of MVGR College of Engineering (A). Every member of the team must be a current MVGR student with a valid college ID card.' },
  about: { label: 'About', eyebrow: '01 · About', title: 'Your idea. [Your code.] 24 hours.' },
  timeline: { label: 'Key dates', eyebrow: '02 · Key dates', title: 'Mark your [calendar]', lead: 'Every deadline from registration to certificates. Deadlines close at 11:59 PM IST on the date shown.' },
  problems: { label: 'Problem statements', eyebrow: '03 · Problem statements', title: 'One list. [{depts} tracks.] Equal chances.', lead: 'There are two sets of problem statements. Round 1 problems join each department’s field with technology — you do not write any code; you submit only a presentation explaining your solution idea. Choose one from the list below and quote its ID in your PPT. The original problem statements for the 24-hour hackathon are revealed only on the event day.' },
  problemsNote: { label: 'Problem statements · highlighted note (one point per line)', title: 'Important · read before you choose', lead: 'Any team can choose ANY problem statement — irrespective of the branch, department or year its members belong to.\nUse ONLY the official SANKALP 2.0 PPT template provided on this website. Do not use your own template or any other template.' },
  register: { label: 'Register', eyebrow: 'Register · Round 1', title: 'Register your team & [upload your PPT]', lead: 'About 5 minutes. Only the team leader fills this. Keep each member’s roll number, batch details, mobile, email, college ID card (photo) and the PPT ready. Registration closes {closes}.' },
  payment: { label: 'Fee payment', eyebrow: 'Shortlisted teams · Fee payment', title: 'Pay the fee. [Confirm your seat.]', lead: 'Only for shortlisted teams. The team leader pays once for the whole team: find your team, scan the QR code (your exact amount is filled in), then enter the transaction ID and upload the screenshot. After the organisers check it, your registration and seat for SANKALP 2.0 are confirmed and the confirmation email with the WhatsApp group link is sent.' },
  results: { label: 'Results', eyebrow: '04 · Results & updates', title: 'Round 1 [shortlist]', lead: 'Shortlisted and waitlisted teams are listed here with team name and Team ID, in the order of Round 1 marks. Official confirmation also comes by email.' },
  rounds: { label: 'How it works', eyebrow: '05 · How it works', title: 'Two rounds. [Five steps.]', lead: 'Round 1 is free and online. Round 2 is the 24-hour hackathon on campus.' },
  schedule: { label: 'Event schedule', eyebrow: '06 · Event schedule', title: '24 hours, [hour by hour]', lead: 'Start and code-freeze times are fixed. Other timings are planned and may shift slightly on the day.' },
  prizes: { label: 'Prizes', eyebrow: '07 · Prizes', title: 'Win from a [{prize}*] pool' },
  rules: { label: 'Rules', eyebrow: '08 · Rules', title: 'Play fair. [Build bold.]', lead: 'Read these before you register. Breaking them can lead to disqualification.' },
  facilities: { label: 'Facilities', eyebrow: '08 · On campus', title: 'We’ve got you [covered]', lead: 'Everything you need to stay focused for 24 hours.' },
  workshops: { label: 'Add-on workshops', eyebrow: 'Inside the 24 hours · Workshop', title: 'A workshop inside [the hackathon]', lead: 'Two hours of the 24-hour hackathon are a hands-on workshop for every paid and confirmed participant. No separate registration.' },
  gallery: { label: 'Gallery', eyebrow: '09 · Gallery', title: 'Moments from [SANKALP 2025]', lead: 'Winners, the jury at work and 24 hours of building — from the first edition.' },
  judges: { label: 'Judges', eyebrow: 'Judges · Partners', title: 'Meet the [judges]', lead: 'Industry experts who evaluate the Round 1 presentations and the Grand Finale. Tap a judge to know more.' },
  team: { label: 'Team', eyebrow: 'The people', title: 'Meet the [organising committee]', lead: 'From the Chief Patron to the student volunteers. Hover a photo to see the name; tap a row to see everyone in it.' },
  checklist: { label: 'Checklist', eyebrow: '11 · Are you ready?', title: 'Your [readiness] checklist', lead: 'Tick items as you finish them. Your progress is saved on this device.' },
  helpdesk: { label: 'Help desk', eyebrow: 'Help desk', title: 'Need help? [Call us.]' },
  faq: { label: 'FAQ', eyebrow: '12 · FAQ', title: 'Questions? [Answered.]' },
  fee: { label: 'Prizes · fee calculator', eyebrow: 'Fee calculator', title: 'What does your team pay?', lead: 'Only after you are shortlisted. Round 1 is free.' },
  feeNote: { label: 'Prizes · fee notes (heading = payment line, paragraph = what the fee covers)', title: 'One combined payment by the team leader · 21–25 Dec', lead: 'Covers all meals, kit, ID card, rest areas and certificate. Refunded in full only if the event is cancelled.' },
  marks: { label: 'Prizes · marks note under the judging criteria', lead: 'Round 1 (online screening, PPT) is marked out of 50. Round 2 (24 hours): 2A Concept Review (15) + 2B Build Review (5) + 2C Grand Finale (80) = 100 marks. Presentation and explanation carry the most weight, so non-coders using AI tools get an equal chance.' },
  footer: { label: 'Footer · call to action (while registration is open)', eyebrow: 'Registration closes {closes}', title: 'Got an idea? [Make it real.]', lead: 'Gather your team of 2–4, pick a problem statement and submit your PPT. Round 1 costs nothing.' },
  footerClosed: { label: 'Footer · call to action (after registration closes)', eyebrow: 'See you on 8 January', title: 'Get ready to [build.]', lead: 'Shortlisted teams: watch your email and the Results section for the next steps.' },
};

/** Live values (admin overrides). */
export const TEXTS: Record<string, SecText> = {};
export const VARS: Record<string, string> = {};

export const fill = (s: string) => s.replace(/\{(\w+)\}/g, (m, k) => VARS[k] ?? m);
export const sec = (k: string): Required<SecText> => {
  const d = TEXT_DEFAULTS[k] ?? { label: k };
  const o = TEXTS[k] ?? {};
  const pick = (f: keyof SecText) => fill((o[f] !== undefined && o[f] !== '' ? o[f] : d[f]) ?? '');
  return { eyebrow: pick('eyebrow'), title: pick('title'), lead: pick('lead') };
};

/** Renders a title: words in [square brackets] get the yellow highlight. */
export function Hi({ text }: { text: string }): ReactNode {
  const parts = text.split(/(\[[^\]]+\])/g).filter(Boolean);
  return <>{parts.map((p, i) => (p.startsWith('[') && p.endsWith(']') ? <span key={i} className="text-gradient">{p.slice(1, -1)}</span> : <span key={i}>{p}</span>))}</>;
}

/** Props for <SectionHead>: eyebrow, highlighted title and lead of a section. */
export const head = (k: string) => { const s = sec(k); return { eyebrow: s.eyebrow, title: <Hi text={s.title ? fill(s.title) : s.title} />, lead: s.lead || undefined }; };
