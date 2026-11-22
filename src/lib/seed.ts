import type { Tone } from "@/components/ui/tag";
import type { ItemIcon, Paper, PostCategory, TeamCategory } from "./types";

/* What a brand-new database starts with. Times are offsets from "now", so the campus always looks alive. */

export const DEMO_EMAIL = "ananya@campus.ac.in";
export const DEMO_PASSWORD = "campus123";

export const seedUsers = [
  { key: "ananya", name: "Ananya Reddy", dept: "CSE", year: "3rd yr" },
  { key: "karthik", name: "Karthik Iyer", dept: "MECH", year: "2nd yr" },
  { key: "sneha", name: "Sneha Kulkarni", dept: "IT", year: "3rd yr" },
  { key: "imran", name: "Imran Qureshi", dept: "EEE", year: "4th yr" },
  { key: "meera", name: "Meera Pillai", dept: "ECE", year: "2nd yr" },
  { key: "placement", name: "Placement Cell", dept: "T&P", year: "Staff" },
  { key: "divya", name: "Divya Menon", dept: "CIVIL", year: "1st yr" },
  { key: "aditya", name: "Aditya Joshi", dept: "CSE", year: "2nd yr" },
  { key: "farhan", name: "Farhan Sheikh", dept: "CSE", year: "3rd yr" },
  { key: "aditi", name: "Aditi Nair", dept: "ECE", year: "2nd yr" },
  { key: "rohan", name: "Rohan Deshmukh", dept: "MECH", year: "4th yr" },
  { key: "nikhil", name: "Nikhil Rao", dept: "IT", year: "2nd yr" },
  { key: "lavanya", name: "Lavanya Krishnan", dept: "EEE", year: "4th yr" },
  { key: "tanvi", name: "Tanvi Shah", dept: "CIVIL", year: "3rd yr" },
] as const;

type Who = (typeof seedUsers)[number]["key"];
type Club = { name: string; tone: Tone };

export const seedPosts: {
  key: string;
  by: Who;
  minsAgo: number;
  category: PostCategory;
  title?: string;
  body: string;
  club?: Club;
  pinned?: boolean;
  savedByDemo?: boolean;
  replies?: { by: Who; minsAgo: number; body: string }[];
}[] = [
  {
    key: "techtonic",
    by: "ananya",
    minsAgo: 120,
    category: "clubs",
    club: { name: "Coding Club", tone: "blue" },
    pinned: true,
    savedByDemo: true,
    title: "Techtonic '26 registrations close this Friday",
    body: "Hackathon teams are capped at four. If you are still short of a backend person, check Team Finder before you panic-message the batch group. Problem statements drop Thursday, 6 pm.",
    replies: [
      { by: "nikhil", minsAgo: 95, body: "Can first years register or is it second year onwards?" },
      { by: "ananya", minsAgo: 90, body: "Open to everyone. One of last year's finalist teams was all first years." },
      { by: "farhan", minsAgo: 40, body: "Is the theme list the same as the poster or are there surprise tracks?" },
    ],
  },
  {
    key: "calipers",
    by: "karthik",
    minsAgo: 38,
    category: "general",
    body: "Whoever borrowed the vernier calipers from Workshop Bay 2 on Friday: Sharma sir is doing a headcount tomorrow at 9. Just put them back, no questions asked.",
    replies: [{ by: "rohan", minsAgo: 20, body: "Check the Robocon cupboard, we found a spare pair there last week." }],
  },
  {
    key: "dbms",
    by: "sneha",
    minsAgo: 60,
    category: "academics",
    title: "DBMS mid-sem moved to Thursday, 2 pm",
    body: "Confirmed with Lakshmi ma'am after class. Syllabus stays the same: units 1 to 3, normalisation included. Room list goes up on the department board tomorrow.",
    replies: [
      { by: "aditya", minsAgo: 50, body: "Is this for both sections or only IT-A?" },
      { by: "sneha", minsAgo: 45, body: "Both sections. CSE has the same paper, same slot." },
    ],
  },
  {
    key: "water",
    by: "imran",
    minsAgo: 180,
    category: "hostel",
    body: "Block C water supply is off tomorrow 2 to 4 pm for tank cleaning. Fill your buckets tonight. Yes, this is the third time this month. No, the warden does not want to discuss it.",
  },
  {
    key: "openmic",
    by: "meera",
    minsAgo: 240,
    category: "clubs",
    club: { name: "Swaranjali", tone: "green" },
    title: "Open mic sign-ups are live",
    body: "Fifteen slots, five minutes each, at the Open Air Theatre. Poetry, stand-up, that one song you have been practising in the washroom. All welcome.",
    replies: [{ by: "aditi", minsAgo: 200, body: "Put me down for a slot. Bringing the cajon." }],
  },
  {
    key: "infosys",
    by: "placement",
    minsAgo: 300,
    category: "academics",
    title: "Infosys pre-placement talk shifted to LH-1",
    body: "Seminar Hall 2 is double-booked, again. Final years from CSE, IT and ECE: be seated by 10:15 am. Formals and ID card are compulsory.",
  },
  {
    key: "carpool",
    by: "divya",
    minsAgo: 360,
    category: "general",
    body: "Carpool to Secunderabad station on Friday, leaving Gate 2 at 5 pm. Three seats left, we split the fare. Reply here or find me in Girls Hostel Block A.",
    replies: [{ by: "tanvi", minsAgo: 300, body: "One seat for me please. I have a 6:40 train." }],
  },
  {
    key: "mess",
    by: "aditya",
    minsAgo: 1500,
    category: "hostel",
    body: "Mess committee update: rajma chawal moves to Thursday, and Sunday breakfast is now dosa instead of the poha nobody was eating. You are welcome.",
    replies: [{ by: "imran", minsAgo: 1400, body: "The poha had fans. Quiet fans, but fans." }],
  },
];

