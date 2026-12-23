import { expect, test } from "@playwright/test";
import type { DatabaseSync } from "node:sqlite";
import { openCampus } from "@/lib/db";
import { advanceDemoClock } from "@/lib/demo-clock";
import { DAY, istDate } from "@/lib/format";

/* The demo tells one story: Ananya is short in Theory of Computation and nowhere else. */

const START = Date.UTC(2026, 10, 17, 6, 0);

/** A campus seeded at a given moment. The real clock is put back at once: the test runner uses it too. */
function seededAt(ms: number) {
  const realNow = Date.now;
  Date.now = () => ms;
  try {
    return openCampus(":memory:");
  } finally {
    Date.now = realNow;
  }
}

function shortages(db: DatabaseSync) {
  const rows = db
    .prepare(
      `SELECT s.code, AVG(a.present) AS rate FROM attendance a
       JOIN class_sessions c ON c.id = a.session_id JOIN subjects s ON s.id = c.subject_id
       JOIN users u ON u.id = a.student_id
       WHERE u.email = 'ananya@campus.ac.in' GROUP BY s.code`,
    )
    .all() as { code: string; rate: number }[];
  expect(rows).toHaveLength(6);
  return rows.filter((r) => r.rate < 0.75).map((r) => r.code);
}

// Four slices of a year, so they can run side by side. 5 and 7 share no factor: every weekday is hit.
for (let slice = 0; slice < 4; slice++) {
  test(`one shortage whatever day it is seeded (${slice + 1} of 4)`, () => {
    for (let day = slice * 5; day < 365; day += 20) {
      const db = seededAt(START + day * DAY);
      expect(shortages(db), istDate(START + day * DAY)).toEqual(["CS504"]);
      db.close();
    }
  });
}

test("one shortage after the clock carries it forward day by day", () => {
  const db = seededAt(START);
  advanceDemoClock(db, START); // sets the anchor
  for (let day = 1; day <= 45; day++) {
    expect(advanceDemoClock(db, START + day * DAY)).toBe("new-day");
    expect(shortages(db), `day ${day}`).toEqual(["CS504"]);
  }
  db.close();
});

test("a long gap keeps registers up to yesterday and never into the future", () => {
  const db = seededAt(START);
  advanceDemoClock(db, START);
  const later = START + 100 * DAY;
  expect(advanceDemoClock(db, later)).toBe("new-day");
  expect(advanceDemoClock(db, later)).toBe("same-day");
  const { last } = db.prepare("SELECT MAX(date) AS last FROM class_sessions").get() as { last: string };
  expect(last < istDate(later)).toBe(true);
  expect(last >= istDate(later - 2 * DAY)).toBe(true); // Sundays have no classes
  expect(shortages(db)).toEqual(["CS504"]);
  db.close();
});
