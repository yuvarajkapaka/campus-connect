"use client";

import { motion } from "motion/react";
import { Clock, MapPin } from "lucide-react";
import { cn } from "@/lib/cn";
import { spring } from "@/lib/motion";
import { Roll } from "./motion-bits";
import { Tag, type Tone } from "./tag";

export type EventInfo = {
  month: string; // "NOV"
  day: string; // "21"
  weekday: string; // "SAT"
  title: string;
  club: { name: string; tone: Tone };
  time: string;
  venue: string;
  going: number;
  /** e.g. "FREE", "12 SEATS LEFT" */
  stub?: string;
};

/**
 * Half of the round bite at each end of the perforation. The stub and the body carry one half
 * each, so the bite splits cleanly when the stub is torn.
 */
function Notch({ edge, of }: { edge: "top" | "bottom"; of: "stub" | "body" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute z-[1] h-[7px] w-1.5 overflow-hidden",
        edge === "top" ? "-top-px" : "-bottom-px",
        of === "stub" ? "right-0" : "-left-px",
      )}
    >
      <span
        className={cn(
          "absolute size-3 rounded-full border border-line bg-(--ticket-cut,var(--paper))",
          edge === "top" ? "-top-1.5" : "-bottom-1.5",
          of === "stub" ? "left-0" : "-left-1.5",
        )}
      />
    </span>
  );
}

/**
 * Events read as tickets: date block on the stub, details on the body.
 * `torn` tears the stub part-way off, the way the person at the door does once you are in.
 * If the ticket sits on something other than the page background,
 * set `--ticket-cut` to that colour so the notches match.
 */
export function EventTicket({
  event,
  compact,
  action,
  stamp,
  torn = false,
  className,
}: {
  event: EventInfo;
  compact?: boolean;
  /** Usually the RSVP button. Sits to the right of the details. */
  action?: React.ReactNode;
  /** Laid over the stub, e.g. the GOING stamp. */
  stamp?: React.ReactNode;
  torn?: boolean;
  className?: string;
}) {
  return (
    <article className={cn("group/ticket relative flex", className)}>
      <motion.div
        initial={false}
        animate={{ x: torn ? -5 : 0, rotate: torn ? -2 : 0 }}
        transition={spring}
        style={{ transformOrigin: "100% 100%" }}
        className={cn(
          "relative flex shrink-0 flex-col items-center justify-center rounded-l-card border border-r-0 border-line bg-surface",
          "transition-[translate] duration-300 ease-out-quiet group-hover/ticket:-translate-x-0.5",
          compact ? "w-14 py-2.5" : "w-[76px] py-4",
        )}
      >
        <Notch edge="top" of="stub" />
        <Notch edge="bottom" of="stub" />
        <span className="meta font-medium text-accent-text">{event.month}</span>
        <span
          className={cn(
            "font-display leading-none",
            compact ? "text-[24px]" : "text-[34px]",
          )}
        >
          {event.day}
        </span>
        {compact ? null : <span className="meta mt-1 text-[10px] text-muted">{event.weekday}</span>}
        {stamp}
      </motion.div>

      <div className="relative flex min-w-0 flex-1 items-center rounded-r-card border border-line border-l-line-strong bg-surface [border-left-style:dashed]">
        <Notch edge="top" of="body" />
        <Notch edge="bottom" of="body" />

        <div className={cn("min-w-0 flex-1", compact ? "px-3 py-2.5" : "px-4 py-3.5")}>
          {compact ? null : (
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <Tag tone={event.club.tone}>{event.club.name}</Tag>
              {event.stub ? <span className="meta text-muted">{event.stub}</span> : null}
            </div>
          )}
          <h3
            className={cn(
              "font-serif font-semibold",
              compact ? "truncate text-[17px] leading-5" : "text-[22px] leading-6",
            )}
          >
            {event.title}
          </h3>
          <div
            className={cn(
              "flex flex-wrap items-end justify-between gap-x-4 gap-y-2",
              compact ? "mt-0.5" : "mt-2",
            )}
          >
            <p className="meta flex flex-wrap items-center gap-x-3 text-muted">
              <span className="inline-flex items-center gap-1">
                <Clock size={12} aria-hidden />
                {event.time}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin size={12} aria-hidden />
                {event.venue}
              </span>
              {compact ? null : <span className="inline-flex gap-[1ch]"><Roll value={event.going} /> going</span>}
            </p>
            {action}
          </div>
        </div>
      </div>
    </article>
  );
}
