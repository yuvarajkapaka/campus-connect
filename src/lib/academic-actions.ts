"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { MIN_ATTENDANCE, PERIODS } from "./academic-types";
import { getSubject } from "./academics";
import { requireUser } from "./auth";
import { all, get, run } from "./db";
import { DAY, istDate, istNoon, rupees } from "./format";
import { notify } from "./notify";
import { EXTERNAL_MAX, INTERNAL_MAX } from "./grades";
import type { Result } from "./types";

/* Write side for attendance, marks and fees. Each action checks the caller's role and ownership. */

const fail = (error: string): Result => ({ ok: false, error });
const done = (): Result => {
  revalidatePath("/", "layout");
  return { ok: true };
};

/** Faculty may act on the subjects they teach; the office may act on any. */
async function subjectFor(subjectId: string) {
  const user = await requireUser();
  const subject = getSubject(String(subjectId));
  if (!subject) return { error: "That subject does not exist." } as const;
  if (user.role === "admin" || (user.role === "faculty" && subject.facultyId === user.id)) {
    return { user, subject } as const;
  }
  return { error: "Only the faculty who teaches this subject can do that." } as const;
}

/* -------------------------------------------------------------- attendance */

export async function saveAttendance(input: {
  subjectId: string;
  date: string;
  period: number;
  present: Record<string, boolean>;
}): Promise<Result> {
  const ctx = await subjectFor(input.subjectId);
  if ("error" in ctx) return fail(ctx.error!);
  const { user, subject } = ctx;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return fail("Pick a date.");
  const today = istDate(Date.now());
  if (input.date > today) return fail("You cannot mark a class that has not happened yet.");
  if (istNoon(today) - istNoon(input.date) > 7 * DAY) {
    return fail("Attendance older than a week is locked. Ask the academic office to change it.");
  }
  if (!PERIODS.includes(input.period as (typeof PERIODS)[number])) return fail("Pick a period.");

  const students = all<{ id: string }>(
    "SELECT id FROM users WHERE role = 'student' AND section = ?",
    subject.section,
  );
  if (students.length === 0) return fail("Nobody is enrolled in this section yet.");

  const clash = get<{ code: string }>(
    `SELECT s.code FROM class_sessions ses JOIN subjects s ON s.id = ses.subject_id
     WHERE s.section = ? AND ses.date = ? AND ses.period = ? AND ses.subject_id != ?`,
    subject.section,
    input.date,
    input.period,
    subject.id,
  );
  if (clash) return fail(`Period ${input.period} on that day is already marked for ${clash.code}.`);

  const existing = get<{ id: string }>(
    "SELECT id FROM class_sessions WHERE subject_id = ? AND date = ? AND period = ?",
    subject.id,
    input.date,
    input.period,
  );
  const sessionId = existing?.id ?? randomUUID();
  const before = shortIn(subject.id);

  run("BEGIN");
  try {
    if (existing) {
      run("UPDATE class_sessions SET marked_by = ?, marked_at = ? WHERE id = ?", user.id, Date.now(), sessionId);
    } else {
      run(
        "INSERT INTO class_sessions (id, subject_id, date, period, marked_by, marked_at) VALUES (?,?,?,?,?,?)",
        sessionId,
        subject.id,
        input.date,
        input.period,
        user.id,
        Date.now(),
      );
    }
    for (const s of students) {
      run(
        `INSERT INTO attendance (session_id, student_id, present) VALUES (?,?,?)
         ON CONFLICT (session_id, student_id) DO UPDATE SET present = excluded.present`,
        sessionId,
        s.id,
        input.present[s.id] === false ? 0 : 1,
      );
    }
    run("COMMIT");
  } catch (err) {
    run("ROLLBACK");
    throw err;
  }
  // Told once, when they cross the line, not after every class they stay under it.
  const crossed = [...shortIn(subject.id)].filter((id) => !before.has(id));
  notify(crossed, "attendance", `You are below 75% in ${subject.name}.`, "/attendance");
  return done();
}

/** Students currently under the minimum in a subject. */
function shortIn(subjectId: string) {
  return new Set(
    all<{ id: string }>(
      `SELECT a.student_id AS id FROM attendance a JOIN class_sessions c ON c.id = a.session_id
       WHERE c.subject_id = ? GROUP BY a.student_id HAVING AVG(a.present) < ?`,
      subjectId,
      MIN_ATTENDANCE,
    ).map((r) => r.id),
  );
}

/* ------------------------------------------------------------------- marks */

