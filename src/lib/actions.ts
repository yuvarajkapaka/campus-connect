"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Tone } from "@/components/ui/tag";
import { createSession, destroyOtherSessions, destroySession, requireUser } from "./auth";
import { get, resetDemo, run } from "./db";
import { DAY, chatTime } from "./format";
import { notify } from "./notify";
import { hashPassword, verifyPassword } from "./password";
import { parsePhoto } from "./photo";
import { isDemoAccount } from "./seed-academics";
import {
  ensureConversation,
  insertMessage,
  isMember,
  listReplies,
  searchAll,
  touchRead,
} from "./queries";
import {
  DEPTS,
  ITEM_ICONS,
  PAPERS,
  POST_CATEGORIES,
  TEAM_CATEGORIES,
  YEARS,
  type ItemIcon,
  type Msg,
  type PostCategory,
  type Reply,
  type Result,
  type SearchHit,
  type TeamCategory,
} from "./types";

/* Write side. Every action checks who is asking and validates what they sent. */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const text = (v: unknown, max: number) =>
  String(v ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

/** Keeps paragraph breaks, trims everything else. */
const longText = (v: unknown, max: number) =>
  String(v ?? "")
    .replace(/\r/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);

/** Uses the id the client generated (so the new item can pin-drop), unless it is taken or malformed. */
function freshId(table: string, candidate: unknown) {
  const id = String(candidate ?? "");
  if (UUID.test(id) && !get(`SELECT 1 AS ok FROM ${table} WHERE id = ?`, id)) return id;
  return randomUUID();
}

const fail = (error: string): Result => ({ ok: false, error });
const done = (): Result => {
  revalidatePath("/", "layout");
  return { ok: true };
};

/* ------------------------------------------------------------------- auth */

export type AuthState = { error?: string; email?: string; name?: string };

export async function signIn(_prev: AuthState, form: FormData): Promise<AuthState> {
  const email = text(form.get("email"), 120).toLowerCase();
  const password = String(form.get("password") ?? "");
  const user = get<{ id: string; pass_hash: string }>(
    "SELECT id, pass_hash FROM users WHERE email = ?",
    email,
  );
  if (!user || !verifyPassword(password, user.pass_hash)) {
    return { error: "That email and password do not match. Check both and try again.", email };
  }
  await createSession(user.id);
  redirect("/");
}

export async function signUp(_prev: AuthState, form: FormData): Promise<AuthState> {
  const name = text(form.get("name"), 40);
  const email = text(form.get("email"), 120).toLowerCase();
  const password = String(form.get("password") ?? "");
  const dept = text(form.get("dept"), 10);
  const year = text(form.get("year"), 10);
  const back = { email, name };

  if (name.length < 2) return { error: "Tell us your name, at least two letters of it.", ...back };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "That does not look like an email address.", ...back };
  }
  if (password.length < 8) return { error: "Passwords need at least 8 characters.", ...back };
  if (!DEPTS.includes(dept as (typeof DEPTS)[number]) || !YEARS.includes(year as (typeof YEARS)[number])) {
    return { error: "Pick your department and year.", ...back };
  }
  if (get("SELECT 1 AS ok FROM users WHERE email = ?", email)) {
    return { error: "There is already an account with that email. Sign in instead.", ...back };
  }

  const id = randomUUID();
  run(
    "INSERT INTO users (id, name, email, pass_hash, dept, year, created_at) VALUES (?,?,?,?,?,?,?)",
    id,
    name,
    email,
    hashPassword(password),
    dept,
    year,
    Date.now(),
  );
  await createSession(id);
  redirect("/");
}

