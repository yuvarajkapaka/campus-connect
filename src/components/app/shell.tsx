"use client";

import { useCallback, useEffect, useState } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { MotionConfig, motion } from "motion/react";
import { Bell, LogOut, Menu, Pin, Plus, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { signOut } from "@/lib/actions";
import { ease, springFast } from "@/lib/motion";
import { Avatar } from "@/components/ui/avatar";
import { Button, IconButton } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Count } from "@/components/ui/tag";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Wordmark } from "@/components/ui/wordmark";
import { CommandPalette } from "./command-palette";
import { Composer } from "./composer";
import { mobileTabsFor, navFor, type NavItem } from "./nav";
import { ResetDemo } from "./reset-demo";
import { RightRail, type RailData } from "./right-rail";
import { useStore } from "./store";

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

/**
 * Tells the shell which page is on its way, so the marker can move the moment you click
 * instead of when the server answers. Has to live inside the Link it reports on.
 */
function Leaving({ href, onChange }: { href: string; onChange: (href: string, pending: boolean) => void }) {
  const { pending } = useLinkStatus();
  useEffect(() => {
    if (!pending) return;
    onChange(href, true);
    return () => onChange(href, false);
  }, [pending, href, onChange]);
  return null;
}

type OnLeaving = (href: string, pending: boolean) => void;

function NavLink({ item, on, count, onLeaving }: { item: NavItem; on: boolean; count: number | null; onLeaving: OnLeaving }) {
  return (
    <Link
      href={item.href}
      aria-current={on ? "page" : undefined}
      className={cn(
        "relative flex h-8 items-center gap-2.5 rounded-btn px-2 text-sm transition-colors duration-150",
        on ? "font-medium text-ink" : "text-muted hover:text-ink",
      )}
    >
      {on ? (
        <motion.span
          layoutId="nav-marker"
          transition={springFast}
          className="absolute inset-0 rounded-btn bg-sunken"
        >
          {/* A marigold index tab on the edge, like a divider in a file. */}
          <span className="absolute inset-y-1.5 -left-3 w-[3px] rounded-r-full bg-accent" />
        </motion.span>
      ) : null}
      <Leaving href={item.href} onChange={onLeaving} />
      <item.icon size={16} aria-hidden className="relative" />
      <span className="relative flex-1">{item.label}</span>
      {count ? (
        <span className="relative flex" aria-label={`${count} unread`}>
          <Count>{count}</Count>
        </span>
      ) : null}
    </Link>
  );
}

const PULSE_MS = 20_000;

/** Unread counts: the server's numbers on every render, topped up by a light poll while the tab is visible. */
function useUnread(chats: number, notifications: number) {
  const [counts, setCounts] = useState({ chats, notifications });
  useEffect(() => setCounts({ chats, notifications }), [chats, notifications]);
  useEffect(() => {
    async function pulse() {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/pulse", { cache: "no-store" });
        if (res.ok) setCounts(await res.json());
      } catch {
        // Offline for a moment. The next tick tries again.
      }
    }
    const timer = window.setInterval(pulse, PULSE_MS);
    return () => window.clearInterval(timer);
  }, []);
  return counts;
}

function BellLink({ count, on }: { count: number; on: boolean }) {
  // Rings once when something new arrives. Never on load, never on a loop.
  const [{ last, rings }, setBell] = useState({ last: count, rings: 0 });
  if (count !== last) setBell({ last: count, rings: count > last ? rings + 1 : rings });
  return (
    <Link
      href="/notifications"
      aria-current={on ? "page" : undefined}
      aria-label={count ? `Notifications, ${count} unread` : "Notifications"}
      title="Notifications"
      className={cn(
        "relative inline-flex size-8 items-center justify-center rounded-btn transition-colors duration-150 hover:bg-sunken",
        on ? "bg-sunken text-ink" : "text-muted hover:text-ink",
      )}
    >
      <motion.span
        key={rings}
        className="flex origin-top"
        animate={rings ? { rotate: [0, 16, -11, 6, 0] } : undefined}
        transition={{ duration: 0.75, ease }}
      >
        <Bell size={17} aria-hidden />
      </motion.span>
      {count ? (
        <span aria-hidden className="absolute -right-0.5 -top-0.5 flex">
          <Count>{count > 9 ? "9+" : count}</Count>
        </span>
      ) : null}
    </Link>
  );
}