export async function saveMarks(input: {
  subjectId: string;
  rows: { studentId: string; internal: number | null; external: number | null }[];
}): Promise<Result> {
  const ctx = await subjectFor(input.subjectId);
  if ("error" in ctx) return fail(ctx.error!);
  const { user, subject } = ctx;
  if (subject.published === 1) {
    return fail("These results are published. Changes now go through the exam cell.");
  }

  const enrolled = new Set(
    all<{ id: string }>("SELECT id FROM users WHERE role = 'student' AND section = ?", subject.section).map(
      (s) => s.id,
    ),
  );
  const valid = (n: number | null, max: number) =>
    n === null || (Number.isInteger(n) && n >= 0 && n <= max);
  for (const r of input.rows) {
    if (!enrolled.has(r.studentId)) return fail("One of those students is not in this section.");
    if (!valid(r.internal, INTERNAL_MAX)) return fail(`Internal marks go from 0 to ${INTERNAL_MAX}.`);
    if (!valid(r.external, EXTERNAL_MAX)) return fail(`External marks go from 0 to ${EXTERNAL_MAX}.`);
  }

  const now = Date.now();
  run("BEGIN");
  try {
    for (const r of input.rows) {
      const before = get<{ internal: number | null; external: number | null }>(
        "SELECT internal, external FROM marks WHERE subject_id = ? AND student_id = ?",
        subject.id,
        r.studentId,
      );
      const was = { internal: before?.internal ?? null, external: before?.external ?? null };
      if (was.internal === r.internal && was.external === r.external) continue;
      run(
        `INSERT INTO marks (subject_id, student_id, internal, external, updated_at) VALUES (?,?,?,?,?)
         ON CONFLICT (subject_id, student_id) DO UPDATE SET
           internal = excluded.internal, external = excluded.external, updated_at = excluded.updated_at`,
        subject.id,
        r.studentId,
        r.internal,
        r.external,
        now,
      );
      // Every change is logged: who, what, from, to.
      for (const field of ["internal", "external"] as const) {
        if (was[field] === r[field]) continue;
        run(
          "INSERT INTO marks_log (id, subject_id, student_id, field, old_value, new_value, by_id, at) VALUES (?,?,?,?,?,?,?,?)",
          randomUUID(),
          subject.id,
          r.studentId,
          field,
          was[field],
          r[field],
          user.id,
          now,
        );
      }
    }
    run("COMMIT");
  } catch (err) {
    run("ROLLBACK");
    throw err;
  }
  return done();
}

export async function publishResults(input: { semester: number; section: string }): Promise<Result> {
  const user = await requireUser();
  if (user.role !== "admin") return fail("Only the academic office can publish results.");

  const missing = get<{ n: number }>(
    `SELECT COUNT(*) AS n FROM subjects s
     JOIN users st ON st.role = 'student' AND st.section = s.section
     LEFT JOIN marks m ON m.subject_id = s.id AND m.student_id = st.id
     WHERE s.semester = ? AND s.section = ? AND (m.internal IS NULL OR m.external IS NULL)`,
    input.semester,
    input.section,
  )!.n;
  if (missing > 0) {
    return fail(`${missing} marks are still missing. Every subject needs internals and externals first.`);
  }
  const changed = run(
    "UPDATE subjects SET published = 1 WHERE semester = ? AND section = ? AND published = 0",
    input.semester,
    input.section,
  );
  if (changed.changes === 0) return fail("Those results are already out.");
  notify(
    all<{ id: string }>("SELECT id FROM users WHERE role = 'student' AND section = ?", input.section).map((s) => s.id),
    "result",
    `Semester ${input.semester} results are out.`,
    "/results",
  );
  return done();
}

/* -------------------------------------------------------------------- fees */

const METHODS = ["UPI", "Card", "Net banking"] as const;

/**
 * Demo checkout. No payment gateway is called and no money moves; the fee is
 * simply marked paid and a receipt number is issued.
 */
export async function payFee(input: {
  feeId: string;
  method: string;
}): Promise<{ ok: true; receipt: string } | { ok: false; error: string }> {
  const user = await requireUser();
  if (user.role !== "student") return { ok: false, error: "Only students pay fees here." };
  if (!METHODS.includes(input.method as (typeof METHODS)[number])) {
    return { ok: false, error: "Pick how you want to pay." };
  }
  const fee = get<{ id: string; amount: number }>(
    "SELECT id, amount FROM fees WHERE id = ? AND student_id = ?",
    String(input.feeId),
    user.id,
  );
  if (!fee) return { ok: false, error: "That fee is not on your account." };
  if (get("SELECT 1 AS ok FROM payments WHERE fee_id = ?", fee.id)) {
    return { ok: false, error: "That one is already paid." };
  }

  run("BEGIN");
  try {
    const seq = Number(get<{ value: string }>("SELECT value FROM meta WHERE key = 'receipt_seq'")?.value ?? 0) + 1;
    run("INSERT OR REPLACE INTO meta (key, value) VALUES ('receipt_seq', ?)", String(seq));
    const receipt = `CC/26-27/${String(seq).padStart(5, "0")}`;
    run(
      "INSERT INTO payments (id, fee_id, student_id, amount, method, receipt_no, paid_at) VALUES (?,?,?,?,?,?,?)",
      randomUUID(),
      fee.id,
      user.id,
      fee.amount,
      input.method,
      receipt,
      Date.now(),
    );
    run("COMMIT");
    revalidatePath("/", "layout");
    return { ok: true, receipt };
  } catch (err) {
    run("ROLLBACK");
    throw err;
  }
}

