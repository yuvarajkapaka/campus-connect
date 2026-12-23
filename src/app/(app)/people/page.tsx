import { sections } from "@/lib/academics";
import { requireRole } from "@/lib/auth";
import { listStudents } from "@/lib/queries";
import { PeopleView } from "./people-view";

export const metadata = { title: "People" };

export default async function PeoplePage() {
  await requireRole("admin");
  return <PeopleView people={listStudents()} sections={sections()} />;
}