export function Shell({
  unread: unreadChats,
  notifications,
  rail,
  children,
}: {
  unread: number;
  notifications: number;
  rail: RailData;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const counts = useUnread(unreadChats, notifications);
  const unread = counts.chats;
  const { user, setComposerOpen, openPalette, composerOpen, paletteOpen } = useStore();
  const groups = navFor(user.role);
  const tabs = mobileTabsFor(user.role);
  // Registers, mark sheets and ledgers need the room the right rail would take.
  const wide =
    pathname.startsWith("/chats") ||
    (user.role !== "student" && ["/attendance", "/results", "/fees", "/people"].some((p) => pathname.startsWith(p)));

  // Global shortcuts: ⌘K or / for search, N for a new post.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openPalette("keyboard");
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      // Leave the keyboard alone while any dialog is open.
      if (composerOpen || paletteOpen || document.querySelector('[role="dialog"]')) return;
      if (e.key === "/") {
        e.preventDefault();
        openPalette("keyboard");
      } else if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        setComposerOpen(true);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [openPalette, setComposerOpen, composerOpen, paletteOpen]);

  const [leavingFor, setLeavingFor] = useState<string | null>(null);
  const onLeaving = useCallback<OnLeaving>(
    (href, pending) => setLeavingFor((now) => (pending ? href : now === href ? null : now)),
    [],
  );
  const here = leavingFor ?? pathname;
  const active = (href: string) => (href === "/" ? here === "/" : here.startsWith(href));
  const countFor = (href: string) => (href === "/chats" && unread > 0 ? unread : null);

  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-btn focus:bg-ink focus:px-3 focus:py-2 focus:text-sm focus:text-paper"
      >
        Skip to content
      </a>

      {/* mobile header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-paper px-3 md:hidden">
        <Wordmark />
        <div className="flex items-center gap-1">
          <BellLink count={counts.notifications} on={pathname === "/notifications"} />
          <IconButton label="Search" onClick={() => openPalette("pointer")}>
            <Search size={18} aria-hidden />
          </IconButton>
          <IconButton label="Pin a notice" variant="accent" onClick={() => setComposerOpen(true)}>
            <Plus size={18} aria-hidden />
          </IconButton>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1260px]">
        {/* left nav */}
        <aside className="sticky top-0 hidden h-dvh w-[220px] shrink-0 flex-col border-r border-line px-3 py-5 md:flex">
          <Wordmark />

          <div className="mt-5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => openPalette("pointer")}
              className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-btn border border-line-strong bg-surface px-2 text-[13px] text-muted transition-colors duration-150 hover:border-muted hover:text-ink"
            >
              <Search size={14} aria-hidden />
              <span className="min-w-0 flex-1 truncate text-left">Search</span>
              <Kbd>/</Kbd>
            </button>
            <BellLink count={counts.notifications} on={pathname === "/notifications"} />
          </div>

          <nav aria-label="Main" className="mt-4 flex flex-col gap-4">
            {groups.map((group) => (
              <div key={group.label}>
                <p className="meta mb-1 px-2 text-[10px] text-muted">{group.label}</p>
                <div className="flex flex-col gap-0.5">
                  {group.items.map((item) => (
                    <NavLink key={item.href} item={item} on={active(item.href)} count={countFor(item.href)} onLeaving={onLeaving} />
                  ))}
                </div>
              </div>
            ))}
          </nav>

          <Button variant="accent" className="mt-5 justify-between" onClick={() => setComposerOpen(true)}>
            <span className="inline-flex items-center gap-1.5">
              <Pin size={14} aria-hidden />
              Pin a notice
            </span>
            <kbd className="font-mono text-[11px] opacity-70">N</kbd>
          </Button>

          <div className="mt-auto flex flex-col gap-3">
            {user.role === "admin" ? <ResetDemo className="self-start px-1" /> : null}
            <ThemeToggle />
            <div className="flex items-center gap-2.5 border-t border-line pt-3">
              <Avatar name={user.name} />
              <Link href="/account" title="Your account" className="min-w-0 flex-1 rounded-btn hover:underline">
                <p className="truncate text-[13px] font-medium leading-4">{user.name}</p>
                <p className="meta truncate text-muted">
                  {user.role === "student"
                    ? [user.section ?? user.dept, user.year].join(" · ")
                    : user.role === "faculty"
                      ? `${user.dept} · Faculty`
                      : "Academic office"}
                </p>
              </Link>
              <form action={signOut} className="flex">
                <IconButton label="Sign out" type="submit">
                  <LogOut size={16} aria-hidden />
                </IconButton>
              </form>
            </div>
          </div>
        </aside>

        <main id="main" className="min-w-0 flex-1 px-4 pb-28 pt-6 md:px-8 md:pb-16 md:pt-8">
          <div
            data-leaving={leavingFor !== null}
            className={cn("page mx-auto", wide ? "max-w-[900px]" : "max-w-[680px]")}
          >
            {children}
          </div>
        </main>

        {wide ? null : <RightRail data={rail} />}
      </div>

      {/* mobile tab bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {[...tabs, { href: "/more", label: "More", short: "More", icon: Menu }].map((item) => {
          const on = active(item.href);
          const count = countFor(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={on ? "page" : undefined}
              className={cn(
                "relative flex h-14 flex-col items-center justify-center gap-1 transition-colors duration-150",
                on ? "text-ink" : "text-muted",
              )}
            >
              {on ? (
                <motion.span
                  layoutId="tab-marker"
                  transition={springFast}
                  className="absolute inset-x-5 top-0 h-0.5 bg-accent"
                />
              ) : null}
              <Leaving href={item.href} onChange={onLeaving} />
              <span className="relative">
                <item.icon size={20} aria-hidden />
                {count ? (
                  <span className="absolute -right-2.5 -top-1.5 flex">
                    <Count>{count}</Count>
                  </span>
                ) : null}
              </span>
              <span className="meta text-[10px] leading-none">{item.short}</span>
            </Link>
          );
        })}
      </nav>

      <Composer />
      <CommandPalette />
    </MotionConfig>
  );
}
