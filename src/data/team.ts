/**
 * ============================================================
 *  ORGANISING TEAM
 *
 *  photo:    a file in /public/team/ (e.g. '/team/ravi.jpg')  ← best
 *            OR a full image URL (e.g. from the college website).
 *            Do not use LinkedIn image URLs — they expire.
 *  linkedin: LinkedIn profile URL (shows a LinkedIn button)
 *  website:  personal / official profile page (shows a globe button)
 *
 *  If a photo is missing or fails to load, initials are shown.
 *  A group with no members shows "Team being finalised".
 *  Do NOT add student phone numbers or personal emails.
 * ============================================================
 */

export type Member = {
  name: string;
  role: string;
  dept?: string;
  photo?: string;
  linkedin?: string;
  website?: string;
  bio?: string; // shown with a typing effect when the photo is opened
  roll?: string; // volunteers: shown on hover
  phone?: string; // volunteers: shown on hover
  location?: string; // industry experts
};

export type TeamGroup = { id: string; title: string; short: string; subtitle?: string; members: Member[] };

const MVGR_LEADERSHIP = 'https://www.mvgrce.edu.in/about/leadership';

export const TEAM: TeamGroup[] = [
  {
    id: 'leadership',
    title: 'Chief Patron, Patron & Convenors',
    short: 'Leadership',
    subtitle: 'Institution leadership · Heads of all eight departments are Convenors',
    members: [
      { name: 'Sri. P. S. Sitharama Raju', role: 'Chief Patron · Director', dept: 'MVGRCE(A)', photo: 'https://www.mvgrce.edu.in/images/2024/04/01/director-sir-cropped.jpeg', website: MVGR_LEADERSHIP },
      { name: 'Dr. Y. M. C. Sekhar', role: 'Patron · Principal', dept: 'MVGRCE(A)', photo: 'https://www.mvgrce.edu.in/images/2025/08/23/sekar-sir.jpeg', website: MVGR_LEADERSHIP },
      { name: 'Dr. B. Aruna Kumari', role: 'Convenor · HoD', dept: 'CSE', photo: '/team/arunamam.jpg', website: MVGR_LEADERSHIP },
      { name: 'Dr. V. Jyothi', role: 'Convenor · HoD', dept: 'DE', photo: '/team/de_hod.jpg', website: MVGR_LEADERSHIP },
      { name: 'Dr. B. Anjana Devi', role: 'Convenor · HoD', dept: 'IECT', photo: '/team/it_hod.jpg', website: MVGR_LEADERSHIP },
      { name: 'Dr. D. Rama Devi', role: 'Convenor · HoD', dept: 'ECE', website: MVGR_LEADERSHIP },
      { name: 'Dr. Praveen Kalla', role: 'Convenor · HoD', dept: 'ME', website: MVGR_LEADERSHIP },
      { name: 'Mr. M. Venu Madhav', role: 'Convenor · HoD', dept: 'EEE', website: MVGR_LEADERSHIP },
      { name: 'Dr. D. Venkata Padma', role: 'Convenor · HoD', dept: 'CHEM', website: MVGR_LEADERSHIP },
      { name: 'Mr. R. P. Singh', role: 'Convenor · HoD', dept: 'CIVIL', website: MVGR_LEADERSHIP },
    ],
  },
  {
    id: 'faculty-organisers',
    title: 'Faculty Organisers',
    short: 'Faculty Organisers',
    subtitle: 'Plan and run SANKALP 2.0 end to end',
    members: [
      { name: 'Dr. P. Rama Santosh Naidu', role: 'Faculty Organiser', dept: 'Distinguished Assistant Professor, CSE', photo: '/team/santoshsir_.jpg', website: 'https://drprsnaidu.in', bio: 'Designs and leads SANKALP 2.0 — from the proposal and problem statements to this website.' },
    ],
  },
  {
    id: 'faculty-coordinators',
    title: 'Faculty Coordinators',
    short: 'Faculty Coordinators',
    subtitle: 'Lead the nine function teams',
    members: [
      // { name: 'Full Name', role: 'Faculty Coordinator · Food & Hospitality', dept: 'CSE', photo: '/team/name.jpg', linkedin: 'https://www.linkedin.com/in/…' },
    ],
  },
  {
    id: 'student-organisers',
    title: 'Student Organisers',
    short: 'Student Organisers',
    subtitle: 'IV year · each leads two function teams',
    members: [
      // { name: 'Full Name', role: 'Student Organiser · F1 & F3', dept: 'CSE · IV', photo: '/team/name.jpg', linkedin: 'https://www.linkedin.com/in/…' },
    ],
  },
  {
    id: 'student-coordinators',
    title: 'Student Coordinators',
    short: 'Student Coordinators',
    subtitle: 'III year · two per function team',
    members: [
      // { name: 'Full Name', role: 'F1 · Registration & Help Desk', dept: 'CSE · III', photo: '/team/name.jpg' },
    ],
  },
  {
    id: 'volunteers',
    title: 'Student Volunteers',
    short: 'Volunteers',
    subtitle: 'II year · the people you will meet at every desk',
    members: [
      // { name: 'Full Name', role: 'Volunteer', dept: 'CSE · II', roll: '25331A0501', phone: '9xxxxxxxxx', photo: '/team/name.jpg' },
    ],
  },
];

/** Function teams shown under the organising team. */
export const FUNCTIONS = [
  'Registration, Screening Portal & Help Desk',
  'Problem Statements, Screening, Reviews & Judging',
  'Publicity & Social Media',
  'Technical, Venue & Power',
  'Discipline, Safety & Night Supervision',
  'Survivathon (side challenge)',
  'Food & Hospitality',
  'Finance Records & Documentation',
  'Logistics, Purchases & Support Staff',
];

/** Industry experts who screen Round 1 and judge/mentor on the event day. Leave empty to show "To be announced". */
export const JUDGES: Member[] = [
  { name: 'Santosh Raju', role: 'Director of Engineering', dept: 'Fluxon', location: 'Hyderabad', photo: '/gallery/raju.jpg', linkedin: 'https://www.linkedin.com/in/santosh-raju-6680063b/' },
  { name: 'Samyuktha Dantuluri', role: 'Specialist – Application Architecture', dept: 'LTIMindtree', location: 'Hyderabad', photo: '/gallery/samyuktha.jpeg', linkedin: 'https://www.linkedin.com/in/samyuktha-dantuluri-0b2298162/' },
  { name: 'Koundinya Bhogaraju', role: 'Principal Software Engineer', dept: 'Citizens', location: 'New Jersey, United States', photo: '/gallery/koundinya.jpeg', linkedin: 'https://www.linkedin.com/in/koundinya-bhogaraju-js/' },
  { name: 'Mythreyee Pingala', role: 'Assistant Vice President', dept: 'Barclays Investment Bank', location: 'Manhattan, New York, United States', photo: '/gallery/mythreye.jpg', linkedin: 'https://www.linkedin.com/in/mythreyee-pingala-js/' },
];

/** "For queries" contacts shown in the footer and FAQ. Edit in Admin → Team & faculty. */
export const CONTACTS: { name: string; role: string; phone: string }[] = [
  // { name: 'Full Name', role: 'Faculty Organiser', phone: '9xxxxxxxxx' },
];
