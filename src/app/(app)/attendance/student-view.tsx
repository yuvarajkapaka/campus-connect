"use client";

import { motion } from "framer-motion";
import type { AttendanceRow } from "@/lib/academic-types";
import { MIN_ATTENDANCE } from "@/lib/academic-types";
import { cn } from "@/lib/cn";
import { classesToRecover, classesYouCanMiss, pct } from "@/lib/grades";
import { enter, spring, stagger } from "@/lib/motion";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Meter, StatusLabel, statusOf } from "@/components/ui/meter";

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

function Stat({ label, value, note }: { label: string; value: React.ReactNode; note?: React.ReactNode }) {
  return (
    <div className="rounded-card border border-line bg-surface px-4 py-3">
      <p className="text-[13px] text-muted">{label}</p>
      <p className="mt-0.5 text-[28px] font-semibold leading-9 tabular-nums">{value}</p>
      {note ? <div className="mt-0.5">{note}</div> : null}
    </div>
  );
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

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Overall" value={`${overall.toFixed(1)}%`} note={<StatusLabel value={overall} />} />
        <Stat label="Classes attended" value={attended} note={<span className="meta text-muted">of {held} held</span>} />
        <Stat
          label="Subjects short"
          value={short.length}
          note={
            <span className="meta text-muted">
              {short.length ? short.map((s) => s.code).join(", ") : "None. Keep it that way."}
            </span>
          }
        />
      </div>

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
                  <p className="text-[22px] font-semibold leading-7 tabular-nums">{p.toFixed(0)}%</p>
                  <StatusLabel value={p} />
                </div>
              </div>

              <Meter value={p} label={`${r.name} attendance`} className="mt-3" />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className="text-sm text-muted">
                  <span className="tabular-nums text-ink">
                    {r.attended} of {r.held}
                  </span>{" "}
                  classes. {verdict(r.attended, r.held)}
                </p>
                {/* Last 12 classes, oldest first. Filled = present, hollow = absent. */}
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
