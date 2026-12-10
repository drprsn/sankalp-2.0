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
  location?: string; // industry experts
  rounds?: string; // judges: e.g. 'Round 1 screening · Final jury'; mentors: availability
};

/** Student team: the three fixed roles (one per group) and suggested functionalities (admin can type any other). */
export const STUDENT_ROLE: Record<string, string> = { 'student-organisers': 'Student Organiser', 'student-coordinators': 'Student Coordinator', volunteers: 'Student Volunteer' };
export const FUNCTIONALITIES = ['Event Operation Management', 'Registration and Help Desk', 'Technical & Infrastructure', 'Hospitality & Food', 'Venue & Logistics', 'Jury & Mentor Coordination', 'Social Media & Publicity', 'Design & Media', 'Documentation & Reports', 'Finance & Sponsorship', 'Discipline & Security', 'Stage & Anchoring', 'Certificates & Prizes', 'Medical & First Aid'];

export type Tier = 'leadership' | 'faculty' | 'students';
export type TeamGroup = { id: string; title: string; short: string; subtitle?: string; tier?: Tier; members: Member[] };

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
  { id: 'co-convenors', tier: 'faculty', title: 'Co-Convenors', short: 'Co-Convenors', subtitle: 'Core faculty team', members: [
    { name: 'Dr. P. Rama Santosh Naidu', role: 'Faculty Coordinator', dept: 'Distinguished Assistant Professor, CSE', photo: '/team/santoshsir_.jpg', website: 'https://drprsnaidu.in', bio: 'Designs and coordinates SANKALP 2.0 — from the proposal and problem statements to this website.' },
  ] },
  { id: 'organising-secretaries', tier: 'faculty', title: 'Organising Secretaries', short: 'Organising Secretaries', subtitle: 'Faculty members', members: [] },
  { id: 'liaisons', tier: 'faculty', title: 'Departmental Liaisons', short: 'Departmental Liaisons', subtitle: 'Department-wise faculty representatives', members: [] },
  { id: 'associates', tier: 'faculty', title: 'Faculty Associates', short: 'Faculty Associates', subtitle: 'Faculty of MVGRCE(A)', members: [] },
  { id: 'student-organisers', tier: 'students', title: 'Student Organisers', short: 'Student Organisers', subtitle: 'Final-year students', members: [] },
  { id: 'student-coordinators', tier: 'students', title: 'Student Coordinators', short: 'Student Coordinators', subtitle: 'Third-year students', members: [] },
  { id: 'volunteers', tier: 'students', title: 'Student Volunteers', short: 'Volunteers', subtitle: 'Second-year students', members: [] },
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

/** JUDGES evaluate: Round 1 screening (online) and the final jury. Set `rounds` for each person. Edit in Admin → Team & faculty → Judges. */
export const JUDGES: Member[] = [
  { name: 'Santosh Raju', role: 'Director of Engineering', dept: 'Fluxon', location: 'Hyderabad', rounds: 'Round 1 screening · Final jury', photo: '/gallery/raju.jpg', linkedin: 'https://www.linkedin.com/in/santosh-raju-6680063b/' },
  { name: 'Samyuktha Dantuluri', role: 'Specialist – Application Architecture', dept: 'LTIMindtree', location: 'Hyderabad', rounds: 'Round 1 screening · Final jury', photo: '/gallery/samyuktha.jpeg', linkedin: 'https://www.linkedin.com/in/samyuktha-dantuluri-0b2298162/' },
  { name: 'Koundinya Bhogaraju', role: 'Principal Software Engineer', dept: 'Citizens', location: 'New Jersey, United States', rounds: 'Round 1 screening · Final jury', photo: '/gallery/koundinya.jpeg', linkedin: 'https://www.linkedin.com/in/koundinya-bhogaraju-js/' },
  { name: 'Mythreyee Pingala', role: 'Assistant Vice President', dept: 'Barclays Investment Bank', location: 'Manhattan, New York, United States', rounds: 'Round 1 screening · Final jury', photo: '/gallery/mythreye.jpg', linkedin: 'https://www.linkedin.com/in/mythreyee-pingala-js/' },
];

/** MENTORS guide teams during the 24 hours (they do not award marks). Edit in Admin → Team & faculty → Mentors. */
export const MENTORS: Member[] = [];

export type Partner = { name: string; logo?: string; href?: string; note?: string };
/** Partners shown in the Judges & Mentors section. Edit in Admin → Content → Partners. */
export const PARTNERS: Partner[] = [
  { name: 'HackerRank', logo: '/logos/hackerrank-logo.png', href: 'https://www.hackerrank.com', note: 'Collaboration partner' },
];

/** "For queries" contacts shown in the footer and FAQ. Edit in Admin → Team & faculty. */
export const CONTACTS: { name: string; role: string; phone: string }[] = [
  // { name: 'Full Name', role: 'Faculty Coordinator', phone: '9xxxxxxxxx' },
];
