import { feeOverview, sections, studentFees } from "@/lib/academics";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { AdminFees } from "./admin-view";
import { StudentFees } from "./student-view";

export const metadata = { title: "Fees" };

export default async function FeesPage() {
  const user = await requireUser();

  if (user.role === "student") return <StudentFees fees={studentFees(user.id)} />;
  if (user.role === "admin") return <AdminFees overview={feeOverview()} sections={sections()} />;

  return (
    <>
      <PageHeader kicker="Accounts" title={<em>Fees</em>} />
      <EmptyState
        illustration="board"
        title="Nothing to pay here."
        line="Fees are between students and the accounts office. Your salary slip is somebody else's problem."
      />
    </>
  );
}
