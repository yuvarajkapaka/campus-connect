import { randomUUID } from "node:crypto";
import type { Tone } from "@/components/ui/tag";
import { all, get, run } from "./db";
import { ago, chatTime, clock, dayMonth, daysAway, eventParts, istMidnight } from "./format";
import type {
  CampusEvent,
  ConversationLite,
  FeedPost,
  ItemIcon,
  LostItem,
  Msg,
  Notification,
  NotificationKind,
  Paper,
  Person,
  PostCategory,
  Reply,
  Role,
  SearchHit,
  TeamCategory,
  TeamPost,
} from "./types";

/* Read side. Every function takes the viewer's id and returns display-ready rows. */

export function listPosts(viewer: string): FeedPost[] {
  const rows = all<{
    id: string;
    author_id: string;
    category: PostCategory;
    title: string | null;
    body: string;
    club_name: string | null;
    club_tone: Tone | null;
    pinned: number;
    edited: number;
    created_at: number;
    name: string;
    dept: string;
    year: string;
    role: Role;
    replies: number;
    saved: number;
  }>(
    `SELECT p.*, u.name, u.dept, u.year, u.role,
       (SELECT COUNT(*) FROM replies r WHERE r.post_id = p.id) AS replies,
       EXISTS (SELECT 1 FROM saves s WHERE s.post_id = p.id AND s.user_id = ?) AS saved
     FROM posts p JOIN users u ON u.id = p.author_id
     ORDER BY p.pinned DESC, p.created_at DESC
     LIMIT 100`,
    viewer,
  );
  const now = Date.now();
  return rows.map((r) => ({
    id: r.id,
    authorId: r.author_id,
    category: r.category,
    author: r.name,
    dept: r.dept,
    year: r.year,
    time: ago(r.created_at, now),
    club: r.club_name && r.club_tone ? { name: r.club_name, tone: r.club_tone } : undefined,
    pinned: r.pinned === 1,
    title: r.title ?? undefined,
    body: r.body,
    replies: r.replies,
    saved: r.saved === 1,
    mine: r.author_id === viewer,
    edited: r.edited === 1,
    authorRole: r.role,
  }));
}

export function listReplies(postId: string, viewer: string): Reply[] {
  const now = Date.now();
  return all<{
    id: string;
    author_id: string;
    body: string;
    created_at: number;
    name: string;
    dept: string;
    year: string;
  }>(
    `SELECT r.id, r.author_id, r.body, r.created_at, u.name, u.dept, u.year
     FROM replies r JOIN users u ON u.id = r.author_id
     WHERE r.post_id = ? ORDER BY r.created_at ASC LIMIT 200`,
    postId,
  ).map((r) => ({
    id: r.id,
    author: r.name,
    dept: r.dept,
    year: r.year,
    time: ago(r.created_at, now),
    body: r.body,
    mine: r.author_id === viewer,
  }));
}

/** Events from today onwards, soonest first. */
export function listEvents(viewer: string): CampusEvent[] {
  const now = Date.now();
  return all<{
    id: string;
    author_id: string;
    title: string;
    club_name: string;
    club_tone: Tone;
    starts_at: number;
    venue: string;
    stub: string | null;
    going: number;
    mine: number;
  }>(
    `SELECT e.*,
       (SELECT COUNT(*) FROM rsvps r WHERE r.event_id = e.id) AS going,
       EXISTS (SELECT 1 FROM rsvps r WHERE r.event_id = e.id AND r.user_id = ?) AS mine
     FROM events e WHERE e.starts_at >= ? ORDER BY e.starts_at ASC LIMIT 100`,
    viewer,
    istMidnight(now),
  ).map((e) => {
    const away = daysAway(e.starts_at, now);
    return {
      id: e.id,
      ...eventParts(e.starts_at),
      title: e.title,
      club: { name: e.club_name, tone: e.club_tone },
      time: clock(e.starts_at),
      venue: e.venue,
      going: e.going,
      stub: e.stub ?? undefined,
      when: away <= 0 ? "today" : away < 7 ? "week" : "later",
      mine: e.mine === 1,
      own: e.author_id === viewer,
    };
  });
}

export function listRequests(viewer: string): TeamPost[] {
  return all<{
    id: string;
    author_id: string;
    category: TeamCategory;
    paper: Paper;
    title: string;
    body: string;
    skills: string;
    spots_open: number;
    spots_total: number | null;
    deadline_at: number | null;
    name: string;
    dept: string;
    year: string;
    asked: number;
  }>(
    `SELECT q.*, u.name, u.dept, u.year,
       EXISTS (SELECT 1 FROM asks a WHERE a.request_id = q.id AND a.user_id = ?) AS asked
     FROM requests q JOIN users u ON u.id = q.author_id
     ORDER BY q.created_at DESC LIMIT 100`,
    viewer,
  ).map((q) => ({
    id: q.id,
    category: q.category,
    paper: q.paper,
    title: q.title,
    body: q.body,
    skills: JSON.parse(q.skills) as string[],
    author: q.name,
    dept: q.dept,
    year: q.year,
    spots: q.spots_total
      ? `${q.spots_open} of ${q.spots_total} spots open`
      : `${q.spots_open} ${q.spots_open === 1 ? "spot" : "spots"} open`,
    deadline: q.deadline_at ? `By ${dayMonth(q.deadline_at)}` : undefined,
    asked: q.asked === 1,
    own: q.author_id === viewer,
  }));
}

