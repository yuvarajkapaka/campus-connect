import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { keepSide } from "./demo-clock";
import { DAY, istDate, istNoon, istWeekday } from "./format";
import { EXTERNAL_MAX, INTERNAL_MAX } from "./grades";
import { hashPassword } from "./password";
import { DEMO_PASSWORD, seedUsers } from "./seed";

/*
 * Academic demo data: one CSE 3rd-year section with its faculty, timetable,
 * six weeks of attendance, two published semesters, internals in progress,
 * and the fee ledger. Deterministic, so every fresh database looks the same.
 */

export const SECTION = "CSE-3A";
export const DEMO_FACULTY_EMAIL = "lakshmi@campus.ac.in";
export const DEMO_ADMIN_EMAIL = "admin@campus.ac.in";

const faculty = [
  { key: "lakshmi", name: "Dr. Lakshmi Narayanan" },
  { key: "ravi", name: "Prof. Ravi Shankar" },
  { key: "meenakshi", name: "Dr. Meenakshi Sundaram" },
  { key: "anjali", name: "Dr. Anjali Deshpande" },
  { key: "suresh", name: "Prof. Suresh Babu" },
] as const;
type Fac = (typeof faculty)[number]["key"];

/** ability ≈ how they score; presence ≈ how often they turn up. */
const students = [
  { key: "ananya", name: "Ananya Reddy", ability: 0.84, presence: 0.86, hostel: true },
  { key: "farhan", name: "Farhan Sheikh", ability: 0.78, presence: 0.8, hostel: true },
  { key: "rahul", name: "Rahul Verma", ability: 0.66, presence: 0.78, hostel: false },
  { key: "pooja", name: "Pooja Iyer", ability: 0.91, presence: 0.95, hostel: true },
  { key: "siddharth", name: "Siddharth Rao", ability: 0.72, presence: 0.83, hostel: false },
  { key: "kavya", name: "Kavya Nair", ability: 0.87, presence: 0.92, hostel: true },
  { key: "arjun", name: "Arjun Mehta", ability: 0.6, presence: 0.74, hostel: false },
  { key: "nandini", name: "Nandini Ghosh", ability: 0.8, presence: 0.88, hostel: true },
  { key: "vikram", name: "Vikram Singh", ability: 0.52, presence: 0.64, hostel: false },
  { key: "harini", name: "Harini Subramanian", ability: 0.89, presence: 0.9, hostel: true },
  { key: "asif", name: "Mohammed Asif", ability: 0.7, presence: 0.71, hostel: false },
  { key: "shreya", name: "Shreya Patil", ability: 0.76, presence: 0.85, hostel: true },
] as const;
type Stu = (typeof students)[number]["key"];

const subjects: { code: string; name: string; credits: number; semester: number; by: Fac }[] = [
  // Semester 3 (published)
  { code: "CS301", name: "Data Structures", credits: 4, semester: 3, by: "ravi" },
  { code: "CS302", name: "Digital Logic Design", credits: 3, semester: 3, by: "meenakshi" },
  { code: "CS303", name: "Computer Organisation", credits: 3, semester: 3, by: "suresh" },
  { code: "MA301", name: "Discrete Mathematics", credits: 4, semester: 3, by: "anjali" },
  { code: "HS301", name: "Professional Communication", credits: 2, semester: 3, by: "suresh" },
  // Semester 4 (published)
  { code: "CS401", name: "Design and Analysis of Algorithms", credits: 4, semester: 4, by: "anjali" },
  { code: "CS402", name: "Microprocessors and Interfacing", credits: 3, semester: 4, by: "meenakshi" },
  { code: "CS403", name: "Object Oriented Programming", credits: 3, semester: 4, by: "lakshmi" },
  { code: "MA401", name: "Probability and Statistics", credits: 4, semester: 4, by: "anjali" },
  { code: "CS451", name: "OOP Lab", credits: 2, semester: 4, by: "lakshmi" },
  // Semester 5 (current)
  { code: "CS501", name: "Database Management Systems", credits: 4, semester: 5, by: "lakshmi" },
  { code: "CS502", name: "Operating Systems", credits: 4, semester: 5, by: "ravi" },
  { code: "CS503", name: "Computer Networks", credits: 3, semester: 5, by: "meenakshi" },
  { code: "CS504", name: "Theory of Computation", credits: 3, semester: 5, by: "anjali" },
  { code: "CS505", name: "Software Engineering", credits: 3, semester: 5, by: "suresh" },
  { code: "CS551", name: "DBMS Lab", credits: 2, semester: 5, by: "lakshmi" },
];

