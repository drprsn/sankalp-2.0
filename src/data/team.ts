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
  roll?: string; // student team: roll number
  phone?: string; // student team: contact number (shown only when showPhone is true)
  showPhone?: boolean; // student opted in to show the number on the website
  func?: string; // student team: functionality handled, e.g. 'Registration and Help Desk'
  email?: string; // student team
  [custom: `x_${string}`]: string | undefined; // extra fields added by the admin
  location?: string; // industry experts
  rounds?: string; // judges: e.g. 'Round 1 screening · Final jury'; mentors: availability
};

/** Student team: the three fixed roles (one per group) and suggested functionalities (admin can type any other). */
export const STUDENT_ROLE: Record<string, string> = { 'student-organisers': 'Student Organiser', 'student-coordinators': 'Student Coordinator', volunteers: 'Student Volunteer' };
export const isStudentLevel = (g: { id: string; tier?: string }) => g.tier === 'students' || g.id in STUDENT_ROLE;
/** Fixed role for everyone in a student level: set by the admin, else built-in, else the level name without a final "s". */
export const roleOf = (g: { id: string; title: string; role?: string }) => g.role?.trim() || STUDENT_ROLE[g.id] || g.title.replace(/s$/, '');

export type Tier = 'leadership' | 'faculty' | 'students';
/** A level (category) of the organising committee. Admin can add, rename, reorder and remove levels per column.
 *  display: 'cards' (photo cards) or 'scroll' (scrolling photos; name, roll no and department on hover).
 *  role: for student levels, the fixed role shown for everyone in the level.
 *  custom: added by the admin. removed: a built-in level the admin removed. */
export type TeamGroup = { id: string; title: string; short: string; subtitle?: string; tier?: Tier; members: Member[]; display?: 'cards' | 'scroll'; role?: string; custom?: boolean; removed?: boolean };

const MVGR_LEADERSHIP = 'https://www.mvgrce.edu.in/about/leadership';

/** Organising committee, in order. Edit names and photos in Admin → Team & faculty. */
export const TEAM: TeamGroup[] = [
  { id: 'chief-patron', tier: 'leadership', title: 'Chief Patron', short: 'Chief Patron', members: [
    { name: 'Sri. P. S. Sitharama Raju', role: 'Chief Patron', dept: 'Director, MVGRCE(A)', photo: 'https://www.mvgrce.edu.in/images/2024/04/01/director-sir-cropped.jpeg', website: MVGR_LEADERSHIP },
  ] },
  { id: 'patron', tier: 'leadership', title: 'Patron', short: 'Patron', members: [
    { name: 'Dr. Y. M. C. Sekhar', role: 'Patron', dept: 'Principal, MVGRCE(A)', photo: 'https://www.mvgrce.edu.in/images/2025/08/23/sekar-sir.jpeg', website: MVGR_LEADERSHIP },
  ] },
  { id: 'co-patrons', tier: 'leadership', title: 'Co-Patrons', short: 'Co-Patrons', subtitle: 'Provost and Deans', members: [
    { name: 'Prof. R. Ramesh', role: 'Co-Patron', dept: 'Provost', website: MVGR_LEADERSHIP },
    { name: 'Prof. S. Adinarayana', role: 'Co-Patron', dept: 'Dean (IMA)', website: MVGR_LEADERSHIP },
    { name: 'Prof. M. Sunil Prakash', role: 'Co-Patron', dept: 'Dean (TP)', website: MVGR_LEADERSHIP },
    { name: 'Prof. Ch. Purnachandra Rao', role: 'Co-Patron', dept: 'Dean (A&E)', website: MVGR_LEADERSHIP },
    { name: 'Prof. T. V. N. Partha Sarathi', role: 'Co-Patron', dept: 'Dean (Exams)', website: MVGR_LEADERSHIP },
    { name: 'Prof. S. Mohan Kumar', role: 'Co-Patron', dept: 'Dean (AC & EO)', website: MVGR_LEADERSHIP },
    { name: 'Prof. B. S. N. Raju', role: 'Co-Patron', dept: 'Dean (FAA)', website: MVGR_LEADERSHIP },
  ] },
  { id: 'convenors', tier: 'leadership', title: 'Convenors', short: 'Convenors', subtitle: 'Heads of Departments', members: [
    { name: 'Dr. B. Aruna Kumari', role: 'Convenor', dept: 'HoD, CSE', photo: '/team/arunamam.jpg', website: MVGR_LEADERSHIP },
    { name: 'Dr. V. Jyothi', role: 'Convenor', dept: 'HoD, DE', photo: '/team/de_hod.jpg', website: MVGR_LEADERSHIP },
    { name: 'Dr. B. Anjana Devi', role: 'Convenor', dept: 'HoD, IECT', photo: '/team/it_hod.jpg', website: MVGR_LEADERSHIP },
    { name: 'Dr. D. Rama Devi', role: 'Convenor', dept: 'HoD, ECE', website: MVGR_LEADERSHIP },
    { name: 'Dr. Praveen Kalla', role: 'Convenor', dept: 'HoD, ME', website: MVGR_LEADERSHIP },
    { name: 'Mr. M. Venu Madhav', role: 'Convenor', dept: 'HoD, EEE', website: MVGR_LEADERSHIP },
    { name: 'Dr. D. Venkata Padma', role: 'Convenor', dept: 'HoD, CHEM', website: MVGR_LEADERSHIP },
    { name: 'Mr. R. P. Singh', role: 'Convenor', dept: 'HoD, CIVIL', website: MVGR_LEADERSHIP },
  ] },
  { id: 'liaisons', tier: 'faculty', title: 'Department Coordinators', short: 'Department Coordinators', subtitle: 'Faculty coordinators from each department', members: [] },
  { id: 'associates', tier: 'faculty', title: 'Faculty Associates', short: 'Faculty Associates', subtitle: 'Faculty of MVGRCE(A)', members: [] },
  { id: 'student-organisers', tier: 'students', title: 'Student Organisers', short: 'Student Organisers', subtitle: 'Final-year students', members: [] },
  { id: 'student-coordinators', tier: 'students', title: 'Student Coordinators', short: 'Student Coordinators', subtitle: 'Third-year students', members: [] },
  { id: 'volunteers', tier: 'students', title: 'Student Volunteers', short: 'Volunteers', subtitle: 'Second-year students', display: 'scroll', members: [] },
];