export async function raiseFee(input: {
  title: string;
  amount: number;
  due: string;
  section: string;
}): Promise<Result> {
  const user = await requireUser();
  if (user.role !== "admin") return fail("Only the accounts office can raise fees.");

  const title = String(input.title ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
  const amount = Math.round(Number(input.amount));
  if (title.length < 3) return fail("Name the fee, e.g. “Exam fee · Semester 5”.");
  if (!Number.isFinite(amount) || amount < 1 || amount > 500_000) {
    return fail("Amounts go from ₹1 to ₹5,00,000.");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.due)) return fail("Pick a due date.");
  const dueAt = istNoon(input.due);
  if (Number.isNaN(dueAt) || dueAt < istNoon(istDate(Date.now()))) return fail("The due date has to be today or later.");

  const students = all<{ id: string }>(
    input.section === "all"
      ? "SELECT id FROM users WHERE role = 'student' AND section IS NOT NULL"
      : "SELECT id FROM users WHERE role = 'student' AND section = ?",
    ...(input.section === "all" ? [] : [String(input.section)]),
  );
  if (students.length === 0) return fail("Nobody is enrolled in that section.");

  const now = Date.now();
  run("BEGIN");
  try {
    for (const s of students) {
      run(
        "INSERT INTO fees (id, student_id, title, amount, due_at, created_at) VALUES (?,?,?,?,?,?)",
        randomUUID(),
        s.id,
        title,
        amount,
        dueAt,
        now,
      );
    }
    run("COMMIT");
  } catch (err) {
    run("ROLLBACK");
    throw err;
  }
  notify(students.map((s) => s.id), "fee", `New fee: ${title}, ${rupees(amount)}.`, "/fees");
  return done();
}

/**
 * Demo helper for the portfolio build: fills every missing mark in a semester with
 * plausible numbers so the publish flow can be shown without typing 70 marks.
 * Logged like any other change, under the office account.
 */
export async function demoFillMarks(input: { semester: number; section: string }): Promise<Result> {
  const user = await requireUser();
  if (user.role !== "admin") return fail("Only the academic office can do that.");
  const missing = all<{ subject_id: string; student_id: string; internal: number | null; external: number | null }>(
    `SELECT s.id AS subject_id, st.id AS student_id, m.internal, m.external
     FROM subjects s JOIN users st ON st.role = 'student' AND st.section = s.section
     LEFT JOIN marks m ON m.subject_id = s.id AND m.student_id = st.id
     WHERE s.semester = ? AND s.section = ? AND s.published = 0 AND (m.internal IS NULL OR m.external IS NULL)`,
    input.semester,
    input.section,
  );
  if (missing.length === 0) return fail("Nothing is missing.");

  const now = Date.now();
  // Deterministic per student and subject, so a student's marks stay consistent across runs.
  const score = (a: string, b: string, max: number) => {
    let h = 0;
    for (const ch of a + b) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return Math.round(max * (0.55 + (h % 1000) / 1000 * 0.4));
  };
  run("BEGIN");
  try {
    for (const m of missing) {
      const internal = m.internal ?? score(m.student_id, m.subject_id, INTERNAL_MAX);
      const external = m.external ?? score(m.subject_id, m.student_id, EXTERNAL_MAX);
      run(
        `INSERT INTO marks (subject_id, student_id, internal, external, updated_at) VALUES (?,?,?,?,?)
         ON CONFLICT (subject_id, student_id) DO UPDATE SET internal = excluded.internal, external = excluded.external, updated_at = excluded.updated_at`,
        m.subject_id,
        m.student_id,
        internal,
        external,
        now,
      );
      for (const [field, was, val] of [["internal", m.internal, internal], ["external", m.external, external]] as const) {
        if (was !== null) continue;
        run(
          "INSERT INTO marks_log (id, subject_id, student_id, field, old_value, new_value, by_id, at) VALUES (?,?,?,?,?,?,?,?)",
          randomUUID(), m.subject_id, m.student_id, field, null, val, user.id, now,
        );
      }
    }
    run("COMMIT");
  } catch (err) {
    run("ROLLBACK");
    throw err;
  }
  return done();
}