export async function changePassword(input: { current: string; next: string }): Promise<Result> {
  const user = await requireUser();
  // The demo logins are shared by every visitor, so nobody gets to lock the others out.
  if (isDemoAccount(user.email)) return fail("This is a shared demo account, so its password stays put.");
  const row = get<{ pass_hash: string }>("SELECT pass_hash FROM users WHERE id = ?", user.id);
  if (!row || !verifyPassword(String(input.current ?? ""), row.pass_hash)) {
    return fail("That is not your current password.");
  }
  const next = String(input.next ?? "");
  if (next.length < 8) return fail("Passwords need at least 8 characters.");
  run("UPDATE users SET pass_hash = ? WHERE id = ?", hashPassword(next), user.id);
  await destroyOtherSessions(user.id);
  return { ok: true };
}

export async function signOut() {
  await destroySession();
  redirect("/login");
}

/* ------------------------------------------------------------------ board */

export async function createPost(input: {
  id: string;
  title: string;
  body: string;
  category: PostCategory;
  /** Honoured only for the office. */
  pinned?: boolean;
}): Promise<Result> {
  const user = await requireUser();
  const body = longText(input.body, 280);
  const title = text(input.title, 70);
  if (!body) return fail("A blank notice is just a pin. Write something first.");
  if (!POST_CATEGORIES.includes(input.category)) return fail("Pick where this notice goes.");

  run(
    "INSERT INTO posts (id, author_id, category, title, body, pinned, created_at) VALUES (?,?,?,?,?,?,?)",
    freshId("posts", input.id),
    user.id,
    input.category,
    title || null,
    body,
    user.role === "admin" && input.pinned ? 1 : 0,
    Date.now(),
  );
  return done();
}

/** Authors fix their own notices. The office can take notices down, but not reword them. */
export async function updatePost(input: {
  id: string;
  title: string;
  body: string;
  category: PostCategory;
}): Promise<Result> {
  const user = await requireUser();
  const body = longText(input.body, 280);
  const title = text(input.title, 70);
  if (!body) return fail("A blank notice is just a pin. Write something first.");
  if (!POST_CATEGORIES.includes(input.category)) return fail("Pick where this notice goes.");
  const changed = run(
    "UPDATE posts SET title = ?, body = ?, category = ?, edited = 1 WHERE id = ? AND author_id = ?",
    title || null,
    body,
    input.category,
    String(input.id),
    user.id,
  );
  if (changed.changes === 0) return fail("Only the person who pinned it can edit it.");
  return done();
}

const REMOVABLE = {
  notice: { table: "posts", label: "title", href: "/" },
  reply: { table: "replies", label: "body", href: "/" },
  event: { table: "events", label: "title", href: "/events" },
  request: { table: "requests", label: "title", href: "/team" },
  item: { table: "items", label: "caption", href: "/lost-found" },
} as const;
export type Removable = keyof typeof REMOVABLE;

/** Takes something down. People remove what they posted; the office can remove anything. */
export async function takeDown(kind: Removable, id: string): Promise<Result> {
  const user = await requireUser();
  // Object.hasOwn: `kind` comes from the client and picks a table name.
  if (!Object.hasOwn(REMOVABLE, kind)) return fail("Nothing to take down.");
  const { table, label, href } = REMOVABLE[kind];
  const row = get<{ author_id: string; label: string | null }>(
    `SELECT author_id, ${label} AS label FROM ${table} WHERE id = ?`,
    String(id),
  );
  if (!row) return done(); // Someone got there first, which is what was asked for.
  if (row.author_id !== user.id && user.role !== "admin") {
    return fail("Only the person who posted it can take it down.");
  }
  run(`DELETE FROM ${table} WHERE id = ?`, String(id));
  if (row.author_id !== user.id) {
    const what = row.label ? `“${row.label.slice(0, 60)}”` : `your ${kind}`;
    notify([row.author_id], "office", `The academic office took down ${what}.`, href);
  }
  return done();
}

