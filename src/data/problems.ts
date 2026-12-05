/**
 * ============================================================
 *  ROUND 1 SCREENING PROBLEM STATEMENTS (multidisciplinary)
 *  ⚠ DRAFT SET — review, edit or replace with the official list.
 *  Teams pick ONE and quote its ID (e.g. SK-07) in the PPT.
 *  New problem statements for the 24-hour round are released
 *  on the event day and are NOT listed here.
 * ============================================================
 */

export type Theme =
  | 'Smart Campus'
  | 'Health & Safety'
  | 'Agriculture & Rural'
  | 'Energy & Sustainability'
  | 'Smart Infrastructure'
  | 'Industry & Manufacturing'
  | 'Education'
  | 'Disaster Management'
  | 'Open Innovation';

export type Problem = {
  id: string;
  title: string;
  theme: Theme;
  depts: string[]; // departments whose knowledge helps most — any team may pick any problem
  summary: string;
  problem: string;
  expected: string[];
};

export const THEME_COLOR: Record<Theme, string> = {
  'Smart Campus': '#38E1FF',
  'Health & Safety': '#FF6B8B',
  'Agriculture & Rural': '#B8FF5C',
  'Energy & Sustainability': '#FFD166',
  'Smart Infrastructure': '#4F7CFF',
  'Industry & Manufacturing': '#FF9F43',
  Education: '#A78BFA',
  'Disaster Management': '#F87171',
  'Open Innovation': '#FFFFFF',
};

