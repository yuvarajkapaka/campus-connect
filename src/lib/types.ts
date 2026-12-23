import type { Post } from "@/components/ui/card";
import type { EventInfo } from "@/components/ui/event-ticket";
import type { TeamRequest } from "@/components/ui/sticky-note";

/* Shapes that cross the server → client boundary. Everything is plain, pre-formatted data. */

export type Role = "student" | "faculty" | "admin";

export type User = {
  id: string;
  name: string;
  email: string;
  dept: string;
  year: string;
  role: Role;
  /** Students only, e.g. "CSE-3A". Null until the office assigns one. */
  section: string | null;
  rollNo: string | null;
};

export const DEPTS = ["CSE", "IT", "ECE", "EEE", "MECH", "CIVIL"] as const;
export const YEARS = ["1st yr", "2nd yr", "3rd yr", "4th yr"] as const;

export type PostCategory = "clubs" | "academics" | "hostel" | "general";
export const POST_CATEGORIES: PostCategory[] = ["general", "academics", "clubs", "hostel"];

export type FeedPost = Post & {
  id: string;
  authorId: string;
  category: PostCategory;
  saved: boolean;
  mine: boolean;
  edited: boolean;
  authorRole: Role;
};

export type Reply = {
  id: string;
  author: string;
  dept: string;
  year: string;
  time: string;
  body: string;
  mine: boolean;
};

export type CampusEvent = EventInfo & {
  id: string;
  when: "today" | "week" | "later";
  /** the signed-in user has RSVP'd */
  mine: boolean;
  /** the signed-in user posted it */
  own: boolean;
};

export type TeamCategory = "hackathons" | "projects" | "arts";
export const TEAM_CATEGORIES: TeamCategory[] = ["hackathons", "projects", "arts"];
export type Paper = "yellow" | "green" | "blue" | "red";
export const PAPERS: Paper[] = ["yellow", "green", "blue", "red"];

export type TeamPost = TeamRequest & {
  id: string;
  category: TeamCategory;
  paper: Paper;
  asked: boolean;
  own: boolean;
};

export const ITEM_ICONS = [
  "other",
  "headphones",
  "calculator",
  "key",
  "umbrella",
  "bottle",
  "card",
  "glasses",
  "book",
] as const;
export type ItemIcon = (typeof ITEM_ICONS)[number];

export type LostItem = {
  id: string;
  status: "lost" | "found";
  caption: string;
  place: string;
  date: string;
  icon: ItemIcon;
  photo?: string;
  pinged: boolean;
  own: boolean;
};

export type NotificationKind = "reply" | "result" | "fee" | "attendance" | "office";
export type Notification = {
  id: string;
  kind: NotificationKind;
  body: string;
  href: string;
  time: string;
  read: boolean;
};

/** A student as the office sees them on the People page. */
export type Person = {
  id: string;
  name: string;
  email: string;
  dept: string;
  year: string;
  section: string | null;
  rollNo: string | null;
};

export type ConversationLite = {
  id: string;
  name: string;
  meta: string;
  unread: number;
  lastText: string | null;
  lastTime: string | null;
  lastMine: boolean;
};

export type Msg = {
  id: string;
  from: "me" | "them";
  text: string;
  time: string;
  /** epoch ms, used as the polling cursor */
  at: number;
  fresh?: boolean;
};

export type SearchHit = {
  id: string;
  kind: "event" | "post" | "team" | "item";
  title: string;
  meta: string;
  href: string;
};

export type Result = { ok: true } | { ok: false; error: string };
