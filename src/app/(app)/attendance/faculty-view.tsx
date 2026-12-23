"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Check, CircleCheck, X } from "lucide-react";
import { saveAttendance } from "@/lib/academic-actions";
import type { RegisterState, SubjectRef } from "@/lib/academic-types";
import { PERIODS, PERIOD_TIMES } from "@/lib/academic-types";
import { cn } from "@/lib/cn";
import { isoLabel } from "@/lib/format";
import { pct } from "@/lib/grades";
import { springFast, swap } from "@/lib/motion";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Roll } from "@/components/ui/motion-bits";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/field";
import { Tabs } from "@/components/ui/tabs";

type FacultySubject = SubjectRef & { published: boolean; todayPeriods: number[] };

export function FacultyRegister({
  subjects,
  state,
  today,
}: {
  subjects: FacultySubject[];
  state: RegisterState | null;
  today: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [navigating, startNav] = useTransition();
  const [saving, startSave] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  // Unmarked periods start with everyone present: it is quicker to tap the absentees.
  const initial = useMemo(
    () =>
      state
        ? Object.fromEntries(state.students.map((s) => [s.id, state.existing ? state.existing[s.id] !== false : true]))
        : {},
    [state],
  );
  const [present, setPresent] = useState<Record<string, boolean>>(initial);
  // Fresh server data (including the refresh after our own save) resets the ticks...
  useEffect(() => setPresent(initial), [initial]);
  // ...but the "Saved" note only clears when the teacher moves to another register.
  const registerKey = state ? `${state.subject.id}|${state.date}|${state.period}` : "";
  useEffect(() => {
    setError(null);
    setSavedAt(null);
  }, [registerKey]);

  if (!state) {
    return (
      <>
        <PageHeader kicker="Teaching" title={<>Take <em>attendance</em></>} />
        <EmptyState
          illustration="board"
          title="No classes assigned."
          line="Once the academic office assigns you a subject, its register shows up here."
        />
      </>
    );
  }

  const go = (patch: Partial<{ subject: string; date: string; period: number }>) => {
    const next = { subject: state.subject.id, date: state.date, period: state.period, ...patch };
    startNav(() => router.push(`${pathname}?subject=${next.subject}&date=${next.date}&period=${next.period}`, { scroll: false }));
  };

  const count = Object.values(present).filter(Boolean).length;
  const total = state.students.length;
  const dirty = state.existing === null || state.students.some((s) => present[s.id] !== initial[s.id]);
  const current = subjects.find((s) => s.id === state.subject.id);

  function save() {
    startSave(async () => {
      const result = await saveAttendance({
        subjectId: state!.subject.id,
        date: state!.date,
        period: state!.period,
        present,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setError(null);
      setSavedAt(new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }));
      router.refresh();
    });
  }

  const setAll = (value: boolean) => setPresent(Object.fromEntries(state.students.map((s) => [s.id, value])));

  return (
    <>
      <PageHeader
        kicker={`Teaching · ${state.subject.section} · Semester ${state.subject.semester}`}
        title={
          <>
            Take <em>attendance</em>
          </>
        }
      />

      <Tabs
        id="register-subject"
        label="Subject"
        value={state.subject.id}
        onChange={(id) => go({ subject: id, date: today, period: subjects.find((s) => s.id === id)?.todayPeriods[0] ?? 1 })}
        tabs={subjects.map((s) => ({ value: s.id, label: `${s.code} ${s.name}` }))}
      />

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <section aria-label="Register" className={cn("transition-opacity duration-150", navigating && "opacity-60")}>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-[170px]">
              <Input
                label="Date"
                type="date"
                max={today}
                value={state.date}
                onChange={(e) => e.target.value && go({ date: e.target.value })}
              />
            </div>
            <div className="w-[150px]">
              <Select label="Period" value={state.period} onChange={(e) => go({ period: Number(e.target.value) })}>
                {PERIODS.map((p) => (
                  <option key={p} value={p}>
                    P{p} · {PERIOD_TIMES[p]}
                  </option>
                ))}
              </Select>
            </div>
            {current && state.date === today && current.todayPeriods.length > 0 ? (
              <p className="meta pb-2.5 text-muted">
                Timetable today: {current.todayPeriods.map((p) => `P${p}`).join(", ")}
              </p>
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
            <p className="text-sm">
              <span className="font-serif text-[20px] font-semibold">{isoLabel(state.date)}</span>{" "}
              <span className="meta text-muted">
                P{state.period} · {state.existing ? "already marked, editing" : "not marked yet"}
              </span>
            </p>
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" onClick={() => setAll(true)}>
                All present
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setAll(false)}>
                All absent
              </Button>
            </div>
          </div>

          <ul className="divide-y divide-line">
            {state.students.map((s) => {
              const here = present[s.id] !== false;
              const sofar = pct(s.attended, s.held);
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    aria-pressed={here}
                    onClick={() => setPresent((p) => ({ ...p, [s.id]: !here }))}
                    className="flex w-full items-center gap-3 py-2.5 text-left transition-colors duration-150 hover:bg-sunken/60"
                  >
                    <span className="meta w-[92px] shrink-0 text-muted">{s.rollNo}</span>
                    <span className={cn("min-w-0 flex-1 truncate text-sm", !here && "text-muted line-through decoration-red-text/60")}>
                      {s.name}
                    </span>
                    <span
                      className={cn("meta hidden w-12 text-right sm:block", s.held && sofar < 75 ? "text-red-text" : "text-muted")}
                      title="Attendance in this subject so far"
                    >
                      {s.held ? `${sofar.toFixed(0)}%` : "—"}
                    </span>
                    <span
                      className={cn(
                        "inline-flex h-7 w-[84px] shrink-0 items-center justify-center rounded-btn border text-xs font-medium",
                        "transition-[background-color,border-color,color] duration-150",
                        here
                          ? "border-green-text/40 bg-green-wash text-green-text"
                          : "border-red-text/40 bg-red-wash text-red-text",
                      )}
                    >
                      <AnimatePresence mode="popLayout" initial={false}>
                        <motion.span key={here ? "p" : "a"} {...swap} className="inline-flex items-center gap-1">
                          {here ? <Check size={13} aria-hidden /> : <X size={13} aria-hidden />}
                          {here ? "Present" : "Absent"}
                        </motion.span>
                      </AnimatePresence>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="sticky bottom-16 mt-3 flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-card border border-line-strong bg-surface px-3 py-2.5 md:bottom-4">
            {/* Share present, along the top edge. Springs with every tap, so the register feels counted. */}
            <motion.span
              aria-hidden
              className="absolute inset-x-0 top-0 h-[3px] origin-left bg-green-text"
              initial={false}
              animate={{ scaleX: total ? count / total : 0 }}
              transition={springFast}
            />
            <p className="text-sm" aria-live="polite">
              <Roll value={count} className="align-bottom font-semibold" /> present ·{" "}
              <Roll value={total - count} className="align-bottom font-semibold" /> absent
              {savedAt && !dirty ? (
                <span className="meta ml-2 inline-flex items-center gap-1 text-green-text">
                  <CircleCheck size={12} aria-hidden /> Saved {savedAt}
                </span>
              ) : null}
            </p>
            <Button variant="accent" onClick={save} disabled={saving || (!dirty && state.existing !== null)}>
              {saving ? "Saving" : state.existing ? "Update register" : "Save register"}
            </Button>
          </div>
          {error ? (
            <p role="alert" className="mt-2 text-sm text-red-text">
              {error}
            </p>
          ) : null}
        </section>

        <aside aria-label="Recent classes">
          <h2 className="meta mb-2 text-muted">Recent classes</h2>
          {state.history.length === 0 ? (
            <p className="text-sm text-muted">No classes marked yet.</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {state.history.map((h) => (
                <li
                  key={h.id}
                  className="flex items-center justify-between rounded-btn border border-line bg-surface px-2.5 py-2 text-sm"
                >
                  <span>
                    {h.date} <span className="meta text-muted">P{h.period}</span>
                  </span>
                  <span className="meta tabular-nums text-muted">
                    {h.present}/{h.total}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-muted">
            You can mark or correct the last seven days. Older registers are locked; the academic office can
            change them.
          </p>
        </aside>
      </div>
    </>
  );
}
