import { Calculator } from "lucide-react";
import { EventTicket } from "@/components/ui/event-ticket";
import { PaperTilt } from "@/components/ui/motion-bits";
import { Polaroid } from "@/components/ui/polaroid";

/*
 * The corner of the board you see before signing in: a notice, a ticket, a team request and a
 * lost item, all joined by one thread. Same components as the real pages, so it never drifts
 * from what is inside. Everything is placed on a 500 × 330 grid, and the thread uses the same one.
 */

const at = (x: number, y: number, width: number, i: number) =>
  ({ left: `${x / 5}%`, top: `${y / 3.3}%`, width: `${width / 5}%`, "--i": i }) as React.CSSProperties;

function Scrap({ meta, text, tone, tilt }: { meta: string; text: string; tone: string; tilt: string }) {
  return (
    <PaperTilt>
      <div className={`rounded-[2px] border border-ink/10 px-3.5 pb-3 pt-4 text-ink ${tone} ${tilt}`}>
        <p className="meta text-[10px] text-ink/70">{meta}</p>
        <p className="mt-0.5 font-hand text-[17px] leading-[22px]">{text}</p>
      </div>
    </PaperTilt>
  );
}

export function BoardPreview({ month, day, weekday }: { month: string; day: string; weekday: string }) {
  return (
    <div aria-hidden className="board relative aspect-[500/330] w-full max-w-[560px] rounded-card" style={{ "--ticket-cut": "var(--sunken)" } as React.CSSProperties}>
      <div className="pin-on absolute" style={at(22, 26, 214, 0)}>
        <Scrap
          tone="bg-sticky-yellow"
          tilt="-rotate-[1.4deg]"
          meta="Hostel · 3h ago"
          text="Block C water off tomorrow, 2 to 4 pm. Fill your buckets tonight."
        />
      </div>

      <div className="pin-on absolute" style={at(262, 40, 216, 1)}>
        <PaperTilt>
          <EventTicket
            compact
            className="rotate-[1deg]"
            event={{
              month,
              day,
              weekday,
              title: "Open mic night",
              club: { name: "Swaranjali", tone: "green" },
              time: "6:30 pm",
              venue: "OAT",
              going: 31,
            }}
          />
        </PaperTilt>
      </div>

      <div className="pin-on absolute" style={at(44, 186, 208, 2)}>
        <Scrap
          tone="bg-sticky-blue"
          tilt="rotate-[1deg]"
          meta="Team Finder · 1 spot open"
          text="Three frontend people need one backend person. Urgently."
        />
      </div>

      <div className="pin-on absolute" style={at(318, 132, 132, 3)}>
        <Polaroid
          tilt="right"
          item={{
            status: "found",
            caption: "Casio, no name",
            place: "LH-3",
            date: "last bench",
            placeholder: <Calculator size={34} aria-hidden />,
          }}
        />
      </div>

      {/* Pin to pin, with a little slack in it, routed clear of anything you would want to read. */}
      <svg viewBox="0 0 500 330" fill="none" className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <path
          className="thread"
          pathLength={1}
          d="M129 27 C 200 38, 330 44, 452 44 C 470 84, 436 118, 384 131 C 320 124, 214 138, 148 187"
          stroke="var(--accent-text)"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </svg>
      {[
        [129, 26],
        [452, 43],
        [148, 186],
        [384, 132],
      ].map(([x, y], i) => (
        <span
          key={x}
          className="pin-in absolute -ml-[6.5px] -mt-[6.5px] flex"
          style={{ left: `${x / 5}%`, top: `${y / 3.3}%`, "--i": i } as React.CSSProperties}
        >
          <span className="pin-head" />
        </span>
      ))}
    </div>
  );
}
