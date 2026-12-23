"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { SemesterSheet } from "@/lib/academic-types";
import { cn } from "@/lib/cn";
import { EXTERNAL_MAX, INTERNAL_MAX, gpa, grade } from "@/lib/grades";
import { ease, spring, springFast } from "@/lib/motion";
import { CountUp } from "@/components/ui/motion-bits";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/ui/empty-state";

type Student = { name: string; rollNo: string | null; section: string | null; dept: string };

/** A printed statement of grades, as the exam cell would hand it out. */
function Marksheet({ sheet, student }: { sheet: SemesterSheet; student: Student }) {
  const sgpa = sheet.published ? gpa(sheet.rows) : null;
  const credits = sheet.rows.reduce((n, r) => n + r.credits, 0);
  const backlogs = sheet.published
    ? sheet.rows.filter((r) => r.internal !== null && r.external !== null && grade(r.internal + r.external).points === 0)
    : [];

  return (
    <article className="rounded-card border border-line bg-surface">
      <header className="border-b-[3px] border-double border-line-strong px-5 pb-4 pt-5 text-center">
        <p className="meta text-muted">B.Tech · {student.dept} · Semester {sheet.semester}</p>
        <h2 className="mt-1 font-serif text-[26px] font-semibold leading-8">
          {sheet.published ? "Statement of grades" : "Internal assessment so far"}
        </h2>
        <p className="meta mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-muted">
          <span className="text-ink">{student.name}</span>
          <span>{student.rollNo}</span>
          <span>{student.section}</span>
        </p>
      </header>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <caption className="sr-only">Semester {sheet.semester} marks</caption>
          <thead className="meta text-muted">
            <tr className="border-b border-line">
              <th scope="col" className="px-5 py-2.5 font-normal">Subject</th>
              <th scope="col" className="px-2 py-2.5 text-right font-normal">Cr</th>
              <th scope="col" className="px-2 py-2.5 text-right font-normal">Int /{INTERNAL_MAX}</th>
              <th scope="col" className="px-2 py-2.5 text-right font-normal">Ext /{EXTERNAL_MAX}</th>
              <th scope="col" className="px-2 py-2.5 text-right font-normal">Total</th>
              <th scope="col" className="px-5 py-2.5 text-right font-normal">Grade</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {sheet.rows.map((r) => {
              const total = r.internal !== null && r.external !== null ? r.internal + r.external : null;
              const g = total !== null ? grade(total) : null;
              return (
                <tr key={r.id}>
                  <th scope="row" className="px-5 py-2.5 font-normal">
                    <span className="meta mr-2 text-muted">{r.code}</span>
                    {r.name}
                  </th>
                  <td className="px-2 py-2.5 text-right tabular-nums text-muted">{r.credits}</td>
                  <td className="px-2 py-2.5 text-right tabular-nums">{r.internal ?? <span className="text-muted">—</span>}</td>
                  <td className="px-2 py-2.5 text-right tabular-nums">{r.external ?? <span className="text-muted">—</span>}</td>
                  <td className="px-2 py-2.5 text-right font-medium tabular-nums">{total ?? <span className="text-muted">—</span>}</td>
                  <td className="px-5 py-2.5 text-right">
                    {g ? (
                      <span
                        className={cn(
                          "inline-flex h-6 min-w-8 items-center justify-center rounded-[3px] border px-1.5 font-mono text-xs font-medium",
                          g.points === 0
                            ? "border-red-text/40 bg-red-wash text-red-text"
                            : "border-line-strong text-ink",
                        )}
                      >
                        {g.letter}
                      </span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <footer className="flex flex-wrap items-end justify-between gap-4 border-t-[3px] border-double border-line-strong px-5 py-4">
        {sheet.published ? (
          <>
            <dl className="flex gap-8">
              <div>
                <dt className="meta text-muted">SGPA</dt>
                <dd className="text-[28px] font-semibold leading-8 tabular-nums">{sgpa?.toFixed(2) ?? "—"}</dd>
              </div>
              <div>
                <dt className="meta text-muted">Credits</dt>
                <dd className="text-[28px] font-semibold leading-8 tabular-nums">{credits}</dd>
              </div>
            </dl>
            <p className={cn("meta", backlogs.length ? "text-red-text" : "text-green-text")}>
              {backlogs.length
                ? `Backlog in ${backlogs.map((b) => b.code).join(", ")} · supplementary exam due`
                : "Passed all subjects"}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted">
            Externals, totals and grades appear here when the exam cell publishes semester {sheet.semester} results.
          </p>
        )}
      </footer>
    </article>
  );
}

/**
 * One column per semester, oldest first: SGPA as a bar that grows up from the baseline.
 * Also the semester picker. Unpublished semesters are an empty dashed column.
 */
function SemesterStrip({
  sheets,
  value,
  onChange,
}: {
  sheets: SemesterSheet[];
  value: number;
  onChange: (semester: number) => void;
}) {
  const reduce = useReducedMotion();
  const ordered = [...sheets].sort((a, b) => a.semester - b.semester);
  return (
    <div role="group" aria-label="Choose a semester" className="grid auto-cols-fr grid-flow-col gap-2 rounded-card border border-line bg-surface p-2">
      {ordered.map((s, i) => {
        const g = s.published ? gpa(s.rows) : null;
        const on = s.semester === value;
        return (
          <button
            key={s.semester}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(s.semester)}
            className={cn(
              "group relative flex h-[118px] items-stretch gap-3 rounded-btn px-3 py-3 text-left transition-colors duration-150",
              on ? "text-ink" : "text-muted hover:text-ink",
            )}
          >
            {on ? (
              <motion.span layoutId="sem-on" transition={springFast} className="absolute inset-0 rounded-btn bg-sunken" />
            ) : null}
            <span
              aria-hidden
              className={cn(
                "relative w-2.5 shrink-0 overflow-hidden rounded-[2px]",
                g === null ? "border border-dashed border-line-strong" : "bg-line",
              )}
            >
              {g !== null ? (
                <motion.span
                  className={cn("absolute inset-x-0 bottom-0", on ? "bg-accent" : "bg-ink/60")}
                  style={{ height: `${g * 10}%` }}
                  initial={reduce ? false : { clipPath: "inset(100% 0 0 0)" }}
                  animate={{ clipPath: "inset(0% 0 0 0)" }}
                  transition={{ duration: 0.8, delay: 0.15 + i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                />
              ) : null}
            </span>
            <span className="relative flex min-w-0 flex-col justify-end">
              <span className="text-[26px] font-semibold leading-8 tracking-[-0.01em] text-ink">
                {g !== null ? <CountUp value={g} decimals={2} delay={0.15 + i * 0.08} /> : "—"}
              </span>
              <span className="meta mt-0.5 truncate">
                Sem {s.semester}
                <span className="hidden sm:inline">{g !== null ? " · SGPA" : s.published ? " · no marks" : " · in progress"}</span>
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function StudentResults({ sheets, student }: { sheets: SemesterSheet[]; student: Student }) {
  const [sem, setSem] = useState(sheets.find((s) => s.published)?.semester ?? sheets[0]?.semester ?? 0);

  if (sheets.length === 0) {
    return (
      <>
        <PageHeader kicker="My academics" title={<em>Results</em>} />
        <EmptyState
          illustration="board"
          title="No marks on record."
          line="Once you are in a section and the exam cell publishes, your marksheets land here."
        />
      </>
    );
  }

  const published = sheets.filter((s) => s.published);
  const cgpa = gpa(published.flatMap((s) => s.rows));
  const sheet = sheets.find((s) => s.semester === sem) ?? sheets[0];

  return (
    <>
      <PageHeader
        kicker={`${student.section} · ${student.rollNo} · ${published.length} semesters published`}
        title={<em>Results</em>}
        note={
          cgpa === null ? undefined : cgpa >= 7.75 ? "first class, with distinction" : cgpa >= 6.5 ? "first class" : undefined
        }
        action={
          cgpa !== null ? (
            <div className="text-right">
              <p className="meta text-muted">CGPA</p>
              <p className="text-[34px] font-semibold leading-9 tabular-nums">
                <CountUp value={cgpa} decimals={2} />
              </p>
            </div>
          ) : undefined
        }
      />

      <SemesterStrip sheets={sheets} value={sheet.semester} onChange={setSem} />

      <div className="mt-5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={sheet.semester}
            initial={{ opacity: 0, y: 6, filter: "blur(3px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, transition: { duration: 0.1, ease } }}
            transition={{ ...spring, duration: 0.3 }}
          >
            <Marksheet sheet={sheet} student={student} />
          </motion.div>
        </AnimatePresence>
      </div>

      <p className="mt-3 text-xs text-muted">
        Grades: O ≥ 90, A+ ≥ 80, A ≥ 70, B+ ≥ 60, B ≥ 50, C ≥ 45, P ≥ 40, F below 40. SGPA is credit-weighted;
        CGPA covers every published semester.
      </p>
    </>
  );
}
