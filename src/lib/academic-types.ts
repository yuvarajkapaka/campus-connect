/* Shapes for attendance, results and fees. Plain data, safe to send to the client. */

export const MIN_ATTENDANCE = 0.75;
export const PERIODS = [1, 2, 3, 4, 5, 6, 7] as const;
export const PERIOD_TIMES: Record<number, string> = {
  1: "9:00",
  2: "9:55",
  3: "11:00",
  4: "11:55",
  5: "1:40",
  6: "2:35",
  7: "3:30",
};

export type SubjectRef = {
  id: string;
  code: string;
  name: string;
  credits: number;
  semester: number;
  section: string;
  faculty: string;
};

/* -------------------------------------------------------------- attendance */

export type AttendanceRow = SubjectRef & {
  held: number;
  attended: number;
  /** newest last, up to 12 */
  recent: { date: string; present: boolean }[];
};

export type RegisterStudent = {
  id: string;
  name: string;
  rollNo: string;
  /** this student's attendance in this subject so far */
  held: number;
  attended: number;
};

export type RegisterState = {
  subject: SubjectRef;
  students: RegisterStudent[];
  /** ISO date (YYYY-MM-DD, IST) and period being marked */
  date: string;
  period: number;
  /** null if this period has not been marked yet */
  existing: Record<string, boolean> | null;
  history: { id: string; date: string; period: number; present: number; total: number }[];
};

export type ShortageRow = {
  id: string;
  name: string;
  rollNo: string;
  section: string;
  held: number;
  attended: number;
  worst: { code: string; pct: number };
};

export type SubjectSummary = SubjectRef & { held: number; avgPct: number; shortCount: number };

/* ----------------------------------------------------------------- results */

export type MarkRow = SubjectRef & {
  internal: number | null;
  external: number | null;
  published: boolean;
};

export type SemesterSheet = {
  semester: number;
  published: boolean;
  rows: MarkRow[];
};

export type MarksEntry = {
  subject: SubjectRef & { published: boolean };
  students: { id: string; name: string; rollNo: string; internal: number | null; external: number | null }[];
};

export type SemesterStatus = {
  semester: number;
  section: string;
  published: boolean;
  subjects: { id: string; code: string; name: string; faculty: string; entered: number; total: number }[];
  passPct: number | null;
  avgSgpa: number | null;
};

export type AuditEntry = {
  id: string;
  who: string;
  student: string;
  code: string;
  field: "internal" | "external";
  from: number | null;
  to: number | null;
  when: string;
};

/* -------------------------------------------------------------------- fees */

export type FeeItem = {
  id: string;
  title: string;
  /** rupees */
  amount: number;
  due: string;
  overdue: boolean;
  paid: { receipt: string; on: string; method: string } | null;
};

export type FeeOverview = {
  collected: number;
  outstanding: number;
  overdueStudents: number;
  heads: { title: string; due: string; expected: number; collected: number; payers: number; total: number }[];
  defaulters: { id: string; name: string; rollNo: string; section: string; owed: number; overdue: boolean }[];
};

export type Receipt = {
  receipt: string;
  title: string;
  amount: number;
  method: string;
  paidOn: string;
  student: { name: string; rollNo: string; section: string; dept: string };
};
