/**
 * ============================================================
 *  PROBLEM STATEMENTS
 *
 *  1) SCREENING (Round 1) — teams pick ONE from this list and
 *     quote its ID (e.g. SK-CSE-01) in the PPT.
 *     Same count for every department: 2 per track × 8 tracks = 16.
 *     ⚠ Draft set — review, edit or replace before sharing widely.
 *
 *  2) EVENT DAY (Round 2) — original problem statements are revealed
 *     only on 8 Jan at the briefing. Keep DAY_PROBLEMS empty until then;
 *     the site shows locked cards and a countdown. Fill it (same count
 *     per track) and push just before DAY_REVEAL_AT to reveal them.
 * ============================================================
 */

export type Track = 'CSE' | 'DE' | 'IECT' | 'ECE' | 'ME' | 'EEE' | 'Chemical Engineering' | 'Civil Engineering';

export type Problem = {
  id: string;
  track: Track;
  title: string;
  theme: string;
  summary: string;
  problem: string;
  expected: string[];
};

export const TRACKS: { name: Track; code: string; color: string; full: string }[] = [
  { name: 'CSE', code: 'CSE', color: '#38E1FF', full: 'Computer Science & Engineering' },
  { name: 'DE', code: 'DE', color: '#A78BFA', full: 'Data Engineering' },
  { name: 'IECT', code: 'IECT', color: '#4F7CFF', full: 'Information Engineering and Computational Technology' },
  { name: 'ECE', code: 'ECE', color: '#FF6B8B', full: 'Electronics & Communication Engineering' },
  { name: 'EEE', code: 'EEE', color: '#FFD166', full: 'Electrical & Electronics Engineering' },
  { name: 'ME', code: 'ME', color: '#FF9F43', full: 'Mechanical Engineering' },
  { name: 'Chemical Engineering', code: 'CHEM', color: '#2DD4BF', full: 'Chemical Engineering' },
  { name: 'Civil Engineering', code: 'CIV', color: '#B8FF5C', full: 'Civil Engineering' },
];

