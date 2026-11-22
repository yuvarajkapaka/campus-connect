import { notFound } from "next/navigation";
import { PERIODS } from "@/lib/academic-types";
import { attendanceOverview, facultySubjects, getSubject, register, studentAttendance } from "@/lib/academics";
import { requireUser } from "@/lib/auth";
import { istDate } from "@/lib/format";
import { AdminAttendance } from "./admin-view";
import { FacultyRegister } from "./faculty-view";
import { StudentAttendance } from "./student-view";

export const metadata = { title: "Attendance" };

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string; date?: string; period?: string }>;
}) {
  const user = await requireUser();

  if (user.role === "student") {
    return <StudentAttendance rows={user.section ? studentAttendance(user.id, user.section) : null} section={user.section} />;
  }

  if (user.role === "admin") {
    return <AdminAttendance {...attendanceOverview()} />;
  }

  // Faculty: one register at a time, chosen by subject, date and period in the URL.
  const today = istDate(Date.now());
  const subjects = facultySubjects(user.id, today);
  if (subjects.length === 0) {
    return <FacultyRegister subjects={[]} state={null} today={today} />;
  }
  const params = await searchParams;
  const chosen = subjects.find((s) => s.id === params.subject) ?? subjects.find((s) => s.todayPeriods.length) ?? subjects[0];
  const subject = getSubject(chosen.id);
  if (!subject) notFound();

  const date = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) && params.date <= today ? params.date : today;
  const asked = Number(params.period);
  const period = PERIODS.includes(asked as (typeof PERIODS)[number])
    ? asked
    : date === today && chosen.todayPeriods.length
      ? chosen.todayPeriods[0]
      : 1;

  return <FacultyRegister subjects={subjects} state={register(subject, date, period)} today={today} />;
}