/** Semester 5 timetable: weekday (1 = Mon) → [code, period][] */
const timetable: Record<number, [string, number][]> = {
  1: [["CS501", 1], ["CS502", 2], ["CS503", 3], ["CS504", 4], ["CS551", 5]],
  2: [["CS502", 1], ["CS501", 2], ["CS505", 3], ["CS503", 4], ["CS504", 5]],
  3: [["CS504", 1], ["CS503", 2], ["CS501", 3], ["CS505", 4], ["CS502", 5]],
  4: [["CS505", 1], ["CS504", 2], ["CS502", 3], ["CS501", 4], ["CS551", 5]],
  5: [["CS503", 1], ["CS505", 2], ["CS504", 3], ["CS502", 4], ["CS501", 5]],
  6: [["CS501", 1], ["CS503", 2], ["CS505", 3]],
};

/** Accounts everyone shares on the public demo. Their passwords are printed on the sign-in page. */
export const isDemoAccount = (email: string) =>
  email === DEMO_ADMIN_EMAIL ||
  [...faculty, ...students, ...seedUsers].some((u) => email === `${u.key}@campus.ac.in`);

/** Subject-specific presence overrides, so the demo student has one shortage to deal with. */
const presenceFor = (who: Stu, code: string, base: number) =>
  who === "ananya" && code === "CS504" ? 0.66 : who === "ananya" && code === "CS551" ? 0.95 : base;

