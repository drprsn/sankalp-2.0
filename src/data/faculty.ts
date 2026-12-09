/**
 * Faculty of MVGRCE(A) — shown in the "Faculty" directory (names only, no photos or links).
 * dept must be one of: CSE, DE, IECT, ECE, ME, EEE, CHEM, CIVIL, MBA.
 * Editable in Admin → Team & faculty (paste from Excel supported).
 */
export type Faculty = { name: string; designation: string; dept: string };

/** Departments shown in the faculty directory and the mentor picker (students come from the 8 engineering departments). */
export const FACULTY_DEPTS = ['CSE', 'DE', 'IECT', 'ECE', 'ME', 'EEE', 'CHEM', 'CIVIL', 'MBA'];

export const FACULTY: Faculty[] = [
 {
  "name": "Dr. P. Markandeya Raju",
  "designation": "Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Dr. S. Chandra Mouli",
  "designation": "Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Dr. S. M. Sagar Varma",
  "designation": "Associate Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Dr. Ch. V. Ravi Sankar",
  "designation": "Associate Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Dr. A. Vara Prasad",
  "designation": "Associate Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Dr. P. Sudheer",
  "designation": "Associate Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Dr. V. Vinay",
  "designation": "Associate Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Mr. R. P. Singh",
  "designation": "Distinguished Assistant Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Dr. S. Siva Bhanu Sai Kumar",
  "designation": "Distinguished Assistant Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Dr. K. Santosh Kumar",
  "designation": "Distinguished Assistant Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Mr. B. Ramu",
  "designation": "Distinguished Assistant Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Mr. T. P. Sreejani",
  "designation": "Senior Assistant Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Mr. S. Purushotham Rao",
  "designation": "Senior Assistant Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Mr. W. Sai Deepak",
  "designation": "Senior Assistant Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Mr. Kalyan A. V. S",
  "designation": "Senior Assistant Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Mr. B. V. Joga Rao",
  "designation": "Senior Assistant Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Mr. G. Rahul Reddy",
  "designation": "Senior Assistant Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Mr. A. Sai Kumar",
  "designation": "Senior Assistant Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Ms. M. Sai Priya",
  "designation": "Senior Assistant Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Mr. Landa Sankarrao",
  "designation": "Assistant Professor",
  "dept": "CIVIL"
 },
 {
  "name": "Dr. R. Gowrisankar Rao",
  "designation": "Professor",
  "dept": "EEE"
 },
 {
  "name": "Dr. Sarat Kumar Sahu",
  "designation": "Professor",
  "dept": "EEE"
 },
 {
  "name": "Dr. K. S. Ravi Kumar",
  "designation": "Professor",
  "dept": "EEE"
 },
 {
  "name": "Mr. M. Venu Madhav",
  "designation": "Professor-TP",
  "dept": "EEE"
 },
 {
  "name": "Mr. P. Sai Srinivas",
  "designation": "Associate Professor-TP",
  "dept": "EEE"
 },
 {
  "name": "Mr. K. Prasada Rao",
  "designation": "Associate Professor-TP",
  "dept": "EEE"
 },
 {
  "name": "Mr. P. A. Mohan Rao",
  "designation": "Associate Professor-TP",
  "dept": "EEE"
 },
 {
  "name": "Mr. Ch. Bhavani Sankar",
  "designation": "Associate Professor-TP",
  "dept": "EEE"
 },
 {
  "name": "Mr. P. Gurumurthy Reddy",
  "designation": "Senior Assistant Professor",
  "dept": "EEE"
 },
 {
  "name": "Mr. S. M. K. Patnaik",
  "designation": "Senior Assistant Professor",
  "dept": "EEE"
 },
 {
  "name": "Mr. G. Shankar Mani",
  "designation": "Senior Assistant Professor",
  "dept": "EEE"
 },
 {
  "name": "Dr. K.V.L. Raju",
  "designation": "Professor",
  "dept": "ME"
 },
 {
  "name": "Dr. R. Ramesh",
  "designation": "Professor",
  "dept": "ME"
 },
 {
  "name": "Dr. Y. M. C. Sekhar",
  "designation": "Professor",
  "dept": "ME"
 },
 {
  "name": "Dr. S. Adinarayana",
  "designation": "Professor",
  "dept": "ME"
 },
 {
  "name": "Dr. N. Ravi Kumar",
  "designation": "Professor",
  "dept": "ME"
 },
 {
  "name": "Dr. I. Sudhakar",
  "designation": "Professor",
  "dept": "ME"
 },
 {
  "name": "Dr. Praveen Kalla",
  "designation": "Professor",
  "dept": "ME"
 },
 {
  "name": "Dr. M. Kannam Naidu",
  "designation": "Professor",
  "dept": "ME"
 },
 {
  "name": "Dr. S. Srinivasa Rao",
  "designation": "Professor",
  "dept": "ME"
 },
 {
  "name": "Dr. M. Anil Prakash",
  "designation": "Professor",
  "dept": "ME"
 },
 {
  "name": "Dr. B. A. Ranganath",
  "designation": "Professor",
  "dept": "ME"
 },
 {
  "name": "Dr. S. Subrahmanyam M",
  "designation": "Professor",
  "dept": "ME"
 },
 {
  "name": "Dr. R. S. U. M. Raju",
  "designation": "Professor",
  "dept": "ME"
 },
 {
  "name": "Dr. B. Madhava Varma",
  "designation": "Associate Professor",
  "dept": "ME"
 },
 {
  "name": "Dr. K. Ajay",
  "designation": "Associate Professor",
  "dept": "ME"
 },
 {
  "name": "Dr. S. Sanyasi Naidu",
  "designation": "Associate Professor",
  "dept": "ME"
 },
 {
  "name": "Dr. G. Veeraiah",
  "designation": "Associate Professor",
  "dept": "ME"
 },
 {
  "name": "Dr. Varun Chebrolu",
  "designation": "Associate Professor",
  "dept": "ME"
 },
 {
  "name": "Mr. G. Satyanarayana",
  "designation": "Associate Professor-TP",
  "dept": "ME"
 },
 {
  "name": "Mr. Rajesh Guntur",
  "designation": "Associate Professor-TP",
  "dept": "ME"
 },
 {
  "name": "Dr. G. Pramod Kumar",
  "designation": "Associate Professor",
  "dept": "ME"
 },
 {
  "name": "Mr. M. Y. Prasada Rao",
  "designation": "Distinguished Assistant Professor",
  "dept": "ME"
 },
 {
  "name": "Mr. K. Pavan Kumar",
  "designation": "Distinguished Assistant Professor",
  "dept": "ME"
 },
 {
  "name": "Mr. D. Santhosh Kumar",
  "designation": "Senior Assistant Professor",
  "dept": "ME"
 },
 {
  "name": "Mr. P. Sreenu",
  "designation": "Senior Assistant Professor",
  "dept": "ME"
 },
 {
  "name": "Dr. B. Murali Krishna",
  "designation": "Senior Assistant Professor",
  "dept": "ME"
 },
 {
  "name": "Mr. N. Phani Kumar",
  "designation": "Assistant Professor",
  "dept": "ME"
 },
 {
  "name": "Dr. M. Sunil Prakash",
  "designation": "Professor",
  "dept": "ECE"
 },
 {
  "name": "Dr. Sk. Mastan Vali",
  "designation": "Professor",
  "dept": "ECE"
 },
 {
  "name": "Dr. D. Rama Devi",
  "designation": "Professor",
  "dept": "ECE"
 },
 {
  "name": "Dr. G. Anjaneyulu",
  "designation": "Professor",
  "dept": "ECE"
 },
 {
  "name": "Dr. M. Satyanarayana",
  "designation": "Professor",
  "dept": "ECE"
 },
 {
  "name": "Dr. P. U. K. Prabha",
  "designation": "Professor",
  "dept": "ECE"
 },
 {
  "name": "Dr. V. Lavanya",
  "designation": "Professor",
  "dept": "ECE"
 },
 {
  "name": "Dr. I. Kranthi Kiran",
  "designation": "Professor",
  "dept": "ECE"
 },
 {
  "name": "Dr. P. Surya Prasad",
  "designation": "Professor",
  "dept": "ECE"
 },
 {
  "name": "Dr. V. N. L. Kumar",
  "designation": "Professor",
  "dept": "ECE"
 },
 {
  "name": "Dr. T. A. N. S. N. Varma",
  "designation": "Professor",
  "dept": "ECE"
 },
 {
  "name": "Dr. M. L. P. Rani",
  "designation": "Professor",
  "dept": "ECE"
 },
 {
  "name": "Dr. G. Vimala Kumari",
  "designation": "Associate Professor",
  "dept": "ECE"
 },
 {
  "name": "Dr. B. Srinivas",
  "designation": "Associate Professor",
  "dept": "ECE"
 },
 {
  "name": "Dr. B. Lavanya",
  "designation": "Associate Professor",
  "dept": "ECE"
 },
 {
  "name": "Dr. D. Raja Ramesh",
  "designation": "Associate Professor",
  "dept": "ECE"
 },
 {
  "name": "Mr. N. Shanmukha Rao",
  "designation": "Associate Professor-TP",
  "dept": "ECE"
 },
 {
  "name": "Ms. U. N. Subhadra Devi",
  "designation": "Associate Professor-TP",
  "dept": "ECE"
 },
 {
  "name": "Mr. K. Rakesh",
  "designation": "Associate Professor-TP",
  "dept": "ECE"
 },
 {
  "name": "Dr. K. S. N. Raju",
  "designation": "Associate Professor",
  "dept": "ECE"
 },
 {
  "name": "Dr. Yogananda Patnaik",
  "designation": "Associate Professor",
  "dept": "ECE"
 },
 {
  "name": "Dr. A. Ashok Kumar",
  "designation": "Associate Professor",
  "dept": "ECE"
 },
 {
  "name": "Mr. P. Pavan Kumar",
  "designation": "Distinguished Assistant Professor",
  "dept": "ECE"
 },
 {
  "name": "Dr. N. Gopi Chand",
  "designation": "Distinguished Assistant Professor",
  "dept": "ECE"
 },
 {
  "name": "Mr. S Kumar",
  "designation": "Distinguished Assistant Professor",
  "dept": "ECE"
 },
 {
  "name": "Mr. P. Divakara Varma",
  "designation": "Senior Assistant Professor",
  "dept": "ECE"
 },
 {
  "name": "Mr. Sudhansu Sekhar Behera",
  "designation": "Senior Assistant Professor",
  "dept": "ECE"
 },
 {
  "name": "Mr. V. Appala Raju",
  "designation": "Assistant Professor",
  "dept": "ECE"
 },
 {
  "name": "Mr. G. V. S. S. Subba Rao",
  "designation": "ISDLO",
  "dept": "ECE"
 },
 {
  "name": "Mr. P. S. Sitharama Raju",
  "designation": "Professor",
  "dept": "CSE"
 },
 {
  "name": "Dr. C. K. Chakravarthy",
  "designation": "Professor",
  "dept": "CSE"
 },
 {
  "name": "Dr. B. Aruna Kumari",
  "designation": "Professor",
  "dept": "CSE"
 },
 {
  "name": "Dr. T. Pavan Kumar",
  "designation": "Professor",
  "dept": "CSE"
 },
 {
  "name": "Dr. K. Sobha Rani",
  "designation": "Professor",
  "dept": "CSE"
 },
 {
  "name": "Dr. R. Ravikanth",
  "designation": "Associate Professor-TP",
  "dept": "CSE"
 },
 {
  "name": "Mr. K. V. Subba Raju",
  "designation": "Associate Professor-TP",
  "dept": "CSE"
 },
 {
  "name": "Mr. P. L. N. Raju",
  "designation": "Associate Professor-TP",
  "dept": "CSE"
 },
 {
  "name": "Dr. K. Santosh Jhansi",
  "designation": "Associate Professor",
  "dept": "CSE"
 },
 {
  "name": "Mr. K. A. Prasad Raju",
  "designation": "Associate Professor-TP",
  "dept": "CSE"
 },
 {
  "name": "Ms. M. Priyanka",
  "designation": "Associate Professor-TP",
  "dept": "CSE"
 },
 {
  "name": "Ms. M. B. Rani",
  "designation": "Associate Professor-TP",
  "dept": "CSE"
 },
 {
  "name": "Mr. T. Chaitanya Kumar",
  "designation": "Associate Professor-TP",
  "dept": "CSE"
 },
 {
  "name": "Dr. P. R. Santosh Naidu",
  "designation": "Distinguished Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Mr. N. Narendra Kumar",
  "designation": "Senior Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Mr. R. Ravikumar",
  "designation": "Senior Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Mr. M. Vamsi Krishna",
  "designation": "Senior Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Ms. V. Lavanya",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Mr. K. Leela Prasad",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Mr. K. Dileep Kumar",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Mr. G. Lakshmana Rao",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Ms. N. Aswani",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Ms. K. Hymavathi",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Ms. K. Janaki",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Mr. Y. Surya Prakash",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Ms. Pyla Jyothi",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Ms. K. Bangaru Krishna Veni",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Ms. S. Venkata Pratyusha Kumari",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Ms. Ch. Roopa Devi",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Mr. K. Ravi Kumar",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Mr. B. Madhusudhana Rao",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Ms. P. Shirisha",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Ms. K. Harini",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Mr. K. Bhanu Prakash",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Ms. L. Pratyusha",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Mr. Pankaj Kumar Sharma",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Ms. G. Triveni",
  "designation": "Assistant Professor",
  "dept": "CSE"
 },
 {
  "name": "Dr. B. Sarva Rao",
  "designation": "Professor",
  "dept": "CHEM"
 },
 {
  "name": "Dr. G. V. S. K. Reddy",
  "designation": "Professor",
  "dept": "CHEM"
 },
 {
  "name": "Dr. D. Krishna",
  "designation": "Professor",
  "dept": "CHEM"
 },
 {
  "name": "Dr. B. V. Ramanaiah",
  "designation": "Professor",
  "dept": "CHEM"
 },
 {
  "name": "Dr. D. Venkata Padma",
  "designation": "Associate Professor",
  "dept": "CHEM"
 },
 {
  "name": "Dr. Abdul Rajack",
  "designation": "Associate Professor",
  "dept": "CHEM"
 },
 {
  "name": "Mr. G. Ravi Kishore",
  "designation": "Associate Professor-TP",
  "dept": "CHEM"
 },
 {
  "name": "Ms. R. Hemalatha",
  "designation": "Senior Assistant Professor",
  "dept": "CHEM"
 },
 {
  "name": "Dr. Abdulla Sheikh",
  "designation": "Senior Assistant Professor",
  "dept": "CHEM"
 },
 {
  "name": "Dr. D. U. S. L. Deepthi",
  "designation": "Assistant Professor",
  "dept": "CHEM"
 },
 {
  "name": "Dr. V. Nagesh",
  "designation": "Professor",
  "dept": "IECT"
 },
 {
  "name": "Dr. P. Srinivasa Rao",
  "designation": "Professor",
  "dept": "IECT"
 },
 {
  "name": "Mr. G. Srikanth",
  "designation": "Professor-TP",
  "dept": "IECT"
 },
 {
  "name": "Dr. B. Srinivas",
  "designation": "Professor",
  "dept": "IECT"
 },
 {
  "name": "Dr. Anjanadevi Bondalapati",
  "designation": "Associate Professor",
  "dept": "IECT"
 },
 {
  "name": "Dr. M. Chandra Sekhar",
  "designation": "Associate Professor",
  "dept": "IECT"
 },
 {
  "name": "Mr. D. Nagendra Kumar",
  "designation": "Associate Professor-TP",
  "dept": "IECT"
 },
 {
  "name": "Dr. M. Swarna",
  "designation": "Associate Professor",
  "dept": "IECT"
 },
 {
  "name": "Ms. B. Sujata",
  "designation": "Associate Professor-TP",
  "dept": "IECT"
 },
 {
  "name": "Dr. M. Srinivasa Rao",
  "designation": "Senior Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Ms. P. Ramya",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Mr. R. Ravi",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Mr. L. Kiran Kumar",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Ms. D. Gayatri",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Ms. M. Sai Vasanthi",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Ms. M. Syamala Kumari",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Ms. G. Bhagyalakshmi",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Ms. Andhavarapu Bhanusri",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Ms. Priyanka Balaga",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Ms. Mongam Sree Bala Deepthi",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Ms. D. Sheetal Sharma",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Ms. P. S. S. Geethika",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Ms. S. B. V. Varalakshmi",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Ms. K. Kiranmai",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Ms. G. Srirupa",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Ms. P. Sandhya",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Ms. N. Ch. Sai Meghana",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Ms. G. Pravallika",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Mr. A. Tharun Kumar",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Ms. Ch. Gunalakshmi",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Mr. M. Satish Kumar",
  "designation": "Assistant Professor",
  "dept": "IECT"
 },
 {
  "name": "Dr. P. Satheesh",
  "designation": "Professor",
  "dept": "DE"
 },
 {
  "name": "Dr. S. Atchuta Rao",
  "designation": "Professor",
  "dept": "DE"
 },
 {
  "name": "Dr. P. Srinivasa Rao",
  "designation": "Professor",
  "dept": "DE"
 },
 {
  "name": "Dr. V. Jyothi",
  "designation": "Associate Professor",
  "dept": "DE"
 },
 {
  "name": "Dr. Y. H. Prasanna Raju",
  "designation": "Associate Professor",
  "dept": "DE"
 },
 {
  "name": "Dr. G. S. N. Reddy",
  "designation": "Associate Professor",
  "dept": "DE"
 },
 {
  "name": "Ms. N. Sushma Rani",
  "designation": "Distinguished Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Dr. Govindarao Tamminaina",
  "designation": "Senior Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Mr. V. Manikanta",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Mr. S. Paparao",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Ms. B. Sowjanya",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Ms. K. Swathi",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Ms. N. Sowjanya Kumari",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Mr. V. Kiran Kumar",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Ms. K. Amaravathi",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Ms. G. Gayathri",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Ms. A. Sruthi Patro",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Ms. S. Nikhila",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Ms. I. Gayathri",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Ms. K. Papayamma",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Mr. S. Palavelli",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Ms. G. Lalitha",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Ms. P. Monika",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Mr. Kottakota Venkata Rao",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Ms. J. Anjali Devi",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Ms. G. Aparanjini",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Ms. D. Tulasi",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Mr. A. Punya Vardhan Raj",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Mr. M. Aswini Kumar",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Mr. L. Sai Ganesh",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Ms. D. Sravani",
  "designation": "Assistant Professor",
  "dept": "DE"
 },
 {
  "name": "Dr. E. V. P. A. S. Pallavi",
  "designation": "",
  "dept": "MBA"
 },
 {
  "name": "Dr. Siddardha Dusi",
  "designation": "",
  "dept": "MBA"
 },
 {
  "name": "Dr. M. V. V. Bhanu",
  "designation": "",
  "dept": "MBA"
 },
 {
  "name": "Mr. E. Siva Kalyan Kumar",
  "designation": "",
  "dept": "MBA"
 },
 {
  "name": "Dr. T. Sai Prasad",
  "designation": "",
  "dept": "MBA"
 },
 {
  "name": "Dr. P. Madhavi Lakshmi",
  "designation": "",
  "dept": "MBA"
 },
 {
  "name": "Dr. V. S. M. Srinivas",
  "designation": "",
  "dept": "MBA"
 },
 {
  "name": "Dr. T. Narayana Rao",
  "designation": "",
  "dept": "MBA"
 },
 {
  "name": "Ms. N. Divya Jayalakshmi",
  "designation": "",
  "dept": "MBA"
 },
 {
  "name": "Ms. Varada Mounika",
  "designation": "",
  "dept": "MBA"
 },
 {
  "name": "Dr. B. S. N. Raju",
  "designation": "",
  "dept": "MBA"
 },
 {
  "name": "Dr. V. S. K. Varma",
  "designation": "",
  "dept": "MBA"
 },
 {
  "name": "Dr. B. Vishnu Varma",
  "designation": "",
  "dept": "MBA"
 },
 {
  "name": "Mr. K. Hari Krishna Prasad",
  "designation": "",
  "dept": "MBA"
 },
 {
  "name": "Dr. K. S. N. Murthy",
  "designation": "",
  "dept": "MBA"
 },
 {
  "name": "Ms. B. V. Samyukta",
  "designation": "",
  "dept": "MBA"
 },
 {
  "name": "Ms. S. Swathi",
  "designation": "",
  "dept": "MBA"
 }
];
