import { requireUser } from "@/lib/auth";
import { isDemoAccount } from "@/lib/seed-academics";
import { PageHeader } from "@/components/app/page-header";
import { PasswordForm } from "./password-form";

export const metadata = { title: "Your account" };

export default async function AccountPage() {
  const user = await requireUser();
  const rows: [string, string][] = [
    ["Name", user.name],
    ["Email", user.email],
    ["Department", user.role === "student" ? `${user.dept} · ${user.year}` : user.dept],
  ];
  if (user.role === "student") {
    rows.push(["Section", user.section ?? "Not assigned yet. The academic office does this."]);
    if (user.rollNo) rows.push(["Roll number", user.rollNo]);
  }

  return (
    <>
      <PageHeader
        kicker={{ student: "Student", faculty: "Faculty", admin: "Academic office" }[user.role]}
        title={
          <>
            Your <em>account</em>
          </>
        }
      />
      <dl className="divide-y divide-line rounded-card border border-line bg-surface">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[110px_1fr] gap-4 px-4 py-3 text-sm">
            <dt className="text-muted">{k}</dt>
            <dd className="min-w-0 break-words">{v}</dd>
          </div>
        ))}
      </dl>

      <h2 className="mb-3 mt-8 font-serif text-[26px] font-semibold leading-8">Password</h2>
      {isDemoAccount(user.email) ? (
        <p className="rounded-card border border-dashed border-line-strong px-4 py-4 text-sm text-muted">
          This is a shared demo account, so its password stays put. Make your own account to try changing one.
        </p>
      ) : (
        <PasswordForm />
      )}
    </>
  );
}
