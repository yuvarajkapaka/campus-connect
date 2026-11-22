import type {
  AttendanceRow,
  AuditEntry,
  FeeItem,
  FeeOverview,
  MarkRow,
  MarksEntry,
  Receipt,
  RegisterState,
  SemesterSheet,
  SemesterStatus,
  ShortageRow,
  SubjectRef,
  SubjectSummary,
} from "./academic-types";
import { MIN_ATTENDANCE } from "./academic-types";
import { all, get } from "./db";
import { ago, dayMonth, istDate, istWeekday, isoLabel } from "./format";
import { gpa, grade } from "./grades";

/*
 * Read side for attendance, results and fees.
 * Callers pass the signed-in user's id; every query is scoped by it.
 */

const SUBJECT_SQL = `SELECT s.id, s.code, s.name, s.credits, s.semester, s.section, u.name AS faculty
  FROM subjects s JOIN users u ON u.id = s.faculty_id`;

/** The semester a section is currently in: the newest one on record. */
export function currentSemester(section: string) {
  return get<{ n: number | null }>("SELECT MAX(semester) AS n FROM subjects WHERE section = ?", section)?.n ?? null;
}

export function getSubject(id: string) {
  return get<SubjectRef & { facultyId: string; published: number }>(
    `SELECT s.id, s.code, s.name, s.credits, s.semester, s.section, u.name AS faculty,
       s.faculty_id AS facultyId, s.published
     FROM subjects s JOIN users u ON u.id = s.faculty_id WHERE s.id = ?`,
    id,
  );
}

const sectionStudents = (section: string) =>
  all<{ id: string; name: string; rollNo: string }>(
    "SELECT id, name, roll_no AS rollNo FROM users WHERE role = 'student' AND section = ? ORDER BY roll_no",
    section,
  );

/* -------------------------------------------------------------- attendance */

export function studentAttendance(studentId: string, section: string): AttendanceRow[] {
  const sem = currentSemester(section);
  if (sem === null) return [];
  const subjects = all<SubjectRef>(
    `${SUBJECT_SQL} WHERE s.section = ? AND s.semester = ? ORDER BY s.code`,
    section,
    sem,
  );
  return subjects.map((s) => {
    const counts = get<{ held: number; attended: number | null }>(
      `SELECT COUNT(*) AS held, SUM(a.present) AS attended
       FROM attendance a JOIN class_sessions ses ON ses.id = a.session_id
       WHERE a.student_id = ? AND ses.subject_id = ?`,
      studentId,
      s.id,
    )!;
    const recent = all<{ date: string; present: number }>(
      `SELECT ses.date, a.present FROM attendance a JOIN class_sessions ses ON ses.id = a.session_id
       WHERE a.student_id = ? AND ses.subject_id = ?
       ORDER BY ses.date DESC, ses.period DESC LIMIT 12`,
      studentId,
      s.id,
    )
      .reverse()
      .map((r) => ({ date: isoLabel(r.date), present: r.present === 1 }));
    return { ...s, held: counts.held, attended: counts.attended ?? 0, recent };
  });
}

/** Subjects a faculty member teaches this semester, with today's periods for each. */
export function facultySubjects(facultyId: string, today = istDate(Date.now())) {
  const weekday = istWeekday(today);
  return all<SubjectRef & { published: number }>(
    `${SUBJECT_SQL.replace("u.name AS faculty", "u.name AS faculty, s.published")}
     WHERE s.faculty_id = ? AND s.semester = (SELECT MAX(semester) FROM subjects x WHERE x.section = s.section)
     ORDER BY s.code`,
    facultyId,
  ).map((s) => ({
    ...s,
    published: s.published === 1,
    todayPeriods: all<{ period: number }>(
      "SELECT period FROM timetable WHERE subject_id = ? AND weekday = ? ORDER BY period",
      s.id,
      weekday,
    ).map((p) => p.period),
  }));
}

