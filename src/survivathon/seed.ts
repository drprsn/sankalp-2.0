import type { Puzzle } from './lib';

/**
 * Starter puzzles for the Survivathon. The same for every branch: no coding, only logic, observation and fun.
 * The admin can edit, delete or reorder them, and add pictures (Admin → Survivathon → Puzzles).
 * Answer: several accepted answers separated by "|". Spaces, capitals and punctuation do not matter.
 * Choice puzzles: the answer is the letter of the right option (A, B, C…).
 */
type Seed = Omit<Puzzle, 'id' | 'order' | 'active' | 'image'> & { image?: string };

const R1 = 'Round 1 · Cinema Emoji';
const R2 = 'Round 2 · Guess the Star';
const R3 = 'Round 3 · Logic Lock';
const R4 = 'Round 4 · Word Play';
const R5 = 'Round 5 · Speed & Memory';

const t = (round: string, title: string, question: string, answer: string, x: Partial<Seed> = {}): Seed =>
  ({ round, type: 'text', title, question, memorise: '', options: [], answer, hint: '', explanation: '', time: 60, points: 100, showFor: 0, double: false, ...x });
const c = (round: string, title: string, question: string, options: string[], answer: string, x: Partial<Seed> = {}): Seed =>
  t(round, title, question, answer, { type: 'choice', options, ...x });
const f = (round: string, title: string, memorise: string, question: string, answer: string, showFor: number, x: Partial<Seed> = {}): Seed =>
  t(round, title, question, answer, { type: 'flash', memorise, showFor, time: 30, ...x });

