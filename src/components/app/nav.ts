import {
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  IdCard,
  IndianRupee,
  MessagesSquare,
  Newspaper,
  PackageSearch,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/types";

export type NavItem = { href: string; label: string; short: string; icon: LucideIcon };
export type NavGroup = { label: string; items: NavItem[] };

const board: NavItem = { href: "/", label: "Board", short: "Board", icon: Newspaper };
const events: NavItem = { href: "/events", label: "Events", short: "Events", icon: CalendarDays };
const team: NavItem = { href: "/team", label: "Team Finder", short: "Teams", icon: Users };
const lost: NavItem = { href: "/lost-found", label: "Lost & Found", short: "Lost", icon: PackageSearch };
const chats: NavItem = { href: "/chats", label: "Chats", short: "Chats", icon: MessagesSquare };

const academics: Record<Role, NavGroup> = {
  student: {
    label: "My academics",
    items: [
      { href: "/attendance", label: "Attendance", short: "Attend.", icon: ClipboardCheck },
      { href: "/results", label: "Results", short: "Results", icon: GraduationCap },
      { href: "/fees", label: "Fees", short: "Fees", icon: IndianRupee },
    ],
  },
  faculty: {
    label: "Teaching",
    items: [
      { href: "/attendance", label: "Take attendance", short: "Register", icon: ClipboardCheck },
      { href: "/results", label: "Enter marks", short: "Marks", icon: GraduationCap },
    ],
  },
  admin: {
    label: "Office",
    items: [
      { href: "/attendance", label: "Attendance", short: "Attend.", icon: ClipboardCheck },
      { href: "/results", label: "Results", short: "Results", icon: GraduationCap },
      { href: "/fees", label: "Fee collection", short: "Fees", icon: IndianRupee },
      { href: "/people", label: "People", short: "People", icon: IdCard },
    ],
  },
};

export function navFor(role: Role): NavGroup[] {
  return [{ label: "Campus", items: [board, events, team, lost, chats] }, academics[role]];
}

/** Five slots on the phone tab bar: the board, this role's main academic page, chats, and "More". */
export function mobileTabsFor(role: Role): NavItem[] {
  return [board, events, academics[role].items[0], chats];
}

export const allItems = (role: Role) => navFor(role).flatMap((g) => g.items);