export const PROBLEMS: Problem[] = [
  {
    id: 'SK-01', title: 'Live lab and classroom availability for the campus', theme: 'Smart Campus', depts: ['CSE', 'IT'],
    summary: 'Students waste time searching for a free lab or room. Build a live availability and booking system.',
    problem: 'Labs, seminar halls and classrooms are booked on paper or by phone. Students and clubs cannot see which spaces are free, and clashes are common.',
    expected: ['Timetable-aware live view of free rooms and labs', 'Booking with approval by the in-charge', 'Clash detection and reminders', 'Admin dashboard with usage statistics'],
  },
  {
    id: 'SK-02', title: 'Pothole and road-damage reporting with a priority map', theme: 'Smart Infrastructure', depts: ['Civil', 'CSE', 'Data Engineering'],
    summary: 'Citizens report road damage with a photo and location; the system ranks repairs by severity and traffic.',
    problem: 'Road damage is reported late or not at all, and municipal teams have no simple way to decide which repairs come first.',
    expected: ['Report with photo, GPS location and description', 'Duplicate detection for the same spot', 'Severity and priority score', 'Map view and status updates for the reporter'],
  },
  {
    id: 'SK-03', title: 'Machine health log and maintenance alerts for workshops', theme: 'Industry & Manufacturing', depts: ['Mechanical', 'Data Engineering', 'CSE'],
    summary: 'Track running hours, faults and service history of machines and warn before breakdowns.',
    problem: 'Workshop and small-industry machines are serviced only after they fail. Service history is kept in registers and is hard to analyse.',
    expected: ['Digital log of running hours, faults and services', 'Upload sensor or CSV readings', 'Rule-based or ML alerts for likely failure', 'Spare-part and service schedule dashboard'],
  },
  {
    id: 'SK-04', title: 'Chemical inventory and lab-safety tracker', theme: 'Health & Safety', depts: ['Chemical', 'IT'],
    summary: 'Know what chemicals are in stock, where they are, when they expire and how to handle them safely.',
    problem: 'Chemistry and chemical-engineering labs track stock manually. Expired or incompatible chemicals and missing safety data sheets are a risk.',
    expected: ['Stock register with QR labels', 'Expiry and low-stock alerts', 'Storage compatibility warnings', 'Quick access to safety data sheets and first-aid steps'],
  },
  {
    id: 'SK-05', title: 'Building-wise energy monitor and waste alerts', theme: 'Energy & Sustainability', depts: ['EEE', 'CSE'],
    summary: 'Show electricity use per building or block and flag waste such as lights and ACs left on.',
    problem: 'Campus electricity bills are high, but nobody can see which building or time slot uses the most power.',
    expected: ['Dashboard from meter readings or simulated data', 'Compare by block, day and time', 'Alerts for unusual use after hours', 'Monthly report with savings suggestions'],
  },
  {
    id: 'SK-06', title: 'College bus live tracking and arrival estimate', theme: 'Smart Campus', depts: ['ECE', 'CSE', 'IT'],
    summary: 'Use the driver’s phone GPS to show live bus location and expected arrival at each stop.',
    problem: 'Students wait at bus stops without knowing where the bus is. Delays and route changes are not communicated.',
    expected: ['Driver app that shares location', 'Student view with live map and ETA', 'Delay and route-change notifications', 'Works on low bandwidth'],
  },
  {
    id: 'SK-07', title: 'Token and medicine-stock system for rural health centres', theme: 'Health & Safety', depts: ['CSE', 'IT', 'ECE'],
    summary: 'Reduce queues and stock-outs at primary health centres, with offline support.',
    problem: 'Patients wait hours at primary health centres, and common medicines run out without warning.',
    expected: ['Digital token with SMS or WhatsApp updates', 'Medicine stock and reorder alerts', 'Works offline and syncs later', 'Simple interface in Telugu and English'],
  },
  {
    id: 'SK-08', title: 'Crop price and advisory assistant in Telugu', theme: 'Agriculture & Rural', depts: ['Data Engineering', 'CSE', 'IT'],
    summary: 'Give farmers market prices, weather and crop advice by voice and text in Telugu.',
    problem: 'Small farmers sell at low prices because they do not know current market rates or the best time to sell.',
    expected: ['Market price lookup and trends', 'Weather-based alerts', 'Voice or text queries in Telugu', 'Simple advice cards for common crops'],
  },
  {
    id: 'SK-09', title: 'Water tank level and leakage complaint system', theme: 'Smart Infrastructure', depts: ['Civil', 'EEE', 'ECE'],
    summary: 'Monitor water tank levels and let residents report leaks and supply problems.',
    problem: 'Hostels and villages face water shortages because tanks overflow or run dry unnoticed, and leaks are reported late.',
    expected: ['Tank level view from sensor or manual entry', 'Overflow and low-level alerts', 'Leak complaint with photo and location', 'Complaint tracking for the maintenance team'],
  },
  {
    id: 'SK-10', title: 'Syllabus-based practice and progress tracker', theme: 'Education', depts: ['CSE', 'Data Engineering', 'IT'],
    summary: 'Turn a course syllabus into practice questions and track each student’s weak topics.',
    problem: 'Students do not know which topics they are weak in until exams, and faculty cannot easily give personalised practice.',
    expected: ['Upload syllabus or notes', 'Generate topic-wise practice questions', 'Track scores and weak topics', 'Faculty view of class-wide gaps'],
  },
  {
    id: 'SK-11', title: 'Personal safety SOS with trusted contacts', theme: 'Health & Safety', depts: ['ECE', 'CSE', 'IT'],
    summary: 'One-tap SOS that shares live location with trusted contacts and nearby help points.',
    problem: 'In an emergency, sending location and details to family or campus security takes too long.',
    expected: ['One-tap or shake-to-alert SOS', 'Live location sharing to chosen contacts', 'Nearby police, hospital and security contacts', 'Check-in timer for late travel'],
  },
  {
    id: 'SK-12', title: 'Cyclone and flood relief coordination', theme: 'Disaster Management', depts: ['Civil', 'CSE', 'Data Engineering'],
    summary: 'Map shelters, needs and volunteers during cyclones and floods in coastal Andhra Pradesh.',
    problem: 'During disasters, information about shelters, food, medicine and volunteers is scattered across calls and messages.',
    expected: ['Map of shelters with capacity and needs', 'Request and offer help', 'Volunteer assignment', 'Works on poor networks; SMS fallback'],
  },
  {
    id: 'SK-13', title: 'Waste segregation and collection scheduling', theme: 'Energy & Sustainability', depts: ['Chemical', 'Civil', 'IT'],
    summary: 'Schedule pick-ups for plastic and e-waste and reward households and hostels that segregate.',
    problem: 'Mixed waste ends up in landfills because collection of plastic and e-waste is irregular and there is no incentive to segregate.',
    expected: ['Pick-up requests by category', 'Collector route planning', 'Points or rewards for segregation', 'Waste statistics by area'],
  },
  {
    id: 'SK-14', title: 'Student innovation (open problem)', theme: 'Open Innovation', depts: ['All departments'],
    summary: 'Bring your own real-world problem and a software solution for it.',
    problem: 'Identify a real problem from your department, campus, home town or industry that software can solve.',
    expected: ['Clear problem statement and who it affects', 'Working software approach', 'Why your solution is better than what exists'],
  },
];
