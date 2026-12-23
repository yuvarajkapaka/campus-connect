"use client";

import { motion } from "motion/react";
import type { AttendanceRow } from "@/lib/academic-types";
import { MIN_ATTENDANCE } from "@/lib/academic-types";
import { cn } from "@/lib/cn";
import { classesToRecover, classesYouCanMiss, pct } from "@/lib/grades";
import { enter, spring, stagger } from "@/lib/motion";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Meter, StatusLabel, fills, statusOf } from "@/components/ui/meter";
import { CountUp, Dial, Wipe } from "@/components/ui/motion-bits";

const MIN = MIN_ATTENDANCE * 100;

/** What a student actually wants to know: can I bunk, or do I need to show up? */
function verdict(attended: number, held: number) {
  if (held === 0) return "No classes yet.";
  const recover = classesToRecover(attended, held, MIN_ATTENDANCE);
  if (recover === 1) return "Attend the next class to get back to 75%.";
  if (recover > 0) return `Attend the next ${recover} in a row to get back to 75%.`;
  const miss = classesYouCanMiss(attended, held, MIN_ATTENDANCE);
  if (miss === 0) return "Right on the line. Do not miss the next one.";
  return `You can miss ${miss} more ${miss === 1 ? "class" : "classes"} and stay above 75%.`;
}

export function StudentAttendance({ rows, section }: { rows: AttendanceRow[] | null; section: string | null }) {
  if (!rows || rows.length === 0) {
    return (
      <>
        <PageHeader kicker="My academics" title={<><em>Attendance</em></>} />
        <EmptyState
          illustration="board"
          title="No timetable yet."
          line={
            section
              ? "Your section has no subjects on record. The academic office adds them at the start of term."
              : "You are not in a section yet. The academic office sorts that out after admission."
          }
        />
      </>
    );
  }

  const held = rows.reduce((n, r) => n + r.held, 0);
  const attended = rows.reduce((n, r) => n + r.attended, 0);
  const overall = pct(attended, held);
  const short = rows.filter((r) => r.held > 0 && pct(r.attended, r.held) < MIN);
  const sem = rows[0].semester;

  return (
    <>
      <PageHeader
        kicker={`Semester ${sem} · ${rows[0].section} · minimum 75% per subject`}
        title={
          <>
            <em>Attendance</em>
          </>
        }
      />

      <section
        aria-label="Attendance summary"
        className="grid items-center gap-6 rounded-card border border-line bg-surface px-5 py-5 sm:grid-cols-[250px_1fr] sm:gap-8"
      >
        <Dial value={overall} color={fills[statusOf(overall)]}>
          <p className="text-[40px] font-semibold leading-none tracking-[-0.02em]">
            <CountUp value={overall} decimals={1} suffix="%" />
          </p>
          <p className="meta mt-1.5 text-muted">overall</p>
        </Dial>

        <div>
          <dl className="grid grid-cols-2 divide-x divide-line border-b border-line pb-4">
            <div className="pr-4">
              <dt className="text-[13px] text-muted">Classes attended</dt>
              <dd className="mt-0.5 text-[28px] font-semibold leading-9">
                <CountUp value={attended} delay={0.05} />
                <span className="meta ml-1.5 text-muted">of {held}</span>
              </dd>
            </div>
            <div className="pl-4">
              <dt className="text-[13px] text-muted">Subjects short</dt>
              <dd className={cn("mt-0.5 text-[28px] font-semibold leading-9", short.length ? "text-red-text" : "")}>
                <CountUp value={short.length} delay={0.1} />
                <span className="meta ml-1.5 text-muted">{short.length ? short.map((s) => s.code).join(", ") : "none"}</span>
              </dd>
            </div>
          </dl>
          <p className="mt-3 font-hand text-[19px] leading-6 text-accent-text">
            {short.length
              ? `Sort out ${short[0].name} first. ${verdict(short[0].attended, short[0].held)}`
              : "Above the line everywhere. Keep it that way."}
          </p>
        </div>
      </section>

      <h2 className="meta mb-2.5 mt-8 flex items-center gap-3 text-muted after:h-px after:flex-1 after:bg-line">
        By subject
      </h2>
      <ul className="flex flex-col gap-2.5">
        {rows.map((r, i) => {
          const p = pct(r.attended, r.held);
          const status = statusOf(p);
          return (
            <motion.li
              key={r.id}
              initial={enter.initial}
              animate={enter.animate}
              transition={{ ...spring, delay: stagger(i) }}
              className={cn(
                "rounded-card border bg-surface px-4 py-3.5",
                status === "short" ? "border-red-text/40" : "border-line",
              )}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="meta text-muted">
                    {r.code} <span aria-hidden>·</span> {r.faculty}
                  </p>
                  <h3 className="font-serif text-[20px] font-semibold leading-6">{r.name}</h3>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[22px] font-semibold leading-7 tabular-nums">
                    <CountUp value={p} suffix="%" delay={stagger(i)} />
                  </p>
                  <StatusLabel value={p} />
                </div>
              </div>

              <Meter value={p} label={`${r.name} attendance`} className="mt-3" delay={0.12 + stagger(i)} />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className="text-sm text-muted">
                  <span className="tabular-nums text-ink">
                    {r.attended} of {r.held}
                  </span>{" "}
                  classes. {verdict(r.attended, r.held)}
                </p>
                {/* Last 12 classes, oldest first. Filled = present, hollow = absent. */}
                <Wipe delay={0.25 + stagger(i)}>
                  <ol
                    aria-label={`Last ${r.recent.length} classes: ${r.recent.filter((x) => x.present).length} present`}
                    className="flex gap-1"
                  >
                    {r.recent.map((c, j) => (
                      <li
                        key={j}
                        title={`${c.date}: ${c.present ? "present" : "absent"}`}
                        className={cn(
                          "size-2.5 rounded-[2px] border",
                          c.present ? "border-ink/70 bg-ink/70" : "border-red-text bg-transparent",
                        )}
                      />
                    ))}
                  </ol>
                </Wipe>
              </div>
            </motion.li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-muted">
        The line on each bar is 75%. Squares are your last twelve classes: filled means present, hollow red
        means absent.
      </p>
    </>
  );
}