export async function setSaved(postId: string, saved: boolean): Promise<Result> {
  const user = await requireUser();
  if (!get("SELECT 1 AS ok FROM posts WHERE id = ?", postId)) return fail("That notice is gone.");
  if (saved) run("INSERT OR IGNORE INTO saves (user_id, post_id) VALUES (?,?)", user.id, postId);
  else run("DELETE FROM saves WHERE user_id = ? AND post_id = ?", user.id, postId);
  return done();
}

export async function getReplies(postId: string): Promise<Reply[]> {
  const user = await requireUser();
  return listReplies(postId, user.id);
}

export async function addReply(postId: string, rawBody: string): Promise<Result> {
  const user = await requireUser();
  const body = longText(rawBody, 280);
  if (!body) return fail("Say something first.");
  const post = get<{ author_id: string; title: string | null; body: string }>(
    "SELECT author_id, title, body FROM posts WHERE id = ?",
    postId,
  );
  if (!post) return fail("That notice is gone.");
  run(
    "INSERT INTO replies (id, post_id, author_id, body, created_at) VALUES (?,?,?,?,?)",
    randomUUID(),
    postId,
    user.id,
    body,
    Date.now(),
  );
  if (post.author_id !== user.id) {
    const name = post.title ?? (post.body.length > 50 ? `${post.body.slice(0, 50).trimEnd()}…` : post.body);
    notify([post.author_id], "reply", `${user.name} replied to “${name}”.`, `/?notice=${postId}`);
  }
  return done();
}

/* ----------------------------------------------------------------- events */

const HOST_TONES: Tone[] = ["blue", "green", "yellow"];

export async function createEvent(input: {
  id: string;
  title: string;
  host: string;
  date: string;
  time: string;
  venue: string;
  note: string;
}): Promise<Result> {
  const user = await requireUser();
  const title = text(input.title, 70);
  const host = text(input.host, 24);
  const venue = text(input.venue, 32);
  const note = text(input.note, 24);
  if (title.length < 4) return fail("Give the event a name people will recognise.");
  if (!venue) return fail("Where is it happening?");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !/^\d{2}:\d{2}$/.test(input.time)) {
    return fail("Pick a date and a time.");
  }
  // Dates and times are entered in campus time.
  const startsAt = Date.parse(`${input.date}T${input.time}:00+05:30`);
  if (Number.isNaN(startsAt)) return fail("That date does not exist.");
  if (startsAt < Date.now() - DAY) return fail("That date has already passed.");
  if (startsAt > Date.now() + 365 * DAY) return fail("That is more than a year away. Ambitious.");

  const hash = [...host].reduce((n, c) => n + c.charCodeAt(0), 0);
  const id = freshId("events", input.id);
  run(
    "INSERT INTO events (id, author_id, title, club_name, club_tone, starts_at, venue, stub, created_at) VALUES (?,?,?,?,?,?,?,?,?)",
    id,
    user.id,
    title,
    host || "Open to all",
    host ? HOST_TONES[hash % HOST_TONES.length] : "neutral",
    startsAt,
    venue,
    note || null,
    Date.now(),
  );
  // If you organise it, you are presumably going.
  run("INSERT OR IGNORE INTO rsvps (user_id, event_id) VALUES (?,?)", user.id, id);
  return done();
}

export async function setRsvp(eventId: string, going: boolean): Promise<Result> {
  const user = await requireUser();
  if (!get("SELECT 1 AS ok FROM events WHERE id = ?", eventId)) return fail("That event is gone.");
  if (going) run("INSERT OR IGNORE INTO rsvps (user_id, event_id) VALUES (?,?)", user.id, eventId);
  else run("DELETE FROM rsvps WHERE user_id = ? AND event_id = ?", user.id, eventId);
  return done();
}

/* ------------------------------------------------------------ team finder */