const SEED: Seed[] = [
  // ---------------------------------------------------------------- Round 1: guess the film from emojis
  t(R1, 'Tiny revenge', '🪰 ➕ 😡 ➕ 💔\nA man comes back as a tiny insect to take revenge.\nName the film.', 'Eega|Eaga|Naan Ee|Makkhi', { hint: 'Telugu · 2012 · S. S. Rajamouli', explanation: 'Eega (2012): the hero is reborn as a housefly.' }),
  t(R1, 'The kingdom', '🌊 🧗‍♂️ ➕ 👑 ➕ 🗡️ ➕ 🏰\nA young man climbs a giant waterfall and finds his kingdom.\nName the film.', 'Baahubali|Bahubali|Baahubali The Beginning|Bahubali The Beginning', { hint: 'The kingdom is Mahishmati', explanation: 'Baahubali: The Beginning (2015).' }),
  t(R1, 'Fire and water', '🔥 ➕ 🌊 ➕ 🐅 ➕ 🏍️ ➕ 🤝\nTwo friends, one fire and one water.\nName the film.', 'RRR|Rise Roar Revolt|Roudram Ranam Rudhiram', { hint: 'Three letters', explanation: 'RRR (2022), with Ram Charan and NTR Jr.' }),
  t(R1, "Won't bow down", '🌲🔴🪵 ➕ 🚚 ➕ 🙅‍♂️⬇️\nA labourer rises in the red sandalwood trade.\nName the film.', 'Pushpa|Pushpa The Rise|Pushpa 1', { hint: 'Telugu · Allu Arjun', explanation: 'Pushpa: The Rise (2021).' }),
  t(R1, 'One long night', '⛓️ ➕ 🚚 ➕ 🌙 ➕ 👧\nA just-released prisoner drives a lorry through one long night.\nName the film.', 'Kaithi|Kaidhi|Khaidi', { hint: 'Tamil · 2019 · Karthi', explanation: 'Kaithi (2019), directed by Lokesh Kanagaraj.' }),
  t(R1, 'Machine in love', '🤖 ➕ ❤️ ➕ 👩‍🔬 ➕ 🦟\nA scientist builds a robot that falls in love.\nName the film.', 'Enthiran|Endhiran|Robot|Robo', { hint: 'Tamil · 2010 · Rajinikanth', explanation: 'Enthiran (2010), released in Telugu as Robo.' }),
  t(R1, 'School reunion', '📸 ➕ 🏫 ➕ 👫 ➕ 🔁\nTwo school sweethearts meet again at a reunion, 22 years later.\nName the film.', '96|Ninety Six|Ninetysix', { hint: 'The film title is a number', explanation: '96 (2018), Tamil.' }),
  t(R1, 'The perfect alibi', '📺🎬 ➕ 👨‍👩‍👧‍👧 ➕ 🕵️ ➕ 📅\nA cable TV operator uses films to protect his family.\nName the film.', 'Drishyam|Drushyam|Drishya', { hint: 'Malayalam · Mohanlal', explanation: 'Drishyam (2013), later remade in many languages.' }),
  t(R1, 'Three loves', '🦋 ➕ ❤️ ➕ ❤️ ➕ ❤️ ➕ 🧔\nOne man, three love stories, three stages of life.\nName the film.', 'Premam|Prema', { hint: 'Malayalam · 2015', explanation: 'Premam (2015), with Nivin Pauly.' }),
  t(R1, 'Village superhero', '⚡ ➕ 🦸 ➕ 🧵 ➕ 🏘️\nA village tailor gets super powers after a lightning strike.\nName the film.', 'Minnal Murali|Minnal', { hint: 'Malayalam · Tovino Thomas', explanation: 'Minnal Murali (2021).' }),
  t(R1, 'The cave rescue', '👬👬👬 ➕ 🕳️ ➕ 🏞️ ➕ 🪢\nFriends on a trip to Kodaikanal; one falls into a deep cave.\nName the film.', 'Manjummel Boys|Manjummel', { hint: 'Malayalam · 2024', explanation: 'Manjummel Boys (2024), based on a true story at Guna Caves.' }),
  c(R1, 'Odd one out', 'Which of these films was NOT directed by S. S. Rajamouli?', ['Eega', 'Magadheera', 'Arya', 'Sye'], 'C', { time: 30, explanation: 'Arya (2004) was directed by Sukumar.' }),

  // ---------------------------------------------------------------- Round 2: guess the star from three clues (the admin may add a picture)
  t(R2, 'Star 1', 'Clue 1: worked as a bus conductor in Bengaluru\nClue 2: called "Superstar"\nClue 3: Baashha, Enthiran, Jailer\nWho is it?', 'Rajinikanth|Rajnikanth|Rajinikant|Rajni|Rajini', { hint: 'Tamil cinema', points: 100 }),
  t(R2, 'Star 2', "Clue 1: his 150th film was 'Khaidi No. 150'\nClue 2: called \"Mega Star\"\nClue 3: Indra, Tagore\nWho is it?", 'Chiranjeevi|Chiru|Chiranjivi', { hint: 'Telugu cinema' }),
  t(R2, 'Star 3', 'Clue 1: trained as a lawyer\nClue 2: the "Megastar" of Malayalam cinema\nClue 3: Oru Vadakkan Veeragatha, Bheeshma Parvam\nWho is it?', 'Mammootty|Mammooty|Mamootty|Mammukka', { hint: 'Malayalam cinema' }),
  t(R2, 'Star 4', 'Clue 1: played 10 different roles in one film\nClue 2: called "Ulaganayagan"\nClue 3: Dasavathaaram, Vikram\nWho is it?', 'Kamal Haasan|Kamal Hassan|Kamal Hasan|Kamal|Kamalhaasan', { hint: 'Tamil cinema' }),
  t(R2, 'Star 5', 'Clue 1: played Komaram Bheem in RRR\nClue 2: called "Young Tiger"\nClue 3: Temper, Janatha Garage\nWho is it?', 'NTR|Jr NTR|NTR Jr|Junior NTR|Tarak|NTR Junior', { hint: 'Telugu cinema' }),
  t(R2, 'Star 6', 'Clue 1: National Award for Best Actor for Pushpa: The Rise\nClue 2: called "Icon Star"\nClue 3: Arya, Ala Vaikunthapurramuloo\nWho is it?', 'Allu Arjun|Bunny|Alluarjun', { hint: 'Telugu cinema' }),
  t(R2, 'Star 7', 'Clue 1: played Georgekutty in Drishyam\nClue 2: called "The Complete Actor"\nClue 3: Lucifer, Kireedam\nWho is it?', 'Mohanlal|Mohan Lal|Lalettan', { hint: 'Malayalam cinema' }),
  t(R2, 'Star 8', "Clue 1: sang 'Why This Kolaveri Di'\nClue 2: National Award for Asuran\nClue 3: Aadukalam, Vada Chennai\nWho is it?", 'Dhanush|Danush', { hint: 'Tamil cinema' }),
  t(R2, 'Star 9', 'Clue 1: played Bhanwar Singh Shekhawat in Pushpa\nClue 2: Kumbalangi Nights, Aavesham\nClue 3: often called FaFa\nWho is it?', 'Fahadh Faasil|Fahad Fasil|Fahadh Fasil|Fahad Faasil|Fahadh|Fahad|FaFa', { hint: 'Malayalam cinema' }),
  c(R2, 'Which language?', "The film 'Premam' was first made in which language?", ['Telugu', 'Tamil', 'Malayalam', 'Kannada'], 'C', { time: 20 }),

  // ---------------------------------------------------------------- Round 3: logic
  t(R3, 'Number trail', 'Find the next number:\n2, 6, 12, 20, 30, ?', '42', { time: 60, hint: 'Look at 1×2, 2×3, 3×4…', explanation: 'n × (n+1): 6 × 7 = 42.' }),
  t(R3, 'Bat and ball', 'A bat and a ball cost ₹110 together.\nThe bat costs ₹100 more than the ball.\nHow much is the ball (in ₹)?', '5|₹5|rs5|5 rupees', { time: 60, hint: 'It is not 10.', explanation: 'Ball = 5, bat = 105, total 110.' }),
  t(R3, 'Machines', '5 machines make 5 bottles in 5 minutes.\nHow many minutes do 100 machines take to make 100 bottles?', '5|5 minutes|five', { time: 45, explanation: 'Each machine makes one bottle in 5 minutes.' }),
  c(R3, 'Who tells the truth?', 'Only truth-tellers and liars live here.\nA says: "B is lying."\nB says: "C is lying."\nC says: "A and B are both lying."\nWho is telling the truth?', ['A', 'B', 'C', 'Nobody'], 'B', { time: 90, explanation: 'If B is truthful, C lies and A lies. Every other choice leads to a contradiction.' }),
  t(R3, '100 days later', 'Today is Friday.\nWhat day of the week will it be 100 days from today?', 'Sunday|Sun', { time: 45, hint: '100 = 14 weeks + 2 days', explanation: '100 ÷ 7 leaves 2, so Friday + 2 = Sunday.' }),
  c(R3, 'Shortest', 'Ravi is taller than Kiran. Kiran is taller than Anil. Suresh is shorter than Anil.\nWho is the shortest?', ['Ravi', 'Kiran', 'Anil', 'Suresh'], 'D', { time: 30 }),
  t(R3, 'Count the sevens', 'How many times does the digit 7 appear when you write all numbers from 1 to 100?', '20|twenty', { time: 75, hint: 'Do not forget 77.', explanation: '10 in the units place (7, 17… 97) + 10 in the tens place (70–79) = 20.' }),
  t(R3, 'Letter value', 'If CAT = 24 (C=3, A=1, T=20),\nwhat is DOG?', '26|twenty six', { time: 45, explanation: 'D=4, O=15, G=7 → 26.' }),
  t(R3, 'Secret code', 'BRAIN is written as CSBJO.\nHow is MIND written?', 'NJOE', { time: 45, hint: 'Each letter moves by one.', explanation: 'Every letter is moved one place forward.' }),
  t(R3, 'Clock angle', 'What is the angle (in degrees) between the hour hand and the minute hand at 3:15?', '7.5|7.5 degrees|7½', { time: 75, hint: 'The hour hand also moves.', explanation: 'At 3:15 the hour hand is a quarter of the way from 3 to 4: 30° × 1/4 = 7.5°.' }),
  t(R3, 'Father and son', 'A father is 4 times as old as his son.\nIn 20 years he will be twice as old as his son.\nHow old is the son now?', '10|ten', { time: 90, explanation: '4S + 20 = 2(S + 20), so S = 10.' }),
  t(R3, 'Chessboard', 'How many squares of ALL sizes are there on a chessboard (8 × 8)?', '204', { time: 120, double: true, hint: '1×1 squares: 64. 2×2 squares: 49…', explanation: '64 + 49 + 36 + 25 + 16 + 9 + 4 + 1 = 204.' }),

  // ---------------------------------------------------------------- Round 4: word play
  t(R4, 'Unscramble 1', 'Unscramble the letters:\nP L A S K A N', 'Sankalp', { time: 30, explanation: 'SANKALP!' }),
  t(R4, 'Unscramble 2', 'Unscramble the letters:\nT H O N K A C A H', 'Hackathon', { time: 40 }),
  t(R4, 'Shorter word', 'Which word becomes shorter when you add two letters to it?', 'Short', { time: 45, explanation: 'Short + er = shorter.' }),
  t(R4, 'Same letters', 'Rearrange the letters of LISTEN to make a word that means "without any sound".', 'Silent', { time: 30 }),
  t(R4, 'Picture words', 'Solve the rebus:\n\n   MIND\n  ──────\n  MATTER', 'Mind over matter', { time: 45, hint: 'Where is MIND?' }),
  t(R4, 'Keys', 'I have keys but open no locks. I have space but no room. You can enter, but you cannot go inside.\nWhat am I?', 'Keyboard|A keyboard|Computer keyboard', { time: 45 }),
  t(R4, 'The letter', 'What comes once in a minute, twice in a moment, and never in a thousand years?', 'M|The letter M|Letter M', { time: 45 }),
  t(R4, 'Emoji word', '☀️ ➕ 🌼\nWhich word?', 'Sunflower|Sun flower', { time: 20 }),

  // ---------------------------------------------------------------- Round 5: speed and memory
  f(R5, 'Number memory', '7   3   9   1   4   8   2', 'What was the 5th number?', '4|four', 8, { explanation: '7 3 9 1 4 8 2: the 5th is 4.' }),
  f(R5, 'Word memory', 'Laptop · Mango · Rocket · Tiger · Violin · Bridge · Coffee', 'Which word came right after "Tiger"?', 'Violin', 10),
  f(R5, 'Colour memory', 'CSE 🔴   ECE 🔵   EEE 🟢\nME 🟡   CIVIL 🟣   CHEM 🟠', 'What colour was EEE?', 'Green', 8),
  f(R5, 'Count fast', '🐯 🐯 🦁 🐯 🦁 🦁 🐯 🐘 🐯', 'How many tigers were there?', '5|five', 5, { explanation: 'Tigers at positions 1, 2, 4, 7 and 9.' }),
  c(R5, 'Heavier?', 'Which is heavier: 1 kg of iron or 1 kg of cotton?', ['Iron', 'Cotton', 'Both weigh the same', 'Depends on the weather'], 'C', { time: 15 }),
  t(R5, '28 days', 'How many months of the year have 28 days?', '12|twelve|all|all 12', { time: 20, explanation: 'Every month has at least 28 days.' }),
  t(R5, 'Race', 'You overtake the person in 2nd place in a race. What place are you in now?', '2|2nd|second', { time: 20 }),
  c(R5, 'Red planet', 'Which planet is called the Red Planet?', ['Venus', 'Mars', 'Jupiter', 'Mercury'], 'B', { time: 15 }),
];

export const SEED_PUZZLES: Puzzle[] = SEED.map((p, i) => ({ ...p, id: '', order: i + 1, active: true, image: p.image ?? '' }));
export const SEED_ROUNDS = [R1, R2, R3, R4, R5];