export const SCREENING_PROBLEMS: Problem[] = [
  // CSE
  { id: 'SK-CSE-01', track: 'CSE', theme: 'Smart Campus', title: 'Live lab and classroom availability for the campus',
    summary: 'Students waste time searching for a free lab or room. Build a live availability and booking system.',
    problem: 'Labs, seminar halls and classrooms are booked on paper or by phone. Students and clubs cannot see which spaces are free, and clashes are common.',
    expected: ['Timetable-aware live view of free rooms and labs', 'Booking with approval by the in-charge', 'Clash detection and reminders', 'Admin dashboard with usage statistics'] },
  { id: 'SK-CSE-02', track: 'CSE', theme: 'Education', title: 'Syllabus-based practice and progress tracker',
    summary: 'Turn a course syllabus into practice questions and track each student’s weak topics.',
    problem: 'Students do not know which topics they are weak in until exams, and faculty cannot easily give personalised practice.',
    expected: ['Upload syllabus or notes', 'Generate topic-wise practice questions', 'Track scores and weak topics', 'Faculty view of class-wide gaps'] },
  // IECT
  { id: 'SK-IECT-01', track: 'IECT', theme: 'Healthcare', title: 'Token and medicine-stock system for rural health centres',
    summary: 'Reduce queues and stock-outs at primary health centres, with offline support.',
    problem: 'Patients wait hours at primary health centres, and common medicines run out without warning.',
    expected: ['Digital token with SMS or WhatsApp updates', 'Medicine stock and reorder alerts', 'Works offline and syncs later', 'Simple interface in Telugu and English'] },
  { id: 'SK-IECT-02', track: 'IECT', theme: 'Careers', title: 'Internship and placement readiness tracker',
    summary: 'One place for students to track applications, skills, mock tests and deadlines.',
    problem: 'Students miss internship and placement deadlines and do not know which skills they still need for target roles.',
    expected: ['Opportunity board with deadlines and reminders', 'Skill checklist per job role', 'Application status tracking', 'Placement-cell dashboard'] },
  // DE
  { id: 'SK-DE-01', track: 'DE', theme: 'Agriculture', title: 'Crop price and advisory assistant in Telugu',
    summary: 'Give farmers market prices, weather and crop advice by voice and text in Telugu.',
    problem: 'Small farmers sell at low prices because they do not know current market rates or the best time to sell.',
    expected: ['Market price lookup and trends', 'Weather-based alerts', 'Voice or text queries in Telugu', 'Simple advice cards for common crops'] },
  { id: 'SK-DE-02', track: 'DE', theme: 'Education', title: 'Early warning for students at academic risk',
    summary: 'Use attendance and marks data to spot students who need help before exams.',
    problem: 'Counsellors find out that a student is struggling only after results. Attendance and internal marks sit in separate sheets.',
    expected: ['Import attendance and marks (CSV/Sheets)', 'Risk score with clear reasons', 'Counsellor view with follow-up notes', 'Privacy-safe dashboards for HODs'] },
  // ECE
  { id: 'SK-ECE-01', track: 'ECE', theme: 'Transport', title: 'College bus live tracking and arrival estimate',
    summary: 'Use the driver’s phone GPS to show live bus location and expected arrival at each stop.',
    problem: 'Students wait at bus stops without knowing where the bus is. Delays and route changes are not communicated.',
    expected: ['Driver app that shares location', 'Student view with live map and ETA', 'Delay and route-change notifications', 'Works on low bandwidth'] },
  { id: 'SK-ECE-02', track: 'ECE', theme: 'Safety', title: 'Personal safety SOS with trusted contacts',
    summary: 'One-tap SOS that shares live location with trusted contacts and nearby help points.',
    problem: 'In an emergency, sending location and details to family or campus security takes too long.',
    expected: ['One-tap or shake-to-alert SOS', 'Live location sharing to chosen contacts', 'Nearby police, hospital and security contacts', 'Check-in timer for late travel'] },
  // EEE
  { id: 'SK-EEE-01', track: 'EEE', theme: 'Energy', title: 'Building-wise energy monitor and waste alerts',
    summary: 'Show electricity use per building or block and flag waste such as lights and ACs left on.',
    problem: 'Campus electricity bills are high, but nobody can see which building or time slot uses the most power.',
    expected: ['Dashboard from meter readings or simulated data', 'Compare by block, day and time', 'Alerts for unusual use after hours', 'Monthly report with savings suggestions'] },
  { id: 'SK-EEE-02', track: 'EEE', theme: 'Renewable Energy', title: 'Rooftop solar performance and fault alerts',
    summary: 'Compare expected and actual solar generation and flag panels that need cleaning or repair.',
    problem: 'Rooftop solar plants lose output because of dust, shading or faults, and owners notice only when the bill rises.',
    expected: ['Daily generation log (inverter data or manual)', 'Expected vs actual using weather data', 'Alerts for low performance', 'Maintenance history'] },
  // ME
  { id: 'SK-ME-01', track: 'ME', theme: 'Manufacturing', title: 'Machine health log and maintenance alerts for workshops',
    summary: 'Track running hours, faults and service history of machines and warn before breakdowns.',
    problem: 'Workshop and small-industry machines are serviced only after they fail. Service history is kept in registers and is hard to analyse.',
    expected: ['Digital log of running hours, faults and services', 'Upload sensor or CSV readings', 'Rule-based or ML alerts for likely failure', 'Spare-part and service schedule dashboard'] },
  { id: 'SK-ME-02', track: 'ME', theme: 'Transport', title: 'Fleet service and fuel-efficiency tracker',
    summary: 'Help colleges and small transport operators track fuel, mileage and servicing of each vehicle.',
    problem: 'Fuel bills and breakdowns rise because mileage drops and service dates are missed, and nobody tracks it per vehicle.',
    expected: ['Fuel and odometer entry per trip', 'Mileage trend and anomaly alerts', 'Service due reminders', 'Cost report per vehicle'] },
  // Civil Engineering
  { id: 'SK-CIV-01', track: 'Civil Engineering', theme: 'Smart Infrastructure', title: 'Pothole and road-damage reporting with a priority map',
    summary: 'Citizens report road damage with a photo and location; the system ranks repairs by severity and traffic.',
    problem: 'Road damage is reported late or not at all, and municipal teams have no simple way to decide which repairs come first.',
    expected: ['Report with photo, GPS location and description', 'Duplicate detection for the same spot', 'Severity and priority score', 'Map view and status updates for the reporter'] },
  { id: 'SK-CIV-02', track: 'Civil Engineering', theme: 'Disaster Management', title: 'Cyclone and flood relief coordination',
    summary: 'Map shelters, needs and volunteers during cyclones and floods in coastal Andhra Pradesh.',
    problem: 'During disasters, information about shelters, food, medicine and volunteers is scattered across calls and messages.',
    expected: ['Map of shelters with capacity and needs', 'Request and offer help', 'Volunteer assignment', 'Works on poor networks; SMS fallback'] },
  // Chemical Engineering
  { id: 'SK-CHEM-01', track: 'Chemical Engineering', theme: 'Lab Safety', title: 'Chemical inventory and lab-safety tracker',
    summary: 'Know what chemicals are in stock, where they are, when they expire and how to handle them safely.',
    problem: 'Chemistry and chemical-engineering labs track stock manually. Expired or incompatible chemicals and missing safety data sheets are a risk.',
    expected: ['Stock register with QR labels', 'Expiry and low-stock alerts', 'Storage compatibility warnings', 'Quick access to safety data sheets and first-aid steps'] },
  { id: 'SK-CHEM-02', track: 'Chemical Engineering', theme: 'Sustainability', title: 'Waste segregation and collection scheduling',
    summary: 'Schedule pick-ups for plastic and e-waste and reward households and hostels that segregate.',
    problem: 'Mixed waste ends up in landfills because collection of plastic and e-waste is irregular and there is no incentive to segregate.',
    expected: ['Pick-up requests by category', 'Collector route planning', 'Points or rewards for segregation', 'Waste statistics by area'] },
];

/** Original problem statements for the 24-hour round — revealed on the event day. */
/* Reveal time is EVENT.dayRevealAt in src/config/event.ts (editable in the admin panel). */
export const DAY_PER_TRACK = 2; // same count for every department
export const DAY_PROBLEMS: Problem[] = [
  // Fill on the event day, e.g.
  // { id: 'D-CSE-01', track: 'CSE', theme: '…', title: '…', summary: '…', problem: '…', expected: ['…'] },
];
