/**
 * ============================================================
 *  ORGANISING TEAM
 *  1. Put each photo in /public/team/ (square JPG/PNG/WebP, ~600×600).
 *  2. Set `photo: '/team/<file-name>'` below.
 *  3. If a photo is missing, the card shows the person's initials.
 *  4. An empty group is hidden automatically.
 *  Faculty below are carried over from SANKALP 2025 — confirm or edit
 *  them for 2.0. Do NOT add student phone numbers or personal emails.
 * ============================================================
 */

export type Member = {
  name: string;
  role: string;
  dept?: string;
  photo?: string;
  linkedin?: string;
};

export type TeamGroup = { id: string; title: string; subtitle?: string; members: Member[] };

export const TEAM: TeamGroup[] = [
  {
    id: 'patrons',
    title: 'Chief Patron & Patrons',
    subtitle: 'With the support of the institution’s leadership',
    members: [
      // { name: 'Full Name', role: 'Chief Patron · Director', dept: 'MVGR College of Engineering', photo: '/team/director.jpg' },
      // { name: 'Full Name', role: 'Patron · Principal', dept: 'MVGR College of Engineering', photo: '/team/principal.jpg' },
    ],
  },
  {
    id: 'faculty',
    title: 'Faculty Organisers',
    subtitle: 'Convenor, Faculty Organiser and Faculty Coordinators',
    members: [
      { name: 'Dr. Aruna Srinivas', role: 'Convenor · Professor & HOD', dept: 'CSE', photo: '/team/arunamam.jpg' },
      { name: 'Dr. Anjana Devi B.', role: 'Associate Professor & HOD', dept: 'IT', photo: '/team/it_hod.jpg' },
      { name: 'Dr. V. Jyothi', role: 'Associate Professor & HOD', dept: 'Data Engineering', photo: '/team/de_hod.jpg' },
      { name: 'Dr. P. Rama Santosh Naidu', role: 'Distinguished Assistant Professor', dept: 'CSE', photo: '/team/santoshsir_.jpg' },
    ],
  },
  {
    id: 'student-organisers',
    title: 'Student Organisers',
    subtitle: 'IV year · each leads two function teams',
    members: [
      // { name: 'Full Name', role: 'Student Organiser · F1 & F3', dept: 'CSE · IV', photo: '/team/name.jpg' },
    ],
  },
  {
    id: 'student-coordinators',
    title: 'Student Coordinators',
    subtitle: 'III year · two per function team',
    members: [
      // { name: 'Full Name', role: 'F1 · Registration & Help Desk', dept: 'CSE · III', photo: '/team/name.jpg' },
    ],
  },
  {
    id: 'volunteers',
    title: 'Volunteers',
    subtitle: 'II year',
    members: [],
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
