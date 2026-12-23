import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { DAY, istMidnight } from "./format";
import { hashPassword } from "./password";
import { advanceDemoClock } from "./demo-clock";
import { seedAcademics } from "./seed-academics";
import {
  DEMO_PASSWORD,
  seedChats,
  seedEvents,
  seedItems,
  seedPosts,
  seedRequests,
  seedUsers,
} from "./seed";

/*
 * One SQLite file at ./data/campus.db, created and seeded on first use.
 * Delete the file to reset the campus.
 */

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  pass_hash TEXT NOT NULL,
  dept TEXT NOT NULL,
  year TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  author_id TEXT NOT NULL REFERENCES users(id),
  category TEXT NOT NULL,
  title TEXT,
  body TEXT NOT NULL,
  club_name TEXT,
  club_tone TEXT,
  pinned INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS posts_created ON posts(created_at DESC);
CREATE TABLE IF NOT EXISTS replies (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS replies_post ON replies(post_id, created_at);
CREATE TABLE IF NOT EXISTS saves (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, post_id)
);
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  author_id TEXT NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  club_name TEXT NOT NULL,
  club_tone TEXT NOT NULL,
  starts_at INTEGER NOT NULL,
  venue TEXT NOT NULL,
  stub TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS events_start ON events(starts_at);