export function listItems(viewer: string): LostItem[] {
  return all<{
    id: string;
    author_id: string;
    status: "lost" | "found";
    caption: string;
    place: string;
    icon: ItemIcon;
    created_at: number;
    pinged: number;
    has_photo: number;
  }>(
    `SELECT i.*,
       EXISTS (SELECT 1 FROM photos f WHERE f.item_id = i.id) AS has_photo,
       EXISTS (SELECT 1 FROM pings p WHERE p.item_id = i.id AND p.user_id = ?) AS pinged
     FROM items i WHERE i.resolved = 0 ORDER BY i.created_at DESC LIMIT 100`,
    viewer,
  ).map((i) => ({
    id: i.id,
    status: i.status,
    caption: i.caption,
    place: i.place,
    date: dayMonth(i.created_at),
    icon: i.icon,
    photo: i.has_photo === 1 ? `/api/photos/${i.id}` : undefined,
    pinged: i.pinged === 1,
    own: i.author_id === viewer,
  }));
}

/* ------------------------------------------------------------------ chats */

type ConvoRow = { id: string; user_a: string; user_b: string; created_at: number };

export function isMember(conversationId: string, viewer: string) {
  return Boolean(
    get(
      "SELECT 1 AS ok FROM conversations WHERE id = ? AND (user_a = ? OR user_b = ?)",
      conversationId,
      viewer,
      viewer,
    ),
  );
}

/** Finds the conversation between two people, creating it if needed. */
export function ensureConversation(me: string, other: string) {
  const [a, b] = [me, other].sort();
  const existing = get<{ id: string }>(
    "SELECT id FROM conversations WHERE user_a = ? AND user_b = ?",
    a,
    b,
  );
  if (existing) return existing.id;
  const id = randomUUID();
  const now = Date.now();
  run("INSERT INTO conversations (id, user_a, user_b, created_at) VALUES (?,?,?,?)", id, a, b, now);
  return id;
}

export function insertMessage(conversationId: string, sender: string, body: string) {
  const id = randomUUID();
  const at = Date.now();
  run(
    "INSERT INTO messages (id, conversation_id, sender_id, body, created_at) VALUES (?,?,?,?,?)",
    id,
    conversationId,
    sender,
    body,
    at,
  );
  touchRead(conversationId, sender, at);
  return { id, at };
}

export function touchRead(conversationId: string, viewer: string, at = Date.now()) {
  run(
    `INSERT INTO reads (conversation_id, user_id, last_read_at) VALUES (?,?,?)
     ON CONFLICT (conversation_id, user_id) DO UPDATE SET last_read_at = excluded.last_read_at`,
    conversationId,
    viewer,
    at,
  );
}

function unreadIn(conversationId: string, viewer: string) {
  return (
    get<{ n: number }>(
      `SELECT COUNT(*) AS n FROM messages m
       WHERE m.conversation_id = ? AND m.sender_id != ?
         AND m.created_at > COALESCE(
           (SELECT last_read_at FROM reads WHERE conversation_id = ? AND user_id = ?), 0)`,
      conversationId,
      viewer,
      conversationId,
      viewer,
    )?.n ?? 0
  );
}

export function listConversations(viewer: string): ConversationLite[] {
  const now = Date.now();
  const convos = all<ConvoRow>(
    "SELECT * FROM conversations WHERE user_a = ? OR user_b = ?",
    viewer,
    viewer,
  );
  return convos
    .map((c) => {
      const otherId = c.user_a === viewer ? c.user_b : c.user_a;
      const other = get<{ name: string; dept: string; year: string }>(
        "SELECT name, dept, year FROM users WHERE id = ?",
        otherId,
      )!;
      const last = get<{ body: string; sender_id: string; created_at: number }>(
        "SELECT body, sender_id, created_at FROM messages WHERE conversation_id = ? ORDER BY created_at DESC LIMIT 1",
        c.id,
      );
      return {
        sort: last?.created_at ?? c.created_at,
        row: {
          id: c.id,
          name: other.name,
          meta: `${other.dept} · ${other.year}`,
          unread: unreadIn(c.id, viewer),
          lastText: last?.body ?? null,
          lastTime: last ? chatTime(last.created_at, now) : null,
          lastMine: last?.sender_id === viewer,
        } satisfies ConversationLite,
      };
    })
    .sort((x, y) => y.sort - x.sort)
    .map((x) => x.row);
}

