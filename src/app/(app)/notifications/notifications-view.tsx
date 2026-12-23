"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ClipboardCheck,
  GraduationCap,
  IndianRupee,
  Landmark,
  MessageSquare,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { markNotificationsRead } from "@/lib/actions";
import { enter, spring, stagger } from "@/lib/motion";
import type { Notification, NotificationKind } from "@/lib/types";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/ui/empty-state";

const icons: Record<NotificationKind, LucideIcon> = {
  reply: MessageSquare,
  result: GraduationCap,
  fee: IndianRupee,
  attendance: ClipboardCheck,
  office: Landmark,
};

export function NotificationsView({ notifications }: { notifications: Notification[] }) {
  // Opening the page marks everything read. What was new on arrival stays marked for this
  // visit, otherwise the dots would vanish before anyone saw them.
  const [fresh] = useState(() => new Set(notifications.filter((n) => !n.read).map((n) => n.id)));
  const hasUnread = notifications.some((n) => !n.read);
  useEffect(() => {
    if (hasUnread) markNotificationsRead();
  }, [hasUnread]);

  return (
    <>
      <PageHeader
        kicker={fresh.size ? `${fresh.size} new` : "Nothing new"}
        title={<em>Notifications</em>}
        note={fresh.size ? undefined : "all caught up"}
      />
      {notifications.length === 0 ? (
        <EmptyState
          illustration="board"
          title="Nobody needs you yet."
          line="Replies to your notices, new fees and results turn up here."
        />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
          {notifications.map((n, i) => {
            const Icon = icons[n.kind];
            const isNew = fresh.has(n.id);
            return (
              <motion.li
                key={n.id}
                initial={enter.initial}
                animate={enter.animate}
                transition={{ ...spring, delay: stagger(i) }}
              >
                <Link
                  href={n.href}
                  className="flex items-start gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-sunken/60"
                >
                  <Icon size={18} aria-hidden className={cn("mt-0.5 shrink-0", isNew ? "text-accent-text" : "text-muted")} />
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-[15px] leading-6", isNew ? "font-medium" : "text-muted")}>{n.body}</span>
                    <span className="meta text-muted">{n.time}</span>
                  </span>
                  {isNew ? (
                    <span className="mt-2 size-2 shrink-0 rounded-full bg-accent">
                      <span className="sr-only">New</span>
                    </span>
                  ) : null}
                </Link>
              </motion.li>
            );
          })}
        </ul>
      )}
    </>
  );
}