export function register(subject: SubjectRef, date: string, period: number): RegisterState {
  const students = sectionStudents(subject.section);
  const totals = new Map(
    all<{ student_id: string; held: number; attended: number }>(
      `SELECT a.student_id, COUNT(*) AS held, SUM(a.present) AS attended
       FROM attendance a JOIN class_sessions ses ON ses.id = a.session_id
       WHERE ses.subject_id = ? GROUP BY a.student_id`,
      subject.id,
    ).map((r) => [r.student_id, r]),
  );
  const session = get<{ id: string }>(
    "SELECT id FROM class_sessions WHERE subject_id = ? AND date = ? AND period = ?",
    subject.id,
    date,
    period,
  );
  const existing = session
    ? Object.fromEntries(
        all<{ student_id: string; present: number }>(
          "SELECT student_id, present FROM attendance WHERE session_id = ?",
          session.id,
        ).map((r) => [r.student_id, r.present === 1]),
      )
    : null;
  const history = all<{ id: string; date: string; period: number; present: number; total: number }>(
    `SELECT ses.id, ses.date, ses.period, SUM(a.present) AS present, COUNT(*) AS total
     FROM class_sessions ses JOIN attendance a ON a.session_id = ses.id
     WHERE ses.subject_id = ? GROUP BY ses.id ORDER BY ses.date DESC, ses.period DESC LIMIT 8`,
    subject.id,
  ).map((h) => ({ ...h, date: isoLabel(h.date) }));

  return {
    subject,
    date,
    period,
    existing,
    history,
    students: students.map((s) => ({
      ...s,
      held: totals.get(s.id)?.held ?? 0,
      attended: totals.get(s.id)?.attended ?? 0,
    })),
  };
}

export function attendanceOverview(): { subjects: SubjectSummary[]; shortages: ShortageRow[] } {
  const subjects = all<SubjectRef>(
    `${SUBJECT_SQL} WHERE s.semester = (SELECT MAX(semester) FROM subjects x WHERE x.section = s.section)
     ORDER BY s.section, s.code`,
  );
  const perStudent = all<{ student_id: string; subject_id: string; held: number; attended: number }>(
    `SELECT a.student_id, ses.subject_id, COUNT(*) AS held, SUM(a.present) AS attended
     FROM attendance a JOIN class_sessions ses ON ses.id = a.session_id
     GROUP BY a.student_id, ses.subject_id`,
  );

  const summaries = subjects.map((s) => {
    const rows = perStudent.filter((r) => r.subject_id === s.id);
    const held = rows.reduce((n, r) => Math.max(n, r.held), 0);
    const pcts = rows.map((r) => (r.held ? r.attended / r.held : 0));
    return {
      ...s,
      held,
      avgPct: pcts.length ? (pcts.reduce((a, b) => a + b, 0) / pcts.length) * 100 : 0,
      shortCount: pcts.filter((p) => p < MIN_ATTENDANCE).length,
    };
  });

  const codeOf = new Map(subjects.map((s) => [s.id, s.code]));
  const people = all<{ id: string; name: string; rollNo: string; section: string }>(
    "SELECT id, name, roll_no AS rollNo, section FROM users WHERE role = 'student' AND section IS NOT NULL ORDER BY roll_no",
  );
  const shortages = people
    .map((p) => {
      const rows = perStudent.filter((r) => r.student_id === p.id && codeOf.has(r.subject_id));
      if (rows.length === 0) return null;
      const held = rows.reduce((n, r) => n + r.held, 0);
      const attended = rows.reduce((n, r) => n + r.attended, 0);
      const worstRow = rows.reduce((w, r) => (r.attended / r.held < w.attended / w.held ? r : w));
      return {
        ...p,
        held,
        attended,
        worst: { code: codeOf.get(worstRow.subject_id)!, pct: (worstRow.attended / worstRow.held) * 100 },
      };
    })
    .filter((r): r is ShortageRow => r !== null && r.worst.pct < MIN_ATTENDANCE * 100)
    .sort((a, b) => a.worst.pct - b.worst.pct);

  return { subjects: summaries, shortages };
}

/* ----------------------------------------------------------------- results */

export function studentResults(studentId: string, section: string): SemesterSheet[] {
  const rows = all<Omit<MarkRow, "published"> & { published: number }>(
    `SELECT s.id, s.code, s.name, s.credits, s.semester, s.section, u.name AS faculty, s.published,
       m.internal, m.external
     FROM subjects s JOIN users u ON u.id = s.faculty_id
     LEFT JOIN marks m ON m.subject_id = s.id AND m.student_id = ?
     WHERE s.section = ? ORDER BY s.semester DESC, s.code`,
    studentId,
    section,
  );
  const sems = [...new Set(rows.map((r) => r.semester))];
  return sems.map((semester) => {
    const list = rows.filter((r) => r.semester === semester);
    const published = list.every((r) => r.published === 1);
    return {
      semester,
      published,
      // Externals stay hidden until the exam cell publishes.
      rows: list.map((r) => ({
        ...r,
        published: r.published === 1,
        external: r.published === 1 ? r.external : null,
      })),
    };
  });
}