export const seedEvents: {
  key: string;
  by: Who;
  /** days from today, and the IST hour (decimal) it starts */
  inDays: number;
  hour: number;
  title: string;
  club: Club;
  venue: string;
  stub: string;
  going: Who[];
}[] = [
  { key: "git", by: "ananya", inDays: 0, hour: 17, title: "Git and GitHub for people who are scared of Git", club: { name: "Coding Club", tone: "blue" }, venue: "CS Lab 2", stub: "Bring a laptop", going: ["nikhil", "aditya", "farhan", "sneha"] },
  { key: "blood", by: "imran", inDays: 0, hour: 10, title: "Blood donation camp", club: { name: "NSS", tone: "green" }, venue: "Health Centre", stub: "Till 4 pm", going: ["karthik", "divya", "rohan", "lavanya", "meera"] },
  { key: "openmic", by: "meera", inDays: 2, hour: 18.5, title: "Open mic night at the amphitheatre", club: { name: "Swaranjali", tone: "green" }, venue: "Open Air Theatre", stub: "Free entry", going: ["aditi", "tanvi", "sneha"] },
  { key: "pitch", by: "lavanya", inDays: 3, hour: 16.5, title: "Startup pitch practice with alumni founders", club: { name: "E-Cell", tone: "yellow" }, venue: "Seminar Hall 1", stub: "8 pitch slots", going: ["farhan", "nikhil"] },
  { key: "techtonic", by: "ananya", inDays: 5, hour: 9, title: "Techtonic '26: 24-hour hackathon", club: { name: "Coding Club", tone: "blue" }, venue: "CS Lab 4", stub: "Teams of 4", going: ["ananya", "farhan", "nikhil", "aditya", "sneha", "karthik"] },
  { key: "linefollower", by: "rohan", inDays: 11, hour: 15, title: "Line-follower showdown", club: { name: "Robotics Club", tone: "blue" }, venue: "Workshop Bay 2", stub: "Bots due the day before", going: ["karthik", "imran"] },
  { key: "auditions", by: "tanvi", inDays: 18, hour: 16, title: "Rangmanch auditions, round one", club: { name: "Nautanki", tone: "yellow" }, venue: "Seminar Hall 2", stub: "12 slots left", going: ["aditi", "meera", "divya"] },
];

