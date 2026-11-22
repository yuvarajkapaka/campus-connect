import { auditLog, facultySubjects, getSubject, marksEntry, semesterStatuses, studentResults } from "@/lib/academics";
import { requireUser } from "@/lib/auth";
import { AdminResults } from "./admin-view";
import { FacultyMarks } from "./faculty-view";
import { StudentResults } from "./student-view";

export const metadata = { title: "Results" };

export default async function ResultsPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const user = await requireUser();

  if (user.role === "student") {
    return (
      <StudentResults
        sheets={user.section ? studentResults(user.id, user.section) : []}
        student={{ name: user.name, rollNo: user.rollNo, section: user.section, dept: user.dept }}
      />
    );
  }

  if (user.role === "admin") {
    return <AdminResults statuses={semesterStatuses()} log={auditLog(15)} />;
  }

  const subjects = facultySubjects(user.id);
  const { subject: asked } = await searchParams;
  const chosen = subjects.find((s) => s.id === asked) ?? subjects[0];
  const subject = chosen ? getSubject(chosen.id) : undefined;

  return (
    <FacultyMarks
      subjects={subjects.map((s) => ({ id: s.id, code: s.code, name: s.name }))}
      entry={subject ? marksEntry(subject) : null}
      log={auditLog(8, user.id)}
    />
  );
}