export async function createRequest(input: {
  id: string;
  title: string;
  body: string;
  skills: string;
  spots: number;
  category: TeamCategory;
}): Promise<Result> {
  const user = await requireUser();
  const title = text(input.title, 48);
  const body = longText(input.body, 220);
  if (!title) return fail("Give the note a headline.");
  if (!body) return fail("Two lines is enough. Zero is not.");
  if (!TEAM_CATEGORIES.includes(input.category)) return fail("Pick what kind of team this is.");
  const skills = String(input.skills ?? "")
    .split(",")
    .map((s) => text(s, 20))
    .filter(Boolean)
    .slice(0, 4);
  const spots = Math.min(10, Math.max(1, Math.round(Number(input.spots)) || 1));
  const count = get<{ n: number }>("SELECT COUNT(*) AS n FROM requests")?.n ?? 0;

  run(
    "INSERT INTO requests (id, author_id, category, paper, title, body, skills, spots_open, created_at) VALUES (?,?,?,?,?,?,?,?,?)",
    freshId("requests", input.id),
    user.id,
    input.category,
    PAPERS[count % PAPERS.length],
    title,
    body,
    JSON.stringify(skills),
    spots,
    Date.now(),
  );
  return done();
}

export async function setAsked(requestId: string, asked: boolean): Promise<Result> {
  const user = await requireUser();
  const request = get<{ author_id: string; title: string }>(
    "SELECT author_id, title FROM requests WHERE id = ?",
    requestId,
  );
  if (!request) return fail("That request has been taken down.");
  if (request.author_id === user.id) return fail("That one is yours.");

  if (!asked) {
    run("DELETE FROM asks WHERE user_id = ? AND request_id = ?", user.id, requestId);
    return done();
  }
  const added = run("INSERT OR IGNORE INTO asks (user_id, request_id) VALUES (?,?)", user.id, requestId);
  if (added.changes > 0) {
    // Asking opens a chat with whoever posted the note, so they can actually reply.
    const convo = ensureConversation(user.id, request.author_id);
    insertMessage(convo, user.id, `I'm in for “${request.title}”. Saw it on Team Finder.`);
  }
  return done();
}

/* ----------------------------------------------------------- lost & found */

export async function createItem(input: {
  id: string;
  status: "lost" | "found";
  caption: string;
  place: string;
  icon: ItemIcon;
  /** data: URL of an image already shrunk in the browser */
  photo?: string | null;
}): Promise<Result> {
  const user = await requireUser();
  const caption = text(input.caption, 48);
  const place = text(input.place, 32);
  if (!caption) return fail("A few words so people can recognise it.");
  if (!place) return fail("Roughly where? A block name is fine.");
  if (input.status !== "lost" && input.status !== "found") return fail("Lost it, or found it?");
  const icon = ITEM_ICONS.includes(input.icon) ? input.icon : "other";
  const photo = input.photo ? parsePhoto(input.photo) : null;
  if (input.photo && !photo) return fail("That photo could not be read. Try another one.");

  const id = freshId("items", input.id);
  run(
    "INSERT INTO items (id, author_id, status, caption, place, icon, created_at) VALUES (?,?,?,?,?,?,?)",
    id,
    user.id,
    input.status,
    caption,
    place,
    icon,
    Date.now(),
  );
  if (photo) run("INSERT INTO photos (item_id, mime, data) VALUES (?,?,?)", id, photo.mime, photo.data);
  return done();
}

/** "That's mine" / "I've seen it": tells the poster, once, by chat. */
export async function pingItem(itemId: string): Promise<Result> {
  const user = await requireUser();
  const item = get<{ author_id: string; caption: string; status: string }>(
    "SELECT author_id, caption, status FROM items WHERE id = ? AND resolved = 0",
    itemId,
  );
  if (!item) return fail("That one has already been sorted.");
  if (item.author_id === user.id) return fail("That one is yours.");

  const added = run("INSERT OR IGNORE INTO pings (user_id, item_id) VALUES (?,?)", user.id, itemId);
  if (added.changes > 0) {
    const convo = ensureConversation(user.id, item.author_id);
    insertMessage(
      convo,
      user.id,
      item.status === "found"
        ? `I think “${item.caption}” is mine. Saw your post on Lost & Found.`
        : `I may have seen your “${item.caption}”. Saw your post on Lost & Found.`,
    );
  }
  return done();
}

