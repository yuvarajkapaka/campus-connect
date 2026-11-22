"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CircleCheck, Lock } from "lucide-react";
import { saveMarks } from "@/lib/academic-actions";
import type { AuditEntry, MarksEntry } from "@/lib/academic-types";
import { cn } from "@/lib/cn";
import { EXTERNAL_MAX, INTERNAL_MAX, grade } from "@/lib/grades";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Tabs } from "@/components/ui/tabs";

type Field = "internal" | "external";
type Draft = Record<string, Record<Field, string>>;

const toDraft = (entry: MarksEntry | null): Draft =>
  Object.fromEntries(
    (entry?.students ?? []).map((s) => [
      s.id,
      { internal: s.internal?.toString() ?? "", external: s.external?.toString() ?? "" },
    ]),
  );

/** "" → null, "34" → 34, anything else → NaN (shown as invalid). */
const parse = (v: string) => (v.trim() === "" ? null : /^\d+$/.test(v.trim()) ? Number(v) : NaN);

const valid = (v: string, max: number) => {
  const n = parse(v);
  return n === null || (Number.isFinite(n) && n <= max);
};

export function FacultyMarks({
  subjects,
  entry,
  log,
}: {
  subjects: { id: string; code: string; name: string }[];
  entry: MarksEntry | null;
  log: AuditEntry[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [navigating, startNav] = useTransition();
  const [saving, startSave] = useTransition();
  const initial = useMemo(() => toDraft(entry), [entry]);
  const [draft, setDraft] = useState<Draft>(initial);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const table = useRef<HTMLTableElement>(null);

  // Fresh server data (including the refresh after our own save) resets the draft...
  useEffect(() => setDraft(initial), [initial]);
  // ...but the "Saved" note only clears when the teacher switches subject.
  const subjectKey = entry?.subject.id ?? "";
  useEffect(() => {
    setError(null);
    setSavedAt(null);
  }, [subjectKey]);

  if (!entry) {
    return (
      <>
        <PageHeader kicker="Teaching" title={<>Enter <em>marks</em></>} />
        <EmptyState illustration="board" title="No subjects assigned." line="Your subjects show up here once the academic office assigns them." />
      </>
    );
  }

  const locked = entry.subject.published;
  const changed = entry.students.filter(
    (s) => draft[s.id]?.internal !== initial[s.id]?.internal || draft[s.id]?.external !== initial[s.id]?.external,
  );
  const invalid = entry.students.some(
    (s) => !valid(draft[s.id]?.internal ?? "", INTERNAL_MAX) || !valid(draft[s.id]?.external ?? "", EXTERNAL_MAX),
  );
  const complete = entry.students.filter(
    (s) => parse(draft[s.id]?.internal ?? "") !== null && parse(draft[s.id]?.external ?? "") !== null,
  ).length;

  function set(id: string, field: Field, value: string) {
    setDraft((d) => ({ ...d, [id]: { ...d[id], [field]: value.replace(/[^\d]/g, "").slice(0, 2) } }));
    setSavedAt(null);
  }

  /** Enter moves down the column, like a spreadsheet. */
  function onKey(e: React.KeyboardEvent<HTMLInputElement>, row: number, field: Field) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const next = table.current?.querySelector<HTMLInputElement>(
      `input[data-row="${row + (e.shiftKey ? -1 : 1)}"][data-field="${field}"]`,
    );
    next?.focus();
    next?.select();
  }

  function save() {
    startSave(async () => {
      const result = await saveMarks({
        subjectId: entry!.subject.id,
        rows: changed.map((s) => ({
          studentId: s.id,
          internal: parse(draft[s.id].internal),
          external: parse(draft[s.id].external),
        })),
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

  return (
    <>
      <PageHeader
        kicker={`Teaching · ${entry.subject.section} · Semester ${entry.subject.semester} · ${entry.subject.credits} credits`}
        title={
          <>
            Enter <em>marks</em>
          </>
        }
      />

      <Tabs
        id="marks-subject"
        label="Subject"
        value={entry.subject.id}
        onChange={(id) => startNav(() => router.push(`${pathname}?subject=${id}`, { scroll: false }))}
        tabs={subjects.map((s) => ({ value: s.id, label: `${s.code} ${s.name}` }))}
      />

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section aria-label="Mark sheet" className={cn("transition-opacity duration-150", navigating && "opacity-60")}>
          {locked ? (
            <p className="mb-3 flex items-center gap-2 rounded-card border border-line-strong bg-sunken px-3 py-2.5 text-sm">
              <Lock size={14} aria-hidden />
              Results for this subject are published. Corrections now go through the exam cell.
            </p>
          ) : null}

          <div className="overflow-x-auto rounded-card border border-line bg-surface">
            <table ref={table} className="w-full min-w-[560px] text-left text-sm">
              <caption className="sr-only">
                Marks for {entry.subject.code} {entry.subject.name}
              </caption>
              <thead className="meta text-muted">
                <tr className="border-b border-line">
                  <th scope="col" className="px-4 py-2.5 font-normal">Student</th>
                  <th scope="col" className="w-[96px] px-2 py-2.5 text-right font-normal">Int /{INTERNAL_MAX}</th>
                  <th scope="col" className="w-[96px] px-2 py-2.5 text-right font-normal">Ext /{EXTERNAL_MAX}</th>
                  <th scope="col" className="w-[64px] px-2 py-2.5 text-right font-normal">Total</th>
                  <th scope="col" className="w-[64px] px-4 py-2.5 text-right font-normal">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {entry.students.map((s, i) => {
                  const d = draft[s.id] ?? { internal: "", external: "" };
                  const int = parse(d.internal);
                  const ext = parse(d.external);
                  const total = int !== null && ext !== null && Number.isFinite(int + ext) ? int + ext : null;
                  const g = total !== null ? grade(total) : null;
                  const rowChanged = changed.some((c) => c.id === s.id);
                  return (
                    <tr key={s.id} className={cn(rowChanged && "bg-yellow-wash/60")}>
                      <th scope="row" className="px-4 py-2 font-normal">
                        <span className="meta block text-muted">{s.rollNo}</span>
                        {s.name}
                      </th>
                      {(["internal", "external"] as const).map((field) => {
                        const max = field === "internal" ? INTERNAL_MAX : EXTERNAL_MAX;
                        const ok = valid(d[field], max);
                        return (
                          <td key={field} className="px-2 py-2 text-right">
                            <input
                              inputMode="numeric"
                              data-row={i}
                              data-field={field}
                              aria-label={`${s.name} ${field} marks out of ${max}`}
                              aria-invalid={!ok || undefined}
                              disabled={locked}
                              value={d[field]}
                              placeholder="—"
                              onChange={(e) => set(s.id, field, e.target.value)}
                              onKeyDown={(e) => onKey(e, i, field)}
                              onFocus={(e) => e.currentTarget.select()}
                              className={cn(
                                "h-8 w-16 rounded-btn border bg-surface px-2 text-right tabular-nums transition-colors duration-150",
                                "focus:border-ink focus:outline-2 focus:outline-offset-0 focus:outline-focus/40 disabled:bg-sunken disabled:text-muted",
                                ok ? "border-line-strong" : "border-red-text text-red-text",
                              )}
                            />
                          </td>
                        );
                      })}
                      <td className="px-2 py-2 text-right font-medium tabular-nums">{total ?? <span className="text-muted">—</span>}</td>
                      <td className="px-4 py-2 text-right">
                        {g ? (
                          <span className={cn("font-mono text-xs font-medium", g.points === 0 && "text-red-text")}>{g.letter}</span>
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

          {!locked ? (
            <div className="sticky bottom-16 mt-3 flex flex-wrap items-center justify-between gap-3 rounded-card border border-line-strong bg-surface px-3 py-2.5 md:bottom-4">
              <p className="text-sm" aria-live="polite">
                <span className="font-semibold tabular-nums">{complete}</span> of {entry.students.length} complete
                {changed.length ? (
                  <span className="text-muted"> · {changed.length} unsaved</span>
                ) : savedAt ? (
                  <span className="meta ml-2 inline-flex items-center gap-1 text-green-text">
                    <CircleCheck size={12} aria-hidden /> Saved {savedAt}
                  </span>
                ) : null}
              </p>
              <Button variant="accent" onClick={save} disabled={saving || changed.length === 0 || invalid}>
                {saving ? "Saving" : invalid ? "Fix the red boxes" : "Save marks"}
              </Button>
            </div>
          ) : null}
          {error ? (
            <p role="alert" className="mt-2 text-sm text-red-text">
              {error}
            </p>
          ) : null}
          <p className="mt-2 text-xs text-muted">Enter moves down a column, Shift+Enter moves up. Empty means not entered yet.</p>
        </section>

        <aside aria-label="Your recent changes">
          <h2 className="meta mb-2 text-muted">Your recent changes</h2>
          {log.length === 0 ? (
            <p className="text-sm text-muted">Nothing changed yet. Every edit you save is logged here and with the exam cell.</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {log.map((l) => (
                <li key={l.id} className="rounded-btn border border-line bg-surface px-2.5 py-2 text-sm">
                  <p className="truncate">{l.student}</p>
                  <p className="meta text-muted">
                    {l.code} {l.field.slice(0, 3)} {l.from ?? "—"} → {l.to ?? "—"} · {l.when}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </>
  );
}