CREATE TABLE IF NOT EXISTS rsvps (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, event_id)
);
CREATE TABLE IF NOT EXISTS requests (
  id TEXT PRIMARY KEY,
  author_id TEXT NOT NULL REFERENCES users(id),
  category TEXT NOT NULL,
  paper TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  skills TEXT NOT NULL,
  spots_open INTEGER NOT NULL,
  spots_total INTEGER,
  deadline_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS asks (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  request_id TEXT NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, request_id)
);
CREATE TABLE IF NOT EXISTS items (
  id TEXT PRIMARY KEY,
  author_id TEXT NOT NULL REFERENCES users(id),
  status TEXT NOT NULL,
  caption TEXT NOT NULL,
  place TEXT NOT NULL,
  icon TEXT NOT NULL,
  resolved INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS photos (
  item_id TEXT PRIMARY KEY REFERENCES items(id) ON DELETE CASCADE,
  mime TEXT NOT NULL,
  data BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  body TEXT NOT NULL,
  href TEXT NOT NULL,
  read INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS notifications_user ON notifications(user_id, created_at DESC);
CREATE TABLE IF NOT EXISTS pings (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, item_id)
);
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  user_a TEXT NOT NULL REFERENCES users(id),
  user_b TEXT NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL,
  UNIQUE (user_a, user_b)
);
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS messages_convo ON messages(conversation_id, created_at);
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS subjects (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  credits INTEGER NOT NULL,
  semester INTEGER NOT NULL,
  section TEXT NOT NULL,
  faculty_id TEXT NOT NULL REFERENCES users(id),
  published INTEGER NOT NULL DEFAULT 0,
  UNIQUE (code, section)
);
CREATE TABLE IF NOT EXISTS timetable (
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  weekday INTEGER NOT NULL,
  period INTEGER NOT NULL,
  PRIMARY KEY (subject_id, weekday, period)
);
CREATE TABLE IF NOT EXISTS class_sessions (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  period INTEGER NOT NULL,
  marked_by TEXT NOT NULL REFERENCES users(id),
  marked_at INTEGER NOT NULL,
  UNIQUE (subject_id, date, period)
);
CREATE TABLE IF NOT EXISTS attendance (
  session_id TEXT NOT NULL REFERENCES class_sessions(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  present INTEGER NOT NULL,
  PRIMARY KEY (session_id, student_id)
);
CREATE INDEX IF NOT EXISTS attendance_student ON attendance(student_id);
CREATE TABLE IF NOT EXISTS marks (
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  internal INTEGER,
  external INTEGER,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (subject_id, student_id)
);
CREATE TABLE IF NOT EXISTS marks_log (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  field TEXT NOT NULL,
  old_value INTEGER,
  new_value INTEGER,
  by_id TEXT NOT NULL REFERENCES users(id),
  at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS fees (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  amount INTEGER NOT NULL,
  due_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  fee_id TEXT NOT NULL UNIQUE REFERENCES fees(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  method TEXT NOT NULL,
  receipt_no TEXT NOT NULL UNIQUE,
  paid_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS reads (
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  last_read_at INTEGER NOT NULL,
  PRIMARY KEY (conversation_id, user_id)
);
`;

function seed(db: DatabaseSync) {
  const now = Date.now();
  const mins = (n: number) => now - n * 60_000;
  const midnight = istMidnight(now);
  const passHash = hashPassword(DEMO_PASSWORD);

  const ids = new Map<string, string>();
  const user = (key: string) => ids.get(key)!;

  db.exec("BEGIN");
  try {
    const addUser = db.prepare(
      "INSERT INTO users (id, name, email, pass_hash, dept, year, created_at) VALUES (?,?,?,?,?,?,?)",
    );
    for (const u of seedUsers) {
      const id = randomUUID();
      ids.set(u.key, id);
      addUser.run(id, u.name, `${u.key}@campus.ac.in`, passHash, u.dept, u.year, now);
    }
    const demo = user("ananya");

    const addPost = db.prepare(
      "INSERT INTO posts (id, author_id, category, title, body, club_name, club_tone, pinned, created_at) VALUES (?,?,?,?,?,?,?,?,?)",
    );
    const addReply = db.prepare(
      "INSERT INTO replies (id, post_id, author_id, body, created_at) VALUES (?,?,?,?,?)",
    );
    const addSave = db.prepare("INSERT INTO saves (user_id, post_id) VALUES (?,?)");
    for (const p of seedPosts) {
      const id = randomUUID();
      addPost.run(
        id,
        user(p.by),
        p.category,
        p.title ?? null,
        p.body,
        p.club?.name ?? null,
        p.club?.tone ?? null,
        p.pinned ? 1 : 0,
        mins(p.minsAgo),
      );
      for (const r of p.replies ?? []) {
        addReply.run(randomUUID(), id, user(r.by), r.body, mins(r.minsAgo));
      }
      if (p.savedByDemo) addSave.run(demo, id);
    }

    const addEvent = db.prepare(
      "INSERT INTO events (id, author_id, title, club_name, club_tone, starts_at, venue, stub, created_at) VALUES (?,?,?,?,?,?,?,?,?)",
    );
    const addRsvp = db.prepare("INSERT INTO rsvps (user_id, event_id) VALUES (?,?)");
    for (const e of seedEvents) {
      const id = randomUUID();
      const startsAt = midnight + e.inDays * DAY + e.hour * 3_600_000;
      addEvent.run(id, user(e.by), e.title, e.club.name, e.club.tone, startsAt, e.venue, e.stub, now);
      for (const who of e.going) addRsvp.run(user(who), id);
    }

    const addRequest = db.prepare(
      "INSERT INTO requests (id, author_id, category, paper, title, body, skills, spots_open, spots_total, deadline_at, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
    );
    for (const r of seedRequests) {
      addRequest.run(
        randomUUID(),
        user(r.by),
        r.category,
        r.paper,
        r.title,
        r.body,
        JSON.stringify(r.skills),
        r.open,
        r.total ?? null,
        r.deadlineInDays ? midnight + r.deadlineInDays * DAY : null,
        mins(r.minsAgo),
      );
    }

    const addItem = db.prepare(
      "INSERT INTO items (id, author_id, status, caption, place, icon, created_at) VALUES (?,?,?,?,?,?,?)",
    );
    seedItems.forEach((it, i) => {
      addItem.run(randomUUID(), user(it.by), it.status, it.caption, it.place, it.icon, now - it.daysAgo * DAY - i * 60_000);
    });

    const addConvo = db.prepare(
      "INSERT INTO conversations (id, user_a, user_b, created_at) VALUES (?,?,?,?)",
    );
    const addMessage = db.prepare(
      "INSERT INTO messages (id, conversation_id, sender_id, body, created_at) VALUES (?,?,?,?,?)",
    );
    const addRead = db.prepare(
      "INSERT INTO reads (conversation_id, user_id, last_read_at) VALUES (?,?,?)",
    );
    for (const c of seedChats) {
      const id = randomUUID();
      const other = user(c.withUser);
      const [a, b] = [demo, other].sort();
      addConvo.run(id, a, b, mins(c.messages[0].minsAgo));
      c.messages.forEach((m, i) => {
        // +i keeps messages sent in the same minute in order
        addMessage.run(randomUUID(), id, m.from === "me" ? demo : other, m.text, mins(m.minsAgo) + i);
      });
      addRead.run(id, demo, mins(c.readMinsAgo));
      addRead.run(id, other, now);
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

/** Columns added after the first release. Databases created earlier get them on startup. */
function migrate(db: DatabaseSync) {
  const cols = new Set(
    (db.prepare("PRAGMA table_info(users)").all() as { name: string }[]).map((c) => c.name),
  );
  if (!cols.has("role")) db.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'student'");
  if (!cols.has("section")) db.exec("ALTER TABLE users ADD COLUMN section TEXT");
  if (!cols.has("roll_no")) db.exec("ALTER TABLE users ADD COLUMN roll_no TEXT");

  const postCols = (db.prepare("PRAGMA table_info(posts)").all() as { name: string }[]).map((c) => c.name);
  if (!postCols.includes("edited")) db.exec("ALTER TABLE posts ADD COLUMN edited INTEGER NOT NULL DEFAULT 0");
}

function open() {
  // DATA_DIR lets a host put the database on a mounted disk; locally it is ./data.
  const dir = process.env.DATA_DIR ?? path.join(process.cwd(), "data");
  mkdirSync(dir, { recursive: true });
  return openCampus(path.join(dir, "campus.db"));
}

/** Opens a campus file, creating and seeding whatever is missing. Tests pass ":memory:". */
export function openCampus(file: string) {
  const db = new DatabaseSync(file);
  // Wait for a lock instead of failing if another process has the file for a moment.
  db.exec("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA);
  migrate(db);
  const { n } = db.prepare("SELECT COUNT(*) AS n FROM users").get() as { n: number };
  if (n === 0) seed(db);
  if (!db.prepare("SELECT 1 AS ok FROM meta WHERE key = 'academics_seeded'").get()) {
    // Academic tables only ever hold seeded or later data, so before the first seed
    // they can be rebuilt safely; this also clears any half-made earlier attempt.
    db.exec(
      ["payments", "fees", "marks_log", "marks", "attendance", "class_sessions", "timetable", "subjects"]
        .map((t) => `DROP TABLE IF EXISTS ${t};`)
        .join(" "),
    );
    db.exec(SCHEMA);
    seedAcademics(db);
  }
  return db;
}

// Opened on first query, not on import: `next build` imports this file from several
// workers at once and none of them should touch the database. The handle is kept on
// globalThis so hot reloads in dev reuse it. The name carries a schema version so a
// changed schema gets a fresh connection, and its migration, without a restart.
const globalForDb = globalThis as unknown as { __campusDbV4?: DatabaseSync };
const globalForClock = globalThis as unknown as { __campusClockCheckedAt?: number };

/** The connection, after carrying the demo forward if a new day has started (checked every 10 minutes). */
const conn = () => {
  const db = globalForDb.__campusDbV4 ?? (globalForDb.__campusDbV4 = open());
  const now = Date.now();
  if (now - (globalForClock.__campusClockCheckedAt ?? 0) > 10 * 60_000) {
    globalForClock.__campusClockCheckedAt = now;
    // A public demo starts every day clean; a local one carries yesterday's data forward.
    if (advanceDemoClock(db, now) === "new-day" && process.env.DEMO_DAILY_RESET === "on") resetDemo();
  }
  return db;
};

/**
 * Throws away everything and seeds a fresh campus. Signs everyone out.
 * Used by the office's "Reset demo" button and the nightly reset on a hosted demo.
 */
export function resetDemo() {
  const db = conn();
  const tables = (
    db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all() as {
      name: string;
    }[]
  ).map((t) => t.name);
  db.exec("PRAGMA foreign_keys = OFF");
  try {
    db.exec(tables.map((t) => `DROP TABLE IF EXISTS "${t}";`).join(" "));
    db.exec(SCHEMA);
    migrate(db);
    seed(db);
    seedAcademics(db);
    db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('demo_anchor', ?)").run(String(Date.now()));
  } finally {
    db.exec("PRAGMA foreign_keys = ON");
  }
}

/** Typed helpers so callers do not sprinkle casts everywhere. */
type Param = string | number | null | Uint8Array;
// node:sqlite returns null-prototype rows, which React refuses to pass to client
// components. Copying into plain objects here means no caller has to remember.
const plain = <T>(row: unknown) => ({ ...(row as object) }) as T;
export const all = <T>(sql: string, ...params: Param[]) =>
  conn().prepare(sql).all(...params).map((r) => plain<T>(r));
export const get = <T>(sql: string, ...params: Param[]) => {
  const row = conn().prepare(sql).get(...params);
  return row === undefined ? undefined : plain<T>(row);
};
export const run = (sql: string, ...params: Param[]) => conn().prepare(sql).run(...params);
