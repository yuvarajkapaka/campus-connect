import { cn } from "@/lib/cn";
import { PaperTilt } from "./motion-bits";
import { Chip } from "./tag";

export type TeamRequest = {
  title: string;
  body: string;
  skills: string[];
  author: string;
  dept: string;
  year: string;
  /** "2 OF 4 SPOTS OPEN" */
  spots: string;
  deadline?: string;
};

type Paper = "yellow" | "green" | "blue" | "red";

const papers: Record<Paper, string> = {
  yellow: "bg-sticky-yellow [--note:var(--sticky-yellow)]",
  green: "bg-sticky-green [--note:var(--sticky-green)]",
  blue: "bg-sticky-blue [--note:var(--sticky-blue)]",
  red: "bg-sticky-red [--note:var(--sticky-red)]",
};

const tilts = { left: "-rotate-[0.8deg]", none: "", right: "rotate-[0.6deg]" };

/** Team Finder request. Coloured paper, a strip of tape, skill chips. Straightens on hover, and a corner lifts. */
export function StickyNote({
  request,
  paper = "yellow",
  tilt = "none",
  action,
  className,
}: {
  request: TeamRequest;
  paper?: Paper;
  tilt?: keyof typeof tilts;
  /** Usually the "I'm in" button. Sits in the footer, right of the author. */
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <PaperTilt>
    <article
      className={cn(
        "group/note relative rounded-[2px] border border-ink/10 px-4 pb-3.5 pt-5 text-ink",
        "transition-transform duration-200 ease-out-quiet hover:rotate-0",
        papers[paper],
        tilts[tilt],
        className,
      )}
    >
      <span
        aria-hidden
        className="absolute -top-2 left-1/2 h-4 w-14 -translate-x-1/2 -rotate-2 border border-ink/10 bg-paper/70"
      />

      <p className="meta flex items-center justify-between gap-2 text-ink/70">
        <span>{request.spots}</span>
        {request.deadline ? <span>{request.deadline}</span> : null}
      </p>
      <h3 className="mt-1.5 font-hand text-[21px] font-semibold leading-[25px]">
        {request.title}
      </h3>
      <p className="mt-1.5 font-hand text-[15px] leading-[22px] text-ink/85">{request.body}</p>

      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Skills needed">
        {request.skills.map((s) => (
          <li key={s} className="flex">
            <Chip>{s}</Chip>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex items-center justify-between gap-3 border-t border-dashed border-ink/20 pt-2.5">
        <p className="meta min-w-0 text-ink/70">
          <span className="text-ink">{request.author}</span> <span aria-hidden>·</span>{" "}
          {request.dept} <span aria-hidden>·</span> {request.year}
        </p>
        {action}
      </div>

      {/* The corner folds over: underside of the note above the crease, the wall showing below it. */}
      <span
        aria-hidden
        style={{
          background:
            "linear-gradient(135deg, color-mix(in srgb, var(--ink) 13%, var(--note)) 50%, var(--paper) 50%)",
        }}
        className="absolute -bottom-px -right-px size-[18px] origin-bottom-right scale-0 transition-[scale] duration-300 ease-out-quiet group-hover/note:scale-100"
      />
    </article>
    </PaperTilt>
  );
}
