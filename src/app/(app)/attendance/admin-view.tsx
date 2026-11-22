import type { ShortageRow, SubjectSummary } from "@/lib/academic-types";
import { pct } from "@/lib/grades";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Meter, StatusLabel } from "@/components/ui/meter";

export function AdminAttendance({ subjects, shortages }: { subjects: SubjectSummary[]; shortages: ShortageRow[] }) {
  const sections = [...new Set(subjects.map((s) => s.section))];

  return (
    <>
      <PageHeader
        kicker={`Office · ${sections.join(", ") || "no sections"} · current semester`}
        title={
          <>
            <em>Attendance</em>
          </>
        }
      />

      {subjects.length === 0 ? (
        <EmptyState illustration="board" title="No subjects yet." line="Add a section's subjects to start tracking attendance." />
      ) : (
        <>
          <h2 className="meta mb-2.5 flex items-center gap-3 text-muted after:h-px after:flex-1 after:bg-line">
            By subject
          </h2>
          <div className="overflow-x-auto rounded-card border border-line bg-surface">
            <table className="w-full min-w-[640px] text-left text-sm">
              <caption className="sr-only">Average attendance by subject</caption>
              <thead className="meta text-muted">
                <tr className="border-b border-line">
                  <th scope="col" className="px-4 py-2.5 font-normal">Subject</th>
                  <th scope="col" className="px-4 py-2.5 font-normal">Faculty</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-normal">Held</th>
                  <th scope="col" className="w-[220px] px-4 py-2.5 font-normal">Class average</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-normal">Below 75%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {subjects.map((s) => (
                  <tr key={s.id}>
                    <th scope="row" className="px-4 py-3 font-normal">
                      <span className="meta block text-muted">{s.code}</span>
                      <span className="font-medium">{s.name}</span>
                    </th>
                    <td className="px-4 py-3 text-muted">{s.faculty}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{s.held}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Meter value={s.avgPct} thin label={`${s.name} class average`} />
                        <span className="w-10 shrink-0 text-right tabular-nums">{s.avgPct.toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span className={s.shortCount ? "font-semibold text-red-text" : "text-muted"}>{s.shortCount}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="meta mb-2.5 mt-8 flex items-center gap-3 text-muted after:h-px after:flex-1 after:bg-line">
            Shortage list · {shortages.length} {shortages.length === 1 ? "student" : "students"}
          </h2>
          {shortages.length === 0 ? (
            <p className="rounded-card border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">
              Nobody is below 75% in any subject. Enjoy it while it lasts.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-card border border-line bg-surface">
              <table className="w-full min-w-[560px] text-left text-sm">
                <caption className="sr-only">Students below 75% in at least one subject</caption>
                <thead className="meta text-muted">
                  <tr className="border-b border-line">
                    <th scope="col" className="px-4 py-2.5 font-normal">Student</th>
                    <th scope="col" className="px-4 py-2.5 font-normal">Section</th>
                    <th scope="col" className="px-4 py-2.5 text-right font-normal">Overall</th>
                    <th scope="col" className="px-4 py-2.5 font-normal">Lowest subject</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {shortages.map((r) => {
                    const overall = pct(r.attended, r.held);
                    return (
                      <tr key={r.id}>
                        <th scope="row" className="px-4 py-3 font-normal">
                          <span className="meta block text-muted">{r.rollNo}</span>
                          <span className="font-medium">{r.name}</span>
                        </th>
                        <td className="meta px-4 py-3 text-muted">{r.section}</td>
                        <td className="px-4 py-3 text-right">
                          <span className="tabular-nums">{overall.toFixed(0)}%</span>
                          <span className="ml-2">
                            <StatusLabel value={overall} />
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="meta">{r.worst.code}</span>{" "}
                          <span className="tabular-nums text-red-text">{r.worst.pct.toFixed(0)}%</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-xs text-muted">
            Students below 75% in a subject need condonation before they can sit the end-semester exam.
          </p>
        </>
      )}
    </>
  );
}