/** The poster takes their own item down once it is back with its owner. */
export async function resolveItem(itemId: string): Promise<Result> {
  const user = await requireUser();
  const changed = run(
    "UPDATE items SET resolved = 1 WHERE id = ? AND author_id = ?",
    itemId,
    user.id,
  );
  if (changed.changes === 0) return fail("Only the person who posted it can take it down.");
  return done();
}

/* ------------------------------------------------------------------ chats */

export async function startChat(otherUserId: string) {
  const user = await requireUser();
  if (otherUserId === user.id || !get("SELECT 1 AS ok FROM users WHERE id = ?", otherUserId)) {
    redirect("/chats");
  }
  const id = ensureConversation(user.id, otherUserId);
  revalidatePath("/", "layout");
  redirect(`/chats?c=${id}`);
}

export async function sendMessage(
  conversationId: string,
  rawBody: string,
): Promise<{ ok: true; message: Msg } | { ok: false; error: string }> {
  const user = await requireUser();
  const body = longText(rawBody, 1000);
  if (!body) return { ok: false, error: "Nothing to send." };
  if (!isMember(conversationId, user.id)) return { ok: false, error: "That chat is not yours." };
  const { id, at } = insertMessage(conversationId, user.id, body);
  revalidatePath("/", "layout");
  return { ok: true, message: { id, from: "me", text: body, time: chatTime(at), at } };
}

export async function markRead(conversationId: string): Promise<Result> {
  const user = await requireUser();
  if (!isMember(conversationId, user.id)) return fail("That chat is not yours.");
  touchRead(conversationId, user.id);
  return done();
}

/* ---------------------------------------------------------- notifications */

export async function markNotificationsRead(): Promise<Result> {
  const user = await requireUser();
  run("UPDATE notifications SET read = 1 WHERE user_id = ? AND read = 0", user.id);
  return done();
}

/* ----------------------------------------------------------------- people */

/** Office only: puts a student in a section, which is what opens attendance, results and fees to them. */
export async function enrolStudent(input: { userId: string; section: string; rollNo: string }): Promise<Result> {
  const user = await requireUser();
  if (user.role !== "admin") return fail("Only the academic office can do that.");
  const student = get<{ section: string | null }>(
    "SELECT section FROM users WHERE id = ? AND role = 'student'",
    String(input.userId),
  );
  if (!student) return fail("That student does not exist.");
  if (student.section) return fail(`They are already in ${student.section}.`);
  const section = text(input.section, 20);
  if (!get("SELECT 1 AS ok FROM subjects WHERE section = ?", section)) return fail("Pick a section.");
  const rollNo = text(input.rollNo, 12).toUpperCase();
  if (!/^[0-9A-Z]{6,12}$/.test(rollNo)) return fail("Roll numbers are 6 to 12 letters and digits.");
  if (get("SELECT 1 AS ok FROM users WHERE roll_no = ?", rollNo)) return fail(`${rollNo} is already taken.`);

  run("UPDATE users SET section = ?, roll_no = ? WHERE id = ?", section, rollNo, String(input.userId));
  notify([String(input.userId)], "office", `You are in ${section} now. Your roll number is ${rollNo}.`, "/attendance");
  return done();
}

/* ----------------------------------------------------------------- search */

export async function search(query: string): Promise<SearchHit[]> {
  await requireUser();
  const q = text(query, 60);
  return q.length < 2 ? [] : searchAll(q);
}

/* ------------------------------------------------------------------- demo */

/** Office only: wipe everything and seed a fresh campus. Everyone, including the caller, is signed out. */
export async function resetDemoData() {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/");
  resetDemo();
  await destroySession();
  redirect("/login?reset=1");
}