export const seedRequests: {
  key: string;
  by: Who;
  minsAgo: number;
  category: TeamCategory;
  paper: Paper;
  title: string;
  body: string;
  skills: string[];
  open: number;
  total?: number;
  deadlineInDays?: number;
}[] = [
  { key: "sih", by: "farhan", minsAgo: 90, category: "hackathons", paper: "yellow", title: "Need 2 more for SIH '26", body: "We have the idea (crop-disease detection for mandi traders) and a half-working model. Missing someone who can make it look less like a college project.", skills: ["React Native", "Figma", "FastAPI"], open: 2, total: 6, deadlineInDays: 9 },
  { key: "drummer", by: "aditi", minsAgo: 200, category: "arts", paper: "green", title: "Drummer wanted, Rangmanch set", body: "Three-song set, mostly Indian Ocean covers. We practise in the music room after 8. Own sticks appreciated, own kit not required.", skills: ["Drums", "Cajon"], open: 1, deadlineInDays: 14 },
  { key: "robocon", by: "rohan", minsAgo: 320, category: "projects", paper: "blue", title: "Robocon chassis team", body: "Looking for someone who actually enjoys SolidWorks. Machining access sorted, sponsor sorted, sleep not sorted.", skills: ["SolidWorks", "Welding", "Arduino"], open: 3, total: 8 },
  { key: "backend", by: "nikhil", minsAgo: 500, category: "hackathons", paper: "red", title: "Techtonic team, need a backend person", body: "Three frontend people walked into a hackathon. That is the whole joke, and also our problem. Node or Django, we are not picky.", skills: ["Node.js", "PostgreSQL", "Docker"], open: 1, total: 4, deadlineInDays: 4 },
  { key: "irrigation", by: "lavanya", minsAgo: 900, category: "projects", paper: "yellow", title: "Final-year project: smart irrigation", body: "Sensor rig is built and sitting on the EEE terrace. Need one person for the dashboard and one who can write the report without crying.", skills: ["IoT", "React", "Technical writing"], open: 2, total: 5 },
  { key: "film", by: "tanvi", minsAgo: 1300, category: "arts", paper: "blue", title: "Short film crew for the fest", body: "Ten-minute film, script is locked, shooting over two weekends on campus. Looking for an editor and anyone who owns a tripod.", skills: ["Premiere Pro", "Sound", "Camera"], open: 2, deadlineInDays: 12 },
];

export const seedItems: {
  by: Who;
  daysAgo: number;
  status: "lost" | "found";
  caption: string;
  place: string;
  icon: ItemIcon;
}[] = [
  { by: "karthik", daysAgo: 2, status: "lost", caption: "Black Boat earphones", place: "Central Library, 2F", icon: "headphones" },
  { by: "divya", daysAgo: 1, status: "found", caption: "Casio fx-991ES, name scratched off", place: "LH-3, last bench", icon: "calculator" },
  { by: "meera", daysAgo: 0, status: "found", caption: "Room key on a red thread", place: "Nescafe kiosk", icon: "key" },
  { by: "tanvi", daysAgo: 4, status: "lost", caption: "Blue umbrella, bent spoke", place: "Bus stop, Gate 2", icon: "umbrella" },
  { by: "rohan", daysAgo: 1, status: "found", caption: "Steel bottle with a Robocon sticker", place: "Workshop Bay 2", icon: "bottle" },
  { by: "sneha", daysAgo: 0, status: "lost", caption: "ID card, Sneha K, IT", place: "Mess, ground floor", icon: "card" },
  { by: "imran", daysAgo: 3, status: "found", caption: "Round specs in a brown case", place: "Seminar Hall 2", icon: "glasses" },
  { by: "aditya", daysAgo: 5, status: "lost", caption: "Galvin OS book, heavily highlighted", place: "CS Lab 4", icon: "book" },
];

/** Conversations the demo account starts with. `from: "me"` means the demo user. */
export const seedChats: {
  withUser: Who;
  /** demo user has read everything up to this many minutes ago */
  readMinsAgo: number;
  messages: { from: "me" | "them"; minsAgo: number; text: string }[];
}[] = [
  {
    withUser: "rohan",
    readMinsAgo: 14,
    messages: [
      { from: "them", minsAgo: 20, text: "saw your reply on the chassis note" },
      { from: "them", minsAgo: 20, text: "have you used SolidWorks for sheet metal before?" },
      { from: "me", minsAgo: 17, text: "Yes, did the baja roll cage last year" },
      { from: "me", minsAgo: 17, text: "Can come by the workshop after my 5 pm lab" },
      { from: "them", minsAgo: 12, text: "perfect. bay 2, bring your ID, Sharma sir is on a headcount spree" },
    ],
  },
  {
    withUser: "farhan",
    readMinsAgo: 200,
    messages: [
      { from: "me", minsAgo: 210, text: "Is the Figma spot still open?" },
      { from: "them", minsAgo: 190, text: "yes!! please say you know auto layout" },
      { from: "them", minsAgo: 189, text: "we meet at the library discussion room at 7 today" },
    ],
  },
  {
    withUser: "sneha",
    readMinsAgo: 0,
    messages: [
      { from: "them", minsAgo: 330, text: "do you have DBMS unit 4 notes?" },
      { from: "me", minsAgo: 318, text: "Sending the PDF in a bit, my handwriting is your problem now" },
      { from: "them", minsAgo: 317, text: "lifesaver" },
    ],
  },
  {
    withUser: "meera",
    readMinsAgo: 0,
    messages: [
      { from: "them", minsAgo: 1560, text: "you are on the open mic list, slot 7" },
      { from: "me", minsAgo: 1550, text: "Oh no. I mean, great." },
    ],
  },
];