export function marksEntry(subject: SubjectRef & { published: number }): MarksEntry {
  const marks = new Map(
    all<{ student_id: string; internal: number | null; external: number | null }>(
      "SELECT student_id, internal, external FROM marks WHERE subject_id = ?",
      subject.id,
    ).map((m) => [m.student_id, m]),
  );
  return {
    subject: { ...subject, published: subject.published === 1 },
    students: sectionStudents(subject.section).map((s) => ({
      ...s,
      internal: marks.get(s.id)?.internal ?? null,
      external: marks.get(s.id)?.external ?? null,
    })),
  };
}

export function semesterStatuses(): SemesterStatus[] {
  const groups = all<{ semester: number; section: string; published: number }>(
    `SELECT semester, section, MIN(published) AS published FROM subjects
     GROUP BY semester, section ORDER BY section, semester DESC`,
  );
  return groups.map((g) => {
    const subjects = all<{ id: string; code: string; name: string; faculty: string; credits: number }>(
      `SELECT s.id, s.code, s.name, s.credits, u.name AS faculty FROM subjects s JOIN users u ON u.id = s.faculty_id
       WHERE s.semester = ? AND s.section = ? ORDER BY s.code`,
      g.semester,
      g.section,
    );
    const students = sectionStudents(g.section);
    const marks = all<{ subject_id: string; student_id: string; internal: number | null; external: number | null }>(
      `SELECT m.subject_id, m.student_id, m.internal, m.external FROM marks m
       JOIN subjects s ON s.id = m.subject_id WHERE s.semester = ? AND s.section = ?`,
      g.semester,
      g.section,
    );
    const complete = (m: { internal: number | null; external: number | null }) =>
      m.internal !== null && m.external !== null;

    let passPct: number | null = null;
    let avgSgpa: number | null = null;
    const allIn = subjects.every(
      (s) => marks.filter((m) => m.subject_id === s.id && complete(m)).length === students.length,
    );
    if (allIn && students.length > 0) {
      const sgpas = students.map((st) =>
        gpa(
          subjects.map((s) => {
            const m = marks.find((x) => x.subject_id === s.id && x.student_id === st.id);
            return { credits: s.credits, internal: m?.internal ?? null, external: m?.external ?? null };
          }),
        ),
      );
      const cleared = students.filter((st) =>
        marks.filter((m) => m.student_id === st.id).every((m) => grade((m.internal ?? 0) + (m.external ?? 0)).points > 0),
      );
      passPct = (cleared.length / students.length) * 100;
      const valid = sgpas.filter((x): x is number => x !== null);
      avgSgpa = valid.length ? Math.round((valid.reduce((a, b) => a + b, 0) / valid.length) * 100) / 100 : null;
    }

    return {
      semester: g.semester,
      section: g.section,
      published: g.published === 1,
      passPct,
      avgSgpa,
      subjects: subjects.map((s) => ({
        id: s.id,
        code: s.code,
        name: s.name,
        faculty: s.faculty,
        entered: marks.filter((m) => m.subject_id === s.id && complete(m)).length,
        total: students.length,
      })),
    };
  });
}

export function auditLog(limit = 12, facultyId?: string): AuditEntry[] {
  const now = Date.now();
  return all<{
    id: string;
    who: string;
    student: string;
    code: string;
    field: "internal" | "external";
    old_value: number | null;
    new_value: number | null;
    at: number;
  }>(
    `SELECT l.id, b.name AS who, st.name AS student, s.code, l.field, l.old_value, l.new_value, l.at
     FROM marks_log l
     JOIN users b ON b.id = l.by_id
     JOIN users st ON st.id = l.student_id
     JOIN subjects s ON s.id = l.subject_id
     ${facultyId ? "WHERE l.by_id = ?" : ""}
     ORDER BY l.at DESC LIMIT ${Math.max(1, Math.min(limit, 50))}`,
    ...(facultyId ? [facultyId] : []),
  ).map((l) => ({
    id: l.id,
    who: l.who,
    student: l.student,
    code: l.code,
    field: l.field,
    from: l.old_value,
    to: l.new_value,
    when: ago(l.at, now),
  }));
}

/* -------------------------------------------------------------------- fees */

export function studentFees(studentId: string): FeeItem[] {
  const now = Date.now();
  return all<{
    id: string;
    title: string;
    amount: number;
    due_at: number;
    receipt_no: string | null;
    paid_at: number | null;
    method: string | null;
  }>(
    `SELECT f.id, f.title, f.amount, f.due_at, p.receipt_no, p.paid_at, p.method
     FROM fees f LEFT JOIN payments p ON p.fee_id = f.id
     WHERE f.student_id = ? ORDER BY (p.id IS NOT NULL), f.due_at ASC`,
    studentId,
  ).map((f) => ({
    id: f.id,
    title: f.title,
    amount: f.amount,
    due: dayMonth(f.due_at),
    overdue: f.receipt_no === null && f.due_at < now,
    paid: f.receipt_no ? { receipt: f.receipt_no, on: dayMonth(f.paid_at!), method: f.method! } : null,
  }));
}

