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
};

export type TeamGroup = { id: string; title: string; short: string; subtitle?: string; members: Member[] };

const MVGR_LEADERSHIP = 'https://www.mvgrce.edu.in/about/leadership';

export const TEAM: TeamGroup[] = [
  {
    id: 'leadership',
    title: 'Chief Patrons & Patrons',
    short: 'Leadership',
    subtitle: 'Institution leadership and Heads of Departments',
    members: [
      { name: 'Sri. P. S. Sitharama Raju', role: 'Chief Patron · Director', dept: 'MVGR College of Engineering', photo: 'https://www.mvgrce.edu.in/images/2024/04/01/director-sir-cropped.jpeg', website: MVGR_LEADERSHIP },
      { name: 'Prof. Y. M. C. Sekhar', role: 'Patron · Principal', dept: 'MVGR College of Engineering', photo: 'https://www.mvgrce.edu.in/images/2025/08/23/sekar-sir.jpeg', website: MVGR_LEADERSHIP },
      { name: 'Prof. B. Aruna Kumari', role: 'Convenor · Professor & HOD', dept: 'Computer Science & Engineering', photo: '/team/arunamam.jpg', website: MVGR_LEADERSHIP },
      { name: 'Dr. B. Anjana Devi', role: 'Co-Convenor · HOD', dept: 'Information Technology', photo: '/team/it_hod.jpg', website: MVGR_LEADERSHIP },
      { name: 'Dr. V. Jyothi', role: 'Co-Convenor · HOD', dept: 'Data Engineering', photo: '/team/de_hod.jpg', website: MVGR_LEADERSHIP },
      { name: 'Prof. D. Rama Devi', role: 'HOD', dept: 'Electronics & Communication Engineering', website: MVGR_LEADERSHIP },
      { name: 'Prof. M. Venu Madhav', role: 'HOD', dept: 'Electrical & Electronics Engineering', website: MVGR_LEADERSHIP },
      { name: 'Prof. K. Praveen', role: 'HOD', dept: 'Mechanical Engineering', website: MVGR_LEADERSHIP },
      { name: 'Mr. Rajendra Prasad Singh', role: 'HOD', dept: 'Civil Engineering', website: MVGR_LEADERSHIP },
      { name: 'Dr. D. Venkata Padma', role: 'HOD', dept: 'Chemical Engineering', website: MVGR_LEADERSHIP },
    ],
  },
  {
    id: 'faculty-organisers',
    title: 'Faculty Organisers',
    short: 'Faculty Organisers',
    subtitle: 'Plan and run SANKALP 2.0 end to end',
    members: [
      { name: 'Dr. P. Rama Santosh Naidu', role: 'Faculty Organiser', dept: 'Distinguished Assistant Professor, CSE', photo: '/team/santoshsir_.jpg', website: 'https://drprsnaidu.in' },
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
      // { name: 'Full Name', role: 'Volunteer · Help Desk', dept: 'CSE · II', photo: '/team/name.jpg' },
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
  // { name: 'Full Name', role: 'Senior Engineer', dept: 'Company name', photo: '/team/judge1.jpg', linkedin: 'https://www.linkedin.com/in/…' },
];
