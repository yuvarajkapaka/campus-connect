import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { MIN_ATTENDANCE } from "./academic-types";
import { DAY, istDate, istMidnight, istNoon, istWeekday } from "./format";

/*
 * The demo clock.
 *
 * Demo data is written relative to the day it was seeded. Left alone, a demo
 * opened a week later shows last week's "today" events, a register that
 * stopped days ago and fees that went overdue on their own. So once per new
 * IST day, everything is carried forward:
 *
 *   past moments   (posts, messages, payments…)  shift by the exact time elapsed,
 *                  so "2h ago" still reads "2h ago";
 *   calendar dates (events, due dates, deadlines) shift by whole days,
 *                  so a 5 pm event is still at 5 pm;
 *   class registers shift by whole weeks, so Monday's class stays on a Monday,
 *                  and the leftover days are filled in from the timetable.
 *
 * Content people add is carried along with everything else; the campus moves
 * as one. Set DEMO_CLOCK=off to freeze it.
 */

const PAST: [table: string, column: string][] = [
  ["posts", "created_at"],
  ["replies", "created_at"],
  ["events", "created_at"],
  ["requests", "created_at"],
  ["items", "created_at"],
  ["conversations", "created_at"],
  ["messages", "created_at"],
  ["reads", "last_read_at"],
  ["marks", "updated_at"],
  ["marks_log", "at"],
  ["fees", "created_at"],
  ["payments", "paid_at"],
  ["class_sessions", "marked_at"],
  ["notifications", "created_at"],
];

const CALENDAR: [table: string, column: string][] = [
  ["events", "starts_at"],
  ["requests", "deadline_at"],
  ["fees", "due_at"],
];

/** Stable 0–1 value per student, subject and date, so a backfilled register never changes. */
function chance(...parts: string[]) {
  let h = 2166136261;
  for (const ch of parts.join("|")) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return (h % 10_000) / 10_000;
}

/**
 * Whether someone attends their next class, given the roll of the dice. Overrides it only when
 * it would carry them across the minimum: a demo whose one shortage quietly heals itself,
 * or that grows new ones, no longer matches the story it is there to tell.
 */
export function keepSide(attended: number, held: number, present: boolean, short: boolean) {
  const next = (attended + (present ? 1 : 0)) / (held + 1);
  if (short) return next >= MIN_ATTENDANCE ? false : present;
  return next < MIN_ATTENDANCE ? true : present;
}

/** Fill in registers for every timetabled class between two ISO dates (inclusive). */
export function backfillAttendance(db: DatabaseSync, from: string, to: string) {
  if (from > to) return 0;
  const slots = db.prepare(
    `SELECT t.subject_id, t.period, s.section, s.faculty_id FROM timetable t
     JOIN subjects s ON s.id = t.subject_id
     WHERE t.weekday = ? AND s.semester = (SELECT MAX(semester) FROM subjects x WHERE x.section = s.section)`,
  );
  const students = db.prepare("SELECT id FROM users WHERE role = 'student' AND section = ?");
  const exists = db.prepare("SELECT 1 AS ok FROM class_sessions WHERE subject_id = ? AND date = ? AND period = ?");
  const rate = db.prepare(
    `SELECT COUNT(*) AS held, SUM(a.present) AS attended FROM attendance a
     JOIN class_sessions c ON c.id = a.session_id WHERE a.student_id = ? AND c.subject_id = ?`,
  );
  const addSession = db.prepare(
    "INSERT INTO class_sessions (id, subject_id, date, period, marked_by, marked_at) VALUES (?,?,?,?,?,?)",
  );
  const addMark = db.prepare("INSERT INTO attendance (session_id, student_id, present) VALUES (?,?,?)");

  let added = 0;
  for (let day = istNoon(from); day <= istNoon(to); day += DAY) {
    const iso = istDate(day);
    for (const slot of slots.all(istWeekday(iso)) as {
      subject_id: string;
      period: number;
      section: string;
      faculty_id: string;
    }[]) {
      if (exists.get(slot.subject_id, iso, slot.period)) continue;
      const id = randomUUID();
      addSession.run(id, slot.subject_id, iso, slot.period, slot.faculty_id, day);
      for (const { id: student } of students.all(slot.section) as { id: string }[]) {
        const r = rate.get(student, slot.subject_id) as { held: number; attended: number | null };
        const attended = r.attended ?? 0;
        const p = r.held ? attended / r.held : 0.85;
        const present = chance(student, slot.subject_id, iso) < p;
        addMark.run(id, student, keepSide(attended, r.held, present, p < MIN_ATTENDANCE) ? 1 : 0);
      }
      added++;
    }
  }
  return added;
}

/**
 * Carries the demo forward to today if a new IST day has started since it was last anchored.
 * Returns "new-day" when it moved anything, so a hosted demo can choose to reset instead.
 */
export function advanceDemoClock(db: DatabaseSync, now = Date.now()): "new-day" | "same-day" | "off" {
  if (process.env.DEMO_CLOCK === "off") return "off";
  const row = db.prepare("SELECT value FROM meta WHERE key = 'demo_anchor'").get() as { value: string } | undefined;
  const setAnchor = db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('demo_anchor', ?)");

  if (!row) {
    // First run with the clock: anchor to the original seed, i.e. when the first accounts were made.
    const seeded = db.prepare("SELECT MIN(created_at) AS t FROM users").get() as { t: number | null };
    setAnchor.run(String(seeded.t ?? now));
    return advanceDemoClock(db, now);
  }

  const anchor = Number(row.value);
  const days = Math.round((istMidnight(now) - istMidnight(anchor)) / DAY);
  if (days < 1) return "same-day";

  const elapsed = now - anchor;
  const weeks = Math.floor(days / 7) * 7;

  db.exec("BEGIN");
  try {
    for (const [table, column] of PAST) {
      db.prepare(`UPDATE ${table} SET ${column} = ${column} + ? WHERE ${column} IS NOT NULL`).run(elapsed);
    }
    for (const [table, column] of CALENDAR) {
      db.prepare(`UPDATE ${table} SET ${column} = ${column} + ? WHERE ${column} IS NOT NULL`).run(days * DAY);
    }
    if (weeks > 0) {
      // date is TEXT (YYYY-MM-DD); SQLite's date() does the calendar arithmetic. Two passes,
      // because shifting rows one by one would briefly collide with the next week's
      // row under UNIQUE (subject_id, date, period).
      db.prepare("UPDATE class_sessions SET date = '~' || date(date, ?)").run(`+${weeks} days`);
      db.exec("UPDATE class_sessions SET date = substr(date, 2)");
    }
    const last = (db.prepare("SELECT MAX(date) AS d FROM class_sessions").get() as { d: string | null }).d;
    if (last) {
      const yesterday = istDate(istNoon(istDate(now)) - DAY);
      backfillAttendance(db, istDate(istNoon(last) + DAY), yesterday);
    }
    setAnchor.run(String(now));
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  return "new-day";
}