export function totalUnread(viewer: string) {
  return all<{ id: string }>(
    "SELECT id FROM conversations WHERE user_a = ? OR user_b = ?",
    viewer,
    viewer,
  ).reduce((n, c) => n + unreadIn(c.id, viewer), 0);
}

/** Messages in a conversation. With `after`, only the other person's messages newer than that. */
export function listMessages(conversationId: string, viewer: string, after?: number): Msg[] {
  const now = Date.now();
  const rows =
    after === undefined
      ? all<{ id: string; sender_id: string; body: string; created_at: number }>(
          `SELECT * FROM (
             SELECT id, sender_id, body, created_at FROM messages
             WHERE conversation_id = ? ORDER BY created_at DESC LIMIT 200
           ) ORDER BY created_at ASC`,
          conversationId,
        )
      : all<{ id: string; sender_id: string; body: string; created_at: number }>(
          `SELECT id, sender_id, body, created_at FROM messages
           WHERE conversation_id = ? AND sender_id != ? AND created_at > ?
           ORDER BY created_at ASC`,
          conversationId,
          viewer,
          after,
        );
  return rows.map((m) => ({
    id: m.id,
    from: m.sender_id === viewer ? "me" : "them",
    text: m.body,
    time: chatTime(m.created_at, now),
    at: m.created_at,
  }));
}

/* ---------------------------------------------------------- notifications */

export function listNotifications(viewer: string): Notification[] {
  const now = Date.now();
  return all<{ id: string; kind: NotificationKind; body: string; href: string; read: number; created_at: number }>(
    "SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 60",
    viewer,
  ).map((n) => ({
    id: n.id,
    kind: n.kind,
    body: n.body,
    href: n.href,
    time: ago(n.created_at, now),
    read: n.read === 1,
  }));
}

export const unreadNotifications = (viewer: string) =>
  get<{ n: number }>("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read = 0", viewer)?.n ?? 0;

/* ----------------------------------------------------------------- people */

/** Every student, those still waiting for a section first. */
export const listStudents = () =>
  all<Person>(
    `SELECT id, name, email, dept, year, section, roll_no AS rollNo FROM users
     WHERE role = 'student' ORDER BY section IS NOT NULL, roll_no, created_at DESC, name LIMIT 500`,
  );

/* ----------------------------------------------------------------- search */

export function searchAll(query: string): SearchHit[] {
  const like = `%${query.replace(/[\\%_]/g, "\\$&")}%`;
  const now = Date.now();

  const events = all<{ id: string; title: string; starts_at: number }>(
    `SELECT id, title, starts_at FROM events
     WHERE starts_at >= ? AND (title LIKE ? ESCAPE '\\' OR club_name LIKE ? ESCAPE '\\' OR venue LIKE ? ESCAPE '\\')
     ORDER BY starts_at ASC LIMIT 4`,
    istMidnight(now),
    like,
    like,
    like,
  ).map<SearchHit>((e) => ({
    id: e.id,
    kind: "event",
    title: e.title,
    meta: `Event · ${dayMonth(e.starts_at)}`,
    href: "/events",
  }));

  const posts = all<{ id: string; title: string | null; body: string; created_at: number }>(
    `SELECT p.id, p.title, p.body, p.created_at FROM posts p JOIN users u ON u.id = p.author_id
     WHERE p.title LIKE ? ESCAPE '\\' OR p.body LIKE ? ESCAPE '\\' OR u.name LIKE ? ESCAPE '\\' OR p.club_name LIKE ? ESCAPE '\\'
     ORDER BY p.created_at DESC LIMIT 4`,
    like,
    like,
    like,
    like,
  ).map<SearchHit>((p) => ({
    id: p.id,
    kind: "post",
    title: p.title ?? p.body,
    meta: `Notice · ${ago(p.created_at, now)}`,
    href: `/?notice=${p.id}`,
  }));

  const teams = all<{ id: string; title: string }>(
    `SELECT id, title FROM requests
     WHERE title LIKE ? ESCAPE '\\' OR body LIKE ? ESCAPE '\\' OR skills LIKE ? ESCAPE '\\'
     ORDER BY created_at DESC LIMIT 3`,
    like,
    like,
    like,
  ).map<SearchHit>((t) => ({ id: t.id, kind: "team", title: t.title, meta: "Team Finder", href: "/team" }));

  const items = all<{ id: string; caption: string; status: string }>(
    `SELECT id, caption, status FROM items
     WHERE resolved = 0 AND (caption LIKE ? ESCAPE '\\' OR place LIKE ? ESCAPE '\\')
     ORDER BY created_at DESC LIMIT 3`,
    like,
    like,
  ).map<SearchHit>((i) => ({
    id: i.id,
    kind: "item",
    title: i.caption,
    meta: i.status === "lost" ? "Lost" : "Found",
    href: "/lost-found",
  }));

  return [...events, ...posts, ...teams, ...items];
}