export function feeOverview(): FeeOverview {
  const now = Date.now();
  const rows = all<{
    title: string;
    amount: number;
    due_at: number;
    student_id: string;
    name: string;
    rollNo: string;
    section: string | null;
    paid: number | null;
  }>(
    `SELECT f.title, f.amount, f.due_at, f.student_id, u.name, u.roll_no AS rollNo, u.section, p.amount AS paid
     FROM fees f JOIN users u ON u.id = f.student_id LEFT JOIN payments p ON p.fee_id = f.id`,
  );
  const titles = [...new Set(rows.map((r) => r.title))];
  const heads = titles
    .map((title) => {
      const list = rows.filter((r) => r.title === title);
      return {
        title,
        due: dayMonth(Math.min(...list.map((r) => r.due_at))),
        dueAt: Math.min(...list.map((r) => r.due_at)),
        expected: list.reduce((n, r) => n + r.amount, 0),
        collected: list.reduce((n, r) => n + (r.paid ?? 0), 0),
        payers: list.filter((r) => r.paid !== null).length,
        total: list.length,
      };
    })
    .sort((a, b) => b.dueAt - a.dueAt)
    .map(({ dueAt: _dueAt, ...h }) => h);

  const owing = new Map<string, FeeOverview["defaulters"][number]>();
  for (const r of rows) {
    if (r.paid !== null) continue;
    const entry = owing.get(r.student_id) ?? {
      id: r.student_id,
      name: r.name,
      rollNo: r.rollNo ?? "",
      section: r.section ?? "",
      owed: 0,
      overdue: false,
    };
    entry.owed += r.amount;
    entry.overdue ||= r.due_at < now;
    owing.set(r.student_id, entry);
  }
  const defaulters = [...owing.values()].sort((a, b) => Number(b.overdue) - Number(a.overdue) || b.owed - a.owed);

  return {
    collected: rows.reduce((n, r) => n + (r.paid ?? 0), 0),
    outstanding: rows.filter((r) => r.paid === null).reduce((n, r) => n + r.amount, 0),
    overdueStudents: defaulters.filter((d) => d.overdue).length,
    heads,
    defaulters,
  };
}

export function receiptFor(receiptNo: string, viewer: { id: string; role: string }): Receipt | null {
  const r = get<{
    receipt_no: string;
    amount: number;
    method: string;
    paid_at: number;
    title: string;
    student_id: string;
    name: string;
    rollNo: string | null;
    section: string | null;
    dept: string;
  }>(
    `SELECT p.receipt_no, p.amount, p.method, p.paid_at, f.title, p.student_id,
       u.name, u.roll_no AS rollNo, u.section, u.dept
     FROM payments p JOIN fees f ON f.id = p.fee_id JOIN users u ON u.id = p.student_id
     WHERE p.receipt_no = ?`,
    receiptNo,
  );
  if (!r) return null;
  if (viewer.role !== "admin" && r.student_id !== viewer.id) return null;
  return {
    receipt: r.receipt_no,
    title: r.title,
    amount: r.amount,
    method: r.method,
    paidOn: dayMonth(r.paid_at) + " " + new Date(r.paid_at).getUTCFullYear(),
    student: { name: r.name, rollNo: r.rollNo ?? "—", section: r.section ?? "—", dept: r.dept },
  };
}

export const sections = () =>
  all<{ section: string }>("SELECT DISTINCT section FROM users WHERE section IS NOT NULL ORDER BY section").map(
    (r) => r.section,
  );

/** Small summary for the right rail on a student's screens. */
export function studentDesk(studentId: string, section: string | null) {
  if (!section) return null;
  const rows = studentAttendance(studentId, section);
  const held = rows.reduce((n, r) => n + r.held, 0);
  const attended = rows.reduce((n, r) => n + r.attended, 0);
  const short = rows.filter((r) => r.held > 0 && r.attended / r.held < MIN_ATTENDANCE);
  const due = studentFees(studentId).filter((f) => !f.paid);
  return {
    overall: held ? (attended / held) * 100 : null,
    short: short.map((r) => ({ code: r.code, name: r.name, pct: (r.attended / r.held) * 100 })),
    dueTotal: due.reduce((n, f) => n + f.amount, 0),
    overdue: due.some((f) => f.overdue),
    nextDue: due[0]?.due ?? null,
  };
}