/** Small deterministic PRNG (mulberry32) so the demo is identical on every machine. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function seedAcademics(db: DatabaseSync) {
  const rand = rng(20261117);
  const now = Date.now();
  const today = istDate(now);
  const passHash = hashPassword(DEMO_PASSWORD);

  const findUser = db.prepare("SELECT id FROM users WHERE email = ?");
  const addUser = db.prepare(
    "INSERT INTO users (id, name, email, pass_hash, dept, year, created_at, role, section, roll_no) VALUES (?,?,?,?,?,?,?,?,?,?)",
  );
  const setStudent = db.prepare("UPDATE users SET role = 'student', section = ?, roll_no = ?, dept = 'CSE', year = '3rd yr' WHERE id = ?");

  /** Existing seeded users are reused by email; anyone missing is created. */
  const ensure = (key: string, name: string, dept: string, year: string, role: string) => {
    const email = key === "office" ? DEMO_ADMIN_EMAIL : `${key}@campus.ac.in`;
    const found = findUser.get(email) as { id: string } | undefined;
    if (found) return found.id;
    const id = randomUUID();
    addUser.run(id, name, email, passHash, dept, year, now, role, null, null);
    return id;
  };

  db.exec("BEGIN");
  try {
    const fac = new Map<Fac, string>();
    for (const f of faculty) fac.set(f.key, ensure(f.key, f.name, "CSE", "Faculty", "faculty"));
    db.prepare("UPDATE users SET role = 'faculty' WHERE email IN (" + faculty.map(() => "?").join(",") + ")").run(
      ...faculty.map((f) => `${f.key}@campus.ac.in`),
    );
    ensure("office", "Academic Office", "Admin", "Staff", "admin");
    db.prepare("UPDATE users SET role = 'admin' WHERE email IN (?, ?)").run(DEMO_ADMIN_EMAIL, "placement@campus.ac.in");

    // Roll numbers follow the JNTU pattern: year, college code, branch, serial.
    const stu = new Map<Stu, string>();
    [...students]
      .sort((a, b) => a.name.localeCompare(b.name))
      .forEach((s, i) => {
        const id = ensure(s.key, s.name, "CSE", "3rd yr", "student");
        setStudent.run(SECTION, `22B81A05${String(i + 1).padStart(2, "0")}`, id);
        stu.set(s.key, id);
      });

    // Subjects
    const addSubject = db.prepare(
      "INSERT INTO subjects (id, code, name, credits, semester, section, faculty_id, published) VALUES (?,?,?,?,?,?,?,?)",
    );
    const subj = new Map<string, string>();
    for (const s of subjects) {
      const id = randomUUID();
      subj.set(s.code, id);
      addSubject.run(id, s.code, s.name, s.credits, s.semester, SECTION, fac.get(s.by)!, s.semester < 5 ? 1 : 0);
    }

    // Timetable
    const addSlot = db.prepare("INSERT INTO timetable (subject_id, weekday, period) VALUES (?,?,?)");
    for (const [wd, slots] of Object.entries(timetable)) {
      for (const [code, period] of slots) addSlot.run(subj.get(code)!, Number(wd), period);
    }

    // Six weeks of attendance, up to yesterday. Today is left for faculty to mark.
    const addSession = db.prepare(
      "INSERT INTO class_sessions (id, subject_id, date, period, marked_by, marked_at) VALUES (?,?,?,?,?,?)",
    );
    const addMark = db.prepare("INSERT INTO attendance (session_id, student_id, present) VALUES (?,?,?)");
    // Ananya is the demo student: short in CS504 and nowhere else, whatever day the demo is seeded.
    const demoTally = new Map<string, { held: number; attended: number }>();
    const facultyOf = new Map(subjects.map((s) => [s.code, fac.get(s.by)!]));
    for (let back = 42; back >= 1; back--) {
      const iso = istDate(istNoon(today) - back * DAY);
      const slots = timetable[istWeekday(iso)];
      if (!slots) continue;
      // Diwali week is a holiday: no classes 9–11 Nov 2026.
      if (iso >= "2026-11-09" && iso <= "2026-11-11") continue;
      for (const [code, period] of slots) {
        const sid = randomUUID();
        addSession.run(sid, subj.get(code)!, iso, period, facultyOf.get(code)!, istNoon(iso));
        for (const s of students) {
          let present = rand() < presenceFor(s.key, code, s.presence);
          if (s.key === "ananya") {
            const t = demoTally.get(code) ?? { held: 0, attended: 0 };
            present = keepSide(t.attended, t.held, present, code === "CS504");
            demoTally.set(code, { held: t.held + 1, attended: t.attended + (present ? 1 : 0) });
          }
          addMark.run(sid, stu.get(s.key)!, present ? 1 : 0);
        }
      }
    }

    // Marks: semesters 3 and 4 complete; semester 5 internals partly entered.
    const addMarks = db.prepare(
      "INSERT INTO marks (subject_id, student_id, internal, external, updated_at) VALUES (?,?,?,?,?)",
    );
    const sem5Entered = new Set(["CS501", "CS502", "CS503", "CS551"]);
    for (const sub of subjects) {
      for (const s of students) {
        const noise = () => (rand() - 0.5) * 0.24;
        let internal: number | null = Math.round(clamp(s.ability + 0.04 + noise(), 0.3, 1) * INTERNAL_MAX);
        let external: number | null = Math.round(clamp(s.ability + noise(), 0.15, 1) * EXTERNAL_MAX);
        // One backlog, because there is always one.
        if (s.key === "vikram" && sub.code === "MA301") external = 14;
        if (sub.semester === 5) {
          external = null;
          if (!sem5Entered.has(sub.code)) internal = null;
        }
        addMarks.run(subj.get(sub.code)!, stu.get(s.key)!, internal, external, now);
      }
    }

    // Fees
    const addFee = db.prepare(
      "INSERT INTO fees (id, student_id, title, amount, due_at, created_at) VALUES (?,?,?,?,?,?)",
    );
    const addPayment = db.prepare(
      "INSERT INTO payments (id, fee_id, student_id, amount, method, receipt_no, paid_at) VALUES (?,?,?,?,?,?,?)",
    );
    let receipt = 40;
    const receiptNo = () => `CC/26-27/${String(++receipt).padStart(5, "0")}`;
    const methods = ["UPI", "UPI", "Net banking", "Card"];
    const days = (n: number) => istNoon(today) + n * DAY;

    for (const s of students) {
      const sid = stu.get(s.key)!;
      const fee = (title: string, amount: number, due: number, paidDaysAgo: number | null) => {
        const id = randomUUID();
        addFee.run(id, sid, title, amount, due, days(-120));
        if (paidDaysAgo !== null) {
          addPayment.run(
            randomUUID(),
            id,
            sid,
            amount,
            methods[Math.floor(rand() * methods.length)],
            receiptNo(),
            days(-paidDaysAgo) - Math.floor(rand() * 6) * 3_600_000,
          );
        }
      };
      const r = rand();
      fee("Tuition fee · Semester 5", 62_500, days(13), s.key === "ananya" ? null : r < 0.55 ? Math.floor(5 + rand() * 40) : null);
      fee("Exam fee · Semester 5", 1_850, days(18), s.key === "pooja" || s.key === "kavya" ? 3 : null);
      if (s.hostel) fee("Hostel and mess · Odd semester", 38_000, days(-100), 104);
      else fee("Transport · Bus route 7", 9_500, days(-20), s.key === "arjun" || s.key === "vikram" ? null : 30);
    }
    // The fine that started over a highlighted Galvin.
    const fine = randomUUID();
    addFee.run(fine, stu.get("ananya")!, "Library fine · Galvin OS, 12 days late", 120, days(-5), days(-12));

    // What was waiting for the demo student when they last looked away.
    const addNote = db.prepare(
      "INSERT INTO notifications (id, user_id, kind, body, href, read, created_at) VALUES (?,?,?,?,?,?,?)",
    );
    const mine = stu.get("ananya")!;
    const techtonic = db
      .prepare("SELECT id FROM posts WHERE author_id = ? AND pinned = 1 LIMIT 1")
      .get(mine) as { id: string } | undefined;
    const ago = (mins: number) => now - mins * 60_000;
    if (techtonic) {
      addNote.run(randomUUID(), mine, "reply", "Farhan Sheikh replied to “Techtonic '26 registrations close this Friday”.", `/?notice=${techtonic.id}`, 0, ago(40));
    }
    addNote.run(randomUUID(), mine, "attendance", "You are below 75% in Theory of Computation.", "/attendance", 0, ago(60 * 20));
    addNote.run(randomUUID(), mine, "fee", "New fee: Exam fee · Semester 5, ₹1,850.", "/fees", 1, ago(60 * 24 * 3));

    db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('receipt_seq', ?)").run(String(receipt));
    db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('academics_seeded', ?)").run(String(now));
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