/** Function teams shown under the organising team. */
/** Functionalities (function teams). One list, edited in Admin → Content → Functionalities: it fills the
 *  student "Functionality" dropdown and the tags under the Team section. */
export const FUNCTIONS = [
  'Event Operation Management',
  'Registration and Help Desk',
  'Survivathon',
  'Screening & Judging',
  'Hospitality & Safety',
  'Technical & Infrastructure',
  'Documentation & Communication',
  'Finance & Accounts',
  'Publicity & Outreach',
  'Logistics & Operations',
];

/** JUDGES evaluate: Round 1 screening (online) and the final jury. Set `rounds` for each person. Edit in Admin → Team & faculty → Judges. */
export const JUDGES: Member[] = [
  { name: 'Santosh Raju', role: 'Director of Engineering', dept: 'Fluxon', location: 'Hyderabad', rounds: 'Round 1 screening · Grand Finale', photo: '/gallery/raju.jpg', linkedin: 'https://www.linkedin.com/in/santosh-raju-6680063b/' },
  { name: 'Samyuktha Dantuluri', role: 'Specialist – Application Architecture', dept: 'LTIMindtree', location: 'Hyderabad', rounds: 'Round 1 screening · Grand Finale', photo: '/gallery/samyuktha.jpeg', linkedin: 'https://www.linkedin.com/in/samyuktha-dantuluri-0b2298162/' },
  { name: 'Koundinya Bhogaraju', role: 'Principal Software Engineer', dept: 'Citizens', location: 'New Jersey, United States', rounds: 'Round 1 screening · Grand Finale', photo: '/gallery/koundinya.jpeg', linkedin: 'https://www.linkedin.com/in/koundinya-bhogaraju-js/' },
  { name: 'Mythreyee Pingala', role: 'Assistant Vice President', dept: 'Barclays Investment Bank', location: 'Manhattan, New York, United States', rounds: 'Round 1 screening · Grand Finale', photo: '/gallery/mythreye.jpg', linkedin: 'https://www.linkedin.com/in/mythreyee-pingala-js/' },
];

/** MENTORS guide teams during the 24 hours (they do not award marks). Edit in Admin → Team & faculty → Mentors. */
export const MENTORS: Member[] = [];

export type Partner = { name: string; logo?: string; href?: string; note?: string };
/** Partners shown in the Judges & Mentors section. Edit in Admin → Content → Partners. */
export const PARTNERS: Partner[] = [
  { name: 'HackerRank', logo: '/logos/hackerrank-logo.png', href: 'https://www.hackerrank.com', note: 'Collaboration partner' },
  { name: "Institution's Innovation Council (IIC)", logo: '/logos/iic-logo.png', href: 'https://iic.mic.gov.in', note: 'In association with' },
];

/** "For queries" contacts shown in the footer and FAQ. Edit in Admin → Team & faculty. */
export const CONTACTS: { name: string; role: string; phone: string }[] = [
  // { name: 'Full Name', role: 'Faculty Coordinator', phone: '9xxxxxxxxx' },
];
