"use client";

import { useState, useTransition } from "react";
import { CircleCheck, Clock, Wand2 } from "lucide-react";
import { demoFillMarks, publishResults } from "@/lib/academic-actions";
import type { AuditEntry, SemesterStatus } from "@/lib/academic-types";
import { cn } from "@/lib/cn";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Tag } from "@/components/ui/tag";
import { MeterFill } from "@/components/ui/motion-bits";

/** Plain progress bar for "marks entered". Ink, not status colours: incomplete is not an error. */
function Progress({ done, total, label }: { done: number; total: number; label: string }) {
  const p = total ? (done / total) * 100 : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
      className="relative h-1.5 w-full rounded-full bg-sunken"
    >
      <MeterFill value={p} color="color-mix(in srgb, var(--ink) 75%, transparent)" delay={0.2} />
    </div>
  );
}

function SemesterCard({ s }: { s: SemesterStatus }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const entered = s.subjects.reduce((n, x) => n + x.entered, 0);
  const total = s.subjects.reduce((n, x) => n + x.total, 0);
  const ready = entered === total && total > 0;

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const r = await fn();
      setError(r.ok ? null : (r.error ?? "That did not work."));
      setConfirm(false);
    });

  return (
    <article className="rounded-card border border-line bg-surface">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="flex items-center gap-3">
          <h2 className="font-serif text-[22px] font-semibold leading-7">Semester {s.semester}</h2>
          <span className="meta text-muted">{s.section}</span>
          {s.published ? (
            <Tag tone="green">
              <CircleCheck size={11} aria-hidden /> Published
            </Tag>
          ) : (
            <Tag tone="yellow">
              <Clock size={11} aria-hidden /> In progress
            </Tag>
          )}
        </div>
        {s.published ? (
          <dl className="flex gap-6 text-right">
            <div>
              <dt className="meta text-muted">Pass rate</dt>
              <dd className="font-semibold tabular-nums">{s.passPct?.toFixed(0) ?? "—"}%</dd>
            </div>
            <div>
              <dt className="meta text-muted">Avg SGPA</dt>
              <dd className="font-semibold tabular-nums">{s.avgSgpa?.toFixed(2) ?? "—"}</dd>
            </div>
          </dl>
        ) : (
          <div className="flex flex-wrap gap-2">
            {!ready ? (
              <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => demoFillMarks({ semester: s.semester, section: s.section }))} title="Demo only: fills missing marks with sample numbers">
                <Wand2 size={13} aria-hidden />
                Fill missing (demo)
              </Button>
            ) : null}
            <Button size="sm" variant="accent" disabled={pending || !ready} onClick={() => setConfirm(true)}>
              Publish results
            </Button>
          </div>
        )}
      </header>

      <ul className="divide-y divide-line">
        {s.subjects.map((x) => (
          <li key={x.id} className="grid grid-cols-[minmax(0,1fr)_120px_64px] items-center gap-4 px-4 py-2.5 text-sm sm:grid-cols-[minmax(0,1fr)_180px_160px_64px]">
            <span className="min-w-0 truncate">
              <span className="meta mr-2 text-muted">{x.code}</span>
              {x.name}
            </span>
            <span className="hidden truncate text-muted sm:block">{x.faculty}</span>
            <Progress done={x.entered} total={x.total} label={`${x.code} marks entered`} />
            <span className={cn("meta text-right tabular-nums", x.entered < x.total ? "text-muted" : "text-ink")}>
              {x.entered}/{x.total}
            </span>
          </li>
        ))}
      </ul>

      {!s.published ? (
        <p className="border-t border-line px-4 py-2.5 text-xs text-muted">
          {ready
            ? "Every mark is in. Publishing shows grades to students and locks the mark sheets."
            : `${total - entered} of ${total} marks still missing. Faculty enter them under Enter marks.`}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="border-t border-line px-4 py-2.5 text-sm text-red-text">
          {error}
        </p>
      ) : null}

      <Modal open={confirm} onClose={() => setConfirm(false)} label={`Publish semester ${s.semester} results`}>
        <div className="p-5">
          <p className="font-serif text-[24px] font-semibold leading-8">Publish semester {s.semester}?</p>
          <p className="mt-2 text-sm text-muted">
            Every student in {s.section} sees their grades and SGPA straight away, and faculty can no longer edit these
            marks. This cannot be undone from here.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirm(false)} data-autofocus>
              Not yet
            </Button>
            <Button
              variant="accent"
              disabled={pending}
              onClick={() => run(() => publishResults({ semester: s.semester, section: s.section }))}
            >
              {pending ? "Publishing" : "Publish"}
            </Button>
          </div>
        </div>
      </Modal>
    </article>
  );
}

export function AdminResults({ statuses, log }: { statuses: SemesterStatus[]; log: AuditEntry[] }) {
  return (
    <>
      <PageHeader kicker="Office · exam cell" title={<em>Results</em>} />

      <div className="flex flex-col gap-4">
        {statuses.map((s) => (
          <SemesterCard key={`${s.section}-${s.semester}`} s={s} />
        ))}
      </div>

      <h2 className="meta mb-2.5 mt-8 flex items-center gap-3 text-muted after:h-px after:flex-1 after:bg-line">
        Change log
      </h2>
      {log.length === 0 ? (
        <p className="rounded-card border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">
          No marks changed since the semester was set up.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-surface">
          <table className="w-full min-w-[560px] text-left text-sm">
            <caption className="sr-only">Recent mark changes</caption>
            <thead className="meta text-muted">
              <tr className="border-b border-line">
                <th scope="col" className="px-4 py-2.5 font-normal">When</th>
                <th scope="col" className="px-4 py-2.5 font-normal">By</th>
                <th scope="col" className="px-4 py-2.5 font-normal">Student</th>
                <th scope="col" className="px-4 py-2.5 font-normal">Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {log.map((l) => (
                <tr key={l.id}>
                  <td className="meta px-4 py-2.5 text-muted">{l.when}</td>
                  <td className="px-4 py-2.5">{l.who}</td>
                  <td className="px-4 py-2.5">{l.student}</td>
                  <td className="px-4 py-2.5">
                    <span className="meta">{l.code} {l.field}</span>{" "}
                    <span className="tabular-nums">
                      {l.from ?? "—"} → {l.to ?? "—"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
