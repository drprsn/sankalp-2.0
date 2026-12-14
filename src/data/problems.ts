/**
 * ============================================================
 *  PROBLEM STATEMENTS
 *
 *  1) SCREENING (Round 1) — teams pick ONE from this list and
 *     quote its ID (e.g. SK-CSE-01) in the PPT.
 *     Same count for every track: 4 per track × 10 tracks (9 departments + MULTI) = 40.
 *     ⚠ Draft set — review, edit or replace before sharing widely.
 *
 *  2) EVENT DAY (Round 2) — original problem statements are revealed
 *     only on 8 Jan at the briefing. Keep DAY_PROBLEMS empty until then;
 *     the site shows locked cards and a countdown. Fill it (same count
 *     per track) and push just before DAY_REVEAL_AT to reveal them.
 * ============================================================
 */

export type Track = 'CSE' | 'DE' | 'IECT' | 'ECE' | 'ME' | 'EEE' | 'CHEM' | 'CIVIL' | 'MBA' | 'MULTI';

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
  { name: 'CSE', code: 'CSE', color: '#C5EFFF', full: 'Computer Science & Engineering' },
  { name: 'DE', code: 'DE', color: '#A78BFA', full: 'Data Engineering' },
  { name: 'IECT', code: 'IECT', color: '#9DB8FF', full: 'Information Engineering and Computational Technology' },
  { name: 'ECE', code: 'ECE', color: '#FDBA74', full: 'Electronics & Communication Engineering' },
  { name: 'EEE', code: 'EEE', color: '#FFD166', full: 'Electrical & Electronics Engineering' },
  { name: 'ME', code: 'ME', color: '#FF9F43', full: 'Mechanical Engineering' },
  { name: 'CHEM', code: 'CHEM', color: '#2DD4BF', full: 'Chemical Engineering' },
  { name: 'CIVIL', code: 'CIV', color: '#E3F59A', full: 'Civil Engineering' },
  { name: 'MBA', code: 'MBA', color: '#93C5FD', full: 'Master of Business Administration' },
  { name: 'MULTI', code: 'MULTI', color: '#D9F99D', full: 'Multidisciplinary (any mix of branches)' },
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
  { id: 'SK-CSE-03', track: 'CSE', theme: 'Campus Life', title: 'Lost-and-found portal for the campus',
    summary: 'Help students report and recover lost items quickly with photos and smart matching.',
    problem: 'Lost items on campus are announced on notice boards and WhatsApp groups and are rarely returned.',
    expected: ['Report lost or found items with photo and place', 'Match similar reports automatically', 'Secure hand-over with a verification code', 'Admin view for the security desk'] },
  { id: 'SK-CSE-04', track: 'CSE', theme: 'Smart Campus', title: 'Event and club activity hub',
    summary: 'One place for all club events, registrations and attendance certificates.',
    problem: 'Club events are spread across posters, emails and groups, so students miss them and organisers struggle with attendance.',
    expected: ['Event calendar with filters', 'One-tap registration and QR attendance', 'Automatic participation certificates', 'Club dashboard with turnout'] },
  // IECT
  { id: 'SK-IECT-01', track: 'IECT', theme: 'Healthcare', title: 'Token and medicine-stock system for rural health centres',
    summary: 'Reduce queues and stock-outs at primary health centres, with offline support.',
    problem: 'Patients wait hours at primary health centres, and common medicines run out without warning.',
    expected: ['Digital token with SMS or WhatsApp updates', 'Medicine stock and reorder alerts', 'Works offline and syncs later', 'Simple interface in Telugu and English'] },
  { id: 'SK-IECT-02', track: 'IECT', theme: 'Careers', title: 'Internship and placement readiness tracker',
    summary: 'One place for students to track applications, skills, mock tests and deadlines.',
    problem: 'Students miss internship and placement deadlines and do not know which skills they still need for target roles.',
    expected: ['Opportunity board with deadlines and reminders', 'Skill checklist per job role', 'Application status tracking', 'Placement-cell dashboard'] },
  { id: 'SK-IECT-03', track: 'IECT', theme: 'Civic Tech', title: 'Grievance tracker for local bodies',
    summary: 'Citizens raise complaints and follow them until they are resolved.',
    problem: 'Complaints to panchayats and municipalities are lost on paper, and people never learn what happened.',
    expected: ['Raise a complaint with photo and location', 'Status updates and reminders', 'Department-wise routing', 'Resolution-time statistics'] },
  { id: 'SK-IECT-04', track: 'IECT', theme: 'Cyber Safety', title: 'Scam message checker for families',
    summary: 'Help people check whether an SMS, link or call script is a known scam.',
    problem: 'Older family members often fall for fake bank, delivery and prize messages.',
    expected: ['Paste a message to check it', 'Explain the warning signs simply', 'Report new scams to a shared list', 'Works in Telugu and English'] },
  // DE
  { id: 'SK-DE-01', track: 'DE', theme: 'Agriculture', title: 'Crop price and advisory assistant in Telugu',
    summary: 'Give farmers market prices, weather and crop advice by voice and text in Telugu.',
    problem: 'Small farmers sell at low prices because they do not know current market rates or the best time to sell.',
    expected: ['Market price lookup and trends', 'Weather-based alerts', 'Voice or text queries in Telugu', 'Simple advice cards for common crops'] },
  { id: 'SK-DE-02', track: 'DE', theme: 'Education', title: 'Early warning for students at academic risk',
    summary: 'Use attendance and marks data to spot students who need help before exams.',
    problem: 'Counsellors find out that a student is struggling only after results. Attendance and internal marks sit in separate sheets.',
    expected: ['Import attendance and marks (CSV/Sheets)', 'Risk score with clear reasons', 'Counsellor view with follow-up notes', 'Privacy-safe dashboards for HODs'] },
  { id: 'SK-DE-03', track: 'DE', theme: 'Analytics', title: 'Canteen demand forecasting to cut food waste',
    summary: 'Predict daily demand for each canteen item from past sales and events.',
    problem: 'Canteens cook by guesswork, so some items run out early while others are thrown away.',
    expected: ['Record daily sales (CSV or form)', 'Forecast tomorrow’s demand per item', 'Account for holidays and events', 'Waste and savings dashboard'] },
  { id: 'SK-DE-04', track: 'DE', theme: 'Public Data', title: 'Village-level public data dashboard',
    summary: 'Turn open government data into simple charts for a village or mandal.',
    problem: 'Useful public data on rainfall, health and schools exists but is hard for local leaders to read.',
    expected: ['Import open datasets', 'Simple charts in Telugu and English', 'Compare villages or years', 'Shareable one-page report'] },
  // ECE
  { id: 'SK-ECE-01', track: 'ECE', theme: 'Transport', title: 'College bus live tracking and arrival estimate',
    summary: 'Use the driver’s phone GPS to show live bus location and expected arrival at each stop.',
    problem: 'Students wait at bus stops without knowing where the bus is. Delays and route changes are not communicated.',
    expected: ['Driver app that shares location', 'Student view with live map and ETA', 'Delay and route-change notifications', 'Works on low bandwidth'] },
  { id: 'SK-ECE-02', track: 'ECE', theme: 'Safety', title: 'Personal safety SOS with trusted contacts',
    summary: 'One-tap SOS that shares live location with trusted contacts and nearby help points.',
    problem: 'In an emergency, sending location and details to family or campus security takes too long.',
    expected: ['One-tap or shake-to-alert SOS', 'Live location sharing to chosen contacts', 'Nearby police, hospital and security contacts', 'Check-in timer for late travel'] },
  { id: 'SK-ECE-03', track: 'ECE', theme: 'Health', title: 'Elderly fall and inactivity alert',
    summary: 'Use a phone’s sensors to alert family if an elderly person falls or stays inactive too long.',
    problem: 'Elderly people living alone may fall or fall ill without anyone noticing for hours.',
    expected: ['Detect a fall or long inactivity', 'Alert family with location', 'Daily "I am OK" check-in', 'Low battery and offline handling'] },
  { id: 'SK-ECE-04', track: 'ECE', theme: 'Smart Campus', title: 'Classroom noise and air-quality monitor',
    summary: 'Show live noise and air-quality levels for classrooms and labs.',
    problem: 'Crowded rooms get noisy and stuffy, which affects attention, but nobody measures it.',
    expected: ['Readings from a sensor or a phone microphone', 'Live dashboard per room', 'Alerts when levels are too high', 'Weekly report for the department'] },
  // EEE
  { id: 'SK-EEE-01', track: 'EEE', theme: 'Energy', title: 'Building-wise energy monitor and waste alerts',
    summary: 'Show electricity use per building or block and flag waste such as lights and ACs left on.',
    problem: 'Campus electricity bills are high, but nobody can see which building or time slot uses the most power.',
    expected: ['Dashboard from meter readings or simulated data', 'Compare by block, day and time', 'Alerts for unusual use after hours', 'Monthly report with savings suggestions'] },
  { id: 'SK-EEE-02', track: 'EEE', theme: 'Renewable Energy', title: 'Rooftop solar performance and fault alerts',
    summary: 'Compare expected and actual solar generation and flag panels that need cleaning or repair.',
    problem: 'Rooftop solar plants lose output because of dust, shading or faults, and owners notice only when the bill rises.',
    expected: ['Daily generation log (inverter data or manual)', 'Expected vs actual using weather data', 'Alerts for low performance', 'Maintenance history'] },
  { id: 'SK-EEE-03', track: 'EEE', theme: 'Energy', title: 'Household electricity bill explainer',
    summary: 'Explain a home’s electricity bill and suggest ways to reduce it.',
    problem: 'People do not understand slab tariffs and which appliances cause high bills.',
    expected: ['Enter or scan the bill', 'Explain slabs and charges simply', 'Appliance-wise usage estimate', 'Tips to save money'] },
  { id: 'SK-EEE-04', track: 'EEE', theme: 'Mobility', title: 'EV charging slot finder',
    summary: 'Find and book a free EV charging slot nearby.',
    problem: 'EV owners waste time finding working chargers and waiting in queues.',
    expected: ['Map of chargers with live status', 'Book a slot', 'Estimated waiting time', 'Report a faulty charger'] },
  // ME
  { id: 'SK-ME-01', track: 'ME', theme: 'Manufacturing', title: 'Machine health log and maintenance alerts for workshops',
    summary: 'Track running hours, faults and service history of machines and warn before breakdowns.',
    problem: 'Workshop and small-industry machines are serviced only after they fail. Service history is kept in registers and is hard to analyse.',
    expected: ['Digital log of running hours, faults and services', 'Upload sensor or CSV readings', 'Rule-based or ML alerts for likely failure', 'Spare-part and service schedule dashboard'] },
  { id: 'SK-ME-02', track: 'ME', theme: 'Transport', title: 'Fleet service and fuel-efficiency tracker',
    summary: 'Help colleges and small transport operators track fuel, mileage and servicing of each vehicle.',
    problem: 'Fuel bills and breakdowns rise because mileage drops and service dates are missed, and nobody tracks it per vehicle.',
    expected: ['Fuel and odometer entry per trip', 'Mileage trend and anomaly alerts', 'Service due reminders', 'Cost report per vehicle'] },
  { id: 'SK-ME-03', track: 'ME', theme: 'Manufacturing', title: 'Workshop job-card and tool tracker',
    summary: 'Track jobs, tools issued and returned in the college workshop.',
    problem: 'Tools go missing and job progress in workshops is tracked on paper registers.',
    expected: ['Digital job cards with status', 'Tool issue and return with QR', 'Overdue tool alerts', 'Usage report per lab'] },
  { id: 'SK-ME-04', track: 'ME', theme: 'Energy', title: 'Solar dryer planner for farmers',
    summary: 'Help farmers plan crop drying using weather data and a simple solar dryer design.',
    problem: 'Farmers lose produce to rain and poor drying, and do not know the best drying time.',
    expected: ['Weather-based drying schedule', 'Drying time estimate per crop', 'Simple dryer sizing guide', 'Reminders in Telugu'] },
  // Civil Engineering
  { id: 'SK-CIV-01', track: 'CIVIL', theme: 'Smart Infrastructure', title: 'Pothole and road-damage reporting with a priority map',
    summary: 'Citizens report road damage with a photo and location; the system ranks repairs by severity and traffic.',
    problem: 'Road damage is reported late or not at all, and municipal teams have no simple way to decide which repairs come first.',
    expected: ['Report with photo, GPS location and description', 'Duplicate detection for the same spot', 'Severity and priority score', 'Map view and status updates for the reporter'] },
  { id: 'SK-CIV-02', track: 'CIVIL', theme: 'Disaster Management', title: 'Cyclone and flood relief coordination',
    summary: 'Map shelters, needs and volunteers during cyclones and floods in coastal Andhra Pradesh.',
    problem: 'During disasters, information about shelters, food, medicine and volunteers is scattered across calls and messages.',
    expected: ['Map of shelters with capacity and needs', 'Request and offer help', 'Volunteer assignment', 'Works on poor networks; SMS fallback'] },
  { id: 'SK-CIV-03', track: 'CIVIL', theme: 'Construction', title: 'Construction site daily progress log',
    summary: 'Record daily work, materials and labour on a site with photos.',
    problem: 'Small builders track progress in notebooks, causing delays and cost overruns.',
    expected: ['Daily log with photos', 'Material stock and usage', 'Labour attendance', 'Progress vs plan chart'] },
  { id: 'SK-CIV-04', track: 'CIVIL', theme: 'Smart Infrastructure', title: 'Street-light fault reporting',
    summary: 'Citizens report broken street lights; crews see a map and fix list.',
    problem: 'Broken street lights stay off for weeks, making roads unsafe at night.',
    expected: ['Report with photo and location', 'Duplicate detection', 'Crew assignment and status', 'Repair-time statistics'] },
  // Chemical Engineering
  { id: 'SK-CHEM-01', track: 'CHEM', theme: 'Lab Safety', title: 'Chemical inventory and lab-safety tracker',
    summary: 'Know what chemicals are in stock, where they are, when they expire and how to handle them safely.',
    problem: 'Chemistry and chemical-engineering labs track stock manually. Expired or incompatible chemicals and missing safety data sheets are a risk.',
    expected: ['Stock register with QR labels', 'Expiry and low-stock alerts', 'Storage compatibility warnings', 'Quick access to safety data sheets and first-aid steps'] },
  { id: 'SK-CHEM-02', track: 'CHEM', theme: 'Sustainability', title: 'Waste segregation and collection scheduling',
    summary: 'Schedule pick-ups for plastic and e-waste and reward households and hostels that segregate.',
    problem: 'Mixed waste ends up in landfills because collection of plastic and e-waste is irregular and there is no incentive to segregate.',
    expected: ['Pick-up requests by category', 'Collector route planning', 'Points or rewards for segregation', 'Waste statistics by area'] },
  { id: 'SK-CHEM-03', track: 'CHEM', theme: 'Water', title: 'Water quality reporting and testing tracker',
    summary: 'Record water test results and warn when a source becomes unsafe.',
    problem: 'Village water sources are tested irregularly, and results do not reach the people who drink the water.',
    expected: ['Enter test results (pH, TDS and more)', 'Safe or unsafe indicator per source', 'Alerts to residents', 'Map of sources'] },
  { id: 'SK-CHEM-04', track: 'CHEM', theme: 'Industry', title: 'Process safety checklist app for small plants',
    summary: 'Digital daily safety checklists for small chemical and food units.',
    problem: 'Small plants skip safety checks because paper checklists are tedious and nobody reviews them.',
    expected: ['Daily checklists by area', 'Photo evidence for issues', 'Escalation for missed checks', 'Monthly safety score'] },
  // MBA — business and management
  { id: 'SK-MBA-01', track: 'MBA', theme: 'Small Business', title: 'Billing, stock and credit helper for local shops',
    summary: 'Help small shops bill quickly, track stock and know their daily profit and pending credit.',
    problem: 'Kirana, stationery and medical shops near the campus still keep sales, stock and customer credit (khata) in notebooks. Owners do not know their real profit, run out of fast-moving items and forget to collect dues.',
    expected: ['Quick billing with a GST-ready invoice', 'Stock list with low-stock alerts', 'Customer credit (khata) with payment reminders', 'Daily and monthly sales and profit dashboard'] },
  { id: 'SK-MBA-02', track: 'MBA', theme: 'Marketing', title: 'Customer feedback and review insights for local businesses',
    summary: 'Collect customer feedback in one place and turn it into clear actions for the owner.',
    problem: 'Restaurants, salons and shops get feedback scattered across reviews, WhatsApp and word of mouth. They cannot see what customers like, what they complain about, or whether things are improving.',
    expected: ['Feedback form through a QR code at the counter', 'Positive or negative tone and the most common complaints', 'Rating trends over weeks and months', 'Suggested actions or offers to win customers back'] },
  { id: 'SK-MBA-03', track: 'MBA', theme: 'Finance', title: 'Money manager and financial-literacy coach for students',
    summary: 'Help students track spending, save towards goals and learn money basics in simple language.',
    problem: 'Many students run out of pocket money before the month ends and know little about budgeting, saving, credit scores or safe investing, which leaves them open to costly loan apps.',
    expected: ['Expense logging with categories', 'Monthly budget and savings goals with alerts', 'Short lessons on budgeting, SIPs, insurance and credit scores', 'Warning signs of unsafe loan apps'] },
  { id: 'SK-MBA-04', track: 'MBA', theme: 'Entrepreneurship', title: 'Startup idea validator and business plan builder',
    summary: 'Guide student founders from a raw idea to a clear business model and a one-page plan.',
    problem: 'Students with startup ideas do not know how to check the market, plan costs and pricing, or present the idea to an incubator or investor, so good ideas stall early.',
    expected: ['Guided business model canvas', 'Customer survey and competitor comparison', 'Cost, pricing and break-even calculator', 'One-page business plan and pitch summary to download'] },
  // MULTI — multidisciplinary
  { id: 'SK-MULTI-01', track: 'MULTI', theme: 'Agriculture', title: 'Farm-to-hostel fresh produce link',
    summary: 'Connect nearby farmers directly with college hostels and canteens.',
    problem: 'Hostels buy through middlemen while nearby farmers get low prices for the same produce.',
    expected: ['Farmers list daily produce', 'Hostels place orders', 'Delivery scheduling', 'Fair-price dashboard'] },
  { id: 'SK-MULTI-02', track: 'MULTI', theme: 'Disaster Management', title: 'Heatwave safety alerts for workers',
    summary: 'Warn outdoor workers and employers about dangerous heat and safe work hours.',
    problem: 'Construction and farm workers suffer heatstroke during summer heatwaves.',
    expected: ['Local heat index alerts', 'Safe-hours schedule', 'Hydration reminders', 'SOS to a supervisor'] },
  { id: 'SK-MULTI-03', track: 'MULTI', theme: 'Sustainability', title: 'Campus carbon footprint tracker',
    summary: 'Estimate the campus carbon footprint from electricity, transport and waste data.',
    problem: 'The college has no simple way to measure and reduce its carbon footprint.',
    expected: ['Collect data from departments', 'Footprint by source', 'Reduction targets and tips', 'Yearly comparison'] },
  { id: 'SK-MULTI-04', track: 'MULTI', theme: 'Open Innovation', title: 'Student innovation (bring your own problem)',
    summary: 'Bring your own real-world problem and a software solution for it.',
    problem: 'Pick a real problem from your branch, campus, village or industry that software can solve.',
    expected: ['Clear problem and who it affects', 'Working software approach', 'Why it is better than what exists'] },
];

/** Original problem statements for the 24-hour round — revealed on the event day. */
/* Reveal time is EVENT.dayRevealAt in src/config/event.ts (editable in the admin panel). */
export const DAY_PER_TRACK = 2; // same count for every department
export const DAY_PROBLEMS: Problem[] = [
  // Fill on the event day, e.g.
  // { id: 'D-CSE-01', track: 'CSE', theme: '…', title: '…', summary: '…', problem: '…', expected: ['…'] },
];
