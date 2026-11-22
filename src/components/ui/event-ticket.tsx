import { Clock, MapPin } from "lucide-react";
import { cn } from "@/lib/cn";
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

/** Half-circle bite out of the ticket edge, where the stub tears off. */
function Notch({ edge }: { edge: "top" | "bottom" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute left-0 h-[7px] w-3 -translate-x-1/2 overflow-hidden",
        edge === "top" ? "-top-px" : "-bottom-px",
      )}
    >
      <span
        className={cn(
          "absolute left-0 size-3 rounded-full border border-line bg-(--ticket-cut,var(--paper))",
          edge === "top" ? "-top-1.5" : "-bottom-1.5",
        )}
      />
    </span>
  );
}

/**
 * Events read as tickets: date block on the stub, details on the body.
 * If the ticket sits on something other than the page background,
 * set `--ticket-cut` to that colour so the notches match.
 */
export function EventTicket({
  event,
  compact,
  action,
  className,
}: {
  event: EventInfo;
  compact?: boolean;
  /** Usually the RSVP button. Sits to the right of the details. */
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <article className={cn("relative flex rounded-card border border-line bg-surface", className)}>
      <div
        className={cn(
          "flex shrink-0 flex-col items-center justify-center",
          compact ? "w-14 py-2.5" : "w-[76px] py-4",
        )}
      >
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
      </div>

      <div className="relative flex min-w-0 flex-1 items-center border-l border-dashed border-line-strong">
        <Notch edge="top" />
        <Notch edge="bottom" />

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
              {compact ? null : <span>{event.going} going</span>}
            </p>
            {action}
          </div>
        </div>
      </div>
    </article>
  );
}
