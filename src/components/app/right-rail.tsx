"use client";

import Link from "next/link";
import { ArrowRight, CircleAlert } from "lucide-react";
import { rupees } from "@/lib/format";
import type { CampusEvent, TeamPost } from "@/lib/types";
import { EventTicket } from "@/components/ui/event-ticket";
import { Kbd } from "@/components/ui/kbd";
import { ModKey } from "@/components/ui/mod-key";
import { Chip } from "@/components/ui/tag";

export type RailData = {
  today: string;
  events: CampusEvent[];
  requests: TeamPost[];
  desk: {
    overall: number | null;
    short: { code: string; name: string; pct: number }[];
    dueTotal: number;
    overdue: boolean;
    nextDue: string | null;
  } | null;
};

/** A student's two worries, attendance and fees, one glance from any page. */
function Desk({ desk }: { desk: NonNullable<RailData["desk"]> }) {
  return (
    <section aria-label="Your desk" className="mb-8 rounded-card border border-line bg-surface">
      <Link href="/attendance" className="block border-b border-line px-3.5 py-3 transition-colors duration-150 hover:bg-sunken/60">
        <p className="meta flex items-center justify-between text-muted">
          Attendance
          <span className="tabular-nums text-ink">{desk.overall === null ? "—" : `${desk.overall.toFixed(0)}%`}</span>
        </p>
        {desk.short.length ? (
          <p className="mt-1 flex items-start gap-1.5 text-sm text-red-text">
            <CircleAlert size={14} aria-hidden className="mt-0.5 shrink-0" />
            <span>
              Short in {desk.short.map((s) => `${s.code} (${s.pct.toFixed(0)}%)`).join(", ")}
            </span>
          </p>
        ) : (
          <p className="mt-1 text-sm text-muted">Above 75% everywhere.</p>
        )}
      </Link>
      <Link href="/fees" className="block px-3.5 py-3 transition-colors duration-150 hover:bg-sunken/60">
        <p className="meta flex items-center justify-between text-muted">
          Fees due
          <span className={desk.overdue ? "tabular-nums text-red-text" : "tabular-nums text-ink"}>
            {rupees(desk.dueTotal)}
          </span>
        </p>
        <p className="mt-1 text-sm text-muted">
          {desk.dueTotal === 0
            ? "All paid up."
            : desk.overdue
              ? "Something is overdue."
              : `Next due ${desk.nextDue}.`}
        </p>
      </Link>
    </section>
  );
}

const paperClass = {
  yellow: "bg-sticky-yellow",
  green: "bg-sticky-green",
  blue: "bg-sticky-blue",
  red: "bg-sticky-red",
};

function RailHeading({ title, href, more }: { title: string; href: string; more: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between">
      <h2 className="font-serif text-[23px] font-semibold leading-7">{title}</h2>
      <Link
        href={href}
        className="meta group inline-flex items-center gap-1 rounded-btn text-muted transition-colors duration-150 hover:text-accent-text"
      >
        {more}
        <ArrowRight
          size={12}
          aria-hidden
          className="transition-transform duration-150 ease-out-quiet group-hover:translate-x-0.5"
        />
      </Link>
    </div>
  );
}

export function RightRail({ data }: { data: RailData }) {
  return (
    <aside
      aria-label="Today on campus"
      className="sticky top-0 hidden h-dvh w-[320px] shrink-0 overflow-y-auto border-l border-line px-5 py-8 xl:block"
    >
      {data.desk ? <Desk desk={data.desk} /> : null}
      <p className="meta mb-1 text-muted">{data.today}</p>
      <RailHeading title="Happening today" href="/events" more="All events" />
      {data.events.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {data.events.map((e) => (
            <li key={e.id}>
              <Link href="/events" className="block rounded-card">
                <EventTicket event={e} compact torn={e.mine} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-card border border-dashed border-line-strong px-3 py-4 text-sm text-muted">
          Nothing on today. Suspiciously quiet campus.
        </p>
      )}

      <div className="mt-8">
        <RailHeading title="Looking for people" href="/team" more="Team Finder" />
        {data.requests.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {data.requests.map((r) => (
              <li key={r.id}>
                <Link
                  href="/team"
                  className={`block rounded-[2px] border border-ink/10 px-3 py-2.5 text-ink ${paperClass[r.paper]}`}
                >
                  <p className="meta text-ink/70">{r.spots}</p>
                  <p className="mt-0.5 font-hand text-[17px] font-semibold leading-[22px]">{r.title}</p>
                  {r.skills.length > 0 ? (
                    <span className="mt-2 flex flex-wrap gap-1">
                      {r.skills.slice(0, 2).map((s) => (
                        <Chip key={s}>{s}</Chip>
                      ))}
                      {r.skills.length > 2 ? <Chip>+{r.skills.length - 2}</Chip> : null}
                    </span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-card border border-dashed border-line-strong px-3 py-4 text-sm text-muted">
            Nobody is recruiting right now.
          </p>
        )}
      </div>

      <dl className="mt-8 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 border-t border-line pt-4 text-xs text-muted">
        <dt className="flex gap-1">
          <ModKey />
          <Kbd>K</Kbd>
        </dt>
        <dd>Search everything</dd>
        <dt>
          <Kbd>N</Kbd>
        </dt>
        <dd>Pin a notice</dd>
      </dl>
    </aside>
  );
}
